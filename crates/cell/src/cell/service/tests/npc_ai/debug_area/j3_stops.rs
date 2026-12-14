//! NM-J32, the player stops for the J3 Staff Jaffa fixtures (world 1300).
//!
//! The lab plan pulls one NPC at a time, so each J3 spawn needs a melee stop
//! (2 m) and a ranged stop (15 m) that stand on the navmesh, have occluder line
//! of sight to the spawn at eye height, and lie outside the aggro reach of every
//! other hostile spawn (a pull partner excepted, D-NM117). The stops are printed as `.gotolocation` lines
//! (`--no-capture`); they are recorded in `docs/analysis/npc-combat-master/
//! debug-area/spawn-registry.md`.

use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::MobAggression;
use cimmeria_entity::navigation::NavMesh;
use cimmeria_occluder::{PagedOccluder, Sight};

use super::*;

/// The six J3 Staff Jaffa fixtures: 14303 male, 14304 Lieutenant, 14305 female,
/// 14306 cover, 14361 (template 34) and 14363 (Bull 82).
const J3_SPAWNS: [i32; 6] = [14303, 14304, 14305, 14306, 14361, 14363];
/// The melee and the ranged stop distances, metres.
const STOP_DISTANCES_M: [f32; 2] = [2.0, 15.0];
/// The four Staff Jaffa bodies of the rerun: 14303 (1380), 14304 (1381), 14305 (1382), 14361 (template 34).
const STAFF_SPAWNS: [i32; 4] = [14303, 14304, 14305, 14361];
/// Ranged-side stop, metres: 0.5 m outside the 3.0 m reach (D-NM118).
const RANGED_SIDE_M: f32 = 3.5;
/// Flip-band stop: template 34 at 3.12 m, inside its 3.23 m server reach and outside the 3 m client threshold (D-NM118).
const FLIP_BAND: (i32, f32) = (14361, 3.12);
/// Turn-ring radius, metres: ranged band, so the NPC stays at its spawn and turns.
const TURN_RING_M: f32 = 8.0;
/// Turn offsets, degrees (L09, `re/humanoid-stepped-turn.md`).
const TURN_OFFSETS_DEG: [f32; 6] = [0.0, 30.0, 45.0, 90.0, 135.0, 180.0];
/// Spawns that need a turn ring: L09 runs on 14304 (1381) in S2, L15 uses 14305 +90; 14361 (template 34) has no 8 m ring and no row needs one (D-NM118 amendment 1).
const TURN_RING_SPAWNS: [i32; 3] = [14303, 14304, 14305];
/// Aggro radius of a spawn whose template sets none, metres.
const DEFAULT_AGGRO_M: f32 = 18.0;
/// Clearance beyond another hostile's aggro radius, metres.
const STOP_CLEARANCE_M: f32 = 2.0;
/// Eye height at both ends of the occluder check, metres.
const EYE_M: f32 = 1.6;
/// The bearings tried in order, degrees.
const BEARINGS_DEG: [f32; 8] = [0.0, 45.0, 90.0, 135.0, 180.0, 225.0, 270.0, 315.0];

/// The pinned Jaffa pair (layout_guard group `jaffa`) is one station 10 m apart;
/// each ignores the other in rule (c) and the lab despawns the partner first
/// (D-NM117).
const PULL_PARTNERS: &[(i32, i32)] = &[(14303, 14304)];

/// The pull partner of `spawn_id`, symmetric over [`PULL_PARTNERS`].
fn partner_of(spawn_id: i32) -> Option<i32> {
    PULL_PARTNERS.iter().find_map(|&(a, b)| match spawn_id {
        s if s == a => Some(b),
        s if s == b => Some(a),
        _ => None,
    })
}

/// Whether `r` can fight the player (every row that is not Neutral).
fn is_hostile(r: &SpawnRecord) -> bool {
    r.aggression_override != Some(MobAggression::Neutral)
}

/// The player stop at `bearing_deg` and `dist_m` from spawn `spawn_id`, or
/// `None` when it fails rule (a), (b) or (c) of [`stop_for`].
fn stop_at(
    records: &[SpawnRecord],
    mesh: &NavMesh,
    occ: &PagedOccluder,
    spawn_id: i32,
    bearing_deg: f32,
    dist_m: f32,
) -> Option<Vector3> {
    let spawn = records.iter().find(|r| r.spawn_id == spawn_id)?;
    let here = pos(spawn);
    let b = bearing_deg.to_radians();
    let (x, z) = (here.x + dist_m * b.sin(), here.z + dist_m * b.cos());
    let y = mesh.get_height_near(x, here.y, z)?;
    let stop = Vector3::new(x, y, z);
    let from = [stop.x, stop.y + EYE_M, stop.z];
    let to = [here.x, here.y + EYE_M, here.z];
    if !matches!(occ.sight(from, to), Sight::Clear) {
        return None;
    }
    let outside = records
        .iter()
        .filter(|r| {
            r.spawn_id != spawn_id && Some(r.spawn_id) != partner_of(spawn_id) && is_hostile(r)
        })
        .all(|r| {
            let reach = r.aggro_radius.unwrap_or(DEFAULT_AGGRO_M) + STOP_CLEARANCE_M;
            xz(stop, pos(r)) > reach
        });
    outside.then_some(stop)
}

