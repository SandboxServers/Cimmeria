//! NM-D46a (TEST ONLY / investigation, NOT TESTED LIVE): why the ScavDog
//! (template 76, 8.125 m/s) stalls against a 6.0 m/s kite. The harness is
//! `scavdog_speed_investigation.rs` (NM-D45a, helpers made `pub(super)`). Each
//! test runs one experiment, prints one `NM-D46a` row per 100 ms movement tick
//! and asserts HARNESS FACTS only: that the run completed, or that the track
//! geometry keeps the dog inside its leash. No test asserts the defect under
//! study (D-NM73: speed 0.8125, reach 4.07 and leash 50/+5 stay as they are).
//! Rows and verdicts: `docs/analysis/npc-combat-master/worknotes/nm-d46a-chase-mechanism.md`.
//! Revert proof: none (no runtime change). The spec's 60 m check did NOT trip
//! the E2 assertion (the circle leaves the pit mesh; worknote, E2 revert check).

use tokio::sync::mpsc;

use super::scavdog_speed_investigation::{
    ai_tick, dog_gap, pit, place_dog, DOG, DOG_TEMPLATE, MOVES_PER_AI, PIT,
};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;
use cimmeria_cell_world::cell::service::npc_ai::leash::policy::{
    leash_radius, leash_trigger, LeashTrigger,
};
use cimmeria_common::Vector3;

use super::super::PLAYER;

/// Start gap of the kite, as NM-D45a.
const START_M: f32 = 10.0;
/// Player speed, as the D45a 6.0 m/s run.
const SPEED: f32 = 6.0;
/// Dog bearing for the straight kites: set from the E0 arena probe.
/// E0: fleeing away from bearing 315 (toward 135) has 91 m of flat mesh, the longest.
const LONG_BEARING: f32 = 315.0;
/// E2 circle radius around the dog's spawn. A 60.0 radius does not trip the
/// leash assertion in this pit (the circle leaves the mesh); see the worknote.
const E2_RADIUS: f32 = 20.0;

/// Where the player goes.
#[derive(Clone, Copy, Debug)]
enum Track {
    /// Straight away from the dog (D45a kite).
    Away,
    /// A circle of `radius` metres around the dog's spawn.
    Circle(f32),
}

#[derive(Clone, Copy, Debug)]
struct Case {
    name: &'static str,
    track: Track,
    /// Bearing (degrees) of the dog from the player; the kite runs away from it.
    bearing: f32,
    secs: u32,
    /// `Some` sets the cloned spawn record's `leash_distance` (test geometry).
    leash: Option<f32>,
    /// Movement ticks between AI ticks (10 = 1 Hz, 5 = 2 Hz).
    moves_per_ai: u32,
    /// E5: log what the AI reads before each AI tick.
    probe_target: bool,
}

/// One movement-tick row.
#[derive(Debug)]
struct Row {
    t: f32,
    gap: f32,
    dist_spawn: f32,
    trigger: Option<LeashTrigger>,
}

fn xz(v: &Vector3) -> (f32, f32) {
    (v.x, v.z)
}

