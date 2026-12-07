//! NM-B16b (TEST ONLY / investigation, NOT TESTED LIVE): the second four collision
//! cases on the pit harness of `convergence_investigation.rs`. Case 1 queries the
//! navmesh for a Titan and a ScavDog, case 2 runs a Titan against a still player,
//! case 3 chases a moving player with a Jaffa at seed speed, and case 4 times
//! separation of two overlapping Jaffa. The helpers of `collision_edges.rs`
//! (NM-B16a) are shared, not copied. The bodies are RECONSTRUCTED (D-NM31). No
//! case asserts the spacing under study; the verdicts go to
//! `docs/analysis/npc-combat-master/worknotes/nm-b16b-collision.md`. Reverting
//! nothing: this file adds tests only, so removing it removes the cases.

use std::time::Duration;

use tokio::sync::mpsc;

use super::super::PLAYER;
use super::collision_edges::{
    assert_harness, pairs, table, COMBINED_RADII, R82, R_OTHER, TITAN_BODY,
};
use super::convergence_investigation::{gap, pit, place, pos, BASE};
use super::scavdog_speed_investigation::DOG_TEMPLATE;
use super::separation::decide;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

/// The Straegis Titan (79) and the Bull Jaffa (82) are the NPCs of cases 2 to 4.
const TITAN: i32 = 79;
const JAFFA: i32 = 82;
/// The player moves 6.0 m/s, one 100 ms movement tick at a time (as in D46a).
const PLAYER_STEP: f32 = 0.6;
/// Movement ticks per AI tick (1 Hz), and the ticks in a 10 s run.
const PER_AI: u32 = 10;
const TEN_S: u32 = 100;

/// One movement tick of a run: whether the AI half ran, whether the first id
/// launched in that AI half, its distance to the player and, with a second id, the
/// distance between the two ids.
#[derive(Debug, Clone, Copy)]
struct Sample {
    ai: bool,
    cast: bool,
    to_player: f32,
    pair: Option<f32>,
}

