//! The NPC aggro cue (NM-S03b, D-NM57): one `onSequence` to the witnesses
//! when an NPC enters combat, for a template with a row in
//! `resources.npc_aggro_presentation`. TEST ONLY / NOT TESTED LIVE: the
//! table ships with no rows until NM-S03c, and the cue row is STRONGLY
//! INFERRED from the S03a donor record, not observed in the game.
//!
//! The fixture is a copy of `combat_stance.rs`'s (its helpers are private),
//! with sentinel ids for the template, event set, event and sequence.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::NpcAggroPresentation;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::{ON_SEQUENCE, ON_STATE_FIELD_UPDATE};
use std::collections::HashMap;
use tokio::sync::mpsc;

const NPC: u32 = 200;
const TARGET: u32 = 101;
const TARGET_TWO: u32 = 102;
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;
const IN_COMBAT: u32 = 1 << 3;

/// Sentinel ids for the aggro pair (`0x7000_0000..0x8000_0000`).
const TEMPLATE: i32 = 0x7000_0310;
const CUE_SET: i32 = 0x7000_0311;
const CUE_EVENT: i32 = 0x7000_0312;
const CUE_SEQ: i32 = 0x7000_0313;

fn add_player(mgr: &mut SpaceManager, id: u32, pos: [f32; 3]) {
    mgr.create_entity(id, "Castle", pos, [0.0; 3]).unwrap();
    let p = mgr.get_entity_mut(id).unwrap();
    p.is_player = true;
    p.player_id = Some(id as i32);
    if let Some(h) = p.stats.get_mut(HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(id);
}

/// A Fighting NPC with Pistol Shot, one player 10 u away who is its target
/// and its only witness. The NPC carries `TEMPLATE`; no aggro row is loaded.
fn fixture() -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    add_player(&mut mgr, TARGET, [10.0, 0.0, 0.0]);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
    npc.template_id = Some(TEMPLATE);
    // NM-A10: fixture is not about aim.
    aim_npc_at(&mut mgr, NPC, TARGET);
    let _ = mgr.compute_aoi_changes();
    assert_eq!(mgr.get_witnesses_of(NPC), vec![TARGET]);
    mgr
}

/// Load the one aggro row the way startup does: `TEMPLATE -> (CUE_SET, CUE_EVENT)`
/// and the cooked sequence for that pair.
fn load_aggro_row(mgr: &mut SpaceManager) {
    let row = HashMap::from([(TEMPLATE, (CUE_SET, CUE_EVENT))]);
    mgr.resources.insert(NpcAggroPresentation(row));
    mgr.sequence_map.insert((CUE_SET, CUE_EVENT), CUE_SEQ);
}

async fn tick(mgr: &mut SpaceManager) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(512);
    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

/// `(witness, method_index, args)` of each NPC method sent to a witness, in order.
fn npc_methods(msgs: &[CellToBaseMsg]) -> Vec<(u32, u16, Vec<u8>)> {
    msgs.iter()
        .filter_map(|m| match m {
            CellToBaseMsg::WitnessEntityMethod {
                witness_id,
                entity_id: NPC,
                method_index,
                args,
                ..
            } => Some((*witness_id, *method_index, args.clone())),
            _ => None,
        })
        .collect()
}

/// Witness `onSequence` messages for the aggro cue (first 4 bytes `CUE_SEQ`).
fn cue_count(msgs: &[CellToBaseMsg]) -> usize {
    npc_methods(msgs)
        .iter()
        .filter(|(_, i, a)| *i == ON_SEQUENCE && a.starts_with(&CUE_SEQ.to_le_bytes()))
        .count()
}

fn stance_count(msgs: &[CellToBaseMsg]) -> usize {
    npc_methods(msgs)
        .iter()
        .filter(|(_, i, _)| *i == ON_STATE_FIELD_UPDATE)
        .count()
}

