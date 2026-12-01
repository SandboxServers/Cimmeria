//! NM-A18: the NM-A10 aim gate on the cases where packet order and aim differ:
//! an orbiting target, a rapid target switch, a repositioned NPC and a smooth
//! half turn. TEST ONLY / NOT TESTED LIVE.
//!
//! A launch is judged against the bearing of the player the scenario names as current; in the switch test the two players are 180 degrees apart, so a launch within tolerance of that bearing cannot be at the other one.
//!
//! Time is driven only through `facing_tick`, the AI pass and the retry sweep.
//! Each "tick" stands for one 100 ms AoI tick: the test moves the world, runs
//! one AI pass (the sweep when a retry is pending, else `npc_ai_tick`), then
//! turns the NPC one step. Retry deadlines are forced due and cooldowns are
//! cleared, so no test sleeps or waits on the wall clock.
//!
//! Every test fails when the `defers_now` call in `npc_ai_fight` is removed:
//! the NPC then fires on its first pass, whatever its yaw.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    facing_tick, npc_ai_retry_sweep, npc_ai_tick, NPC_AIM_TOLERANCE_RAD, NPC_TURN_RATE_RAD_PER_SEC,
};
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use std::f32::consts::{PI, TAU};
use std::time::Instant;
use tokio::sync::mpsc;

const NPC: u32 = 200;
const A: u32 = 101;
const B: u32 = 102;
/// Pistol Shot's seeded event set and its Ability_End sequence.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;

/// Signed short-way difference `wanted - current`, in `[-PI, PI]`.
fn yaw_gap(current: f32, wanted: f32) -> f32 {
    (wanted - current + PI).rem_euclid(TAU) - PI
}