/// Run `ticks` movement ticks over `ids`. The player steps `away` metres straight
/// away from `ids[0]` on each tick (0 keeps it still). Every `per_ai`th tick runs
/// the AI half through `separation::decide` (the AI tick, the aim finish, the
/// warm-up, the ability reset and the drain), and the make-room cooldown is then
/// rewound one second, as `separation.rs` `ai_step` does.
async fn run_ticks(
    mgr: &mut SpaceManager,
    ids: &[u32],
    ticks: u32,
    per_ai: u32,
    away: f32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Vec<Sample> {
    let mut out = Vec::new();
    for t in 1..=ticks {
        if away > 0.0 {
            let d = pos(mgr, ids[0]);
            let p = pos(mgr, PLAYER);
            let (dx, dz) = (p.0 - d.0, p.1 - d.1);
            let len = dx.hypot(dz).max(f32::EPSILON);
            let pl = mgr.get_entity_mut(PLAYER).unwrap();
            pl.position.x += dx / len * away;
            pl.position.z += dz / len * away;
        }
        crate::cell::service::ticks::npc_movement_tick(mgr);
        let ai = t % per_ai == 0;
        let flags = if ai {
            let flags = decide(mgr, ids, tx, rx).await;
            for &id in ids {
                if let Some(e) = mgr.get_entity_mut(id) {
                    e.leash.separate_at = e
                        .leash
                        .separate_at
                        .and_then(|at| at.checked_sub(Duration::from_secs(1)));
                }
            }
            flags
        } else {
            Vec::new()
        };
        out.push(Sample {
            ai,
            cast: ai && flags[0],
            to_player: gap(pos(mgr, ids[0]), pos(mgr, PLAYER)),
            pair: ids.get(1).map(|&b| gap(pos(mgr, ids[0]), pos(mgr, b))),
        });
    }
    out
}

/// The sign changes of the step-to-step change of `v`, zero steps skipped.
fn direction_flips(v: &[f32]) -> usize {
    let mut last = 0.0f32;
    let mut flips = 0;
    for w in v.windows(2) {
        let d = w[1] - w[0];
        if d == 0.0 {
            continue;
        }
        if last != 0.0 && d.signum() != last.signum() {
            flips += 1;
        }
        last = d;
    }
    flips
}

/// Case 1: a Titan (bearing 90) and a ScavDog (bearing 270), 8 m from the player,
/// ask the navmesh for mirror-image routes of equal length to a goal 8 m past the
/// player. The pit has no doorway, so the flat floor stands in for the gap:
/// UNRESOLVED for a real doorway. `find_path` takes the entity id and the two
/// points, and no body radius, so the query is radius-free by signature (STRONGLY
/// INFERRED, not shown; the equal length is geometry). Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_nav_route_titan_and_dog() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&TITAN], 0, 90.0, 8.0);
    place(&mut mgr, &templates[&DOG_TEMPLATE], 1, 270.0, 8.0);
    let mut goal = mgr.get_entity(PLAYER).unwrap().position;
    goal.x += 8.0;
    for (label, id) in [("titan", BASE), ("scavdog", BASE + 1)] {
        let start = mgr.get_entity(id).unwrap().position;
        let path = mgr.find_path(id, &start, &goal);
        let len: f32 = path
            .as_ref()
            .map(|w| {
                w.windows(2)
                    .map(|p| (p[1].x - p[0].x).hypot(p[1].z - p[0].z))
                    .sum()
            })
            .unwrap_or(0.0);
        let radius = mgr.npc_body_radius.get(&if label == "titan" {
            TITAN
        } else {
            DOG_TEMPLATE
        });
        eprintln!(
            "NM-B16b nav_route {label} body_radius={radius:?} waypoints={} length={len:.2}",
            path.as_ref().map_or(0, Vec::len)
        );
        assert!(
            path.is_some(),
            "harness: the pit mesh has a route for {label}"
        );
    }
}

/// Case 2: a Titan (body 4.2 m) on a still player, 8 m out at bearing 0, for 20
/// AI ticks. Records the closest approach, whether the Titan ever launches, and
/// the distance at its first launch, against the body radius and the radius sum
/// `TITAN_BODY + R_OTHER`. Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_titan_radius_against_reach() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    place(&mut mgr, &templates[&TITAN], 0, 0.0, 8.0);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let samples = run_ticks(&mut mgr, &[BASE], 20 * PER_AI, PER_AI, 0.0, &tx, &mut rx).await;
    let min_gap = samples.iter().map(|s| s.to_player).fold(f32::MAX, f32::min);
    let first_cast = samples.iter().find(|s| s.cast).map(|s| s.to_player);
    // `decide` clears the abilities after each AI tick, so the launched id is not
    // readable after the run: the known abilities and their `max_range` are printed.
    let mut known = mgr.get_entity(BASE).unwrap().abilities.known_ability_ids();
    known.sort_unstable();
    let ranges: Vec<(i32, Option<f32>)> = known
        .iter()
        .map(|a| (*a, mgr.ability_defs.get(a).map(|d| d.max_range)))
        .collect();
    eprintln!(
        "NM-B16b titan_reach min_gap={min_gap:.2} body={TITAN_BODY:.2} sum_radii={:.2} \
         inside_body={} first_cast_gap={first_cast:?} known_ability_max_range={ranges:?} \
         melee_reach={:?}",
        TITAN_BODY + R_OTHER,
        min_gap < TITAN_BODY,
        mgr.npc_melee_reach.get(&TITAN)
    );
    if let Some(g) = first_cast {
        eprintln!("NM-B16b titan_reach launch_outside_body={}", g > TITAN_BODY);
    }
    assert_harness(&mgr, &[BASE], start);
}