/// The first Fighting tick sends the cue exactly once, after the stance
/// update. **Revert proof:** without the `send_aggro_presentation` call in
/// `sync_combat_stance` the count is 0 and this fails.
#[tokio::test]
async fn fires_once_on_entering_combat() {
    let mut mgr = fixture();
    load_aggro_row(&mut mgr);

    let msgs = tick(&mut mgr).await;

    let sent = npc_methods(&msgs);
    let stance = sent
        .iter()
        .position(|(_, i, _)| *i == ON_STATE_FIELD_UPDATE)
        .unwrap_or_else(|| panic!("no onStateFieldUpdate: {sent:?}"));
    let cue = sent
        .iter()
        .position(|(_, i, a)| *i == ON_SEQUENCE && a.starts_with(&CUE_SEQ.to_le_bytes()))
        .unwrap_or_else(|| panic!("no aggro cue reached a witness: {sent:?}"));
    assert!(stance < cue, "the cue follows the stance: {sent:?}");
    assert_eq!(cue_count(&msgs), 1, "exactly one cue: {sent:?}");
}

/// The cue is not repeated on the following Fighting ticks.
#[tokio::test]
async fn never_repeats_per_tick() {
    let mut mgr = fixture();
    load_aggro_row(&mut mgr);
    let first = tick(&mut mgr).await;
    assert_eq!(cue_count(&first), 1);

    let mut later = 0;
    for _ in 0..10 {
        later += cue_count(&tick(&mut mgr).await);
    }
    assert_eq!(later, 0, "no cue on the ten later ticks");
}

/// Switching the threat to a second player mid-fight does not re-send the cue.
#[tokio::test]
async fn not_on_a_target_change() {
    let mut mgr = fixture();
    load_aggro_row(&mut mgr);
    assert_eq!(cue_count(&tick(&mut mgr).await), 1);

    add_player(&mut mgr, TARGET_TWO, [12.0, 0.0, 0.0]);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.threat_list.remove(&TARGET);
    npc.threat_list.insert(TARGET_TWO, 20.0);

    let msgs = tick(&mut mgr).await;
    assert_eq!(cue_count(&msgs), 0, "no cue on a target change: {msgs:#?}");
}

/// Leaving combat and re-entering it sends the cue again.
#[tokio::test]
async fn resets_when_combat_ends() {
    let mut mgr = fixture();
    load_aggro_row(&mut mgr);
    assert_eq!(cue_count(&tick(&mut mgr).await), 1);

    // The surrender path, as in `combat_stance.rs`: the clear is announced.
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.threat_list.clear();
    crate::cell::service::npc_ai::force_ai_state(npc, AiState::Submit);
    let left = tick(&mut mgr).await;
    assert_eq!(cue_count(&left), 0, "no cue when the fight ends");
    assert!(
        stance_count(&left) >= 1,
        "the clear is announced: {left:#?}"
    );

    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.threat_list.insert(TARGET, 10.0);
    crate::cell::service::npc_ai::force_ai_state(npc, AiState::Fighting);
    assert_eq!(
        cue_count(&tick(&mut mgr).await),
        1,
        "a second cue on re-entry"
    );
}

/// An NPC already announced in combat gets no cue when its template gains a
/// row mid-fight. The stance is told and the bit is set, so nothing is
/// announced. The one-shot edge is the stance, not the row.
#[tokio::test]
async fn already_in_combat_sends_nothing() {
    let mut mgr = fixture();
    // No row yet: the first announcement goes out with no cue.
    let first = tick(&mut mgr).await;
    assert_eq!(cue_count(&first), 0);
    assert_ne!(
        mgr.get_entity(NPC).unwrap().state_field & IN_COMBAT,
        0,
        "the NPC is announced in combat"
    );

    load_aggro_row(&mut mgr);
    let second = tick(&mut mgr).await;
    assert_eq!(cue_count(&second), 0, "already announced: {second:#?}");
    assert_eq!(stance_count(&second), 0, "no stance re-send either");
}

/// A template with no row gets no cue, and the stance update still goes out.
#[tokio::test]
async fn no_row_no_cue() {
    let mut mgr = fixture();
    let msgs = tick(&mut mgr).await;

    assert_eq!(cue_count(&msgs), 0, "no row, no cue: {msgs:#?}");
    assert_eq!(stance_count(&msgs), 1, "the stance update is still sent");
}
