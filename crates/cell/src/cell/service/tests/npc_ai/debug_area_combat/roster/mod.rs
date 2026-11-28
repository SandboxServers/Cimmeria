//! The Z14 roster range (NR-03, `docs/content/debug-area.md`): one pen per V2
//! creature, mechanical or Straegis family in world 1300, spawns 14340-14349
//! (V2 contract C2). NR-10 adds the human, Jaffa and Goa'uld pens from 14360.
//! Each batch packet pins its own template's set and fight in its own file; the
//! stub files here are the C4 layout. This file pins the seed rows and spacing.
//!
//! Layout and owners: `docs/analysis/npc-combat-v2/work-packets.md` C4.

mod ambrat;
mod backlog;
mod carnosaur;
mod firearms;
mod goauld;
mod hold_fire;
mod jaffa;
mod lenny;
mod lineup;
mod mechanical;
mod placeholder_retired;
mod presentation;
mod reach;
mod rhinolion;
mod straegis;
mod twilla;
mod unarmed;

use super::{opt, seed_rows, world_records, WORLD};
use crate::cell::spawner::SpawnRecord;

/// The Z14 roster's spawn block (contract C2).
pub(super) const ROSTER_SPAWNS: std::ops::RangeInclusive<i32> = 14340..=14349;

/// The Z13 Titan's tag: the roster pens stay 150 m or more from it.
const TITAN_TAG: &str = "DebugArea_NT_Titan";

/// The roster's `(tag, template_id)` rows, in spawn order.
const ROSTER: [(&str, i32); 10] = [
    ("DebugArea_NR_Creature_AMBRat", 74),
    ("DebugArea_NR_Creature_Carnosaur", 71),
    ("DebugArea_NR_Creature_Rhinolion", 75),
    ("DebugArea_NR_Creature_Lenny", 73),
    ("DebugArea_NR_Creature_TwillaTree", 80),
    ("DebugArea_NR_Straegis_Fighter", 78),
    ("DebugArea_NR_Straegis_Beacon", 77),
    ("DebugArea_NR_Mechanical_MalfunctioningDrone", 69),
    ("DebugArea_NR_Mechanical_BattleWalker", 70),
    ("DebugArea_NR_Mechanical_AncientDrone", 81),
];

/// Respawners 130 and 131 (`respawners.sql`) and the six ring stations
/// (`debug_area_rings.sql`) plus the Z2 plaza centre: fixed points that are
/// not `spawnlist` rows, so `world_records()` does not see them.
const FIXED_POINTS: [(f32, f32); 9] = [
    (251.0, -962.0),
    (438.0, -916.0),
    (224.0, -938.0),
    (394.0, -738.0),
    (81.0, -782.0),
    (176.0, -702.0),
    (331.0, -693.0),
    (127.0, -559.0),
    (252.0, -923.0),
];

/// The one row tagged `tag`, from `records`.
pub(super) fn roster_row<'a>(records: &'a [SpawnRecord], tag: &str) -> &'a SpawnRecord {
    let mut rows = records.iter().filter(|r| r.tag.as_deref() == Some(tag));
    let row = rows
        .next()
        .unwrap_or_else(|| panic!("no world-1300 row is tagged {tag:?}"));
    assert!(rows.next().is_none(), "more than one row is tagged {tag:?}");
    row
}

fn xz(a: &SpawnRecord, b: &SpawnRecord) -> f32 {
    (a.x - b.x).hypot(a.z - b.z)
}

/// Each `(template_id, set_id)` pair: the template's `ability_set_id` in the
/// seed is `set_id`. Every batch packet (NR-12 to NR-14 and NR-21 to NR-25)
/// calls this for its rows.
pub(super) fn assert_set_for_templates(pairs: &[(i32, i32)]) {
    let templates = seed_rows(
        "db/resources/Entities/Seed",
        "entity_templates",
        "entity_templates",
    );
    for &(template_id, set_id) in pairs {
        let row = templates
            .iter()
            .find(|t| opt::<i32>(t, "template_id") == Some(template_id))
            .unwrap_or_else(|| panic!("template {template_id} is not in the seed"));
        assert_eq!(
            opt::<i32>(row, "ability_set_id"),
            Some(set_id),
            "template {template_id} carries set {set_id}"
        );
    }
}

