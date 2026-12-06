//! The encounter tap (NM-O03c, OWNER DECISION D-NM63 items 10-15), driven
//! through the real damage seam (`apply_damage_to_target`) and the DoT tick
//! (`effect_pulse_tick`, which runs `fire_pulse`). Each hook the tests pin is
//! reverted in turn to prove the test fails without it (see the worknote).

use std::collections::HashMap;
use std::time::{Duration, Instant};

use super::tests::make_ability;
use super::*;
use crate::cell::combat::HOSTILE_FACTION;
use crate::cell::effects::effect_pulse_tick;
use crate::cell::ownership::{note_damaging_hit, EncounterOwnership, Holder, TapOutcome};
use crate::test_support::{
    add_pet_owner, seed_deployable, seed_pet_template, NoContentEvents, DEPLOYABLE_SPEC,
    PET_FIXTURE_TEMPLATE_ID,
};
use cimmeria_common::Vector3;
use cimmeria_entity::abilities::{EffectDef, RC_HIT, RC_MISS};
use cimmeria_entity::cell_entity::{ActiveEffectInstance, PlayerIdentity};
use cimmeria_entity::stats::HEALTH;

const OWNER: u32 = 7;
const OWNER_PLAYER_ID: i32 = 700;
const SECOND_PLAYER: u32 = 8;
const SECOND_PLAYER_ID: i32 = 800;
const ABILITY: i32 = 9101;
const HIT_EFFECT: i32 = 9102;
const DOT_EFFECT: i32 = 9103;

/// Two players in the Castle space, a pet and a deployable of `OWNER`, a
/// hostile mob at 100 HP and a second NPC. Returns `(mgr, pet, mob, npc)`.
fn world() -> (SpaceManager, u32, u32, u32) {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID);
    seed_deployable(&mut mgr);
    add_pet_owner(&mut mgr, OWNER, "Castle", [0.0; 3], 12);
    mgr.get_entity_mut(OWNER).unwrap().player_id = Some(OWNER_PLAYER_ID);
    add_pet_owner(&mut mgr, SECOND_PLAYER, "Castle", [1.0; 3], 13);
    mgr.get_entity_mut(SECOND_PLAYER).unwrap().player_id = Some(SECOND_PLAYER_ID);
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    let mob = spawn_mob(&mut mgr);
    let npc = spawn_mob(&mut mgr);
    (mgr, pet, mob, npc)
}

/// A hostile NPC at 100 HP in the Castle space.
fn spawn_mob(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Castle", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(id).unwrap().faction = HOSTILE_FACTION;
    let h = mgr
        .get_entity_mut(id)
        .unwrap()
        .stats
        .get_mut(HEALTH)
        .unwrap();
    h.update(0, 100, 100);
    id
}

/// Register `effect` with `HealthDamage` = `dmg` (none when `None`) and an
/// ability that runs it on hit. Returns the ability.
fn arm(mgr: &mut SpaceManager, effect: i32, dmg: Option<&str>) -> AbilityDef {
    let params: HashMap<String, String> = dmg
        .map(|d| ("HealthDamage".to_string(), d.to_string()))
        .into_iter()
        .collect();
    mgr.effect_defs.insert(
        effect,
        EffectDef {
            effect_id: effect,
            pulse_count: 1,
            pulse_duration: 0.0,
            params,
            ..Default::default()
        },
    );
    let ability = make_ability(ABILITY, vec![effect]);
    mgr.ability_defs.insert(ABILITY, ability.clone());
    ability
}

/// The first `effect_seq` whose roll of `attacker` on `target` is a hit
/// (`hit`) or anything but a hit (`!hit`).
fn seq_for(mgr: &SpaceManager, attacker: u32, target: u32, hit: bool) -> u32 {
    let a = &mgr.get_entity(attacker).unwrap().stats;
    let t = &mgr.get_entity(target).unwrap().stats;
    (1..500)
        .find(|&seq| {
            let qr = combat::calculate_qr(a, t, true);
            let rc = combat::calculate_result(qr, pseudo_random_seed(attacker, ABILITY, seq));
            rc.result_code == if hit { RC_HIT } else { RC_MISS }
        })
        .expect("a seq rolls the wanted result")
}

/// One hit of `attacker` on `target` through the real damage seam.
async fn strike(
    mgr: &mut SpaceManager,
    attacker: u32,
    target: u32,
    ability: &AbilityDef,
    seq: u32,
) {
    let (tx, _rx) = mpsc::channel(256);
    apply_damage_to_target(
        attacker,
        target,
        ABILITY,
        &Some(ability.clone()),
        seq,
        false,
        &tx,
        mgr,
    )
    .await;
}

fn ownership(mgr: &SpaceManager, npc: u32) -> Option<EncounterOwnership> {
    mgr.get_entity(npc)
        .and_then(|e| e.extensions.get::<EncounterOwnership>().cloned())
}