/// Run a case; returns the per-tick rows.
async fn run(pool: &sqlx::PgPool, case: Case) -> Option<Vec<Row>> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mut mgr = pit(pool).await?;
    let mut rec = templates[&DOG_TEMPLATE].clone();
    if case.leash.is_some() {
        rec.leash_distance = case.leash;
    }
    place_dog(&mut mgr, &rec, case.bearing, START_M);
    let spawn = mgr.get_entity(DOG).unwrap().spawn_position.expect("spawn");
    // The circle starts on its radius, east of the spawn.
    if let Track::Circle(r) = case.track {
        let p = mgr.get_entity_mut(PLAYER).unwrap();
        p.position.x = spawn.x + r;
        p.position.z = spawn.z;
    }
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let step = SPEED * 0.1;
    let mut angle = 0.0_f32;
    let mut last_goal: Option<(f32, f32)> = None;
    let mut rows = Vec::new();
    let total = case.secs * MOVES_PER_AI;
    for tick in 1..=total {
        // The player moves, then the dog's movement tick runs.
        match case.track {
            Track::Away => {
                let d = mgr.get_entity(DOG).unwrap().position;
                let p = mgr.get_entity(PLAYER).unwrap().position;
                let (dx, dz) = (p.x - d.x, p.z - d.z);
                let len = dx.hypot(dz).max(f32::EPSILON);
                let pl = mgr.get_entity_mut(PLAYER).unwrap();
                pl.position.x += dx / len * step;
                pl.position.z += dz / len * step;
            }
            Track::Circle(r) => {
                angle += step / r;
                let pl = mgr.get_entity_mut(PLAYER).unwrap();
                pl.position.x = spawn.x + r * angle.cos();
                pl.position.z = spawn.z + r * angle.sin();
            }
        }
        crate::cell::service::ticks::npc_movement_tick(&mut mgr);
        if tick % case.moves_per_ai == 0 {
            if case.probe_target {
                let read = mgr.get_entity(PLAYER).unwrap().position;
                let goal = mgr
                    .get_entity(DOG)
                    .unwrap()
                    .leash
                    .chase_route
                    .map(|r| r.goal);
                let lag = goal.map(|g| (g.x - read.x).hypot(g.z - read.z));
                eprintln!(
                    "NM-D46a {} probe t={:.1} player_pos=({:.2},{:.2}) goal_lag={lag:?}",
                    case.name,
                    tick as f32 / 10.0,
                    read.x,
                    read.z
                );
            }
            ai_tick(&tx, &mut rx, &mut mgr).await;
        }
        let dog = mgr.get_entity(DOG).unwrap();
        let (dpos, ppos) = (dog.position, mgr.get_entity(PLAYER).unwrap().position);
        let radius = leash_radius(dog.leash.distance_override);
        let trigger = leash_trigger(&dpos, &spawn, &ppos, radius, true);
        let dist_spawn = (dpos.x - spawn.x).hypot(dpos.z - spawn.z);
        let route = dog.leash.chase_route;
        let goal = route.map(|r| xz(&r.goal));
        let replanned = goal != last_goal;
        last_goal = goal;
        let gap = dog_gap(&mgr);
        eprintln!(
            "NM-D46a {} t={:.1} dog=({:.2},{:.2}) spawn_d={dist_spawn:.2} gap={gap:.2} goal={goal:?} route_end={:?} nav_len={} replanned={replanned} ai_state={:?} leash={:?}",
            case.name,
            tick as f32 / 10.0,
            dpos.x,
            dpos.z,
            route.map(|r| xz(&r.end)),
            dog.nav_path.len(),
            dog.ai_state(),
            trigger.map(|t| t.label()),
        );
        rows.push(Row {
            t: tick as f32 / 10.0,
            gap,
            dist_spawn,
            trigger,
        });
    }
    Some(rows)
}

fn base(name: &'static str) -> Case {
    Case {
        name,
        track: Track::Away,
        bearing: 0.0,
        secs: 10,
        leash: None,
        moves_per_ai: MOVES_PER_AI,
        probe_target: false,
    }
}

/// E0 arena probe: how far navmesh runs from the pit centre along eight
/// bearings (1 m steps, 250 m cap, first gap ends the run, floor within 1 m of
/// the pit floor). Harness fact only: the pit centre has mesh under it.
/// TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e0_arena_extent() {
    let pool = require_db_or_skip!();
    let Some(mgr) = pit(&pool).await else {
        return;
    };
    let floor = mgr.get_entity(PLAYER).unwrap().position.y;
    for deg in (0..360).step_by(45) {
        let (s, c) = (deg as f32).to_radians().sin_cos();
        let mut reach = 0_u32;
        for m in 1..=250_u32 {
            let (x, z) = (PIT[0] + c * m as f32, PIT[1] + s * m as f32);
            match mgr.get_navmesh_height(PLAYER, x, floor, z) {
                Some(h) if (h - floor).abs() <= 1.0 => reach = m,
                _ => break,
            }
        }
        eprintln!("NM-D46a E0 bearing={deg} flat_mesh_reach_m={reach}");
    }
    assert!(floor.is_finite());
}

