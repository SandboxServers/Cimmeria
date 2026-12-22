//! The proven ring rules against copies of the Rust rules they replaced.

use super::ring_rules_kernel::*;

const STATES: [State; 8] = [
    State::Idle,
    State::SendWait,
    State::SendWarmup,
    State::RemoteLoadWait,
    State::RemoteWarmup,
    State::Cooldown,
    State::RecvWait,
    State::RecvWarmup,
];

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

/// The Python class constants, which the declaration order keeps.
#[test]
fn state_numbers_match_the_python_constants() {
    for (n, state) in STATES.into_iter().enumerate() {
        assert_eq!(state as usize, n);
    }
}

#[test]
fn trip_rules_match_the_old_rules() {
    for state in STATES {
        for listed in [false, true] {
            for destination in [0, 1, 2, -1] {
                let old = if !listed {
                    DestinationChoice::NotListed
                } else if destination == 1 {
                    DestinationChoice::SameRing
                } else if state != State::Idle {
                    DestinationChoice::SourceBusy
                } else {
                    DestinationChoice::Allowed
                };
                assert_eq!(destination_choice(listed, 1, destination, state), old);
            }
        }
        for back in [None, Some(1), Some(2)] {
            // `kick_off_warmup`: `RecvWait` and pointing back at the source.
            let old = matches!((state, back), (State::RecvWait, Some(b)) if b == 1);
            assert_eq!(holds_place_for(state, back, 1), old);
            // `abort_pair`'s peer arms.
            let old = match (back, state) {
                (Some(b), s) if b == 1 && s != State::Idle => PeerStep::ResetPeer,
                (_, s) if s != State::Idle => PeerStep::LeavePeer,
                _ => PeerStep::PeerAlreadyIdle,
            };
            assert_eq!(peer_step(1, back, state), old);
        }
        for a in 0..3usize {
            assert_eq!(should_start(state, a), state == State::SendWait && a != 0);
            for b in 0..3usize {
                assert_eq!(
                    everyone_loaded(state, a, b),
                    state == State::RemoteLoadWait && a == b
                );
                for c in 0..2usize {
                    for part in [false, true] {
                        let old = part
                            && a == 0
                            && b == 0
                            && c == 0
                            && matches!(state, State::SendWait | State::SendWarmup);
                        assert_eq!(is_abandoned(state, part, a, b, c), old);
                    }
                }
            }
        }
        for expected in [false, true] {
            assert_eq!(
                takes_arrival(state, expected),
                state == State::RemoteLoadWait && expected
            );
        }
    }
}

/// `elapsed_deadline` as it was: the first deadline whose time has come.
#[test]
fn deadlines_run_in_the_old_order() {
    for b in 0..1u32 << 5 {
        let order = [
            DueDeadline::HideDue,
            DueDeadline::WarmupDue,
            DueDeadline::RemoteWarmupDue,
            DueDeadline::CooldownDue,
            DueDeadline::StallDue,
        ];
        let old = (0..5)
            .find(|&i| bit(b, i))
            .map_or(DueDeadline::NoneDue, |i| order[i as usize]);
        assert_eq!(
            due_deadline(bit(b, 0), bit(b, 1), bit(b, 2), bit(b, 3), bit(b, 4)),
            old
        );
    }
    assert!(!is_due(None));
    assert!(is_due(Some(0)));
    assert!(!is_due(Some(1)));
}
