//! NM-B13 (TEST ONLY / NOT TESTED LIVE): how far each ranged family holds from
//! a still player, whether the stationary bodies hold and turn, and whether the
//! flying drones keep a height over uneven ground. Setup and method are those
//! of NM-B05 and NM-B11 (`melee_spacing_investigation.rs`,
//! `convergence_investigation.rs`, not edited): a still player on the pit floor,
//! the NPC Fighting the player, ten movement ticks per AI tick. Unlike B05/B11
//! cooldowns are NOT cleared, so a ranged NPC's band is the one it holds in a
//! real fight. Investigation tests: they change no runtime code. The rows are
//! written to `docs/analysis/npc-combat-master/worknotes/nm-b13-hold-distance.md`.

use tokio::sync::mpsc;

use super::super::{add_player, scene, PLAYER, WORLD};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_melee_reach, load_spawn_templates, SpawnRecord,
};
use crate::test_support::require_db_or_skip;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

/// Centre of the flat sunken pit (`debug-area-map-survey`: 60 m wide).
const PIT: [f32; 2] = [250.0, -725.0];
pub(super) const NPC: u32 = 340_560;

pub(super) fn pos(mgr: &SpaceManager, id: u32) -> (f32, f32, f32) {
    let p = mgr.get_entity(id).unwrap().position;
    (p.x, p.y, p.z)
}

pub(super) fn flat(a: (f32, f32, f32), b: (f32, f32, f32)) -> f32 {
    (a.0 - b.0).hypot(a.2 - b.2)
}

/// A scene with a still, tough player at `at` (x, z) on the floor under it.
pub(super) async fn arena(pool: &sqlx::PgPool, at: [f32; 2], y_ref: f32) -> Option<SpaceManager> {
    let mut mgr = scene(&[])?;
    mgr.ability_defs = load_ability_defs(pool).await.expect("ability defs");
    mgr.effect_defs = load_effect_defs(pool).await.expect("effect defs");
    mgr.npc_melee_reach = load_npc_melee_reach(pool).await.expect("reach");
    add_player(&mut mgr, PLAYER, [at[0], y_ref, at[1]]);
    let y = mgr
        .get_navmesh_height(PLAYER, at[0], y_ref, at[1])
        .expect("the player's spot has mesh under it");
    let p = mgr.get_entity_mut(PLAYER).unwrap();
    p.position.y = y;
    p.stats
        .get_mut(HEALTH)
        .unwrap()
        .update(0, 1_000_000, 1_000_000);
    Some(mgr)
}

/// Spawn the template at `(x, z)` on the floor under it, Fighting the player.
pub(super) fn place(mgr: &mut SpaceManager, rec: &SpawnRecord, x: f32, z: f32, stationary: bool) {
    let y = mgr
        .get_navmesh_height(PLAYER, x, mgr.get_entity(PLAYER).unwrap().position.y, z)
        .expect("the NPC's spot has mesh under it");
    let mut r = rec.clone();
    r.world_name = WORLD.to_string();
    (r.x, r.y, r.z) = (x, y, z);
    r.is_stationary = stationary;
    r.tag = Some(format!("CIMMERIA_TEST_NM_B13_{}", r.template_id));
    // NM-T06a: a walking NPC spawns facing the player, so the approach needs no pre-turn hold; a stationary body keeps its spawn yaw (B13 pins its turns)
    let p = mgr.get_entity(PLAYER).unwrap().position;
    let face = (p.x - r.x).atan2(p.z - r.z);
    mgr.spawn_npc_from_record(NPC, &r).expect("spawn");
    let e = mgr.get_entity_mut(NPC).unwrap();
    if !stationary {
        e.direction.y = face;
    }
    crate::cell::service::npc_ai::force_ai_state(e, AiState::Fighting);
    e.threat_list.insert(PLAYER, 10.0);
    let _ = mgr.compute_aoi_changes();
}

/// The ability the NPC launched in the AI tick that just ran, if any.
fn launched(mgr: &SpaceManager, id: u32) -> Option<i32> {
    let e = mgr.get_entity(id).unwrap();
    if let Some(pc) = e.pending_cast.as_ref() {
        return Some(pc.ability_id);
    }
    let mut ids = e.abilities.known_ability_ids();
    ids.sort_unstable();
    ids.into_iter().find(|&a| e.abilities.is_on_cooldown(a))
}