/// The roster rows in [`ROSTER_SPAWNS`]: exactly the ten tags, each on its
/// template, aggressive (no override) with a 20 s respawn in world 1300.
/// Revert proof: dropping the roster seed (or its `\ir` line) leaves no rows;
/// changing a tag, template, respawn or setting an override fails here.
#[test]
fn roster_range_holds_the_v2_creatures() {
    let records = world_records();
    let mut in_block: Vec<&SpawnRecord> = records
        .iter()
        .filter(|r| ROSTER_SPAWNS.contains(&r.spawn_id))
        .collect();
    in_block.sort_by_key(|r| r.spawn_id);
    let got: Vec<(&str, i32)> = in_block
        .iter()
        .map(|r| (r.tag.as_deref().unwrap_or(""), r.template_id))
        .collect();
    assert_eq!(got, ROSTER.to_vec());
    for r in in_block {
        assert_eq!(r.respawn_secs, Some(20), "{:?} respawns in 20 s", r.tag);
        assert_eq!(r.aggression_override, None, "{:?} is aggressive", r.tag);
        assert_eq!(r.world_name, WORLD);
    }
}

/// Each roster pen is 40 m or more from every other pen, every other
/// world-1300 spawn and every fixed point, and 150 m or more from the Titan.
/// Revert proof: moving a pen inside its radius fails here by name.
#[test]
fn roster_pens_are_apart() {
    let records = world_records();
    let titan = roster_row(&records, TITAN_TAG);
    for &(tag, _) in &ROSTER {
        let row = roster_row(&records, tag);
        let gap = xz(row, titan);
        assert!(gap >= 150.0, "{tag:?} is {gap:.1} m from the Titan (< 150)");
        for o in records.iter().filter(|o| o.spawn_id != row.spawn_id) {
            let gap = xz(row, o);
            assert!(gap >= 40.0, "{tag:?} is {gap:.1} m from {:?} (< 40)", o.tag);
        }
        for (x, z) in FIXED_POINTS {
            let gap = (row.x - x).hypot(row.z - z);
            assert!(
                gap >= 40.0,
                "{tag:?} is {gap:.1} m from fixed point ({x}, {z})"
            );
        }
    }
}

/// Each roster pen is on the navmesh within 0.6 m of its surface, and a path from the Z1
/// arrival (251, 8, -962) reaches it. Revert proof: moving a pen off the mesh names it.
#[test]
fn roster_pens_stand_on_mesh_and_reach_from_arrival() {
    let Some(mesh) = super::navmesh() else { return };
    let records = world_records();
    let arrival = cimmeria_common::Vector3::new(251.0, 8.0, -962.0);
    let mut bad = Vec::new();
    for &(tag, _) in &ROSTER {
        let r = roster_row(&records, tag);
        let p = cimmeria_common::Vector3::new(r.x, r.y, r.z);
        if !mesh.is_point_valid(&p) || mesh.start_poly_snap(&p).is_none() {
            bad.push(format!("{tag} {p:?}: off the navmesh"));
            continue;
        }
        match mesh.get_height_near(p.x, p.y, p.z) {
            Some(h) if (h - p.y).abs() <= 0.6 => {}
            other => bad.push(format!("{tag} {p:?}: navmesh surface at {other:?}")),
        }
        let outcome = mesh.find_path(&arrival, &p);
        let status = outcome.status.label();
        let end = outcome
            .into_waypoints()
            .and_then(|w| w.last().map(|e| e.distance_to(&p)));
        if !(status == "ok" && end.is_some_and(|d| d < 2.0)) {
            bad.push(format!(
                "{tag}: path from arrival {status}, ends {end:?} short"
            ));
        }
    }
    assert!(bad.is_empty(), "misplaced roster pens: {bad:#?}");
}

mod live_db {
    use super::*;
    use crate::cell::spawner::load_spawns_from_db;
    use crate::test_support::require_db_or_skip;

    /// The loaders see the ten roster rows. Revert proof: dropping the seed
    /// file or its `\ir` line in db/database.sql leaves no rows.
    #[tokio::test]
    async fn live_db_debug_area_roster_rows_load() {
        let pool = require_db_or_skip!();
        let rows: Vec<SpawnRecord> = load_spawns_from_db(&pool)
            .await
            .expect("load_spawns_from_db must succeed")
            .into_iter()
            .filter(|r| ROSTER_SPAWNS.contains(&r.spawn_id))
            .collect();
        assert_eq!(rows.len(), ROSTER.len(), "ten roster rows load");
    }
}
