//! NPC separation (NM-B12, D-NM31; RECONSTRUCTED): several NPCs on one
//! target do not stand inside each other or the target. `policy` is the
//! pure geometry; the glue below reads the `SpaceManager` and makes the
//! in-reach make-room decision.

mod policy;
#[cfg(test)]
mod tests;

use std::time::Instant;

use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::AiState;

use crate::cell::combat;
use crate::cell::space_manager::SpaceManager;

use super::detectors::MoveSource;
use super::leash::policy::horizontal_distance;
use policy::{Body, Crowd, Neighbour};

/// This NPC's body radius: its `npc_melee_reach` row (NM-B04), else
/// `DEFAULT_BODY_RADIUS` (0.5 m, RECONSTRUCTED).
pub(super) fn body_radius_m(space_mgr: &SpaceManager, id: u32) -> f32 {
    space_mgr
        .get_entity(id)
        .and_then(|e| e.template_id)
        .and_then(|t| space_mgr.npc_body_radius.get(&t).copied())
        .unwrap_or(policy::DEFAULT_BODY_RADIUS)
}

/// A player target is `TARGET_BODY_RADIUS`; an NPC target uses its own body.
fn target_radius(space_mgr: &SpaceManager, target_id: u32) -> f32 {
    match space_mgr.get_entity(target_id) {
        Some(t) if t.is_player => super::chase::policy::TARGET_BODY_RADIUS,
        _ => body_radius_m(space_mgr, target_id),
    }
}

