//! NY-35: a respawned NPC forgets the target it last showed. Its witnesses
//! see a new entity that starts from `onTargetUpdate(0)`, so the same target
//! must be sent again on the next fight.
//!
//! Fails without the `forget_shown_target` call in `npc_respawn_tick`: the
//! NPC keeps `Some(1)` across the respawn and the same target sends nothing.

use super::super::*;
use super::fixtures::drain;
use crate::cell::combat::{BSF_DEAD, BSF_MOVEMENT_LOCK};
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick};
use crate::mercury::method_idx;
use cimmeria_cell_world::test_fixtures::NoContentEvents;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use std::time::{Duration, Instant};

/// A player (id 1) and a live NPC (id 50) three units from each other, both
/// connected, so the player is the NPC's witness.
fn live_guard() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_entity(1, "Castle", [0.0; 3], [0.0; 3]).unwrap();
    let p = mgr.get_entity_mut(1).unwrap();
    p.is_player = true;
    p.player_id = Some(100);
    if let Some(h) = p.stats.get_mut(HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.spawn_npc(50, "Castle", [3.0, 0.0, 0.0], [0.0, 1.57, 0.0])
        .unwrap();
    mgr.connect_entity(1);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// Puts the NPC into Fighting with player 1 on its threat list, then ticks.
async fn fight_player_one(tx: &mpsc::Sender<CellToBaseMsg>, mgr: &mut SpaceManager) {
    let npc = mgr.get_entity_mut(50).unwrap();
    npc.threat_list.insert(1, 10.0);
    force_ai_state(npc, AiState::Fighting);
    npc_ai_tick(tx, mgr, &NoContentEvents).await;
}

/// The args of every `ON_TARGET_UPDATE` the NPC sent to witness 1.
fn target_updates(msgs: Vec<CellToBaseMsg>) -> Vec<Vec<u8>> {
    msgs.into_iter()
        .filter_map(|m| match m {
            CellToBaseMsg::WitnessEntityMethod {
                witness_id: 1,
                entity_id: 50,
                method_index: method_idx::ON_TARGET_UPDATE,
                args,
                ..
            } => Some(args),
            _ => None,
        })
        .collect()
}

#[tokio::test]
async fn a_respawned_npc_sends_its_target_again() {
    let mut mgr = live_guard();
    let (tx, mut rx) = mpsc::channel(256);

    fight_player_one(&tx, &mut mgr).await;
    assert_eq!(
        target_updates(drain(&mut rx)),
        vec![1i32.to_le_bytes().to_vec()],
        "the first fight shows player 1"
    );

    // Dies, its respawn deadline already past.
    let npc = mgr.get_entity_mut(50).unwrap();
    npc.set_state_flag(BSF_DEAD);
    npc.set_state_flag(BSF_MOVEMENT_LOCK);
    force_ai_state(npc, AiState::Dead);
    if let Some(hp) = npc.stats.get_mut(HEALTH) {
        hp.set_current(0);
    }
    npc.respawn_secs = Some(30);
    npc.respawn_at = Some(Instant::now() - Duration::from_millis(1));
    npc_respawn_tick(&tx, &mut mgr).await;
    let _ = drain(&mut rx);

    // The respawned NPC is a new entity to player 1, which still shows 0.
    fight_player_one(&tx, &mut mgr).await;
    assert_eq!(
        target_updates(drain(&mut rx)),
        vec![1i32.to_le_bytes().to_vec()],
        "exactly one onTargetUpdate(player 1) after the respawn"
    );
}
