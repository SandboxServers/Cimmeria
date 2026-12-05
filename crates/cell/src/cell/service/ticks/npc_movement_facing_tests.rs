//! Facing on the NPC movement tick: a leg turns the NPC over several AoI ticks
//! at the capped rate, and a waypoint with no heading leaves the pending turn
//! alone. Split out of `npc_movement_tests.rs` to stay under the line cap.

use super::*;
use crate::cell::service::npc_ai::{facing_tick, settle_facing, turn_toward};
use crate::cell::space_manager::SpaceManager;
use std::f32::consts::{FRAC_PI_2, PI};

const NPC: u32 = 200;

/// One AI-driven NPC at the origin, speed 5 per tick, facing north.
fn npc_at_origin() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_entity(NPC, "Castle", [0.0; 3], [0.0; 3])
        .unwrap();
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.is_player = false;
    npc.class_id = 0x04;
    npc.move_speed = 5.0;
    mgr
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

/// A 400-unit leg down +X (heading +PI/2) turns the NPC over several ticks.
/// The capped turn takes nine AoI ticks (one step is about 0.19 rad), so
/// after nine movement and facing ticks the yaw is on the leg heading, not
/// near north.
///
/// Revert-proof: writing `[0, 0, 0]` as the leg-step direction resets the yaw
/// before every facing tick, so the yaw stays at one step (0.19) and the
/// first assertion fails.
#[test]
fn a_long_leg_turns_the_npc_over_several_ticks_to_its_heading() {
    let mut mgr = npc_at_origin();
    mgr.get_entity_mut(NPC)
        .unwrap()
        .nav_path
        .push_back(cimmeria_common::Vector3::new(400.0, 0.0, 0.0));

    for _ in 0..9 {
        npc_movement_tick(&mut mgr);
        facing_tick(&mut mgr);
    }
    assert!(
        !mgr.get_entity(NPC).unwrap().nav_path.is_empty(),
        "the leg is still under way"
    );
    assert!(
        (yaw(&mgr) - FRAC_PI_2).abs() < 1e-4,
        "nine capped turns reach the leg heading (+PI/2); got {}",
        yaw(&mgr)
    );

    for _ in 0..80 {
        npc_movement_tick(&mut mgr);
    }
    settle_facing(&mut mgr);
    assert!(mgr.get_entity(NPC).unwrap().nav_path.is_empty());
    assert!(
        (yaw(&mgr) - FRAC_PI_2).abs() < 1e-4,
        "the leg ends on its heading; got {}",
        yaw(&mgr)
    );
}

/// A waypoint the NPC already stands on has no heading, so it must not cancel
/// the turn still pending toward the last real leg. The fallback used to pass
/// the current yaw to `turn_toward`, which dropped the goal.
///
/// Revert-proof: restoring `keep = direction.y` drops the goal, so the NPC
/// stays at 0.5 instead of turning on to PI.
#[test]
fn arriving_on_a_waypoint_with_no_heading_keeps_the_pending_turn() {
    let mut mgr = npc_at_origin();
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.direction = cimmeria_common::Vector3::new(0.0, 0.5, 0.0);
    npc.nav_path
        .push_back(cimmeria_common::Vector3::new(0.0, 0.0, 0.0));
    turn_toward(npc, PI);

    npc_movement_tick(&mut mgr);
    settle_facing(&mut mgr);

    let npc = mgr.get_entity(NPC).unwrap();
    assert!(npc.nav_path.is_empty(), "the waypoint is consumed");
    assert!(
        (npc.direction.y - PI).abs() < 1e-6,
        "the pending turn to PI must survive the headless arrival; got {}",
        npc.direction.y
    );
}
