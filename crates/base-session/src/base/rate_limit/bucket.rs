//! One token bucket, on a caller-supplied clock.
//!
//! Integer tokens and whole refill periods, so a test that steps the clock by
//! exact durations gets exact answers (no `f64` drift at the boundary).
//!
//! The arithmetic lives in `rate_limit_kernel`, generated from
//! `rate_limit_kernel.pf`, where it is proven for every input. This file owns
//! the clock: it turns instants into elapsed nanoseconds and moves
//! `last_refill` by what the kernel returns. Durations past `u64::MAX` ns
//! (~584 years) saturate on the way in.

use std::time::{Duration, Instant};

use super::limits::{BucketSpec, NOTIFY_INTERVAL};
use super::rate_limit_kernel::{self, BucketLevel};
use super::RateDecision;

/// A per-player, per-category token bucket. Starts full.
#[derive(Debug, Clone)]
pub struct TokenBucket {
    spec: BucketSpec,
    /// Tokens left. Never more than `spec.burst`.
    level: BucketLevel,
    /// The instant the last whole token was credited. Partial progress
    /// towards the next token is kept by advancing this by whole periods
    /// only, never to `now`, unless the bucket filled.
    last_refill: Instant,
    /// When the last `notify: true` was handed out.
    last_notify: Option<Instant>,
}

impl TokenBucket {
    pub fn new(spec: BucketSpec, now: Instant) -> Self {
        Self {
            spec,
            level: rate_limit_kernel::full_bucket(u64::from(spec.burst)),
            last_refill: now,
            last_notify: None,
        }
    }

    /// Take one token if there is one. An `Instant` earlier than one this
    /// bucket has already seen counts as no time passing.
    pub fn check(&mut self, now: Instant) -> RateDecision {
        self.refill(now);
        let (level, taken) = rate_limit_kernel::take_token(self.level);
        self.level = level;
        if taken {
            return RateDecision::Allowed;
        }
        let notify = rate_limit_kernel::should_notify(
            self.last_notify.is_some(),
            self.last_notify.map_or(0, |t| elapsed_ns(t, now)),
            saturating_ns(NOTIFY_INTERVAL),
        );
        if notify {
            self.last_notify = Some(now);
        }
        RateDecision::Limited { notify }
    }

    /// Tokens left now (as of the last `check`).
    pub fn tokens(&self) -> u32 {
        // Lossless: the level is proven to fit a u32.
        self.level.tokens() as u32
    }

    /// This bucket's burst and refill period.
    pub fn spec(&self) -> BucketSpec {
        self.spec
    }

    /// How long until the next token is credited, from `now`. Zero when the
    /// bucket is full, and never more than one refill period: a `now` earlier
    /// than the last credit counts as no time passing, as in [`Self::check`].
    pub fn until_next_token(&self, now: Instant) -> Duration {
        Duration::from_nanos(rate_limit_kernel::until_next_token_ns(
            self.level.tokens(),
            self.level.burst(),
            elapsed_ns(self.last_refill, now),
            saturating_ns(self.spec.refill_every),
        ))
    }

    fn refill(&mut self, now: Instant) {
        let step = rate_limit_kernel::refill_bucket(
            self.level,
            elapsed_ns(self.last_refill, now),
            saturating_ns(self.spec.refill_every),
        );
        self.level = step.level();
        if step.restart_period() {
            // Full: time spent full earns nothing, so restart the period here.
            self.last_refill = now.max(self.last_refill);
        } else {
            // At most the time elapsed, so this never passes `now`.
            self.last_refill += Duration::from_nanos(step.advance_ns());
        }
    }
}

/// Whole nanoseconds from `earlier` to `now`, zero if `now` is the earlier.
fn elapsed_ns(earlier: Instant, now: Instant) -> u64 {
    saturating_ns(now.saturating_duration_since(earlier))
}

/// Whole nanoseconds in `value`, saturating at `u64::MAX` (~584 years)
/// instead of wrapping.
fn saturating_ns(value: Duration) -> u64 {
    u64::try_from(value.as_nanos()).unwrap_or(u64::MAX)
}

#[cfg(test)]
mod kernel_bridge_tests {
    use super::*;

