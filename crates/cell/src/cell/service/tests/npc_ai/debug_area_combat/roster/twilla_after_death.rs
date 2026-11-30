//! NM-D12: the Twilla Tree's upper half after death. Its lower half is the
//! one-shot from server rows; its upper half only idles and turns (NY-54f).
//! Once the Tree dies, every position or direction row for the corpse that
//! reaches the player carries the frozen death pose for the 10 s after it.

use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::content::EngineEvents;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

/// One 100 ms loop pass, in `message_loop.rs` order: AoI, warmup, movement,
/// an AI tick every 20th pass (2 s), and the retry sweep.
async fn loop_pass(
    tx: &mpsc::Sender<CellToBaseMsg>,
    mgr: &mut SpaceManager,
    events: &EngineEvents<'_>,
    counter: u64,
) {
    crate::cell::service::ticks::run_aoi_tick(tx, mgr).await;
    crate::cell::abilities::warmup_tick(tx, mgr, events).await;
    crate::cell::service::ticks::npc_movement_tick(mgr);
    crate::cell::service::npc_ai::facing_tick(mgr);
    if counter.is_multiple_of(20) {
        crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, events).await;
    }
    crate::cell::service::npc_ai::npc_ai_retry_sweep(tx, mgr, events).await;
    tokio::time::sleep(std::time::Duration::from_millis(100)).await;
}

/// **Content guard (NM-D12).** A Twilla Tree (template 80, spawn 14344's
/// stationary pen) fights a player who keeps moving, is killed by that player,
/// and the player then walks around for 10 s of loop passes. Every
/// `EntityMoved` row for the corpse sent to the player must carry the death
/// pose (position and direction), and the corpse's own pose must not change.
/// Revert proof: a facing write on the corpse inside the window (for example
/// a `direction.y` set in the post-death loop) fails this by name.
#[tokio::test]
async fn live_db_twilla_upper_half_gets_no_facing_after_death() {
    let pool = require_db_or_skip!();
    let mut templates = load_spawn_templates(&pool).await.expect("templates load");
    templates
        .get_mut(&80)
        .expect("template 80 is seeded")
        .is_stationary = true;
    const NPC: u32 = 340_251;
    let (tx, mut rx) = mpsc::channel(65_536);
    let engine = ChainEngine::new();
    let events = EngineEvents(&engine);

    let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1_000_000, 1_000_000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, NPC, 80, 8.0, 0.0);
    let _ = mgr.compute_aoi_changes();

    // Combat: 4 s with the player stepping side to side at 8 m.
    let mut counter: u64 = 0;
    for n in 0..40 {
        mgr.get_entity_mut(PLAYER).unwrap().position.z = (n as f32 * 0.3).sin() * 3.0;
        loop_pass(&tx, &mut mgr, &events, counter).await;
        counter += 1;
    }
    assert_eq!(
        mgr.get_entity(NPC).unwrap().ai_state(),
        AiState::Fighting,
        "the Tree is in combat before the kill"
    );
    while rx.try_recv().is_ok() {}

    // The kill, then the pose the corpse keeps.
    assert!(
        crate::cell::abilities::resolve_death_for_test(NPC, PLAYER, &tx, &mut mgr).await,
        "the Twilla Tree must die to the player"
    );
    assert_eq!(
        mgr.get_entity(NPC).unwrap().ai_state(),
        AiState::Dead,
        "the kill leaves the Tree Dead"
    );
    while rx.try_recv().is_ok() {}
    let pose_at_death = mgr.get_entity(NPC).unwrap().position;
    let facing_at_death = mgr.get_entity(NPC).unwrap().direction;

    // 10 s of loop passes (100 at 100 ms) while the player keeps moving.
    let mut rows: Vec<(Vector3, Vector3)> = Vec::new();
    for n in 0..100 {
        mgr.get_entity_mut(PLAYER).unwrap().position.z = 3.0 * (n as f32 * 0.3).cos();
        loop_pass(&tx, &mut mgr, &events, counter).await;
        counter += 1;
        while let Ok(m) = rx.try_recv() {
            if let CellToBaseMsg::EntityMoved {
                witness_id: PLAYER,
                entity_id: NPC,
                position,
                direction,
                ..
            } = m
            {
                let facing = Vector3::new(direction[0], direction[1], direction[2]);
                let at = Vector3::new(position[0], position[1], position[2]);
                rows.push((at, facing));
            }
        }
    }

    let moved: Vec<_> = rows
        .iter()
        .filter(|(p, d)| *p != pose_at_death || *d != facing_at_death)
        .collect();
    eprintln!(
        "twilla after death: {} corpse rows to the player, {} with a new pose",
        rows.len(),
        moved.len()
    );
    assert!(
        moved.is_empty(),
        "the corpse's pose changed after death: {moved:?} (death pose {pose_at_death:?}, facing {facing_at_death:?})"
    );
    let end = mgr.get_entity(NPC).unwrap();
    assert_eq!(end.position, pose_at_death, "the corpse moved after death");
    assert_eq!(
        end.direction, facing_at_death,
        "the corpse turned after death"
    );
}
