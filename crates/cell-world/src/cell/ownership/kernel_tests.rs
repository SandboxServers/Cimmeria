//! The ownership and loot rules against the ones their kernels replaced.

use std::collections::{BTreeMap, BTreeSet};
use std::time::{Duration, Instant};

use super::loot_kernel::*;
use super::*;

const SECOND: Duration = Duration::from_secs(1);
const P1: Attacker = Attacker::Player {
    entity_id: 101,
    player_id: 1,
};
const P2: Attacker = Attacker::Player {
    entity_id: 102,
    player_id: 2,
};
/// Player 1 after a relog.
const P1_AGAIN: Attacker = Attacker::Player {
    entity_id: 201,
    player_id: 1,
};
const N1: Attacker = Attacker::Npc { entity_id: 11 };
const N2: Attacker = Attacker::Npc { entity_id: 12 };

fn holder_of(attacker: Attacker) -> Holder {
    match attacker {
        Attacker::Player {
            entity_id,
            player_id,
        } => Holder::Player {
            entity_id,
            player_id,
        },
        Attacker::Npc { entity_id } => Holder::Npc { entity_id },
    }
}

/// The old tap: outcome, holder, and which clocks restarted (the tap and
/// presence clocks together, then the damage clock).
fn old_tap(
    held: Option<Attacker>,
    by: Attacker,
    squad: bool,
) -> (TapOutcome, Holder, bool, bool, bool) {
    let player = matches!(by, Attacker::Player { .. });
    let Some(held) = held else {
        let outcome = if player {
            TapOutcome::Tapped
        } else {
            TapOutcome::NpcHeld
        };
        return (outcome, holder_of(by), true, true, player);
    };
    match (holder_of(held), by) {
        (Holder::Npc { .. }, Attacker::Player { .. }) => {
            (TapOutcome::Replaced, holder_of(by), true, true, true)
        }
        (holder, Attacker::Npc { entity_id }) => (
            TapOutcome::Ignored,
            holder,
            false,
            holder == (Holder::Npc { entity_id }),
            false,
        ),
        (holder @ Holder::Player { player_id: h, .. }, Attacker::Player { player_id, .. }) => (
            TapOutcome::Contributed,
            holder,
            false,
            player_id == h || squad,
            true,
        ),
    }
}

#[test]
fn every_tap_matches_the_old_match() {
    let start = Instant::now();
    let now = start + SECOND;
    let all = [P1, P2, P1_AGAIN, N1, N2];
    for held in all.into_iter().map(Some).chain([None]) {
        for by in all {
            for squad in [false, true] {
                let mut state = held.map(|h| EncounterOwnership {
                    holder: holder_of(h),
                    tapped_at: start,
                    last_holder_damage: start,
                    last_presence: start,
                    contributors: BTreeMap::new(),
                });
                let outcome = on_damaging_hit_in_squad(&mut state, by, 5.0, now, squad);
                let s = state.expect("a hit always leaves a hold");
                assert_eq!(s.tapped_at, s.last_presence);
                let got = (
                    outcome,
                    s.holder,
                    s.tapped_at == now,
                    s.last_holder_damage == now,
                    !s.contributors.is_empty(),
                );
                assert_eq!(
                    got,
                    old_tap(held, by, squad),
                    "{held:?} hit by {by:?}, squad {squad}"
                );
            }
        }
    }
}

#[test]
fn expiry_matches_the_old_comparison() {
    let t0 = Instant::now();
    let nano = Duration::from_nanos(1);
    let expiry = 30 * SECOND;
    for holder in [holder_of(P1), holder_of(N1)] {
        for damage in [0, 10, 40] {
            for presence in [0, 10, 40] {
                let state = EncounterOwnership {
                    holder,
                    tapped_at: t0,
                    last_holder_damage: t0 + damage * SECOND,
                    last_presence: t0 + presence * SECOND,
                    contributors: BTreeMap::new(),
                };
                for at in [0, 10, 30, 40, 70, 90] {
                    for now in [t0 + at * SECOND, t0 + at * SECOND + SECOND - nano] {
                        let idle_since = match holder {
                            Holder::Player { .. } => {
                                state.last_holder_damage.max(state.last_presence)
                            }
                            Holder::Npc { .. } => state.last_holder_damage,
                        };
                        let old = now.saturating_duration_since(idle_since) >= expiry;
                        assert_eq!(is_expired(&state, now, expiry), old);
                    }
                }
            }
        }
    }
}

type People = Vec<(u32, i32)>;

/// The old `credit_set` for a player hold.
fn old_credit(owner: (u32, i32), facts: &CreditFacts) -> (Option<(u32, i32)>, People, People) {
    let mut members: BTreeMap<i32, u32> = BTreeMap::new();
    for &(eid, pid) in facts.members_in_range.iter().filter(|(_, p)| *p != owner.1) {
        members.entry(pid).or_insert(eid);
    }
    let mut contributors: BTreeMap<i32, u32> = BTreeMap::new();
    for &(eid, pid) in &facts.contributors_in_range {
        if pid != owner.1 && !members.contains_key(&pid) {
            contributors.entry(pid).or_insert(eid);
        }
    }
    if facts.mode == Some(ExceptionMode::Shared) {
        members.append(&mut contributors);
    }
    let list = |m: BTreeMap<i32, u32>| m.into_iter().map(|(pid, eid)| (eid, pid)).collect();
    (
        facts.owner_in_space.then_some(owner),
        list(members),
        list(contributors),
    )
}

