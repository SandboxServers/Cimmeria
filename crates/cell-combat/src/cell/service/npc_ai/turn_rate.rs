//! NPC turn rate: the yaw step cap and the per-NPC facing goal (NY-53d-a).
//!
//! `face_target` writes an NPC's yaw in one step, so a turn snaps. This
//! module keeps a [`FacingGoal`] per NPC and steps its yaw toward that goal
//! on every AoI tick, by at most [`NPC_TURN_RATE_RAD_PER_SEC`]. No caller
//! sets a goal yet, so [`facing_tick`] changes nothing until the facing
//! writes are routed through [`turn_toward`].
//!
//! The turn rate is the engine pawn's `RotationRate` (NR-41b, ORIGINAL CLIENT
//! VERIFIED). Whether the client smooths the server's facing itself is
//! UNRESOLVED (NX-32d U5, lab L3-R); the server caps the step either way.
//! TEST ONLY / NOT TESTED LIVE.

use std::f32::consts::{PI, TAU};

use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::CellEntity;
use cimmeria_wire::state_field::BSF_MOVEMENT_LOCK;

use crate::cell::combat::BSF_DEAD;
use crate::cell::space_manager::SpaceManager;

use super::turn_profile::turn_profile;

/// Engine `Default__Pawn` `RotationRate` yaw component, in rotator units
/// (65536 = one turn). ORIGINAL CLIENT VERIFIED (NR-41b).
pub const NPC_TURN_RATE_UNITS_PER_SEC: f32 = 20000.0;

/// [`NPC_TURN_RATE_UNITS_PER_SEC`] in radians per second: about 1.9175 rad/s,
/// 109.9 degrees/s.
pub const NPC_TURN_RATE_RAD_PER_SEC: f32 = NPC_TURN_RATE_UNITS_PER_SEC * TAU / 65536.0;

/// The AoI tick that drives [`facing_tick`] (`message_loop.rs`).
const FACING_TICK_SECS: f32 = 0.1;

/// How close a yaw must be to the wanted one to count as already facing it.
const FACING_EPSILON: f32 = 1e-4;

/// Per-NPC facing goal (yaw, radians). An entity extension: present only
/// while the NPC is still turning toward it.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct FacingGoal(pub f32);

/// Wrap an angle into `(-PI, PI]`, so an exact half turn goes the positive way.
fn wrap_angle(a: f32) -> f32 {
    PI - (PI - a).rem_euclid(TAU)
}

/// Step `current` toward `wanted` by at most `max_step`, the short way round.
/// Returns `wanted` exactly when it is within reach.
pub fn step_yaw(current: f32, wanted: f32, max_step: f32) -> f32 {
    let diff = wrap_angle(wanted - current);
    if diff.abs() <= max_step {
        return wanted;
    }
    // Wrap only across the seam: re-wrapping every value would round a
    // plain step (0.0 + 0.19) off its bit pattern.
    let next = current + max_step.copysign(diff);
    if next > PI {
        next - TAU
    } else if next <= -PI {
        next + TAU
    } else {
        next
    }
}

/// Ask the NPC to face `yaw`. No goal is kept when it already faces it.
/// A rooted body never turns (NM-D29).
pub fn turn_toward(npc: &mut CellEntity, yaw: f32) {
    if npc.is_rooted_body() {
        return;
    }
    if wrap_angle(yaw - npc.direction.y).abs() <= FACING_EPSILON {
        npc.extensions.remove::<FacingGoal>();
    } else {
        npc.extensions.insert(FacingGoal(yaw));
    }
}

/// NM-T06a (D-NM55): the largest heading error an NPC walks with. RECONSTRUCTED:
/// under the Jaffa BlendByDirection DirTolerance (40 degrees, NM-T04 § 1.3).
pub const PRE_TURN_HOLD_RAD: f32 = 0.610_865_2; // 35 degrees

