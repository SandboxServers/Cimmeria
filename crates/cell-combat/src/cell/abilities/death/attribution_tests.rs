//! Reward attribution through every damage path (NM-O06e; OWNER DECISION
//! D-NM63 items 10-15; RECONSTRUCTED, NOT TESTED LIVE). Each test asserts who
//! taps the NPC and who gets its XP and loot rights. The live-DB test uses the
//! seeded DoT (1879/2394) and Frag Grenade (2419/3511) from the damage seeds.

use std::collections::{BTreeMap, BTreeSet};
use std::time::{Duration, Instant};

use cimmeria_common::Vector3;
use cimmeria_entity::abilities::{AbilityDef, EffectDef, RC_HIT, TCM_AE_CONE};
use cimmeria_entity::cell_entity::{ActiveEffectInstance, PlayerIdentity};
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::*;
use crate::cell::abilities::damage_apply::apply_damage_to_target;
use crate::cell::abilities::fan_out_cone_effects;
use crate::cell::abilities::rng::pseudo_random_seed;
use crate::cell::combat::{self, HOSTILE_FACTION};
use crate::cell::effects::effect_pulse_tick;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::ownership::{EncounterOwnership, Holder, LootRights};
use crate::cell::spawner::LootTableEntry;
use crate::test_support::{
    add_pet_owner, seed_deployable, seed_pet_template, NoContentEvents, DEPLOYABLE_SPEC,
    PET_FIXTURE_TEMPLATE_ID,
};

pub(super) const OWNER: u32 = 20;
const OWNER_PID: i32 = 900;
const ATTACKER: u32 = 21;
const ATTACKER_PID: i32 = 901;
const ABILITY: i32 = 9201;
const HIT_EFFECT: i32 = 9202;
const DOT_EFFECT: i32 = 9203;
const LOOT_TABLE: i32 = 42;

/// Castle with the owner and a player attacker, a pet and a deployable of
/// the owner. A hostile mob at 100 HP with a one-entry loot table. Returns
/// `(mgr, pet, mob)`.
pub(super) fn world() -> (SpaceManager, u32, u32) {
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
    for (eid, pid, pos) in [
        (OWNER, OWNER_PID, [0.0; 3]),
        (ATTACKER, ATTACKER_PID, [1.0, 0.0, 0.0]),
    ] {
        add_pet_owner(&mut mgr, eid, "Castle", pos, 12);
        mgr.get_entity_mut(eid).unwrap().player_id = Some(pid);
    }
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    let mob = spawn_mob(&mut mgr);
    mgr.loot_tables.insert(
        LOOT_TABLE,
        vec![LootTableEntry {
            design_id: Some(7),
            min_quantity: 1,
            max_quantity: 1,
            probability: 1.0,
        }],
    );
    mgr.get_entity_mut(mob).unwrap().loot_table_id = Some(LOOT_TABLE);
    (mgr, pet, mob)
}

/// A hostile NPC at 100 HP in Castle, 4 m from the origin.
pub(super) fn spawn_mob(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Castle", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let e = mgr.get_entity_mut(id).unwrap();
    e.faction = HOSTILE_FACTION;
    e.stats.get_mut(HEALTH).unwrap().update(0, 100, 100);
    id
}

/// Registers `HIT_EFFECT` with `HealthDamage` `dmg` and an ability that runs
/// it on hit. Returns the ability.
fn arm(mgr: &mut SpaceManager, dmg: &str) -> AbilityDef {
    let mut params = std::collections::HashMap::new();
    params.insert("HealthDamage".to_string(), dmg.to_string());
    mgr.effect_defs.insert(
        HIT_EFFECT,
        EffectDef {
            effect_id: HIT_EFFECT,
            pulse_count: 1,
            pulse_duration: 0.0,
            params,
            ..Default::default()
        },
    );
    let ability = AbilityDef {
        ability_id: ABILITY,
        name: "test".to_string(),
        cooldown: 0.5,
        warmup: 0.0,
        flags: 0,
        is_ranged: false,
        min_range: 0.0,
        max_range: 30.0,
        target_type_id: 0,
        effect_ids: vec![HIT_EFFECT],
        moniker_ids: vec![],
        item_monikers: vec![],
        required_ammo: 0,
        event_set_id: None,
        velocity: 0.0,
        type_id: Default::default(),
        passive: false,
    };
    mgr.ability_defs.insert(ABILITY, ability.clone());
    ability
}

