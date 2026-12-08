//! The ability selector honours the owner's toggled-off list
//! (`SGWPet.toggledAbilities`), and never picks an ability with no visible
//! result for a pet (PT-11).

use super::*;
use crate::cell::service::npc_ai::{choose_npc_ability, choose_npc_ability_within_reach};
use crate::test_support::PET_FIXTURE_ABILITIES;
use cimmeria_entity::cell_entity::PetState;

fn toggle_off(mgr: &mut SpaceManager, pet: u32, ids: &[i32]) {
    mgr.get_entity_mut(pet)
        .unwrap()
        .extensions
        .get_mut::<PetState>()
        .unwrap()
        .toggled_off = ids.to_vec();
}

#[test]
fn pet_selector_skips_toggled_off_abilities() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    let [first, second] = PET_FIXTURE_ABILITIES;
    assert_eq!(choose_npc_ability(pet, &mgr), Some(first), "precondition");

    toggle_off(&mut mgr, pet, &[first]);
    assert_eq!(choose_npc_ability(pet, &mgr), Some(second));
    assert_eq!(
        choose_npc_ability_within_reach(pet, &mgr, 5.0, 30.0),
        Some(second),
        "the reach-filtered production selector too"
    );

    toggle_off(&mut mgr, pet, &[first, second]);
    assert_eq!(
        choose_npc_ability(pet, &mgr),
        None,
        "everything toggled off: the pet holds fire"
    );
}

/// A pet whose template grants no ability holds fire: D-NC1 gives it no
/// placeholder (no 592), so there is nothing for the selector to pick.
#[test]
fn a_pet_with_no_abilities_holds_fire() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    mgr.get_entity_mut(pet).unwrap().abilities = Default::default();
    assert_eq!(choose_npc_ability(pet, &mgr), None, "no ability, no 592");
    assert_eq!(choose_npc_ability_within_reach(pet, &mgr, 5.0, 30.0), None);
}

/// Insert a def for `id` with `event_set_id` and no effects: with `None` it
/// has no visible result (`ability_is_unimplemented`).
fn def_with_event_set(mgr: &mut SpaceManager, id: i32, event_set_id: Option<i32>) {
    mgr.ability_defs.insert(
        id,
        cimmeria_entity::abilities::AbilityDef {
            ability_id: id,
            name: format!("Test{id}"),
            cooldown: 1.0,
            warmup: 0.0,
            flags: 0,
            is_ranged: true,
            min_range: 0.0,
            max_range: 0.0,
            target_type_id: 2,
            effect_ids: vec![],
            moniker_ids: vec![],
            item_monikers: vec![],
            required_ammo: 0,
            event_set_id,
            velocity: 100.0,
            type_id: Default::default(),
            passive: false,
        },
    );
}

/// PT-11: a pet never picks an ability that does nothing (no damage, no
/// effect script, no event set), so the Lo'taur holds fire instead of
/// "attacking" with empty hits. Fails with the pet AI's skip removed: the
/// lowest id, the unimplemented one, is picked.
#[test]
fn pet_selector_skips_abilities_that_do_nothing() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    let [first, second] = PET_FIXTURE_ABILITIES;
    def_with_event_set(&mut mgr, first, None);
    def_with_event_set(&mut mgr, second, Some(3));

    assert_eq!(choose_npc_ability(pet, &mgr), Some(second));
    assert_eq!(
        choose_npc_ability_within_reach(pet, &mgr, 5.0, 30.0),
        Some(second),
        "the reach-filtered production selector too"
    );

    def_with_event_set(&mut mgr, second, None);
    assert_eq!(
        choose_npc_ability(pet, &mgr),
        None,
        "a kit of nothing but no-ops: the pet holds fire"
    );
    assert_eq!(choose_npc_ability_within_reach(pet, &mgr, 5.0, 30.0), None);
}

/// The skip is pet-only: a mob keeps its seeded behaviour (the NA43 linter
/// already keeps silent abilities out of mob kits).
#[test]
fn a_mob_still_picks_an_ability_that_does_nothing() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    let [first, _] = PET_FIXTURE_ABILITIES;
    def_with_event_set(&mut mgr, first, None);
    mgr.get_entity_mut(pet)
        .unwrap()
        .extensions
        .remove::<PetState>();
    assert_eq!(choose_npc_ability(pet, &mgr), Some(first));
}

/// The Jaffa's set 4 halves: 584 is the ranged auto-attack, 710 its melee
/// partner. The melee half sorts second, so only the melee-first pass (NC-20)
/// can make it win inside reach.
const RANGED_AA: i32 = 584;
const MELEE_AA: i32 = 710;

