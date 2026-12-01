//! NM-A12a (NF-03): the eleven cleanup rows of `re/beacon-circles.md` § 4, one named
//! server-side test each. Rows 1, 2, 3, 5, 6, 7a, 9 and 10 are in `beacon_effect_lifecycle`
//! (NM-A05); this file adds rows 4, 7b and 8. Every row names the test that covers it:
//!
//! - row 1: `live_db_investigation_beacon_effect_dies_with_the_beacon`
//! - row 2: `live_db_investigation_beacon_effect_after_player_death`
//! - row 3: `live_db_investigation_beacon_effect_after_player_leaves_range`
//! - row 4: `live_db_beacon_cleanup_row4_disengage` (this file)
//! - row 5: `live_db_investigation_beacon_effect_after_beacon_leash_or_reset`
//! - row 6: `live_db_investigation_beacon_effect_after_beacon_despawn`
//! - row 7a: `live_db_investigation_beacon_effect_after_beacon_respawn`
//! - row 7b: `live_db_beacon_cleanup_row7b_player_release` (this file)
//! - row 8: `live_db_beacon_cleanup_row8_interruption_has_no_window` (this file)
//! - rows 9 and 10: `live_db_investigation_beacon_effect_after_effect_expires_or_is_cancelled`
//!
//! The server side ends here: no test claims that the client beam or the red circles
//! end. A22 § 4 and A23 § 7 name no server message or client event that ends the beam
//! (only level teardown does), so the visual end is NM-A12b (OD-10) or a client
//! requirement for NM-C12. The worknote holds the eleven-row table.
//!
//! TEST ONLY / NOT TESTED LIVE. Nothing here changes runtime code.

use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

use super::super::live_db::set_pools;
use super::super::PLAYER;
use super::beacon_effect_lifecycle::{land_first_pulse, observe, open, NPC, PULSE_EFFECT};
use crate::test_support::require_db_or_skip;

/// The Straegis Beacon's ability (3510) that carries the pulse and the beam.
const BEACON_ABILITY: i32 = 3510;

/// Row 4: the Beacon disengages after its pulse. The state set here (Idle, no target)
/// is the state every disengage path ends in. STRONGLY INFERRED: a plain disengage
/// with the player still in reach has no separate code path for a stationary NPC, so
/// this test does not run that path. TEST ONLY / NOT TESTED LIVE.
///
/// `lost` is not asserted: the stationary Beacon may re-aggro the player at 8 m, which
/// is not a cleanup failure.
#[tokio::test]
async fn live_db_beacon_cleanup_row4_disengage() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    let npc = mgr.get_entity_mut(NPC).expect("the Beacon");
    crate::cell::service::npc_ai::force_ai_state(npc, AiState::Idle);
    npc.current_target_id = None;
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("row 4 after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(
        left.pulses_on_player, 0,
        "no pulse instance survives the disengage"
    );
    assert!(
        !left.effects_on_player.contains(&PULSE_EFFECT),
        "effect 9180 is gone after the disengage"
    );
}

/// Row 7b: the player is released after the death. The death is the real resolver
/// (`resolve_death_for_test`), and the Release is the call shape of
/// `regression_section15.rs` (`clear_all_state_flags`, full pools, 30 m away).
/// The `is_dead_state` check right after the death is the revert gate: skipping the
/// death call makes it fail. TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn live_db_beacon_cleanup_row7b_player_release() {
    let pool = require_db_or_skip!();
    let (mut mgr, _templates) = open(&pool).await;
    let (tx, mut rx) = mpsc::channel(65_536);
    land_first_pulse(&mut mgr, &tx, &mut rx).await;
    assert!(
        crate::cell::abilities::resolve_death_for_test(PLAYER, NPC, &tx, &mut mgr).await,
        "the player dies through the resolver"
    );
    assert!(
        crate::cell::combat::is_dead_state(mgr.get_entity(PLAYER).expect("player").state_field),
        "the player is dead before the Release"
    );
    mgr.get_entity_mut(PLAYER)
        .expect("player")
        .clear_all_state_flags();
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.update_entity_position(PLAYER, [30.0, 0.0, 0.0], [0, 0, 0], [0.0; 3]);
    let left = observe(&mut mgr, &tx, &mut rx).await;
    eprintln!("row 7b after passes: {:?} sent {:?}", left, left.sent);
    assert_eq!(
        left.pulses_on_player, 0,
        "no pulse instance survives the Release"
    );
    assert!(
        !left.effects_on_player.contains(&PULSE_EFFECT),
        "effect 9180 is gone after the Release"
    );
    assert!(
        !crate::cell::combat::is_dead_state(left.state_field),
        "the player is alive after the Release"
    );
}

/// Row 8: interruption. An instant cast has no warmup window in which to interrupt
/// it, so no beam exists before `Ability_End` (A22 row 8). Seq 2944 on event 1002 is
/// the interrupt sound only. STRONGLY INFERRED. This test reads the seeded definition
/// of ability 3510; it casts nothing. TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn live_db_beacon_cleanup_row8_interruption_has_no_window() {
    let pool = require_db_or_skip!();
    let defs = crate::cell::spawner::load_ability_defs(&pool)
        .await
        .expect("ability defs");
    let def = defs.get(&BEACON_ABILITY).expect("seeded Beacon ability");
    eprintln!(
        "row 8 ability {BEACON_ABILITY}: warmup {} event_set_id {:?} effect_ids {:?}",
        def.warmup, def.event_set_id, def.effect_ids
    );
    assert_eq!(def.warmup, 0.0, "an instant cast has no warmup window");
    assert_eq!(def.event_set_id, Some(1509), "the cast event set");
    assert_eq!(def.effect_ids, vec![9180], "the single pulse effect");
}