/// E1 baseline: the D45a 6.0 kite for 10 s. Harness fact: the gap at 10 s is
/// 23.88 +- 0.5 (D45a). TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e1_baseline() {
    let pool = require_db_or_skip!();
    let Some(rows) = run(&pool, base("E1")).await else {
        return;
    };
    let end = rows.last().unwrap().gap;
    assert!(
        (end - 23.88).abs() <= 0.5,
        "E1 gap at 10 s is {end:.2}, not 23.88 +- 0.5 (STOP: report the number)"
    );
}

/// E2 circular track: radius `E2_RADIUS` round the spawn, 20 s. Harness fact:
/// the geometry keeps the dog inside its leash, so no row carries a trigger.
/// The dog's maximum distance from spawn must stay under the 50 m leash: this
/// closes the 50 to 55 m window where `leash_trigger` returns None (no
/// `ChaseOutward` while the target is nearer the spawn than the dog). It has no
/// revert proof and is not a regression guard; at the 20 m radius it holds by
/// geometry. The 60 m proof needs a larger arena (D46b).
/// TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e2_circle() {
    let pool = require_db_or_skip!();
    let case = Case {
        track: Track::Circle(E2_RADIUS),
        secs: 20,
        ..base("E2")
    };
    let Some(rows) = run(&pool, case).await else {
        return;
    };
    let tripped = rows.iter().find(|r| r.trigger.is_some());
    assert!(
        tripped.is_none(),
        "E2 leash trigger fired inside the circle: {tripped:?}"
    );
    assert_eq!(rows.len(), 200, "E2 ran 20 s");
    let max_spawn = rows.iter().map(|r| r.dist_spawn).fold(0.0_f32, f32::max);
    assert!(
        max_spawn < 50.0,
        "E2 dog reached {max_spawn:.2} m from spawn, not under the 50 m leash"
    );
}

/// E3 long straight, leash out of reach (500 on the cloned record only), 14 s.
/// TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e3_long_straight() {
    let pool = require_db_or_skip!();
    let case = Case {
        secs: 14,
        bearing: LONG_BEARING,
        leash: Some(500.0),
        ..base("E3")
    };
    let Some(rows) = run(&pool, case).await else {
        return;
    };
    assert_eq!(rows.len(), 140, "E3 ran 14 s");
    assert!(
        rows.iter().all(|r| r.trigger.is_none()),
        "E3 leash is 500: no trigger"
    );
    // Harness fact: the run does go past the stock 55 m band, so the 500 m
    // override is what keeps the leash out of it.
    let far = rows.iter().map(|r| r.dist_spawn).fold(0.0_f32, f32::max);
    assert!(far > 55.0, "E3 never left the stock band: max {far:.1} m");
    assert!((rows.last().unwrap().t - 14.0).abs() < 0.01);
}

/// E4 cadence probe: E3 with an AI tick every 5 movement ticks (2 Hz).
/// TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e4_cadence_2hz() {
    let pool = require_db_or_skip!();
    let case = Case {
        secs: 14,
        bearing: LONG_BEARING,
        leash: Some(500.0),
        moves_per_ai: 5,
        ..base("E4")
    };
    let Some(rows) = run(&pool, case).await else {
        return;
    };
    assert_eq!(rows.len(), 140, "E4 ran 14 s");
}

/// E5 target-update probe: E3 plus a log of the player's position and the
/// staleness of the chase goal at each AI tick. TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e5_target_probe() {
    let pool = require_db_or_skip!();
    let case = Case {
        secs: 14,
        bearing: LONG_BEARING,
        leash: Some(500.0),
        probe_target: true,
        ..base("E5")
    };
    let Some(rows) = run(&pool, case).await else {
        return;
    };
    assert_eq!(rows.len(), 140, "E5 ran 14 s");
}

/// E4b cadence probe at 10 Hz (an AI tick every movement tick), leash 500.
/// TEST ONLY / investigation.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_e4b_cadence_10hz() {
    let pool = require_db_or_skip!();
    let case = Case {
        secs: 14,
        bearing: LONG_BEARING,
        leash: Some(500.0),
        moves_per_ai: 1,
        ..base("E4b")
    };
    let Some(rows) = run(&pool, case).await else {
        return;
    };
    assert_eq!(rows.len(), 140, "E4b ran 14 s");
}
