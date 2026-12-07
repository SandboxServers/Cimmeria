//! Encounter ownership: who holds an NPC that has been tapped, and what that
//! holder is owed. The rule is OWNER DECISION D-NM63 (2026-12-06); the state
//! and the pure policy here are RECONSTRUCTED from the design and NOT TESTED
//! LIVE. The state is server-only and is never sent to a client (D-NM38).
//!
//! Ownership never writes threat, the current target, assist or group-AI state.

use std::collections::{BTreeMap, HashMap};
use std::time::{Duration, Instant};

#[cfg(test)]
mod edge_tests;
mod loot_rights;
#[cfg(test)]
mod loot_rights_tests;
mod policy;
mod sweep;
#[cfg(test)]
mod sweep_tests;
#[cfg(test)]
mod tap_tests;
#[cfg(test)]
mod tests;

use cimmeria_entity::stats::{FOCUS, HEALTH};
use cimmeria_wire::state_field::BSF_DEAD;

use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadResources;

pub use loot_rights::{stamp_loot_rights, LootRights};
pub use policy::*;
pub use sweep::{clear_ownership, in_range_of, ownership_sweep_tick};

/// The other players in `player_id`'s current squad, by player_id. A member
/// who left the squad is not listed (item 2). Shared by the sweep and the kill
/// credit, so one gathering rule serves both (N4).
pub fn squad_mate_ids(space_mgr: &SpaceManager, player_id: i32) -> Vec<i32> {
    let squads = space_mgr.resources.squads();
    squads
        .squad_of(player_id)
        .and_then(|sid| squads.squad(sid))
        .map(|s| s.members().iter().map(|m| m.player_id).collect())
        .unwrap_or_default()
}

/// Who holds an encounter. Entity id at the tap, character DBID for loot
/// (OWNER DECISION D-NM63 item 17).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Holder {
    Player {
        entity_id: u32,
        player_id: i32,
    },
    /// Item 15: an NPC's first damaging hit on an untapped NPC. Pays nobody;
    /// any player's damaging hit replaces it.
    Npc {
        entity_id: u32,
    },
}

/// One damage contributor: the player's entity id and the damage they dealt
/// (health + focus) during this ownership. A record, never a credit driver
/// except for item 3's mission credit.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Contribution {
    pub entity_id: u32,
    pub damage: f32,
}

/// Per-NPC ownership, a `CellEntity::extensions` entry. Server-only.
#[derive(Debug, Clone)]
pub struct EncounterOwnership {
    pub holder: Holder,
    pub tapped_at: Instant,
    /// Last damaging hit by the holder (or, for a player hold, by the holder's squad).
    pub last_holder_damage: Instant,
    /// Last sweep that saw the owner or a current squad member in range.
    pub last_presence: Instant,
    /// player_id -> contribution, players only.
    pub contributors: BTreeMap<i32, Contribution>,
}

/// From `resources.encounter_ownership_settings` (O03b); defaults when the
/// row is missing: 30 s and 150 m. `loot_reservation` is the separate loot
/// reservation of NM-O06h. ARCHITECT RULING D-NM78: an architect parameter, not an owner rule.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct OwnershipSettings {
    pub expiry: Duration,
    pub range_m: f32,
    pub loot_reservation: Duration,
}

impl Default for OwnershipSettings {
    /// 30 s, 150 m and a 30 s loot reservation, used when the settings row is missing.
    fn default() -> Self {
        Self {
            expiry: Duration::from_secs(30),
            range_m: 150.0,
            loot_reservation: Duration::from_secs(30),
        }
    }
}

/// How an exception template is handled (`resources.encounter_ownership_exception`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExceptionMode {
    /// Every in-range contributor shares the credit as a member.
    Shared,
    /// The script decides the credit; ownership does not.
    Scripted,
}

/// template_id -> mode, from `resources.encounter_ownership_exception` (O03b).
#[derive(Debug, Clone, Default)]
pub struct OwnershipExceptions(pub HashMap<i32, ExceptionMode>);

/// What the tap did with one hit (O03a pure; O03c logs it).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TapOutcome {
    Tapped,
    Replaced,
    NpcHeld,
    Contributed,
    Ignored,
}

/// (health, focus) current values of `target`, (0, 0) when gone.
pub fn pools(space_mgr: &SpaceManager, target: u32) -> (i32, i32) {
    space_mgr.get_entity(target).map_or((0, 0), |e| {
        let cur = |id| e.stats.get(id).map_or(0, |s| s.cur);
        (cur(HEALTH), cur(FOCUS))
    })
}

