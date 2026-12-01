//! NM-A10 aim gate: an NPC facing away from its target turns first and fires
//! only once its yaw is within `NPC_AIM_TOLERANCE_RAD` of the bearing.
//! TEST ONLY / NOT TESTED LIVE. This file never calls `aim_npc_at`: the aim is
//! the thing under test.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    npc_ai_retry_sweep, settle_facing, FacingGoal, NPC_AIM_TOLERANCE_RAD,
};
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_common::Vector3;
use std::f32::consts::PI;
use tokio::sync::mpsc;

const NPC: u32 = 200;
const TARGET: u32 = 101;
/// Pistol Shot's seeded event set and its Ability_End sequence.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;

fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<CellToBaseMsg> {
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

fn npc_on_sequence(m: &CellToBaseMsg) -> bool {
    matches!(
        m,
        CellToBaseMsg::WitnessEntityMethod {
            witness_id: TARGET,
            entity_id: NPC,
            method_index: ON_SEQUENCE,
            ..
        }
    )
}

/// A Fighting NPC at the origin facing yaw 0 (due +Z) with the target player
/// 10 u due -Z: directly behind it, a half turn away.
fn facing_away_fixture() -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    mgr.create_entity(TARGET, "Castle", [0.0, 0.0, -10.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(TARGET).unwrap();
    p.is_player = true;
    p.player_id = Some(TARGET as i32);
    if let Some(h) = p.stats.get_mut(HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(TARGET);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
    npc.direction = Vector3::new(0.0, 0.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// A1: the first AI pass fires nothing and starts a turn; once the NPC has
/// turned, the retry sweep fires exactly one Source `onSequence`, and the
/// avatar update that carries the new yaw reaches the witness before it.
///
/// Revert proof: removing the `defers_now` call in `npc_ai_fight` makes the
/// first pass fire at once, so the "no onSequence" assertion fails.
#[tokio::test]
async fn npc_facing_away_turns_before_it_fires() {
    let mut mgr = facing_away_fixture();
    let (tx, mut rx) = mpsc::channel(512);
    let engine = cimmeria_content_engine::chain::ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);

    crate::cell::service::npc_ai::npc_ai_tick(&tx, &mut mgr, &events).await;

    let first = drain(&mut rx);
    assert!(
        !first.iter().any(npc_on_sequence),
        "an NPC facing away from its target must not fire yet: {first:#?}"
    );
    let npc = mgr.get_entity(NPC).unwrap();
    assert!(
        npc.extensions.get::<FacingGoal>().is_some(),
        "the deferred NPC must be turning toward its target"
    );
    assert!(npc.ai_retry_at.is_some(), "a retry must be scheduled");
    assert!(mgr.pending_ai_retries.contains(&NPC));

    // The turn finishes; the first sweep holds one more tick (NM-A10b); the AoI
    // tick sends the new yaw; the next 100 ms retry fires.
    settle_facing(&mut mgr);
    let yaw = mgr.get_entity(NPC).unwrap().direction.y;
    assert!(
        (yaw.abs() - PI).abs() <= NPC_AIM_TOLERANCE_RAD,
        "the settled NPC must face the target behind it (PI); got {yaw}"
    );
    tokio::time::sleep(std::time::Duration::from_millis(150)).await;
    npc_ai_retry_sweep(&tx, &mut mgr, &events).await;
    let held = drain(&mut rx);
    assert!(
        !held.iter().any(npc_on_sequence),
        "an in-tolerance NPC holds one more tick before firing: {held:#?}"
    );
    crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
    tokio::time::sleep(std::time::Duration::from_millis(150)).await;
    npc_ai_retry_sweep(&tx, &mut mgr, &events).await;

    let second = drain(&mut rx);
    let fired: Vec<usize> = second
        .iter()
        .enumerate()
        .filter(|(_, m)| npc_on_sequence(m))
        .map(|(i, _)| i)
        .collect();
    assert_eq!(
        fired.len(),
        1,
        "exactly one onSequence after the turn: {second:#?}"
    );
    let facing_update = second.iter().position(|m| {
        matches!(
            m,
            CellToBaseMsg::EntityMoved {
                witness_id: TARGET,
                entity_id: NPC,
                direction,
                ..
            } if (direction[1].abs() - PI).abs() <= NPC_AIM_TOLERANCE_RAD
        )
    });
    assert!(
        facing_update.is_some_and(|i| i < fired[0]),
        "the facing update must precede the Source onSequence (D-NM4): {second:#?}"
    );
}
