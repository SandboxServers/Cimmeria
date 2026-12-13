//! NPC melee reach as the client hears it (NM-J26, ARCHITECT RULING D-NM101).
//!
//! `onMeleeRangeUpdate` (client method 22) takes whole metres, so the reach
//! the server uses for an NPC's melee (`resources.npc_melee_reach`, floored at
//! 1.0 m, else 3.0 m) is rounded to an integer before it is sent. cell-world
//! cannot depend on cell-combat, so the two constants are mirrored here from
//! `NPC_MELEE_RANGE` and `COMBINED_RADII` in cell-combat.

use cimmeria_entity::cell_entity::CellEntity;

use super::SpaceManager;

/// Default NPC melee reach in metres (mirrors `cell::combat::NPC_MELEE_RANGE`).
const NPC_MELEE_RANGE: f32 = 3.0;

/// Floor for a template's melee reach in metres (mirrors `COMBINED_RADII`).
const COMBINED_RADII: f32 = 1.0;

impl SpaceManager {
    /// The NPC's melee reach in whole metres, for `onMeleeRangeUpdate`: its
    /// template's `npc_melee_reach` row floored at 1.0 m, else 3.0 m, rounded
    /// to the nearest metre. An entity with no template gets the default.
    pub fn npc_melee_range_m(&self, npc: &CellEntity) -> i32 {
        let reach = npc
            .template_id
            .and_then(|template_id| self.npc_melee_reach.get(&template_id).copied())
            .map(|r| r.max(COMBINED_RADII))
            .unwrap_or(NPC_MELEE_RANGE);
        reach.round() as i32
    }
}
