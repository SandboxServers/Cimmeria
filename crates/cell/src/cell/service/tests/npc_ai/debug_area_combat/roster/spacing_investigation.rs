//! NY-54e (TEST ONLY / NOT TESTED LIVE): where a chasing melee creature stops
//! and where its first strike launches, on the real Ihpet pit mesh, for the
//! three creatures Lomiada reports intersecting the player (Carnosaur 71,
//! Lenny 73, Rhinolion 75), plus the Titan (79, reach 7.2 m) and the
//! stationary Twilla Tree (80). Investigation tests: they pin what the code
//! does today and change no runtime code. The cause classes and the shape of
//! the fix (NY-54l) are in
//! `docs/analysis/npc-combat-v1-2/worknotes/ny-54e-spacing.md`.
//!
//! Method: the player stands still on the flat pit floor, the NPC starts
//! 15 m away, Fighting. Each step is ten movement ticks (one AI cadence of
//! `move_speed` steps) and then one AI tick; a launch is a pending cast or a
//! cooldown on a known ability right after the AI tick.

use std::collections::HashMap;

use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::super::{add_player, scene, PLAYER, WORLD};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_body_radius, load_npc_melee_reach,
    load_spawn_templates, SpawnRecord,
};
use crate::test_support::require_db_or_skip;

/// Centre of the flat sunken pit (`debug-area-map-survey`: 60 m wide).
const PIT: [f32; 2] = [250.0, -725.0];
const NPC: u32 = 340_540;

/// What one chase showed.
#[derive(Debug, Default)]
struct Chase {
    /// Centre-to-centre distance when the nav path last emptied, 0 if never.
    stop: f32,
    /// `(ability, distance before the AI tick, step)` of the first launch.
    first: Option<(i32, f32, u32)>,
    /// Distance after three further steps.
    after: f32,
    /// Every ability launched across the run.
    launched: Vec<i32>,
}

pub(super) fn dist(mgr: &SpaceManager) -> f32 {
    let (a, b) = (
        mgr.get_entity(NPC).unwrap().position,
        mgr.get_entity(PLAYER).unwrap().position,
    );
    (a.x - b.x).hypot(a.z - b.z)
}

/// A scene on the pit with a still, tough player and the seeded defs.
pub(super) async fn pit(pool: &sqlx::PgPool) -> Option<SpaceManager> {
    let mut mgr = scene(&[])?;
    mgr.ability_defs = load_ability_defs(pool).await.expect("ability defs");
    mgr.effect_defs = load_effect_defs(pool).await.expect("effect defs");
    mgr.npc_melee_reach = load_npc_melee_reach(pool).await.expect("reach");
    mgr.npc_body_radius = load_npc_body_radius(pool).await.expect("body radius");
    add_player(&mut mgr, PLAYER, [PIT[0], -32.0, PIT[1]]);
    let y = mgr
        .get_navmesh_height(PLAYER, PIT[0], -32.0, PIT[1])
        .expect("the pit has mesh under it");
    let p = mgr.get_entity_mut(PLAYER).unwrap();
    p.position.y = y;
    p.stats
        .get_mut(HEALTH)
        .unwrap()
        .update(0, 1_000_000, 1_000_000);
    Some(mgr)
}

/// Spawn the template `meters` east of the player, Fighting with it.
pub(super) fn place(mgr: &mut SpaceManager, rec: &SpawnRecord, meters: f32) {
    let p = mgr.get_entity(PLAYER).unwrap().position;
    let mut r = rec.clone();
    r.world_name = WORLD.to_string();
    (r.x, r.y, r.z) = (p.x + meters, p.y, p.z);
    r.tag = Some(format!("CIMMERIA_TEST_NY54E_{}", r.template_id));
    // NM-T06a: a walking NPC spawns facing the player, so the approach needs no pre-turn hold; a stationary body keeps its spawn yaw
    let face = (p.x - r.x).atan2(p.z - r.z);
    mgr.spawn_npc_from_record(NPC, &r).expect("spawn");
    let e = mgr.get_entity_mut(NPC).unwrap();
    if !r.is_stationary {
        e.direction.y = face;
    }
    crate::cell::service::npc_ai::force_ai_state(e, AiState::Fighting);
    e.threat_list.insert(PLAYER, 10.0);
    let _ = mgr.compute_aoi_changes();
}

