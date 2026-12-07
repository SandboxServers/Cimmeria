//! Reward attribution, cone AoE half (NM-O06e; OWNER DECISION D-NM63 items
//! 10-15; RECONSTRUCTED, NOT TESTED LIVE). A cone fan-out taps its caster for
//! each secondary it damages.

use cimmeria_common::Vector3;
use cimmeria_entity::abilities::{AbilityDef, EffectDef, TCM_AE_CONE};
use tokio::sync::mpsc;

use super::attribution_tests::{
    arm, assert_held_by, health, ownership, spawn_mob, world, ABILITY, OWNER, OWNER_PID,
};
use crate::cell::abilities::fan_out_cone_effects;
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
