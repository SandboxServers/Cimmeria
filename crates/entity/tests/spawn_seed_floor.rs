//! NM-D42 (TEST ONLY): seeded spawn heights of the D41 bodies lie on the navmesh
//! floor (re/hover-bodies.md hand-off item 2). The floor is CURRENT CIMMERIA
//! IMPLEMENTATION (meshes rebuilt from client maps), not client truth. Offline:
//! reads the seed SQL and the three navmeshes that are in git.
//! Spawn 10 is the one pinned exception (KNOWN_OFFSETS).

use std::collections::HashMap;
use std::path::PathBuf;

use cimmeria_entity::navigation::NavMesh;

/// Allowed |seed y - floor| in metres.
const TOLERANCE: f32 = 0.30;

/// Seeded offsets kept on purpose: (spawn id, expected seed y - floor, why).
/// Each is pinned to within `KNOWN_TOLERANCE`, so a changed row or mesh fails.
const KNOWN_OFFSETS: [(u32, f32, &str); 1] = [(
    10,
    0.85,
    "Cellblock drone, is_stationary, EARLIEST LEGACY DATA y; the movement tick never grounds it; \
     four LOS tests pin y 66.744 (line_of_sight_policy_tests.rs documents the 0.85 hover); \
     grounding it is follow-up NM-D42b",
)];
const KNOWN_TOLERANCE: f32 = 0.05;

/// The 14 seeded D41 spawns: (spawn id, seed file, nav file, body template).
const ROWS: [(u32, &str, &str, i32); 14] = [
    (90, "spawnlist.sql", "castle.nav", 145),
    (98, "spawnlist.sql", "castle.nav", 145),
    (106, "spawnlist.sql", "castle.nav", 145),
    (111, "spawnlist.sql", "castle.nav", 145),
    (114, "spawnlist.sql", "castle.nav", 145),
    (254, "spawnlist.sql", "castle.nav", 145),
    (259, "spawnlist.sql", "castle.nav", 145),
    (278, "spawnlist.sql", "castle.nav", 145),
    (10, "spawnlist.sql", "castle_cellblock.nav", 4),
    (
        14024,
        "spawnlist_debug_area_lineup.sql",
        "ihpet_crater_light.nav",
        1564,
    ),
    (
        14025,
        "spawnlist_debug_area_lineup.sql",
        "ihpet_crater_light.nav",
        1565,
    ),
    (
        14026,
        "spawnlist_debug_area_lineup.sql",
        "ihpet_crater_light.nav",
        1566,
    ),
    (
        14029,
        "spawnlist_debug_area_lineup.sql",
        "ihpet_crater_light.nav",
        1569,
    ),
    (
        14301,
        "spawnlist_debug_area_reference.sql",
        "ihpet_crater_light.nav",
        4,
    ),
];

/// A path under the repository root, from this crate's manifest directory.
fn repo_path(parts: &[&str]) -> PathBuf {
    let mut path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..");
    for part in parts {
        path.push(part);
    }
    path
}

/// Load a navmesh from `data/spaces`, asserting it is present (no skip).
fn load_mesh(file: &str) -> NavMesh {
    let path = repo_path(&["data", "spaces", file]);
    assert!(path.exists(), "{} is not in git", path.display());
    NavMesh::load(&path).expect("the navmesh must load through the Detour loader")
}

/// The `(x, y, z)` of the one `spawnlist` INSERT line for `id` in `file`.
fn seed_xyz(file: &str, id: u32) -> (f32, f32, f32) {
    let path = repo_path(&["db", "resources", "Worlds", "Seed", file]);
    let sql = std::fs::read_to_string(&path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    let id_marker = format!("VALUES ({id},");
    let lines: Vec<&str> = sql
        .lines()
        .filter(|l| {
            l.starts_with("INSERT INTO spawnlist (spawn_id, x, y, z,") && l.contains(&id_marker)
        })
        .collect();
    assert_eq!(
        lines.len(),
        1,
        "spawn {id} in {file}: expected one INSERT line"
    );
    let values = lines[0].split("VALUES (").nth(1).expect("a VALUES list");
    let f: Vec<f32> = values
        .split(',')
        .skip(1)
        .take(3)
        .map(|s| s.trim().parse().expect("an f32 coordinate"))
        .collect();
    (f[0], f[1], f[2])
}

/// Every seeded D41 spawn sits within `TOLERANCE` of the navmesh floor under
/// its seed (x, z). All failing rows are listed in one run.
#[test]
fn seeded_d41_spawns_lie_on_the_navmesh_floor() {
    let mut meshes: HashMap<&str, NavMesh> = HashMap::new();
    let mut failures = Vec::new();
    for (id, seed_file, nav_file, body) in ROWS {
        let (x, y, z) = seed_xyz(seed_file, id);
        let mesh = meshes
            .entry(nav_file)
            .or_insert_with(|| load_mesh(nav_file));
        let Some(floor) = mesh.get_height_near(x, y, z) else {
            failures.push(format!(
                "spawn {id} ({body}): seed y {y}, no navmesh floor at ({x}, {z})"
            ));
            continue;
        };
        eprintln!(
            "NM-D42 spawn {id} ({body}): seed y {y:.2}, floor {floor:.2}, delta {:.2}",
            y - floor
        );
        if let Some((_, want, why)) = KNOWN_OFFSETS.iter().find(|k| k.0 == id) {
            if ((y - floor) - want).abs() > KNOWN_TOLERANCE {
                failures.push(format!(
                    "spawn {id} ({body}): known offset moved: seed y {y}, floor {floor}, delta {:.3}, pinned {want} ({why})",
                    y - floor
                ));
            }
        } else if (y - floor).abs() > TOLERANCE {
            failures.push(format!("spawn {id} ({body}): seed y {y}, floor {floor}"));
        }
    }
    for failure in &failures {
        eprintln!("{failure}");
    }
    assert!(
        failures.is_empty(),
        "{} seeded spawn(s) off the floor:\n{}",
        failures.len(),
        failures.join("\n")
    );
}
