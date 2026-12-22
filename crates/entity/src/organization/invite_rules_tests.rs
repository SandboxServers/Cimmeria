//! The invite rules against the plain Rust they replaced, copied here as the
//! reference.

use super::invite_rules_kernel::*;
use super::{route_invite_request, InviteRoute, BASE_INVITE_REQUEST_FLAG};

const COUNTS: [usize; 6] = [0, 1, 4, 5, 6, usize::MAX];
const BOOLS: [bool; 2] = [false, true];

fn old_route(request_id: i32) -> Option<InviteRoute> {
    if request_id <= 0 {
        None
    } else if request_id & BASE_INVITE_REQUEST_FLAG != 0 {
        Some(InviteRoute::Base)
    } else {
        Some(InviteRoute::Cell)
    }
}

/// The interesting ids: around every power of two, both signs.
fn edge_ids() -> impl Iterator<Item = i32> {
    (0..32).flat_map(|bit| {
        let p = 1i64 << bit;
        [-p - 1, -p, -p + 1, p - 1, p, p + 1]
            .into_iter()
            .filter_map(|n| i32::try_from(n).ok())
    })
}

#[test]
fn routing_matches_the_old_rule() {
    // A prime stride covers the whole range in about 4 million steps.
    let sweep = (i64::from(i32::MIN)..=i64::from(i32::MAX)).step_by(1009);
    for id in sweep.map(|n| n as i32).chain(edge_ids()) {
        assert_eq!(route_invite_request(id), old_route(id), "{id:#x}");
    }
}

#[test]
fn issued_ids_match_the_old_counters_and_route_home() {
    for n in edge_ids().filter(|&n| n >= 1) {
        // The base's old counter: `n < FLAG` gives `FLAG | n`, then `n + 1`.
        let base = issue_request_id(InviteSide::Base, n);
        let old = (n < BASE_INVITE_REQUEST_FLAG).then(|| (BASE_INVITE_REQUEST_FLAG | n, n + 1));
        assert_eq!(base.map(|i| (i.request_id, i.next)), old, "{n:#x}");
        // The cell's: `n`, then `None` (now 2^29) once the next reaches FLAG.
        let cell = issue_request_id(InviteSide::Cell, n);
        let old = (n < BASE_INVITE_REQUEST_FLAG).then(|| (n, n + 1));
        assert_eq!(cell.map(|i| (i.request_id, i.next)), old, "{n:#x}");

        if let (Some(b), Some(c)) = (base, cell) {
            assert_eq!(route_invite_request(b.request_id), Some(InviteRoute::Base));
            assert_eq!(route_invite_request(c.request_id), Some(InviteRoute::Cell));
        }
    }
}

/// A counter that never held a valid number issues nothing. The old base rule
/// would have issued `FLAG | n`; the counter starts at 1, so it never happened.
#[test]
fn a_counter_below_one_issues_nothing() {
    for n in [0, -1, i32::MIN] {
        assert_eq!(issue_request_id(InviteSide::Base, n), None);
        assert_eq!(issue_request_id(InviteSide::Cell, n), None);
    }
}

fn old_squad_invite(
    target_in_squad: bool,
    squad: Option<InviterSquad>,
    from_this_inviter: bool,
    held: usize,
    sent: usize,
    ids_left: bool,
) -> InviteVerdict {
    if target_in_squad {
        return InviteVerdict::TargetInSquad;
    }
    if let Some(squad) = squad {
        if !squad.leads {
            return InviteVerdict::InviterNotLeader;
        }
        if squad.full {
            return InviteVerdict::SquadFull;
        }
    }
    if from_this_inviter {
        return InviteVerdict::DuplicatePending;
    }
    if held >= 5 {
        return InviteVerdict::InboxFull;
    }
    if sent >= 5 {
        return InviteVerdict::RateLimited;
    }
    if !ids_left {
        return InviteVerdict::IdsExhausted;
    }
    InviteVerdict::Allowed
}

#[test]
fn the_squad_invite_checks_match_the_old_order() {
    let squads = [
        None,
        Some((false, false)),
        Some((false, true)),
        Some((true, false)),
        Some((true, true)),
    ];
    for target in BOOLS {
        for squad in squads.map(|s| s.map(|(leads, full)| InviterSquad { leads, full })) {
            for dup in BOOLS {
                for held in COUNTS {
                    for sent in COUNTS {
                        for ids in BOOLS {
                            assert_eq!(
                                squad_invite(target, squad, dup, held, sent, ids),
                                old_squad_invite(target, squad, dup, held, sent, ids),
                            );
                        }
                    }
                }
            }
        }
    }
}

#[test]
fn the_shared_limits_match_the_old_ones() {
    for held in COUNTS {
        assert_eq!(may_send(held), held < 5);
        for dup in BOOLS {
            let allowed = invitee_has_room(dup, held) == InviteVerdict::Allowed;
            assert_eq!(allowed, !dup && held < 5);
        }
    }
    let window = 30_000_000_000;
    for age in [0, 1, window - 1, window, window + 1, u64::MAX] {
        assert_eq!(send_counts(age), age < window);
    }
}
