//! NM-S04b: a corpse (`BSF_DEAD`) gets no AI turn whatever its HEALTH.
//!
//! Bug shape: `kill_npc_out_of_band` (GM `.kill`, the DoT pulse) leaves HEALTH
//! positive on a dead NPC. `set_ai_state_on` has no dead check, so a GM
//! `.debug_follow` or a content `SetNpcAiState` moved the corpse out of
//! `AiState::Dead`, and `npc_is_incapacitated` (which only looked at HEALTH)
//! let it walk, aggro and attack. The admit filter in `npc_ai::dispatch` now
//! skips any `BSF_DEAD` NPC, except one set to Despawning so it is removed.

use super::make_ai_fixture;
use crate::cell::abilities::kill_npc_out_of_band;
use crate::cell::combat::BSF_DEAD;
use crate::cell::service::npc_ai::{
    npc_ai_tick, npc_is_incapacitated, set_ai_state, AiTransitionReason,
};
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use std::time::Instant;
use tokio::sync::mpsc;

const NPC: u32 = 200;
const PLAYER: u32 = 101;

/// Kill NPC 200 out of band with PLAYER as the attacker, the GM `.kill` shape.
async fn kill_out_of_band(mgr: &mut crate::cell::space_manager::SpaceManager) {
    let (tx, _rx) = mpsc::channel(256);
    assert!(
        kill_npc_out_of_band(NPC, PLAYER, true, false, &tx, mgr).await,
        "fixture: the out-of-band kill applied"
    );
}

/// Run one AI tick with an empty content chain.
async fn tick(mgr: &mut crate::cell::space_manager::SpaceManager) {
    let (tx, _rx) = mpsc::channel(256);
    npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
}

/// Fixture: NPC 200 at the origin, and PLAYER 101 at 20 m on the x axis.
fn fixture() -> crate::cell::space_manager::SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    mgr.create_entity(PLAYER, "Castle", [20.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(p) = mgr.get_entity_mut(PLAYER) {
        p.is_player = true;
        p.player_id = Some(PLAYER as i32);
    }
    mgr
}

/// The precondition the other tests rely on: an out-of-band kill sets
/// `BSF_DEAD` and leaves HEALTH positive. Without that the early return is not
/// what is being tested.
#[tokio::test]
async fn corpse_with_health_left_is_incapacitated() {
    let mut mgr = fixture();
    kill_out_of_band(&mut mgr).await;
    let npc = mgr.get_entity(NPC).expect("the NPC");
    assert_ne!(npc.state_field & BSF_DEAD, 0, "fixture: the NPC is dead");
    let cur = npc.stats.get(HEALTH).map(|s| s.cur).unwrap_or(0);
    assert!(cur > 0, "fixture: HEALTH is left positive, got {cur}");

    // Each state a corpse can be forced into. Revert: without the early return
    // in `npc_is_incapacitated` all four are false.
    for state in [
        AiState::Idle,
        AiState::Follow,
        AiState::Patrol,
        AiState::Fighting,
    ] {
        let _ = set_ai_state(&mut mgr, NPC, state, AiTransitionReason::GmCommand);
        assert!(
            npc_is_incapacitated(&mut mgr, NPC, Instant::now()),
            "a corpse forced to {state:?} with HEALTH > 0 must get no turn"
        );
    }
}

/// The `.debug_follow` shape: a corpse with HEALTH left is put in Follow with a
/// target 20 m away. It must not walk. Revert: the Follow handler moves it.
#[tokio::test]
async fn revived_corpse_does_not_move() {
    let mut mgr = fixture();
    kill_out_of_band(&mut mgr).await;
    let _ = set_ai_state(&mut mgr, NPC, AiState::Idle, AiTransitionReason::GmCommand);
    if let Some(npc) = mgr.get_entity_mut(NPC) {
        npc.follow_target_id = Some(PLAYER);
    }
    let _ = set_ai_state(
        &mut mgr,
        NPC,
        AiState::Follow,
        AiTransitionReason::GmCommand,
    );
    let before = mgr.get_entity(NPC).expect("the NPC").position;

    for _ in 0..3 {
        tick(&mut mgr).await;
    }

    let npc = mgr.get_entity(NPC).expect("the NPC");
    assert_eq!(npc.position, before, "a corpse does not walk");
    assert!(npc.nav_path.is_empty(), "a corpse plans no route");
}

/// A corpse set to Despawning is still removed by the AI tick, for both kill
/// shapes: an out-of-band kill with HEALTH left (NPC 200), and a damage-style
/// kill where HEALTH was already 0 (NPC 201). Revert: with `return true;` and no
/// Despawning carve-out the corpse stays, and the first assertion fails.
#[tokio::test]
async fn corpse_set_despawning_is_removed() {
    let mut mgr = fixture();
    kill_out_of_band(&mut mgr).await;
    let _ = set_ai_state(
        &mut mgr,
        NPC,
        AiState::Despawning,
        AiTransitionReason::Content,
    );
    tick(&mut mgr).await;
    assert!(
        mgr.get_entity(NPC).is_none(),
        "a corpse set to Despawning is removed by the AI tick"
    );

    let mut mgr = fixture();
    mgr.create_entity(201, "Castle", [5.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(npc) = mgr.get_entity_mut(201) {
        npc.is_player = false;
        npc.class_id = 0x04;
        if let Some(h) = npc.stats.get_mut(HEALTH) {
            h.update(0, 0, 100);
            h.clear_dirty();
        }
    }
    let (tx, _rx) = mpsc::channel(256);
    assert!(
        kill_npc_out_of_band(201, PLAYER, true, false, &tx, &mut mgr).await,
        "fixture: the second kill applied"
    );
    let _ = set_ai_state(
        &mut mgr,
        201,
        AiState::Despawning,
        AiTransitionReason::Content,
    );
    tick(&mut mgr).await;
    assert!(
        mgr.get_entity(201).is_none(),
        "a damage-style corpse set to Despawning is removed"
    );
}
