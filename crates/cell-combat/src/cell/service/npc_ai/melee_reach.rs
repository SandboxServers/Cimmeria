//! Creature-specific melee reach (NX-32c, D-NY13).
//!
//! A template with a row in `resources.npc_melee_reach` swings its melee
//! reach from that row's effective reach, `reach_m + body_radius_m` (the Titan
//! first: 7.2 m). Every other NPC keeps `NPC_MELEE_RANGE` (3.0 m). The maps
//! are loaded at startup into `SpaceManager::npc_melee_reach` and
//! `SpaceManager::npc_body_radius`.

use crate::cell::combat::NPC_MELEE_RANGE;
use crate::cell::space_manager::SpaceManager;

use super::chase::policy::{body_stop_distance, COMBINED_RADII};

/// Melee reach in metres from the NPC's centre: the template's
/// `npc_melee_reach` row, floored at 1.0 m (`COMBINED_RADII`, contract C8),
/// else `NPC_MELEE_RANGE`. An NPC with no entity or no template gets the
/// default.
pub(super) fn melee_reach_m(space_mgr: &SpaceManager, npc_id: u32) -> f32 {
    space_mgr
        .get_entity(npc_id)
        .and_then(|npc| npc.template_id)
        .and_then(|template_id| space_mgr.npc_melee_reach.get(&template_id).copied())
        .map(|r| r.max(COMBINED_RADII))
        .unwrap_or(NPC_MELEE_RANGE)
}

/// Where a chasing NPC stops (NM-B04): [`body_stop_distance`] with this NPC's
/// body radius (`SpaceManager::npc_body_radius`, else 0.0) and its
/// [`melee_reach_m`].
pub(super) fn chase_stop_m(
    space_mgr: &SpaceManager,
    npc_id: u32,
    min_range: f32,
    max_range: f32,
) -> f32 {
    let body = space_mgr
        .get_entity(npc_id)
        .and_then(|npc| npc.template_id)
        .and_then(|t| space_mgr.npc_body_radius.get(&t).copied())
        .unwrap_or(0.0);
    body_stop_distance(
        min_range,
        max_range,
        body,
        melee_reach_m(space_mgr, npc_id),
    )
}
