//! NM-B12c (TEST ONLY / NOT TESTED LIVE): the X6 acceptance for NPC separation
//! (D-NM31, RECONSTRUCTED), plus the NM-B11 FU-1 lone controls and the routed
//! goal per body. Revert proofs are in the packet report.

use std::time::Instant;

use tokio::sync::mpsc;

use super::super::PLAYER;
use super::convergence_investigation::{gap, pit, place, pos, BASE};
use super::separation::ai_step;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

/// Body radii the seeds give: 73 and 71 have rows; 82 has none and uses 0.5 m.
const R82: f32 = 0.5;
const R73: f32 = 0.45;
const R71: f32 = 1.42;

/// The make-room stamp of `id`, if it has one.
fn stamp(mgr: &SpaceManager, id: u32) -> Option<Instant> {
    mgr.get_entity(id).and_then(|e| e.leash.separate_at)
}

/// The chase goal of `id` as (x, z), or `None` with no route.
fn goal_of(mgr: &SpaceManager, id: u32) -> Option<(f32, f32)> {
    mgr.get_entity(id)
        .and_then(|e| e.leash.chase_route)
        .map(|r| (r.goal.x, r.goal.z))
}

/// FU-1 lone controls (NM-B11): 71 alone at 120 degrees and 73 alone at 240
/// degrees, 15 m out. A lone NPC never makes room; its first launch is its stop
/// (pinned at 3.00 m, as in convergence Case A).
#[tokio::test]
async fn live_db_separation_lone_controls() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for (t, bearing) in [(71i32, 120.0f32), (73, 240.0)] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place(&mut mgr, &templates[&t], 0, bearing, 15.0);
        let ids = [BASE];
        let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
        let mut first = None;
        for step in 1..=20 {
            if ai_step(&mut mgr, &ids, &tx, &mut rx).await[0] {
                let stop = gap(pos(&mgr, BASE), pos(&mgr, PLAYER));
                first = Some((step, stop));
                break;
            }
        }
        let Some((step, stop)) = first else {
            panic!("lone template {t} never launched in 20 steps");
        };
        eprintln!(
            "NM-B12 lone template={t} bearing={bearing} stop={stop:.2} first=(step {step}, {stop:.2})"
        );
        assert!(
            stamp(&mgr, BASE).is_none(),
            "a lone NPC makes no room: {:?}",
            stamp(&mgr, BASE)
        );
        assert!(
            (stop - 3.0).abs() <= 0.05,
            "lone template {t} stops at 3.00 m: {stop:.2}"
        );
    }
}

/// Each seeded body, alone at bearing 0 and 15 m, plans a route whose goal is
/// its stop distance from the player. 75 and 79 are dropped if a ranged pick
/// attacks from range and never plans a route; 71, 73 and 82 must plan one.
#[tokio::test]
async fn live_db_separation_routed_goal_per_body() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for (t, stop) in [
        (71i32, 1.67f32),
        (73, 1.00),
        (75, 2.51),
        (79, 4.45),
        (82, 1.00),
    ] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place(&mut mgr, &templates[&t], 0, 0.0, 15.0);
        let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
        ai_step(&mut mgr, &[BASE], &tx, &mut rx).await;
        let Some(goal) = goal_of(&mgr, BASE) else {
            assert!(
                matches!(t, 75 | 79),
                "template {t} must plan a route from 15 m"
            );
            eprintln!("NM-B12 routed template={t} no route (ranged pick), dropped");
            continue;
        };
        let d = gap(goal, pos(&mgr, PLAYER));
        eprintln!("NM-B12 routed template={t} goal_to_player={d:.2} stop={stop:.2}");
        assert!(
            (d - stop).abs() <= 0.05,
            "template {t} routes to its stop {stop:.2} m: {d:.2}"
        );
    }
}

/// Three Bull Jaffa (82) on one bearing at 15, 17 and 19 m (convergence Case B):
/// after one step their route goals are spread round the stop ring, so no two
/// goals coincide. Revert proof: with the straight goal restored the goals
/// coincide at 1.00 m.
#[tokio::test]
async fn live_db_separation_queue_spreads_at_plan_time() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    for (n, meters) in [(0u32, 15.0f32), (1, 17.0), (2, 19.0)] {
        place(&mut mgr, &templates[&82], n, 0.0, meters);
    }
    let ids = [BASE, BASE + 1, BASE + 2];
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    ai_step(&mut mgr, &ids, &tx, &mut rx).await;
    let goals: Vec<(f32, f32)> = ids.iter().filter_map(|&id| goal_of(&mgr, id)).collect();
    eprintln!("NM-B12 queue goals={goals:?}");
    assert_eq!(goals.len(), 3, "every queued NPC plans a route: {goals:?}");
    let player = pos(&mgr, PLAYER);
    for g in &goals {
        let d = gap(*g, player);
        assert!((d - 1.0).abs() <= 0.05, "goal on the 1.00 m ring: {d:.2}");
    }
    for i in 0..goals.len() {
        for j in i + 1..goals.len() {
            let d = gap(goals[i], goals[j]);
            assert!(d >= 0.95, "goals {i} and {j} are spread: {d:.2}");
        }
    }
}

