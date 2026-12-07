//! NM-B16a (TEST ONLY / investigation, NOT TESTED LIVE): collision edge cases on
//! the pit harness of `convergence_investigation.rs`. Four cases record what
//! separation does with a cornered trio, a cover holder, a large body and a pet
//! with a second player. The bodies are RECONSTRUCTED (D-NM31). No case asserts
//! the spacing under study: each prints one `eprintln!` table per run, and the
//! verdicts go to `docs/analysis/npc-combat-master/worknotes/nm-b16a-collision.md`.
//! Reverting nothing: this file adds tests only, so removing it removes the cases.

use tokio::sync::mpsc;

use super::super::{add_player, PLAYER, WORLD};
use super::convergence_investigation::{gap, pit, place, pos, BASE};
use super::separation::ai_step;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::{
    add_pet_owner, require_db_or_skip, seed_pet_template, PET_FIXTURE_TEMPLATE_ID,
};

/// The melee pair sum the NPC-NPC pair is measured against (`policy.rs`).
pub(super) const COMBINED_RADII: f32 = 1.0;
/// Body radius of template 82 (no seeded row: 0.5 m, as in `separation_crowd.rs`).
pub(super) const R82: f32 = 0.5;
/// Body radius of the Straegis Titan, template 79 (`body_radius.rs` row 79).
pub(super) const TITAN_BODY: f32 = 4.2;
/// Assumed body radius of a pet or a player; neither has a seeded row.
pub(super) const R_OTHER: f32 = 0.5;
/// The owner of the pet in case 4 and the second player in case 4.
const OWNER: u32 = 8;
const PLAYER2: u32 = 9;

/// The pairwise distances `(i, j, metres)` of `ids`, by index into `ids`.
pub(super) fn pairs(mgr: &SpaceManager, ids: &[u32]) -> Vec<(usize, usize, f32)> {
    let mut out = Vec::new();
    for i in 0..ids.len() {
        for j in i + 1..ids.len() {
            out.push((i, j, gap(pos(mgr, ids[i]), pos(mgr, ids[j]))));
        }
    }
    out
}

/// The smallest pair distance of a run: its value, its pair `(i, j)` by index
/// into the run's ids, and the AI step (1-based) after which it was first seen.
#[derive(Debug, Clone, Copy)]
pub(super) struct Closest {
    d: f32,
    i: usize,
    j: usize,
    step: u32,
}

/// Run `steps` AI steps over `ids` and return the closest pair seen after any of
/// them. Only `ids` take AI steps; other entities stay where placed.
pub(super) async fn run_steps(mgr: &mut SpaceManager, ids: &[u32], steps: u32) -> Closest {
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let mut closest = Closest {
        d: f32::MAX,
        i: 0,
        j: 0,
        step: 0,
    };
    for step in 1..=steps {
        ai_step(mgr, ids, &tx, &mut rx).await;
        for (i, j, d) in pairs(mgr, ids) {
            if d < closest.d {
                closest = Closest { d, i, j, step };
            }
        }
    }
    closest
}

/// Print the closest pair of a run, with its pair indices and step.
pub(super) fn closest_line(case: &str, c: Closest) {
    eprintln!(
        "NM-B16a {case} closest d={:.2} pair {}-{} step {}",
        c.d, c.i, c.j, c.step
    );
}

/// Print one table: each pair's distance before the run (`start`, from `pairs`
/// taken before `run_steps`) and after it, the sum of its two body radii
/// (`radii[i] + radii[j]`) and whether the final pair is closer than that sum.
/// `tag` is the packet prefix on the output (`NM-B16a` or `NM-B16b`).
pub(super) fn table(
    tag: &str,
    case: &str,
    mgr: &SpaceManager,
    ids: &[u32],
    radii: &[f32],
    start: &[(usize, usize, f32)],
) {
    eprintln!("{tag} {case}");
    for ((i, j, d), (_, _, s)) in pairs(mgr, ids).into_iter().zip(start) {
        let sum = radii[i] + radii[j];
        eprintln!(
            "  pair {i}-{j} start={s:.2} d={d:.2} sum_radii={sum:.2} closer_than_sum={}",
            d < sum
        );
    }
}

/// The harness facts every case checks: each entity is on the map and the
/// still player has not moved. Nothing here asserts the spacing under study.
pub(super) fn assert_harness(mgr: &SpaceManager, ids: &[u32], player_start: (f32, f32)) {
    for &id in ids {
        assert!(mgr.get_entity(id).is_some(), "entity {id} is on the map");
    }
    let moved = gap(pos(mgr, PLAYER), player_start);
    assert!(moved <= 0.05, "the still player does not move: {moved:.2}");
}

/// Case 1: three Bull Jaffa (82) on one player in a narrow wedge. The pit has no
/// named corner, so the wedge (bearings 0, 15 and 30 at 2 m) stands in for the
/// navmesh corner. The initial pairs are 0.52, 0.52 and 1.04 m, so the 1.0 m sum
/// is under pressure from the first step. Reverting nothing: a harness case with
/// no runtime change under it.
#[tokio::test]
async fn live_db_collision_cornered_melee_trio() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    for (n, bearing) in [0.0f32, 15.0, 30.0].into_iter().enumerate() {
        place(&mut mgr, &templates[&82], n as u32, bearing, 2.0);
    }
    let ids = [BASE, BASE + 1, BASE + 2];
    let start_pairs = pairs(&mgr, &ids);
    let closest = run_steps(&mut mgr, &ids, 20).await;
    table(
        "NM-B16a",
        "cornered_melee_trio",
        &mgr,
        &ids,
        &[R82; 3],
        &start_pairs,
    );
    closest_line("cornered_melee_trio", closest);
    eprintln!("NM-B16a cornered_melee_trio combined_radii={COMBINED_RADII:.2}");
    assert_harness(&mgr, &ids, start);
}

