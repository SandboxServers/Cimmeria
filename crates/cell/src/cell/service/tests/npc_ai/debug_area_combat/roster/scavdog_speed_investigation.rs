//! NM-D45a (TEST ONLY / NOT TESTED LIVE): the ScavDog (template 76) at
//! 8.125 m/s (OWNER DECISION D-NM58, D-NM65, RECONSTRUCTED). Setup and method
//! follow `convergence_investigation.rs` (NM-B11, not edited): a flat pit floor,
//! the helpers copied here, ten movement ticks per AI tick (one AI tick is one
//! second). The rows are written to
//! `docs/analysis/npc-combat-master/worknotes/nm-d45-speed.md`.

use tokio::sync::mpsc;

use super::super::{add_player, scene, PLAYER, WORLD};
use crate::cell::content::EngineEvents;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{
    load_ability_defs, load_effect_defs, load_npc_body_radius, load_npc_melee_reach,
    load_spawn_templates, SpawnRecord,
};
use crate::test_support::require_db_or_skip;
use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

/// Centre of the flat sunken pit (as in `convergence_investigation.rs`).
pub(super) const PIT: [f32; 2] = [250.0, -725.0];
/// The ScavDog's template and the test entity id.
pub(super) const DOG_TEMPLATE: i32 = 76;
pub(super) const DOG: u32 = 340_600;
/// Effective ScavDog reach (`body_radius.rs`, `(76, 4.07, 0.46)`).
const DOG_REACH: f32 = 4.07;
/// The body stop of the ScavDog (`body_radius.rs`): the chase floor.
const BODY_STOP: f32 = 0.46;
/// AI ticks per case (one AI tick is one second: ten 100 ms movement ticks).
const AI_TICKS: u32 = 20;
/// Movement ticks per AI tick.
pub(super) const MOVES_PER_AI: u32 = 10;

/// Spawn the ScavDog `meters` out at `bearing` degrees from the player,
/// Fighting the player (as `convergence_investigation.rs::place`).
pub(super) fn place_dog(mgr: &mut SpaceManager, rec: &SpawnRecord, bearing: f32, meters: f32) {
    let p = mgr.get_entity(PLAYER).unwrap().position;
    let (s, c) = bearing.to_radians().sin_cos();
    let mut r = rec.clone();
    r.world_name = WORLD.to_string();
    (r.x, r.y, r.z) = (p.x + c * meters, p.y, p.z + s * meters);
    r.tag = Some("CIMMERIA_TEST_NM_D45A_DOG".to_string());
    mgr.spawn_npc_from_record(DOG, &r).expect("spawn");
    let e = mgr.get_entity_mut(DOG).unwrap();
    e.direction.y = (-c).atan2(-s);
    force_ai_state(e, AiState::Fighting);
    e.threat_list.insert(PLAYER, 10.0);
    let _ = mgr.compute_aoi_changes();
}

/// A flat pit scene with a tough player who stands still until moved.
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

/// The horizontal distance from the dog to the player.
pub(super) fn dog_gap(mgr: &SpaceManager) -> f32 {
    let d = mgr.get_entity(DOG).unwrap().position;
    let p = mgr.get_entity(PLAYER).unwrap().position;
    (d.x - p.x).hypot(d.z - p.z)
}

/// One AI tick, as `convergence_investigation.rs::run` does it: the dog's
/// turn is finished, its pending cast fires, and the warm-up runs.
pub(super) async fn ai_tick(
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
    mgr: &mut SpaceManager,
) {
    let engine = ChainEngine::new();
    let events = EngineEvents(&engine);
    npc_ai_tick(tx, mgr, &events).await;
    // NM-A10: finish the turn the aim gate held
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, &events).await;
    if let Some(pc) = mgr
        .get_entity_mut(DOG)
        .and_then(|e| e.pending_cast.as_mut())
    {
        pc.fire_at = std::time::Instant::now();
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;
    while rx.try_recv().is_ok() {}
}

