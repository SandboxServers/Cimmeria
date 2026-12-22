//! The pure ownership rules (OWNER DECISION D-NM63; RECONSTRUCTED, NOT TESTED
//! LIVE). Nothing here reads the space manager or the clock: the caller passes
//! `now`, and the facts the kill needs, so each rule is a plain function. The
//! decisions are in `ownership_kernel.pf`; this module applies them.

use std::collections::BTreeMap;
use std::time::{Duration, Instant};

use super::ownership_kernel::{
    credit_role, hold_expired, plan_tap, split_xp, CreditRole, CurrentHold, TapOutcome,
};
use super::{Contribution, EncounterOwnership, ExceptionMode, Holder};
use crate::cell::duel::kernel_time::nanos;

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

/// Apply one damaging hit (`damage` > 0, caller guarantees) to `state`.
/// `same_squad_as_holder` says a player attacker is in the holder's squad
/// (items 1 and 9: a squad hit keeps a player hold alive). A first hit taps
/// (`NpcHeld` for an NPC); an NPC hold + Player is `Replaced`; any other NPC
/// hit is `Ignored`; a player hold + Player is `Contributed`.
pub fn on_damaging_hit_in_squad(
    state: &mut Option<EncounterOwnership>,
    attacker: Attacker,
    damage: f32,
    now: Instant,
    same_squad_as_holder: bool,
) -> TapOutcome {
    let hold = match state.as_ref().map(|own| own.holder) {
        None => CurrentHold::Unheld,
        Some(Holder::Npc { .. }) => CurrentHold::ByNpc,
        Some(Holder::Player { .. }) => CurrentHold::ByPlayer,
    };
    let by_holder = state
        .as_ref()
        .is_some_and(|own| match (own.holder, attacker) {
            // A relogged player has a new entity id, so players match by id.
            (Holder::Player { player_id: a, .. }, Attacker::Player { player_id: b, .. }) => a == b,
            (Holder::Npc { entity_id: a }, Attacker::Npc { entity_id: b }) => a == b,
            _ => false,
        });
    let by_player = matches!(attacker, Attacker::Player { .. });
    let plan = plan_tap(hold, by_player, by_holder, same_squad_as_holder);

    let holder = match attacker {
        Attacker::Player {
            entity_id,
            player_id,
        } => Holder::Player {
            entity_id,
            player_id,
        },
        Attacker::Npc { entity_id } => Holder::Npc { entity_id },
    };
    // `Unheld` always takes the hold, so the new state starts as the attacker's.
    let own = state.get_or_insert_with(|| fresh(holder, now));
    if plan.takes_hold {
        own.holder = holder;
        own.tapped_at = now;
        own.last_presence = now;
    }
    if plan.refreshes_hold {
        own.last_holder_damage = now;
    }
    if let (
        true,
        Attacker::Player {
            entity_id,
            player_id,
        },
    ) = (plan.counts_damage, attacker)
    {
        record(&mut own.contributors, entity_id, player_id, damage);
    }
    plan.outcome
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
    let since = |at: Instant| nanos(now.saturating_duration_since(at));
    hold_expired(
        matches!(state.holder, Holder::Player { .. }),
        since(state.last_holder_damage),
        since(state.last_presence),
        nanos(expiry),
    )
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
    // player_id -> (entity_id, in the squad, did damage). Squad members come
    // first, so a player on both lists keeps the squad's entity id.
    let mut people: BTreeMap<i32, (u32, bool, bool)> = BTreeMap::new();
    for &(eid, pid) in &facts.members_in_range {
        people.entry(pid).or_insert((eid, false, false)).1 = true;
    }
    for &(eid, pid) in &facts.contributors_in_range {
        people.entry(pid).or_insert((eid, false, false)).2 = true;
    }
    people.entry(owner_pid).or_default().0 = owner_eid;
    let shared = facts.mode == Some(ExceptionMode::Shared);
    let mut set = CreditSet {
        owner: None,
        members: Vec::new(),
        contributors: Vec::new(),
    };
    for (pid, (eid, in_squad, did_damage)) in people {
        match credit_role(
            pid == owner_pid,
            facts.owner_in_space,
            in_squad,
            did_damage,
            shared,
        ) {
            CreditRole::Owner => set.owner = Some((eid, pid)),
            CreditRole::Member => set.members.push((eid, pid)),
            CreditRole::Contributor => set.contributors.push((eid, pid)),
            CreditRole::Uncredited => {}
        }
    }
    Some(set)
}

/// floor(base / n) for n = owner(0|1) + members.len(); 0 recipients -> empty.
/// The owner comes first, then the members. A `base_xp` of 0 gives nothing.
pub fn xp_shares(base_xp: u64, set: &CreditSet) -> Vec<(u32, u64)> {
    if base_xp == 0 {
        return Vec::new();
    }
    let recipients = set.owner.iter().chain(set.members.iter());
    let share = split_xp(base_xp, recipients.clone().count() as u32).each;
    recipients.map(|&(eid, _)| (eid, share)).collect()
}
