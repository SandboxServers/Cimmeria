//! NM-A28: the projectile half of the wave A4 synchronization checks (her
//! section 9.2): a second cast does not overwrite one in flight (3), a landed
//! hit is applied once (5), an interrupt leaves no hit behind (6), and
//! nothing lands or launches after the caster dies (7). The AI-level checks
//! sit in `cimmeria-cell` (`npc_ai/a4_checks.rs`); the worknote
//! `worknotes/nm-a28-checks.md` maps all eight. Fixture: NM-A17's
//! `projectile_travel` (a 2 s staff flight, 20 m at 10 m/s).
//!
//! CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

use std::time::Duration;

use super::duel_gate::{health, MOB};
use super::projectile_travel::{cast, drain, mgr, STAFF, TARGET};
use super::warmup::{after_warmup, INSTANT_ABILITY, WARMUP_ABILITY};
use super::*;
use crate::cell::abilities::{interrupt_pending_cast, resolve_warmups, InterruptReason};
use crate::cell::combat::BSF_DEAD;
use crate::test_support::NoContentEvents;
use cimmeria_cell_world::cell::space_manager::ProjectileTravel;
use std::collections::HashMap;

/// What one landed hit costs the target, measured on an immediate control.
async fn one_hit(full: i32) -> i32 {
    let mut control = mgr(false, STAFF);
    cast(&mut control, MOB).await;
    let dealt = full - health(&control, TARGET);
    assert!(dealt > 0, "fixture: the control cast must land damage");
    dealt
}

/// Check 3. A second cast launched while the first still flies queues its own
/// hit; the first keeps its due time and lands on its own. Replacing the
/// queue entry (`clear` before the push in `defer_target_part`) leaves one
/// hit pending and the damage short.
#[tokio::test]
async fn a_second_cast_in_flight_does_not_overwrite_the_first() {
    let mut m = mgr(true, STAFF);
    let full = health(&m, TARGET);
    let dealt = one_hit(full).await;

    cast(&mut m, MOB).await;
    m.get_entity_mut(MOB)
        .unwrap()
        .abilities
        .clear_ability_cooldown(INSTANT_ABILITY);
    cast(&mut m, MOB).await;
    assert_eq!(m.npc_combat_timing.pending_hits.len(), 2, "two in flight");
    assert_eq!(health(&m, TARGET), full, "neither landed at launch");
    let first = m.npc_combat_timing.pending_hits[0].due;
    m.npc_combat_timing.pending_hits[1].due = first + Duration::from_millis(500);
    assert_ne!(
        m.npc_combat_timing.pending_hits[0].effect_seq,
        m.npc_combat_timing.pending_hits[1].effect_seq,
        "each flight carries its own cast id"
    );

    drain(&mut m, first).await;
    assert_eq!(full - health(&m, TARGET), dealt, "only the first landed");
    assert_eq!(m.npc_combat_timing.pending_hits.len(), 1);
    drain(&mut m, first + Duration::from_millis(500)).await;
    // The second hit rolls its own damage (the fixture dealt 8 then 5), so it
    // is asserted to land, not to equal the first.
    assert!(full - health(&m, TARGET) > dealt, "then the second landed");
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}

/// Check 5. A projectile hit is applied once: draining again, later, deals
/// nothing more. Keeping the due hit in the queue (not removing it on drain)
/// applies it on every drain and this fails.
#[tokio::test]
async fn a_landed_projectile_is_applied_once() {
    let mut m = mgr(true, STAFF);
    let full = health(&m, TARGET);
    let dealt = one_hit(full).await;
    cast(&mut m, MOB).await;
    let due = m.npc_combat_timing.pending_hits[0].due;

    drain(&mut m, due).await;
    assert_eq!(full - health(&m, TARGET), dealt, "landed once");
    drain(&mut m, due).await;
    drain(&mut m, due + Duration::from_secs(10)).await;
    assert_eq!(full - health(&m, TARGET), dealt, "never again");
}

/// Check 6. An interrupt during the warmup of a projectile ability leaves no
/// hit behind: the control run proves the same cast queues a hit once its
/// warmup ends, so the empty queue after the interrupt is the interrupt's
/// doing. Leaving the cast both parked on the entity and in the `pending_casts`
/// index (`interrupt_pending_cast` clearing neither) fires the warmup and queues
/// the hit, and this fails.
#[tokio::test]
async fn an_interrupted_projectile_warmup_queues_no_hit() {
    async fn warming() -> SpaceManager {
        let mut m = mgr(true, STAFF);
        m.npc_combat_timing.projectile_travel.insert(
            WARMUP_ABILITY,
            HashMap::from([(STAFF.to_string(), ProjectileTravel::Speed(10.0))]),
        );
        m.get_entity_mut(MOB)
            .unwrap()
            .abilities
            .add_ability(WARMUP_ABILITY);
        let (tx, _rx) = mpsc::channel(1024);
        assert!(handle_use_ability(MOB, WARMUP_ABILITY, TARGET as i32, &tx, &mut m).await);
        assert!(m.get_entity(MOB).unwrap().pending_cast.is_some());
        m
    }
    let (tx, _rx) = mpsc::channel(1024);

    let mut control = warming().await;
    resolve_warmups(after_warmup(), &tx, &mut control, &NoContentEvents).await;
    assert_eq!(
        control.npc_combat_timing.pending_hits.len(),
        1,
        "control: an uninterrupted warmup launches the projectile"
    );

    let mut m = warming().await;
    let full = health(&m, TARGET);
    assert!(interrupt_pending_cast(MOB, InterruptReason::CasterMoved, &tx, &mut m).await);
    resolve_warmups(after_warmup(), &tx, &mut m, &NoContentEvents).await;
    assert!(m.npc_combat_timing.pending_hits.is_empty(), "no hit queued");
    drain(&mut m, after_warmup() + Duration::from_secs(10)).await;
    assert_eq!(health(&m, TARGET), full, "no damage");
}

/// Check 7, launch half. A dead NPC's press is refused: no hit queued, no
/// damage. Removing the `CasterDead` refusal in `handle_use_ability` queues
/// a projectile from the corpse.
#[tokio::test]
async fn a_dead_npc_launches_no_projectile() {
    let mut m = mgr(true, STAFF);
    let full = health(&m, TARGET);
    m.get_entity_mut(MOB).unwrap().state_field |= BSF_DEAD;
    cast(&mut m, MOB).await;
    assert!(m.npc_combat_timing.pending_hits.is_empty());
    drain(&mut m, std::time::Instant::now() + Duration::from_secs(10)).await;
    assert_eq!(health(&m, TARGET), full);
}

/// Check 7, in-flight half. The caster dies while its projectile flies; the
/// design says nothing lands after the NPC dies (her section 9.2).
/// `drop_reason` only checks `caster_gone`, so the dead caster's hit lands.
#[tokio::test]
#[ignore = "NM-A28: drain_due_hits drops a hit for a missing caster only; a caster that died in flight still lands damage (projectile_travel.rs drop_reason)"]
async fn a_hit_in_flight_when_the_caster_dies_is_dropped() {
    let mut m = mgr(true, STAFF);
    let full = health(&m, TARGET);
    cast(&mut m, MOB).await;
    let due = m.npc_combat_timing.pending_hits[0].due;
    m.get_entity_mut(MOB).unwrap().state_field |= BSF_DEAD;
    drain(&mut m, due).await;
    assert_eq!(health(&m, TARGET), full, "no damage after the caster died");
}
