//! NM-F05, the Debug Area layout guard (world 1300).
//!
//! Two rules over the hostile combat spawns of the seed files:
//!
//! - No two spawns outside one [`ALLOWED_GROUPS`] entry are closer (horizontally)
//!   than `max(40, R(a) + R(b) + 2)` m, with `R = max(aggro, assist; 18 where both
//!   are null) + wander radius` (the NM-D11 rule).
//! - Every such spawn stands within 1 m of the navmesh.
//!
//! Source: `docs/analysis/npc-combat-master/debug-area/layout-proposal.md`. Neutral
//! rows (`aggression_override` 3) cannot aggro, so they are left out. Spawn 14365
//! (template 1397, NM-D11) is in the scanned ranges.
//! Obstacles are NOT checked: they are UNVERIFIED against runtime collision
//! (NM-F07 FU-3). TEST ONLY / NOT TESTED LIVE.

use super::*;
use cimmeria_entity::cell_entity::MobAggression;

/// Floor of every non-group pair distance, metres.
const MIN_SPACING: f32 = 40.0;
/// Radius used where a spawn has neither an aggro nor an assist radius, metres.
const DEFAULT_RADIUS: f32 = 18.0;
/// Clearance added to the two radii, metres.
const CLEARANCE: f32 = 2.0;
/// Largest horizontal gap between an authored spawn and the navmesh, metres.
const SNAP_TOLERANCE: f32 = 1.0;

/// The intentional groups (layout-proposal.md, "Allow-list for NM-F05"). Pairs
/// inside one group are exempt; pairs across groups are checked.
/// Each range is inclusive `(first, last)` spawn ids.
const ALLOWED_GROUPS: &[(&str, &[(i32, i32)])] = &[
    // Z6 squads face each other on purpose on one shelf; the arena tests pin the
    // shelf at y -11.12 and the pull map.
    ("arena", &[(13600, 13605), (13610, 13613)]),
    // Cover course: three riflemen share one cover set; the cover tests pin the
    // rows and markers.
    ("rifle", &[(13620, 13622)]),
    // Death test station beside respawner 131; the pinned respawner coordinates
    // decide it. 13640 and 13641 are neutral, so they never reach the pair check.
    ("respawn", &[(13630, 13633), (13640, 13641)]),
    // Faction yard hostiles are one rally group (13211 assist 26).
    ("yard", &[(13210, 13212)]),
    // Assist test: the three must rally each other.
    ("trio", &[(13243, 13245)]),
    // Pinned Jaffa pair, one station in the reach guard.
    ("jaffa", &[(14303, 14304)]),
];

/// The combat spawn ids of the Debug Area registry (`docs/analysis/npc-combat-master/
/// debug-area/spawn-registry.md`), as inclusive `(first, last)` ranges. The guard
/// scans only these rows, not every world-1300 mob row.
const COMBAT_SPAWNS: &[(i32, i32)] = &[
    (13210, 13212),
    (13240, 13245),
    (13600, 13605),
    (13610, 13613),
    (13620, 13622),
    (13630, 13633),
    (13640, 13641),
    (14300, 14304),
    (14305, 14306), // NM-J31 J3 fixtures
    (14320, 14320), // 14321 Horden removed (D-NM12, NM-D14a)
    (14340, 14349),
    (14360, 14365),
];

/// Whether `id` lies in one of the inclusive `(first, last)` `ranges`.
fn in_ranges(id: i32, ranges: &[(i32, i32)]) -> bool {
    ranges
        .iter()
        .any(|&(first, last)| (first..=last).contains(&id))
}

/// The index of the [`ALLOWED_GROUPS`] entry that holds `id`, if any.
fn group_of(id: i32) -> Option<usize> {
    ALLOWED_GROUPS
        .iter()
        .position(|(_, ranges)| in_ranges(id, ranges))
}

/// Two spawns share an allow-list group (and so are exempt from the pair rule).
fn same_group(a: &SpawnRecord, b: &SpawnRecord) -> bool {
    group_of(a.spawn_id).is_some() && group_of(a.spawn_id) == group_of(b.spawn_id)
}

