//! The session rules against the plain Rust they replaced, copied here as the
//! reference.

use std::time::Duration;

use super::session_rules_kernel::*;

const BOOLS: [bool; 2] = [false, true];

#[test]
fn admission_matches_the_old_accept_rule() {
    for slots in 0..5 {
        for used in 0..6 {
            for any_session in BOOLS {
                let old = if slots == 0 {
                    if any_session {
                        Admission::UnexpectedPeerWithSessions
                    } else {
                        Admission::UnexpectedPeer
                    }
                } else if used >= slots {
                    Admission::NoFreeTicket
                } else {
                    Admission::Admit(used + 1)
                };
                assert_eq!(admit(slots, used, any_session), old);
            }
        }
    }
}

fn old_claim(session: Option<ClaimFacts>) -> ClaimVerdict {
    let Some(session) = session else {
        return ClaimVerdict::NoSession;
    };
    if !session.ticket_matches {
        return ClaimVerdict::WrongTicket;
    }
    if !session.game_matches {
        return ClaimVerdict::WrongGame;
    }
    if session.connected {
        return ClaimVerdict::AlreadyClaimed;
    }
    ClaimVerdict::Claimed
}

#[test]
fn claiming_matches_the_old_order() {
    assert_eq!(claim(None), old_claim(None));
    for ticket_matches in BOOLS {
        for game_matches in BOOLS {
            for connected in BOOLS {
                let session = Some(ClaimFacts {
                    ticket_matches,
                    game_matches,
                    connected,
                });
                assert_eq!(claim(session), old_claim(session));
            }
        }
    }
}

fn old_result_counts(result_code: u8, session: Option<ResultFacts>) -> bool {
    if result_code > 2 {
        return false;
    }
    let Some(s) = session else {
        return false;
    };
    if !s.ticket_matches
        || !s.player_matches
        || s.instance != s.claimed_instance
        || !s.connected
        || s.already_reported
        || s.canceled
        || s.instance == 0
    {
        return false;
    }
    true
}

#[test]
fn results_count_when_they_did() {
    for result_code in 0..=u8::MAX {
        assert!(!result_counts(result_code, None));
        for bits in 0..32u8 {
            let bit = |n: u8| bits & (1 << n) != 0;
            for (claimed_instance, instance) in [(0, 0), (0, 7), (7, 0), (7, 7), (7, 8)] {
                let session = Some(ResultFacts {
                    ticket_matches: bit(0),
                    player_matches: bit(1),
                    claimed_instance,
                    instance,
                    connected: bit(2),
                    already_reported: bit(3),
                    canceled: bit(4),
                });
                assert_eq!(
                    result_counts(result_code, session),
                    old_result_counts(result_code, session),
                );
            }
        }
    }
}

#[test]
fn the_sweep_drops_what_it_did() {
    let ttl = super::session::PENDING_SESSION_TTL;
    let ttl_ns = u64::try_from(ttl.as_nanos()).unwrap();
    for connected in BOOLS {
        for age in [0, 1, ttl_ns - 1, ttl_ns, ttl_ns + 1, u64::MAX] {
            let old = !connected && Duration::from_nanos(age) >= ttl;
            assert_eq!(pending_expired(connected, age, ttl_ns), old);
        }
    }
}
