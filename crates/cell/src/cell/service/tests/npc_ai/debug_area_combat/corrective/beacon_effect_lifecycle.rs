//! NM-A05 (NF-03): what outlives the Straegis Beacon's pulse. Ability 3510 applies
//! effect 9180 (`HealthDamage` 16, `FocusDamage` 80: the Beacon placeholder damage,
//! README D-NM16, kept unchanged). Effect 9180 has `pulse_count` 1 and
//! `pulse_duration` 0, so the server registers no pulsing instance for it
//! (`cell-combat/src/cell/effects/pulsing/`): the damage lands once, on the cast.
//! Any repeat comes from the Beacon's own AI cast loop, not from a lingering effect.
//!
//! Investigation only: each test pins today's behaviour after one event and changes
//! no runtime code. Every observation is `TEST ONLY / NOT TESTED LIVE`.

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
pub(super) const BEACON: i32 = 77;
/// The NPC id the Beacon spawns as in these tests.
pub(super) const NPC: u32 = 340_316;
/// Effect 9180, the Beacon Pulse Damage effect applied by ability 3510.
pub(super) const PULSE_EFFECT: i32 = 9180;
/// AI passes observed after each event.
const STEPS: usize = 4;

/// What one event left behind, read over `STEPS` AI passes.
#[derive(Debug)]
pub(super) struct Left {
    /// Pulsing instances of effect 9180 still registered on the player.
    pub(super) pulses_on_player: usize,
    /// The `effect_id` of every instance on the player, whatever the effect.
    pub(super) effects_on_player: Vec<i32>,
    /// The player's `state_field` (dead bits live here).
    pub(super) state_field: u32,
    /// The target of the Beacon's pending cast, if it holds one.
    pub(super) pending_target: Option<i32>,
    /// Whether the Beacon still holds a pending cast.
    pub(super) beacon_casting: bool,
    /// Health plus Focus the player lost over the passes.
    pub(super) lost: i32,
    /// Messages sent over the passes, each named by its method (see [`describe`]).
    pub(super) sent: Vec<String>,
}

/// The Beacon in the fight space, watched by the player at the origin. The Beacon is
/// stationary as the seeded spawnlist rows for template 77 set it; `load_spawn_templates`
/// alone leaves `is_stationary` false, so it is set here.
pub(super) async fn open(pool: &sqlx::PgPool) -> (SpaceManager, HashMap<i32, SpawnRecord>) {
    let mut templates = load_spawn_templates(pool).await.expect("templates load");
    templates
        .get_mut(&BEACON)
        .expect("seeded Beacon template")
        .is_stationary = true;
    // NM-D27a: 77 has no set; re-arm 3510 to test its presentation
    templates
        .get_mut(&BEACON)
        .expect("seeded Beacon template")
        .ability_ids = vec![3510];
    let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, NPC, BEACON, 8.0, 0.0);
    let _ = mgr.compute_aoi_changes();
    (mgr, templates)
}

/// The name of a message: its `Debug` variant, then the client method it carries.
/// The method is resolved through the entity's own type table while the manager
/// still holds it; an unknown entity falls back to the shared table, so a name
/// resolved after the entity is gone can differ from the one sent.
pub(super) fn describe(m: &CellToBaseMsg, mgr: &SpaceManager) -> String {
    let variant: String = format!("{m:?}")
        .chars()
        .take_while(|c| c.is_alphanumeric() || *c == '_')
        .collect();
    let name = |entity_id: u32, index: u16| {
        mgr.client_method_name(entity_id, index)
            .unwrap_or("UNRESOLVED")
    };
    match m {
        CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index,
            ..
        }
        | CellToBaseMsg::WitnessEntityMethod {
            entity_id,
            method_index,
            ..
        } => format!("{variant}:{}", name(*entity_id, *method_index)),
        CellToBaseMsg::EntityMethodCallBatch { entity_id, calls } => {
            let names: Vec<&str> = calls
                .iter()
                .map(|(index, _)| name(*entity_id, *index))
                .collect();
            format!("{variant}:[{}]", names.join(","))
        }
        _ => variant,
    }
}

/// Health plus Focus of the player.
pub(super) fn pools(mgr: &SpaceManager) -> i32 {
    let p = mgr.get_entity(PLAYER).expect("player");
    p.stats.get(HEALTH).expect("health").cur + p.stats.get(FOCUS).expect("focus").cur
}

/// One AI pass as `pass` in `live_db.rs` runs it, but it keeps the messages sent.
pub(super) async fn step(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
    sent: &mut Vec<String>,
) {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    // NM-A10: finish the turn the aim gate held
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(tx, mgr, &events).await;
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
        sent.push(describe(&m, mgr));
    }
}

