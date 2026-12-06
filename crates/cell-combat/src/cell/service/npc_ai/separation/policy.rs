//! Separation geometry (NM-B12, D-NM31; RECONSTRUCTED): where an NPC may
//! stand round its target without overlapping another body. The original
//! client's spread of several attackers was never recovered, so these rules
//! are reconstructed. Pure functions over positions, so each rule has a unit
//! test that needs no `SpaceManager`.

use std::f32::consts::PI;
use std::time::{Duration, Instant};

use cimmeria_common::Vector3;

use super::super::chase::policy::{COMBINED_RADII, REPATH_VERTICAL};
use super::super::leash::policy::horizontal_distance;

/// Body radius of an NPC with no `npc_melee_reach` row: half of
/// `COMBINED_RADII` (RECONSTRUCTED).
pub(in crate::cell::service) const DEFAULT_BODY_RADIUS: f32 = COMBINED_RADII / 2.0;

/// Two bodies overlap only when they are closer than their radii less this,
/// so touching is allowed.
pub(super) const OVERLAP_TOLERANCE: f32 = 0.05;

/// Minimum time between two make-room steps by the same NPC.
pub(super) const MAKE_ROOM_COOLDOWN: Duration = Duration::from_secs(3);

/// Margin kept inside an ability's `max_range` when an NPC makes room.
pub(super) const REACH_MARGIN: f32 = 0.25;

/// A chase goal is spread only on a ring no wider than this.
pub(super) const SPREAD_MAX_RING: f32 = 6.0;

/// Radius within which other NPCs count as neighbours of a target.
pub(super) const SEPARATION_SCAN_M: f32 = 35.0;

/// Smallest angle between two ring candidates, in degrees.
const MIN_STEP_DEG: f32 = 5.0;

/// Largest angle between two ring candidates, in degrees.
const MAX_STEP_DEG: f32 = 30.0;

/// How many candidates are tried on each side of the bearing.
const MAX_STEPS_PER_SIDE: u32 = 12;

/// A body on the ground: its horizontal centre and its radius.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct Body {
    /// Centre of the body.
    pub(super) pos: Vector3,
    /// Radius in world units.
    pub(super) radius: f32,
}

/// Another NPC near the target, with whether it holds its ground.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct Neighbour {
    /// Entity id, used to pick which of two overlapping NPCs yields.
    pub(super) id: u32,
    /// Where the neighbour stands now.
    pub(super) body: Body,
    /// True when the neighbour is stationary or not Fighting.
    pub(super) holds: bool,
}

/// Why an NPC should make room, or that it need not.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum Crowd {
    /// Nothing overlaps this NPC.
    Clear,
    /// The NPC overlaps its target.
    Target,
    /// The NPC overlaps a neighbour that has priority over it.
    Npc,
}

/// `p` with radius `r` overlaps `b`: closer, horizontally, than the two radii
/// less `OVERLAP_TOLERANCE` (touching is allowed).
pub(super) fn overlaps(p: &Vector3, r: f32, b: &Body) -> bool {
    horizontal_distance(p, &b.pos) < r + b.radius - OVERLAP_TOLERANCE
}

/// True when `p` with radius `r` overlaps none of `others`.
pub(super) fn is_clear(p: &Vector3, r: f32, others: &[Body]) -> bool {
    !others.iter().any(|b| overlaps(p, r, b))
}

/// Points on the circle of radius `ring` round `center`, at `from.y`: first
/// the bearing of `from` itself, then alternately +step and -step, +2 step,
/// -2 step, ... up to half a turn. The step is the angle whose chord is the
/// NPC's diameter, clamped to 5-30 degrees. A degenerate bearing uses +X,
/// as `chase_goal` does.
pub(super) fn ring_candidates(
    center: &Vector3,
    from: &Vector3,
    ring: f32,
    own_r: f32,
) -> Vec<Vector3> {
    if ring <= f32::EPSILON {
        return vec![*from];
    }
    let (dx, dz) = (from.x - center.x, from.z - center.z);
    let base = if dx.hypot(dz) > f32::EPSILON {
        dz.atan2(dx)
    } else {
        0.0
    };
    let step = (2.0 * (own_r / ring).min(1.0).asin())
        .to_degrees()
        .clamp(MIN_STEP_DEG, MAX_STEP_DEG)
        .to_radians();
    let at = |a: f32| Vector3::new(center.x + ring * a.cos(), from.y, center.z + ring * a.sin());
    let mut out = vec![at(base)];
    for k in 1..=MAX_STEPS_PER_SIDE {
        let a = step * k as f32;
        if a > PI + 1e-3 {
            break;
        }
        out.push(at(base + a));
        out.push(at(base - a));
    }
    out
}

/// Why an NPC in reach should make room: it overlaps its target, or a
/// neighbour that has priority over it (a lower entity id, or one that holds:
/// stationary or not Fighting).
pub(super) fn crowding(own_id: u32, own: &Body, target: &Body, neighbours: &[Neighbour]) -> Crowd {
    if overlaps(&own.pos, own.radius, target) {
        return Crowd::Target;
    }
    let blocked = neighbours
        .iter()
        .any(|n| (n.holds || n.id < own_id) && overlaps(&own.pos, own.radius, &n.body));
    if blocked {
        Crowd::Npc
    } else {
        Crowd::Clear
    }
}

/// The ring an NPC making room steps along: its current distance, never
/// inside the two bodies, and never past `max_range - REACH_MARGIN` when that
/// cap leaves room for the bodies (so melee stays in reach and a ranged NPC
/// keeps its band).
pub(super) fn make_room_ring(dist: f32, own_r: f32, target_r: f32, max_range: f32) -> f32 {
    let floor = own_r + target_r;
    let ring = dist.max(floor);
    let cap = max_range - REACH_MARGIN;
    if cap >= floor {
        ring.min(cap)
    } else {
        ring
    }
}

/// True when the make-room cooldown has run out, or no step was made yet.
pub(super) fn cooldown_elapsed(last: Option<Instant>, now: Instant) -> bool {
    last.is_none_or(|t| now.saturating_duration_since(t) >= MAKE_ROOM_COOLDOWN)
}

/// A chase goal moved round `target` on its own ring to the first point
/// clear of `others`. A clear `previous` goal on the same ring is kept, so
/// the route is not replanned. A ring wider than `SPREAD_MAX_RING`, no
/// others, or a full ring leaves `goal` as it is.
pub(super) fn spread_goal(
    goal: Vector3,
    target: &Vector3,
    own_r: f32,
    others: &[Body],
    previous: Option<Vector3>,
) -> Vector3 {
    let ring = horizontal_distance(&goal, target);
    if ring > SPREAD_MAX_RING || others.is_empty() {
        return goal;
    }
    if let Some(p) = previous {
        let same_ring = (horizontal_distance(&p, target) - ring).abs() <= REACH_MARGIN
            && (p.y - goal.y).abs() <= REPATH_VERTICAL;
        if same_ring && is_clear(&p, own_r, others) {
            return p;
        }
    }
    ring_candidates(target, &goal, ring, own_r)
        .into_iter()
        .find(|c| is_clear(c, own_r, others))
        .unwrap_or(goal)
}
