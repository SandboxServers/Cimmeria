//! NM-A03: the player's own melee strike (ability 594 `Strike`, the archetype
//! starter that unarmed and melee-weapon presses fire) pinned at 1.5 m and
//! 2.5 m, with and without a melee weapon, plus a ranged guard.
//!
//! The investigation tests pin today's outcome per case; they change no
//! runtime code. The guards assert real ranged landing and are the tests a
//! `check_cast_range` regression must fail.

use cimmeria_entity::abilities::{WeaponRanges, AF_USE_WEAPON_RANGE};
use cimmeria_entity::cell_entity::BandolierItem;

use super::warmup::effect_results;
use super::*;

/// `Strike` (594) as seeded (`db/resources/Abilities/Seed/abilities.sql`):
/// cooldown 1 s, flags 277 (includes `AF_USE_WEAPON_RANGE`), not ranged,
/// `max_range` 0 (the 30 m default when unarmed), no `item_monikers`.
const STRIKE: i32 = 594;

/// Pistol Shot (592), ranged. Used only by the ranged guards.
const PISTOL_SHOT: i32 = 592;

/// Fixture melee weapon. A placeholder item id with a 2 m melee reach; the
/// real melee weapon the tester held is UNRESOLVED (NM-A03 worknote).
const MELEE_ITEM: i32 = 4_100;
const MELEE: WeaponRanges = WeaponRanges {
    min_ranged: 0.0,
    max_ranged: 0.0,
    min_melee: 0.0,
    max_melee: 2.0,
};

/// Fixture ranged weapon used by the ranged-weapon guard: a 30 m ranged reach.
const RANGED_ITEM: i32 = 4_101;
const RANGED: WeaponRanges = WeaponRanges {
    min_ranged: 0.0,
    max_ranged: 30.0,
    min_melee: 0.0,
    max_melee: 2.0,
};

fn strike_def() -> AbilityDef {
    let mut def = make_ability(STRIKE, 0, 0);
    def.cooldown = 1.0;
    def.flags = AF_USE_WEAPON_RANGE;
    def.is_ranged = false;
    def
}

/// Put a fixture weapon `item_id` (with reach `weapon`) in the player's active
/// bandolier slot.
fn equip_weapon(mgr: &mut SpaceManager, entity_id: u32, weapon: WeaponRanges, item_id: i32) {
    mgr.weapon_ranges.insert(item_id, weapon);
    let p = mgr.get_entity_mut(entity_id).unwrap();
    p.active_bandolier_slot = 0;
    p.bandolier_items.insert(
        0,
        BandolierItem {
            instance_id: 78,
            item_id,
            clip_size: 0,
            default_ammo_type: 0,
            current_ammo: 0,
            cur_ammo_type: 0,
        },
    );
}

/// What a press produced for the player: whether the cast was accepted, the
/// `onErrorCode` codes sent to the player, the `onEffectResults` count, and the
/// method index of every method call sent to the player, in order.
struct Outcome {
    accepted: bool,
    error_codes: Vec<u16>,
    effect_results: usize,
    methods: Vec<u16>,
}