/// Present while an NPC stands turning toward its next leg (NM-T06a).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct PreTurnHold {
    /// Heading of the leg the NPC is turning toward.
    pub leg_yaw: f32,
    /// Movement ticks spent holding so far.
    pub ticks: u32,
}

/// What the movement tick does with this NPC this tick.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PreTurn {
    /// The leg is within the gate: walk it.
    Walk,
    /// The NPC stood still and turned one step; `ticks` counts this tick.
    Holding { ticks: u32 },
    /// The leg came within the gate after a hold of `ticks` ticks.
    Released { ticks: u32 },
}

/// True when `npc` must turn in place before walking a leg of heading `leg_yaw`.
pub fn needs_pre_turn(npc: &CellEntity, leg_yaw: f32) -> bool {
    !npc.is_rooted_body()
        && wrap_angle(leg_yaw - npc.direction.y).abs() > turn_profile(npc).pre_turn_hold_rad
}

/// NM-T06a: hold `npc` and step its yaw one cap step toward `leg_yaw`, or let it walk.
pub fn pre_turn_hold(npc: &mut CellEntity, leg_yaw: f32) -> PreTurn {
    if !needs_pre_turn(npc, leg_yaw) {
        return match npc.extensions.remove::<PreTurnHold>() {
            Some(h) => PreTurn::Released { ticks: h.ticks },
            None => PreTurn::Walk,
        };
    }
    npc.extensions.remove::<FacingGoal>();
    let step = turn_profile(npc).rate_rad_per_sec * FACING_TICK_SECS;
    let next = step_yaw(npc.direction.y, leg_yaw, step);
    npc.direction = Vector3::new(0.0, next, 0.0);
    npc.velocity = [0.0; 3];
    let ticks = npc.extensions.get::<PreTurnHold>().map_or(0, |h| h.ticks) + 1;
    npc.extensions.insert(PreTurnHold { leg_yaw, ticks });
    PreTurn::Holding { ticks }
}

/// Tests only: face the first leg of `npc`'s path, so a fixture that is not
/// about turning walks on its first tick.
#[doc(hidden)]
pub fn face_first_leg(npc: &mut CellEntity) {
    if let Some(wp) = npc.nav_path.front().copied() {
        let yaw = (wp.x - npc.position.x).atan2(wp.z - npc.position.z);
        npc.direction = Vector3::new(0.0, yaw, 0.0);
    }
    npc.extensions.remove::<FacingGoal>();
    npc.extensions.remove::<PreTurnHold>();
}

/// Each AoI tick: step every AI-driven NPC that has a [`FacingGoal`]. The goal
/// is dropped on arrival or when `BSF_DEAD` is set. While `BSF_MOVEMENT_LOCK`
/// is set the goal is kept and the NPC does not turn.
pub fn facing_tick(space_mgr: &mut SpaceManager) {
    for id in space_mgr.ai_driven_npc_entity_ids() {
        let Some(npc) = space_mgr.get_entity_mut(id) else {
            continue;
        };
        let Some(goal) = npc.extensions.get::<FacingGoal>().map(|g| g.0) else {
            continue;
        };
        if npc.has_state_flag(BSF_DEAD) {
            npc.extensions.remove::<FacingGoal>();
            continue;
        }
        if npc.has_state_flag(BSF_MOVEMENT_LOCK) {
            continue;
        }
        let step = turn_profile(npc).rate_rad_per_sec * FACING_TICK_SECS;
        let next = step_yaw(npc.direction.y, goal, step);
        npc.direction = Vector3::new(0.0, next, 0.0);
        if next == goal {
            npc.extensions.remove::<FacingGoal>();
        }
    }
}

