//! The quota and refresh rules against the plain Rust they replaced, copied
//! here as the reference.

use std::time::Duration;

use super::session_quota_kernel::*;

const SECOND: u64 = 1_000_000_000;

fn old_count(held: Option<HeldWindow>, limit: u32, window: Duration) -> QuotaStep {
    if limit == 0 {
        return QuotaStep::Unlimited;
    }
    let live = held.filter(|w| Duration::from_nanos(w.elapsed_ns) < window);
    let Some(w) = live else {
        return QuotaStep::Open;
    };
    if w.count >= limit {
        let left = window.saturating_sub(Duration::from_nanos(w.elapsed_ns));
        return QuotaStep::Retry(left.as_secs().saturating_add(1));
    }
    QuotaStep::Count(w.count + 1)
}

#[test]
fn counting_matches_the_old_quota() {
    for window in [60 * SECOND, 3_600 * SECOND] {
        let edges = [
            0,
            1,
            SECOND,
            window - SECOND,
            window - 1,
            window,
            window + 1,
            u64::MAX,
        ];
        for limit in [0, 1, 6, 30, u32::MAX] {
            for elapsed_ns in edges {
                for count in [0, 1, 5, 6, 7, 30, u32::MAX] {
                    let held = Some(HeldWindow { count, elapsed_ns });
                    assert_eq!(
                        count_request(held, limit, window),
                        old_count(held, limit, Duration::from_nanos(window)),
                        "{held:?} of {limit}"
                    );
                }
            }
            assert_eq!(
                count_request(None, limit, window),
                old_count(None, limit, Duration::from_nanos(window))
            );
        }
    }
}

fn old_refresh(iat: i64, exp: i64, now: i64, ttl: i64, cap: i64) -> RefreshStep {
    let elapsed = now.saturating_sub(iat).max(0);
    if elapsed >= cap {
        return RefreshStep::SessionOver(elapsed);
    }
    if exp <= now {
        return RefreshStep::TokenExpired;
    }
    RefreshStep::Renew((now + ttl).min(iat.saturating_add(cap)))
}

#[test]
fn refreshing_matches_the_old_rule() {
    let now = 1_700_000_000;
    let ttl = 8 * 3_600;
    for cap in [-1, 0, 1, ttl, 24 * 3_600, i64::MAX] {
        for minted in [
            i64::MIN,
            0,
            now - 24 * 3_600 - 1,
            now - 24 * 3_600,
            now - 24 * 3_600 + 1,
            now - ttl,
            now - 1,
            now,
            now + 1,
            now + 600,
            i64::MAX,
        ] {
            for expiry in [i64::MIN, now - 1, now, now + 1, now + ttl, i64::MAX] {
                assert_eq!(
                    refresh_token(minted, expiry, now, ttl, cap),
                    old_refresh(minted, expiry, now, ttl, cap),
                    "minted {minted}, expiry {expiry}, cap {cap}"
                );
            }
        }
    }
}
