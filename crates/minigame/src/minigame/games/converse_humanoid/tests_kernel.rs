//! `converse_rules_kernel` against the rules it replaced, kept here as they
//! were written before the kernel.

use super::converse_rules_kernel::{
    free_container, hand_points, judge_container, judge_hand_end, judge_new_hand, judge_pair,
    npc_has_answered, HandEnd, NewHandVerdict, PairVerdict,
};

/// 8 is a tie (same suit), 0 to 3 the NPC wins, 4 to 7 the player wins.
fn old_dominance(player: f64, npc: f64) -> i64 {
    (player.floor() as i64 - npc.floor() as i64 + 8).rem_euclid(9)
}

fn old_pair(player: u8, npc: u8) -> PairVerdict {
    match old_dominance(f64::from(player) + 0.2, f64::from(npc) + 0.1) {
        8 => PairVerdict::Nobody,
        d if d < 4 => PairVerdict::Npc,
        _ => PairVerdict::Player,
    }
}

/// Every flag list of up to four containers.
fn tables() -> impl Iterator<Item = Vec<bool>> {
    (0..=4usize).flat_map(|len| {
        (0..1u8 << len).map(move |bits| (0..len).map(|i| bits >> i & 1 == 1).collect())
    })
}

#[test]
fn pairs_and_containers_match_the_old_dominance() {
    for player in 0..=u8::MAX {
        for npc in 0..=u8::MAX {
            let old = old_pair(player, npc);
            assert_eq!(judge_pair(player, npc), old, "{player} against {npc}");
            assert_eq!(judge_container(Some(player), Some(npc)), old);
        }
        assert_eq!(judge_container(Some(player), None), PairVerdict::Player);
        assert_eq!(judge_container(None, Some(player)), PairVerdict::Player);
    }
    assert_eq!(judge_container(None, None), PairVerdict::Nobody);
    for total in 1..=3 {
        for won in 0..=total {
            assert_eq!(hand_points(won, total), won + u32::from(won == total));
        }
    }
}

#[test]
fn containers_are_chosen_as_before() {
    for empty in tables() {
        assert_eq!(free_container(&empty, None), empty.iter().position(|&e| e));
        for wanted in 0..6 {
            let old = (wanted < empty.len() && empty[wanted]).then_some(wanted);
            assert_eq!(
                free_container(&empty, Some(wanted)),
                old,
                "{wanted} {empty:?}"
            );
        }
        for npc_empty in tables().filter(|npc| npc.len() == empty.len()) {
            let old = (0..empty.len()).all(|c| empty[c] || !npc_empty[c]);
            assert_eq!(npc_has_answered(&empty, &npc_empty), old);
        }
    }
}

#[test]
fn hand_ends_match_the_old_branches() {
    for cards in [3, 4, 6, 9] {
        for player in 0..=cards {
            for npc in 0..=cards {
                for bits in 0..4u8 {
                    let (player_idle, npc_played) = (bits & 1 == 0, bits & 2 != 0);
                    let old = if player == cards && npc == cards {
                        HandEnd::DealOver
                    } else if player == 0 || (player_idle && (npc == cards || npc_played)) {
                        HandEnd::Lost
                    } else {
                        HandEnd::GoesOn
                    };
                    let new = judge_hand_end(cards, player, npc, !player_idle, npc_played);
                    assert_eq!(new, old, "{player} and {npc} of {cards}, {bits}");
                }
            }
        }
    }
    for bits in 0..16u8 {
        let [running, awaiting, can_answer, answered] = [1, 2, 4, 8].map(|bit| bits & bit != 0);
        let old = if !running {
            NewHandVerdict::NotRunning
        } else if awaiting {
            NewHandVerdict::AwaitingReset
        } else if can_answer && !answered {
            NewHandVerdict::NpcNotAnswered
        } else {
            NewHandVerdict::Ends
        };
        assert_eq!(judge_new_hand(running, awaiting, can_answer, answered), old);
    }
}