/// One AI step: ten movement ticks (each followed by a facing tick), then the
/// AI tick, then any cast it started fires at once. Cooldowns are kept.
pub(super) async fn step(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    for _ in 0..10 {
        crate::cell::service::ticks::npc_movement_tick(mgr);
        crate::cell::service::npc_ai::facing_tick(mgr);
    }
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    if let Some(pc) = mgr
        .get_entity_mut(NPC)
        .and_then(|e| e.pending_cast.as_mut())
    {
        pc.fire_at = std::time::Instant::now();
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;
    while rx.try_recv().is_ok() {}
}

fn yaw_deg(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y.to_degrees()
}

fn turn_deg(from: f32, to: f32) -> f32 {
    let d = (to - from).rem_euclid(360.0);
    if d > 180.0 {
        d - 360.0
    } else {
        d
    }
}

fn ability_name(mgr: &SpaceManager, id: i32) -> String {
    mgr.ability_defs
        .get(&id)
        .map_or_else(|| "?".to_string(), |d| d.name.clone())
}

/// What one ranged chase showed.
#[derive(Debug, Default)]
struct Hold {
    /// Per AI tick, the distance after the tick.
    trace: Vec<f32>,
    /// `(tick, distance after the step's movement, i.e. the distance the AI tick launched at, ability)` of the first launch.
    first: Option<(u32, f32, i32)>,
    /// The smallest distance seen.
    closest: f32,
}

/// Ranged hold: the NPC 30 m east of a still player, then the player 5 m from it.
async fn ranged_row(pool: &sqlx::PgPool, template: i32, start: f32) -> Option<()> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let px = PIT[0] - start / 2.0;
    let mut mgr = arena(pool, [px, PIT[1]], -32.0).await?;
    place(&mut mgr, &templates[&template], px + start, PIT[1], false);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let mut hold = Hold {
        closest: f32::MAX,
        ..Hold::default()
    };
    for t in 1..=24 {
        step(&mut mgr, &tx, &mut rx).await;
        let d = flat(pos(&mgr, NPC), pos(&mgr, PLAYER));
        if let (None, Some(a)) = (hold.first, launched(&mgr, NPC)) {
            hold.first = Some((t, d, a));
        }
        hold.closest = hold.closest.min(d);
        hold.trace.push(d);
    }
    let mut known = mgr.get_entity(NPC).unwrap().abilities.known_ability_ids();
    known.sort_unstable();
    let ranges: Vec<String> = known
        .iter()
        .filter_map(|a| mgr.ability_defs.get(a))
        .map(|d| {
            format!(
                "{} {} min={} max={} ranged={}",
                d.ability_id, d.name, d.min_range, d.max_range, d.is_ranged
            )
        })
        .collect();
    let stop = hold.trace.last().copied().unwrap();
    eprintln!(
        "NM-B13 R t={template} start={start} stop={stop:.2} closest={:.2} first={:?} ({})",
        hold.closest,
        hold.first,
        hold.first
            .map_or(String::new(), |(_, _, a)| ability_name(&mgr, a))
    );
    eprintln!(
        "NM-B13 R t={template} start={start} trace={:.2?}",
        hold.trace
    );
    eprintln!("NM-B13 R t={template} start={start} abilities={ranges:?}");
    // Back-off: the player walks to 5 m, then 1.5 m (inside the 2 m comfort range).
    for gap in [5.0_f32, 1.5] {
        let n = pos(&mgr, NPC);
        mgr.get_entity_mut(PLAYER).unwrap().position.x = n.0 - gap;
        mgr.get_entity_mut(PLAYER).unwrap().position.z = n.2;
        let _ = mgr.compute_aoi_changes();
        let mut back = Vec::new();
        for _ in 0..12 {
            step(&mut mgr, &tx, &mut rx).await;
            back.push(flat(pos(&mgr, NPC), pos(&mgr, PLAYER)));
        }
        eprintln!("NM-B13 R t={template} start={start} from{gap}m trace={back:.2?}");
        assert!(back.iter().all(|d| *d >= gap - 0.05), "closed in: {back:?}");
        if gap == 1.5 {
            let end = *back.last().unwrap();
            let want_end = if matches!(template, 24 | 1396) {
                5.0
            } else {
                1.5
            };
            assert!(
                (end - want_end).abs() < 0.05,
                "template {template} from 1.5 m ended at {end} (only 24 and 1396 step back, to 5.00)"
            );
        }
    }
    // The step is 6 m per tick: the NPC stops at the first tick inside the 30 m range.
    let want = if start < 35.0 { 24.0 } else { 28.0 };
    assert!(
        (stop - want).abs() < 0.05,
        "template {template} start {start}: stop {stop}"
    );
    Some(())
}