    /// Past `u64::MAX` nanoseconds, so it saturates on the way into the kernel.
    const THOUSAND_YEARS: Duration = Duration::from_secs(1_000 * 365 * 86_400);

    fn bucket(burst: u32, refill_every: Duration, now: Instant) -> TokenBucket {
        TokenBucket::new(
            BucketSpec {
                burst,
                refill_every,
            },
            now,
        )
    }

    fn drain(bucket: &mut TokenBucket, now: Instant) {
        for _ in 0..bucket.tokens() {
            assert_eq!(bucket.check(now), RateDecision::Allowed);
        }
    }

    #[test]
    fn zero_burst_never_allows_and_still_throttles_notify() {
        let t0 = Instant::now();
        let mut b = bucket(0, Duration::from_secs(1), t0);
        assert_eq!(b.check(t0), RateDecision::Limited { notify: true });
        let almost = t0 + NOTIFY_INTERVAL - Duration::from_nanos(1);
        assert_eq!(b.check(almost), RateDecision::Limited { notify: false });
        let due = t0 + NOTIFY_INTERVAL;
        assert_eq!(b.check(due), RateDecision::Limited { notify: true });
        assert_eq!(b.tokens(), 0);
        assert_eq!(b.until_next_token(due), Duration::ZERO);
    }

    #[test]
    fn zero_refill_period_credits_each_nanosecond_once() {
        let t0 = Instant::now();
        let mut b = bucket(5, Duration::ZERO, t0);
        drain(&mut b, t0);
        assert_eq!(b.check(t0), RateDecision::Limited { notify: true });
        assert_eq!(b.until_next_token(t0), Duration::ZERO);

        // 2 ns earn two tokens, and the same 2 ns must not earn them again.
        let t1 = t0 + Duration::from_nanos(2);
        assert_eq!(b.check(t1), RateDecision::Allowed);
        assert_eq!(b.check(t1), RateDecision::Allowed);
        assert_eq!(b.check(t1), RateDecision::Limited { notify: false });
    }

    #[test]
    fn huge_elapsed_and_huge_period_saturate_without_panicking() {
        let t0 = Instant::now();
        let mut b = bucket(3, Duration::from_nanos(1), t0);
        drain(&mut b, t0);
        let later = t0 + THOUSAND_YEARS;
        assert_eq!(b.check(later), RateDecision::Allowed);
        assert_eq!(b.tokens(), 2, "a long idle fills to the burst, no further");
        // Filling restarted the period at `later`, not 584 years after `t0`.
        drain(&mut b, later);
        assert!(matches!(b.check(later), RateDecision::Limited { .. }));

        // `last_refill + Duration::MAX` does not fit an `Instant`.
        let mut b = bucket(1, Duration::MAX, t0);
        drain(&mut b, t0);
        assert_eq!(b.until_next_token(t0), Duration::from_nanos(u64::MAX));
    }

    #[test]
    fn partial_period_carries_over_exactly() {
        let period = Duration::from_secs(10);
        let t0 = Instant::now();
        let mut b = bucket(5, period, t0);
        drain(&mut b, t0);

        // 2.7 periods: two tokens, and 0.7 of a period kept.
        let t1 = t0 + Duration::from_secs(27);
        assert_eq!(b.check(t1), RateDecision::Allowed);
        assert_eq!(b.tokens(), 1);
        assert_eq!(b.until_next_token(t1), Duration::from_secs(3));
        drain(&mut b, t1);

        let due = t1 + Duration::from_secs(3);
        let almost = due - Duration::from_micros(1);
        assert!(matches!(b.check(almost), RateDecision::Limited { .. }));
        assert_eq!(b.until_next_token(almost), Duration::from_micros(1));
        assert_eq!(b.check(due), RateDecision::Allowed);
        assert_eq!(b.until_next_token(due), period);
    }

    #[test]
    fn an_earlier_now_never_waits_longer_than_one_period() {
        let period = Duration::from_secs(10);
        let t0 = Instant::now() + Duration::from_secs(60);
        let mut b = bucket(2, period, t0);
        drain(&mut b, t0);
        let earlier = t0 - Duration::from_secs(30);
        assert_eq!(b.until_next_token(earlier), period);
    }
}
