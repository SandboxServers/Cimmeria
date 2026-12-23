//! Per-session accounting and the runaway-client guard for
//! `/api/telemetry/upload-chunk`.
//!
//! Each session (the token's `sid`) gets a running total of events
//! replayed and suppressed, and a fixed window of [`WINDOW_SECS`] with a
//! budget of [`EVENTS_PER_WINDOW`] replayed events. A governed DLL sends
//! well under 100 events a minute and a lab session with the `raw` capture
//! switch about 6,000, so the budget only trips for a client that has
//! lost its governor or its mind.
//!
//! Over budget, the chunk is still accepted (a refused chunk is retried by
//! the uploader and would only add load), but only **priority** events are
//! replayed: warn/error levels, session metadata, and the DLL's boot, hook,
//! entity-lifecycle, Mercury-anomaly and governor reports. They have an
//! allowance of their own, [`PRIORITY_EVENTS_PER_WINDOW`], so a client that
//! marks every row as a warning is held too. Everything else, and priority
//! events past their allowance, is counted as suppressed, and the handler
//! logs every chunk that suppressed something at `warn` with the session's
//! totals. Never silent.
//!
//! The table holds at most [`MAX_SESSIONS`] sessions. A new session evicts
//! the least recently seen session whose window has already ended, so an
//! eviction never hands a session still inside its window a fresh budget
//! when it comes back. When every tracked session is inside its window,
//! the newcomer is counted against one shared [`OVERFLOW_SID`] entry
//! instead: bounded, and it never resets anyone's allowance.

use std::collections::HashMap;
use std::sync::{Mutex, OnceLock, PoisonError};

use crate::routes::dev_session::TokenClaims;

use super::dto::TelemetryEvent;
use super::launcher_budget::LauncherBudget;
use super::upload_budget_kernel::{self, EventWindow};

/// Budget window.
pub(super) const WINDOW_SECS: i64 = 60;

/// Events replayed per session per window before only priority events are.
pub(super) const EVENTS_PER_WINDOW: u64 = 30_000;

/// Priority events replayed per session per window once
/// [`EVENTS_PER_WINDOW`] is spent: 50 a second of warnings, errors and
/// must-keep DLL rows, far above what a client that is merely noisy sends.
/// Past it, priority events are suppressed and counted like the rest.
pub(super) const PRIORITY_EVENTS_PER_WINDOW: u64 = 3_000;

/// Sessions tracked at once.
pub(super) const MAX_SESSIONS: usize = 1024;

/// The shared entry that counts sessions arriving while the table is full
/// of sessions inside their window. Not a valid token `sid`.
pub(super) const OVERFLOW_SID: &str = "<overflow>";

/// One session's counters.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub(super) struct SessionTotals {
    /// Events replayed since the server started seeing the session.
    pub(super) accepted_total: u64,
    /// Events suppressed by the budget since then.
    pub(super) suppressed_total: u64,
    /// Start of the current window, in seconds.
    pub(super) window_start: i64,
    /// Events counted against the current window.
    pub(super) window_count: u64,
    /// Priority events replayed past the window's budget, against
    /// [`PRIORITY_EVENTS_PER_WINDOW`].
    pub(super) window_priority_extra: u64,
    /// Last time the session uploaded, in seconds.
    pub(super) last_seen: i64,
}

/// The session table.
#[derive(Debug)]
pub(super) struct SessionLedger {
    sessions: HashMap<String, SessionTotals>,
    budget: u64,
    priority_allowance: u64,
    window_secs: i64,
    max_sessions: usize,
}

impl Default for SessionLedger {
    fn default() -> Self {
        Self::new(EVENTS_PER_WINDOW, WINDOW_SECS, MAX_SESSIONS)
    }
}

impl SessionLedger {
    /// A ledger with an explicit budget, for tests.
    pub(super) fn new(budget: u64, window_secs: i64, max_sessions: usize) -> Self {
        Self {
            sessions: HashMap::new(),
            budget,
            priority_allowance: PRIORITY_EVENTS_PER_WINDOW,
            window_secs,
            max_sessions,
        }
    }

    /// The same ledger with its own priority allowance, for tests.
    #[cfg(test)]
    pub(super) fn with_priority_allowance(mut self, allowance: u64) -> Self {
        self.priority_allowance = allowance;
        self
    }

    /// Decide for one event of session `sid` at `now_secs`: `true` means
    /// replay it. Every event spends the window's budget while it lasts;
    /// past it, priority events spend the priority allowance, and an event
    /// with neither left is suppressed (and counted).
    pub(super) fn admit(&mut self, sid: &str, priority: bool, now_secs: i64) -> bool {
        let key = self.slot_for(sid, now_secs);
        let t = self.sessions.entry(key).or_insert(SessionTotals {
            window_start: now_secs,
            ..SessionTotals::default()
        });
        t.last_seen = now_secs;
        let step = upload_budget_kernel::admit_event(
            EventWindow {
                elapsed_secs: now_secs.saturating_sub(t.window_start),
                count: t.window_count,
                priority_extra: t.window_priority_extra,
            },
            self.window_secs,
            priority,
            self.budget,
            self.priority_allowance,
        );
        if step.restart {
            t.window_start = now_secs;
        }
        t.window_count = step.count;
        t.window_priority_extra = step.priority_extra;
        if step.admitted {
            t.accepted_total += 1;
        } else {
            t.suppressed_total += 1;
        }
        step.admitted
    }