fn health(mgr: &SpaceManager, id: u32) -> i32 {
    mgr.get_entity(id).unwrap().stats.get(HEALTH).unwrap().cur
}

fn assert_held_by(mgr: &SpaceManager, npc: u32, owner: u32) {
    let state = ownership(mgr, npc).expect("the NPC is tapped");
    assert!(
        matches!(state.holder, Holder::Player { entity_id, .. } if entity_id == owner),
        "held by {:?}, not {owner}",
        state.holder
    );
}

fn assert_untapped(mgr: &SpaceManager, npc: u32) {
    assert!(ownership(mgr, npc).is_none(), "no ownership was written");
}

/// A player's damaging hit through the seam taps the NPC for that player
/// (D-NM63 item 10).
#[tokio::test]
async fn a_player_hit_taps_the_npc() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert!(health(&mgr, mob) < 100, "the hit landed");
    assert_held_by(&mgr, mob, OWNER);
}

/// A miss taps nothing (item 11).
#[tokio::test]
async fn a_miss_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, OWNER, mob, false);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_eq!(health(&mgr, mob), 100, "the miss did no damage");
    assert_untapped(&mgr, mob);
}

/// A zero-damage hit (the full-resist case) taps nothing (item 11).
#[tokio::test]
async fn a_zero_damage_hit_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("0"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_untapped(&mgr, mob);
}

/// A heal (negative `HealthDamage`) taps nothing (item 12). The seam clamps
/// the healing loss, so the pools never fall and no loss reaches the tap.
#[tokio::test]
async fn a_heal_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    mgr.get_entity_mut(mob)
        .unwrap()
        .stats
        .get_mut(HEALTH)
        .unwrap()
        .update(0, 90, 100);
    let ability = arm(&mut mgr, HIT_EFFECT, Some("-10"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_untapped(&mgr, mob);
}

/// A buff (an effect with no damage) taps nothing (item 12).
#[tokio::test]
async fn a_buff_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, None);
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_eq!(health(&mgr, mob), 100);
    assert_untapped(&mgr, mob);
}

/// A hit the god-mode guard restores (no pool moves) taps nothing.
#[tokio::test]
async fn a_god_mode_restored_hit_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    mgr.get_entity_mut(mob).unwrap().god_mode = true;
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_eq!(health(&mgr, mob), 100, "god mode restored the pool");
    assert_untapped(&mgr, mob);
}

/// `HIT_EFFECT` with a `Suppression` script: an after-hit script, run after
/// the early tap has read the pools.
fn arm_suppression(mgr: &mut SpaceManager, dmg: Option<&str>) -> AbilityDef {
    crate::test_support::install_effect_scripts(mgr);
    let ability = arm(mgr, HIT_EFFECT, dmg);
    mgr.effect_defs.get_mut(&HIT_EFFECT).unwrap().script_name = Some("Suppression".to_string());
    ability
}

/// **The after-script tap (NM-O03c).** A `Suppression` chip (5 HEALTH, no
/// direct damage) runs after the early tap has read the pools, so the tap
/// that follows the script must take its loss.
#[tokio::test]
async fn an_after_script_chip_taps_the_npc() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm_suppression(&mut mgr, None);
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_eq!(health(&mgr, mob), 95, "Suppression chipped its default 5");
    assert_held_by(&mgr, mob, OWNER);
}

/// A direct hit and its after-script chip each tap their loss once: the
/// contribution is the whole pool loss, not the direct damage counted twice.
#[tokio::test]
async fn a_direct_hit_and_its_after_script_chip_tap_their_loss_once() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm_suppression(&mut mgr, Some("10"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    let lost = 100 - health(&mgr, mob);
    assert!(
        lost > 5,
        "the direct hit and the chip both landed; lost {lost}"
    );
    let state = ownership(&mgr, mob).expect("the NPC is tapped");
    assert_eq!(
        state.contributors[&OWNER_PLAYER_ID].damage, lost as f32,
        "the contribution is the whole loss, counted once"
    );
}

/// A pet's hit taps the NPC for the pet's owner (item 14).
#[tokio::test]
async fn a_pet_hit_taps_for_its_owner() {
    let (mut mgr, pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, pet, mob, true);
    strike(&mut mgr, pet, mob, &ability, seq).await;
    assert!(health(&mgr, mob) < 100, "the pet's hit landed");
    assert_held_by(&mgr, mob, OWNER);
}

/// A deployable's hit taps the NPC for its owner (item 14).
#[tokio::test]
async fn a_deployable_hit_taps_for_its_owner() {
    let (mut mgr, _pet, mob, _npc) = world();
    let point = Vector3 {
        x: 15.0,
        y: 0.0,
        z: 15.0,
    };
    let emitter = mgr
        .spawn_deployable(OWNER, DEPLOYABLE_SPEC, point, 0.0, Instant::now())
        .expect("fixture: the deployable is placed");
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, emitter, mob, true);
    strike(&mut mgr, emitter, mob, &ability, seq).await;
    assert!(health(&mgr, mob) < 100, "the deployable's hit landed");
    assert_held_by(&mgr, mob, OWNER);
}

