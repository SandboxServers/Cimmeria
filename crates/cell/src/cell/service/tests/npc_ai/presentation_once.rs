//! NM-A27: exactly one Source `onSequence` per witness per NPC launch, ordered
//! after that witness's entity enter. No server guard asserted it; a doubled or
//! early sequence is a handoff section 4 candidate cause of "animation without
//! damage" and doubled sounds. The client side of the same question is in the
//! A26a/A26b notes under `docs/analysis/npc-combat-master/re/`.
//!
//! The model is `attack_sequence` (the real fight tick, read off the channel);
//! `facing_gate` supplies the turn-then-fire flow. CURRENT CIMMERIA
//! IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

use super::*;
use crate::cell::combat::{BSF_DEAD, NPC_DEFAULT_ABILITY};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{npc_ai_retry_sweep, npc_ai_tick, settle_facing};
use crate::cell::space_manager::ProjectileTravel;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_entity::abilities::EffectDef;
use std::collections::HashMap;
use std::f32::consts::PI;
use std::time::{Duration, Instant};
use tokio::sync::mpsc;

const NPC: u32 = 200;
const TARGET: u32 = 101;
const BYSTANDER: u32 = 102;
const LATE: u32 = 103;
const EVENT_SET: i32 = 3;
/// Sentinel ids, so a source sequence and a hit sequence cannot be confused.
const END_SEQ: i32 = 0x7000_0301;
const HIT_SEQ: i32 = 0x7000_0302;
const EFFECT: i32 = 654;
const HIT_SET: i32 = 0x7000_C0DE;
const STAFF: &str = "WP-Jaffa.WP_Staff_Plasma_4A";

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

/// The default ability as a ranged launch: Source sequence on `END_SEQ`, one
/// damage effect whose every result code (2002..2006) plays `HIT_SEQ`, so the
/// QR roll cannot change how many hit sequences a launch sends.
fn seed_launch(mgr: &mut SpaceManager) {
    seed_default_ability(mgr, 0, 30);
    let def = mgr.ability_defs.get_mut(&NPC_DEFAULT_ABILITY).unwrap();
    def.event_set_id = Some(EVENT_SET);
    def.effect_ids = vec![EFFECT];
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    mgr.effect_defs.insert(
        EFFECT,
        EffectDef {
            effect_id: EFFECT,
            script_name: Some("RangedPhysicalDamage".into()),
            event_set_id: Some(HIT_SET),
            params: [("HealthDamage", 5)]
                .into_iter()
                .map(|(k, v)| (k.to_string(), v.to_string()))
                .collect(),
            ..Default::default()
        },
    );
    for event in 2002..=2006 {
        mgr.sequence_map.insert((HIT_SET, event), HIT_SEQ);
    }
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities.add_ability(NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
}

fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>, log: &mut Vec<CellToBaseMsg>) {
    while let Ok(m) = rx.try_recv() {
        log.push(m);
    }
}

/// The sequence id of an `onSequence` to `witness` about `entity`, if `m` is one.
fn sequence_to(m: &CellToBaseMsg, witness: u32, entity: u32) -> Option<i32> {
    let args = match m {
        CellToBaseMsg::WitnessEntityMethod {
            witness_id,
            entity_id,
            method_index: ON_SEQUENCE,
            args,
            ..
        } if *witness_id == witness && *entity_id == entity => args,
        // A player's own copy of a sequence about itself.
        CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index: ON_SEQUENCE,
            args,
        } if *entity_id == witness && witness == entity => args,
        _ => return None,
    };
    Some(i32::from_le_bytes(args[0..4].try_into().unwrap()))
}

fn positions(log: &[CellToBaseMsg], witness: u32, entity: u32, seq: i32) -> Vec<usize> {
    (0..log.len())
        .filter(|&i| sequence_to(&log[i], witness, entity) == Some(seq))
        .collect()
}

fn entered(log: &[CellToBaseMsg], witness: u32, entity: u32) -> Option<usize> {
    log.iter().position(|m| {
        matches!(m, CellToBaseMsg::EnteredAoI { witness_id, entity_id, .. }
            if *witness_id == witness && *entity_id == entity)
    })
}

fn health(mgr: &SpaceManager, id: u32) -> i32 {
    mgr.get_entity(id).unwrap().stats.get(HEALTH).unwrap().cur
}

/// Case 1. The NPC faces away from two witnesses, turns, then launches once:
/// each witness gets exactly one Source `onSequence` and one target-hit
/// sequence (the hit is about the target, so the bystander sees it as a
/// witness of the target and the target gets its own copy), and each witness's
/// facing update precedes the Source sequence (D-NM4).
///
/// Revert proof: sending the Source phase twice (a Begin on the End id, or a
/// second `play_ability_sequence` in `fire`) makes a count 2; moving the AoI
/// tick after the fire makes the facing position follow the sequence.
#[tokio::test]
async fn a_ranged_launch_sends_each_witness_one_source_and_one_hit_sequence() {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_launch(&mut mgr);
    // Directly behind the NPC (yaw 0 faces +Z), so it must turn a half circle.
    add_player(&mut mgr, TARGET, [0.0, 0.0, -10.0]);
    add_player(&mut mgr, BYSTANDER, [3.0, 0.0, -10.0]);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(512);
    let engine = cimmeria_content_engine::chain::ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    let mut log = Vec::new();

    npc_ai_tick(&tx, &mut mgr, &events).await;
    drain(&mut rx, &mut log);
    assert!(
        (0..log.len()).all(|i| sequence_to(&log[i], TARGET, NPC).is_none()),
        "the first pass only starts the turn: {log:#?}"
    );
    settle_facing(&mut mgr);
    tokio::time::sleep(Duration::from_millis(150)).await;
    npc_ai_retry_sweep(&tx, &mut mgr, &events).await;
    crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
    tokio::time::sleep(Duration::from_millis(150)).await;
    npc_ai_retry_sweep(&tx, &mut mgr, &events).await;
    drain(&mut rx, &mut log);

    for witness in [TARGET, BYSTANDER] {
        let source = positions(&log, witness, NPC, END_SEQ);
        assert_eq!(
            source.len(),
            1,
            "witness {witness}: exactly one Source onSequence per launch: {log:#?}"
        );
        let facing = log.iter().position(|m| {
            matches!(m, CellToBaseMsg::EntityMoved { witness_id, entity_id: NPC, direction, .. }
                if *witness_id == witness && (direction[1].abs() - PI).abs() < 0.2)
        });
        assert!(
            facing.is_some_and(|i| i < source[0]),
            "witness {witness}: the facing update precedes the Source sequence (D-NM4): {log:#?}"
        );
    }
    // The target's own copy, and the bystander's view of the target being hit.
    assert_eq!(
        positions(&log, TARGET, TARGET, HIT_SEQ).len(),
        1,
        "{log:#?}"
    );
    assert_eq!(
        positions(&log, BYSTANDER, TARGET, HIT_SEQ).len(),
        1,
        "{log:#?}"
    );
}