/// A player stop `dist_m` from spawn `spawn_id`: the first bearing (in
/// [`BEARINGS_DEG`] order) whose point (a) has a navmesh height, (b) has
/// occluder line of sight to the spawn at eye height and (c) lies farther than
/// the aggro radius + [`STOP_CLEARANCE_M`] from every other hostile world-1300
/// spawn, except the spawn's pull partner (D-NM117). `None` when no bearing
/// qualifies.
fn stop_for(
    records: &[SpawnRecord],
    mesh: &NavMesh,
    occ: &PagedOccluder,
    spawn_id: i32,
    dist_m: f32,
) -> Option<Vector3> {
    BEARINGS_DEG
        .iter()
        .find_map(|&deg| stop_at(records, mesh, occ, spawn_id, deg, dist_m))
}

/// The turn ring of `spawn_id`: the first base bearing (in [`BEARINGS_DEG`]
/// order) and sign for which every [`TURN_OFFSETS_DEG`] stop at [`TURN_RING_M`]
/// exists. Returns `(base, sign, stops)` in offset order.
fn turn_ring(
    records: &[SpawnRecord],
    mesh: &NavMesh,
    occ: &PagedOccluder,
    spawn_id: i32,
) -> Option<(f32, f32, Vec<Vector3>)> {
    BEARINGS_DEG.iter().find_map(|&base| {
        [1.0_f32, -1.0].into_iter().find_map(|sign| {
            let stops: Option<Vec<Vector3>> = TURN_OFFSETS_DEG
                .iter()
                .map(|&off| stop_at(records, mesh, occ, spawn_id, base + sign * off, TURN_RING_M))
                .collect();
            stops.map(|s| (base, sign, s))
        })
    })
}

/// D-NM117: the pinned pair 14303/14304 ignore each other in rule (c); the lab
/// despawns the partner before any row.
///
/// Every J3 fixture has a stop at 2 m and one at 15 m that is on the mesh, in
/// occluder sight of the spawn and outside every other hostile's reach. Revert
/// proof: remove the partner skip in `stop_for` (spawn 14303 then has no stop),
/// or move spawn 14305's x by +200 in its seed row; the stops around it then
/// have no navmesh height and the test panics on spawn 14305.
#[test]
fn j3_stops_exist_for_every_staff_jaffa_fixture() {
    let Some(mesh) = navmesh() else { return };
    let Some(occ) = occluder() else { return };
    let records = world_records();
    for &(a, b) in PULL_PARTNERS {
        let find = |id| records.iter().find(|r| r.spawn_id == id);
        let (ra, rb) = (find(a).expect("partner a"), find(b).expect("partner b"));
        assert!(
            is_hostile(ra) && is_hostile(rb),
            "partners {a}/{b} not hostile"
        );
        let overlap =
            |r: &SpawnRecord| r.aggro_radius.unwrap_or(DEFAULT_AGGRO_M) + STOP_CLEARANCE_M;
        assert!(
            xz(pos(ra), pos(rb)) <= overlap(ra) && xz(pos(ra), pos(rb)) <= overlap(rb),
            "pull partners {a}/{b} no longer overlap; remove the D-NM117 exemption"
        );
    }
    for id in J3_SPAWNS {
        if let Some(p) = partner_of(id) {
            println!(".despawn partner {p} first");
        }
        for dist in STOP_DISTANCES_M {
            let stop = stop_for(&records, &mesh, &occ, id, dist)
                .unwrap_or_else(|| panic!("no stop for spawn {id} at {dist} m"));
            println!(
                ".gotolocation DebugArea {:.2} {:.2} {:.2}",
                stop.x, stop.y, stop.z
            );
        }
    }
}

/// NM-J39: the ranged-side, flip-band and turn-ring stops for the four Staff
/// Jaffa bodies (D-NM118). TEST ONLY / NOT TESTED LIVE. Turn rings are required
/// for TURN_RING_SPAWNS only.
///
/// Revert proof: drop the partner exclusion in `stop_at`; the test then panics
/// `no stop for spawn 14303 at 3.5 m` (14304 is 10 m away, inside its own aggro
/// reach). Restore the exclusion and the test is green again.
#[test]
fn j3_rerun_stops_exist_for_the_staff_jaffa_bodies() {
    let Some(mesh) = navmesh() else { return };
    let Some(occ) = occluder() else { return };
    let records = world_records();
    for id in STAFF_SPAWNS {
        if let Some(p) = partner_of(id) {
            println!(".despawn partner {p} first");
        }
        let stop = stop_for(&records, &mesh, &occ, id, RANGED_SIDE_M)
            .unwrap_or_else(|| panic!("no stop for spawn {id} at {RANGED_SIDE_M} m"));
        println!(
            ".gotolocation DebugArea {:.2} {:.2} {:.2}",
            stop.x, stop.y, stop.z
        );
        if id == FLIP_BAND.0 {
            let (flip_id, flip_m) = FLIP_BAND;
            let flip = stop_for(&records, &mesh, &occ, flip_id, flip_m)
                .unwrap_or_else(|| panic!("no stop for spawn {flip_id} at {flip_m} m"));
            println!(
                ".gotolocation DebugArea {:.2} {:.2} {:.2}",
                flip.x, flip.y, flip.z
            );
        }
        if TURN_RING_SPAWNS.contains(&id) {
            let (base, sign, stops) = turn_ring(&records, &mesh, &occ, id)
                .unwrap_or_else(|| panic!("no turn ring for spawn {id}"));
            println!("turn ring {id} base {base} sign {sign}");
            for (off, s) in TURN_OFFSETS_DEG.iter().zip(&stops) {
                println!(
                    "+{off}: .gotolocation DebugArea {:.2} {:.2} {:.2}",
                    s.x, s.y, s.z
                );
            }
        }
    }
}