/// An NPC's first hit takes an NPC hold, and a player's later hit replaces
/// it (item 15). The NPC hold pays nobody.
#[tokio::test]
async fn an_npc_hit_takes_an_npc_hold_and_a_player_hit_replaces_it() {
    let (mut mgr, _pet, mob, npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, npc, mob, true);
    strike(&mut mgr, npc, mob, &ability, seq).await;
    assert!(matches!(
        ownership(&mgr, mob).map(|s| s.holder),
        Some(Holder::Npc { .. })
    ));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    assert_held_by(&mgr, mob, OWNER);
}

/// A second player's hit contributes and never steals the hold (D-NM36).
#[tokio::test]
async fn a_second_player_does_not_steal() {
    let (mut mgr, _pet, mob, _npc) = world();
    let ability = arm(&mut mgr, HIT_EFFECT, Some("10"));
    let seq = seq_for(&mgr, OWNER, mob, true);
    strike(&mut mgr, OWNER, mob, &ability, seq).await;
    let seq = seq_for(&mgr, SECOND_PLAYER, mob, true);
    strike(&mut mgr, SECOND_PLAYER, mob, &ability, seq).await;
    assert_held_by(&mgr, mob, OWNER);
    assert_eq!(ownership(&mgr, mob).unwrap().contributors.len(), 2);
}

/// Arm a finite DoT on `mob` cast by `caster` under `identity`, due now, and
/// run one pulse tick.
async fn due_dot(mgr: &mut SpaceManager, mob: u32, caster: u32, identity: PlayerIdentity) {
    mgr.effect_defs.insert(
        DOT_EFFECT,
        EffectDef {
            effect_id: DOT_EFFECT,
            pulse_count: 3,
            pulse_duration: 1.0,
            params: HashMap::from([("HealthDamage".to_string(), "4".to_string())]),
            ..Default::default()
        },
    );
    mgr.get_entity_mut(mob)
        .unwrap()
        .active_effects
        .push(ActiveEffectInstance {
            invoker_identity: identity,
            invoker_name: None,
            cast_id: None,
            effect_id: DOT_EFFECT,
            ability_id: ABILITY,
            invoker_id: caster,
            remaining_pulses: 3,
            total_pulses: 3,
            next_pulse_at: Instant::now() - Duration::from_secs(1),
            pulse_interval_secs: 1.0,
            invoker_position_at_register: None,
        });
    let (tx, _rx) = mpsc::channel(256);
    effect_pulse_tick(&NoContentEvents, &tx, mgr).await;
}

/// A DoT tick taps the NPC for the effect's caster (item 13), through the
/// pulse path. No hit is struck first, so only the tick can tap.
#[tokio::test]
async fn a_dot_tick_taps_for_its_caster() {
    let (mut mgr, _pet, mob, _npc) = world();
    let identity = mgr.player_identity(OWNER);
    due_dot(&mut mgr, mob, OWNER, identity).await;
    assert!(health(&mgr, mob) < 100, "the tick landed");
    assert_held_by(&mgr, mob, OWNER);
}

/// A finite DoT whose caster's entity id was recycled to another player
/// does not tap the NPC for that player: the registrant's identity is gone.
#[tokio::test]
async fn a_dot_tick_does_not_tap_for_a_recycled_caster_id() {
    let (mut mgr, _pet, mob, _npc) = world();
    let registrant = PlayerIdentity {
        player_id: Some(OWNER_PLAYER_ID + 1),
        ..mgr.player_identity(OWNER)
    };
    due_dot(&mut mgr, mob, OWNER, registrant).await;
    assert!(health(&mgr, mob) < 100, "the tick landed");
    assert_untapped(&mgr, mob);
}

/// The tap writes no threat: the NPC's threat list is the same after it.
#[test]
fn the_tap_writes_no_threat() {
    let (mut mgr, _pet, mob, _npc) = world();
    mgr.get_entity_mut(mob)
        .unwrap()
        .threat_list
        .insert(SECOND_PLAYER, 3.0);
    let before = mgr.get_entity(mob).unwrap().threat_list.clone();
    let out = note_damaging_hit(&mut mgr, mob, OWNER, 5.0, Instant::now());
    assert_eq!(out, TapOutcome::Tapped);
    assert_eq!(mgr.get_entity(mob).unwrap().threat_list, before);
}

/// A player is never tapped. Direct on the tap: the duel gate refuses a
/// player-on-player hit before the seam, so the seam cannot reach this.
#[test]
fn a_player_target_is_never_tapped() {
    let (mut mgr, _pet, _mob, _npc) = world();
    let out = note_damaging_hit(&mut mgr, SECOND_PLAYER, OWNER, 5.0, Instant::now());
    assert_eq!(out, TapOutcome::Ignored);
    assert_untapped(&mgr, SECOND_PLAYER);
}