/// Yaw (the `face_target` convention) from the NPC to `target`.
fn bearing(mgr: &SpaceManager, target: u32) -> f32 {
    let n = mgr.get_entity(NPC).unwrap().position;
    let t = mgr.get_entity(target).unwrap().position;
    (t.x - n.x).atan2(t.z - n.z)
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

/// A stationary Fighting NPC at the origin facing yaw 0 (due +Z), one connected
/// witness player per `(id, position)`, and a threat entry for each.
fn fixture(players: &[(u32, [f32; 3])]) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    for &(id, pos) in players {
        mgr.create_entity(id, "Castle", pos, [0.0; 3]).unwrap();
        let p = mgr.get_entity_mut(id).unwrap();
        p.is_player = true;
        p.player_id = Some(id as i32);
        if let Some(h) = p.stats.get_mut(HEALTH) {
            h.update(0, 100, 100);
            h.clear_dirty();
        }
        mgr.connect_entity(id);
    }
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.is_stationary = true;
    npc.direction = Vector3::new(0.0, 0.0, 0.0);
    for &(id, _) in players {
        npc.threat_list.insert(id, 1.0);
    }
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// Make `top` the NPC's top threat.
fn set_top(mgr: &mut SpaceManager, players: &[u32], top: u32) {
    let npc = mgr.get_entity_mut(NPC).unwrap();
    for &id in players {
        npc.threat_list
            .insert(id, if id == top { 10.0 } else { 1.0 });
    }
}

fn on_sequence_sent(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> bool {
    let mut sent = false;
    while let Ok(m) = rx.try_recv() {
        sent |= matches!(
            m,
            CellToBaseMsg::WitnessEntityMethod {
                entity_id: NPC,
                method_index: ON_SEQUENCE,
                ..
            }
        );
    }
    sent
}

/// One 100 ms tick. Runs one AI pass with the NPC's yaw as it stands and
/// returns `Some(error)` when that pass launched: the signed yaw error to
/// `target` at that moment. Then turns the NPC one step.
async fn tick(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
    target: u32,
) -> Option<f32> {
    let engine = ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    let error = yaw_gap(yaw(mgr), bearing(mgr, target));
    let npc = mgr.get_entity_mut(NPC).unwrap();
    // Every pass is a firing pass: a launch must be refused by aim alone.
    npc.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
        &npc.abilities.known_ability_ids(),
    );
    if mgr.pending_ai_retries.contains(&NPC) {
        mgr.get_entity_mut(NPC).unwrap().ai_retry_at = Some(Instant::now());
        npc_ai_retry_sweep(tx, mgr, &events).await;
    } else {
        npc_ai_tick(tx, mgr, &events).await;
    }
    let launched = on_sequence_sent(rx);
    facing_tick(mgr);
    launched.then_some(error)
}

fn assert_aimed(launches: &[(u32, f32)]) {
    for &(at, error) in launches {
        assert!(
            error.abs() <= NPC_AIM_TOLERANCE_RAD,
            "launch at tick {at} left {error:.3} rad off its target (tolerance {NPC_AIM_TOLERANCE_RAD})"
        );
    }
}

/// The target circles the NPC on a 6 m radius at 4 m/s for 10 s, starting a
/// quarter turn off its facing. Every launch is aimed at the target's position
/// of that tick, and the NPC still manages to fire while it keeps up.
#[tokio::test]
async fn orbiting_target_never_draws_a_launch_outside_tolerance() {
    let mut mgr = fixture(&[(A, [6.0, 0.0, 0.0])]);
    let (tx, mut rx) = mpsc::channel(4096);
    let step = 4.0 * 0.1 / 6.0;
    let mut launches = Vec::new();
    for k in 0..100u32 {
        let theta = PI / 2.0 + step * k as f32;
        mgr.update_position_preserving_facing(
            A,
            [6.0 * theta.sin(), 0.0, 6.0 * theta.cos()],
            [0.0; 3],
        );
        if let Some(error) = tick(&mut mgr, &tx, &mut rx, A).await {
            launches.push((k, error));
        }
    }
    assert!(
        launches.len() >= 10,
        "an NPC keeping up with the orbit must fire: {launches:?}"
    );
    assert_aimed(&launches);
}

/// Two players 180 degrees apart; the threat top flips every 300 ms for 3 s,
/// faster than the half turn takes. Each launch is at the current top threat,
/// within tolerance of its bearing, never at the one the NPC turned away from.
#[tokio::test]
async fn rapid_target_switch_never_fires_at_the_old_bearing() {
    let mut mgr = fixture(&[(A, [0.0, 0.0, 8.0]), (B, [0.0, 0.0, -8.0])]);
    let (tx, mut rx) = mpsc::channel(4096);
    let mut launches = Vec::new();
    for k in 0..30u32 {
        let top = if (k / 3) % 2 == 0 { A } else { B };
        set_top(&mut mgr, &[A, B], top);
        if let Some(error) = tick(&mut mgr, &tx, &mut rx, top).await {
            launches.push((k, error));
        }
    }
    assert!(
        launches.iter().any(|&(k, _)| k < 3),
        "the NPC starts aimed at A and fires before the first switch: {launches:?}"
    );
    // No "fires again" check: after each switch the NPC needs the turn back
    // plus the NM-A10b hold tick, and the 300 ms windows are shorter, so it
    // legitimately never launches at the switched-to target.
    assert_aimed(&launches);
}

/// Two players 180 degrees apart; the NPC starts aimed at A, then the threat top
/// moves to B and stays there for 3 s. Once the NPC has turned to B it must fire
/// at B, and every launch is within tolerance of its bearing.
#[tokio::test]
async fn switched_target_is_fired_at_once_it_is_faced() {
    let mut mgr = fixture(&[(A, [0.0, 0.0, 8.0]), (B, [0.0, 0.0, -8.0])]);
    let (tx, mut rx) = mpsc::channel(4096);
    for _ in 0..3 {
        set_top(&mut mgr, &[A, B], A);
        tick(&mut mgr, &tx, &mut rx, A).await;
    }
    let mut launches = Vec::new();
    for k in 0..30u32 {
        set_top(&mut mgr, &[A, B], B);
        if let Some(error) = tick(&mut mgr, &tx, &mut rx, B).await {
            launches.push((k, error));
        }
    }
    assert!(
        launches.iter().any(|&(k, _)| k >= 10),
        "the NPC turns to B and fires at it: {launches:?}"
    );
    assert_aimed(&launches);
}

/// The NPC is teleported 5 m sideways mid-fight. Its next launch waits for the
/// yaw to come within tolerance of the new bearing.
#[tokio::test]
async fn repositioned_npc_reaims_before_it_fires() {
    let mut mgr = fixture(&[(A, [0.0, 0.0, 8.0])]);
    let (tx, mut rx) = mpsc::channel(4096);
    let mut before = Vec::new();
    for k in 0..4u32 {
        if let Some(error) = tick(&mut mgr, &tx, &mut rx, A).await {
            before.push((k, error));
        }
    }
    assert!(!before.is_empty(), "the aimed NPC fires before the move");
    mgr.update_position_preserving_facing(NPC, [5.0, 0.0, 0.0], [0.0; 3]);
    let new_error = yaw_gap(yaw(&mgr), bearing(&mgr, A));
    assert!(
        new_error.abs() > NPC_AIM_TOLERANCE_RAD,
        "the fixture must put the NPC out of aim; error {new_error}"
    );
    let mut after = Vec::new();
    for k in 0..12u32 {
        if let Some(error) = tick(&mut mgr, &tx, &mut rx, A).await {
            after.push((k, error));
        }
    }
    assert!(
        after.first().is_some_and(|&(k, _)| k > 0),
        "the first pass after the move must not launch: {after:?}"
    );
    assert!(!after.is_empty(), "the NPC fires once it has re-aimed");
    assert_aimed(&after);
}

/// A half turn: each facing step is at most the 100 ms turn rate, the yaw never
/// reverses, and nothing launches while the error is above tolerance.
#[tokio::test]
async fn turn_is_smooth_and_no_launch_happens_mid_turn() {
    let mut mgr = fixture(&[(A, [0.0, 0.0, -8.0])]);
    let (tx, mut rx) = mpsc::channel(4096);
    let max_step = NPC_TURN_RATE_RAD_PER_SEC * 0.1 + 1e-4;
    let mut launches = Vec::new();
    let mut steps = Vec::new();
    for k in 0..30u32 {
        let before = yaw(&mgr);
        let launched = tick(&mut mgr, &tx, &mut rx, A).await;
        steps.push(yaw_gap(before, yaw(&mgr)));
        if let Some(error) = launched {
            launches.push((k, error));
        }
    }
    assert!(
        steps.iter().all(|s| s.abs() <= max_step),
        "a facing step exceeded the turn rate ({max_step}): {steps:?}"
    );
    assert!(
        steps.iter().all(|s| *s >= 0.0),
        "the half turn must never reverse: {steps:?}"
    );
    assert!(
        steps.iter().filter(|s| **s > 0.0).count() >= 10,
        "a half turn takes many steps: {steps:?}"
    );
    assert!(
        !launches.is_empty(),
        "the NPC fires once it faces the target"
    );
    assert!(
        launches.iter().all(|&(k, _)| k >= 10),
        "no launch while mid-turn: {launches:?}"
    );
    assert_aimed(&launches);
}
