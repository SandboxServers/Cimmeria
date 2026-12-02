//! NM-A17 (D-NM6): an NPC projectile's target part lands when it arrives.
//! Reverting `defer_target_part` to `false` fails the first test (Health
//! drops at launch). The startup wiring is pinned in the cell crate.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use super::duel_gate::{duel_mgr, health, A, MOB};
use super::warmup::INSTANT_ABILITY;
use super::*;
use crate::cell::abilities::drain_due_hits;
use crate::cell::combat::HOSTILE_FACTION;
use crate::test_support::LogCapture;
use cimmeria_cell_world::cell::space_manager::ProjectileTravel;

pub(super) const TARGET: u32 = 5;
pub(super) const STAFF: &str = "WP-Jaffa.WP_Staff_Plasma_4A";
const RIBBON: &str = "WP-Goauld.WP_Ribbon_Elec_1A";

/// `duel_mgr` with MOB casting INSTANT_ABILITY, a hostile NPC 20 m away, and
/// a 10 m/s travel row (2 s) for the staff component when `row` is set.
pub(super) fn mgr(row: bool, component: &str) -> SpaceManager {
    let mut m = duel_mgr();
    m.spawn_npc(TARGET, "Castle", [22.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    m.get_entity_mut(TARGET).unwrap().faction = HOSTILE_FACTION;
    let mob = m.get_entity_mut(MOB).unwrap();
    mob.abilities.add_ability(INSTANT_ABILITY);
    mob.components = vec![component.to_string()];
    if row {
        m.npc_combat_timing.projectile_travel = HashMap::from([(
            INSTANT_ABILITY,
            HashMap::from([(STAFF.to_string(), ProjectileTravel::Speed(10.0))]),
        )]);
    }
    m
}

pub(super) async fn cast(m: &mut SpaceManager, caster: u32) {
    let (tx, _rx) = mpsc::channel(1024);
    handle_use_ability(caster, INSTANT_ABILITY, TARGET as i32, &tx, m).await;
}

pub(super) async fn drain(m: &mut SpaceManager, at: Instant) {
    let (tx, _rx) = mpsc::channel(1024);
    drain_due_hits(&tx, m, at).await;
}

#[tokio::test]
async fn projectile_damage_waits_for_its_travel_time() {
    let mut control = mgr(false, STAFF);
    let full = health(&control, TARGET);
    cast(&mut control, MOB).await;
    let immediate = full - health(&control, TARGET);
    assert!(immediate > 0, "fixture: the control cast must land damage");

    let mut m = mgr(true, STAFF);
    cast(&mut m, MOB).await;
    assert_eq!(health(&m, TARGET), full, "damage must not land at launch");
    assert_eq!(m.npc_combat_timing.pending_hits.len(), 1);
    let due = m.npc_combat_timing.pending_hits[0].due;
    let in_two = Instant::now() + Duration::from_millis(2000);
    assert!(due <= in_two + Duration::from_millis(50) && due + Duration::from_secs(1) > in_two);

    drain(&mut m, due - Duration::from_millis(500)).await;
    assert_eq!(health(&m, TARGET), full, "not due yet");
    drain(&mut m, due).await;
    assert_eq!(full - health(&m, TARGET), immediate);
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}

#[tokio::test]
async fn ability_without_a_row_lands_at_once() {
    let mut m = mgr(false, STAFF);
    let full = health(&m, TARGET);
    cast(&mut m, MOB).await;
    assert!(health(&m, TARGET) < full);
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}

#[tokio::test]
async fn ribbon_caster_lands_at_once() {
    let mut m = mgr(true, RIBBON);
    let full = health(&m, TARGET);
    cast(&mut m, MOB).await;
    assert!(health(&m, TARGET) < full, "no row for the ribbon component");
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}

#[tokio::test]
async fn hit_is_dropped_when_the_target_died_in_flight() {
    let mut m = mgr(true, STAFF);
    let logs = LogCapture::install();
    tracing::callsite::rebuild_interest_cache();
    cast(&mut m, MOB).await;
    let full = health(&m, TARGET);
    let due = m.npc_combat_timing.pending_hits[0].due;
    m.get_entity_mut(TARGET).unwrap().state_field |= crate::cell::combat::BSF_DEAD;
    drain(&mut m, due).await;
    assert_eq!(health(&m, TARGET), full);
    assert!(logs.all().iter().any(
        |c| c.has_field("event", "projectile_dropped") && c.has_field("reason", "target_dead")
    ));
}

#[tokio::test]
async fn hit_is_dropped_when_the_caster_died_in_flight() {
    let mut m = mgr(true, STAFF);
    let logs = LogCapture::install();
    tracing::callsite::rebuild_interest_cache();
    cast(&mut m, MOB).await;
    let full = health(&m, TARGET);
    let due = m.npc_combat_timing.pending_hits[0].due;
    m.get_entity_mut(MOB).unwrap().state_field |= crate::cell::combat::BSF_DEAD;
    drain(&mut m, due).await;
    assert_eq!(health(&m, TARGET), full);
    assert!(logs.all().iter().any(|c| c.level == tracing::Level::DEBUG
        && c.has_field("event", "projectile_dropped")
        && c.has_field("reason", "caster_dead")));
}

#[tokio::test]
async fn pet_projectile_is_never_deferred() {
    use crate::test_support::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};
    let mut m = mgr(true, STAFF);
    seed_pet_template(&mut m, PET_FIXTURE_TEMPLATE_ID);
    add_pet_owner(&mut m, 7, "Castle", [0.0; 3], 12);
    let pet = m
        .spawn_pet_from_template(7, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    let p = m.get_entity_mut(pet).unwrap();
    p.abilities.add_ability(INSTANT_ABILITY);
    p.components = vec![STAFF.to_string()];
    let full = health(&m, TARGET);
    cast(&mut m, pet).await;
    assert!(health(&m, TARGET) < full, "pet damage lands at launch");
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}

/// The impact runs in the launch's cast scope, so the rows it logs carry the
/// launch's `cast_id` and the scope is closed afterwards. Without the scope
/// lines in `drain_due_hits` the `effect_planned` and `wire_fanned_out` rows
/// have no `cast_id`.
#[tokio::test]
async fn impact_rows_carry_the_launch_cast_id() {
    let mut m = mgr(true, STAFF);
    let logs = LogCapture::install();
    tracing::callsite::rebuild_interest_cache();
    cast(&mut m, MOB).await;
    let all = logs.all();
    let cast_id = all
        .iter()
        .find(|c| c.has_field("event", "projectile_in_flight"))
        .and_then(|c| c.fields.get("cast_id").cloned())
        .expect("the launch row carries cast_id");
    let due = m.npc_combat_timing.pending_hits[0].due;
    let before = all.len();
    drain(&mut m, due).await;
    let all = logs.all();
    let impact = &all[before..];
    assert!(
        impact
            .iter()
            .any(|c| c.fields.get("cast_id") == Some(&cast_id)),
        "an impact row must carry the launch's cast_id {cast_id}: {impact:#?}"
    );
    assert!(
        impact
            .iter()
            .filter_map(|c| c.fields.get("cast_id"))
            .all(|v| *v == cast_id),
        "no impact row may carry another cast_id (None included): {impact:#?}"
    );
    for ev in ["effect_planned", "wire_fanned_out"] {
        assert!(
            impact
                .iter()
                .any(|c| c.has_field("event", ev) && c.fields.get("cast_id") == Some(&cast_id)),
            "the {ev} row at impact must carry the launch cast_id {cast_id}"
        );
    }
    assert_eq!(
        m.current_cast_id(),
        None,
        "the impact closes its cast scope"
    );
}

/// Players never defer, even with a travel row for their staff: their kill
/// credit is read synchronously, so the hit lands at launch.
#[tokio::test]
async fn player_projectile_is_never_deferred() {
    let mut m = mgr(true, STAFF);
    m.get_entity_mut(A)
        .unwrap()
        .abilities
        .add_ability(INSTANT_ABILITY);
    m.get_entity_mut(A).unwrap().components = vec![STAFF.to_string()];
    m.get_entity_mut(TARGET).unwrap().position = cimmeria_common::Vector3::new(10.0, 0.0, 0.0);
    let full = health(&m, TARGET);
    cast(&mut m, A).await;
    assert!(health(&m, TARGET) < full, "player damage lands at launch");
    assert!(m.npc_combat_timing.pending_hits.is_empty());
}
