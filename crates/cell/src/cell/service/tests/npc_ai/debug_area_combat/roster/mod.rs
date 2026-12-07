//! The Z14 roster range (NR-03, `docs/content/debug-area.md`): one pen per V2
//! creature, mechanical or Straegis family in world 1300, spawns 14340-14349
//! (V2 contract C2). NR-36 adds the human, Jaffa, Goa'uld and unarmed pens
//! from 14360 (spawns 14360-14363). NR-41a adds the hostile drone pen 14364.
//! Each batch packet pins its own template's set and fight in its own file; the
//! stub files here are the C4 layout. This file pins the seed rows and spacing.
//!
//! Layout and owners: `docs/analysis/npc-combat-v2/work-packets.md` C4.

mod aggro_cue_lifecycle;
mod ambrat;
mod ashrak_test_variant;
mod backlog;
mod beacon;
mod body_radius;
mod carnosaur;
mod collision_edges;
mod collision_edges_2;
mod convergence_investigation;
mod firearms;
mod goauld;
mod hold_distance_investigation;
mod hold_fire;
mod hover_guard;
mod jaffa;
mod lenny;
mod lineup;
mod mechanical;
mod melee_spacing_investigation;
mod placeholder_retired;
mod presentation;
mod reach;
mod rhinolion;
mod scavdog_chase_mechanism;
mod scavdog_speed_investigation;
mod separation;
mod separation_crowd;
mod spacing_investigation;
mod straegis;
mod turn_rows_chase;
mod twilla;
mod twilla_after_death;
mod unarmed;

use super::{opt, seed_rows, world_records, WORLD};
use crate::cell::spawner::SpawnRecord;
use cimmeria_common::Vector3;

/// The Z14 roster's spawn block (contract C2).
pub(super) const ROSTER_SPAWNS: std::ops::RangeInclusive<i32> = 14340..=14364;

/// The Z13 Titan's tag: the roster pens stay 150 m or more from it.
const TITAN_TAG: &str = "DebugArea_NT_Titan";

/// The roster's `(tag, template_id)` rows, in spawn order.
const ROSTER: [(&str, i32); 15] = [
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
    ("DebugArea_NR_Human_Firearm", 1395),
    ("DebugArea_NR_Jaffa_Staff", 34),
    ("DebugArea_NR_Goauld_Ribbon", 211),
    ("DebugArea_NR_Unarmed_Fists", 82),
    ("DebugArea_NR_Mechanical_HostileDrone", 1396),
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

/// The roster rows in [`ROSTER_SPAWNS`]: exactly the fifteen tags, each on its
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
/// world-1300 spawn, every fixed point and every patrol route segment, and
/// 150 m or more from the Titan. Revert proof: moving a pen inside its radius
/// fails here by name; the earlier coordinates (20, -700) and (10, -630) fail on
/// the Slope patrol (`DebugArea_Slope_Patrol`) segment.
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
        for o in records.iter().filter(|o| o.patrol_path.len() >= 2) {
            let n = o.patrol_path.len();
            for i in 0..n {
                let gap = segment_xz(o.patrol_path[i], o.patrol_path[(i + 1) % n], row.x, row.z);
                assert!(
                    gap >= 40.0,
                    "{tag:?} is {gap:.1} m from the patrol of {:?} (< 40)",
                    o.tag
                );
            }
        }
    }
}

/// The horizontal distance from `(x, z)` to the segment `a`-`b`: the closest
/// point of the segment, clamped to its ends.
fn segment_xz(a: Vector3, b: Vector3, x: f32, z: f32) -> f32 {
    let (dx, dz) = (b.x - a.x, b.z - a.z);
    let len2 = dx * dx + dz * dz;
    let t = if len2 == 0.0 {
        0.0
    } else {
        (((x - a.x) * dx + (z - a.z) * dz) / len2).clamp(0.0, 1.0)
    };
    (x - (a.x + t * dx)).hypot(z - (a.z + t * dz))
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
    use cimmeria_entity::stats::{FOCUS, HEALTH};
    use tokio::sync::mpsc;

    use super::super::live_db::{fight_space, pass, set_pools, spawn};
    use super::super::PLAYER;
    use super::*;
    use crate::cell::spawner::{load_spawn_templates, load_spawns_from_db};
    use crate::test_support::require_db_or_skip;

    /// The loaders see the fifteen roster rows. Revert proof: dropping the seed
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
        assert_eq!(rows.len(), ROSTER.len(), "fifteen roster rows load");
    }

    /// The hostile firearm human (template 1395, a copy of 174 with set 366)
    /// at 8 m knows exactly [559, 595], never 592, and damages the player
    /// within eight passes. Revert proof: with template 1395's set dropped the
    /// known list is empty; with its faction reverted to 1 the human stays
    /// friendly and no damage lands.
    #[tokio::test]
    async fn live_db_nr_firearm_human_fights_with_366() {
        let pool = require_db_or_skip!();
        let templates = load_spawn_templates(&pool).await.expect("templates load");
        const NPC: u32 = 340_360;
        let (tx, mut rx) = mpsc::channel(65_536);

        let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
        set_pools(&mut mgr, PLAYER, 1000, 1000);
        mgr.connect_entity(PLAYER);
        spawn(&mut mgr, &templates, NPC, 1395, 8.0, 0.0);
        let _ = mgr.compute_aoi_changes();
        let mut hurt = false;
        for _ in 0..8 {
            pass(&mut mgr, &[NPC], &tx, &mut rx).await;
            let known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
            assert!(
                known.len() == 2 && known.contains(&559) && known.contains(&595),
                "template 1395 knows exactly [559, 595]: {known:?}"
            );
            assert!(
                !known.contains(&592),
                "the human never knows 592: {known:?}"
            );
            let p = mgr.get_entity(PLAYER).unwrap();
            let (health, focus) = (
                p.stats.get(HEALTH).unwrap().cur,
                p.stats.get(FOCUS).unwrap().cur,
            );
            if health < 1000 || focus < 1000 {
                hurt = true;
                break;
            }
        }
        assert!(
            hurt,
            "the firearm human never damaged the player in eight passes"
        );
    }
}
