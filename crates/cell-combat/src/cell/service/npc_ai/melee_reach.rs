//! Creature-specific melee reach (NX-32c, D-NY13).
//!
//! A template with a row in `resources.npc_melee_reach` swings its melee
//! reach from that row's `reach_m` (the Titan first: 7.2 m). Every other
//! NPC keeps `NPC_MELEE_RANGE` (3.0 m). The map is loaded at startup into
//! `SpaceManager::npc_melee_reach`.

use crate::cell::combat::NPC_MELEE_RANGE;
use crate::cell::space_manager::SpaceManager;

/// Melee reach in metres from the NPC's centre: the template's
/// `npc_melee_reach` row, else `NPC_MELEE_RANGE`. An NPC with no entity or no
/// template gets the default.
pub(super) fn melee_reach_m(space_mgr: &SpaceManager, npc_id: u32) -> f32 {
    space_mgr
        .get_entity(npc_id)
        .and_then(|npc| npc.template_id)
        .and_then(|template_id| space_mgr.npc_melee_reach.get(&template_id).copied())
        .unwrap_or(NPC_MELEE_RANGE)
}
