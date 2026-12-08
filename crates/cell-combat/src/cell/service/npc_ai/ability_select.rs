//! Ability bucket choice + range geometry for the Fighting handler:
//! pick an off-cooldown ability, resolve its `(max_range, min_range)`,
//! and compute the min-range backup waypoint.

use cimmeria_entity::abilities::AbilityDef;

use crate::cell::space_manager::SpaceManager;

/// The distance at which a given ability can actually be used.
///
/// Two different "use the server default" sentinels collapse here, and
/// which one applies is decided by `is_ranged`, not by the ability row
/// alone:
///
/// - **`is_ranged = false` → `melee_reach`** (the NPC's creature-specific melee
///   reach, NX-32c; `NPC_MELEE_RANGE` unless its template has a row). A
///   swing has swing reach. This wins even over a non-zero `max_range`,
///   because 148 melee rows in `resources.abilities` carry a `max_range`
///   between 100 and 2500 UE3 units — 1 m to 25 m once the loader converts
///   them (#919), still mostly far beyond a swing — and honouring those
///   would reproduce the very defect this gate exists to remove.
/// - **`is_ranged = true`** → the def's own `max_range` when non-zero, else
///   `npc_attack_range` (the `0` sentinel).
///
/// A **missing def** resolves to `npc_attack_range`, not the melee reach:
/// an ability the server knows nothing about must not be silently confined
/// to 3 m. This keeps the pre-existing behaviour for every def-less ability
/// the fixtures rely on.
pub(super) fn effective_max_range(
    def: Option<&AbilityDef>,
    npc_attack_range: f32,
    melee_reach: f32,
) -> f32 {
    match def {
        Some(d) if !d.is_ranged => melee_reach,
        Some(d) if d.max_range > 0.0 => d.max_range,
        _ => npc_attack_range,
    }
}

/// Pick an off-cooldown ability for the NPC's fight tick. `None` → all
/// cooling → caller holds fire. Empty bucket consults
/// `placeholder_ability(PLACEHOLDER_POLICY)`, which is `None` under `Never` (NR-15, D-NR5), so an NPC with
/// no ability idles and warns.
///
/// Why no ammo gate: NPCs have infinite ammo (the `required_ammo > 0` check
/// at the dispatch site is player-only). Gating here would permanently
/// disable abilities like Pistol Shot 592 (`required_ammo = 1`) that a player's pistol carries.
///
/// Stable sort over `known_ability_ids` keeps selection deterministic
/// tick-to-tick; a future "prefer higher threat_level_id" refinement
/// changes the ordering without touching the partition.
///
/// # Multi-ability sets
///
/// The bucket is whatever `ability_set_abilities` held for the template's
/// `ability_set_id` — since Harset packet H09 widened that table's primary
/// key to `(ability_set_id, ability_id)`, a set can carry more than one
/// ability and this walk is what makes the extra rows reachable. Ascending
/// id order means the lowest-id ability is the NPC's primary and the rest
/// are strictly cooldown fallbacks; that is a property of the data, not of
/// this function, so composing a set is a decision about which ability
/// should win the tie.
pub(in crate::cell) fn choose_npc_ability(npc_id: u32, space_mgr: &SpaceManager) -> Option<i32> {
    use crate::cell::combat;

    let npc = space_mgr.get_entity(npc_id)?;
    if npc.abilities.known_count() == 0 {
        // A pet whose owner toggled the default off holds fire too.
        return combat::combat_profile::placeholder_ability(
            combat::combat_profile::PLACEHOLDER_POLICY,
        )
        .filter(|&id| super::pet::ability_allowed(space_mgr, npc, id));
    }

    let mut ability_ids = npc.abilities.known_ability_ids();
    ability_ids.sort_unstable();

    // A pet never picks an ability its owner toggled off (pets PT-05). With
    // every ability toggled off the pet holds fire, like an all-cooling NPC.
    ability_ids.into_iter().find(|&id| {
        !npc.abilities.is_on_cooldown(id)
            && super::pet::ability_allowed(space_mgr, npc, id)
            && super::titan::ability_allowed(space_mgr, npc, id)
    })
}