/// Every split of four players over the squad and contributor lists, the
/// owner (player 2) among them.
#[test]
fn credit_and_shares_match_the_old_rules() {
    let owner = (102, 2);
    // A different entity id per list shows which list's id is kept.
    let pick = |mask: u32, base: u32| -> People {
        (0..4u32)
            .rev()
            .filter(|i| mask & (1 << i) != 0)
            .map(|i| (base + i, i as i32 + 1))
            .collect()
    };
    for squad in 0..16 {
        for damage in 0..16 {
            for owner_in_space in [false, true] {
                for mode in [
                    None,
                    Some(ExceptionMode::Shared),
                    Some(ExceptionMode::Scripted),
                ] {
                    let facts = CreditFacts {
                        owner_in_space,
                        members_in_range: pick(squad, 300),
                        contributors_in_range: pick(damage, 400),
                        mode,
                    };
                    let holder = Holder::Player {
                        entity_id: owner.0,
                        player_id: owner.1,
                    };
                    let set = credit_set(holder, &facts).expect("a player hold pays");
                    let (o, m, c) = old_credit(owner, &facts);
                    let n = u64::from(o.is_some()) + m.len() as u64;
                    for base in [0, 1, 7, 100, u64::MAX] {
                        let old: Vec<(u32, u64)> = if n == 0 || base == 0 {
                            Vec::new()
                        } else {
                            let paid = o.iter().chain(m.iter());
                            paid.map(|&(eid, _)| (eid, base / n)).collect()
                        };
                        assert_eq!(xp_shares(base, &set), old);
                    }
                    assert_eq!((set.owner, set.members, set.contributors), (o, m, c));
                }
            }
        }
    }
}

#[test]
fn may_take_matches_the_old_rule() {
    let t0 = Instant::now() + SECOND;
    let nano = Duration::from_nanos(1);
    for open_after in [Duration::ZERO, nano, 30 * SECOND] {
        let rights = LootRights {
            eligible: BTreeSet::from([1, 2]),
            assigned: BTreeMap::from([(0, 1), (1, 2), (2, 9)]),
            stamped_at: t0,
            open_after,
        };
        for now in [
            t0 - nano,
            t0,
            t0 + nano,
            t0 + 30 * SECOND - nano,
            t0 + 30 * SECOND,
        ] {
            for player in [1, 2, 3, 9] {
                for index in 0..4 {
                    let old = rights.eligible.contains(&player)
                        && match rights.assigned.get(&index) {
                            None => true,
                            Some(&h) => h == player || now >= t0 + open_after,
                        };
                    assert_eq!(rights.may_take(player, index, now), old);
                }
            }
        }
    }
}

/// `loot_reservation_secs` of 1e19 is a valid `Duration`. The old
/// `stamped_at + open_after` panicked on it; the item now just stays reserved.
#[test]
fn an_endless_reservation_does_not_panic() {
    let now = Instant::now();
    let rights = LootRights {
        eligible: BTreeSet::from([1, 2]),
        assigned: BTreeMap::from([(0, 1)]),
        stamped_at: now,
        open_after: Duration::from_secs_f32(1e19),
    };
    assert!(now.checked_add(rights.open_after).is_none());
    assert!(!rights.may_take(2, 0, now));
    assert!(rights.may_take(1, 0, now));
}

#[test]
fn dealing_matches_the_old_round_robin() {
    let order = [4, 7, 9];
    for players in 1..=order.len() {
        for n in 0..10usize {
            let old = order[..players][n % players];
            let turn = dealt_to(n as u32, players as u32).expect("someone is eligible");
            assert_eq!(order[turn as usize], old);
        }
    }
    assert_eq!(dealt_to(3, 0), None);
}

#[test]
fn quantity_matches_the_old_roll() {
    for (min, max) in [
        (1, 1),
        (1, 3),
        (0, 5),
        (3, 1),
        (-2, 2),
        (500, 500),
        (1, i32::MAX),
    ] {
        for random in [0, 1, 2, 3, 77, i32::MAX as u32, u32::MAX] {
            let old = if min >= max {
                min
            } else {
                min + (random % ((max - min + 1) as u32)) as i32
            };
            assert_eq!(rolled_quantity(min, max, random), old);
        }
    }
    // The old range did not fit an i32 here: a panic, or a wrap to 0.
    assert_eq!(rolled_quantity(0, i32::MAX, u32::MAX), i32::MAX);
}

#[test]
fn restore_and_after_take_match_the_old_checks() {
    for bits in 0..8 {
        let (a, b, c) = (bits & 1 != 0, bits & 2 != 0, bits & 4 != 0);
        for index in [-1, 0, 4, 5, 6] {
            let old = if !a || !b || index >= 5 {
                RestoreVerdict::CorpseChanged
            } else if c {
                RestoreVerdict::IndexTaken
            } else {
                RestoreVerdict::PutBack
            };
            assert_eq!(restore_verdict(a, b, index, 5, c), old);
        }
        let loot_empty = !a;
        let old = if loot_empty && b {
            AfterTake::SpendRoll
        } else if loot_empty && c {
            AfterTake::CloseWindow
        } else if loot_empty {
            AfterTake::CorpseEmpty
        } else {
            AfterTake::Refresh
        };
        assert_eq!(after_take(a, b, c), old);
    }
}
