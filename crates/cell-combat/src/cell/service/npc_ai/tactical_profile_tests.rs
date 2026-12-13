//! NM-J22 tactical profile unit tests (TEST ONLY / NOT TESTED LIVE): the mode
//! table of `tactical_profile` and the band `cover_band` reads from it (D-NM99).
//! They pin the seeded Jaffa kit shape: 584 ranged (max range 0, the
//! `NPC_ATTACK_RANGE` sentinel) and 710 melee.
//!
//! Revert proof: making `cover_band` read the chosen ability's range instead
//! of the intent's band fails `a_hybrid_at_8_m_engages_at_range_and_keeps_the_band`
//! (the attack range would be the chosen range, not the 30 m engage range);
//! dropping the `Hybrid && dist <= melee_reach` arm fails
//! `a_hybrid_at_2_m_engages_in_melee_and_skips_cover`; dropping the pet arm
//! fails `a_pet_keeps_todays_cover_inputs`.

use cimmeria_entity::abilities::{AbilityDef, AbilityType, EffectDef, EF_BENEFICIAL_EFFECT};
use cimmeria_entity::cell_entity::AiState;

use crate::cell::combat::{NPC_ATTACK_RANGE, NPC_MELEE_RANGE};
use crate::cell::space_manager::SpaceManager;
use crate::test_fixtures::npc_detectors::{add_npc, castle_mgr, NPC};

use super::ability_select::{npc_is_melee_only, npc_is_ranged_only};
use super::tactical_profile::{
    ability_role, cover_band, tactical_profile, AbilityRole, CoverBand, EngageMode, TacticalIntent,
};

/// The seeded ranged auto-attack: `is_ranged`, `max_range` 0.
const RANGED: i32 = 584;
/// The seeded melee swing.
const MELEE: i32 = 710;
/// A known ability with no def in `ability_defs`.
const NO_DEF: i32 = 9100;
/// NM-J23: a Heal-typed beneficial ability (`is_ranged`, so only its role
/// keeps it out of the ranged count).
const SUPPORT: i32 = 9101;
/// NM-J23: the effect of `SUPPORT`, a `HealHealth` script with the
/// beneficial bit.
const SUPPORT_EFFECT: i32 = 9201;
/// NM-J23: a passive ability (`is_ranged`, so only its role keeps it out).
const PASSIVE: i32 = 9102;

fn def(ability_id: i32, is_ranged: bool) -> AbilityDef {
    AbilityDef {
        ability_id,
        name: format!("Test {ability_id}"),
        cooldown: 8.0,
        warmup: 0.0,
        flags: 0,
        is_ranged,
        min_range: 0.0,
        max_range: 0.0,
        target_type_id: 0,
        effect_ids: vec![],
        moniker_ids: vec![],
        item_monikers: vec![],
        required_ammo: 0,
        event_set_id: None,
        velocity: 0.0,
        type_id: Default::default(),
        passive: false,
    }
}

/// A Castle NPC knowing `known`; 584 and 710 are in `ability_defs`, `NO_DEF`
/// is not.
fn npc_knowing(known: &[i32]) -> SpaceManager {
    let mut mgr = castle_mgr();
    mgr.ability_defs.insert(RANGED, def(RANGED, true));
    mgr.ability_defs.insert(MELEE, def(MELEE, false));
    add_npc(&mut mgr, "Castle", [0.0; 3], None, AiState::Fighting);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    for id in known {
        npc.abilities.add_ability(*id);
    }
    mgr
}

#[test]
fn an_npc_with_no_ability_has_no_mode_and_engages_at_the_default_range() {
    let mgr = npc_knowing(&[]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::None);
    assert_eq!(p.engage_range, NPC_ATTACK_RANGE);
}

/// Revert: counting a def-less ability as melee makes this `Melee`.
#[test]
fn a_known_ability_with_no_def_is_ranged() {
    let mgr = npc_knowing(&[NO_DEF]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::Ranged);
    assert_eq!(p.engage_range, NPC_ATTACK_RANGE, "a missing def is 30 m");
}

/// Revert: a hybrid read as ranged only (or melee only) fails here.
#[test]
fn a_ranged_and_a_melee_ability_make_a_hybrid() {
    let mgr = npc_knowing(&[RANGED, MELEE]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::Hybrid);
    assert_eq!(
        p.engage_range, NPC_ATTACK_RANGE,
        "584 has max range 0: 30 m"
    );
    assert_eq!(p.melee_reach, NPC_MELEE_RANGE);
}

#[test]
fn a_melee_only_npc_engages_at_its_melee_reach() {
    let mgr = npc_knowing(&[MELEE]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::Melee);
    assert_eq!(p.engage_range, NPC_MELEE_RANGE);
}

/// None and Ranged match `npc_is_ranged_only`, Melee matches `npc_is_melee_only`,
/// for the same NPC, so the walking gate and step-back keep today's reading.
#[test]
fn the_modes_agree_with_the_ranged_only_and_melee_only_tests() {
    let kits: [&[i32]; 5] = [&[], &[NO_DEF], &[RANGED], &[MELEE], &[RANGED, MELEE]];
    for known in kits {
        let mgr = npc_knowing(known);
        let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
        let ranged_like = matches!(p.mode, EngageMode::None | EngageMode::Ranged);
        assert_eq!(
            ranged_like,
            npc_is_ranged_only(NPC, &mgr),
            "ranged-only reading for {known:?}"
        );
        assert_eq!(
            p.mode == EngageMode::Melee,
            npc_is_melee_only(NPC, &mgr),
            "melee-only reading for {known:?}"
        );
    }
}