/// A def for `id` that can be used at any range. `is_ranged` picks the half;
/// an event set keeps a pet from skipping it as a no-op (PT-11).
fn def_swing(mgr: &mut SpaceManager, id: i32, is_ranged: bool) {
    mgr.ability_defs.insert(
        id,
        cimmeria_entity::abilities::AbilityDef {
            ability_id: id,
            name: format!("Swing{id}"),
            cooldown: 1.0,
            warmup: 0.0,
            flags: 0,
            is_ranged,
            min_range: 0.0,
            max_range: 0.0,
            target_type_id: 2,
            effect_ids: vec![],
            moniker_ids: vec![],
            item_monikers: vec![],
            required_ammo: 0,
            event_set_id: Some(3),
            velocity: 100.0,
            type_id: Default::default(),
            passive: false,
        },
    );
}

/// A mob in Agnos that knows 584 and 710, with both defs in place.
fn mob_with_jaffa_set() -> (SpaceManager, u32) {
    let mut mgr = make_world();
    def_swing(&mut mgr, RANGED_AA, true);
    def_swing(&mut mgr, MELEE_AA, false);
    mgr.create_entity(MOB, "Agnos", [0.0; 3], [0.0; 3]).unwrap();
    mgr.get_entity_mut(MOB).unwrap().abilities =
        cimmeria_entity::abilities::AbilityManager::with_abilities(&[RANGED_AA, MELEE_AA]);
    (mgr, MOB)
}

/// NC-20: a mob inside `NPC_MELEE_RANGE` swings its melee half first, though
/// the ranged half has the lower id. Revert proof: without the melee-first
/// pass this picks 584.
#[test]
fn a_mob_swings_melee_inside_melee_range() {
    let (mgr, mob) = mob_with_jaffa_set();
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0),
        Some(MELEE_AA)
    );
}

/// NC-20: beyond `NPC_MELEE_RANGE` the melee-first pass does not run, so the
/// ranged half is picked. Revert proof: a melee swing at 15 m would be wrong.
#[test]
fn a_mob_fires_ranged_beyond_melee_range() {
    let (mgr, mob) = mob_with_jaffa_set();
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 15.0, 30.0),
        Some(RANGED_AA)
    );
}

/// NC-20: with the melee swing cooling, a mob inside reach falls back to the
/// ranged half rather than holding fire. This mob has no body set, so it pins
/// "D-NC4 holds for a non-Jaffa body" (NM-U03 keeps that fall-through).
#[test]
fn a_mob_fires_ranged_when_the_melee_swing_is_cooling() {
    let (mut mgr, mob) = mob_with_jaffa_set();
    mgr.get_entity_mut(mob)
        .unwrap()
        .abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0),
        Some(RANGED_AA)
    );
}

/// NC-20, D-NC4: pets are exempt from the melee-first pass and keep the
/// lowest-id walk, so a pet inside reach still fires 584.
#[test]
fn a_pet_keeps_the_lowest_id_inside_melee_range() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    def_swing(&mut mgr, RANGED_AA, true);
    def_swing(&mut mgr, MELEE_AA, false);
    mgr.get_entity_mut(pet).unwrap().abilities =
        cimmeria_entity::abilities::AbilityManager::with_abilities(&[RANGED_AA, MELEE_AA]);
    assert_eq!(
        choose_npc_ability_within_reach(pet, &mgr, 2.0, 30.0),
        Some(RANGED_AA)
    );
}

/// A mob on the Jaffa male body set: the D-NM89 wait applies to it.
fn jaffa_mob() -> (SpaceManager, u32) {
    let (mut mgr, mob) = mob_with_jaffa_set();
    mgr.get_entity_mut(mob).unwrap().body_set =
        Some(crate::cell::service::npc_ai::melee_wait::JAFFA_BODY_SETS[0].to_string());
    (mgr, mob)
}

/// NM-U03 (D-NM89): a Jaffa inside reach holds for its cooling melee swing
/// and does not fire 584. Revert proof: with the `return None` block in
/// `ability_select.rs` removed this picks `Some(584)`.
#[test]
fn a_jaffa_waits_for_its_melee_swing_inside_reach() {
    let (mut mgr, mob) = jaffa_mob();
    mgr.get_entity_mut(mob)
        .unwrap()
        .abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert_eq!(choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0), None);
}

/// NM-U03: a Jaffa inside reach with its melee swing ready still swings
/// melee. Revert proof: none; the wait only applies while the swing cools.
#[test]
fn a_jaffa_swings_melee_when_ready_inside_reach() {
    let (mgr, mob) = jaffa_mob();
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0),
        Some(MELEE_AA)
    );
}