/// Investigation (NM-B13): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_ranged_hold_distance_per_family() {
    let pool = require_db_or_skip!();
    for start in [30.0, 40.0] {
        for template in [1395, 34, 24, 1396] {
            if ranged_row(&pool, template, start).await.is_none() {
                return;
            }
        }
    }
}

/// Stationary body: the player at 10 m then 30 m (10 AI ticks each), then in a
/// quarter circle at 10 m over 5 ticks. Per tick the position and the facing.
async fn stationary_row(pool: &sqlx::PgPool, template: i32, spawn: i32) -> Option<()> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mut mgr = arena(pool, [PIT[0] - 10.0, PIT[1]], -32.0).await?;
    place(&mut mgr, &templates[&template], PIT[0], PIT[1], true);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let home = pos(&mgr, NPC);
    let mut last = yaw_deg(&mgr);
    let yaw0 = last;
    eprintln!("NM-B13 S spawn={spawn} t={template} home={home:.2?} yaw0={last:.1}");
    let mut moved: f32 = 0.0;
    for (label, dx, dz, ticks) in [("10m", -10.0_f32, 0.0_f32, 10), ("30m", -30.0, 0.0, 10)] {
        {
            let p = &mut mgr.get_entity_mut(PLAYER).unwrap().position;
            (p.x, p.z) = (home.0 + dx, home.2 + dz);
        }
        let _ = mgr.compute_aoi_changes();
        for t in 1..=ticks {
            step(&mut mgr, &tx, &mut rx).await;
            let (p, y) = (pos(&mgr, NPC), yaw_deg(&mgr));
            moved = moved.max(flat(p, home));
            eprintln!(
                "NM-B13 S spawn={spawn} {label} tick={t} pos=({:.2},{:.2}) yaw={y:.1} turn={:.1}",
                p.0,
                p.2,
                turn_deg(last, y)
            );
            last = y;
        }
    }
    for k in 1..=5 {
        let a = (k as f32 * 18.0).to_radians();
        {
            let p = &mut mgr.get_entity_mut(PLAYER).unwrap().position;
            (p.x, p.z) = (home.0 - 10.0 * a.cos(), home.2 + 10.0 * a.sin());
        }
        let _ = mgr.compute_aoi_changes();
        step(&mut mgr, &tx, &mut rx).await;
        let (p, y) = (pos(&mgr, NPC), yaw_deg(&mgr));
        moved = moved.max(flat(p, home));
        eprintln!(
            "NM-B13 S spawn={spawn} circle tick={k} bearing={:.0} pos=({:.2},{:.2}) yaw={y:.1} turn={:.1}",
            k as f32 * 18.0,
            p.0,
            p.2,
            turn_deg(last, y)
        );
        last = y;
    }
    eprintln!("NM-B13 S spawn={spawn} max_move_from_home={moved:.2}");
    assert!(moved < 0.1, "stationary spawn {spawn} moved {moved:.2} m");
    // D29: the Twilla (template 80) is a rooted body and never turns; the Beacon ends the circle at -18 deg.
    let end = yaw_deg(&mgr);
    let want = if template == 80 { yaw0 } else { -18.0 };
    assert!(
        (end - want).abs() < 0.5,
        "template {template} ended at yaw {end}, want {want}"
    );
    Some(())
}

