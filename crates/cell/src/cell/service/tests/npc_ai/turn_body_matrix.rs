//! NM-T06b per-body turning matrix (NM-B15 rows). Rooted Twilla Tree (80)
//! never turns (NM-D29). TEST ONLY / NOT TESTED LIVE.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    facing_tick, npc_ai_tick, turn_toward, FacingGoal, NPC_AIM_TOLERANCE_RAD,
    NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD,
};
use crate::cell::service::ticks::npc_movement_tick;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use std::f32::consts::{FRAC_PI_2, PI, TAU};
use tokio::sync::mpsc;

/// One 100 ms facing step at the engine turn rate (about 0.1917 rad).
const STEP: f32 = NPC_TURN_RATE_RAD_PER_SEC * 0.1;
const EPS: f32 = 1e-4;
const NPC: u32 = 200;
const TARGET: u32 = 101;
const FLANKER: u32 = 102;
/// Pistol Shot's seeded event set and its Ability_End sequence.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;
/// The rooted Twilla Tree. Every other row is non-rooted.
const ROOTED: i32 = 80;

/// Template id and body set of each NM-B15 row (`entity_templates.sql`).
const BODIES: &[(i32, &str)] = &[
    (34, "BS_JaffaMale.BS_JaffaMale"),
    (76, "MOB_ScavDog.BS_MOB_ScavDog"),
    (71, "MOB_Carnosaur.BS_MOB_Carnosaur"),
    (70, "MOB_BattleWalker.BS_MOB_BattleWalker"),
    (4, "MOB_CA_DroneTank.BS_MOB_DroneFlyer"),
    (81, "MOB_AncientDrone.MOB_AncientDrone_BS"),
    (80, "MOB_TwillaTree.BS_MOB_TwillaTree"),
];

/// Signed short-way angle from `from` to `to`. Copied from `turn_yaw_trace.rs`.
fn short_way(from: f32, to: f32) -> f32 {
    PI - (PI - (to - from)).rem_euclid(TAU)
}

/// True when a facing step from `prev` to `next` is within one cap step.
fn within_cap(prev: f32, next: f32) -> bool {
    short_way(prev, next).abs() <= STEP + EPS
}

/// True when `m` is the NPC's Ability_End `onSequence`, a launch.
fn launched(m: &CellToBaseMsg) -> bool {
    matches!(
        m,
        CellToBaseMsg::WitnessEntityMethod {
            entity_id: NPC,
            method_index: ON_SEQUENCE,
            ..
        }
    )
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

fn position(mgr: &SpaceManager) -> [f32; 3] {
    let p = mgr.get_entity(NPC).unwrap().position;
    [p.x, p.y, p.z]
}

/// Fighting NPC at the origin, facing 0, with `body`, a 0-30 m ability and TARGET at `target`.
fn fixture(body: &str, target: [f32; 3], stationary: bool) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    seed_target_with_threat(&mut mgr, NPC, TARGET, target);
    mgr.connect_entity(TARGET);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
    npc.direction = Vector3::new(0.0, 0.0, 0.0);
    npc.is_stationary = stationary;
    npc.move_speed = 0.6;
    npc.body_set = Some(body.to_string());
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// A bare Fighting NPC at the origin with `body`, for the movement rows.
fn bare(body: &str) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    mgr.get_entity_mut(NPC).unwrap().body_set = Some(body.to_string());
    mgr
}

/// One AI pass. Returns whether the NPC launched this pass.
async fn ai_pass(mgr: &mut SpaceManager) -> bool {
    let (tx, mut rx) = mpsc::channel(512);
    let engine = &ChainEngine::new();
    npc_ai_tick(&tx, mgr, &crate::cell::content::EngineEvents(engine)).await;
    let mut any = false;
    while let Ok(m) = rx.try_recv() {
        any |= launched(&m);
    }
    any
}

/// (idle turn) Goal due south, 17 ticks. Non-rooted: at most one cap step a
/// tick, lands on tick 17. Rooted: no goal, no turn.
#[test]
fn idle_turn_is_capped_and_lands_on_tick_17() {
    let landing = (PI / STEP).ceil() as usize;
    assert_eq!(landing, 17);
    for &(id, body) in BODIES {
        let mut mgr = bare(body);
        if id == ROOTED {
            turn_toward(mgr.get_entity_mut(NPC).unwrap(), PI);
            let npc = mgr.get_entity(NPC).unwrap();
            assert!(
                !npc.extensions.contains::<FacingGoal>(),
                "template {id}: keeps a goal"
            );
            for _ in 0..landing {
                facing_tick(&mut mgr);
            }
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body turned");
            continue;
        }
        mgr.get_entity_mut(NPC)
            .unwrap()
            .extensions
            .insert(FacingGoal(PI));
        let mut prev = yaw(&mgr);
        let mut landed = None;
        for n in 1..=landing {
            facing_tick(&mut mgr);
            let next = yaw(&mgr);
            assert!(
                within_cap(prev, next),
                "template {id}: tick {n} over the cap"
            );
            if landed.is_none() && short_way(next, PI).abs() < 1e-3 {
                landed = Some(n);
            }
            prev = next;
        }
        assert_eq!(landed, Some(landing), "template {id}: idle landing tick");
    }
}

