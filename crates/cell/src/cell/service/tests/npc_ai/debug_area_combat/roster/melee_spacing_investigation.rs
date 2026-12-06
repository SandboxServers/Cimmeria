//! NM-B05 (TEST ONLY / NOT TESTED LIVE): where a chasing melee NPC stops, for
//! the seven roster bodies the packet names (AMBRat 74, Carnosaur 71, Rhinolion
//! 75, Lenny 73, Bull Jaffa 82, Firearm human 1395, SGC Jaffa 34). Setup
//! and method are those of NY-54e (`spacing_investigation.rs`, which this file
//! does not edit): a still player on the flat pit floor, the NPC 15 m away,
//! Fighting, ten movement ticks per AI tick. Investigation tests: they pin what
//! the code does today and change no runtime code. The rows are written to
//! `docs/analysis/npc-combat-master/worknotes/nm-b05-spacing.md`.
//!
//! Per row: the melee reach (`npc_melee_reach`, else `NPC_MELEE_RANGE`), the
//! stop distance observed (centre to centre), the first launch and its distance,
//! and `stop_distance` (`chase/policy.rs`, private to cell-combat) recomputed
//! from the first launch's raw def `min_range` and `max_range`. The raw max is
//! not the live input: the live max is `effective_max_range` (`ability_select.rs`,
//! private), so the formula column is a reference, not the stop. The NM-B03
//! radius column is pending NM-B03 and is not in this file.
//! Since NM-B04 the live chase goal is `body_stop_distance` (the body radius
//! plus 0.25 m, `chase/policy.rs`); the formula column leaves the body out.

use tokio::sync::mpsc;

use super::super::{add_player, scene, PLAYER, WORLD};
use crate::cell::combat::NPC_MELEE_RANGE;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_body_radius, load_npc_melee_reach,
    load_spawn_templates, SpawnRecord,
};
use crate::test_support::require_db_or_skip;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

/// Centre of the flat sunken pit (`debug-area-map-survey`: 60 m wide).
const PIT: [f32; 2] = [250.0, -725.0];
const NPC: u32 = 340_541;
/// `chase/policy.rs` `COMBINED_RADII`, mirrored for the `stop_distance` column.
const COMBINED_RADII: f32 = 1.0;

/// The seven bodies, `(template_id, name)`, in packet order.
const BODIES: [(i32, &str); 7] = [
    (82, "Bull_Jaffa"),
    (71, "Carnosaur"),
    (73, "Lenny"),
    (74, "AMBRat"),
    (75, "Rhinolion"),
    (1395, "Firearm_Human"),
    (34, "SGC_Jaffa"),
];

/// What one chase showed.
#[derive(Debug, Default)]
struct Chase {
    /// Centre-to-centre distance when the nav path last emptied, 0 if never.
    stop: f32,
    /// `(ability, distance before the AI tick, step)` of the first launch.
    first: Option<(i32, f32, u32)>,
    /// Every ability launched across the run.
    launched: Vec<i32>,
}

/// One roster body's row.
#[derive(Debug)]
struct Row {
    template: i32,
    name: &'static str,
    reach: f32,
    chase: Chase,
    min_range: f32,
    max_range: f32,
    formula: f32,
}

/// `chase/policy.rs` `stop_distance`, copied: its module is private to cell-combat.
fn stop_distance(min_range: f32, max_range: f32) -> f32 {
    let stop = min_range.max(COMBINED_RADII);
    if max_range >= COMBINED_RADII {
        stop.min(max_range)
    } else {
        stop
    }
}

fn dist(mgr: &SpaceManager) -> f32 {
    let (a, b) = (
        mgr.get_entity(NPC).unwrap().position,
        mgr.get_entity(PLAYER).unwrap().position,
    );
    (a.x - b.x).hypot(a.z - b.z)
}

/// A scene on the pit with a still, tough player and the seeded defs.
async fn pit(pool: &sqlx::PgPool) -> Option<SpaceManager> {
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
fn place(mgr: &mut SpaceManager, rec: &SpawnRecord, meters: f32) {
    let p = mgr.get_entity(PLAYER).unwrap().position;
    let mut r = rec.clone();
    r.world_name = WORLD.to_string();
    (r.x, r.y, r.z) = (p.x + meters, p.y, p.z);
    r.tag = Some(format!("CIMMERIA_TEST_NM_B05_{}", r.template_id));
    // NM-T06a: spawn facing the player, so the approach needs no pre-turn hold
    let face = (p.x - r.x).atan2(p.z - r.z);
    mgr.spawn_npc_from_record(NPC, &r).expect("spawn");
    let e = mgr.get_entity_mut(NPC).unwrap();
    e.direction.y = face;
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
    c
}

/// Investigation (NM-B05): pins current behaviour; TEST ONLY, not a fix.
///
/// The seven roster bodies start 15 m off a still player: one row each.
#[tokio::test]
async fn live_db_investigation_melee_stop_per_roster_body() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut rows = Vec::new();
    for (template, name) in BODIES {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        let reach = mgr
            .npc_melee_reach
            .get(&template)
            .copied()
            .unwrap_or(NPC_MELEE_RANGE);
        place(&mut mgr, &templates[&template], 15.0);
        let run = chase(&mut mgr).await;
        let (min_range, max_range) = run
            .first
            .and_then(|(a, _, _)| mgr.ability_defs.get(&a))
            .map_or((0.0, 0.0), |d| (d.min_range, d.max_range));
        let row = Row {
            template,
            name,
            reach,
            min_range,
            max_range,
            formula: stop_distance(min_range, max_range),
            chase: run,
        };
        eprintln!(
            "NM-B05 row template={} name={} reach={:.2} stop={:.2} first={:?} \
             min={:.2} max={:.2} formula={:.2} launched={:?}",
            row.template,
            row.name,
            row.reach,
            row.chase.stop,
            row.chase.first,
            row.min_range,
            row.max_range,
            row.formula,
            row.chase.launched,
        );
        rows.push(row);
    }
    assert_eq!(rows.len(), BODIES.len(), "seven rows");
    // The five melee bodies stop and strike at 3.00 m, the step-3 sample of the
    // approach: inside each reach (82 3.0, 71 6.06, 73 3.69, 74 3.38, 75 7.77 m;
    // NM-B04) and farther out than each body stop. The two bodies whose ranged
    // ability reaches 15 m never chase: they stand, and fire from 15 m.
    let pinned = [
        (82, 733),
        (71, 983),
        (73, 1433),
        (74, 983),
        (75, 1433),
        (1395, 559),
        (34, 584),
    ];
    for (template, ability) in pinned {
        let row = rows.iter().find(|r| r.template == template).expect("row");
        let (_, at, _) = row
            .chase
            .first
            .unwrap_or_else(|| panic!("{} ({template}) never launched", row.name));
        assert_eq!(row.chase.launched[0], ability, "{} first ability", row.name);
        if template == 1395 || template == 34 {
            assert!(row.chase.stop == 0.0, "{} never chases", row.name);
            assert!((at - 15.0).abs() < 0.05, "{} fires at {at}", row.name);
        } else {
            assert!((row.chase.stop - 3.0).abs() < 0.05, "{} stop", row.name);
            assert!((at - 3.0).abs() < 0.05, "{} strikes at {at}", row.name);
        }
    }
}
