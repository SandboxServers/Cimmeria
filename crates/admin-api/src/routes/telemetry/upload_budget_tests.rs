//! The upload budgets against the plain Rust they replaced, copied here as the
//! reference.

use std::time::Duration;

use super::upload_budget_kernel::*;

const MINUTE: Duration = Duration::from_secs(60);
const COUNTS: [usize; 7] = [0, 1, 4, 5, 6, 9, 10];
const AGES: [u64; 7] = [
    0,
    1,
    20_000_000_000,
    59_999_999_999,
    60_000_000_000,
    60_000_000_001,
    u64::MAX,
];

#[test]
fn slots_match_the_old_count() {
    for held in COUNTS {
        for limit in COUNTS {
            assert_eq!(take_slot(held, limit), (held < limit).then(|| held + 1));
        }
    }
}

fn old_admit(w: &EventWindow, window: i64, priority: bool, budget: u64, extra: u64) -> EventStep {
    let restart = w.elapsed_secs >= window;
    let (mut count, mut priority_extra) = if restart {
        (0, 0)
    } else {
        (w.count, w.priority_extra)
    };
    let admitted = if count < budget {
        count += 1;
        true
    } else if priority && priority_extra < extra {
        priority_extra += 1;
        true
    } else {
        false
    };
    EventStep {
        admitted,
        restart,
        count,
        priority_extra,
    }
}

#[test]
fn events_match_the_old_ledger() {
    let counts = [0, 1, 4, 5, 6, u64::MAX];
    for elapsed_secs in [i64::MIN, -1, 0, 59, 60, 61, i64::MAX] {
        for count in counts {
            for priority_extra in counts {
                let w = EventWindow {
                    elapsed_secs,
                    count,
                    priority_extra,
                };
                for priority in [false, true] {
                    for budget in [0, 5] {
                        for extra in [0, 5] {
                            assert_eq!(
                                admit_event(w, 60, priority, budget, extra),
                                old_admit(&w, 60, priority, budget, extra),
                            );
                        }
                    }
                }
            }
        }
    }
}

/// The old minute: (restarted, rows after, refusal seconds).
fn old_minute(age_ns: u64, held: usize, rows: usize, per_minute: usize) -> (bool, usize, u64) {
    let age = Duration::from_nanos(age_ns);
    let restart = age >= MINUTE;
    let (held, age) = if restart {
        (0, Duration::ZERO)
    } else {
        (held, age)
    };
    if held + rows > per_minute {
        let retry = MINUTE.saturating_sub(age).as_secs().saturating_add(1);
        return (restart, held, retry);
    }
    (restart, held + rows, 0)
}

#[test]
fn launcher_rows_match_the_old_charge() {
    for used in COUNTS {
        for rows in COUNTS {
            for minute_held in COUNTS {
                for elapsed_ns in AGES {
                    for per_minute in [0, 5, 10] {
                        let keep = rows.min(5usize.saturating_sub(used));
                        let new = charge_launcher(
                            Allowance { used, limit: 5 },
                            rows,
                            MinuteWindow {
                                elapsed_ns,
                                rows: minute_held,
                            },
                            per_minute,
                        );
                        assert_eq!(new.keep, keep);
                        assert_eq!(
                            (new.restart, new.minute_rows, new.retry_secs),
                            old_minute(elapsed_ns, minute_held, keep, per_minute),
                        );
                    }
                }
            }
        }
    }
}

#[test]
fn log_rows_match_the_old_charge() {
    let used = [0, 4, 5, 6];
    let limited = |used| Allowance { used, limit: 5 };
    for (session, install, address) in used
        .into_iter()
        .flat_map(|s| used.into_iter().map(move |i| (s, i)))
        .flat_map(|(s, i)| used.into_iter().map(move |a| (s, i, a)))
    {
        for (kept, received) in [(0, 1), (1, 1), (1, 2), (0, 5), (5, 5), (5, 6)] {
            for elapsed_ns in AGES {
                for held in [0, 4, 5, 9, 10] {
                    let new = charge_log(
                        limited(session),
                        limited(install),
                        limited(address),
                        kept,
                        received,
                        MinuteWindow {
                            elapsed_ns,
                            rows: held,
                        },
                        10,
                    );
                    let untouched = (false, held, 0);
                    let (verdict, minute) = if session + kept > 5 {
                        (LogVerdict::SessionSpent, untouched)
                    } else if install + kept > 5 {
                        (LogVerdict::InstallSpent, untouched)
                    } else if address + received > 5 {
                        (LogVerdict::AddressSpent, untouched)
                    } else {
                        let minute = old_minute(elapsed_ns, held, received, 10);
                        let verdict = if minute.2 > 0 {
                            LogVerdict::MinuteSpent
                        } else {
                            LogVerdict::Store
                        };
                        (verdict, minute)
                    };
                    assert_eq!(new.verdict, verdict);
                    assert_eq!((new.restart, new.minute_rows, new.retry_secs), minute);
                }
            }
        }
    }
}
