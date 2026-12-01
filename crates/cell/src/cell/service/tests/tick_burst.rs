//! Pins the missed-tick behaviour of the cell tick interval (NM-A24).

use std::time::Duration;

use super::super::tick_timing::{tick_interval, TICK_PERIOD};

/// The stall applied after the second tick: six periods' worth of missed ticks.
const STALL: Duration = Duration::from_millis(600);

/// Pins current behaviour (NM-A24): tokio's default Burst; NM-A25 flips it.
#[tokio::test(start_paused = true)]
async fn a_slow_tick_is_followed_by_a_burst_of_missed_ticks() {
    let mut interval = tick_interval();
    interval.tick().await;
    interval.tick().await;

    tokio::time::advance(STALL).await;
    let mut previous = tokio::time::Instant::now();
    let mut ticks = Vec::new();
    for _ in 0..8 {
        interval.tick().await;
        ticks.push(tokio::time::Instant::now());
    }

    // The missed ticks return at once: the clock does not move for them.
    let burst = ticks
        .iter()
        .filter(|at| {
            let same = **at == previous;
            previous = **at;
            same
        })
        .count();
    assert!(
        burst >= 4,
        "expected at least 4 back-to-back missed ticks, got {burst}: {ticks:?}"
    );

    // Once the burst has drained, the schedule resumes at TICK_PERIOD spacing.
    assert_eq!(
        ticks[7] - ticks[6],
        TICK_PERIOD,
        "schedule did not resume: {ticks:?}"
    );
    assert_eq!(
        ticks[6] - ticks[5],
        TICK_PERIOD,
        "schedule did not resume: {ticks:?}"
    );
}
