//! NM-D38 (D-NM54): a respawn reuses the entity id in place, and the reused
//! id must inherit no per-encounter state. The fight's extensions (the aim
//! hold and the facing goal here) are dropped with the rest of the reset.
//!
//! Fails without the `forget_encounter_extensions` call in `npc_respawn_tick`:
//! `AimHeld` and `FacingGoal` survive the respawn.

use super::super::*;
use super::fixtures::{drain, make_mgr_with_dead_npc};
use crate::cell::service::npc_ai::{AimHeld, FacingGoal};
use cimmeria_entity::cell_entity::AiState;

#[tokio::test]
async fn respawn_clears_encounter_extensions() {
    let past = std::time::Instant::now() - std::time::Duration::from_millis(1);
    let mut mgr = make_mgr_with_dead_npc(Some(30), Some(past));
    let (tx, mut rx) = mpsc::channel(64);

    // A fight left its extensions and a threat behind on the corpse.
    let npc = mgr.get_entity_mut(50).unwrap();
    npc.extensions.insert(AimHeld(1));
    npc.extensions.insert(FacingGoal(1.0));
    npc.threat_list.insert(1, 10.0);

    npc_respawn_tick(&tx, &mut mgr).await;
    let _ = drain(&mut rx);

    let npc = mgr.get_entity(50).expect("the respawned NPC keeps its id");
    assert!(
        !npc.extensions.contains::<AimHeld>(),
        "the aim hold must not survive the respawn"
    );
    assert!(
        !npc.extensions.contains::<FacingGoal>(),
        "the facing goal must not survive the respawn"
    );
    assert!(npc.threat_list.is_empty(), "threat_list must be wiped");
    assert_eq!(npc.ai_state(), AiState::Idle, "AI state must reset to Idle");
}