/// The first `effect_seq` for `ability_id` whose roll of `attacker` on
/// `target` is a hit.
fn hit_seq(mgr: &SpaceManager, attacker: u32, target: u32, ability_id: i32) -> u32 {
    let a = &mgr.get_entity(attacker).unwrap().stats;
    let t = &mgr.get_entity(target).unwrap().stats;
    (1..500)
        .find(|&seq| {
            let qr = combat::calculate_qr(a, t, true);
            let rc = combat::calculate_result(qr, pseudo_random_seed(attacker, ability_id, seq));
            rc.result_code == RC_HIT
        })
        .expect("a seq rolls a hit")
}

/// One hit of `attacker` on `target` through the damage seam. Returns every
/// `GrantXP` as `(entity_id, xp_amount)`.
pub(super) async fn strike(
    mgr: &mut SpaceManager,
    attacker: u32,
    target: u32,
    ability: &AbilityDef,
) -> Vec<(u32, u64)> {
    let seq = hit_seq(mgr, attacker, target, ability.ability_id);
    let (tx, mut rx) = mpsc::channel(512);
    apply_damage_to_target(
        attacker,
        target,
        ability.ability_id,
        &Some(ability.clone()),
        seq,
        false,
        &tx,
        mgr,
    )
    .await;
    grants(&mut rx)
}

/// Kills `target` as `attacker` through the resolver and returns the XP
/// grants.
async fn kill(mgr: &mut SpaceManager, target: u32, attacker: u32) -> Vec<(u32, u64)> {
    let (tx, mut rx) = mpsc::channel(512);
    let attacker_is_player = mgr.get_entity(attacker).is_some_and(|a| a.is_player);
    assert!(
        kill_npc_out_of_band(target, attacker, attacker_is_player, true, &tx, mgr).await,
        "fixture: the kill must resolve"
    );
    grants(&mut rx)
}