/// Living NPCs within `SEPARATION_SCAN_M` of the target, other than this one:
/// each as it stands now, and the point it has claimed (the end of its route,
/// else where it stands).
fn neighbours(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> Vec<(Neighbour, Body)> {
    space_mgr
        .npc_ids_near(target_id, policy::SEPARATION_SCAN_M)
        .into_iter()
        .filter(|&id| id != npc_id)
        .filter_map(|id| {
            let e = space_mgr.get_entity(id)?;
            if combat::is_dead_state(e.state_field) || e.ai_state() == AiState::Dead {
                return None;
            }
            let radius = body_radius_m(space_mgr, id);
            let holds = e.is_stationary || e.ai_state() != AiState::Fighting;
            let claimed = e.nav_path.back().copied().unwrap_or(e.position);
            Some((
                Neighbour {
                    id,
                    body: Body {
                        pos: e.position,
                        radius,
                    },
                    holds,
                },
                Body {
                    pos: claimed,
                    radius,
                },
            ))
        })
        .collect()
}

/// A chase goal on the stop ring moved to the first point clear of the other
/// NPCs' claimed points (NM-B12, RECONSTRUCTED). A clear earlier goal is kept,
/// so the route is not replanned for it.
pub(super) fn spread_chase_goal(
    space_mgr: &SpaceManager,
    npc_id: u32,
    target_id: u32,
    target_pos: &Vector3,
    goal: Vector3,
) -> Vector3 {
    if horizontal_distance(&goal, target_pos) > policy::SPREAD_MAX_RING {
        return goal;
    }
    let others: Vec<Body> = neighbours(space_mgr, npc_id, target_id)
        .into_iter()
        .map(|(_, claimed)| claimed)
        .collect();
    let previous = space_mgr
        .get_entity(npc_id)
        .and_then(|e| e.leash.chase_route)
        .map(|r| r.goal);
    policy::spread_goal(
        goal,
        target_pos,
        body_radius_m(space_mgr, npc_id),
        &others,
        previous,
    )
}

/// The inputs of one make-room decision, read off the fight tick.
pub(super) struct MakeRoomStep {
    /// The NPC that may make room.
    pub(super) npc_id: u32,
    /// Its combat target.
    pub(super) target_id: u32,
    /// Where the NPC stands.
    pub(super) npc_pos: Vector3,
    /// Where the target stands.
    pub(super) target_pos: Vector3,
    /// Distance from the NPC to the target.
    pub(super) dist_to_target: f32,
    /// The chosen ability's `max_range`.
    pub(super) max_range: f32,
}

/// One make-room decision for a mobile NPC in reach of its target (NM-B12,
/// D-NM31; RECONSTRUCTED). `true`: the NPC is stepping and does not attack
/// this tick.
pub(super) fn make_room(space_mgr: &mut SpaceManager, s: MakeRoomStep, now: Instant) -> bool {
    if in_flight(space_mgr, s.npc_id) {
        super::note_outcome("make_room_walking");
        return true;
    }
    let last = space_mgr
        .get_entity(s.npc_id)
        .and_then(|n| n.leash.separate_at);
    if !policy::cooldown_elapsed(last, now) {
        return false;
    }
    let own = Body {
        pos: s.npc_pos,
        radius: body_radius_m(space_mgr, s.npc_id),
    };
    let target = Body {
        pos: s.target_pos,
        radius: target_radius(space_mgr, s.target_id),
    };
    let near = neighbours(space_mgr, s.npc_id, s.target_id);
    let current: Vec<Neighbour> = near.iter().map(|(n, _)| *n).collect();
    let crowd = policy::crowding(s.npc_id, &own, &target, &current);
    if crowd == Crowd::Clear {
        return false;
    }
    let ring = policy::make_room_ring(s.dist_to_target, own.radius, target.radius, s.max_range);
    let mut others: Vec<Body> = near.iter().map(|(_, c)| *c).collect();
    others.push(target);
    let meshed = space_mgr.space_has_navmesh(s.npc_id);
    let waypoint = policy::ring_candidates(&s.target_pos, &s.npc_pos, ring, own.radius)
        .into_iter()
        .filter(|c| policy::is_clear(c, own.radius, &others))
        .find_map(|c| {
            if !meshed {
                return Some(c);
            }
            space_mgr
                .move_along_navmesh(s.npc_id, &s.npc_pos, &c)
                .filter(|p| policy::is_clear(p, own.radius, &others))
                .filter(|p| {
                    horizontal_distance(p, &s.target_pos) <= ring + policy::OVERLAP_TOLERANCE
                })
        });
    if let Some(npc) = space_mgr.get_entity_mut(s.npc_id) {
        npc.leash.separate_at = Some(now);
    }
    let Some(w) = waypoint else {
        super::note_outcome("make_room_cornered");
        log(space_mgr, &s, "make_room_cornered", crowd, ring, None);
        return false;
    };
    if let Some(npc) = space_mgr.get_entity_mut(s.npc_id) {
        super::replace_nav_path_on(npc, [w]);
    }
    space_mgr
        .npc_detectors
        .note_move_source(s.npc_id, MoveSource::Separate);
    super::note_outcome("make_room");
    log(space_mgr, &s, "make_room", crowd, ring, Some(w));
    true
}

/// Whether this NPC is still walking a make-room step.
fn in_flight(space_mgr: &SpaceManager, npc_id: u32) -> bool {
    space_mgr
        .get_entity(npc_id)
        .is_some_and(|n| !n.nav_path.is_empty())
        && space_mgr.npc_detectors.move_source(npc_id) == Some(MoveSource::Separate)
}

/// The `decision` row of a make-room outcome (debug; NPC-vs-NPC, so no NameBook).
fn log(
    space_mgr: &SpaceManager,
    s: &MakeRoomStep,
    outcome: &'static str,
    crowd: Crowd,
    ring: f32,
    waypoint: Option<Vector3>,
) {
    let w = waypoint.unwrap_or(s.npc_pos);
    tracing::debug!(
        target: "npc_ai",
        event = "decision",
        decision_outcome = outcome,
        npc_id = s.npc_id,
        npc_name = space_mgr.entity_label(s.npc_id),
        target_id = s.target_id,
        target_name = space_mgr.entity_label(s.target_id),
        reason = if crowd == Crowd::Target { "target" } else { "npc" },
        dist_to_target = s.dist_to_target,
        ring,
        stepped = waypoint.is_some(),
        step_x = w.x,
        step_y = w.y,
        step_z = w.z,
        "NPC AI: making room round the target (NM-B12 separation)"
    );
}