/// The ability the NPC launched in the AI tick that just ran, if any.
fn launched(mgr: &SpaceManager) -> Option<i32> {
    let e = mgr.get_entity(NPC).unwrap();
    if let Some(pc) = e.pending_cast.as_ref() {
        return Some(pc.ability_id);
    }
    let mut ids = e.abilities.known_ability_ids();
    ids.sort_unstable();
    ids.into_iter().find(|&a| e.abilities.is_on_cooldown(a))
}

/// One AI tick, then fire any warmup at once and clear cooldowns (the
/// `live_db::pass` shape). Returns the ability launched in it.
async fn ai_step(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Option<i32> {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    // NM-A10: finish the turn the aim gate held
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, &events).await;
    let got = launched(mgr);
    if let Some(pc) = mgr
        .get_entity_mut(NPC)
        .and_then(|e| e.pending_cast.as_mut())
    {
        pc.fire_at = std::time::Instant::now();
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;
    if let Some(e) = mgr.get_entity_mut(NPC) {
        e.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
            &e.abilities.known_ability_ids(),
        );
    }
    while rx.try_recv().is_ok() {}
    got
}

/// Chase for up to 40 steps; stop three steps after the first launch.
async fn chase(mgr: &mut SpaceManager) -> Chase {
    let mut c = Chase::default();
    let (tx, mut rx) = mpsc::channel(65_536);
    let mut had_path = false;
    let mut after_left = None;
    for step in 1..=40u32 {
        for _ in 0..10 {
            crate::cell::service::ticks::npc_movement_tick(mgr);
            let empty = mgr.get_entity(NPC).unwrap().nav_path.is_empty();
            if had_path && empty {
                c.stop = dist(mgr);
            }
            had_path = !empty;
        }
        let before = dist(mgr);
        if let Some(a) = ai_step(mgr, &tx, &mut rx).await {
            c.launched.push(a);
            if c.first.is_none() {
                c.first = Some((a, before, step));
                after_left = Some(3);
            }
        }
        if let Some(n) = after_left.as_mut() {
            if *n == 0 {
                break;
            }
            *n -= 1;
        }
    }
    c.after = dist(mgr);
    c
}

/// Templates 71, 73, 75 (Carnosaur, Lenny, Rhinolion) start 15 m off a still
/// player: where the chase stops and where the first strike launches.
///
/// Investigation (NY-54e): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_spacing_chase_stop_and_first_strike() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for (template, label) in [(71, "Carnosaur"), (73, "Lenny"), (75, "Rhinolion")] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place(&mut mgr, &templates[&template], 15.0);
        let c = chase(&mut mgr).await;
        eprintln!("NY54E {label} ({template}): {c:?}");
        let (ability, at, _) = c
            .first
            .unwrap_or_else(|| panic!("{label} never launched: {c:?}"));
        // NM-B04: the step-3 sample, 3.0 m out, is inside each reach (6.06, 3.69,
        // 7.77 m), so the chase stops and strikes there, farther out than its body stop.
        assert!((c.stop - 3.0).abs() < 0.05, "{label} stops at {}", c.stop);
        assert!((at - 3.0).abs() < 0.05, "{label} launched at {at}");
        assert!(
            (c.after - 3.0).abs() < 0.05,
            "{label} drifted to {}",
            c.after
        );
        let want = if template == 71 { 983 } else { 1433 };
        assert_eq!(ability, want, "{label} first ability");
    }
}

/// Titan 79 (reach 7.2 m): does 3500 launch from where it stops?
///
/// Investigation (NY-54e): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_spacing_titan_launch_from_stop() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&79], 15.0);
    let c = chase(&mut mgr).await;
    eprintln!("NY54E Titan (79): {c:?}");
    // From 15 m the Titan never chases: a ranged ability (3501) reaches, so
    // it launches in place and 3500 (melee) is never chosen.
    let (a, at, _) = c.first.expect("the Titan launches");
    assert_eq!(a, 3501, "{c:?}");
    assert!((at - 15.0).abs() < 0.05, "{c:?}");
    assert!(!c.launched.contains(&3500), "{c:?}");
}

