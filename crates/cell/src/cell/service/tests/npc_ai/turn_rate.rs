//! NPC turn rate at the engine pawn rate (NY-53d-b): the facing writes of the
//! AI and the movement tick go through `turn_toward`, and `facing_tick` steps
//! the yaw by at most `NPC_TURN_RATE_RAD_PER_SEC` every 100 ms. TEST ONLY /
//! NOT TESTED LIVE.

use super::*;
use cimmeria_common::Vector3;
use cimmeria_entity::stats::HEALTH;
use std::f32::consts::{FRAC_PI_2, FRAC_PI_6, PI, TAU};
use tokio::sync::mpsc;

use crate::cell::service::npc_ai::{facing_tick, settle_facing, NPC_TURN_RATE_RAD_PER_SEC};

/// Signed short-way difference between two yaws, in `(-PI, PI]`.
fn yaw_gap(a: f32, b: f32) -> f32 {
    (a - b + PI).rem_euclid(TAU) - PI
}

/// NPC 200 at the origin, pinned, fighting player 101 due west of it, facing
/// due east (+PI/2). The target is directly behind the NPC: a half turn away.
fn pinned_sentry_facing_away() -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    mgr.create_entity(101, "Castle", [-40.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(p) = mgr.get_entity_mut(101) {
        p.is_player = true;
        if let Some(h) = p.stats.get_mut(HEALTH) {
            h.update(0, 100, 100);
            h.clear_dirty();
        }
    }
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.threat_list.insert(101, 10.0);
        npc.is_stationary = true;
        npc.direction = Vector3::new(0.0, FRAC_PI_2, 0.0);
    }
    mgr
}

async fn tick(mgr: &mut SpaceManager) {
    let (tx, _rx) = mpsc::channel(8);
    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
}

/// A stationary NPC turning to a target behind it does not snap: one AI tick
/// sets the goal, each `facing_tick` moves at most one 100 ms step, and the
/// settle lands it on the target.
///
/// Revert-proof: restoring the direct write in `face_target` makes the first
/// assertion fail, since the yaw is already the target yaw after the AI tick.
#[tokio::test]
async fn stationary_npc_turns_at_the_capped_rate() {
    let mut mgr = pinned_sentry_facing_away();
    let target = -FRAC_PI_2;
    tick(&mut mgr).await;

    let start = mgr.get_entity(200).unwrap().direction.y;
    assert!(
        yaw_gap(start, target).abs() > 1e-4,
        "the AI tick must not snap the NPC to its target yaw; got {start}"
    );

    facing_tick(&mut mgr);
    let after_one = mgr.get_entity(200).unwrap().direction.y;
    let moved = yaw_gap(after_one, start).abs();
    assert!(
        moved <= NPC_TURN_RATE_RAD_PER_SEC * 0.1 + 1e-4,
        "one facing tick may move at most the 100 ms step; moved {moved}"
    );

    settle_facing(&mut mgr);
    let yaw = mgr.get_entity(200).unwrap().direction.y;
    assert!(
        yaw_gap(yaw, target).abs() < 1e-4,
        "the settled NPC must face its target ({target}); got {yaw}"
    );
}

/// A moving NPC 30 degrees off its leg (due south, yaw PI) walks at once,
/// because the leg is inside the NM-T06a 35-degree gate. It turns toward the
/// leg over ticks: one movement tick and one facing tick leave the yaw short
/// of the leg, and the settle reaches it. A sharper leg is the pre-turn hold
/// (turn_yaw_trace (h), npc_movement_pre_turn_tests).
///
/// Revert-proof: restoring the direct write in `npc_movement` makes the first
/// assertion fail, since the yaw is already the leg yaw after the movement tick.
#[test]
fn moving_npc_turns_toward_its_leg_over_ticks() {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    if let Some(npc) = mgr.get_entity_mut(200) {
        // NM-T06a: inside the 35-degree gate, so the turn runs through turn_toward
        npc.direction = Vector3::new(0.0, PI - FRAC_PI_6, 0.0);
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -5.0));
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -10.0));
    }
    let leg = PI;

    crate::cell::service::ticks::npc_movement_tick(&mut mgr);
    facing_tick(&mut mgr);
    assert!(
        mgr.get_entity(200).unwrap().position.z < 0.0,
        "the NPC walks on tick 1: its leg is inside the NM-T06a gate"
    );
    let yaw = mgr.get_entity(200).unwrap().direction.y;
    assert!(
        yaw_gap(yaw, leg).abs() > 1e-4,
        "one movement tick and one facing tick must not finish the turn to the leg; got {yaw}"
    );

    settle_facing(&mut mgr);
    let yaw = mgr.get_entity(200).unwrap().direction.y;
    assert!(
        yaw_gap(yaw, leg).abs() < 1e-4,
        "the settled NPC must face its leg (PI); got {yaw}"
    );
}