/// Whether every ability the NPC knows is a melee swing (`is_ranged =
/// false` on a known def). Such an NPC never takes cover (NA22): a cover
/// slot is a firing position. An ability with no def counts as ranged, the
/// same way [`effective_max_range`] resolves it, and an NPC with no known
/// abilities holds fire (no placeholder under `Never`, NR-15).
pub(super) fn npc_is_melee_only(npc_id: u32, space_mgr: &SpaceManager) -> bool {
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return false;
    };
    let ids = npc.abilities.known_ability_ids();
    !ids.is_empty()
        && ids
            .iter()
            .all(|id| space_mgr.ability_defs.get(id).is_some_and(|d| !d.is_ranged))
}

/// [`choose_npc_ability`] with a reach filter: prefer the lowest-id
/// off-cooldown ability that can actually be used at `target_dist`, and
/// fall back to the unfiltered pick when none can and no ranged ability
/// reaches the target (D-NY3). Inside its melee reach (`melee_reach_m`,
/// `NPC_MELEE_RANGE` unless its template has a row) an NPC (not a pet)
/// takes an off-cooldown melee swing first (NC-20).
///
/// This is the production entry point; the unfiltered
/// [`choose_npc_ability`] is the fallback arm and stays reachable on its
/// own so the selector tests keep exercising the partition directly.
///
/// # Why the filter exists
///
/// `ability_set_abilities` could hold one row per set until Harset packet
/// H09 widened its primary key, so no NPC could own both a ranged and a
/// melee ability and the question never arose. It does now: set 4 is
/// `584 Staff Auto Attack` + `710 Staff Melee AA` and set 5 is
/// `711 Ribbon Device Melee AA` + `712 Ribbon Device Auto Attack`. Since
/// the unfiltered pick is "lowest off-cooldown id", set 5's *primary* would
/// be the melee half — so without this filter a Goa'uld at 20 m plays a
/// ribbon swing, and a Jaffa plays a staff swing on every tick 584 is
/// cooling. Twelve of the fifteen stationary spawn rows in the seed use set
/// 4, and a pinned sentry can never close the gap to make the swing
/// truthful.
///
/// The 2009 Python selector never range-gated either —
/// `deprecated/python/cell/SGWMob.py:227` carries the literal
/// `# TODO: Check distance, LOS` above its `return ABILITY_Usable`. This is
/// that TODO, server-side and client-compatible.
///
/// # Why a fallback rather than `None`
///
/// Returning `None` when nothing is in reach would make the caller treat
/// the NPC as "all cooling" and hold fire — a melee-only NPC would freeze
/// at distance instead of walking in. Handing back the out-of-reach pick
/// instead lets [`ability_ranges`] report its real (short) `max_range`, so
/// the fight tick's existing out-of-range arm does the right thing for
/// free: a mobile NPC chases, and a stationary one holds and turns to face.
///
/// Since D-NY3 (NY-26) the fallback yields to a cooling ranged ability that
/// reaches the target (see `tactical_range`): `None` then leaves `fight.rs`
/// on `NPC_ATTACK_RANGE` (30 m), which holds with line of sight and paths
/// without it. Beyond that reach the fallback still closes, and the NPC
/// stops once inside it.
///
/// # Melee first inside reach (NC-20, D-NC4)
///
/// An NPC whose target is inside its melee reach takes an off-cooldown melee
/// ability before any ranged one, so a Jaffa at 2 m swings 710 rather than
/// firing 584, and a Goa'uld (set 5) at 2 m swings 711. Pets are exempt and
/// keep the lowest-id walk: the owner's kit order is theirs to pick. Since
/// D-NM89 a Jaffa body inside reach whose melee ability cools returns `None`
/// and waits for it (`melee_wait`); other bodies still fall through.
///
/// # Effect on single-ability sets
///
/// None. Every set that predates H09 — 1 (`579`), 2 (`221`), 3 (`559`), and
/// the retired `592` spawn-time placeholder — held one
/// `is_ranged = true` ability, so the filter either accepts the same pick
/// the unfiltered walk would have made, or accepts nothing and delegates to
/// it. Sets 4 and 5 are the only sets in the seed carrying a melee ability;
/// they differ only inside the melee reach, where the melee half now wins.
pub(in crate::cell) fn choose_npc_ability_within_reach(
    npc_id: u32,
    space_mgr: &SpaceManager,
    target_dist: f32,
    npc_attack_range: f32,
) -> Option<i32> {
    let npc = space_mgr.get_entity(npc_id)?;

    let mut ability_ids = npc.abilities.known_ability_ids();
    ability_ids.sort_unstable();

    let is_pet = super::pet::is_pet(space_mgr, npc_id);
    let melee_reach = super::melee_reach::melee_reach_m(space_mgr, npc_id);
    if !is_pet && target_dist <= melee_reach {
        let melee = ability_ids.iter().copied().find(|&id| {
            !npc.abilities.is_on_cooldown(id)
                && super::pet::ability_allowed(space_mgr, npc, id)
                && super::titan::ability_allowed(space_mgr, npc, id)
                && space_mgr
                    .ability_defs
                    .get(&id)
                    .is_some_and(|d| !d.is_ranged)
                && effective_max_range(
                    space_mgr.ability_defs.get(&id),
                    npc_attack_range,
                    melee_reach,
                ) >= target_dist
        });
        if melee.is_some() {
            return melee;
        }
    }
    // D-NM89 (OWNER DECISION 2026-12-08): a Jaffa inside reach whose melee
    // swing is cooling waits for it; no ranged fall-through (amends D-NC4).
    if super::melee_wait::jaffa_waits_for_melee(npc_id, space_mgr, target_dist, npc_attack_range) {
        return None;
    }

    let in_reach = ability_ids.into_iter().find(|&id| {
        !npc.abilities.is_on_cooldown(id)
            && super::pet::ability_allowed(space_mgr, npc, id)
            && super::titan::ability_allowed(space_mgr, npc, id)
            && effective_max_range(
                space_mgr.ability_defs.get(&id),
                npc_attack_range,
                melee_reach,
            ) >= target_dist
    });

    in_reach.or_else(|| {
        if super::tactical_range::holds_for_ranged(npc_id, space_mgr, target_dist, npc_attack_range)
        {
            None
        } else {
            choose_npc_ability(npc_id, space_mgr)
        }
    })
}

