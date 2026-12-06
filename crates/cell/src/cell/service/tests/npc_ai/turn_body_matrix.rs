//! NM-T06b per-body turning matrix (NM-B15 rows). One table of seven bodies
//! and six scenarios per body: idle turn, moving turn, combat facing, target
//! switch, attack preparation, and leash and return home. A non-rooted body
//! follows the NM-T06a pre-turn hold; the rooted Twilla Tree (template 80)
//! never turns and fires on its first pass (NM-D29). A failing assertion
//! names the template id. Tests only, no runtime change. TEST ONLY / NOT
//! TESTED LIVE.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    facing_tick, npc_ai_tick, turn_toward, FacingGoal, NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD,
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

/// Slack for float rounding in the per-tick bounds.
const EPS: f32 = 1e-4;

const NPC: u32 = 200;
const TARGET: u32 = 101;
const FLANKER: u32 = 102;
/// Pistol Shot's seeded event set and its Ability_End sequence.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;
/// The rooted Twilla Tree (NM-D29). Every other row is non-rooted.
const ROOTED: i32 = 80;

/// Template id and body set of each NM-B15 row, from
/// `db/resources/Entities/Seed/entity_templates.sql`.
const BODIES: &[(i32, &str)] = &[
    (34, "BS_JaffaMale.BS_JaffaMale"),
    (76, "MOB_ScavDog.BS_MOB_ScavDog"),
    (71, "MOB_Carnosaur.BS_MOB_Carnosaur"),
    (70, "MOB_BattleWalker.BS_MOB_BattleWalker"),
    (4, "MOB_CA_DroneTank.BS_MOB_DroneFlyer"),
    (81, "MOB_AncientDrone.MOB_AncientDrone_BS"),
    (80, "MOB_TwillaTree.BS_MOB_TwillaTree"),
];

/// Signed short-way angle from `from` to `to`, in `(-PI, PI]`. Same as
/// `turn_yaw_trace.rs` (private there, so copied).
fn short_way(from: f32, to: f32) -> f32 {
    PI - (PI - (to - from)).rem_euclid(TAU)
}

/// Bearing of `pos` from the origin, the `face_target` convention.
fn bearing_of(pos: [f32; 3]) -> f32 {
    pos[0].atan2(pos[2])
}

fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<CellToBaseMsg> {
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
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

/// A Fighting NPC at the origin facing yaw 0 with `body`, the default ability
/// in range 0 to 30 m, and player TARGET at `target` as its only threat.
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

/// One AI pass. Returns whether the NPC launched this pass. The caller judges
/// the yaw before its facing step.
async fn ai_pass(mgr: &mut SpaceManager) -> bool {
    let (tx, mut rx) = mpsc::channel(512);
    let engine = ChainEngine::new();
    npc_ai_tick(&tx, mgr, &crate::cell::content::EngineEvents(&engine)).await;
    drain(&mut rx).iter().any(launched)
}

/// (idle turn) A goal to face due south, stepped by `facing_tick` for 17
/// ticks. A non-rooted body steps at most one cap step per tick and lands on
/// tick 17. The rooted body keeps no goal and keeps its yaw.
#[test]
fn idle_turn_is_capped_and_lands_on_tick_17() {
    let landing = (PI / STEP).ceil() as usize;
    assert_eq!(landing, 17);
    for &(id, body) in BODIES {
        let mut mgr = bare(body);
        if id == ROOTED {
            turn_toward(mgr.get_entity_mut(NPC).unwrap(), PI);
            assert!(
                !mgr.get_entity(NPC)
                    .unwrap()
                    .extensions
                    .contains::<FacingGoal>(),
                "template {id}: a rooted body keeps no facing goal"
            );
            for _ in 0..landing {
                facing_tick(&mut mgr);
            }
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body never turns");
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
                short_way(prev, next).abs() <= STEP + EPS,
                "template {id}: tick {n} turned more than one cap step"
            );
            if landed.is_none() && short_way(next, PI).abs() < 1e-3 {
                landed = Some(n);
            }
            prev = next;
        }
        assert_eq!(
            landed,
            Some(landing),
            "template {id}: idle turn landing tick"
        );
    }
}

/// (moving turn) A path behind the NPC. With the NM-T06a hold, the NPC stays
/// put for `ceil((PI - PRE_TURN_HOLD_RAD) / STEP)` = 14 ticks, walks from
/// tick 15, and its yaw reaches the leg by tick 17. Not run for the rooted
/// body, which has no path.
#[test]
fn moving_turn_holds_then_walks() {
    let hold = ((PI - PRE_TURN_HOLD_RAD) / STEP).ceil() as usize;
    assert_eq!(hold, 14);
    for &(id, body) in BODIES.iter().filter(|(id, _)| *id != ROOTED) {
        let mut mgr = bare(body);
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            npc.nav_path.push_back(Vector3::new(0.0, 0.0, -5.0));
            npc.nav_path.push_back(Vector3::new(0.0, 0.0, -10.0));
        }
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
            "template {id}: the leg turn did not finish by tick 17"
        );
    }
}

