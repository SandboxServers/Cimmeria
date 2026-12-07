//! The Z13 creature range (NX-03, `docs/content/debug-area.md`): one lone pen
//! for the Straegis Titan (template 79) in world 1300, spawns 14320-14339 (V1.1
//! contract C2). Horden's pen (spawn 14321) was removed by D-NM12 (NM-D14a), and
//! its template 72 stays. Later NX packets pin each creature's kit, stance and
//! presentation in the sibling files; this file pins the seed rows and their
//! spacing.
//!
//! Layout and owners: `docs/analysis/npc-combat-v1-1/work-packets.md` C4.

mod horden;
mod stance;
mod target_frame_investigation;
mod target_frame_roster;
mod tasker;
mod titan;
mod titan_kit;
mod titan_lifecycle_investigation;
mod titan_phase_effects;
mod titan_presentation;
mod titan_set;
mod v1_regression;

use super::world_records;
use crate::cell::spawner::SpawnRecord;

/// The creature range's spawn block (contract C2).
pub(super) const CREATURE_SPAWNS: std::ops::RangeInclusive<i32> = 14320..=14339;

const TITAN_TAG: &str = "DebugArea_NT_Titan";
const HORDEN_TAG: &str = "DebugArea_NT_Horden";

/// The one row tagged `tag`, from `records`.
pub(super) fn creature_row<'a>(records: &'a [SpawnRecord], tag: &str) -> &'a SpawnRecord {
    let mut rows = records.iter().filter(|r| r.tag.as_deref() == Some(tag));
    let row = rows
        .next()
        .unwrap_or_else(|| panic!("no world-1300 row is tagged {tag:?}"));
    assert!(rows.next().is_none(), "more than one row is tagged {tag:?}");
    row
}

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

fn xz(a: &SpawnRecord, b: &SpawnRecord) -> f32 {
    (a.x - b.x).hypot(a.z - b.z)
}

/// The creature rows in [`CREATURE_SPAWNS`]: exactly the Titan tag, on
/// template 79, aggressive (no override) with a 30 s respawn.
/// Revert proof: dropping the spawnlist seed (or its `\ir` line) leaves no
/// rows; changing a template, tag, respawn or setting an override fails here.
#[test]
fn creature_range_holds_titan() {
    let records = world_records();
    let mut in_block: Vec<&SpawnRecord> = records
        .iter()
        .filter(|r| CREATURE_SPAWNS.contains(&r.spawn_id))
        .collect();
    in_block.sort_by_key(|r| r.spawn_id);
    let got: Vec<(&str, i32)> = in_block
        .iter()
        .map(|r| (r.tag.as_deref().unwrap_or(""), r.template_id))
        .collect();
    assert_eq!(got, vec![(TITAN_TAG, 79)]);
    for r in in_block {
        assert_eq!(r.respawn_secs, Some(30), "{:?} respawns in 30 s", r.tag);
        assert_eq!(r.aggression_override, None, "{:?} is aggressive", r.tag);
        assert_eq!(r.world_name, super::WORLD);
    }
}

/// The Titan pen is 120 m or more from every other world-1300 spawn and fixed
/// point (it is 35 m tall, so a fight must not pull anything). Revert proof:
/// moving the row inside that radius fails by name.
#[test]
fn creature_pens_are_apart() {
    let records = world_records();
    let titan = creature_row(&records, TITAN_TAG);
    let min = 120.0_f32;
    for o in records.iter().filter(|o| o.spawn_id != titan.spawn_id) {
        let gap = xz(titan, o);
        assert!(
            gap >= min,
            "{:?} is {gap:.1} m from {:?} (< {min})",
            titan.tag,
            o.tag
        );
    }
    for (x, z) in FIXED_POINTS {
        let gap = (titan.x - x).hypot(titan.z - z);
        assert!(
            gap >= min,
            "{:?} is {gap:.1} m from fixed point ({x}, {z}) (< {min})",
            titan.tag
        );
    }
}

/// The Titan (79) holds set 360 (NX-13, D-NX3; RECONSTRUCTED, README F7): its
/// kit is abilities 3500-3503. Revert proof: a NULL set on template 79 leaves
/// the list empty, so this fails by name.
#[test]
fn titan_profile_today() {
    let records = world_records();
    assert_eq!(
        creature_row(&records, TITAN_TAG).ability_ids,
        vec![3500, 3501, 3502, 3503],
        "{TITAN_TAG}"
    );
}

/// D-NM12 (NM-D14a): the Horden spawns 14321 (Z13) and 13310 (gallery) are
/// removed until its client assets exist; template 72 stays. No world-1300
/// row has either spawn id, a Horden tag or template 72. Revert proof:
/// pasting either row back from worknotes/removed-spawns.md fails here.
#[test]
fn horden_spawns_are_removed() {
    for r in world_records() {
        assert!(
            r.spawn_id != 14321 && r.spawn_id != 13310,
            "Horden spawn {} is seeded (D-NM12)",
            r.spawn_id
        );
        assert_ne!(
            r.template_id, 72,
            "spawn {} places a Horden (D-NM12)",
            r.spawn_id
        );
        assert!(
            !matches!(r.tag.as_deref(), Some(HORDEN_TAG | "DebugArea_Gallery_72")),
            "spawn {} carries a Horden tag {:?}",
            r.spawn_id,
            r.tag
        );
    }
}

mod live_db {
    use super::*;
    use crate::cell::spawner::load_spawns_from_db;
    use crate::test_support::require_db_or_skip;

    /// The loaders see the Titan row. Revert proof: dropping the seed file or
    /// its `\ir` line in db/database.sql leaves no rows.
    #[tokio::test]
    async fn live_db_debug_area_creature_rows_load() {
        let pool = require_db_or_skip!();
        let rows: Vec<SpawnRecord> = load_spawns_from_db(&pool)
            .await
            .expect("load_spawns_from_db must succeed")
            .into_iter()
            .filter(|r| CREATURE_SPAWNS.contains(&r.spawn_id))
            .collect();
        assert_eq!(
            rows.len(),
            1,
            "one creature row loads (Horden removed, D-NM12)"
        );
        creature_row(&rows, TITAN_TAG);
    }
}
