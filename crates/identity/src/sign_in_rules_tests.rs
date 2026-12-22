//! The sign-in rules against the plain Rust they replaced, copied here as the
//! reference.

use std::time::Duration;

use crate::sign_in_rules_kernel::*;

const SECOND: u64 = 1_000_000_000;

/// The old limiter: the window it leaves behind, and the wait when refused.
fn old_check(count: u32, elapsed: Duration, window: Duration, limit: u32) -> WindowStep {
    let restart = elapsed >= window;
    let (mut count, elapsed) = if restart {
        (0, Duration::ZERO)
    } else {
        (count, elapsed)
    };
    if count < limit {
        count += 1;
        return WindowStep {
            restart,
            count,
            wait_secs: 0,
        };
    }
    let left = window.saturating_sub(elapsed);
    let secs = left.as_secs() + u64::from(left.subsec_nanos() > 0);
    WindowStep {
        restart,
        count,
        wait_secs: secs.max(1),
    }
}

#[test]
fn counting_matches_the_old_limiter() {
    for window in [60, 600, 900, 3_600, 86_400].map(|s| s * SECOND) {
        for elapsed in [
            0,
            1,
            SECOND - 1,
            SECOND,
            SECOND + 1,
            window - SECOND - 1,
            window - SECOND,
            window - 1,
            window,
            window + 1,
            u64::MAX,
        ] {
            for limit in [0, 1, 5, 60, u32::MAX] {
                for count in [0, 1, 4, 5, 6, 59, 60, 61, u32::MAX] {
                    assert_eq!(
                        count_request(count, elapsed, window, limit),
                        old_check(
                            count,
                            Duration::from_nanos(elapsed),
                            Duration::from_nanos(window),
                            limit
                        ),
                        "{count} of {limit} at {elapsed} of {window}"
                    );
                }
            }
        }
    }
}

fn old_old_enough(created_ms: Option<i64>, now_ms: i64, min_days: u32) -> bool {
    match created_ms {
        Some(created) if min_days > 0 => {
            now_ms.saturating_sub(created) >= i64::from(min_days) * 86_400_000
        }
        _ => true,
    }
}

#[test]
fn the_age_check_matches_the_old_one() {
    let day = 86_400_000;
    let now = 20_000 * day;
    let times = [
        i64::MIN,
        -1,
        0,
        now - 7 * day - 1,
        now - 7 * day,
        now - 7 * day + 1,
        now - day,
        now,
        now + 1,
        i64::MAX,
    ];
    for at in [now, 0, i64::MIN, i64::MAX] {
        for created in times.into_iter().map(Some).chain([None]) {
            for days in [0, 1, 7, 8, u32::MAX] {
                assert_eq!(
                    old_enough(created, at, days),
                    old_old_enough(created, at, days),
                    "{created:?} at {at}, {days} days"
                );
            }
        }
    }
}

#[test]
fn lifetimes_match_the_old_comparisons() {
    let ages = [0, 1, 599, 600, 601].map(|s| s * SECOND);
    for age in ages.into_iter().chain([600 * SECOND + 1, u64::MAX]) {
        let old = Duration::from_nanos(age);
        for life in [60, 600, 900].map(Duration::from_secs) {
            let life_ns = u64::try_from(life.as_nanos()).unwrap();
            assert_eq!(within_life(age, life_ns), old < life);
        }
        for via_code in [false, true] {
            assert_eq!(
                may_change_methods(via_code, age),
                via_code && old <= Duration::from_secs(600)
            );
        }
    }
}

const SEQS: [u64; 5] = [0, 1, 2, 3, u64::MAX];

fn tombs() -> impl Iterator<Item = AccountRevokes> {
    SEQS.into_iter().flat_map(|seq_all| {
        SEQS.into_iter().map(move |seq_except| AccountRevokes {
            seq_all,
            seq_except,
        })
    })
}

#[test]
fn revokes_cover_what_they_did() {
    for fence in SEQS {
        for family in SEQS.into_iter().map(Some).chain([None]) {
            for account in tombs().map(Some).chain([None]) {
                for kept in [false, true] {
                    let old = family.is_some_and(|seq| seq > fence)
                        || account
                            .is_some_and(|t| t.seq_all > fence || (t.seq_except > fence && !kept));
                    assert_eq!(revoked_since(family, account, kept, fence), old);
                }
            }
        }
    }
}

#[test]
fn sparing_one_family_leaves_the_old_tombstone() {
    for held in tombs() {
        for same_kept in [false, true] {
            let seq_all = if same_kept {
                held.seq_all
            } else {
                held.seq_all.max(held.seq_except)
            };
            let new = revoke_all_but(held, same_kept, 9);
            assert_eq!((new.seq_all, new.seq_except), (seq_all, 9));
        }
    }
}