/// X6: four melee NPCs on one player for 30 s (one step is one second). From
/// step 16 on: no body stacks, no oscillation, no deadlock, bounded plans and
/// make-room moves. RECONSTRUCTED; TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn live_db_separation_four_melee_npcs_hold_30_seconds() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let specs: [(i32, f32, f32); 4] = [
        (82, 0.0, 15.0),
        (82, 10.0, 17.0),
        (73, 20.0, 19.0),
        (71, -10.0, 21.0),
    ];
    let radii = [R82, R82, R73, R71];
    let reach = [3.0f32, 3.0, 3.69, 6.06];
    for (n, &(t, bearing, meters)) in specs.iter().enumerate() {
        place(&mut mgr, &templates[&t], n as u32, bearing, meters);
    }
    let ids: Vec<u32> = (0..4).map(|n| BASE + n).collect();
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let mut plans = [0u32; 4];
    let mut moves = [0u32; 4];
    let mut launches = [0u32; 4];
    let mut walked = [0f32; 4];
    let mut prev_pos: Vec<(f32, f32)> = ids.iter().map(|&id| pos(&mgr, id)).collect();
    let mut prev_goal: Vec<Option<(f32, f32)>> = ids.iter().map(|&id| goal_of(&mgr, id)).collect();
    let mut prev_stamp: Vec<Option<Instant>> = ids.iter().map(|&id| stamp(&mgr, id)).collect();
    let mut violation: Option<String> = None;
    for step in 1..=30u32 {
        let flags = ai_step(&mut mgr, &ids, &tx, &mut rx).await;
        for (k, &id) in ids.iter().enumerate() {
            let p = pos(&mgr, id);
            let goal = goal_of(&mgr, id);
            let st = stamp(&mgr, id);
            if goal.is_some() && goal != prev_goal[k] {
                plans[k] += 1;
            }
            if st.is_some() && (prev_stamp[k].is_none() || st > prev_stamp[k]) {
                moves[k] += 1;
            }
            if step >= 16 {
                walked[k] += gap(p, prev_pos[k]);
                launches[k] += u32::from(flags[k]);
            }
            prev_pos[k] = p;
            prev_goal[k] = goal;
            prev_stamp[k] = st;
        }
        if step >= 16 {
            let player = pos(&mgr, PLAYER);
            for i in 0..4 {
                let to_player = gap(prev_pos[i], player);
                if to_player < radii[i] + 0.25 - 0.05 && violation.is_none() {
                    violation = Some(format!("npc {i} in the player at step {step}"));
                }
                for j in i + 1..4 {
                    let d = gap(prev_pos[i], prev_pos[j]);
                    if d < radii[i] + radii[j] - 0.05 && violation.is_none() {
                        violation = Some(format!("npcs {i} and {j} stack at step {step}: {d:.2}"));
                    }
                }
            }
        }
    }
    let player = pos(&mgr, PLAYER);
    let mut to_player = [0f32; 4];
    for k in 0..4 {
        to_player[k] = gap(prev_pos[k], player);
        eprintln!(
            "NM-B12 crowd npc={k} template={} plans={} moves={} launches_16_30={} final_to_player={:.2}",
            specs[k].0, plans[k], moves[k], launches[k], to_player[k]
        );
    }
    for i in 0..4 {
        for j in i + 1..4 {
            eprintln!(
                "NM-B12 crowd pair {i}-{j} final={:.2}",
                gap(prev_pos[i], prev_pos[j])
            );
        }
    }
    assert!(violation.is_none(), "no stacking: {violation:?}");
    for k in 0..4 {
        assert!(
            walked[k] <= 0.5,
            "npc {k} does not oscillate over steps 16-30: {:.2} m",
            walked[k]
        );
        assert!(
            to_player[k] <= reach[k],
            "npc {k} is in reach at the end: {:.2}",
            to_player[k]
        );
        assert!(
            launches[k] >= 12,
            "npc {k} launches in 12 of steps 16-30: {}",
            launches[k]
        );
        assert!(
            plans[k] <= 4,
            "npc {k} plans at most 4 routes: {}",
            plans[k]
        );
        assert!(
            moves[k] <= 3,
            "npc {k} makes room at most 3 times: {}",
            moves[k]
        );
    }
}