/// Resolve `(max_range, min_range)` for a chosen ability, falling back
/// to the server-default `NPC_ATTACK_RANGE` when the def is missing or
/// the field carries the `0` sentinel meaning "use server default."
///
/// `max_range` goes through [`effective_max_range`], so a melee ability
/// (`is_ranged = false`) reports the NPC's melee reach (`melee_reach_m`)
/// rather than the ranged default — that is what turns the fight tick's existing out-of-range arm
/// into "walk in before swinging."
///
/// `min_range` is `0.0` when the def carries `0` (no minimum). Distinct
/// from `max_range` which never zeroes legitimately — `0` always means
/// "default to `npc_attack_range`."
///
/// `chosen_ability == None` → all-cooling case; we still need a
/// max_range for the "should we walk toward the target?" gate, so the
/// fallback applies the same way as a missing def.
///
/// Returned as `(max, min)` because the call site reads `max` first in
/// the in-range check.
pub(super) fn ability_ranges(
    npc_id: u32,
    chosen_ability: Option<i32>,
    space_mgr: &SpaceManager,
    npc_attack_range: f32,
) -> (f32, f32) {
    let def = chosen_ability.and_then(|id| space_mgr.ability_defs.get(&id));
    let melee_reach = super::melee_reach::melee_reach_m(space_mgr, npc_id);
    let max_range = effective_max_range(def, npc_attack_range, melee_reach);
    let min_range = def.map_or(0.0, |d| d.min_range.max(0.0));
    (max_range, min_range)
}

