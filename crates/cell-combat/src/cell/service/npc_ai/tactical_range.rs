//! D-NY3 (owner, 2026-11-28; RECONSTRUCTED, the legacy had no rule): beyond
//! melee reach, an NPC whose ranged ability reaches the target waits for it
//! to cool instead of closing to swing.

use crate::cell::space_manager::SpaceManager;

/// Whether `npc_id` should hold its band while a ranged ability cools.
///
/// True only when the NPC is not a pet, the target is beyond the NPC's melee
/// reach (`melee_reach_m`, NX-32c), and some known ability the pet and Titan
/// filters allow is ranged and reaches `target_dist`. Cooldown is deliberately
/// not checked: a cooling ability is not unusable, so the NPC keeps its band.
/// An unknown NPC returns `false`.
pub(super) fn holds_for_ranged(
    npc_id: u32,
    space_mgr: &SpaceManager,
    target_dist: f32,
    npc_attack_range: f32,
) -> bool {
    let melee_reach = super::melee_reach::melee_reach_m(space_mgr, npc_id);
    if super::pet::is_pet(space_mgr, npc_id) || target_dist <= melee_reach {
        return false;
    }
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return false;
    };
    npc.abilities.known_ability_ids().into_iter().any(|id| {
        super::pet::ability_allowed(space_mgr, npc, id)
            && super::titan::ability_allowed(space_mgr, npc, id)
            && space_mgr.ability_defs.get(&id).is_some_and(|def| {
                def.is_ranged
                    && super::ability_select::effective_max_range(
                        Some(def),
                        npc_attack_range,
                        melee_reach,
                    ) >= target_dist
            })
    })
}