/// Investigation (NM-B13): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_stationary_bodies_hold_and_turn() {
    let pool = require_db_or_skip!();
    for (template, spawn) in [(80, 14344), (77, 14346)] {
        if stationary_row(&pool, template, spawn).await.is_none() {
            return;
        }
    }
}

/// The two ground points of the flying chase: the floor height on a 5 m grid
/// around the left-of-arrival area of `debug-area/terrain-survey.md`; the first
/// pair 15-25 m apart that differ by 2 m or more.
pub(super) fn uneven_pair(
    mgr: &SpaceManager,
    mesh: &cimmeria_entity::navigation::NavMesh,
    span: std::ops::RangeInclusive<f32>,
) -> Option<((f32, f32, f32), (f32, f32, f32))> {
    let mut pts = Vec::new();
    let mut x = 171.0;
    while x <= 251.0 {
        let mut z = -1002.0;
        while z <= -922.0 {
            if let Some(h) = mgr.get_navmesh_height(PLAYER, x, 8.0, z) {
                if (h - 8.0).abs() < 4.0 {
                    pts.push((x, h, z));
                }
            }
            z += 5.0;
        }
        x += 5.0;
    }
    for &a in &pts {
        for &b in &pts {
            let d = flat(a, b);
            if !(span.contains(&d) && (b.1 - a.1).abs() >= 2.0) {
                continue;
            }
            // The pair must be one connected walk: the mesh has pockets.
            let (pa, pb) = (
                cimmeria_common::Vector3::new(a.0, a.1, a.2),
                cimmeria_common::Vector3::new(b.0, b.1, b.2),
            );
            let out = mesh.find_path(&pa, &pb);
            let ok = out.status.label() == "ok";
            let end = out
                .into_waypoints()
                .and_then(|w| w.last().map(|e| e.distance_to(&pb)));
            if ok && end.is_some_and(|e| e < 2.0) {
                return Some((a, b));
            }
        }
    }
    None
}

async fn flying_row(pool: &sqlx::PgPool, template: i32, span: (f32, f32)) -> Option<()> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mesh = super::super::navmesh()?;
    let mut mgr = scene(&[])?;
    mgr.ability_defs = load_ability_defs(pool).await.expect("ability defs");
    mgr.effect_defs = load_effect_defs(pool).await.expect("effect defs");
    mgr.npc_melee_reach = load_npc_melee_reach(pool).await.expect("reach");
    add_player(&mut mgr, PLAYER, [211.0, 8.0, -962.0]);
    let Some((a, b)) = uneven_pair(&mgr, &mesh, span.0..=span.1) else {
        eprintln!("NM-B13 F t={template} span={span:?} Test blocked: no connected point pair that far apart differs by 2 m");
        return Some(());
    };
    eprintln!("NM-B13 F t={template} span={span:?} NPC start A={a:.2?} player B={b:.2?}");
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
    let mut worst: f32 = 0.0;
    for t in 1..=12 {
        step(&mut mgr, &tx, &mut rx).await;
        let p = pos(&mgr, NPC);
        let floor = mgr.get_navmesh_height(NPC, p.0, p.1, p.2);
        let off = floor.map(|f| p.1 - f);
        worst = worst.max(off.map_or(0.0, f32::abs));
        eprintln!(
            "NM-B13 F t={template} span={span:?} tick={t} pos=({:.2},{:.2},{:.2}) floor={floor:.2?} y_minus_floor={off:.2?} to_player={:.2}",
            p.0,
            p.1,
            p.2,
            flat(p, pos(&mgr, PLAYER))
        );
    }
    eprintln!("NM-B13 F t={template} span={span:?} max_abs_y_minus_floor={worst:.2}");
    // Observed: a flying body walks the navmesh floor; no hover offset exists.
    assert!(worst < 0.05, "template {template}: hover offset {worst}");
    Some(())
}

/// Investigation (NM-B13): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_flying_bodies_over_uneven_ground() {
    let pool = require_db_or_skip!();
    // 15-25 m is the packet's 20 m; 32-45 m is beyond the 30 m attack range.
    for span in [(15.0, 25.0), (32.0, 45.0)] {
        for template in [81, 1396] {
            if flying_row(&pool, template, span).await.is_none() {
                return;
            }
        }
    }
}
