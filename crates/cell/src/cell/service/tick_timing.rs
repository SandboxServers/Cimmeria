//! Timing for the cell tick loop (NY-53o).
//!
//! The loop in `message_loop.rs` runs one tick body every [`TICK_PERIOD`].
//! A tick whose body takes [`SLOW_TICK`] or longer, or that starts that late
//! after its scheduled instant, writes one WARN. The WARN is throttled to one
//! row per [`SLOW_WINDOW`] (Pattern D), so a stall writes one row per window,
//! not one per tick. Every [`WINDOW_TICKS`] ticks an INFO row carries the
//! window's maxima. The interval does not replay missed ticks
//! (`MissedTickBehavior::Delay`, NM-A25); [`movement_step_scale`] lets the
//! one movement tick after a stall cover the elapsed time instead. The timing
//! rows only measure the loop.

use std::time::{Duration, Instant};

/// Period of the cell tick loop.
pub(super) const TICK_PERIOD: Duration = Duration::from_millis(100);

/// The cell tick interval, with `MissedTickBehavior::Delay` (NM-A25): after
/// a slow tick the next tick fires at once and the schedule restarts from
/// it, so missed ticks are not replayed back to back. The loop and the
/// tests share it.
pub(super) fn tick_interval() -> tokio::time::Interval {
    let mut interval = tokio::time::interval(TICK_PERIOD);
    interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
    interval
}

/// tokio's `Interval` treats a tick up to 5 ms late as on time and keeps
/// its schedule (`Interval::poll_tick`); only a later tick restarts it
/// under `Delay`. Gaps inside this band average out to one period.
const ON_TIME_TOLERANCE: Duration = Duration::from_millis(5);

/// Most periods one movement step may cover after a stall (NM-A25).
pub(super) const MOVEMENT_CATCH_UP_MAX_PERIODS: f32 = 4.0;

/// How many periods the movement tick covers, from the time since the
/// previous tick started (NM-A25). On time (up to one period plus
/// [`ON_TIME_TOLERANCE`]): 1.0, today's step. Later: the elapsed periods,
/// capped at [`MOVEMENT_CATCH_UP_MAX_PERIODS`]. `Delay` restarts the
/// schedule after such a tick, so no short gap follows it.
pub(super) fn movement_step_scale(since_last_tick: Duration) -> f32 {
    if since_last_tick <= TICK_PERIOD + ON_TIME_TOLERANCE {
        return 1.0;
    }
    let periods = since_last_tick.as_nanos() as f64 / TICK_PERIOD.as_nanos() as f64;
    (periods as f32).min(MOVEMENT_CATCH_UP_MAX_PERIODS)
}

/// A tick body or start lateness at or over this is a slow tick.
pub(super) const SLOW_TICK: Duration = Duration::from_millis(100);

/// Window for the slow-tick WARN (Pattern D, one key).
const SLOW_WINDOW: Duration = Duration::from_secs(10);

/// Ticks per summary row (60 s).
pub(super) const WINDOW_TICKS: u32 = 600;

/// A body at or over this long counts towards `over_50ms`.
const BUSY_TICK: Duration = Duration::from_millis(50);

/// Fixed message for the slow-tick WARN. The details are fields.
const SLOW_MESSAGE: &str = "cell tick was slow";

/// Fixed message for the window INFO row. The details are fields.
const WINDOW_MESSAGE: &str = "cell tick window";

/// Timing state for the cell tick loop: the current window's counts and
/// maxima, and the Pattern D throttle for the slow-tick WARN.
#[derive(Default)]
pub(super) struct TickTiming {
    /// Time of the last slow-tick WARN and the rows swallowed since.
    last_warn: Option<(Instant, u64)>,
    /// Ticks recorded in the current window.
    ticks: u32,
    /// Longest tick body in the window.
    max_elapsed: Duration,
    /// Longest start lateness in the window.
    max_late: Duration,
    /// Ticks in the window whose body took [`BUSY_TICK`] or longer.
    over_50ms: u32,
    /// Longest body among the AI ticks (every 20th) in the window.
    ai_tick_max_elapsed: Duration,
}

impl TickTiming {
    /// Record one finished tick. `late` = start - scheduled instant, `elapsed` = body time.
    pub(super) fn note_tick(
        &mut self,
        tick: u32,
        ai_tick: bool,
        late: Duration,
        elapsed: Duration,
        now: Instant,
    ) {
        if elapsed >= SLOW_TICK || late >= SLOW_TICK {
            self.warn_slow(tick, ai_tick, late, elapsed, now);
        }
        self.ticks += 1;
        self.max_elapsed = self.max_elapsed.max(elapsed);
        self.max_late = self.max_late.max(late);
        if elapsed >= BUSY_TICK {
            self.over_50ms += 1;
        }
        if ai_tick {
            self.ai_tick_max_elapsed = self.ai_tick_max_elapsed.max(elapsed);
        }
        if self.ticks >= WINDOW_TICKS {
            self.close_window();
        }
    }

    /// Write the slow-tick WARN when the window is open: the first at once,
    /// then at most one per [`SLOW_WINDOW`], carrying how many were swallowed.
    fn warn_slow(
        &mut self,
        tick: u32,
        ai_tick: bool,
        late: Duration,
        elapsed: Duration,
        now: Instant,
    ) {
        let suppressed = match &mut self.last_warn {
            None => 0,
            Some((last, swallowed)) => {
                if now.saturating_duration_since(*last) < SLOW_WINDOW {
                    *swallowed += 1;
                    return;
                }
                std::mem::take(swallowed)
            }
        };
        self.last_warn = Some((now, 0));
        tracing::warn!(
            event = "cell_tick_slow",
            tick = tick,
            ai_tick = ai_tick,
            elapsed_ms = ms(elapsed),
            late_ms = ms(late),
            suppressed = suppressed,
            "{}",
            SLOW_MESSAGE
        );
    }

