//! Pre-turn hold on the NPC movement tick (NM-T06a, D-NM55): an NPC more than
//! 35 degrees off its next leg turns in place before it walks. Each test runs
//! one movement tick and one `facing_tick` per 100 ms. Split out of
//! `npc_movement_tests.rs` to stay under the line cap.
//!
//! TEST ONLY / NOT TESTED LIVE.

use super::*;
use crate::cell::service::npc_ai::{
    facing_tick, FacingGoal, PreTurnHold, NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD,
};
use crate::cell::space_manager::SpaceManager;
use cimmeria_wire::state_field::BSF_MOVEMENT_LOCK;
use std::f32::consts::{FRAC_PI_6, PI};

const NPC: u32 = 210;

/// One AI-driven NPC at the origin, 0.6 units per tick, facing north.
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
    npc.move_speed = 0.6;
    mgr
}

/// Queue `path` as the NPC's nav path, first waypoint first.
fn set_path(mgr: &mut SpaceManager, path: &[[f32; 3]]) {
    let npc = mgr.get_entity_mut(NPC).unwrap();
    for p in path {
        npc.nav_path
            .push_back(cimmeria_common::Vector3::new(p[0], p[1], p[2]));
    }
}

fn pos(mgr: &SpaceManager) -> [f32; 3] {
    let p = mgr.get_entity(NPC).unwrap().position;
    [p.x, p.y, p.z]
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

/// One 100 ms step at the engine turn rate (about 0.1917 rad).
fn step() -> f32 {
    NPC_TURN_RATE_RAD_PER_SEC * 0.1
}

/// The number of ticks the NPC holds a leg a half turn away: the first tick
/// whose start yaw is inside the gate is the one that walks.
fn hold_ticks() -> usize {
    ((PI - PRE_TURN_HOLD_RAD) / step()).ceil() as usize
}

/// Revert-proof: without the hold the NPC walks 0.6 units south on tick 1.
#[test]
fn holds_position_while_the_leg_is_behind() {
    let mut mgr = npc_at_origin();
    set_path(&mut mgr, &[[0.0, 0.0, -10.0]]);

    npc_movement_tick(&mut mgr);
    facing_tick(&mut mgr);

    assert_eq!(pos(&mgr), [0.0, 0.0, 0.0], "the NPC stands still");
    let v = mgr.get_entity(NPC).unwrap().velocity;
    assert_eq!(v, [0.0; 3], "no velocity while it turns");
    assert!(
        (yaw(&mgr) - step()).abs() < 1e-4,
        "one cap step; got {}",
        yaw(&mgr)
    );
}

#[test]
fn walks_once_within_the_gate() {
    let mut mgr = npc_at_origin();
    set_path(&mut mgr, &[[0.0, 0.0, -10.0]]);
    let n = hold_ticks();

    for tick in 1..=n {
        npc_movement_tick(&mut mgr);
        facing_tick(&mut mgr);
        assert_eq!(pos(&mgr), [0.0, 0.0, 0.0], "held on tick {tick} of {n}");
    }
    npc_movement_tick(&mut mgr);
    facing_tick(&mut mgr);
    assert!(pos(&mgr)[2] < -0.5, "walks on tick {}", n + 1);

    for _ in n + 1..17 {
        npc_movement_tick(&mut mgr);
        facing_tick(&mut mgr);
    }
    assert!(
        (yaw(&mgr) - PI).abs() < 1e-3,
        "the NPC is on the leg heading by tick 17; got {}",
        yaw(&mgr)
    );
}

#[test]
fn small_turn_walks_at_once() {
    let mut mgr = npc_at_origin();
    // A leg 30 degrees off north: inside the 35-degree gate.
    set_path(
        &mut mgr,
        &[[10.0 * FRAC_PI_6.sin(), 0.0, 10.0 * FRAC_PI_6.cos()]],
    );

    npc_movement_tick(&mut mgr);

    assert!(pos(&mgr)[0] > 0.0, "the NPC walks on tick 1");
    let npc = mgr.get_entity(NPC).unwrap();
    assert!(
        npc.extensions.contains::<FacingGoal>(),
        "the turn runs alongside"
    );
    assert!(!npc.extensions.contains::<PreTurnHold>());
}

#[test]
fn sharp_corner_stops_then_turns() {
    let mut mgr = npc_at_origin();
    set_path(&mut mgr, &[[0.0, 0.0, 0.5], [10.0, 0.0, 0.5]]);

    npc_movement_tick(&mut mgr);
    let npc = mgr.get_entity(NPC).unwrap();
    assert_eq!(npc.position.z, 0.5, "the NPC snaps to the corner");
    assert_eq!(
        npc.velocity, [0.0; 3],
        "a corner stop sends no sideways velocity"
    );
    assert_eq!(npc.nav_path.len(), 1);

    facing_tick(&mut mgr);
    npc_movement_tick(&mut mgr);
    assert_eq!(pos(&mgr)[0], 0.0, "the NPC holds at the corner");
    assert!(mgr
        .get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<PreTurnHold>());

    for _ in 0..20 {
        facing_tick(&mut mgr);
        npc_movement_tick(&mut mgr);
    }
    assert!(pos(&mgr)[0] > 0.0, "it walks the leg once within the gate");
}

#[test]
fn movement_lock_wins_over_the_hold() {
    let mut mgr = npc_at_origin();
    set_path(&mut mgr, &[[0.0, 0.0, -10.0]]);
    mgr.get_entity_mut(NPC)
        .unwrap()
        .set_state_flag(BSF_MOVEMENT_LOCK);

    npc_movement_tick(&mut mgr);

    assert_eq!(pos(&mgr), [0.0, 0.0, 0.0]);
    assert_eq!(yaw(&mgr), 0.0, "a locked NPC does not turn either");
    assert!(!mgr
        .get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<PreTurnHold>());
}

#[test]
fn rooted_body_is_never_held() {
    let mut mgr = npc_at_origin();
    mgr.get_entity_mut(NPC).unwrap().body_set =
        Some("MOB_TwillaTree.BS_MOB_TwillaTree".to_string());
    set_path(&mut mgr, &[[0.0, 0.0, -10.0]]);

    npc_movement_tick(&mut mgr);

    assert!(pos(&mgr)[2] < -0.5, "a rooted body walks at once");
    assert!(!mgr
        .get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<PreTurnHold>());
}
