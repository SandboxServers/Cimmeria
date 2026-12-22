//! The proven mission rules against copies of the Rust rules they replaced.

use crate::mission_rules_kernel::*;
use crate::missions::*;

const COUNTS: [i32; 7] = [i32::MIN, -1, 0, 1, 2, 5, i32::MAX];

#[test]
fn accepting_and_abandoning_match_the_old_rules() {
    for status in i8::MIN..=i8::MAX {
        let phase = mission_phase(status);
        for repeats in COUNTS {
            for num_repeats in COUNTS {
                for again in [false, true] {
                    // `accept_mission`'s offer guard as it was.
                    let old = match status {
                        MISSION_ACTIVE => AcceptCheck::AlreadyActive,
                        MISSION_FAILED if !again => AcceptCheck::FailedForGood,
                        MISSION_COMPLETED if repeats > num_repeats => AcceptCheck::RepeatCapReached,
                        _ => AcceptCheck::MayAccept,
                    };
                    assert_eq!(accept_check(phase, repeats, num_repeats, again), old);
                }
            }
            // `MissionManager::abandon_mission` as it was.
            let old = if status != MISSION_ACTIVE {
                AbandonStep::NotActive
            } else if repeats > 0 {
                AbandonStep::KeepRunCount
            } else {
                AbandonStep::RemoveRecord
            };
            assert_eq!(abandon_step(phase, repeats), old);
        }
    }
}

/// The old code added with `+= 1`, which overflowed at `i32::MAX`.
#[test]
fn run_count_stops_at_the_largest_value() {
    for repeats in COUNTS {
        assert_eq!(count_run(repeats), repeats.saturating_add(1));
    }
}

/// `complete_objective`'s completion test as it was, over every step of up to
/// four objectives.
#[test]
fn step_outcome_matches_the_old_rule() {
    for n in 0..=4u32 {
        for bits in 0..1u32 << (2 * n) {
            let objectives: Vec<(bool, bool)> = (0..n)
                .map(|i| (bits >> (2 * i) & 1 != 0, bits >> (2 * i + 1) & 1 != 0))
                .collect();
            let required = objectives.iter().filter(|(optional, _)| !optional).count();
            let all_done = objectives
                .iter()
                .filter(|(optional, _)| !optional)
                .all(|(_, done)| *done);
            let open = objectives
                .iter()
                .filter(|(optional, done)| !optional && !done)
                .count();
            let outcome = step_outcome(required, open);
            assert_eq!(outcome != StepOutcome::Continue, all_done);
            assert_eq!(
                outcome == StepOutcome::FinishedNoneRequired,
                all_done && required == 0
            );
        }
    }
}

#[test]
fn an_unreadable_tracker_is_reported_before_a_loading_one() {
    assert_eq!(tracker_lock(true, true), TrackerLock::Unreadable);
    assert_eq!(tracker_lock(true, false), TrackerLock::Unreadable);
    assert_eq!(tracker_lock(false, true), TrackerLock::StillLoading);
    assert_eq!(tracker_lock(false, false), TrackerLock::Open);
}
