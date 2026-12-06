//! The pure ownership rules (OWNER DECISION D-NM63; RECONSTRUCTED, NOT TESTED
//! LIVE). Nothing here reads the space manager or the clock: the caller passes
//! `now`, and the facts the kill needs, so each rule is a plain function.

use std::collections::BTreeMap;
use std::time::{Duration, Instant};

use super::{Contribution, EncounterOwnership, ExceptionMode, Holder, TapOutcome};

/// The attacker as the tap sees it, already mapped (pet/summon -> owner).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Attacker {
    Player { entity_id: u32, player_id: i32 },
    Npc { entity_id: u32 },
}

/// Apply one damaging hit (`damage` > 0, caller guarantees) to `state`.
/// `on_damaging_hit` is this with `same_squad_as_holder` false.
pub fn on_damaging_hit(
    state: &mut Option<EncounterOwnership>,
    attacker: Attacker,
    damage: f32,
    now: Instant,
) -> TapOutcome {
    on_damaging_hit_in_squad(state, attacker, damage, now, false)
}

/// Apply one damaging hit (`damage` > 0, caller guarantees) to `state`, where
/// `same_squad_as_holder` says whether a player attacker is in the holder's
/// squad (items 1 and 9: a squad hit keeps a player hold alive).
///
/// `None` + Player -> a player hold, `Tapped`; `None` + Npc -> an NPC hold,
/// `NpcHeld`. An NPC hold + Player -> `Replaced`. An NPC hold + Npc, or a player
/// hold + Npc -> `Ignored`. A player hold + Player -> `Contributed`, refreshing
/// `last_holder_damage` for the holder or a squad member.
pub fn on_damaging_hit_in_squad(
    state: &mut Option<EncounterOwnership>,
    attacker: Attacker,
    damage: f32,
    now: Instant,
    same_squad_as_holder: bool,
) -> TapOutcome {
    let own = match state {
        None => {
            let (own, outcome) = first_hit(attacker, damage, now);
            *state = Some(own);
            return outcome;
        }
        Some(own) => own,
    };
    match (own.holder, attacker) {
        (
            Holder::Npc { .. },
            Attacker::Player {
                entity_id,
                player_id,
            },
        ) => {
            own.holder = Holder::Player {
                entity_id,
                player_id,
            };
            own.tapped_at = now;
            own.last_holder_damage = now;
            own.last_presence = now;
            record(&mut own.contributors, entity_id, player_id, damage);
            TapOutcome::Replaced
        }
        (_, Attacker::Npc { entity_id }) => {
            // Only the NPC that holds the target refreshes its own damage time.
            if own.holder == (Holder::Npc { entity_id }) {
                own.last_holder_damage = now;
            }
            TapOutcome::Ignored
        }
        (
            Holder::Player {
                player_id: holder_pid,
                ..
            },
            Attacker::Player {
                entity_id,
                player_id,
            },
        ) => {
            record(&mut own.contributors, entity_id, player_id, damage);
            if player_id == holder_pid || same_squad_as_holder {
                own.last_holder_damage = now;
            }
            TapOutcome::Contributed
        }
    }
}

/// The state a first hit on an untapped NPC creates, and its outcome.
fn first_hit(attacker: Attacker, damage: f32, now: Instant) -> (EncounterOwnership, TapOutcome) {
    match attacker {
        Attacker::Player {
            entity_id,
            player_id,
        } => {
            let mut own = fresh(
                Holder::Player {
                    entity_id,
                    player_id,
                },
                now,
            );
            record(&mut own.contributors, entity_id, player_id, damage);
            (own, TapOutcome::Tapped)
        }
        Attacker::Npc { entity_id } => (fresh(Holder::Npc { entity_id }, now), TapOutcome::NpcHeld),
    }
}

