//! The Z13 creature range (NX-03, `docs/content/debug-area.md`): one lone pen
//! each for the Straegis Titan (template 79) and Horden (72), in world 1300,
//! spawns 14320-14339 (V1.1 contract C2). Later NX packets pin each creature's
//! kit, stance and presentation in the sibling files; this file pins the seed
//! rows and their spacing.
//!
//! Layout and owners: `docs/analysis/npc-combat-v1-1/work-packets.md` C4.

mod horden;
mod stance;
mod target_frame_investigation;
mod target_frame_roster;
mod tasker;
mod titan;
mod titan_kit;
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

/// The creature rows in [`CREATURE_SPAWNS`]: exactly the two tags, on
/// templates 79 and 72, aggressive (no override) with a 30 s respawn.
/// Revert proof: dropping the spawnlist seed (or its `\ir` line) leaves no
/// rows; changing a template, tag, respawn or setting an override fails here.
#[test]
fn creature_range_holds_titan_and_horden() {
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
    assert_eq!(got, vec![(TITAN_TAG, 79), (HORDEN_TAG, 72)]);
    for r in in_block {
        assert_eq!(r.respawn_secs, Some(30), "{:?} respawns in 30 s", r.tag);
        assert_eq!(r.aggression_override, None, "{:?} is aggressive", r.tag);
        assert_eq!(r.world_name, super::WORLD);
    }
}

/// The Titan pen is 120 m or more from every other world-1300 spawn and fixed
/// point (it is 35 m tall, so a fight must not pull anything), and Horden is
/// 50 m or more from everything, the Titan included. Revert proof: moving
/// either row inside its radius fails by name.
#[test]
fn creature_pens_are_apart() {
    let records = world_records();
    let titan = creature_row(&records, TITAN_TAG);
    let horden = creature_row(&records, HORDEN_TAG);
    for (row, min) in [(titan, 120.0_f32), (horden, 50.0_f32)] {
        for o in records.iter().filter(|o| o.spawn_id != row.spawn_id) {
            let gap = xz(row, o);
            assert!(
                gap >= min,
                "{:?} is {gap:.1} m from {:?} (< {min})",
                row.tag,
                o.tag
            );
        }
        for (x, z) in FIXED_POINTS {
            let gap = (row.x - x).hypot(row.z - z);
            assert!(
                gap >= min,
                "{:?} is {gap:.1} m from fixed point ({x}, {z}) (< {min})",
                row.tag
            );
        }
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

/// Horden (72) knows 983 Bite alone (D-NX2, NX-17; RECONSTRUCTED, no animation).
/// Revert proof: a NULL set on template 72 leaves it empty, so this fails.
#[test]
fn horden_profile_today() {
    let records = world_records();
    assert_eq!(
        creature_row(&records, HORDEN_TAG).ability_ids,
        vec![983],
        "{HORDEN_TAG}"
    );
}

mod live_db {
    use super::*;
    use crate::cell::spawner::load_spawns_from_db;
    use crate::test_support::require_db_or_skip;

    /// The loaders see the two rows. Revert proof: dropping the seed file or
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
        assert_eq!(rows.len(), 2, "two creature rows load");
        creature_row(&rows, TITAN_TAG);
        creature_row(&rows, HORDEN_TAG);
    }
}