fn grants(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<(u32, u64)> {
    let mut out = Vec::new();
    while let Ok(m) = rx.try_recv() {
        if let CellToBaseMsg::GrantXP {
            entity_id,
            xp_amount,
            ..
        } = m
        {
            out.push((entity_id, xp_amount));
        }
    }
    out
}

fn ownership(mgr: &SpaceManager, npc: u32) -> Option<EncounterOwnership> {
    mgr.get_entity(npc)
        .and_then(|e| e.extensions.get::<EncounterOwnership>().cloned())
}

fn health(mgr: &SpaceManager, id: u32) -> i32 {
    mgr.get_entity(id).unwrap().stats.get(HEALTH).unwrap().cur
}

pub(super) fn assert_held_by(mgr: &SpaceManager, npc: u32, owner: u32) {
    let state = ownership(mgr, npc).expect("the NPC is tapped");
    assert!(
        matches!(state.holder, Holder::Player { entity_id, .. } if entity_id == owner),
        "held by {:?}, not {owner}",
        state.holder
    );
}

/// The player ids that hold the corpse's loot rights, empty when none.
fn loot_eligible(mgr: &SpaceManager, corpse: u32) -> BTreeSet<i32> {
    mgr.get_entity(corpse)
        .and_then(|e| e.extensions.get::<LootRights>())
        .map(|r| r.eligible.clone())
        .unwrap_or_default()
}

fn paid(grants: &[(u32, u64)], who: u32) -> bool {
    grants.iter().any(|&(eid, xp)| eid == who && xp > 0)
}

/// Direct path: a player's hit taps the NPC for the hitter, and the killing
/// blow pays the hitter. Revert proof: remove the `tap_after_hit` call in
/// `damage_apply/mod.rs`; the hold assertion fails.
#[tokio::test]
async fn direct_hit_taps_and_credits_the_hitter() {
    let (mut mgr, _pet, mob) = world();
    let ability = arm(&mut mgr, "500");
    let grants = strike(&mut mgr, OWNER, mob, &ability).await;
    assert_held_by(&mgr, mob, OWNER);
    assert!(
        paid(&grants, OWNER),
        "the hitter is paid the kill: {grants:?}"
    );
    assert_eq!(loot_eligible(&mgr, mob), BTreeSet::from([OWNER_PID]));
}

/// AoE path: a cone fan-out (`fan_out_cone_effects`) damages a secondary, the
/// caster is tapped for that secondary once, and the primary, which is outside
/// the fan-out, is not tapped. Revert proof: removing the `tap_after_hit` call
/// at `damage_apply/mod.rs:325` leaves the secondary untapped.
#[tokio::test]
async fn aoe_hit_taps_the_caster_once() {
    const CONE_EFFECT: i32 = 9204;
    let (mut mgr, _pet, primary) = world();
    let second = spawn_mob(&mut mgr);
    mgr.get_entity_mut(second).unwrap().position = Vector3::new(6.0, 0.0, 0.0);
    let params = std::collections::HashMap::from([("HealthDamage".to_string(), "10".to_string())]);
    mgr.effect_defs.insert(
        CONE_EFFECT,
        EffectDef {
            effect_id: CONE_EFFECT,
            ability_id: ABILITY,
            target_collection_method: TCM_AE_CONE.to_string(),
            tcm_param1: "Medium".to_string(),
            tcm_param2: "Medium".to_string(),
            params,
            ..Default::default()
        },
    );
    let ability = AbilityDef {
        effect_ids: vec![CONE_EFFECT],
        ..arm(&mut mgr, "10")
    };
    mgr.ability_defs.insert(ABILITY, ability.clone());
    let (tx, _rx) = mpsc::channel(512);
    fan_out_cone_effects(OWNER, primary, ABILITY, &Some(ability), &tx, &mut mgr).await;
    assert!(health(&mgr, second) < 100, "the cone hit landed");
    assert_held_by(&mgr, second, OWNER);
    let state = ownership(&mgr, second).unwrap();
    assert_eq!(state.contributors.len(), 1, "one tap, one contributor");
    let loss = 100 - health(&mgr, second);
    let damage = state.contributors[&OWNER_PID].damage;
    assert!(
        (damage - loss as f32).abs() < 0.01,
        "the tap counts the loss once: {damage} vs {loss}"
    );
    assert!(
        ownership(&mgr, primary).is_none(),
        "the primary is not tapped"
    );
}

/// DoT path: a DoT tick taps for its caster after the caster has left the
/// 150 m range, because the owner is paid anywhere in the space (D-NM63 item
/// 5). The later kill by another player still pays the owner. Revert proof:
/// removing the `tap_after_hit` call in `effects/pulsing/pulse.rs` leaves the
/// NPC untapped, so the hold assertion fails.
#[tokio::test]
async fn dot_tick_after_caster_left_range_still_credits_owner() {
    let (mut mgr, _pet, mob) = world();
    mgr.get_entity_mut(OWNER).unwrap().position = Vector3::new(400.0, 0.0, 0.0);
    let identity = mgr.player_identity(OWNER);
    due_dot(&mut mgr, mob, OWNER, identity, DOT_EFFECT, ABILITY).await;
    assert!(health(&mgr, mob) < 100, "the tick landed");
    assert_held_by(&mgr, mob, OWNER);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert!(paid(&grants, OWNER), "the owner is paid: {grants:?}");
    assert_eq!(loot_eligible(&mgr, mob), BTreeSet::from([OWNER_PID]));
    assert!(
        !paid(&grants, ATTACKER),
        "a non-contributing killer is not paid"
    );
}

/// Pet path: a pet's hit taps the NPC for the pet's owner player, and the
/// owner is paid when the pet lands the killing blow. Revert proof: removing
/// the tap at `damage_apply/mod.rs:325` fails the hold assertion.
#[tokio::test]
async fn pet_hit_taps_its_owner_player() {
    let (mut mgr, pet, mob) = world();
    let ability = arm(&mut mgr, "500");
    let grants = strike(&mut mgr, pet, mob, &ability).await;
    assert_held_by(&mgr, mob, OWNER);
    assert!(paid(&grants, OWNER), "the owner is paid: {grants:?}");
    assert_eq!(loot_eligible(&mgr, mob), BTreeSet::from([OWNER_PID]));
}

/// Orphaned pet: the pet is still registered but its summoner's identity no
/// longer matches the owner entity (id reuse), so `attacker_of` returns `None`
/// for a registered pet and no ownership state is written. Revert proof:
/// deleting the `None if space_mgr.pets.is_pet(attacker) => None` arm in
/// `cell-world/src/cell/ownership/mod.rs` makes the pet read as a bare NPC and
/// the assertion fails with an NPC hold.
#[tokio::test]
async fn orphaned_pet_hit_taps_nobody() {
    let (mut mgr, pet, mob) = world();
    mgr.get_entity_mut(OWNER).unwrap().player_id = Some(OWNER_PID + 2);
    let ability = arm(&mut mgr, "10");
    let _ = strike(&mut mgr, pet, mob, &ability).await;
    assert!(health(&mgr, mob) < 100, "the orphaned pet's hit landed");
    assert!(
        ownership(&mgr, mob).is_none(),
        "no hold of any kind is written"
    );
}

/// Deployable path: a deployable's hit taps the NPC for its owner player.
/// Revert proof: removing the tap at `damage_apply/mod.rs:325` fails the hold
/// assertion.
#[tokio::test]
async fn deployable_hit_taps_its_owner_player() {
    let (mut mgr, _pet, mob) = world();
    let point = Vector3 {
        x: 15.0,
        y: 0.0,
        z: 15.0,
    };
    let emitter = mgr
        .spawn_deployable(OWNER, DEPLOYABLE_SPEC, point, 0.0, Instant::now())
        .expect("fixture: the deployable is placed");
    let ability = arm(&mut mgr, "10");
    let _ = strike(&mut mgr, emitter, mob, &ability).await;
    assert!(health(&mgr, mob) < 100, "the deployable's hit landed");
    assert_held_by(&mgr, mob, OWNER);
}

/// NPC killing blow on a player-owned NPC: the owner is still paid, not the NPC.
/// Revert proof: dropping the `Holder::Player` branch of `kill_credit` in
/// `owner_credit.rs` sends the kill to the legacy rule, which pays nobody for
/// an NPC killer, so the owner assertion fails.
#[tokio::test]
async fn npc_killing_blow_on_player_owned_npc_still_credits_owner() {
    let (mut mgr, _pet, mob) = world();
    let npc = spawn_mob(&mut mgr);
    mgr.get_entity_mut(mob)
        .unwrap()
        .extensions
        .insert(EncounterOwnership {
            holder: Holder::Player {
                entity_id: OWNER,
                player_id: OWNER_PID,
            },
            tapped_at: Instant::now(),
            last_holder_damage: Instant::now(),
            last_presence: Instant::now(),
            contributors: BTreeMap::new(),
        });
    let grants = kill(&mut mgr, mob, npc).await;
    assert!(paid(&grants, OWNER), "the owner is paid: {grants:?}");
    assert!(!paid(&grants, npc), "the NPC killer is not paid");
    assert_eq!(loot_eligible(&mgr, mob), BTreeSet::from([OWNER_PID]));
}

/// Registers `effect` on `mob` as a due pulse cast by `caster` under
/// `identity` and runs one pulse tick.
pub(super) async fn due_dot(
    mgr: &mut SpaceManager,
    mob: u32,
    caster: u32,
    identity: PlayerIdentity,
    effect: i32,
    ability: i32,
) {
    mgr.effect_defs.entry(effect).or_insert_with(|| EffectDef {
        effect_id: effect,
        pulse_count: 3,
        pulse_duration: 1.0,
        params: std::collections::HashMap::from([("HealthDamage".to_string(), "4".to_string())]),
        ..Default::default()
    });
    mgr.get_entity_mut(mob)
        .unwrap()
        .active_effects
        .push(ActiveEffectInstance {
            invoker_identity: identity,
            invoker_name: None,
            cast_id: None,
            effect_id: effect,
            ability_id: ability,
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
