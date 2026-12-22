//! Clock values as the whole nanoseconds the duel and ownership kernels compare.

use std::time::{Duration, Instant};

/// `d` in nanoseconds. A `u64` holds more than 500 years of them; anything
/// longer is held at the largest value.
pub(in crate::cell) fn nanos(d: Duration) -> u64 {
    u64::try_from(d.as_nanos()).unwrap_or(u64::MAX)
}

/// Nanoseconds from `now` to `deadline`: 0 once the deadline is here or past.
pub(super) fn nanos_left(deadline: Instant, now: Instant) -> u64 {
    nanos(deadline.saturating_duration_since(now))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The deadline instant itself has no time left, so `now >= deadline`
    /// and a zero here are the same test.
    #[test]
    fn nanos_left_is_zero_from_the_deadline_on() {
        let deadline = Instant::now() + Duration::from_secs(1);
        let one = Duration::from_nanos(1);
        assert_eq!(nanos_left(deadline, deadline - one), 1);
        assert_eq!(nanos_left(deadline, deadline), 0);
        assert_eq!(nanos_left(deadline, deadline + one), 0);
        assert_eq!(nanos(Duration::MAX), u64::MAX);
    }
}