/// The NM-D11 radius `R`: the larger of the aggro and assist radius (18 where
/// both are null), plus the wander radius.
fn guard_radius(r: &SpawnRecord) -> f32 {
    let reach = match (r.aggro_radius, r.assist_radius) {
        (None, None) => DEFAULT_RADIUS,
        (a, b) => a.unwrap_or(0.0).max(b.unwrap_or(0.0)),
    };
    reach + r.wander_radius
}

/// The least horizontal distance a non-group pair must keep, metres.
fn needed_gap(a: &SpawnRecord, b: &SpawnRecord) -> f32 {
    MIN_SPACING.max(guard_radius(a) + guard_radius(b) + CLEARANCE)
}

/// The horizontal (x, z) distance between two spawns, metres.
fn horizontal_gap(a: &SpawnRecord, b: &SpawnRecord) -> f32 {
    ((a.x - b.x).powi(2) + (a.z - b.z).powi(2)).sqrt()
}

/// The hostile combat spawns of world 1300: the [`COMBAT_SPAWNS`] rows that are
/// not neutral.
fn hostile_spawns(records: &[SpawnRecord]) -> Vec<&SpawnRecord> {
    records
        .iter()
        .filter(|r| in_ranges(r.spawn_id, COMBAT_SPAWNS))
        .filter(|r| r.aggression_override != Some(MobAggression::Neutral))
        .collect()
}

/// No two hostile spawns outside one allow-list group are closer than
/// `max(40, R(a) + R(b) + 2)` m. Fails if a row is moved onto or next to another
/// (for example, NM-F04's 14301 and 14302 moves reverted to their old rows).
#[test]
fn layout_guard_no_non_group_pair_overlaps() {
    let records = world_records();
    // Every registry id must be seeded, so a deleted or renumbered row cannot
    // silently shrink the guard.
    let missing: Vec<i32> = COMBAT_SPAWNS
        .iter()
        .flat_map(|&(a, b)| a..=b)
        .filter(|id| !records.iter().any(|r| r.spawn_id == *id))
        .collect();
    assert!(
        missing.is_empty(),
        "registry spawns missing from the seeds: {missing:?}"
    );
    let spawns = hostile_spawns(&records);
    // 52 registry spawns (14365 included; 14321 removed, D-NM12) minus the 2 neutral ones.
    assert!(
        spawns.len() == 50,
        "fixture: 52 registry spawns minus 2 neutral, got {}",
        spawns.len()
    );
    let mut violations = Vec::new();
    for (i, a) in spawns.iter().enumerate() {
        for b in &spawns[i + 1..] {
            if same_group(a, b) {
                continue;
            }
            let (gap, need) = (horizontal_gap(a, b), needed_gap(a, b));
            if gap < need {
                violations.push(format!(
                    "{} {:?} - {} {:?}: {gap:.2} m, need {need:.2}",
                    a.spawn_id, a.tag, b.spawn_id, b.tag
                ));
            }
        }
    }
    assert!(
        violations.is_empty(),
        "{} overlapping non-group pair(s):\n{}",
        violations.len(),
        violations.join("\n")
    );
}

/// Every hostile spawn has a start polygon within a 0.5 m box (tighter than the
/// 1 m spec) and stands within 1 m (horizontally) of the navmesh surface under its
/// authored position.
#[test]
fn layout_guard_every_hostile_spawn_is_on_the_navmesh() {
    let Some(navmesh) = navmesh() else {
        eprintln!("SKIPPED: ihpet_crater_light.nav absent");
        return;
    };
    let records = world_records();
    let mut off_mesh = Vec::new();
    for r in hostile_spawns(&records) {
        let authored = Vector3::new(r.x, r.y, r.z);
        match navmesh.start_poly_snap(&authored) {
            None => off_mesh.push(format!(
                "{} {:?}: no navmesh polygon within 0.5 m of ({:.2}, {:.2}, {:.2})",
                r.spawn_id, r.tag, r.x, r.y, r.z
            )),
            Some(snap) => {
                let gap = ((snap.x - r.x).powi(2) + (snap.z - r.z).powi(2)).sqrt();
                if gap > SNAP_TOLERANCE {
                    off_mesh.push(format!("{} {:?}: {gap:.2} m", r.spawn_id, r.tag));
                }
            }
        }
    }
    assert!(
        off_mesh.is_empty(),
        "spawns off the navmesh (> {SNAP_TOLERANCE} m):\n{}",
        off_mesh.join("\n")
    );
}