    /// Which entry counts `sid`: its own when tracked or when there is
    /// room (evicting a session whose window has ended if needed), else
    /// the shared overflow entry.
    fn slot_for(&mut self, sid: &str, now_secs: i64) -> String {
        if self.sessions.contains_key(sid) {
            return sid.to_string();
        }
        // The overflow entry does not count against the cap.
        let tracked = self.sessions.len() - usize::from(self.sessions.contains_key(OVERFLOW_SID));
        if tracked < self.max_sessions {
            return sid.to_string();
        }
        let window = self.window_secs;
        let expired = self
            .sessions
            .iter()
            .filter(|(k, t)| k.as_str() != OVERFLOW_SID && now_secs - t.window_start >= window)
            .min_by_key(|(_, t)| t.last_seen)
            .map(|(k, _)| k.clone());
        match expired {
            Some(oldest) => {
                self.sessions.remove(&oldest);
                sid.to_string()
            }
            None => OVERFLOW_SID.to_string(),
        }
    }

    /// The counters that apply to `sid`: its own if tracked, else the
    /// shared overflow entry's (if the session was counted there).
    pub(super) fn totals(&self, sid: &str) -> Option<SessionTotals> {
        self.sessions
            .get(sid)
            .or_else(|| self.sessions.get(OVERFLOW_SID))
            .copied()
    }

    /// Sessions tracked (the overflow entry included).
    #[cfg(test)]
    pub(super) fn len(&self) -> usize {
        self.sessions.len()
    }

    /// Whether `sid` has its own entry.
    #[cfg(test)]
    pub(super) fn tracks(&self, sid: &str) -> bool {
        self.sessions.contains_key(sid)
    }
}

/// The process-wide ledger the upload handler uses.
static LEDGER: Mutex<Option<SessionLedger>> = Mutex::new(None);

/// The process-wide launcher budget, held beside [`LEDGER`] (AU-15).
pub(super) fn launcher_budget() -> &'static LauncherBudget {
    static BUDGET: OnceLock<LauncherBudget> = OnceLock::new();
    BUDGET.get_or_init(LauncherBudget::from_env)
}

/// Run `f` on the process-wide ledger. Poisoning is ignored: the counters
/// are advisory and must never take the ingest path down.
fn with_ledger<R>(f: impl FnOnce(&mut SessionLedger) -> R) -> R {
    let mut g = LEDGER.lock().unwrap_or_else(PoisonError::into_inner);
    f(g.get_or_insert_with(SessionLedger::default))
}

/// DLL targets replayed even over budget: the governor's own reports and
/// the must-keep families of its classification table
/// (`cimmeria-client-telemetry` `governor::classify`), so the server-side
/// guard never cuts what the client-side one promised to keep.
const PRIORITY_PREFIXES: &[&str] = &[
    "client.telemetry.",
    "client.dll.",
    // `client.session.end` (TG-CLI-04): the one row that says a session
    // closed cleanly, so a reader can tell it from a crash.
    "client.session.",
    "client.hooks.",
    "client.entity.",
    "client.mercury.error",
    "client.mercury.fragment",
    "client.mercury.bundle",
    "client.mercury.request_misparse",
    "client.mercury.unpack_fault",
    "client.dispatch.method_dropped",
    // Every ability row (AB-C1 to AB-C5: press, drop, send, recv, applied,
    // shown): must-keep in the DLL's governor, already held to a
    // per-name budget at the hook.
    "client.ability.",
    // The camera at interact and its Mercury send join (PC-16, PC-16b):
    // must-keep in the DLL's governor, throttled per method at the hook, and
    // a camera row that is cut can no longer be joined to its pose row.
    "client.camera.",
];

/// Decide, for each event of one parsed chunk of `claims.sid` at
/// `now_secs`, whether it replays, against the process-wide ledger: what
/// the upload handler calls before naming anything, so a session over its
/// budget costs the cell nothing for rows it won't replay. Returns the
/// decisions and the session's totals after them.
pub(super) fn admit_budgeted(
    claims: &TokenClaims,
    events: &[TelemetryEvent],
    now_secs: i64,
) -> (Vec<bool>, SessionTotals) {
    let admitted = with_ledger(|l| {
        events
            .iter()
            .map(|ev| l.admit(&claims.sid, is_priority(ev), now_secs))
            .collect()
    });
    let totals = with_ledger(|l| l.totals(&claims.sid)).unwrap_or_default();
    (admitted, totals)
}

/// Whether an event is replayed even over budget.
pub(super) fn is_priority(ev: &TelemetryEvent) -> bool {
    let loud = |level: &str| {
        ["warn", "warning", "error", "fatal"]
            .iter()
            .any(|l| level.eq_ignore_ascii_case(l))
    };
    match ev {
        TelemetryEvent::ClientNative(e) => {
            loud(&e.level) || PRIORITY_PREFIXES.iter().any(|p| e.target.starts_with(p))
        }
        TelemetryEvent::ClientLog(e) => loud(&e.level),
        TelemetryEvent::DebugLog(e) => loud(&e.level),
        TelemetryEvent::SessionMeta(_) => true,
        TelemetryEvent::KeyDump(_) => false,
    }
}
