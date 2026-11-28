//! The Straegis Titan's tasker cast hook (NX-15b, `docs/analysis/npc-combat-v1-1/
//! kit-spec.md` section 6, decision D-NX5). RECONSTRUCTED.
//!
//! [`on_npc_cast`] runs after a Titan's cast fires. Ability 3502 records the
//! target's position as the tasker point; ability 3503 applies effect 9174 to
//! every alive player within the radius of that point, then clears it. The
//! rules are in `tasker`; this file owns the I/O. Log target `npc.creature`.

use std::time::Instant;

use tokio::sync::mpsc;

use cimmeria_common::Vector3;
use cimmeria_entity::abilities::AbilityDef;
use cimmeria_entity::stats::HEALTH;

use crate::cell::abilities::apply_damage_to_target;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::{EntityNames, SpaceManager};

use super::{is_titan, tasker, TitanState, CREATE_TASKER, DETONATE_TASKER};

/// Effect 9174, `Tasker Blast` (kit-spec section 3): the detonation's damage.
const TASKER_BLAST_EFFECT: i32 = 9174;

/// Runs after a Titan's cast fired. A non-Titan, or an ability other than
/// 3502 and 3503, is a no-op.
pub(crate) async fn on_npc_cast(
    npc_id: u32,
    ability_id: i32,
    target_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    if !space_mgr.get_entity(npc_id).is_some_and(is_titan) {
        return;
    }
    match ability_id {
        CREATE_TASKER => create_tasker(npc_id, ability_id, target_id, space_mgr),
        DETONATE_TASKER => detonate_tasker(npc_id, ability_id, tx, space_mgr).await,
        _ => {}
    }
}

/// 3502: marks the target's position as the tasker point. A live tasker is
/// kept, so only a fresh mark logs `tasker_created`.
fn create_tasker(npc_id: u32, ability_id: i32, target_id: u32, space_mgr: &mut SpaceManager) {
    let Some(point) = space_mgr.get_entity(target_id).map(|t| t.position) else {
        tracing::debug!(
            target: "npc.creature",
            event = "tasker_create_skipped",
            entity_id = npc_id, // nt:id-only the titan's numeric entity id, no name in scope
            ability_id,
            ability_name = cimmeria_names::book().ability(ability_id),
            target_id, // nt:id-only the target's numeric entity id, no name in scope
            reason = "target_gone",
            "Titan tasker not created: target gone",
        );
        return;
    };
    let now = Instant::now();
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    if !npc.extensions.contains::<TitanState>() {
        npc.extensions.insert(TitanState::default());
    }
    let Some(state) = npc.extensions.get_mut::<TitanState>() else {
        return;
    };
    tasker::record(state, point, now);
    if !state.tasker.is_some_and(|t| t.created_at == now) {
        return;
    }
    let names = EntityNames::of(npc);
    tracing::info!(
        target: "npc.creature",
        event = "tasker_created",
        template_id = names.template_id,
        template_name = names.template_name,
        entity_id = npc_id, // nt:id-only the titan's numeric entity id, no name in scope
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        x = point.x,
        y = point.y,
        z = point.z,
        "Titan tasker created at ({}, {}, {})",
        point.x,
        point.y,
        point.z,
    );
}

/// 3503: every alive player within the tasker radius takes effect 9174, one
/// fresh effect sequence each, then the tasker clears.
async fn detonate_tasker(
    npc_id: u32,
    ability_id: i32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    let Some(point) = space_mgr
        .get_entity(npc_id)
        .and_then(|npc| npc.extensions.get::<TitanState>())
        .and_then(|state| state.tasker.map(|t| t.point))
    else {
        tracing::debug!(
            target: "npc.creature",
            event = "tasker_detonate_skipped",
            entity_id = npc_id, // nt:id-only the titan's numeric entity id, no name in scope
            ability_id,
            ability_name = cimmeria_names::book().ability(ability_id),
            reason = "no_tasker",
            "Titan 3503 fired with no tasker",
        );
        return;
    };
    let Some(names) = space_mgr.get_entity(npc_id).map(EntityNames::of) else {
        return;
    };
    let Some(space_id) = space_mgr.get_entity(npc_id).map(|n| n.space_id) else {
        return;
    };
    // The Titan is hostile to every connected player, so alive and in the
    // Titan's own space are the only filters left.
    let candidates: Vec<(u32, Vector3)> = space_mgr
        .all_player_entity_ids()
        .into_iter()
        .filter_map(|id| {
            let e = space_mgr.get_entity(id)?;
            let alive = e.stats.get(HEALTH).is_some_and(|h| h.cur > 0);
            (alive && e.space_id == space_id).then_some((id, e.position))
        })
        .collect();
    let hit = tasker::targets_in_radius(point, &candidates);
    let blast = space_mgr
        .ability_defs
        .get(&DETONATE_TASKER)
        .cloned()
        .map(|def| AbilityDef {
            effect_ids: vec![TASKER_BLAST_EFFECT],
            ..def
        });
    for &target in &hit {
        let seq = space_mgr
            .get_entity_mut(npc_id)
            .map(|e| e.abilities.next_effect_id())
            .unwrap_or(0);
        apply_damage_to_target(
            npc_id, target, ability_id, &blast, seq as u32, false, tx, space_mgr,
        )
        .await;
    }
    tracing::info!(
        target: "npc.creature",
        event = "tasker_detonated",
        template_id = names.template_id,
        template_name = names.template_name,
        entity_id = npc_id, // nt:id-only the titan's numeric entity id, no name in scope
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        x = point.x,
        y = point.y,
        z = point.z,
        targets_hit = hit.len(),
        "Titan tasker detonated, {} player(s) hit",
        hit.len(),
    );
    if let Some(state) = space_mgr
        .get_entity_mut(npc_id)
        .and_then(|npc| npc.extensions.get_mut::<TitanState>())
    {
        tasker::clear(state);
    }
}

/// Clears an undetonated tasker past its lifetime, and logs one `debug!` line
/// when it does. Called on each fight tick.
pub(crate) fn tick_tasker(npc_id: u32, space_mgr: &mut SpaceManager) {
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    let Some(state) = npc.extensions.get_mut::<TitanState>() else {
        return;
    };
    if !tasker::expire(state, Instant::now()) {
        return;
    }
    let names = EntityNames::of(npc);
    tracing::debug!(
        target: "npc.creature",
        event = "tasker_expired",
        template_id = names.template_id,
        template_name = names.template_name,
        entity_id = npc_id, // nt:id-only the titan's numeric entity id, no name in scope
        "Titan tasker expired undetonated",
    );
}
