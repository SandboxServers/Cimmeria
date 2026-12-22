//! The join and ping rules against the plain Rust they replaced, copied here
//! as the reference.

use super::squad_join_kernel::*;

const BOOLS: [bool; 2] = [false, true];
const NEXT: [Option<i32>; 3] = [None, Some(0x4000_0000), Some(i32::MAX)];

/// No squad, or squad 7 or 8 in each state.
fn hosts() -> Vec<Option<HostSquad>> {
    let mut all = vec![None];
    for id in [7, 8] {
        for host_leads in BOOLS {
            for full in BOOLS {
                all.push(Some(HostSquad {
                    id,
                    host_leads,
                    full,
                }));
            }
        }
    }
    all
}

fn old_accept(
    invitee_in_squad: bool,
    invited_to: Option<i32>,
    invited_exists: bool,
    host: Option<HostSquad>,
    host_online: bool,
    next_id: Option<i32>,
) -> JoinPlan {
    if invitee_in_squad {
        return JoinPlan::AlreadyInSquad;
    }
    let target = match (invited_to, host.map(|h| h.id)) {
        (Some(_), _) if !invited_exists => return JoinPlan::SquadGone,
        (Some(sid), Some(now_sid)) if sid == now_sid => host,
        (Some(_), _) => return JoinPlan::HostLeft,
        (None, Some(_)) => host,
        (None, None) => None,
    };
    match target {
        Some(squad) => {
            if !squad.host_leads {
                return JoinPlan::HostNotLeader;
            }
            if squad.full {
                return JoinPlan::SquadFull;
            }
            JoinPlan::JoinSquad(squad.id)
        }
        None => {
            if !host_online {
                return JoinPlan::HostOffline;
            }
            let Some(sid) = next_id else {
                return JoinPlan::IdsExhausted;
            };
            JoinPlan::FoundSquad(sid)
        }
    }
}

#[test]
fn accepting_an_invite_matches_the_old_rule() {
    for in_squad in BOOLS {
        for invited_to in [None, Some(7)] {
            for exists in BOOLS {
                for host in hosts() {
                    for online in BOOLS {
                        for next in NEXT {
                            assert_eq!(
                                accept_invite(in_squad, invited_to, exists, host, online, next),
                                old_accept(in_squad, invited_to, exists, host, online, next),
                            );
                        }
                    }
                }
            }
        }
    }
}

fn old_gm_join(
    joiner: i32,
    host_id: i32,
    joiner_in_squad: bool,
    host: Option<HostSquad>,
    next_id: Option<i32>,
) -> JoinPlan {
    if joiner == host_id {
        return JoinPlan::SelfTarget;
    }
    if joiner_in_squad {
        return JoinPlan::AlreadyInSquad;
    }
    if let Some(squad) = host {
        if squad.full {
            return JoinPlan::SquadFull;
        }
        return JoinPlan::JoinSquad(squad.id);
    }
    next_id.map_or(JoinPlan::IdsExhausted, JoinPlan::FoundSquad)
}

#[test]
fn a_gm_join_matches_the_old_rule() {
    for host_id in [1, 2] {
        for in_squad in BOOLS {
            for host in hosts() {
                for next in NEXT {
                    assert_eq!(
                        gm_join(1, host_id, in_squad, host, next),
                        old_gm_join(1, host_id, in_squad, host, next),
                    );
                }
            }
        }
    }
}

#[test]
fn pings_match_the_old_rule() {
    let second = 1_000_000_000;
    let gaps = [0, 1, second - 1, second, second + 1, u64::MAX].map(Some);
    for own in [None, Some(7), Some(8)] {
        for since in gaps.into_iter().chain([None]) {
            let old = match own {
                None => PingVerdict::NotInSquad,
                Some(sid) if sid != 7 => PingVerdict::WrongSquad,
                Some(_) if since.is_some_and(|gap| gap < second) => PingVerdict::TooSoon,
                Some(_) => PingVerdict::Accepted,
            };
            assert_eq!(check_ping(own, 7, since), old);
        }
    }
}
