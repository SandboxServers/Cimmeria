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

/// A corpse with HEALTH left (an out-of-band kill) set to Despawning is still
/// removed by the AI tick. Guards the Despawning carve-out in
/// `npc_is_incapacitated`, the `return e.ai_state() != AiState::Despawning;`
/// line. Revert: replace that line with `return true;` and the first assertion
/// fails, then the corpse stays.
#[tokio::test]
async fn corpse_with_health_left_set_despawning_is_removed() {
    let mut mgr = fixture();
    kill_out_of_band(&mut mgr).await;
    let _ = set_ai_state(
        &mut mgr,
        NPC,
        AiState::Despawning,
        AiTransitionReason::Content,
    );
    assert!(
        !npc_is_incapacitated(&mut mgr, NPC, Instant::now()),
        "a Despawning corpse is admitted so the AI tick can remove it"
    );
    tick(&mut mgr).await;
    assert!(
        mgr.get_entity(NPC).is_none(),
        "a corpse set to Despawning is removed by the AI tick"
    );
}

/// A damage-style corpse (HEALTH already 0) set to Despawning is still removed
/// by the AI tick. Guards the order in `npc_is_incapacitated`: the dead check
/// runs before the HEALTH check. Revert: restore the pre-S04b order (the
/// HEALTH check first, so a zero-HEALTH corpse is incapacitated before the
/// carve-out is reached) and the corpse is never admitted, so it stays.
#[tokio::test]
async fn zero_health_corpse_set_despawning_is_removed() {
    const ZERO: u32 = 201;
    let mut mgr = fixture();
    mgr.create_entity(ZERO, "Castle", [5.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(npc) = mgr.get_entity_mut(ZERO) {
        npc.is_player = false;
        npc.class_id = 0x04;
        if let Some(h) = npc.stats.get_mut(HEALTH) {
            h.update(0, 0, 100);
            h.clear_dirty();
        }
    }
    let health = |mgr: &crate::cell::space_manager::SpaceManager| {
        mgr.get_entity(ZERO)
            .and_then(|e| e.stats.get(HEALTH).map(|s| s.cur))
    };
    assert_eq!(
        health(&mgr),
        Some(0),
        "fixture: HEALTH is 0 before the kill"
    );
    let (tx, _rx) = mpsc::channel(256);
    assert!(
        kill_npc_out_of_band(ZERO, PLAYER, true, false, &tx, &mut mgr).await,
        "fixture: the kill applied"
    );
    assert_eq!(
        health(&mgr),
        Some(0),
        "fixture: HEALTH is still 0 after the kill"
    );
    let _ = set_ai_state(
        &mut mgr,
        ZERO,
        AiState::Despawning,
        AiTransitionReason::Content,
    );
    let dead = mgr.get_entity(ZERO).expect("the NPC").state_field & BSF_DEAD;
    assert_ne!(dead, 0, "fixture: the NPC is dead");
    tick(&mut mgr).await;
    assert!(
        mgr.get_entity(ZERO).is_none(),
        "a zero-HEALTH corpse set to Despawning is removed"
    );
}