/// NM-T06a (D-NM55): Carnosaur 71 starts 15 m off a still player, facing
/// directly away. It must turn in place (the pre-turn hold), then chase and
/// strike. The live-DB guard for the hold: a hold that never releases means
/// no launch, and no hold at all means a launch on step 3 (the facing pin).
///
/// Investigation (NM-T06a): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_spacing_chase_from_facing_away() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let Some(mut mgr) = pit(&pool).await else {
        return;
    };
    place(&mut mgr, &templates[&71], 15.0);
    // Face directly away from the player: a half turn off the first leg.
    mgr.get_entity_mut(NPC).unwrap().direction.y += std::f32::consts::PI;
    let c = chase(&mut mgr).await;
    eprintln!("NY54E Carnosaur (71) facing away: {c:?}");
    let (ability, at, step) = c
        .first
        .unwrap_or_else(|| panic!("never launched (the hold never released?): {c:?}"));
    assert_eq!(ability, 983, "{c:?}");
    // Facing the player it launches on step 3 (`..._chase_stop_and_first_strike`).
    // The hold costs ceil((PI - 35 deg) / cap step) = 14 movement ticks, so the
    // launch moves to step 4 or later.
    assert!((4..=6).contains(&step), "launch step {step}: {c:?}");
    // The stop depends on the cadence phase (NM-B11 FU-1). NM-B04: the body stop
    // is 1.67 m and the reach 6.06 m; the measured 5.40 m lies between them.
    assert!((1.62..=6.11).contains(&at), "launched at {at}: {c:?}");
}

/// Titan 79 at 7.0 m (inside its 7.2 m reach) and 8.0 m (outside it): which
/// ability launches, and does the Titan hold its spot?
///
/// Investigation (NY-54e): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_spacing_titan_inside_and_outside_reach() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for (meters, want) in [(7.0f32, 3500), (8.0, 3501)] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place(&mut mgr, &templates[&79], meters);
        let (tx, mut rx) = mpsc::channel(65_536);
        let mut launches = Vec::new();
        for _ in 0..4 {
            launches.push(ai_step(&mut mgr, &tx, &mut rx).await);
        }
        eprintln!("NY54E Titan (79) at {meters} m launches: {launches:?}");
        assert!((dist(&mgr) - meters).abs() < 0.1, "moved to {}", dist(&mgr));
        assert!(
            launches.iter().all(|a| *a == Some(want)),
            "{meters} m: {launches:?}"
        );
    }
}

/// Twilla 80 (stationary): from 2, 3, 5 and 8 m, which of 1433 and 1216
/// launches; does 1433 ever?
///
/// Investigation (NY-54e): pins current behaviour; TEST ONLY, not a fix.
#[tokio::test]
async fn live_db_investigation_spacing_twilla_selection_by_distance() {
    let pool = require_db_or_skip!();
    let mut templates = load_spawn_templates(&pool).await.expect("templates");
    templates.get_mut(&80).expect("80").is_stationary = true;
    let mut seen: HashMap<u32, Vec<i32>> = HashMap::new();
    for meters in [2u32, 3, 5, 8] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place(&mut mgr, &templates[&80], meters as f32);
        let (tx, mut rx) = mpsc::channel(65_536);
        for _ in 0..4 {
            if let Some(a) = ai_step(&mut mgr, &tx, &mut rx).await {
                seen.entry(meters).or_default().push(a);
            }
        }
        let held = dist(&mgr);
        assert!((held - meters as f32).abs() < 0.1, "stationary at {held}");
    }
    eprintln!("NY54E Twilla (80) launches by distance: {seen:?}");
    // 1433 (melee) inside 3 m, 1216 (ranged) from 5 m; both 2 m and 3 m
    // pick 1433, so the melee strike is reachable.
    for (m, want) in [(2, 1433), (3, 1433), (5, 1216), (8, 1216)] {
        assert!(seen[&m].iter().all(|&a| a == want), "{m} m: {:?}", seen[&m]);
    }
}
