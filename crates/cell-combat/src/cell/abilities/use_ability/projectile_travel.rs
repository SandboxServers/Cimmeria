//! NPC projectile travel (D-NM6, NM-A17): the target half of a cast lands
//! when the projectile arrives, not at launch.
//!
//! Only the target part moves (the channel cancel, the damage pipeline and
//! the cone fan-out, [`super::fire::resolve_target_part`]). The `onSequence`,
//! the cooldown and the ammo flush stay at launch. The QR roll and the damage
//! are computed at impact from the stats and cover of that moment; only
//! `target_def` is captured at launch. The row is keyed on the ability and the
//! caster's weapon component (D-A16-1), so the Ashrak ribbon casting the
//! shared ability 584 has no row and still lands at once.

use std::time::Instant;

use cimmeria_cell_world::cell::space_manager::PendingHit;
use cimmeria_entity::abilities::AbilityDef;
use tokio::sync::mpsc;

use super::super::super::combat::is_dead_state;
use super::super::super::messages::CellToBaseMsg;
use super::super::super::space_manager::SpaceManager;
use super::fire::{resolve_target_part, CastIds};

/// Queue the target part of an NPC cast when its ability has a travel row for
/// one of the caster's weapon components. Returns `true` when the hit was
/// queued (the caller returns), `false` when the cast resolves now.
///
/// Players, pets and every credited caster resolve now: their kill credit is
/// read synchronously by `handle_use_ability_with_kill_credit`. A zero delay
/// (target on top of the caster) also resolves now.
pub(super) fn defer_target_part(
    ids: CastIds,
    target_def: &Option<AbilityDef>,
    space_mgr: &mut SpaceManager,
) -> bool {
    let CastIds {
        entity_id,
        ability_id,
        target_id,
        effect_seq,
    } = ids;
    let Ok(target_id) = u32::try_from(target_id) else {
        return false;
    };
    if space_mgr.credit_recipient_quiet(entity_id).is_some() {
        return false;
    }
    let (Some(caster), Some(target)) = (
        space_mgr.get_entity(entity_id),
        space_mgr.get_entity(target_id),
    ) else {
        return false;
    };
    if caster.is_player {
        return false;
    }
    let Some(travel) = space_mgr
        .npc_combat_timing
        .travel_for(ability_id, &caster.components)
    else {
        return false;
    };
    let delay = travel.delay(caster.position.distance_to(&target.position));
    if delay.is_zero() {
        return false;
    }
    // A delay the clock cannot represent resolves at once, not as a panic.
    let Some(due) = Instant::now().checked_add(delay) else {
        return false;
    };
    tracing::debug!(
        target: "abilities",
        event = "projectile_in_flight",
        entity_id,
        entity_name = space_mgr.entity_label(entity_id),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        cast_id = effect_seq, // nt:id-only per-cast sequence number, no name exists
        delay_ms = u64::try_from(delay.as_millis()).unwrap_or(u64::MAX),
        "NPC projectile launched: the target part of the cast lands when it arrives"
    );
    space_mgr.npc_combat_timing.pending_hits.push(PendingHit {
        due,
        caster_id: entity_id,
        target_id,
        ability_id,
        effect_seq: effect_seq as u32,
        target_def: target_def.clone(),
    });
    true
}

/// Resolve every pending hit whose `due` has passed, in `due` order. A hit
/// whose caster or target is gone or dead is dropped.
/// `now` is a parameter so tests can step to the impact without sleeping.
pub async fn drain_due_hits(
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    now: Instant,
) {
    if space_mgr.npc_combat_timing.pending_hits.is_empty() {
        return;
    }
    let (mut due, later): (Vec<PendingHit>, Vec<PendingHit>) =
        std::mem::take(&mut space_mgr.npc_combat_timing.pending_hits)
            .into_iter()
            .partition(|h| h.due <= now);
    space_mgr.npc_combat_timing.pending_hits = later;
    due.sort_by_key(|h| h.due);

    for hit in due {
        if let Some(reason) = drop_reason(space_mgr, &hit) {
            log_dropped(space_mgr, &hit, reason);
            continue;
        }
        let ids = CastIds {
            entity_id: hit.caster_id,
            ability_id: hit.ability_id,
            target_id: hit.target_id as i32,
            effect_seq: hit.effect_seq as i32,
        };
        // The ammo flush stayed at launch (an NPC consumes none anyway). The
        // impact runs in the launch's cast scope, as every deferred fire does,
        // so its rows carry the cast id and its combat-debug notes flush here.
        let outer = space_mgr.enter_cast_scope(Some(ids.effect_seq));
        resolve_target_part(ids, &hit.target_def, false, tx, space_mgr).await;
        space_mgr.exit_cast_scope(outer);
        cimmeria_cell_world::cell::combat_debug::flush(tx, space_mgr).await;
    }
}

/// Why a landed projectile has nothing to hit, if it has not.
fn drop_reason(space_mgr: &SpaceManager, hit: &PendingHit) -> Option<&'static str> {
    match space_mgr.get_entity(hit.caster_id) {
        None => return Some("caster_gone"),
        Some(c) if is_dead_state(c.state_field) => return Some("caster_dead"),
        Some(_) => {}
    }
    match space_mgr.get_entity(hit.target_id) {
        None => Some("target_gone"),
        Some(t) if is_dead_state(t.state_field) => Some("target_dead"),
        Some(_) => None,
    }
}

/// One row per dropped hit: DEBUG, WARN only when the target is a player.
fn log_dropped(space_mgr: &SpaceManager, hit: &PendingHit, reason: &'static str) {
    let player_target = space_mgr
        .get_entity(hit.target_id)
        .is_some_and(|t| t.is_player);
    macro_rules! row {
        ($lvl:ident) => {
            tracing::$lvl!(
                target: "abilities",
                event = "projectile_dropped",
                reason,
                entity_id = hit.caster_id,
                entity_name = space_mgr.entity_label(hit.caster_id),
                target_id = hit.target_id,
                target_name = space_mgr.entity_label(hit.target_id),
                ability_id = hit.ability_id,
                ability_name = cimmeria_names::book().ability(hit.ability_id),
                cast_id = hit.effect_seq, // nt:id-only per-cast sequence number, no name exists
                "NPC projectile landed on nothing: no damage applied"
            )
        };
    }
    // A player who kills the shooter before its bolt lands is routine, not an anomaly.
    if player_target && reason != "caster_dead" {
        row!(warn);
    } else {
        row!(debug);
    }
}