/// NM-U03: beyond reach the Jaffa projectile (584) is kept, even while the
/// melee swing cools. Revert proof: a wait at 15 m would return `None`.
#[test]
fn a_jaffa_fires_its_projectile_beyond_reach() {
    let (mut mgr, mob) = jaffa_mob();
    mgr.get_entity_mut(mob)
        .unwrap()
        .abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 15.0, 30.0),
        Some(RANGED_AA)
    );
}

/// NM-U03: a Goa'uld body keeps the D-NC4 fall-through inside reach. Revert
/// proof: a wait widened to every body would return `None`.
#[test]
fn a_goauld_body_still_falls_through_to_ranged() {
    let (mut mgr, mob) = mob_with_jaffa_set();
    let npc = mgr.get_entity_mut(mob).unwrap();
    npc.body_set = Some("BS_GoauldMale.BS_GoauldMale".to_string());
    npc.abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0),
        Some(RANGED_AA)
    );
}

/// NM-U03: a pet on the Jaffa body set is still a pet, so it keeps the
/// lowest-id walk inside reach. Revert proof: without the `is_pet` guard in
/// `melee_wait` this would return `None` for a cooling swing.
#[test]
fn a_jaffa_bodied_pet_keeps_the_lowest_id() {
    let (mut mgr, pet) = world_with_pet([10.0, 0.0, 10.0]);
    def_swing(&mut mgr, RANGED_AA, true);
    def_swing(&mut mgr, MELEE_AA, false);
    let npc = mgr.get_entity_mut(pet).unwrap();
    npc.abilities =
        cimmeria_entity::abilities::AbilityManager::with_abilities(&[RANGED_AA, MELEE_AA]);
    npc.body_set = Some(crate::cell::service::npc_ai::melee_wait::JAFFA_BODY_SETS[1].to_string());
    npc.abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert_eq!(
        choose_npc_ability_within_reach(pet, &mgr, 2.0, 30.0),
        Some(RANGED_AA)
    );
}

/// NM-U03: the predicate is true inside melee reach and false beyond it.
#[test]
fn jaffa_waits_for_melee_only_inside_reach() {
    use crate::cell::service::npc_ai::melee_wait::jaffa_waits_for_melee;
    let (mgr, mob) = jaffa_mob();
    assert!(jaffa_waits_for_melee(mob, &mgr, 2.0, 30.0));
    assert!(!jaffa_waits_for_melee(mob, &mgr, 15.0, 30.0));
}

/// NM-U03 (D-NM89): the hold wakes a waiting Jaffa at its melee cooldown
/// expiry (NM-A15) and does nothing for a non-Jaffa body. Revert proof:
/// without the `schedule_next_cast` call in `hold_for_melee_swing`,
/// `ai_retry_at` stays `None` and the first assert fails.
#[test]
fn hold_for_melee_swing_schedules_a_wake_only_for_a_waiting_jaffa() {
    use crate::cell::service::npc_ai::melee_wait::hold_for_melee_swing;
    let (mut mgr, mob) = jaffa_mob();
    mgr.get_entity_mut(mob)
        .unwrap()
        .abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert!(hold_for_melee_swing(mob, &mut mgr, 2.0, 30.0));
    assert!(mgr.get_entity(mob).unwrap().ai_retry_at.is_some());
    assert!(mgr.pending_ai_retries.contains(&mob));

    let (mut mgr, mob) = mob_with_jaffa_set();
    mgr.get_entity_mut(mob)
        .unwrap()
        .abilities
        .start_ability_cooldown(MELEE_AA, std::time::Duration::from_secs(60));
    assert!(!hold_for_melee_swing(mob, &mut mgr, 2.0, 30.0));
    assert!(mgr.get_entity(mob).unwrap().ai_retry_at.is_none());
    assert!(!mgr.pending_ai_retries.contains(&mob));
}

/// NM-U03 (D-NM89): a Jaffa body whose set holds no melee ability never
/// waits, so it keeps firing inside reach. Revert proof: a predicate that
/// ignores the melee-ability check returns `None` here and the assert fails.
#[test]
fn a_jaffa_body_without_a_melee_ability_still_fires_inside_reach() {
    let (mut mgr, mob) = jaffa_mob();
    mgr.get_entity_mut(mob).unwrap().abilities =
        cimmeria_entity::abilities::AbilityManager::with_abilities(&[RANGED_AA]);
    assert_eq!(
        choose_npc_ability_within_reach(mob, &mgr, 2.0, 30.0),
        Some(RANGED_AA)
    );
}