/// The attacker as the tap sees it. A pet or a deployable answers for its
/// player; a player is itself; a live NPC with no owner is an NPC. `None`
/// for a gone attacker, an orphaned pet, or an owner that is not a player.
fn attacker_of(space_mgr: &SpaceManager, attacker: u32) -> Option<Attacker> {
    let src = space_mgr.get_entity(attacker)?;
    let owner = space_mgr
        .credit_recipient_quiet(attacker)
        .or_else(|| space_mgr.deployables.get(attacker).map(|d| d.owner));
    let player = |entity_id: u32| {
        space_mgr
            .player_identity(entity_id)
            .player_id
            .map(|player_id| Attacker::Player {
                entity_id,
                player_id,
            })
    };
    match owner {
        Some(owner) => space_mgr
            .get_entity(owner)
            .filter(|o| o.is_player)
            .and_then(|_| player(owner)),
        None if space_mgr.pets.is_pet(attacker) => None,
        None if src.is_player => player(attacker),
        None => Some(Attacker::Npc {
            entity_id: attacker,
        }),
    }
}

/// The tap (NM-O03c). Called at the ability damage seam and the DoT pulse
/// after the god-mode restore, with `loss` = health + focus lost by the hit.
/// Only a hit that lost something on a live NPC taps it; a player target is
/// never tapped. Only a mob (`SGWMOB_CLASS_ID`) is tapped; the sweep and the
/// respawn clear only mobs. The state is taken out of the extension and put
/// back, so no threat, target or group-AI state is written (R11). Logs per R7.
pub fn note_damaging_hit(
    space_mgr: &mut SpaceManager,
    target: u32,
    attacker: u32,
    loss: f32,
    now: Instant,
) -> TapOutcome {
    let Some(npc) = space_mgr.get_entity(target) else {
        return TapOutcome::Ignored;
    };
    if loss <= 0.0
        || npc.is_player
        || npc.class_id != crate::mercury::SGWMOB_CLASS_ID
        || npc.state_field & BSF_DEAD != 0
    {
        return TapOutcome::Ignored;
    }
    let Some(who) = attacker_of(space_mgr, attacker) else {
        return TapOutcome::Ignored;
    };
    let mut state = space_mgr
        .get_entity_mut(target)
        .and_then(|e| e.extensions.remove::<EncounterOwnership>());
    let holder_pid = match state.as_ref().map(|s| s.holder) {
        Some(Holder::Player { player_id, .. }) => Some(player_id),
        _ => None,
    };
    let squads = space_mgr.resources.squads();
    let same_squad = match (who, holder_pid) {
        (Attacker::Player { player_id, .. }, Some(holder)) => squads
            .squad_of(player_id)
            .is_some_and(|s| squads.squad_of(holder) == Some(s)),
        _ => false,
    };
    let outcome = policy::on_damaging_hit_in_squad(&mut state, who, loss, now, same_squad);
    if let Some(s) = state {
        if let Some(e) = space_mgr.get_entity_mut(target) {
            e.extensions.insert(s);
        }
    }
    let (pid, pname) = match who {
        Attacker::Player {
            entity_id,
            player_id,
        } => {
            let name = space_mgr.player_identity(entity_id).player_name;
            (player_id, name.unwrap_or_default().to_string())
        }
        Attacker::Npc { .. } => (0, String::new()),
    };
    let npc_name = space_mgr.entity_label(target).unwrap_or_default();
    let attacker_name = space_mgr.entity_label(attacker).unwrap_or_default();
    match outcome {
        TapOutcome::Tapped => tracing::info!(
            target: "npc.ownership",
            event = "encounter_tapped",
            npc = target,
            npc_name = npc_name,
            player_id = pid,
            player_name = pname,
            attacker = attacker,
            attacker_name = attacker_name,
            loss = loss,
            "encounter tapped by a damaging hit"
        ),
        TapOutcome::Replaced => tracing::info!(
            target: "npc.ownership",
            event = "encounter_npc_hold_replaced",
            npc = target,
            npc_name = npc_name,
            player_id = pid,
            player_name = pname,
            attacker = attacker,
            attacker_name = attacker_name,
            "a player's hit replaced an NPC hold"
        ),
        TapOutcome::NpcHeld => tracing::debug!(
            target: "npc.ownership",
            event = "encounter_npc_hold",
            npc = target,
            npc_name = npc_name,
            attacker = attacker,
            attacker_name = attacker_name,
            "an NPC's first hit took an NPC hold; pays nobody"
        ),
        TapOutcome::Contributed | TapOutcome::Ignored => {}
    }
    outcome
}

/// The tap for a hit that began at the pools `before` (health, focus): the
/// loss is what both pools fell by, read after any god-mode restore.
pub fn tap_after_hit(
    space_mgr: &mut SpaceManager,
    target: u32,
    attacker: u32,
    before: (i32, i32),
) -> TapOutcome {
    let after = pools(space_mgr, target);
    let loss = (before.0 - after.0).max(0) + (before.1 - after.1).max(0);
    note_damaging_hit(space_mgr, target, attacker, loss as f32, Instant::now())
}
