//! NM-B16a (TEST ONLY / investigation, NOT TESTED LIVE): collision edge cases on
//! the pit harness of `convergence_investigation.rs`. Four cases record what
//! separation does with a cornered trio, a cover holder, a large body and a pet
//! with a second player. The bodies are RECONSTRUCTED (D-NM31). No case asserts
//! the spacing under study: each prints one `eprintln!` table, and the verdicts
//! go to `docs/analysis/npc-combat-master/worknotes/nm-b16a-collision.md`.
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
const COMBINED_RADII: f32 = 1.0;
/// Body radius of template 82 (no seeded row: 0.5 m, as in `separation_crowd.rs`).
const R82: f32 = 0.5;
/// Body radius of the Straegis Titan, template 79 (`body_radius.rs` row 79).
const TITAN_BODY: f32 = 4.2;
/// Assumed body radius of a pet or a player; neither has a seeded row.
const R_OTHER: f32 = 0.5;
/// The owner of the pet in case 4 and the second player in case 4.
const OWNER: u32 = 8;
const PLAYER2: u32 = 9;

/// The pairwise distances `(i, j, metres)` of `ids`, by index into `ids`.
fn pairs(mgr: &SpaceManager, ids: &[u32]) -> Vec<(usize, usize, f32)> {
    let mut out = Vec::new();
    for i in 0..ids.len() {
        for j in i + 1..ids.len() {
            out.push((i, j, gap(pos(mgr, ids[i]), pos(mgr, ids[j]))));
        }
    }
    out
}

/// Run `steps` AI steps over `ids` and return the smallest pair distance seen
/// after any of them. Only `ids` take AI steps; other entities stay where placed.
async fn run_steps(mgr: &mut SpaceManager, ids: &[u32], steps: u32) -> f32 {
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let mut min_pair = f32::MAX;
    for _ in 0..steps {
        ai_step(mgr, ids, &tx, &mut rx).await;
        for (_, _, d) in pairs(mgr, ids) {
            min_pair = min_pair.min(d);
        }
    }
    min_pair
}

/// Print one table: each pair's final distance, the sum of its two body radii
/// (`radii[i] + radii[j]`) and whether the pair is closer than that sum.
fn table(case: &str, mgr: &SpaceManager, ids: &[u32], radii: &[f32]) {
    eprintln!("NM-B16a {case}");
    for (i, j, d) in pairs(mgr, ids) {
        let sum = radii[i] + radii[j];
        eprintln!(
            "  pair {i}-{j} d={d:.2} sum_radii={sum:.2} closer_than_sum={}",
            d < sum
        );
    }
}

/// The harness facts every case checks: each entity is on the map and the
/// still player has not moved. Nothing here asserts the spacing under study.
fn assert_harness(mgr: &SpaceManager, ids: &[u32], player_start: (f32, f32)) {
    for &id in ids {
        assert!(mgr.get_entity(id).is_some(), "entity {id} is on the map");
    }
    let moved = gap(pos(mgr, PLAYER), player_start);
    assert!(moved <= 0.05, "the still player does not move: {moved:.2}");
}

/// Case 1: three Bull Jaffa (82) on one player in a wedge. The pit has no named
/// corner, so the wedge (bearings 0, 45 and 90 at 2 m) stands in for the navmesh
/// corner. Records the smallest pair distance against `COMBINED_RADII`.
/// Reverting nothing: a harness case with no runtime change under it.
#[tokio::test]
async fn live_db_collision_cornered_melee_trio() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    for (n, bearing) in [0.0f32, 45.0, 90.0].into_iter().enumerate() {
        place(&mut mgr, &templates[&82], n as u32, bearing, 2.0);
    }
    let ids = [BASE, BASE + 1, BASE + 2];
    let min_pair = run_steps(&mut mgr, &ids, 20).await;
    table("cornered_melee_trio", &mgr, &ids, &[R82; 3]);
    eprintln!(
        "NM-B16a cornered_melee_trio min_pair={min_pair:.2} combined_radii={COMBINED_RADII:.2}"
    );
    assert_harness(&mgr, &ids, start);
}

/// Case 2: a cover holder plus two melee Jaffa. `walk_to_cover_slot` is not run:
/// the holder is modelled as stationary at its slot, so the case records only
/// whether the two melee NPCs push it. Reverting nothing (no runtime change).
#[tokio::test]
async fn live_db_collision_cover_holder_with_two_melee() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    let start = pos(&mgr, PLAYER);
    place(&mut mgr, &templates[&82], 0, 90.0, 2.0);
    mgr.get_entity_mut(BASE).unwrap().is_stationary = true;
    let holder_start = pos(&mgr, BASE);
    place(&mut mgr, &templates[&82], 1, 80.0, 2.0);
    place(&mut mgr, &templates[&82], 2, 100.0, 2.0);
    let ids = [BASE, BASE + 1, BASE + 2];
    let min_pair = run_steps(&mut mgr, &ids, 20).await;
    let holder_moved = gap(pos(&mgr, BASE), holder_start);
    table("cover_holder_with_two_melee", &mgr, &ids, &[R82; 3]);
    eprintln!("NM-B16a cover_holder min_pair={min_pair:.2} holder_moved={holder_moved:.2}");
    assert_harness(&mgr, &ids, start);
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
    let min_pair = run_steps(&mut mgr, &ids, 20).await;
    table("titan_with_two_jaffa", &mgr, &ids, &[TITAN_BODY, R82, R82]);
    eprintln!("NM-B16a titan_with_two_jaffa min_pair={min_pair:.2}");
    assert_harness(&mgr, &ids, start);
}

/// Case 4: a player's pet and a second player in the melee ring with two Jaffa.
/// The pet and the second player are placed and held still (they take no AI
/// step), so the case records the NPC distances to them. Reverting nothing.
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
    let (s, c) = 90.0f32.to_radians().sin_cos();
    let pet_pos = &mut mgr.get_entity_mut(pet).unwrap().position;
    pet_pos.x = p.x + c * 2.0;
    pet_pos.z = p.z + s * 2.0;
    add_player(&mut mgr, PLAYER2, [p.x - c * 2.0, p.y, p.z - s * 2.0]);
    place(&mut mgr, &templates[&82], 0, 0.0, 2.0);
    place(&mut mgr, &templates[&82], 1, 180.0, 2.0);
    let npcs = [BASE, BASE + 1];
    let min_pair = run_steps(&mut mgr, &npcs, 20).await;
    let ids = [BASE, BASE + 1, pet, PLAYER2];
    table(
        "pet_and_second_player",
        &mgr,
        &ids,
        &[R82, R82, R_OTHER, R_OTHER],
    );
    eprintln!("NM-B16a pet_and_second_player min_npc_pair={min_pair:.2}");
    assert_harness(&mgr, &ids, start);
}
