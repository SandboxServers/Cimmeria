//! NM-D42 (TEST ONLY / NOT TESTED LIVE): every D41 body walks the navmesh floor
//! (re/hover-bodies.md hand-off item 1; mechanism "none", so Y must equal the
//! floor). Setup is that of `flying_row` in `hold_distance_investigation.rs`
//! (not edited beyond visibility): a still player on the far point of an
//! uneven pair, the NPC Fighting the player from the near point.
//!
//! The 15-25 m pair lies inside the 30 m attack range, where ranged bodies hold
//! (worknotes/nm-b13-hold-distance.md L46, L51), so that span proves only that a
//! body at rest keeps the floor. The 32-45 m pair is beyond it: every body must
//! chase there, and that span is the movement proof.

use tokio::sync::mpsc;

use super::super::{add_player, navmesh, scene, PLAYER};
use super::hold_distance_investigation::{place, pos, step, uneven_pair, NPC};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_melee_reach, load_spawn_templates,
};
use crate::test_support::require_db_or_skip;
use cimmeria_entity::stats::HEALTH;

/// Walk `template` over the first uneven pair in `span` for 12 AI steps and
/// return `(worst_y_offset, moved_m)`: the largest |Y - floor| seen, and the
/// furthest horizontal distance the body got from its start. A missing floor
/// counts as an infinite offset. Panics when no pair exists: a silent skip
/// would not be a guard.
async fn walk_floor(pool: &sqlx::PgPool, template: i32, span: (f32, f32)) -> (f32, f32) {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mesh = navmesh().expect("the navmesh is in git");
    let mut mgr = scene(&[]).expect("the scene builds");
    mgr.ability_defs = load_ability_defs(pool).await.expect("ability defs");
    mgr.effect_defs = load_effect_defs(pool).await.expect("effect defs");
    mgr.npc_melee_reach = load_npc_melee_reach(pool).await.expect("reach");
    add_player(&mut mgr, PLAYER, [211.0, 8.0, -962.0]);
    let Some((a, b)) = uneven_pair(&mgr, &mesh, span.0..=span.1) else {
        panic!("NM-D42: no uneven pair in span {span:?}; the guard cannot run");
    };
    {
        let p = mgr.get_entity_mut(PLAYER).unwrap();
        p.position.x = b.0;
        p.position.y = b.1;
        p.position.z = b.2;
        p.stats
            .get_mut(HEALTH)
            .unwrap()
            .update(0, 1_000_000, 1_000_000);
    }
    place(&mut mgr, &templates[&template], a.0, a.2, false);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let (x0, z0) = (a.0, a.2);
    let mut worst: f32 = 0.0;
    let mut moved: f32 = 0.0;
    for _ in 0..12 {
        step(&mut mgr, &tx, &mut rx).await;
        let p = pos(&mgr, NPC);
        let floor = mgr.get_navmesh_height(NPC, p.0, p.1, p.2);
        worst = worst.max(floor.map_or(f32::INFINITY, |f| (p.1 - f).abs()));
        moved = moved.max(((p.0 - x0).powi(2) + (p.2 - z0).powi(2)).sqrt());
    }
    (worst, moved)
}

/// The six D41 bodies (lineup copies 1564-1569 share these templates) keep Y
/// on the floor to within 0.05 m in both spans of the flying chase, and move
/// at least 1 m in the 32-45 m span, where every body must chase.
#[tokio::test]
async fn live_db_hover_guard_d41_bodies_walk_the_floor() {
    let pool = require_db_or_skip!();
    let rows = [
        (81, "Ancient Drone"),
        (70, "BattleWalker"),
        (4, "Prisoner retrieval unit"),
        (145, "Prisoner retrieval unit"),
        (69, "Goa'uld Drone"),
        (1396, "Goa'uld Drone"),
    ];
    let mut failures = Vec::new();
    for (template, name) in rows {
        for span in [(15.0, 25.0), (32.0, 45.0)] {
            let (worst, moved) = walk_floor(&pool, template, span).await;
            eprintln!(
                "NM-D42 row {template} {name} span {span:?}: worst {worst:.3} m, moved {moved:.2} m"
            );
            if worst >= 0.05 {
                failures.push(format!(
                    "{template} {name} span {span:?}: hover offset {worst} m"
                ));
            }
            if span == (32.0, 45.0) && moved < 1.0 {
                failures.push(format!(
                    "{template} {name} span {span:?}: moved {moved:.2} m; did not chase, the guard proves nothing"
                ));
            }
        }
    }
    assert!(
        failures.is_empty(),
        "NM-D42 walk guard:\n{}",
        failures.join("\n")
    );
}
