//! Pins the missed-tick behaviour of the cell tick interval (NM-A24, flipped by NM-A25).

use std::time::Duration;

use super::super::tick_timing::{movement_step_scale, tick_interval, TICK_PERIOD};

/// The stall applied after the second tick: six periods' worth of missed ticks.
const STALL: Duration = Duration::from_millis(600);

/// NM-A25: `Delay`. After the stall every tick comes at least TICK_PERIOD after the one before.
#[tokio::test(start_paused = true)]
async fn a_slow_tick_is_not_followed_by_a_burst() {
    let mut interval = tick_interval();
    interval.tick().await;
    interval.tick().await;

    tokio::time::advance(STALL).await;
    let mut ticks = Vec::new();
    for _ in 0..8 {
        interval.tick().await;
        ticks.push(tokio::time::Instant::now());
    }

    for pair in ticks.windows(2) {
        assert!(
            pair[1] - pair[0] >= TICK_PERIOD,
            "missed ticks burst after the stall: {ticks:?}"
        );
    }
}

/// NM-A25: the movement step covers the elapsed periods, up to four.
#[test]
fn the_step_scale_counts_missed_periods_up_to_four() {
    let cases = [
        (0, 1.0),
        (100, 1.0),
        (105, 1.0),
        (150, 1.5),
        (200, 2.0),
        (350, 3.5),
        (400, 4.0),
        (600, 4.0),
        (10_000, 4.0),
    ];
    for (ms, want) in cases {
        assert_eq!(
            movement_step_scale(Duration::from_millis(ms)),
            want,
            "{ms} ms"
        );
    }
}
