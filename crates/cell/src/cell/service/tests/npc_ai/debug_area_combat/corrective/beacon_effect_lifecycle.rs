//! NM-A05 (NF-03): what outlives the Straegis Beacon's pulse. Ability 3510 applies
//! effect 9180 (`HealthDamage` 16, `FocusDamage` 80). Effect 9180 has `pulse_count`
//! 1 and `pulse_duration` 0, so the server registers no pulsing instance for it
//! (`cell-combat/src/cell/effects/pulsing/`): the damage lands once, on the cast.
//! Any repeat comes from the Beacon's own AI cast loop, not from a lingering effect.
//!
//! Investigation only: each test pins today's behaviour after one event and changes
//! no runtime code. Cases 4, 5 and 7 are not covered here (see the worknote).

use std::collections::HashMap;

use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::{FOCUS, HEALTH};
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::{load_spawn_templates, SpawnRecord};
use crate::test_support::require_db_or_skip;

/// The Straegis Beacon's template (set 386, ability 3510).
const BEACON: i32 = 77;
/// The NPC id the Beacon spawns as in these tests.
const NPC: u32 = 340_316;
/// Effect 9180, the Beacon Pulse Damage effect applied by ability 3510.
const PULSE_EFFECT: i32 = 9180;
/// AI passes observed after each event.
const STEPS: usize = 4;

/// What one event left behind, read over `STEPS` AI passes.
#[derive(Debug)]
struct Left {
    /// Pulsing instances of effect 9180 still registered on the player.
    pulses_on_player: usize,
    /// Whether the Beacon still holds a pending cast.
    beacon_casting: bool,
    /// Health plus Focus the player lost over the passes.
    lost: i32,
    /// Names of the messages sent over the passes, one per message.
    sent: Vec<String>,
}

/// The Beacon in the fight space, watched by the player at the origin.
async fn open(pool: &sqlx::PgPool) -> (SpaceManager, HashMap<i32, SpawnRecord>) {
    let mut templates = load_spawn_templates(pool).await.expect("templates load");
    templates
        .get_mut(&BEACON)
        .expect("template 77 is seeded")
        .is_stationary = true;
    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, NPC, BEACON, 8.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    (mgr, templates)
}

/// The name of a message: its `Debug` variant, without fields.
fn variant(m: &CellToBaseMsg) -> String {
    format!("{m:?}")
        .chars()
        .take_while(|c| c.is_alphanumeric() || *c == '_')
        .collect()
}

/// Health plus Focus of the player.
fn pools(mgr: &SpaceManager) -> i32 {
    let p = mgr.get_entity(PLAYER).expect("player");
    p.stats.get(HEALTH).expect("health").cur + p.stats.get(FOCUS).expect("focus").cur
}

/// One AI pass as `pass` in `live_db.rs` runs it, but it keeps the messages sent.
async fn step(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
    sent: &mut Vec<String>,
) {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    if let Some(pc) = mgr
        .get_entity_mut(NPC)
        .and_then(|e| e.pending_cast.as_mut())
    {
        pc.fire_at = std::time::Instant::now();
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;
    if let Some(e) = mgr.get_entity_mut(NPC) {
        e.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
            &e.abilities.known_ability_ids(),
        );
    }
    while let Ok(m) = rx.try_recv() {
        sent.push(variant(&m));
    }
}

/// Runs the first pulse: passes until the player has lost Health or Focus.
async fn land_first_pulse(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Vec<String> {
    let mut sent = Vec::new();
    let before = pools(mgr);
    for _ in 0..8 {
        step(mgr, tx, rx, &mut sent).await;
        if pools(mgr) < before {
            return sent;
        }
    }
    panic!("the Beacon never landed its pulse in eight passes");
}

/// Reads what the event left: `STEPS` passes, then the player's pulses, the
/// Beacon's cast, the loss and the messages.
async fn observe(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Left {
    let before = pools(mgr);
    let mut sent = Vec::new();
    for _ in 0..STEPS {
        step(mgr, tx, rx, &mut sent).await;
    }
    let p = mgr.get_entity(PLAYER).expect("player");
    Left {
        pulses_on_player: p
            .active_effects
            .iter()
            .filter(|e| e.effect_id == PULSE_EFFECT)
            .count(),
        beacon_casting: mgr
            .get_entity(NPC)
            .is_some_and(|e| e.pending_cast.is_some()),
        lost: before - pools(mgr),
        sent,
    }
}

/// Case 1: the Beacon dies after its pulse landed. The kill is the NPC-only
/// out-of-band path that GM `.kill` and the DoT pulse use.
#[tokio::test]
async fn live_db_investigation_beacon_effect_dies_with_the_beacon() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    let killed =
        crate::cell::abilities::kill_npc_out_of_band(NPC, PLAYER, true, false, &tx, &mut mgr).await;
    assert!(killed, "the Beacon is killed");
    let kill_sent: Vec<String> = std::iter::from_fn(|| rx.try_recv().ok())
        .map(|m| variant(&m))
        .collect();
    eprintln!("case 1 kill messages: {kill_sent:?}");
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 1 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(
        mgr.get_entity(NPC).unwrap().ai_state(),
        AiState::Dead,
        "the Beacon is dead"
    );
    assert_eq!(
        left.pulses_on_player, 0,
        "no pulse instance survives the Beacon"
    );
    assert_eq!(left.lost, 0, "no damage ticks after the Beacon dies");
    assert!(!left.beacon_casting, "the dead Beacon holds no cast");
}

/// Case 2: the player dies after the pulse. Death is set as the player's
/// Health pool at 0 and the dead state flag (the death-state write routes
/// through `set_state_flag`); the player-death resolver is not run.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_player_death() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    set_pools(&mut mgr, PLAYER, 0, 1000);
    mgr.get_entity_mut(PLAYER)
        .unwrap()
        .set_state_flag(crate::cell::combat::BSF_DEAD);
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 2 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(left.lost, 0, "a dead player takes no further damage");
    assert!(
        crate::cell::combat::is_dead_state(mgr.get_entity(PLAYER).unwrap().state_field),
        "the player is dead"
    );
}

/// Case 3: the player leaves range after the pulse (target loss). The player
/// moves to 60 m, far past the Beacon's reach.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_player_leaves_range() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    mgr.update_position_preserving_facing(PLAYER, [60.0, 0.0, 0.0], [0.0; 3]);
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 3 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(left.lost, 0, "no damage at 60 m");
    assert_eq!(left.pulses_on_player, 0, "no pulse instance on the player");
}

/// Case 6: the Beacon respawns after its death. The respawn is the NPC's
/// despawn followed by a fresh spawn of template 77 under the same id.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_beacon_respawn() {
    let pool = require_db_or_skip!();
    let (mut mgr, templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    let killed =
        crate::cell::abilities::kill_npc_out_of_band(NPC, PLAYER, true, false, &tx, &mut mgr).await;
    assert!(killed, "the Beacon is killed");
    let _ = mgr.despawn_npc(NPC, &tx).await;
    while rx.try_recv().is_ok() {}
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    spawn(&mut mgr, &templates, NPC, BEACON, 8.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 6 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(
        left.pulses_on_player, 0,
        "a respawn inherits no pulse instance"
    );
    assert!(left.lost > 0, "the respawned Beacon pulses again");
}
