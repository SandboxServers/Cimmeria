//! Jaffa melee only inside reach (NM-U03, D-NM89, OWNER DECISION 2026-12-08
//! "melee only inside reach").
//!
//! A Jaffa-bodied NPC inside its melee reach waits for its melee swing while
//! that swing cools, and does not fall through to the ranged projectile (584).
//! This amends D-NC4 for the two Jaffa body sets only. Goa'uld bodies keep the
//! D-NC4 fall-through, as does every other body, and pets keep the lowest-id
//! walk. The Jaffa projectile stays at range (D-NY3 beyond reach is unchanged).

use crate::cell::space_manager::SpaceManager;

/// Body sets that take the D-NM89 wait. ARCHITECT RULING (scope): "Jaffa" is a
/// non-pet NPC whose `body_set` is one of these two.
pub(crate) const JAFFA_BODY_SETS: &[&str] =
    &["BS_JaffaMale.BS_JaffaMale", "BS_JaffaFemale.BS_JaffaFemale"];

/// D-NM89: true when a non-pet Jaffa-bodied NPC whose target is inside its
/// melee reach knows a melee ability that reaches the target, cooling or not.
/// The caller returns `None` (hold for the melee swing) on true. No cooldown
/// is bypassed: this predicate ignores cooldowns on purpose.
pub(super) fn jaffa_waits_for_melee(
    npc_id: u32,
    space_mgr: &SpaceManager,
    target_dist: f32,
    npc_attack_range: f32,
) -> bool {
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return false;
    };
    if super::pet::is_pet(space_mgr, npc_id) {
        return false;
    }
    let is_jaffa = npc
        .body_set
        .as_deref()
        .is_some_and(|body| JAFFA_BODY_SETS.contains(&body));
    if !is_jaffa {
        return false;
    }
    let reach = super::melee_reach::melee_reach_m(space_mgr, npc_id);
    if target_dist > reach {
        return false;
    }
    npc.abilities.known_ability_ids().into_iter().any(|id| {
        super::pet::ability_allowed(space_mgr, npc, id)
            && super::titan::ability_allowed(space_mgr, npc, id)
            && space_mgr
                .ability_defs
                .get(&id)
                .is_some_and(|d| !d.is_ranged)
            && super::ability_select::effective_max_range(
                space_mgr.ability_defs.get(&id),
                npc_attack_range,
                reach,
            ) >= target_dist
    })
}

/// Runs the D-NM89 hold from the AI pass. Returns true when the Jaffa waits
/// for its melee swing, and wakes it at the earliest cooldown expiry rather
/// than at the 2 s AI pass (NM-A15).
pub(super) fn hold_for_melee_swing(
    npc_id: u32,
    space_mgr: &mut SpaceManager,
    target_dist: f32,
    npc_attack_range: f32,
) -> bool {
    let wait = jaffa_waits_for_melee(npc_id, space_mgr, target_dist, npc_attack_range);
    if wait {
        super::cast_schedule::schedule_next_cast(space_mgr, npc_id, std::time::Instant::now());
    }
    wait
}