/// Whether every ability the NPC knows is ranged: a known def with
/// `is_ranged = true`, or no def at all (which [`effective_max_range`]
/// resolves as ranged). An NPC with no known abilities counts too: it has no
/// melee swing, so it is ranged by default whether it fires the placeholder or
/// holds fire. Such an NPC steps back from a
/// target in its face (NA32, [`super::step_back`]); one with a melee swing
/// in its set swings instead.
pub(super) fn npc_is_ranged_only(npc_id: u32, space_mgr: &SpaceManager) -> bool {
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return false;
    };
    npc.abilities
        .known_ability_ids()
        .iter()
        .all(|id| space_mgr.ability_defs.get(id).is_none_or(|d| d.is_ranged))
}

/// Step back from the target, horizontally, to a point `distance` from it
/// in X and Z, at the NPC's own height. Returns `None` when the target is
/// straight above or below the NPC (no horizontal direction to back away
/// along).
///
/// A horizontal distance of `distance` is at least that in 3D, so the
/// caller's margin holds whatever the height difference.
///
/// # Why horizontal
///
/// This used to extrapolate the full 3D target→NPC vector, keeping its
/// vertical component. A player standing 5 u above the NPC put the backup
/// point under the floor, and one below put it in the air (audit M5).
/// Nothing re-grounded it: the waypoint went straight into `nav_path`.
/// The point returned here is still raw; the fight handler goes through
/// [`step_back_waypoint_on_mesh`], which slides it across the navmesh.
fn point_away_from(
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
    distance: f32,
) -> Option<cimmeria_common::Vector3> {
    let dx = npc_pos.x - target_pos.x;
    let dz = npc_pos.z - target_pos.z;
    let dist = (dx * dx + dz * dz).sqrt();
    if dist < f32::EPSILON {
        return None;
    }
    let scale = distance / dist;
    Some(cimmeria_common::Vector3::new(
        target_pos.x + dx * scale,
        npc_pos.y,
        target_pos.z + dz * scale,
    ))
}

/// The step-back waypoint `distance` from the target, on the walkable
/// surface (NA32, [`super::step_back`]).
///
/// [`point_away_from`] picks the direction; the navmesh then slides the NPC
/// from where it stands toward that point with Detour's `moveAlongSurface`.
/// The slide stops at a wall or ledge instead of passing through it, and the
/// result sits on the floor of the storey the NPC is on. Without a navmesh
/// the raw point is used, which is still at the NPC's own height. With a
/// navmesh the NPC is off, there is no step: `None`, which the step-back
/// treats as cornered, instead of the raw point through whatever is behind
/// it (NA41).
pub(super) fn step_back_waypoint_on_mesh(
    space_mgr: &SpaceManager,
    npc_id: u32,
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
    distance: f32,
) -> Option<cimmeria_common::Vector3> {
    let raw = point_away_from(npc_pos, target_pos, distance)?;
    match space_mgr.move_along_navmesh(npc_id, &npc_pos, &raw) {
        Some(slid) => Some(slid),
        None if space_mgr.space_has_navmesh(npc_id) => None,
        None => Some(raw),
    }
}

/// The pre-NA32 min-range backup point, `min_range + 1.0` from the target.
/// Kept for the M5 and degenerate-target guards, which pin the geometry
/// rather than the step-back policy. Compiled with the `test-support`
/// feature too, for [`compute_backup_waypoint_for_test`].
#[cfg(any(test, feature = "test-support"))]
pub(super) fn compute_backup_waypoint(
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
    min_range: f32,
) -> Option<cimmeria_common::Vector3> {
    point_away_from(npc_pos, target_pos, min_range + 1.0)
}

/// [`compute_backup_waypoint`]'s point slid across the navmesh.
#[cfg(test)]
pub(super) fn backup_waypoint_on_mesh(
    space_mgr: &SpaceManager,
    npc_id: u32,
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
    min_range: f32,
) -> Option<cimmeria_common::Vector3> {
    step_back_waypoint_on_mesh(space_mgr, npc_id, npc_pos, target_pos, min_range + 1.0)
}

/// Test-only re-export of `compute_backup_waypoint` so the sibling
/// `tests/npc_ai.rs` module can exercise its degenerate (co-located NPC +
/// target) branch.
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub fn compute_backup_waypoint_for_test(
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
    min_range: f32,
) -> Option<cimmeria_common::Vector3> {
    compute_backup_waypoint(npc_pos, target_pos, min_range)
}