/// Whether the dog has launched an ability (pending or on cooldown).
fn attacked(mgr: &SpaceManager) -> bool {
    let e = mgr.get_entity(DOG).unwrap();
    e.pending_cast.is_some()
        || e.abilities
            .known_ability_ids()
            .into_iter()
            .any(|a| e.abilities.is_on_cooldown(a))
}

/// Investigation (NM-D45a): a still player, the dog placed at `meters`. Records
/// the AI tick of the first attack and the final distance, then asserts the
/// dog stops inside its reach and above its body stop. Revert proof: with the
/// 0.6 speed (NULL seed) the dog closes at the same rate, so the rows differ
/// only in tick timing; a reach or stop regression fails the asserts.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn live_db_investigation_scavdog_chase_from_10_and_20_m() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    for meters in [10.0_f32, 20.0] {
        let Some(mut mgr) = pit(&pool).await else {
            return;
        };
        place_dog(&mut mgr, &templates[&DOG_TEMPLATE], 0.0, meters);
        let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
        let mut first = None;
        for step in 1..=AI_TICKS {
            for _ in 0..MOVES_PER_AI {
                crate::cell::service::ticks::npc_movement_tick(&mut mgr);
            }
            let before = dog_gap(&mgr);
            ai_tick(&tx, &mut rx, &mut mgr).await;
            if first.is_none() && attacked(&mgr) {
                first = Some((step, before));
            }
        }
        let last = dog_gap(&mgr);
        eprintln!(
            "NM-D45a chase start={meters:.1} first_attack={first:?} final_gap={last:.2} reach={DOG_REACH} stop={BODY_STOP}"
        );
        assert!(
            first.is_some(),
            "the dog never attacked from {meters} m in {AI_TICKS} ticks"
        );
        assert!(
            last <= DOG_REACH,
            "from {meters} m the dog stops at {last:.2} m, past its reach {DOG_REACH}"
        );
        assert!(
            last >= BODY_STOP,
            "from {meters} m the dog closes to {last:.2} m, inside its body stop {BODY_STOP}"
        );
    }
}

/// Investigation (NM-D45a): the player walks straight away at `speed_mps` for
/// ten seconds, from a 10 m start. Records the gap each second. Revert proof:
/// the 6.0 run and the 8.125 run differ only in the player's step, so a dog
/// speed revert changes the 8.125 gap. TEST ONLY / NOT TESTED LIVE.
async fn kite(pool: &sqlx::PgPool, speed_mps: f32) -> Option<Vec<f32>> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mut mgr = pit(pool).await?;
    place_dog(&mut mgr, &templates[&DOG_TEMPLATE], 0.0, 10.0);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let step = speed_mps * 0.1;
    let mut gaps = Vec::new();
    for second in 1..=10 {
        for _ in 0..MOVES_PER_AI {
            let d = mgr.get_entity(DOG).unwrap().position;
            let p = mgr.get_entity(PLAYER).unwrap().position;
            let (dx, dz) = (p.x - d.x, p.z - d.z);
            let len = dx.hypot(dz).max(f32::EPSILON);
            let player = mgr.get_entity_mut(PLAYER).unwrap();
            player.position.x += dx / len * step;
            player.position.z += dz / len * step;
            crate::cell::service::ticks::npc_movement_tick(&mut mgr);
        }
        ai_tick(&tx, &mut rx, &mut mgr).await;
        let gap = dog_gap(&mgr);
        eprintln!("NM-D45a kite speed={speed_mps:.3} second={second} gap={gap:.2}");
        gaps.push(gap);
    }
    Some(gaps)
}