/// Case 2: a cover holder plus two melee Jaffa, run twice. The holder is a mobile
/// NPC standing on its slot (Fighting, empty `nav_path`, not stationary), so
/// `neighbours()` reports it as not holding, and the lower-id rule decides who
/// yields. Run A gives the holder the lowest id (0); run B gives it the highest
/// (2). `walk_to_cover_slot` is not run (UNRESOLVED): the slot is a plain point,
/// not stored on the entity. Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_cover_holder_with_two_melee() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for holder_n in [0u32, 2] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        let start = pos(&mgr, PLAYER);
        let melee: Vec<u32> = (0..3).filter(|&n| n != holder_n).collect();
        place(&mut mgr, &templates[&82], melee[0], 80.0, 2.0);
        place(&mut mgr, &templates[&82], melee[1], 100.0, 2.0);
        place(&mut mgr, &templates[&82], holder_n, 90.0, 2.0);
        let holder_id = BASE + holder_n;
        let holder_start = pos(&mgr, holder_id);
        let ids = [BASE, BASE + 1, BASE + 2];
        let start_pairs = pairs(&mgr, &ids);
        let closest = run_steps(&mut mgr, &ids, 20).await;
        let holder_moved = gap(pos(&mgr, holder_id), holder_start);
        let case = format!("cover_holder_n{holder_n}");
        table("NM-B16a", &case, &mgr, &ids, &[R82; 3], &start_pairs);
        closest_line(&case, closest);
        eprintln!("NM-B16a {case} holder_id={holder_id} holder_moved={holder_moved:.2}");
        assert_harness(&mgr, &ids, start);
    }
}

/// Case 3: the Straegis Titan (79, body 4.2 m) with two Jaffa (82) on the same
/// side. Records each pair against its own radii sum: the Titan pairs use
/// `TITAN_BODY + R82`, the Jaffa pair uses `2 * R82`. Reverting nothing.
#[tokio::test]
async fn live_db_collision_titan_with_two_jaffa() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    place(&mut mgr, &templates[&79], 0, 180.0, 6.0);
    place(&mut mgr, &templates[&82], 1, 150.0, 3.0);
    place(&mut mgr, &templates[&82], 2, 210.0, 3.0);
    let ids = [BASE, BASE + 1, BASE + 2];
    let start_pairs = pairs(&mgr, &ids);
    let closest = run_steps(&mut mgr, &ids, 20).await;
    table(
        "NM-B16a",
        "titan_with_two_jaffa",
        &mgr,
        &ids,
        &[TITAN_BODY, R82, R82],
        &start_pairs,
    );
    closest_line("titan_with_two_jaffa", closest);
    assert_harness(&mgr, &ids, start);
}

/// Case 4: a player's pet and a second player with two Jaffa. The pet sits at
/// bearing 5 and the second player at 175, both 2 m from the player, so each
/// overlaps one NPC by about 0.17 m (the NPCs are at bearings 0 and 180, 2 m).
/// The pet and the second player take no AI step. Separation only counts SGWMob
/// neighbours (`npc_ids_near`), and the pet is spawned as `SGWPET_CLASS_ID`, so
/// neither is a neighbour: the case records the NPC distances to them, start and
/// final. Reverting nothing.
#[tokio::test]
async fn live_db_collision_pet_and_second_player() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    let p = mgr.get_entity(PLAYER).unwrap().position;
    seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID);
    add_pet_owner(&mut mgr, OWNER, WORLD, [p.x, p.y, p.z], 12);
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    let (s, c) = 5.0f32.to_radians().sin_cos();
    let pet_pos = &mut mgr.get_entity_mut(pet).unwrap().position;
    pet_pos.x = p.x + c * 2.0;
    pet_pos.z = p.z + s * 2.0;
    let (s, c) = 175.0f32.to_radians().sin_cos();
    add_player(&mut mgr, PLAYER2, [p.x + c * 2.0, p.y, p.z + s * 2.0]);
    let pet_class = mgr.get_entity(pet).unwrap().class_id;
    let player2_class = mgr.get_entity(PLAYER2).unwrap().class_id;
    eprintln!("NM-B16a pet_and_second_player class_id pet={pet_class} player2={player2_class}");
    place(&mut mgr, &templates[&82], 0, 0.0, 2.0);
    place(&mut mgr, &templates[&82], 1, 180.0, 2.0);
    let npcs = [BASE, BASE + 1];
    let ids = [BASE, BASE + 1, pet, PLAYER2];
    let start_pairs = pairs(&mgr, &ids);
    let closest = run_steps(&mut mgr, &npcs, 20).await;
    table(
        "NM-B16a",
        "pet_and_second_player",
        &mgr,
        &ids,
        &[R82, R82, R_OTHER, R_OTHER],
        &start_pairs,
    );
    closest_line("pet_and_second_player npc_pair", closest);
    assert_harness(&mgr, &ids, start);
}