/// Case 3: a Jaffa (82) starts 10 m from a player (the Jaffa is at bearing 315 from
/// the player) who kites straight away at 6.0 m/s for 10 s, one movement tick per
/// 100 ms and an AI tick every 10th (as D46a E1). The flee line is checked on the
/// navmesh at its 60 m end, a harness fact. Records the gap and the
/// Jaffa's own move at each AI tick and whether the last five ticks sit in
/// 7 +- 1.5 m, the D46a stall. The player moves, so `assert_harness` is not used.
/// Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_jaffa_moving_target_pursuit() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&JAFFA], 0, 315.0, 10.0);
    let jaffa0 = pos(&mgr, BASE);
    let p0 = pos(&mgr, PLAYER);
    let (dx, dz) = (p0.0 - jaffa0.0, p0.1 - jaffa0.1);
    let len = dx.hypot(dz).max(f32::EPSILON);
    let floor = mgr.get_entity(PLAYER).unwrap().position.y;
    let end = (
        p0.0 + dx / len * PLAYER_STEP * TEN_S as f32,
        p0.1 + dz / len * PLAYER_STEP * TEN_S as f32,
    );
    let end_on_mesh = mgr
        .get_navmesh_height(PLAYER, end.0, floor, end.1)
        .is_some();
    eprintln!("NM-B16b pursuit flee_end_on_mesh={end_on_mesh}");
    assert!(
        end_on_mesh,
        "harness: the 60 m flee line ends on the navmesh"
    );
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let samples = run_ticks(&mut mgr, &[BASE], TEN_S, PER_AI, PLAYER_STEP, &tx, &mut rx).await;
    let gaps: Vec<f32> = samples
        .iter()
        .filter(|s| s.ai)
        .map(|s| s.to_player)
        .collect();
    for (k, g) in gaps.iter().enumerate() {
        eprintln!("NM-B16b pursuit ai_tick={} gap={g:.2}", k + 1);
    }
    eprintln!(
        "NM-B16b pursuit jaffa_moved={:.2}",
        gap(pos(&mgr, BASE), jaffa0)
    );
    let tail = &gaps[gaps.len() - 5..];
    let stalled = tail.iter().all(|g| (5.5..=8.5).contains(g));
    eprintln!("NM-B16b pursuit tail_in_7_pm_1_5={stalled}");
    assert!(
        mgr.get_entity(BASE).is_some(),
        "harness: the Jaffa is on the map"
    );
}

/// Case 4: two overlapping Jaffa (2 m out, 10 degrees apart, about 0.35 m between
/// them) and a still player, for 10 s. Records the ticks in overlap (pair under
/// `COMBINED_RADII`), the first separated tick, and the direction flips of the
/// pair distance per 10 s. Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_separation_timing() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    place(&mut mgr, &templates[&JAFFA], 0, 0.0, 2.0);
    place(&mut mgr, &templates[&JAFFA], 1, 10.0, 2.0);
    let ids = [BASE, BASE + 1, PLAYER];
    let start_pairs = pairs(&mgr, &ids);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let samples = run_ticks(
        &mut mgr,
        &[BASE, BASE + 1],
        TEN_S,
        PER_AI,
        0.0,
        &tx,
        &mut rx,
    )
    .await;
    let pair: Vec<f32> = samples.iter().filter_map(|s| s.pair).collect();
    let overlap = pair.iter().filter(|&&d| d < COMBINED_RADII).count();
    let first_sep = pair.iter().position(|&d| d >= COMBINED_RADII);
    let flips = direction_flips(&pair);
    eprintln!(
        "NM-B16b separation overlap_ticks={overlap} first_separated_tick={first_sep:?} \
         flips_per_10s={flips} combined_radii={COMBINED_RADII:.2}"
    );
    table(
        "NM-B16b",
        "separation_timing",
        &mgr,
        &ids,
        &[R82, R82, R_OTHER],
        &start_pairs,
    );
    assert_harness(&mgr, &[BASE, BASE + 1], start);
}