/// Fire `def` from player 1 at a hostile NPC `distance` metres away, with the
/// optional `(reach, item_id)` weapon equipped.
async fn press(def: &AbilityDef, distance: f32, weapon: Option<(WeaponRanges, i32)>) -> Outcome {
    let mut mgr = make_mgr();
    make_player(&mut mgr, 1, [0.0; 3]);
    if let Some((reach, item_id)) = weapon {
        equip_weapon(&mut mgr, 1, reach, item_id);
    }
    mgr.create_entity(2, "Castle_CellBlock", [distance, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(2).unwrap().faction = crate::cell::combat::HOSTILE_FACTION;
    mgr.get_entity_mut(1)
        .unwrap()
        .abilities
        .add_ability(def.ability_id);
    mgr.ability_defs.insert(def.ability_id, def.clone());
    let (tx, mut rx) = mpsc::channel(256);
    let accepted = handle_use_ability(1, def.ability_id, 2, &tx, &mut mgr).await;
    let msgs = drain(&mut rx);
    let error_codes = msgs
        .iter()
        .filter_map(|m| match m {
            CellToBaseMsg::EntityMethodCall {
                entity_id: 1,
                method_index,
                args,
            } if *method_index == method_idx::ON_ERROR_CODE && args.len() == 7 => {
                Some(u16::from_le_bytes([args[5], args[6]]))
            }
            _ => None,
        })
        .collect();
    let methods = msgs
        .iter()
        .filter_map(|m| match m {
            CellToBaseMsg::EntityMethodCall {
                entity_id: 1,
                method_index,
                ..
            } => Some(*method_index),
            _ => None,
        })
        .collect();
    Outcome {
        accepted,
        error_codes,
        effect_results: effect_results(&msgs, 1),
        methods,
    }
}

/// `CONDITION_FEEDBACK_OutsideWeaponRange` (42): the `check_cast_range` gate.
const OUTSIDE_WEAPON_RANGE: u16 = 42;

/// Investigation (NM-A03): pins current behaviour; TEST ONLY, not a fix.
/// Melee weapon equipped, target at 1.5 m: inside the 2 m melee reach, so the
/// range gate passes and the strike is accepted.
#[tokio::test]
async fn investigation_player_melee_with_weapon_at_1_5m() {
    let out = press(&strike_def(), 1.5, Some((MELEE, MELEE_ITEM))).await;
    assert!(out.accepted);
    assert_eq!(out.error_codes, Vec::<u16>::new());
    assert!(out.effect_results >= 1, "the strike must land an effect");
    // Observed: ON_TIMER_UPDATE (12), ON_EFFECT_RESULTS (14), ON_STATE_FIELD_UPDATE (19).
    // No onSequence is sent to the player (NM-A03 worknote).
    assert_eq!(out.methods, vec![12, 14, 19]);
}

/// Investigation (NM-A03): pins current behaviour; TEST ONLY, not a fix.
/// Melee weapon equipped, target at 2.5 m: past the 2 m melee reach, so
/// `check_cast_range` refuses with code 42 and nothing is charged.
#[tokio::test]
async fn investigation_player_melee_with_weapon_at_2_5m() {
    let out = press(&strike_def(), 2.5, Some((MELEE, MELEE_ITEM))).await;
    assert!(!out.accepted);
    assert_eq!(out.error_codes, vec![OUTSIDE_WEAPON_RANGE]);
}

/// Investigation (NM-A03): pins current behaviour; TEST ONLY, not a fix.
/// Unarmed, target at 1.5 m: no weapon, so the ability's own 30 m default
/// applies and the strike is accepted.
#[tokio::test]
async fn investigation_player_melee_unarmed_at_1_5m() {
    let out = press(&strike_def(), 1.5, None).await;
    assert!(out.accepted);
    assert_eq!(out.error_codes, Vec::<u16>::new());
    assert!(out.effect_results >= 1, "the strike must land an effect");
    // Observed: ON_TIMER_UPDATE (12), ON_EFFECT_RESULTS (14), ON_STATE_FIELD_UPDATE (19).
    // No onSequence is sent to the player (NM-A03 worknote).
    assert_eq!(out.methods, vec![12, 14, 19]);
}

/// Investigation (NM-A03): pins current behaviour; TEST ONLY, not a fix.
/// Unarmed, target at 2.5 m: inside the 30 m default, so accepted.
#[tokio::test]
async fn investigation_player_melee_unarmed_at_2_5m() {
    let out = press(&strike_def(), 2.5, None).await;
    assert!(out.accepted);
    assert_eq!(out.error_codes, Vec::<u16>::new());
    assert!(out.effect_results >= 1, "the strike must land an effect");
    // Observed: ON_TIMER_UPDATE (12), ON_EFFECT_RESULTS (14), ON_STATE_FIELD_UPDATE (19).
    // No onSequence is sent to the player (NM-A03 worknote).
    assert_eq!(out.methods, vec![12, 14, 19]);
}

/// Guard (NM-A03): a player's ranged cast at 10 m is accepted and lands an
/// effect result. Revert proof: with `check_cast_range` forced to refuse
/// everything, this test fails (see the NM-A03 report).
#[tokio::test]
async fn player_ranged_attack_lands_at_ten_metres() {
    let mut def = make_ability(PISTOL_SHOT, 0, 0);
    def.is_ranged = true;
    let out = press(&def, 10.0, None).await;
    assert!(out.accepted, "a 10 m ranged cast must be accepted");
    assert!(
        out.error_codes.is_empty(),
        "no refusal at 10 m; got {:?}",
        out.error_codes
    );
    assert!(
        out.effect_results >= 1,
        "the ranged cast must land an effect result"
    );
}

/// Guard (NM-A03): a player's ranged cast at 10 m with a ranged weapon (30 m
/// reach) equipped is accepted and lands an effect result. A change that
/// applies the melee reach (2 m) to ranged abilities fails it.
#[tokio::test]
async fn player_ranged_weapon_attack_lands_at_ten_metres() {
    let mut def = make_ability(PISTOL_SHOT, 0, 0);
    def.flags = AF_USE_WEAPON_RANGE;
    def.is_ranged = true;
    let out = press(&def, 10.0, Some((RANGED, RANGED_ITEM))).await;
    assert!(out.accepted, "a 10 m ranged-weapon cast must be accepted");
    assert!(
        out.error_codes.is_empty(),
        "no refusal at 10 m; got {:?}",
        out.error_codes
    );
    assert!(
        out.effect_results >= 1,
        "the ranged-weapon cast must land an effect result"
    );
}