/// Runs the first pulse: passes until the player has lost Health or Focus. The
/// pulse is a one-shot, so no instance of 9180 may be left to clean up after it.
pub(super) async fn land_first_pulse(
    mgr: &mut SpaceManager,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> Vec<String> {
    let mut sent = Vec::new();
    let before = pools(mgr);
    for _ in 0..8 {
        step(mgr, tx, rx, &mut sent).await;
        if pools(mgr) < before {
            assert!(
                !mgr.get_entity(PLAYER)
                    .expect("player")
                    .active_effects
                    .iter()
                    .any(|e| e.effect_id == PULSE_EFFECT),
                "the pulse is a one-shot, nothing to clean up"
            );
            return sent;
        }
    }
    panic!("the Beacon never landed its pulse in eight passes");
}

/// Reads what the event left: `STEPS` passes, then the player's effects and state,
/// the Beacon's cast, the loss and the messages.
pub(super) async fn observe(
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
        effects_on_player: p.active_effects.iter().map(|e| e.effect_id).collect(),
        state_field: p.state_field,
        pending_target: mgr
            .get_entity(NPC)
            .and_then(|e| e.pending_cast.as_ref())
            .map(|pc| pc.target_id),
        beacon_casting: mgr
            .get_entity(NPC)
            .is_some_and(|e| e.pending_cast.is_some()),
        lost: before - pools(mgr),
        sent,
    }
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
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
        .map(|m| describe(&m, &mgr))
        .collect();
    eprintln!("case 1 kill messages: {kill_sent:?}");
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 1 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(
        mgr.get_entity(NPC).unwrap().ai_state(),
        AiState::Dead,
        "the Beacon is dead"
    );
    assert!(
        left.effects_on_player.is_empty(),
        "no effect outlives the Beacon"
    );
    assert_eq!(
        left.pulses_on_player, 0,
        "no pulse instance survives the Beacon"
    );
    assert_eq!(left.lost, 0, "no damage ticks after the Beacon dies");
    assert!(!left.beacon_casting, "the dead Beacon holds no cast");
    assert_eq!(
        left.pending_target, None,
        "the dead Beacon has no cast target"
    );
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
/// Case 2: the player dies after the pulse. The death is the real player-death
/// resolver (`resolve_death_for_test`, the same one the dead-player drop test
/// uses), so every effect-clearing step it performs runs here.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_player_death() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    assert!(
        crate::cell::abilities::resolve_death_for_test(PLAYER, NPC, &tx, &mut mgr).await,
        "the player dies through the resolver"
    );
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 2 after passes: {:?} sent {:?}", left, left.sent);
    assert!(
        left.effects_on_player.is_empty(),
        "no effect outlives the player"
    );
    assert_eq!(left.lost, 0, "a dead player takes no further damage");
    assert!(
        crate::cell::combat::is_dead_state(left.state_field),
        "the player is dead"
    );
    assert!(
        !left.beacon_casting,
        "the Beacon holds no cast at the dead player"
    );
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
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
    assert!(
        left.effects_on_player.is_empty(),
        "no effect outlives the range loss"
    );
    assert_eq!(left.lost, 0, "no damage at 60 m");
    assert_eq!(left.pulses_on_player, 0, "no pulse instance on the player");
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
/// Case 4: the Beacon leashes or resets. The stationary Beacon from `open` is moved 62 m
/// from its spawn (8 m, 50 m leash plus hysteresis), past the leash band.
/// The leash runs through the hard leash in `fight.rs` (`leash_trigger` at line 135,
/// before any stationary logic), not `chase::give_up`, which a stationary NPC never
/// reaches.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_beacon_leash_or_reset() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    mgr.update_position_preserving_facing(NPC, [70.0, 0.0, 0.0], [0.0; 3]);
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 4 after passes: {:?} sent {:?}", left, left.sent);
    eprintln!(
        "case 4 beacon ai_state: {:?}",
        mgr.get_entity(NPC).map(|e| e.ai_state())
    );
    assert!(
        left.effects_on_player.is_empty(),
        "no effect outlives the leash"
    );
    assert_ne!(
        mgr.get_entity(NPC).unwrap().ai_state(),
        AiState::Fighting,
        "a Beacon past the leash band stops fighting"
    );
    assert_eq!(left.lost, 0, "a leashed Beacon deals no damage");
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
/// Case 5: the Beacon despawns after its pulse landed. The despawn is
/// `despawn_npc`, the same call the spawner and the GM tools use.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_beacon_despawn() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    let _ = mgr.despawn_npc(NPC, &tx).await;
    assert!(mgr.get_entity(NPC).is_none(), "the Beacon is gone");
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 5 after passes: {:?} sent {:?}", left, left.sent);
    assert!(
        left.effects_on_player.is_empty(),
        "no effect outlives the despawn"
    );
    assert_eq!(left.lost, 0, "no damage once the Beacon is despawned");
    assert!(!left.beacon_casting, "no Beacon, no cast");
}

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
/// Case 6: the Beacon respawns after its death. The respawn is the NPC's
/// despawn followed by a fresh spawn of template 77 under the same id. This is a
/// simulation: the real spawner respawn timer is not driven here.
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

/// Investigation (NM-A05): pins current behaviour; TEST ONLY, not a fix.
///
/// Case 7: the effect is cancelled or expires. Effect 9180 never gets an instance
/// (`pulse_count` 1), so the expiry sweep (`effects/pulsing/tick.rs:150`, which
/// clears instances whose `remaining_pulses` reached 0) has nothing to clear. No
/// cancel is invoked: the cancel paths (`pulsing/channel_cancel.rs:121`,
/// `cell-content/.../effect_apply.rs:256` `remove_effect`) are not reachable from
/// this test, and there is no 9180 instance for them to act on.
#[tokio::test]
async fn live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("case 7 after passes: {:?} sent {:?}", left, left.sent);
    assert!(
        left.effects_on_player.is_empty(),
        "nothing to expire or cancel"
    );
    assert_eq!(left.pulses_on_player, 0, "no pulse instance to expire");
}