/// Tests only: run [`facing_tick`] 40 times (a half turn takes 17).
#[doc(hidden)]
pub fn settle_facing(space_mgr: &mut SpaceManager) {
    for _ in 0..40 {
        facing_tick(space_mgr);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const NPC: u32 = 900;

    /// One AI-driven NPC (class 0x04) at the origin, facing yaw 0.
    fn world() -> SpaceManager {
        let mut mgr = SpaceManager::new(1);
        mgr.parse_spaces_xml(
            r#"<?xml version="1.0"?><Spaces>
            <Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" />
            </Spaces>"#,
        )
        .unwrap();
        mgr.create_startup_spaces(
            r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
        )
        .unwrap();
        mgr.spawn_npc(NPC, "Castle", [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        mgr
    }

    fn yaw(mgr: &SpaceManager) -> f32 {
        mgr.get_entity(NPC).unwrap().direction.y
    }

    fn has_goal(mgr: &SpaceManager) -> bool {
        mgr.get_entity(NPC)
            .unwrap()
            .extensions
            .contains::<FacingGoal>()
    }

    #[test]
    fn step_yaw_takes_the_short_way() {
        // From 3.0 to -3.0 the short way crosses PI: 0.283 rad, not 5.9.
        let r = step_yaw(3.0, -3.0, 0.1);
        assert!((r - 3.1).abs() < 1e-4, "expected about 3.1, got {r}");
    }

    #[test]
    fn step_yaw_lands_exactly_within_one_step() {
        assert_eq!(step_yaw(0.0, 0.05, 0.19), 0.05);
    }

    #[test]
    fn step_yaw_caps_a_large_turn() {
        assert_eq!(step_yaw(0.0, PI, 0.19), 0.19);
    }

    #[test]
    fn facing_tick_turns_a_half_turn_over_seventeen_ticks() {
        let mut mgr = world();
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            npc.extensions.insert(FacingGoal(PI));
        }
        facing_tick(&mut mgr);
        assert!(
            (yaw(&mgr) - PI).abs() > 0.1,
            "one tick must not reach the goal"
        );
        assert!(has_goal(&mgr));
        for _ in 1..16 {
            facing_tick(&mut mgr);
        }
        assert!(has_goal(&mgr), "the goal is kept until arrival");
        facing_tick(&mut mgr);
        assert_eq!(yaw(&mgr), PI);
        assert!(!has_goal(&mgr), "the goal is removed on arrival");
    }

    fn pre_turn_npc(path: &[[f32; 3]]) -> SpaceManager {
        let mut mgr = world();
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            for p in path {
                npc.nav_path.push_back(Vector3::new(p[0], p[1], p[2]));
            }
        }
        mgr
    }

    #[test]
    fn pre_turn_gate_depends_on_the_body_set() {
        let mut mgr = world();
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.body_set = Some("BS_JaffaMale.BS_JaffaMale".to_string());
        assert!(needs_pre_turn(npc, PI), "a Jaffa turns before a half turn");
        npc.body_set = Some("MOB_TwillaTree.BS_MOB_TwillaTree".to_string());
        assert!(
            !needs_pre_turn(npc, PI),
            "a rooted Twilla never turns in place"
        );
    }

    #[test]
    fn pre_turn_hold_steps_one_cap_and_stops_the_body() {
        let mut mgr = pre_turn_npc(&[[0.0, 0.0, -10.0]]);
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.velocity = [1.0, 0.0, 1.0];
        assert_eq!(pre_turn_hold(npc, PI), PreTurn::Holding { ticks: 1 });
        assert_eq!(npc.velocity, [0.0; 3]);
        assert!((npc.direction.y - 0.19).abs() < 0.01);
        assert!(!npc.extensions.contains::<FacingGoal>());
    }

    #[test]
    fn facing_tick_drops_the_goal_of_a_dead_npc() {
        let mut mgr = world();
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            npc.direction = Vector3::new(0.0, 0.5, 0.0);
            npc.extensions.insert(FacingGoal(PI));
            npc.set_state_flag(BSF_DEAD);
        }
        facing_tick(&mut mgr);
        assert_eq!(yaw(&mgr), 0.5, "a dead NPC does not turn");
        assert!(!has_goal(&mgr), "the goal of a dead NPC is dropped");
    }
}