/// Revert: a cover band that reads the chosen ability (30 m here) instead of
/// the intent's band changes the melee case; this pins the band at 8 m.
#[test]
fn a_hybrid_at_8_m_engages_at_range_and_keeps_the_band() {
    let mgr = npc_knowing(&[RANGED, MELEE]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    let band = cover_band(&p, 8.0, false, NPC_ATTACK_RANGE, false, false);
    assert_eq!(band.intent, TacticalIntent::RangedEngage);
    assert_eq!(band.attack_range, 30.0);
    assert!(band.in_range);
    assert!(!band.skip_cover, "a ranged engagement asks for cover");
    assert!(band.keeps_band, "a ranged engagement keeps the ranged band");
}

/// TEST ONLY: a hybrid inside its melee reach engages in melee, skips cover
/// and keeps no band.
#[test]
fn a_hybrid_at_2_m_engages_in_melee_and_skips_cover() {
    let mgr = npc_knowing(&[RANGED, MELEE]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    let band = cover_band(&p, 2.0, false, NPC_ATTACK_RANGE, false, false);
    assert_eq!(band.intent, TacticalIntent::MeleeEngage);
    assert_eq!(band.attack_range, NPC_MELEE_RANGE);
    assert!(band.in_range);
    assert!(band.skip_cover);
    assert!(!band.keeps_band);
}

/// Revert: a pet that took the band would return the melee or range values
/// of its kit instead of the inputs it passes in.
#[test]
fn a_pet_keeps_todays_cover_inputs() {
    let mgr = npc_knowing(&[RANGED, MELEE]);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    let ranged = cover_band(&p, 8.0, true, 12.0, false, true);
    assert_eq!(
        ranged,
        CoverBand {
            intent: TacticalIntent::RangedEngage,
            attack_range: 12.0,
            in_range: true,
            skip_cover: false,
            keeps_band: true,
        }
    );
    let melee = cover_band(&p, 2.0, true, 3.0, true, false);
    assert_eq!(
        melee,
        CoverBand {
            intent: TacticalIntent::MeleeEngage,
            attack_range: 3.0,
            in_range: true,
            skip_cover: true,
            keeps_band: false,
        }
    );
}

#[test]
fn a_tactical_intent_has_its_wire_name() {
    assert_eq!(TacticalIntent::RangedEngage.as_str(), "ranged_engage");
    assert_eq!(TacticalIntent::MeleeEngage.as_str(), "melee_engage");
}

/// NM-J23: the test defs `SUPPORT` (beneficial, Heal-typed, `is_ranged`) and
/// `PASSIVE` (passive, `is_ranged`) on top of the seeded 584 and 710.
fn add_support_and_passive_defs(mgr: &mut SpaceManager) {
    mgr.effect_defs.insert(
        SUPPORT_EFFECT,
        EffectDef {
            effect_id: SUPPORT_EFFECT,
            flags: EF_BENEFICIAL_EFFECT,
            script_name: Some("HealHealth".to_string()),
            ..EffectDef::default()
        },
    );
    let mut support = def(SUPPORT, true);
    support.type_id = AbilityType::Heal;
    support.effect_ids = vec![SUPPORT_EFFECT];
    mgr.ability_defs.insert(SUPPORT, support);
    let mut passive = def(PASSIVE, true);
    passive.passive = true;
    mgr.ability_defs.insert(PASSIVE, passive);
}

/// Revert: dropping the passive arm makes `PASSIVE` a ranged attack, and
/// dropping the beneficial arm makes `SUPPORT` one too.
#[test]
fn each_ability_has_its_role() {
    let mut mgr = npc_knowing(&[]);
    add_support_and_passive_defs(&mut mgr);
    assert_eq!(ability_role(None, &mgr), AbilityRole::Unknown);
    let role = |id: i32| ability_role(mgr.ability_defs.get(&id), &mgr);
    assert_eq!(role(RANGED), AbilityRole::AttackRanged);
    assert_eq!(role(MELEE), AbilityRole::AttackMelee);
    assert_eq!(role(SUPPORT), AbilityRole::Support);
    assert_eq!(role(PASSIVE), AbilityRole::Passive);
}

/// Revert: counting `SUPPORT` as a ranged ability makes this a Hybrid.
#[test]
fn a_support_ability_does_not_make_a_melee_npc_a_ranged_fighter() {
    let mut mgr = npc_knowing(&[MELEE, SUPPORT, PASSIVE]);
    add_support_and_passive_defs(&mut mgr);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::Melee);
    assert_eq!(p.engage_range, NPC_MELEE_RANGE);
}

/// Revert: counting `PASSIVE` or `SUPPORT` as ranged makes this `Ranged`.
#[test]
fn a_passive_and_a_support_alone_leave_the_npc_with_no_mode() {
    let mut mgr = npc_knowing(&[PASSIVE, SUPPORT]);
    add_support_and_passive_defs(&mut mgr);
    let p = tactical_profile(NPC, &mgr, NPC_ATTACK_RANGE);
    assert_eq!(p.mode, EngageMode::None);
    assert_eq!(p.engage_range, NPC_ATTACK_RANGE);
}
