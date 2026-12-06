//! Releasing an encounter (NM-O03d; OWNER DECISION D-NM63 items 5-9; RECONSTRUCTED,
//! NOT TESTED LIVE). Ownership ends at a leash, at a respawn, or when the 1 Hz
//! sweep finds its holder idle for the expiry. Death never clears it (D-NM70).
//! A release writes no threat, target, assist or group-AI state and sends
//! nothing to a client (R11).

use std::collections::HashMap;
use std::time::Instant;

use cimmeria_entity::cell_entity::CellEntity;
use cimmeria_wire::state_field::BSF_DEAD;

use super::{is_expired, EncounterOwnership, Holder, OwnershipSettings};
use crate::cell::service::npc_ai::leash::policy::horizontal_distance;
use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadResources;

/// What the sweep does with one NPC this second.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Verdict {
    /// Nothing to do: no ownership, a dead NPC, or a hold still within expiry.
    Keep,
    /// The owner or a squad member is in range: `last_presence` is refreshed.
    Present,
    /// The hold ends, with the reason the row logs.
    Release(&'static str),
}

/// Whether `entity_id` is in the NPC's space within `range_m`. A dead body
/// still has its entity, so it counts (item 5); a disconnected player has none.
fn in_range(space_mgr: &SpaceManager, npc: u32, entity_id: u32, range_m: f32) -> bool {
    let (Some(p), Some(n)) = (space_mgr.get_entity(entity_id), space_mgr.get_entity(npc)) else {
        return false;
    };
    space_mgr.get_entity_space_id(entity_id) == space_mgr.get_entity_space_id(npc)
        && horizontal_distance(&p.position, &n.position) <= range_m
}

/// Maps each online player's `player_id` to its entity id, for one sweep.
/// The first player found wins, as `SpaceManager::player_entity_by_player_id`
/// does. Built once per tick, so entity-id recycling cannot leave it stale.
fn online_players(space_mgr: &SpaceManager) -> HashMap<i32, u32> {
    let mut players = HashMap::new();
    for eid in space_mgr.all_player_entity_ids() {
        let Some(e) = space_mgr.get_entity(eid).filter(|e| e.is_player) else {
            continue;
        };
        if let Some(pid) = e.player_id {
            players.entry(pid).or_insert(eid);
        }
    }
    players
}

/// Whether the owner `player_id`, or a member of their current squad, is in
/// range of `npc`. A member who left the squad is no longer listed (item 2).
fn holder_present(
    space_mgr: &SpaceManager,
    players: &HashMap<i32, u32>,
    npc: u32,
    player_id: i32,
    range_m: f32,
) -> bool {
    let squads = space_mgr.resources.squads();
    let mates: Vec<i32> = squads
        .squad_of(player_id)
        .and_then(|sid| squads.squad(sid))
        .map(|s| s.members().iter().map(|m| m.player_id).collect())
        .unwrap_or_default();
    std::iter::once(player_id)
        .chain(mates)
        .filter_map(|pid| players.get(&pid).copied())
        .any(|eid| in_range(space_mgr, npc, eid, range_m))
}

/// The sweep's decision for `npc`, read without changing anything.
fn verdict(
    space_mgr: &SpaceManager,
    players: &HashMap<i32, u32>,
    npc: u32,
    now: Instant,
    settings: OwnershipSettings,
) -> Verdict {
    let Some(entity) = space_mgr.get_entity(npc) else {
        return Verdict::Keep;
    };
    // The corpse keeps its ownership until the respawn (D-NM70).
    if entity.state_field & BSF_DEAD != 0 {
        return Verdict::Keep;
    }
    let Some(state) = entity.extensions.get::<EncounterOwnership>() else {
        return Verdict::Keep;
    };
    match state.holder {
        Holder::Npc { entity_id } => {
            let gone = space_mgr
                .get_entity(entity_id)
                .is_none_or(|e| e.state_field & BSF_DEAD != 0);
            if gone {
                Verdict::Release("npc_holder_gone")
            } else if is_expired(state, now, settings.expiry) {
                Verdict::Release("expired")
            } else {
                Verdict::Keep
            }
        }
        Holder::Player { player_id, .. } => {
            if holder_present(space_mgr, players, npc, player_id, settings.range_m) {
                Verdict::Present
            } else if is_expired(state, now, settings.expiry) {
                Verdict::Release("expired")
            } else {
                Verdict::Keep
            }
        }
    }
}

/// Removes `npc`'s ownership and logs the release with both ends named (R7).
fn release(space_mgr: &mut SpaceManager, npc: u32, reason: &'static str) {
    let holder = space_mgr
        .get_entity(npc)
        .and_then(|e| e.extensions.get::<EncounterOwnership>())
        .map(|s| s.holder);
    let (pid, pname) = match holder {
        Some(Holder::Player {
            entity_id,
            player_id,
        }) => {
            let name = space_mgr.player_identity(entity_id).player_name;
            (player_id, name.unwrap_or_default().to_string())
        }
        _ => (0, String::new()),
    };
    let npc_name = space_mgr.entity_label(npc).unwrap_or_default().to_string();
    if let Some(e) = space_mgr.get_entity_mut(npc) {
        e.extensions.remove::<EncounterOwnership>();
    }
    tracing::info!(
        target: "npc.ownership",
        event = "encounter_released",
        npc = npc,
        npc_name = npc_name,
        player_id = pid,
        player_name = pname,
        reason = reason,
        "encounter ownership released"
    );
}

/// The 1 Hz ownership sweep (NM-O03d). For each live NPC with an
/// `EncounterOwnership`: refreshes `last_presence` while the owner or a squad
/// member is in range, and releases the hold when it is expired (items 6, 7,
/// 9) or, for an NPC hold, when its holder is gone or dead (item 15). Dead NPCs
/// are skipped. Returns the number released.
///
/// Revert note: making the presence check always false makes
/// `an_owner_in_range_keeps_ownership_past_expiry` fail.
pub fn ownership_sweep_tick(space_mgr: &mut SpaceManager, now: Instant) -> usize {
    let settings = space_mgr
        .resources
        .get::<OwnershipSettings>()
        .copied()
        .unwrap_or_default();
    let players = online_players(space_mgr);
    let mut released = 0;
    for npc in space_mgr.all_npc_entity_ids() {
        match verdict(space_mgr, &players, npc, now, settings) {
            Verdict::Keep => {}
            Verdict::Present => {
                if let Some(s) = space_mgr
                    .get_entity_mut(npc)
                    .and_then(|e| e.extensions.get_mut::<EncounterOwnership>())
                {
                    s.last_presence = now;
                }
            }
            Verdict::Release(reason) => {
                release(space_mgr, npc, reason);
                released += 1;
            }
        }
    }
    released
}

/// Removes ownership from `npc` with a logged `reason` (`"leash"` or
/// `"respawn"`, NM-O03d item 8). Only the ids are logged: the leash and respawn
/// call sites hold the entity alone, not the space manager (R7 names are
/// carried by the sweep's rows). Nothing is written to threat or AI state.
pub fn clear_ownership(npc: &mut CellEntity, reason: &'static str) {
    let Some(state) = npc.extensions.remove::<EncounterOwnership>() else {
        return;
    };
    let pid = match state.holder {
        Holder::Player { player_id, .. } => player_id,
        Holder::Npc { .. } => 0,
    };
    tracing::info!(
        target: "npc.ownership",
        event = "encounter_released",
        npc = npc.entity_id.0 as u32,
        player_id = pid, // nt:id-only the leash and respawn sites hold no name; the sweep rows carry it
        reason = reason,
        "encounter ownership cleared"
    );
}