    /// Write the window INFO row and reset the window. The slow-tick throttle
    /// is not part of the window and carries over.
    fn close_window(&mut self) {
        tracing::info!(
            event = "cell_tick_window",
            ticks = self.ticks,
            max_elapsed_ms = ms(self.max_elapsed),
            max_late_ms = ms(self.max_late),
            over_50ms = self.over_50ms,
            ai_tick_max_elapsed_ms = ms(self.ai_tick_max_elapsed),
            "{}",
            WINDOW_MESSAGE
        );
        self.ticks = 0;
        self.max_elapsed = Duration::ZERO;
        self.max_late = Duration::ZERO;
        self.over_50ms = 0;
        self.ai_tick_max_elapsed = Duration::ZERO;
    }
}

/// A duration in whole milliseconds, saturating.
fn ms(d: Duration) -> u64 {
    u64::try_from(d.as_millis()).unwrap_or(u64::MAX)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::{Captured, LogCapture, LogCaptureGuard};
    use tracing::Level;

    /// The slow-tick WARNs captured.
    fn slow_rows(capture: &LogCaptureGuard) -> Vec<Captured> {
        capture
            .all()
            .into_iter()
            .filter(|c| c.level == Level::WARN && c.has_field("event", "cell_tick_slow"))
            .collect()
    }

    /// The window INFO rows captured.
    fn window_rows(capture: &LogCaptureGuard) -> Vec<Captured> {
        capture
            .all()
            .into_iter()
            .filter(|c| c.level == Level::INFO && c.has_field("event", "cell_tick_window"))
            .collect()
    }

    /// A burst of slow ticks writes one row at once, then one row per window
    /// that carries how many were swallowed.
    #[test]
    fn slow_tick_burst_writes_one_row_per_window() {
        let capture = LogCapture::install();
        let mut timing = TickTiming::default();
        let t0 = Instant::now();

        for tick in 0..50 {
            timing.note_tick(tick, false, Duration::ZERO, SLOW_TICK, t0);
        }
        let suppressed: Vec<String> = slow_rows(&capture)
            .iter()
            .map(|c| c.fields.get("suppressed").cloned().unwrap_or_default())
            .collect();
        assert_eq!(suppressed, vec!["0"]);

        timing.note_tick(50, false, Duration::ZERO, SLOW_TICK, t0 + SLOW_WINDOW);
        let suppressed: Vec<String> = slow_rows(&capture)
            .iter()
            .map(|c| c.fields.get("suppressed").cloned().unwrap_or_default())
            .collect();
        assert_eq!(suppressed, vec!["0", "49"]);
    }

    /// A start that is late by [`SLOW_TICK`] is slow even when the body is quick.
    #[test]
    fn late_tick_alone_is_slow() {
        let capture = LogCapture::install();
        let mut timing = TickTiming::default();

        timing.note_tick(
            7,
            true,
            Duration::from_millis(120),
            Duration::from_millis(5),
            Instant::now(),
        );
        let rows = slow_rows(&capture);
        assert_eq!(rows.len(), 1);
        assert!(rows[0].has_field("late_ms", "120"));
        assert!(rows[0].has_field("elapsed_ms", "5"));
        assert!(rows[0].has_field("ai_tick", "true"));
    }

    /// Ticks under the threshold write no WARN, and no window row before
    /// [`WINDOW_TICKS`].
    #[test]
    fn fast_tick_writes_no_warn() {
        let capture = LogCapture::install();
        let mut timing = TickTiming::default();
        let just_under = SLOW_TICK - Duration::from_millis(1);
        let t0 = Instant::now();

        for tick in 0..100 {
            timing.note_tick(tick, false, just_under, just_under, t0);
        }
        assert!(slow_rows(&capture).is_empty());
        assert!(window_rows(&capture).is_empty());
    }

    /// The window row carries the maxima and the over-50 ms count, then the
    /// window resets, so the next row starts from its own ticks.
    #[test]
    fn window_row_after_600_ticks() {
        let capture = LogCapture::install();
        let mut timing = TickTiming::default();
        let now = Instant::now();

        for tick in 0..WINDOW_TICKS {
            let (late, elapsed) = match tick {
                300 => (Duration::from_millis(7), Duration::from_millis(55)),
                301 => (Duration::ZERO, Duration::from_millis(60)),
                302 => (Duration::ZERO, Duration::from_millis(50)),
                _ => (Duration::ZERO, Duration::from_millis(5)),
            };
            timing.note_tick(tick, tick.is_multiple_of(20), late, elapsed, now);
        }
        let rows = window_rows(&capture);
        assert_eq!(rows.len(), 1);
        assert!(rows[0].has_field("ticks", "600"));
        assert!(rows[0].has_field("max_elapsed_ms", "60"));
        assert!(rows[0].has_field("max_late_ms", "7"));
        assert!(rows[0].has_field("over_50ms", "3"));
        assert!(rows[0].has_field("ai_tick_max_elapsed_ms", "55"));

        for tick in WINDOW_TICKS..2 * WINDOW_TICKS {
            timing.note_tick(tick, false, Duration::ZERO, Duration::from_millis(2), now);
        }
        let rows = window_rows(&capture);
        assert_eq!(rows.len(), 2);
        assert!(rows[1].has_field("max_elapsed_ms", "2"));
        assert!(rows[1].has_field("max_late_ms", "0"));
        assert!(rows[1].has_field("over_50ms", "0"));
        assert!(rows[1].has_field("ai_tick_max_elapsed_ms", "0"));
    }
}