/// (moving turn) Path behind. The NM-T06a hold keeps it put for 14 ticks
/// (`ceil((PI - PRE_TURN_HOLD_RAD) / STEP)`), walks from tick 15, and turns
/// to the leg by tick 17. Not run for the rooted body.
#[test]
fn moving_turn_holds_then_walks() {
    let hold = ((PI - PRE_TURN_HOLD_RAD) / STEP).ceil() as usize;
    assert_eq!(hold, 14);
    for &(id, body) in BODIES.iter().filter(|(id, _)| *id != ROOTED) {
        let mut mgr = bare(body);
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -5.0));
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -10.0));
        for n in 1..=17 {
            npc_movement_tick(&mut mgr);
            facing_tick(&mut mgr);
            let z = position(&mgr)[2];
            if n <= hold {
                assert_eq!(z, 0.0, "template {id}: walked on held tick {n}");
            } else if n == hold + 1 {
                assert!(z < 0.0, "template {id}: did not walk on tick {n}");
            }
        }
        assert!(
            short_way(yaw(&mgr), PI).abs() < 1e-3,
            "template {id}: leg turn unfinished"
        );
    }
}

/// (combat facing) Pinned NPC, target at 90 degrees: the yaw reaches the
/// bearing within `ceil(FRAC_PI_2 / STEP)` = 9 ticks. Rooted: unchanged.
#[tokio::test]
async fn combat_facing_reaches_the_bearing_within_nine_ticks() {
    let ticks = (FRAC_PI_2 / STEP).ceil() as usize;
    // `face_target` bearing of [10, 0, 0] is atan2(10, 0) = PI / 2.
    let bearing = FRAC_PI_2;
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, [10.0, 0.0, 0.0], true);
        let mut landed = false;
        for _ in 0..ticks {
            ai_pass(&mut mgr).await;
            facing_tick(&mut mgr);
            landed |= short_way(yaw(&mgr), bearing).abs() < 1e-3;
        }
        if id == ROOTED {
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body turned");
        } else {
            assert!(landed, "template {id}: never reached the bearing");
        }
    }
}

/// (target switch) Pinned, the threat moves behind at tick 4. Non-rooted: one
/// cap step a tick at most, settles after tick 4. Rooted: unchanged.
#[tokio::test]
async fn target_switch_reverses_at_the_cap() {
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, [0.0, 0.0, 20.0], true);
        let mut settled = None;
        for n in 1..=24 {
            if n == 4 {
                seed_target_with_threat(&mut mgr, NPC, FLANKER, [0.0, 0.0, -20.0]);
                let npc = mgr.get_entity_mut(NPC).unwrap();
                npc.threat_list.remove(&TARGET);
                npc.threat_list.insert(FLANKER, 10.0);
            }
            let prev = yaw(&mgr);
            ai_pass(&mut mgr).await;
            facing_tick(&mut mgr);
            let next = yaw(&mgr);
            assert!(
                within_cap(prev, next),
                "template {id}: tick {n} over the cap"
            );
            if settled.is_none() && short_way(next, PI).abs() < 1e-3 {
                settled = Some(n);
            }
        }
        if id == ROOTED {
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body turned");
        } else {
            let settled = settled.unwrap_or_else(|| panic!("template {id}: never settled"));
            assert!(settled > 4, "template {id}: settled before the switch");
        }
    }
}

/// (attack preparation) Target directly behind, in range. Non-rooted: launch
/// only within `NPC_AIM_TOLERANCE_RAD`. Rooted: first pass (NM-D29).
#[tokio::test]
async fn attack_preparation_waits_for_the_aim() {
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, [0.0, 0.0, -10.0], false);
        let mut first = None;
        for n in 1..=20 {
            if ai_pass(&mut mgr).await {
                let gap = short_way(yaw(&mgr), PI).abs();
                if id != ROOTED {
                    assert!(
                        gap <= NPC_AIM_TOLERANCE_RAD + EPS,
                        "template {id}: fired {gap} rad off"
                    );
                }
                first.get_or_insert(n);
            }
            facing_tick(&mut mgr);
        }
        let first = first.unwrap_or_else(|| panic!("template {id}: never launched"));
        if id == ROOTED {
            assert_eq!(first, 1, "template {id}: a rooted body must fire on pass 1");
        } else {
            assert!(first > 1, "template {id}: launched before turning");
        }
    }
}

/// (leash and return home) At z = -5 facing away, the path reverses to spawn.
/// It holds 14 ticks, walks home, and arrives with the last leg's heading (0).
/// Not driven for the rooted body.
#[test]
fn leash_reversal_holds_then_walks_home() {
    let hold = ((PI - PRE_TURN_HOLD_RAD) / STEP).ceil() as usize;
    for &(id, body) in BODIES.iter().filter(|(id, _)| *id != ROOTED) {
        let mut mgr = bare(body);
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.position = Vector3::new(0.0, 0.0, -5.0);
        npc.direction = Vector3::new(0.0, PI, 0.0);
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, 0.0));
        let start = position(&mgr);
        for n in 1..=hold {
            npc_movement_tick(&mut mgr);
            facing_tick(&mut mgr);
            assert_eq!(
                position(&mgr),
                start,
                "template {id}: moved on held tick {n}"
            );
        }
        let mut prev_z = start[2];
        for _ in 0..80 {
            if mgr.get_entity(NPC).unwrap().nav_path.is_empty() {
                break;
            }
            npc_movement_tick(&mut mgr);
            facing_tick(&mut mgr);
            let z = position(&mgr)[2];
            assert!(z >= prev_z - EPS, "template {id}: walked away from home");
            prev_z = z;
        }
        assert!(
            mgr.get_entity(NPC).unwrap().nav_path.is_empty(),
            "template {id}: not home"
        );
        assert!(
            short_way(yaw(&mgr), 0.0).abs() < 1e-3,
            "template {id}: arrival lost heading"
        );
    }
}
