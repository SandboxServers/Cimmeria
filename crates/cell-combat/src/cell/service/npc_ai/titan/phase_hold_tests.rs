//! NM-D37 tests: the damaged-phase effects last through the walk home and
//! stop at arrival, death or despawn (D-NM52).

use std::time::{Duration, Instant};

use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

use super::phase_effects::{TitanPhaseFx, RESEND_PERIOD};
use super::tests::{add_npc, world, TITAN};
use super::{Phase, TitanState};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::test_support::LogCapture;

fn leashing_titan(kit: bool) -> SpaceManager {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, kit);
    mgr.create_entity(602, "Agnos", [1.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(602).unwrap();
    p.is_player = true;
    p.player_id = Some(902);
    mgr.connect_entity(602);
    let _ = mgr.compute_aoi_changes();
    let e = mgr.get_entity_mut(TITAN).unwrap();
    e.extensions.insert(TitanState {
        phase: Phase::D,
        tasker: None,
    });
    e.extensions.insert(TitanPhaseFx {
        sent_at: Instant::now().checked_sub(RESEND_PERIOD + Duration::from_secs(1)),
    });
    // No spawn point: the leash tick resets in place, after the hold call.
    e.spawn_position = None;
    crate::cell::service::npc_ai::force_ai_state(e, AiState::Leashing);
    mgr
}

async fn leash_tick(mgr: &mut SpaceManager) -> Vec<i32> {
    let (tx, mut rx) = mpsc::channel(4096);
    crate::cell::service::npc_ai::leash::npc_ai_leash(TITAN, &tx, mgr).await;
    drop(tx);
    let mut out = Vec::new();
    while let Some(m) = rx.recv().await {
        if let CellToBaseMsg::WitnessEntityMethod {
            witness_id: 602,
            method_index,
            args,
            ..
        } = m
        {
            if method_index == crate::mercury::method_idx::ON_SEQUENCE {
                out.push(i32::from_le_bytes(args[0..4].try_into().unwrap()));
            }
        }
    }
    out
}

fn has_fx(mgr: &SpaceManager) -> bool {
    mgr.get_entity(TITAN)
        .is_some_and(|e| e.extensions.contains::<TitanPhaseFx>())
}

#[tokio::test]
async fn leashing_titan_resends_phase_effects() {
    let mut mgr = leashing_titan(true);
    assert_eq!(leash_tick(&mut mgr).await, vec![3035, 3036]);
}

#[tokio::test]
async fn leash_arrival_stops_the_effects() {
    let mut mgr = leashing_titan(true);
    let logs = LogCapture::install();
    leash_tick(&mut mgr).await;
    assert!(!has_fx(&mgr));
    assert!(logs.all().iter().any(|r| {
        r.has_field("event", "titan_phase_effects_stopped") && r.has_field("cause", "leash_reset")
    }));
}

#[tokio::test]
async fn effects_survive_while_the_walk_is_under_way() {
    let mut mgr = leashing_titan(true);
    {
        // Spawn far away with a route ending at spawn: a route home is set, so
        // the tick keeps walking and `arrive` is the only remover.
        let e = mgr.get_entity_mut(TITAN).unwrap();
        e.spawn_position = Some(cimmeria_common::Vector3::new(500.0, 0.0, 0.0));
        e.leash.walk_started_at = Some(Instant::now());
        e.nav_path
            .push_back(cimmeria_common::Vector3::new(500.0, 0.0, 0.0));
    }
    let seq = leash_tick(&mut mgr).await;
    assert_eq!(seq, vec![3035, 3036]);
    assert!(has_fx(&mgr));
}

#[tokio::test]
async fn despawn_stops_the_effects_with_cause_despawn() {
    let mut mgr = leashing_titan(true);
    let logs = LogCapture::install();
    let (tx, _rx) = mpsc::channel(4096);
    let _ = crate::cell::combat::threat::despawn_npc_releasing_combat(TITAN, "test", &tx, &mut mgr)
        .await;
    assert!(mgr.get_entity(TITAN).is_none());
    assert!(logs.all().iter().any(|r| {
        r.has_field("event", "titan_phase_effects_stopped") && r.has_field("cause", "despawn")
    }));
}

#[tokio::test]
async fn non_titan_leashing_sends_nothing() {
    let mut mgr = leashing_titan(false);
    assert!(leash_tick(&mut mgr).await.is_empty());
}

#[test]
fn forget_encounter_extensions_drops_titan_state_and_fx() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, true);
    let e = mgr.get_entity_mut(TITAN).unwrap();
    e.extensions.insert(TitanState {
        phase: Phase::D,
        tasker: None,
    });
    e.extensions.insert(TitanPhaseFx {
        sent_at: Some(Instant::now()),
    });
    crate::cell::service::npc_ai::forget_encounter_extensions(e);
    assert!(!e.extensions.contains::<TitanState>());
    assert!(!e.extensions.contains::<TitanPhaseFx>());
}
