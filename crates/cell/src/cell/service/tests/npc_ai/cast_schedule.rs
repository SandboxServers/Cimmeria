//! NM-A15 (D-NM5): an NPC relaunches when its ability cooldown ends, not on
//! the next 2 s AI pass. A fired cast sets `ai_retry_at` to the cooldown
//! expiry; the existing retry sweep (every 100 ms AoI tick) launches it there.
//!
//! Each launch is counted as the Ability_End `onSequence` that reaches the
//! AoI witness (`WitnessEntityMethod`, method `ON_SEQUENCE`), as in
//! `attack_sequence`. CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED
//! LIVE.

use super::debug_area_combat::live_db::{fight_space, spawn};
use super::*;
use crate::cell::combat::NPC_DEFAULT_ABILITY;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{npc_ai_retry_sweep, npc_ai_tick};
use crate::cell::spawner::{load_spawn_templates, EVENT_ABILITY_END};
use crate::mercury::method_idx::ON_SEQUENCE;
use crate::test_support::require_db_or_skip;
use std::time::{Duration, Instant};
use tokio::sync::mpsc;

pub(super) const NPC: u32 = 200;
pub(super) const TARGET: u32 = 100;
/// Pistol Shot's seeded event set and its Ability_End sequence, as in
/// `attack_sequence`.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;
/// The Bull Jaffa template (`entity_templates.sql`, template 82).
const BULL_JAFFA: i32 = 82;

/// A Fighting NPC at the origin with the default ability (cooldown 1.0 s),
/// one connected player 10 u away that it has threat on, and the player in
/// the NPC's AoI so the Ability_End sequence reaches a witness.
pub(super) fn fixture() -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    seed_target_with_threat(&mut mgr, NPC, TARGET, [10.0, 0.0, 0.0]);
    mgr.connect_entity(TARGET);
    if let Some(npc) = mgr.get_entity_mut(NPC) {
        npc.abilities.add_ability(NPC_DEFAULT_ABILITY);
    }
    // NM-A10: fixture is not about aim.
    aim_npc_at(&mut mgr, NPC, TARGET);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// One AI tick (`npc_ai_tick`) or one retry sweep, then the messages sent.
pub(super) async fn run_tick(mgr: &mut SpaceManager, sweep: bool) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(512);
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    if sweep {
        npc_ai_retry_sweep(&tx, mgr, &events).await;
    } else {
        npc_ai_tick(&tx, mgr, &events).await;
    }
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

/// How many launches reached the target: one Ability_End `onSequence` each.
pub(super) fn launches(msgs: &[CellToBaseMsg]) -> usize {
    msgs.iter()
        .filter(|m| {
            matches!(
                m,
                CellToBaseMsg::WitnessEntityMethod {
                    witness_id: TARGET,
                    entity_id: NPC,
                    method_index: ON_SEQUENCE,
                    ..
                }
            )
        })
        .count()
}

/// The NPC's cooldown expiry for the default ability.
fn default_cooldown_expiry(mgr: &SpaceManager) -> Instant {
    mgr.get_entity(NPC)
        .unwrap()
        .abilities
        .ability_cooldowns()
        .find(|(id, _)| *id == NPC_DEFAULT_ABILITY)
        .map(|(_, c)| c.expires_at)
        .expect("the fired ability has a running cooldown")
}

/// After a fired cast, the NPC's wake is the cooldown expiry (within 1 ms)
/// and the NPC is in the retry set, so the sweep can launch it at expiry.
#[tokio::test]
async fn fired_cast_schedules_a_wake_at_the_cooldown_expiry() {
    let mut mgr = fixture();
    let msgs = run_tick(&mut mgr, false).await;
    assert_eq!(launches(&msgs), 1, "the first AI pass fires once");

    let expires = default_cooldown_expiry(&mgr);
    let wake = mgr.get_entity(NPC).unwrap().ai_retry_at.expect("a wake");
    let gap = if wake > expires {
        wake - expires
    } else {
        expires - wake
    };
    assert!(
        gap <= Duration::from_millis(1),
        "the wake is the cooldown expiry: wake={wake:?} expiry={expires:?}"
    );
    assert!(
        mgr.pending_ai_retries.contains(&NPC),
        "the fired NPC is in the retry set"
    );
}

/// The sweep launches the NPC once its wake is due and its cooldown has
/// expired: the Ability_End `onSequence` count goes from 1 to 2.
#[tokio::test]
async fn sweep_relaunches_when_the_cooldown_has_expired() {
    let mut mgr = fixture();
    assert_eq!(launches(&run_tick(&mut mgr, false).await), 1);

    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities.clear_ability_cooldown(NPC_DEFAULT_ABILITY);
    npc.abilities
        .start_ability_cooldown(NPC_DEFAULT_ABILITY, Duration::ZERO);
    npc.ai_retry_at = Some(Instant::now() - Duration::from_millis(10));
    mgr.pending_ai_retries.insert(NPC);

    let msgs = run_tick(&mut mgr, true).await;
    assert_eq!(
        launches(&msgs),
        1,
        "the due sweep relaunches the NPC once: {msgs:#?}"
    );
}