/// A new ownership with no contributors, every clock set to `now`.
fn fresh(holder: Holder, now: Instant) -> EncounterOwnership {
    EncounterOwnership {
        holder,
        tapped_at: now,
        last_holder_damage: now,
        last_presence: now,
        contributors: BTreeMap::new(),
    }
}

/// Adds `damage` to the player's contribution, keyed by player_id.
fn record(
    contributors: &mut BTreeMap<i32, Contribution>,
    entity_id: u32,
    player_id: i32,
    damage: f32,
) {
    let entry = contributors.entry(player_id).or_insert(Contribution {
        entity_id,
        damage: 0.0,
    });
    entry.entity_id = entity_id;
    entry.damage += damage;
}

/// Item 6/7/9: a player hold expires when neither damage nor presence was
/// seen for `expiry`. An NPC hold expires `expiry` after its last damage.
pub fn is_expired(state: &EncounterOwnership, now: Instant, expiry: Duration) -> bool {
    let idle_since = match state.holder {
        Holder::Player { .. } => state.last_holder_damage.max(state.last_presence),
        Holder::Npc { .. } => state.last_holder_damage,
    };
    now.saturating_duration_since(idle_since) >= expiry
}

/// The kill's facts, gathered by the caller (O03e). `members_in_range` are the
/// owner's squad members, `contributors_in_range` the damage contributors, both
/// as (entity_id, player_id) and both already filtered to the NPC's range.
pub struct CreditFacts {
    pub owner_in_space: bool,
    pub members_in_range: Vec<(u32, i32)>,
    pub contributors_in_range: Vec<(u32, i32)>,
    pub mode: Option<ExceptionMode>,
}

/// Who a kill credits: the owner, the squad members and the contributors, each
/// as (entity_id, player_id).
pub struct CreditSet {
    pub owner: Option<(u32, i32)>,
    pub members: Vec<(u32, i32)>,
    pub contributors: Vec<(u32, i32)>,
}

/// Owner first, members (excluding the owner) sorted by player_id, contributors
/// excluding anyone already in owner/members, sorted by player_id. `Shared`
/// moves every in-range contributor into `members`. `Scripted` is not special
/// here; the script decides the credit (O03f). None for an NPC hold (item 15).
pub fn credit_set(holder: Holder, facts: &CreditFacts) -> Option<CreditSet> {
    let Holder::Player {
        entity_id: owner_eid,
        player_id: owner_pid,
    } = holder
    else {
        return None;
    };
    let owner = facts.owner_in_space.then_some((owner_eid, owner_pid));
    let mut members: BTreeMap<i32, u32> = BTreeMap::new();
    for &(eid, pid) in facts
        .members_in_range
        .iter()
        .filter(|(_, pid)| *pid != owner_pid)
    {
        members.entry(pid).or_insert(eid);
    }
    let mut contributors: BTreeMap<i32, u32> = BTreeMap::new();
    for &(eid, pid) in &facts.contributors_in_range {
        if pid != owner_pid && !members.contains_key(&pid) {
            contributors.entry(pid).or_insert(eid);
        }
    }
    if facts.mode == Some(ExceptionMode::Shared) {
        members.append(&mut contributors);
    }
    Some(CreditSet {
        owner,
        members: members.into_iter().map(|(pid, eid)| (eid, pid)).collect(),
        contributors: contributors
            .into_iter()
            .map(|(pid, eid)| (eid, pid))
            .collect(),
    })
}

/// floor(base / n) for n = owner(0|1) + members.len(); 0 recipients -> empty.
/// The owner comes first, then the members. A `base_xp` of 0 gives nothing.
pub fn xp_shares(base_xp: u64, set: &CreditSet) -> Vec<(u32, u64)> {
    let n = set.owner.is_some() as u64 + set.members.len() as u64;
    if n == 0 || base_xp == 0 {
        return Vec::new();
    }
    set.owner
        .iter()
        .chain(set.members.iter())
        .map(|&(eid, _)| (eid, base_xp / n))
        .collect()
}