/// Case 2. A player who walks into AoI while the NPC winds up is told the NPC
/// exists before it is told anything the NPC does. Revert proof: a sequence
/// fan-out that reaches a witness the enter has not reached sorts before the
/// `EnteredAoI` and fails the ordering.
#[tokio::test]
async fn a_witness_entering_mid_cast_gets_the_enter_before_any_sequence() {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_launch(&mut mgr);
    mgr.ability_defs
        .get_mut(&NPC_DEFAULT_ABILITY)
        .unwrap()
        .warmup = 0.3;
    add_player(&mut mgr, TARGET, [10.0, 0.0, 0.0]);
    add_player(&mut mgr, LATE, [0.0, 0.0, 700.0]);
    aim_npc_at(&mut mgr, NPC, TARGET);
    let _ = mgr.compute_aoi_changes();
    assert!(
        !mgr.get_witnesses_of(NPC).contains(&LATE),
        "fixture: LATE starts outside the NPC's AoI"
    );
    let (tx, mut rx) = mpsc::channel(512);
    let engine = cimmeria_content_engine::chain::ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    let mut log = Vec::new();

    npc_ai_tick(&tx, &mut mgr, &events).await;
    assert!(
        mgr.get_entity(NPC).unwrap().pending_cast.is_some(),
        "fixture: the NPC is winding up"
    );
    mgr.update_position_preserving_facing(LATE, [0.0, 0.0, 12.0], [0.0; 3]);
    crate::cell::service::ticks::run_aoi_tick(&tx, &mut mgr).await;
    tokio::time::sleep(Duration::from_millis(350)).await;
    crate::cell::abilities::warmup_tick(&tx, &mut mgr, &events).await;
    drain(&mut rx, &mut log);

    let enter = entered(&log, LATE, NPC).unwrap_or_else(|| panic!("LATE enters: {log:#?}"));
    let source = positions(&log, LATE, NPC, END_SEQ);
    assert_eq!(source.len(), 1, "LATE sees the fire exactly once: {log:#?}");
    assert!(enter < source[0], "enter before sequence: {log:#?}");
    let any_early = (0..enter).any(|i| {
        [END_SEQ, HIT_SEQ]
            .iter()
            .any(|&s| sequence_to(&log[i], LATE, NPC) == Some(s))
    });
    assert!(
        !any_early,
        "no sequence for the NPC before its enter: {log:#?}"
    );
}

/// Case 3. The NPC launches a staff bolt, then dies while it flies: no hit
/// sequence and no damage after the death (NM-A17's in-flight drop).
#[tokio::test]
#[ignore = "NM-A27 red: case 3 (dies mid-cast, no hit sequence after death); ruling owed. drop_reason in projectile_travel.rs checks caster_gone only, so a dead caster's hit still lands (same finding as NM-A28's a_hit_in_flight_when_the_caster_dies_is_dropped)"]
async fn a_caster_dying_mid_flight_sends_no_hit_sequence() {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_launch(&mut mgr);
    add_player(&mut mgr, TARGET, [10.0, 0.0, 0.0]);
    aim_npc_at(&mut mgr, NPC, TARGET);
    mgr.get_entity_mut(NPC).unwrap().components = vec![STAFF.to_string()];
    mgr.npc_combat_timing.projectile_travel.insert(
        NPC_DEFAULT_ABILITY,
        HashMap::from([(STAFF.to_string(), ProjectileTravel::Speed(10.0))]),
    );
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(512);
    let engine = cimmeria_content_engine::chain::ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    let mut log = Vec::new();

    npc_ai_tick(&tx, &mut mgr, &events).await;
    drain(&mut rx, &mut log);
    assert_eq!(
        mgr.npc_combat_timing.pending_hits.len(),
        1,
        "fixture: in flight"
    );
    assert_eq!(positions(&log, TARGET, NPC, END_SEQ).len(), 1);
    let due = mgr.npc_combat_timing.pending_hits[0].due;
    let launched = log.len();

    mgr.get_entity_mut(NPC).unwrap().state_field |= BSF_DEAD;
    crate::cell::abilities::drain_due_hits(&tx, &mut mgr, due.max(Instant::now())).await;
    drain(&mut rx, &mut log);
    assert!(
        positions(&log[launched..], TARGET, TARGET, HIT_SEQ).is_empty(),
        "no hit sequence after the caster died: {:#?}",
        &log[launched..]
    );
    assert_eq!(health(&mgr, TARGET), 100, "and no damage");
}