/// (combat facing) A pinned NPC with its target at 90 degrees. One AI pass and
/// one facing step per tick: the yaw reaches the bearing within
/// `ceil(FRAC_PI_2 / STEP)` = 9 ticks. The rooted body's yaw is unchanged.
#[tokio::test]
async fn combat_facing_reaches_the_bearing_within_nine_ticks() {
    let ticks = (FRAC_PI_2 / STEP).ceil() as usize;
    let target = [10.0, 0.0, 0.0];
    let bearing = bearing_of(target);
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, target, true);
        let mut landed = None;
        for n in 1..=ticks {
            ai_pass(&mut mgr).await;
            facing_tick(&mut mgr);
            if landed.is_none() && short_way(yaw(&mgr), bearing).abs() < 1e-3 {
                landed = Some(n);
            }
        }
        if id == ROOTED {
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body keeps its yaw");
        } else {
            assert!(landed.is_some(), "template {id}: never reached the bearing");
        }
    }
}

/// (target switch) Pinned, facing a target ahead. At tick 4 the threat moves to
/// a target behind. A non-rooted body reverses, never more than one cap step a
/// tick, and settles on the new bearing after tick 4. The rooted body's yaw is
/// unchanged.
#[tokio::test]
async fn target_switch_reverses_at_the_cap() {
    let behind = [0.0, 0.0, -20.0];
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, [0.0, 0.0, 20.0], true);
        let mut settled = None;
        for n in 1..=24 {
            if n == 4 {
                seed_target_with_threat(&mut mgr, NPC, FLANKER, behind);
                if let Some(npc) = mgr.get_entity_mut(NPC) {
                    npc.threat_list.remove(&TARGET);
                    npc.threat_list.insert(FLANKER, 10.0);
                }
            }
            let prev = yaw(&mgr);
            ai_pass(&mut mgr).await;
            facing_tick(&mut mgr);
            let next = yaw(&mgr);
            assert!(
                short_way(prev, next).abs() <= STEP + EPS,
                "template {id}: tick {n} turned more than one cap step"
            );
            if settled.is_none() && short_way(next, PI).abs() < 1e-3 {
                settled = Some(n);
            }
        }
        if id == ROOTED {
            assert_eq!(yaw(&mgr), 0.0, "template {id}: a rooted body keeps its yaw");
        } else {
            let settled = settled.unwrap_or_else(|| panic!("template {id}: never settled"));
            assert!(settled > 4, "template {id}: settled before the switch");
        }
    }
}

/// (attack preparation) A mobile NPC with its target directly behind, in
/// range. A non-rooted body launches only once its yaw is within
/// `NPC_AIM_TOLERANCE_RAD` of the bearing, and it does launch. The rooted body
/// launches on the first pass (NM-D29).
#[tokio::test]
async fn attack_preparation_waits_for_the_aim() {
    let bearing = bearing_of([0.0, 0.0, -10.0]);
    for &(id, body) in BODIES {
        let mut mgr = fixture(body, [0.0, 0.0, -10.0], false);
        let mut first = None;
        for n in 1..=20 {
            if ai_pass(&mut mgr).await {
                let gap = short_way(yaw(&mgr), bearing).abs();
                if id != ROOTED {
                    assert!(
                        gap <= NPC_AIM_TOLERANCE_RAD + EPS,
                        "template {id}: launched {gap} rad off the bearing on tick {n}"
                    );
                }
                first.get_or_insert(n);
            }
            facing_tick(&mut mgr);
        }
        let first = first.unwrap_or_else(|| panic!("template {id}: never launched"));
        if id == ROOTED {
            assert_eq!(
                first, 1,
                "template {id}: a rooted body fires on the first pass"
            );
        } else {
            assert!(first > 1, "template {id}: launched before turning");
        }
    }
}

/// (leash and return home) The NPC walked away to z = -5 facing away from
/// spawn, and the leash reverses its path to spawn. The reversal tick does not
/// move it, it holds for 14 ticks, then walks home forward and arrives with the
/// last leg's heading (yaw 0). Not driven for the rooted body.
#[test]
fn leash_reversal_holds_then_walks_home() {
    let hold = ((PI - PRE_TURN_HOLD_RAD) / STEP).ceil() as usize;
    for &(id, body) in BODIES.iter().filter(|(id, _)| *id != ROOTED) {
        let mut mgr = bare(body);
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            npc.position = Vector3::new(0.0, 0.0, -5.0);
            npc.direction = Vector3::new(0.0, PI, 0.0);
            npc.nav_path.push_back(Vector3::new(0.0, 0.0, 0.0));
        }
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
            "template {id}: did not arrive home"
        );
        assert!(
            short_way(yaw(&mgr), 0.0).abs() < 1e-3,
            "template {id}: arrival lost the last leg's heading"
        );
    }
}