/// A due wake does not launch while the cooldown still runs: the sweep fires
/// nothing.
#[tokio::test]
async fn no_relaunch_before_expiry() {
    let mut mgr = fixture();
    assert_eq!(launches(&run_tick(&mut mgr, false).await), 1);

    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.ai_retry_at = Some(Instant::now() - Duration::from_millis(10));
    mgr.pending_ai_retries.insert(NPC);

    let msgs = run_tick(&mut mgr, true).await;
    assert_eq!(
        launches(&msgs),
        0,
        "the sweep must not launch a cooling ability: {msgs:#?}"
    );
}

/// Live DB: the Bull Jaffa's first cast is scheduled from its seeded cooldown.
/// The delay from the cast's start to the wake equals the cooldown of the
/// loaded `AbilityDef` (within 1 ms), so no cooldown value moved.
#[tokio::test]
async fn live_db_cast_schedule_uses_the_seeded_cooldown() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, [0.0, 0.0, 0.0]).await;
    const PLAYER: u32 = 1;
    const JAFFA: u32 = 300_000;
    // 2 m: inside the Jaffa's melee reach (`jaffa_melee_casts` fires from here).
    spawn(&mut mgr, &templates, JAFFA, BULL_JAFFA, 2.0, 0.0);
    mgr.connect_entity(PLAYER);
    crate::cell::service::npc_ai::force_ai_state(
        mgr.get_entity_mut(JAFFA).unwrap(),
        cimmeria_entity::cell_entity::AiState::Fighting,
    );
    if let Some(npc) = mgr.get_entity_mut(JAFFA) {
        npc.threat_list.insert(PLAYER, 1.0);
    }
    aim_npc_at(&mut mgr, JAFFA, PLAYER);
    let _ = mgr.compute_aoi_changes();

    let (tx, _rx) = mpsc::channel(512);
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    let before = Instant::now();
    npc_ai_tick(&tx, &mut mgr, &events).await;
    // NM-A10: the aim gate holds the first pass while the Jaffa turns; finish
    // the turn so the fixture fires in the tick it always did.
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(&tx, &mut mgr, &events)
        .await;
    let after = Instant::now();

    let npc = mgr.get_entity(JAFFA).unwrap();
    let (ability_id, expires) = npc
        .abilities
        .ability_cooldowns()
        .min_by_key(|(_, c)| c.expires_at)
        .map(|(id, c)| (id, c.expires_at))
        .expect("the Bull Jaffa fired and started a cooldown");
    let seeded = Duration::from_secs_f32(
        mgr.ability_defs
            .get(&ability_id)
            .expect("seeded AbilityDef for the fired ability")
            .cooldown,
    );
    let start = expires - seeded;
    assert!(
        start >= before && start <= after,
        "the cooldown started during the fire: start={start:?}"
    );
    let wake = npc.ai_retry_at.expect("the fired cast set a wake");
    let delay = wake.duration_since(start);
    assert!(
        delay.abs_diff(seeded) <= Duration::from_millis(1),
        "ability {ability_id}: scheduled delay {delay:?} != seeded cooldown {seeded:?}"
    );
}

/// A due wake left over from the previous cast must not shadow the new
/// schedule when the regular 2 s pass fires in the same pass as the wake.
#[tokio::test]
async fn a_spent_wake_does_not_shadow_the_new_schedule() {
    let mut mgr = fixture();
    assert_eq!(launches(&run_tick(&mut mgr, false).await), 1);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities.clear_ability_cooldown(NPC_DEFAULT_ABILITY);
    npc.ai_retry_at = Some(Instant::now() - Duration::from_millis(10));
    mgr.pending_ai_retries.insert(NPC);
    assert_eq!(
        launches(&run_tick(&mut mgr, false).await),
        1,
        "the 2 s pass fires"
    );
    assert_eq!(
        launches(&run_tick(&mut mgr, true).await),
        0,
        "the sweep holds"
    );
    let expires = default_cooldown_expiry(&mgr);
    let wake = mgr
        .get_entity(NPC)
        .unwrap()
        .ai_retry_at
        .expect("wake survives the sweep");
    let gap = if wake > expires {
        wake - expires
    } else {
        expires - wake
    };
    assert!(
        gap <= Duration::from_millis(1),
        "wake={wake:?} expiry={expires:?}"
    );
}
