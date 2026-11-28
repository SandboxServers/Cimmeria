//! NY-35: an NPC shows its target to its witnesses with `onTargetUpdate`,
//! on aggro, on a switch and cleared on leash.

use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

use super::{add_npc, castle_mgr, NPC, PLAYER};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// An aggressive guard at its spawn with a player 10 u out, in its AoI and
/// inside its 18 u aggro radius (the `looping_guard` shape of `leash.rs`, but
/// the proximity scan only aggroes inside `DEFAULT_AGGRO_RADIUS`).
fn aggressive_guard() -> SpaceManager {
    let mut mgr = castle_mgr();
    add_npc(&mut mgr, "Castle", [0.0; 3], Some([0.0; 3]), AiState::Idle);
    if let Some(npc) = mgr.get_entity_mut(NPC) {
        npc.aggro.override_level = Some(cimmeria_entity::cell_entity::MobAggression::Hostile);
        npc.faction = 10;
    }
    mgr.create_entity(PLAYER, "Castle", [10.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(PLAYER).unwrap();
    p.is_player = true;
    p.player_id = Some(PLAYER as i32);
    p.faction = 0;
    if let Some(h) = p.stats.get_mut(cimmeria_entity::stats::HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// One NPC AI tick with no content chains, keeping the channel so the sent
/// messages can be read back.
async fn tick(tx: &mpsc::Sender<CellToBaseMsg>, mgr: &mut SpaceManager) {
    crate::cell::service::npc_ai::npc_ai_tick(
        tx,
        mgr,
        &cimmeria_cell_world::test_fixtures::NoContentEvents,
    )
    .await;
}

/// Ticks until the guard has aggroed (Fighting), at most ten ticks.
async fn aggro(tx: &mpsc::Sender<CellToBaseMsg>, mgr: &mut SpaceManager) {
    for _ in 0..10 {
        if mgr
            .get_entity(NPC)
            .is_some_and(|e| e.ai_state() == AiState::Fighting)
        {
            return;
        }
        tick(tx, mgr).await;
    }
    panic!("the guard did not aggro within ten ticks");
}

/// The args of every `ON_TARGET_UPDATE` the NPC has sent to the player since
/// the last call, drained from the channel.
fn target_updates(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<Vec<u8>> {
    let mut out = Vec::new();
    while let Ok(msg) = rx.try_recv() {
        if let CellToBaseMsg::WitnessEntityMethod {
            witness_id: PLAYER,
            entity_id: NPC,
            method_index: crate::mercury::method_idx::ON_TARGET_UPDATE,
            args,
            ..
        } = msg
        {
            out.push(args);
        }
    }
    out
}

/// The aggro tick puts the NPC into Fighting and sends exactly one update
/// naming the player. Removing the `idle_aggro` hook fails this test.
#[tokio::test]
async fn aggro_sends_one_target_update_naming_the_player() {
    let mut mgr = aggressive_guard();
    let (tx, mut rx) = mpsc::channel(1024);
    aggro(&tx, &mut mgr).await;
    assert_eq!(
        mgr.get_entity(NPC).map(|e| e.ai_state()),
        Some(AiState::Fighting)
    );
    assert_eq!(
        target_updates(&mut rx),
        vec![(PLAYER as i32).to_le_bytes().to_vec()]
    );
}

/// The shown target is kept: ticks that keep the same target send nothing.
#[tokio::test]
async fn an_unchanged_target_sends_no_second_update() {
    let mut mgr = aggressive_guard();
    let (tx, mut rx) = mpsc::channel(1024);
    aggro(&tx, &mut mgr).await;
    assert_eq!(target_updates(&mut rx).len(), 1);
    tick(&tx, &mut mgr).await;
    tick(&tx, &mut mgr).await;
    assert!(target_updates(&mut rx).is_empty());
}

/// A leash after the aggro clears the shown target: one update with 0. The
/// NPC is walked out past its band, as `drag_out_and_leash` does. Removing
/// the `begin_leash` hook fails this test.
#[tokio::test]
async fn a_leash_clears_the_shown_target() {
    let mut mgr = aggressive_guard();
    let (tx, mut rx) = mpsc::channel(1024);
    aggro(&tx, &mut mgr).await;
    assert_eq!(target_updates(&mut rx).len(), 1);

    mgr.update_position_preserving_facing(NPC, [60.0, 0.0, 0.0], [0.0; 3]);
    mgr.update_position_preserving_facing(PLAYER, [120.0, 0.0, 0.0], [0.0; 3]);
    tick(&tx, &mut mgr).await; // Fighting -> Leashing
    tick(&tx, &mut mgr).await; // no route: snap home, Idle
    assert_eq!(target_updates(&mut rx), vec![0i32.to_le_bytes().to_vec()]);
}

/// A higher threat on the list is shown on the switch: one update naming the
/// new target to the witness. Removing the `select_target` hooks in
/// `fight_target.rs` fails this test.
#[tokio::test]
async fn a_higher_threat_target_is_shown_on_a_switch() {
    let mut mgr = aggressive_guard();
    let (tx, mut rx) = mpsc::channel(1024);
    aggro(&tx, &mut mgr).await;
    assert_eq!(target_updates(&mut rx).len(), 1);

    mgr.create_entity(102, "Castle", [10.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(102).unwrap();
    p.is_player = true;
    p.player_id = Some(102);
    p.faction = 0;
    if let Some(h) = p.stats.get_mut(cimmeria_entity::stats::HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(102);
    let _ = mgr.compute_aoi_changes();
    mgr.get_entity_mut(NPC)
        .unwrap()
        .threat_list
        .insert(102, 1000.0);

    tick(&tx, &mut mgr).await;
    assert_eq!(target_updates(&mut rx), vec![102i32.to_le_bytes().to_vec()]);
}