/// Investigation (NM-D45a): at 8.125 m/s the dog keeps pace with a fleeing
/// player, so after ten seconds the gap is at least the start (10 m) less 1 m.
/// The 6.0 m/s run is recorded only: the 8.125 m/s dog stalls at a 7.00 m gap
/// against a 6.0 m/s player and then the gap opens (cause not established, see
/// the worknote UNRESOLVED), so no reach is asserted there. TEST ONLY.
#[tokio::test]
async fn live_db_investigation_scavdog_kite_at_6_and_8_125() {
    let pool = require_db_or_skip!();
    let Some(slow) = kite(&pool, 6.0).await else {
        return;
    };
    let Some(fast) = kite(&pool, 8.125).await else {
        return;
    };
    let slow_end = *slow.last().unwrap();
    let fast_end = *fast.last().unwrap();
    eprintln!("NM-D45a kite_end gap_6.0={slow_end:.2} gap_8.125={fast_end:.2}");
    assert!(
        fast_end >= 10.0 - 1.0,
        "at 8.125 m/s the gap after 10 s is {fast_end:.2}, under 9.00 m"
    );
    assert!(
        fast[4] <= 19.0,
        "at 8.125 m/s the 0.8125 dog keeps pace: gap after 5 s is {:.2}, over 19.00 m",
        fast[4]
    );
}

/// Investigation (NM-D45a): a ScavDog leash return, observed. The dog is set
/// Leashing 15 m from its spawn and walks home on the seeded `move_speed`.
/// Returns the largest horizontal step per 100 ms tick, the distance from the
/// spawn at arrival, and the final AI state.
async fn leash_home(pool: &sqlx::PgPool) -> Option<(f32, f32, AiState)> {
    let templates = load_spawn_templates(pool).await.expect("templates");
    let mut mgr = pit(pool).await?;
    place_dog(&mut mgr, &templates[&DOG_TEMPLATE], 0.0, 10.0);
    let at = mgr.get_entity(DOG).unwrap().position;
    let home_y = mgr.get_navmesh_height(DOG, at.x, at.y, at.z + 15.0)?;
    let home = Vector3::new(at.x, home_y, at.z + 15.0);
    let (tx, mut rx) = mpsc::channel::<CellToBaseMsg>(65_536);
    let e = mgr.get_entity_mut(DOG).unwrap();
    e.spawn_position = Some(home);
    e.threat_list.clear();
    force_ai_state(e, AiState::Leashing);
    let (mut max_step, mut prev) = (0.0_f32, at);
    for tick in 1..=400 {
        if mgr.get_entity(DOG).unwrap().ai_state() != AiState::Leashing {
            break;
        }
        crate::cell::service::ticks::npc_movement_tick(&mut mgr);
        let now = mgr.get_entity(DOG).unwrap().position;
        max_step = max_step.max((now.x - prev.x).hypot(now.z - prev.z));
        prev = now;
        if tick % MOVES_PER_AI == 0 {
            ai_tick(&tx, &mut rx, &mut mgr).await;
        }
    }
    let e = mgr.get_entity(DOG).unwrap();
    let overshoot = (e.position.x - home.x).hypot(e.position.z - home.z);
    Some((max_step, overshoot, e.ai_state()))
}

/// Investigation (NM-D45a): the ScavDog's seeded `move_speed` is set (0.8125 m
/// per 100 ms tick, 8.125 m/s), and the leash return it drives is observed: no
/// tick steps further than that, and the dog arrives Idle within 1.0 m of its
/// spawn. Fails with the NULL seed. TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn live_db_investigation_scavdog_leash_return_steps_below_route_end() {
    let pool = require_db_or_skip!();
    let speed: Option<f32> = sqlx::query_scalar(
        "SELECT move_speed FROM resources.entity_templates WHERE template_id = $1",
    )
    .bind(DOG_TEMPLATE)
    .fetch_one(&pool)
    .await
    .expect("ScavDog template row loads");
    let step = speed.expect("ScavDog move_speed is seeded");
    let Some((max_step, overshoot, state)) = leash_home(&pool).await else {
        return;
    };
    eprintln!(
        "NM-D45a leash step={step:.4} max_step={max_step:.4} arrival_gap={overshoot:.2} state={state:?}"
    );
    assert_eq!(state, AiState::Idle, "the dog did not arrive home in 40 s");
    assert!(
        max_step <= step + 1e-3,
        "a leash step of {max_step:.4} m is over the seeded {step:.4} m"
    );
    assert!(
        overshoot <= 1.0,
        "the dog arrives {overshoot:.2} m from its spawn, past 1.0 m"
    );
}
