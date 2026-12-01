//! NM-A28: the wave A4 synchronization checks (her section 9.2) that the
//! NM-A15 / A17 tests did not pin at the AI level: a wake that arrives while a
//! warmup runs, and a dead NPC's wake. The projectile checks (3, 5, 6, 7) sit
//! in `cimmeria-cell-combat` (`use_ability/tests/a4_checks.rs`), next to the
//! damage fixtures. The worknote `worknotes/nm-a28-checks.md` maps all eight.
//!
//! CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

use super::cast_schedule::{fixture, launches, run_tick, NPC};
use crate::cell::combat::{BSF_DEAD, NPC_DEFAULT_ABILITY};
use crate::mercury::method_idx::ON_SEQUENCE;
use std::time::{Duration, Instant};

const WARMUP_SECS: f32 = 1.5;

/// `fixture()` with a warmup on the default ability, after one AI pass that
/// launched it: the cast is parked and the first sequence went out.
async fn warming_up() -> crate::cell::space_manager::SpaceManager {
    let mut mgr = fixture();
    mgr.ability_defs
        .get_mut(&NPC_DEFAULT_ABILITY)
        .unwrap()
        .warmup = WARMUP_SECS;
    let msgs = run_tick(&mut mgr, false).await;
    assert_eq!(launches(&msgs), 0, "a warmup cast has not ended at launch");
    assert!(
        mgr.get_entity(NPC).unwrap().pending_cast.is_some(),
        "fixture: the NPC is warming up"
    );
    mgr
}

fn npc_sequences(msgs: &[crate::cell::messages::CellToBaseMsg]) -> usize {
    msgs.iter()
        .filter(|m| {
            matches!(
                m,
                crate::cell::messages::CellToBaseMsg::WitnessEntityMethod {
                    entity_id: NPC,
                    method_index: ON_SEQUENCE,
                    ..
                }
            )
        })
        .count()
}

/// Check 2. The cooldown of a warmup cast covers its warmup (launch charges
/// cooldown + warmup), so the NM-A15 wake lands after the cast fires, never
/// inside the preparation animation. Reverting the cooldown to the bare
/// `cooldown` in `handle_use_ability` puts the wake at 1.0 s, inside the
/// 1.5 s warmup, and this fails.
#[tokio::test]
async fn the_wake_never_precedes_the_end_of_the_warmup() {
    let mgr = warming_up().await;
    let npc = mgr.get_entity(NPC).unwrap();
    let fire_at = npc.pending_cast.as_ref().unwrap().fire_at;
    let wake = npc.ai_retry_at.expect("the launch scheduled a wake");
    assert!(
        wake >= fire_at,
        "wake {wake:?} must not precede the end of the warmup {fire_at:?}"
    );
}

/// Check 2 and 3. A wake that is due while the warmup still runs (a stale
/// wake, a zeroed cooldown) must not start a second cast over the first: the
/// parked cast keeps its id and fire time, and no second Ability_Begin goes
/// out. Two guards cover this (the `AlreadyWarming` refusal in `handle_use_ability`
/// and the `is_casting` hold in `npc_ai/fight.rs`), so the test fails only when
/// both are removed; it pins the pair.
#[tokio::test]
async fn a_due_wake_mid_warmup_does_not_replace_the_cast_in_flight() {
    let mut mgr = warming_up().await;
    let before = mgr.get_entity(NPC).unwrap().pending_cast.clone().unwrap();

    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities.clear_ability_cooldown(NPC_DEFAULT_ABILITY);
    npc.ai_retry_at = Some(Instant::now() - Duration::from_millis(10));
    mgr.pending_ai_retries.insert(NPC);

    let msgs = run_tick(&mut mgr, true).await;
    let after = mgr.get_entity(NPC).unwrap().pending_cast.clone().unwrap();
    assert_eq!(after.effect_seq, before.effect_seq, "same cast");
    assert_eq!(after.fire_at, before.fire_at, "same fire time");
    assert_eq!(npc_sequences(&msgs), 0, "no second Begin: {msgs:#?}");
}

/// Check 7 (the scheduler half). A dead NPC with a due wake and a free
/// ability launches nothing: no cast after death. Without the caster-dead
/// refusal the sweep fires from the corpse.
#[tokio::test]
async fn a_dead_npc_with_a_due_wake_launches_nothing() {
    let mut mgr = fixture();
    assert_eq!(launches(&run_tick(&mut mgr, false).await), 1);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities.clear_ability_cooldown(NPC_DEFAULT_ABILITY);
    npc.ai_retry_at = Some(Instant::now() - Duration::from_millis(10));
    npc.state_field |= BSF_DEAD;
    mgr.pending_ai_retries.insert(NPC);

    let msgs = run_tick(&mut mgr, true).await;
    assert_eq!(launches(&msgs), 0, "a corpse must not cast: {msgs:#?}");
    let msgs = run_tick(&mut mgr, false).await;
    assert_eq!(launches(&msgs), 0, "nor on the regular pass: {msgs:#?}");
}
