//! NX-15b tests: the Titan's cast hook (`on_npc_cast`) and the tasker
//! detonation it drives. The NPC fixtures are shared with `tests`.

use std::collections::HashMap;

use cimmeria_entity::abilities::{AbilityDef, EffectDef, EF_DONT_USE_QR};
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::tests::{add_npc, melee_def, world, TITAN};
use super::{on_npc_cast, TitanState, CREATE_TASKER, DETONATE_TASKER};
use crate::cell::space_manager::SpaceManager;
use crate::test_support::LogCapture;

/// The player inside the tasker radius, and the one outside it.
const PLAYER_IN: u32 = 602;
const PLAYER_OUT: u32 = 603;
/// Effect 9174's health damage, and the effect's id.
const BLAST_DAMAGE: i32 = 40;
const BLAST_EFFECT: i32 = 9174;
/// Player `id` at (`x`, `z`), connected, at full health.
fn add_player(mgr: &mut SpaceManager, id: u32, x: f32, z: f32) {
    mgr.create_entity(id, "Agnos", [x, 0.0, z], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(id).unwrap();
    p.is_player = true;
    p.player_id = Some(900 + id as i32);
    if let Some(h) = p.stats.get_mut(HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(id);
}

/// Effect 9174 (40 health, no QR roll so the blast always lands) and the
/// 3503 def that carries it.
fn install_blast(mgr: &mut SpaceManager) {
    let mut params = HashMap::new();
    params.insert("HealthDamage".to_string(), BLAST_DAMAGE.to_string());
    mgr.effect_defs.insert(
        BLAST_EFFECT,
        EffectDef {
            effect_id: BLAST_EFFECT,
            ability_id: DETONATE_TASKER,
            flags: EF_DONT_USE_QR,
            params,
            ..Default::default()
        },
    );
    mgr.ability_defs.insert(
        DETONATE_TASKER,
        AbilityDef {
            ability_id: DETONATE_TASKER,
            name: "Detonate Tasker".to_string(),
            cooldown: 8.0,
            warmup: 0.0,
            flags: 0,
            is_ranged: true,
            min_range: 0.0,
            max_range: 30.0,
            target_type_id: 0,
            effect_ids: vec![BLAST_EFFECT],
            moniker_ids: vec![],
            item_monikers: vec![],
            required_ammo: 0,
            event_set_id: None,
            velocity: 0.0,
            type_id: Default::default(),
            passive: false,
        },
    );
}

/// Runs the Titan's cast hook for `ability` aimed at `target`.
async fn cast(mgr: &mut SpaceManager, ability: i32, target: u32) {
    let (tx, _rx) = mpsc::channel(4096);
    on_npc_cast(TITAN, ability, target, &tx, mgr).await;
}

fn has_tasker(mgr: &SpaceManager) -> bool {
    mgr.get_entity(TITAN)
        .unwrap()
        .extensions
        .get::<TitanState>()
        .is_some_and(|s| s.tasker.is_some())
}

fn health(mgr: &SpaceManager, id: u32) -> i32 {
    mgr.get_entity(id).unwrap().stats.get(HEALTH).unwrap().cur
}

#[tokio::test]
async fn detonate_damages_players_in_radius_only() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    // The tasker marks PLAYER_IN's ground: 5 m from the origin, 9.8 m from
    // PLAYER_OUT, outside the 8 m radius.
    add_player(&mut mgr, PLAYER_IN, 3.0, 4.0);
    add_player(&mut mgr, PLAYER_OUT, 12.0, 0.0);
    install_blast(&mut mgr);
    cast(&mut mgr, CREATE_TASKER, PLAYER_IN).await;
    cast(&mut mgr, DETONATE_TASKER, PLAYER_IN).await;
    assert_eq!(health(&mgr, PLAYER_IN), 100 - BLAST_DAMAGE);
    assert_eq!(health(&mgr, PLAYER_OUT), 100);
}

#[tokio::test]
async fn create_then_detonate_clears_the_tasker() {
    let logs = LogCapture::install();
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    add_player(&mut mgr, PLAYER_IN, 3.0, 4.0);
    install_blast(&mut mgr);
    cast(&mut mgr, CREATE_TASKER, PLAYER_IN).await;
    assert!(has_tasker(&mgr), "3502 marks a tasker point");
    assert_eq!(
        logs.all()
            .iter()
            .filter(|r| r.has_field("event", "tasker_created"))
            .count(),
        1
    );
    cast(&mut mgr, DETONATE_TASKER, PLAYER_IN).await;
    assert!(!has_tasker(&mgr), "the detonation clears the tasker");
    assert!(
        logs.all()
            .iter()
            .any(|r| r.has_field("event", "tasker_detonated") && r.has_field("targets_hit", "1")),
        "the detonation logs one player hit"
    );
}

/// A player in another space is out of reach of the Titan's detonation, even
/// inside the radius (NX-15b review N1).
#[tokio::test]
async fn detonate_ignores_players_in_other_spaces() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    add_player(&mut mgr, PLAYER_IN, 3.0, 4.0);
    add_player(&mut mgr, PLAYER_OUT, 3.0, 4.0);
    mgr.get_entity_mut(PLAYER_OUT).unwrap().space_id = cimmeria_common::SpaceId(999);
    install_blast(&mut mgr);
    cast(&mut mgr, CREATE_TASKER, PLAYER_IN).await;
    cast(&mut mgr, DETONATE_TASKER, PLAYER_IN).await;
    assert_eq!(health(&mgr, PLAYER_IN), 100 - BLAST_DAMAGE);
    assert_eq!(health(&mgr, PLAYER_OUT), 100);
}

/// The fight tick's cast hook (NX-15b): a Titan in phase D that fires 3502
/// through `npc_ai_fight` marks a tasker.
#[tokio::test]
async fn fight_tick_cast_creates_the_tasker() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, true);
    add_player(&mut mgr, PLAYER_IN, 2.0, 0.0);
    mgr.ability_defs
        .insert(CREATE_TASKER, melee_def(CREATE_TASKER));
    let abilities = &mut mgr.get_entity_mut(TITAN).unwrap().abilities;
    for id in abilities.known_ability_ids() {
        if id != CREATE_TASKER {
            abilities.start_ability_cooldown(id, std::time::Duration::from_secs(60));
        }
    }
    let _ = mgr.compute_aoi_changes();
    let titan = mgr.get_entity_mut(TITAN).unwrap();
    titan.threat_list.insert(PLAYER_IN, 10.0);
    crate::cell::service::npc_ai::force_ai_state(titan, AiState::Fighting);
    // NM-A10: fixture is not about aim.
    crate::test_fixtures::aim_npc_at(&mut mgr, TITAN, PLAYER_IN);
    let (tx, _rx) = mpsc::channel(4096);
    crate::cell::service::npc_ai::npc_ai_tick_for_test(
        &tx,
        &mut mgr,
        &crate::test_support::NoContentEvents,
    )
    .await;
    assert!(
        has_tasker(&mgr),
        "the fight tick cast 3502 and the hook marked it"
    );
}

/// A dead player is not a detonation target (NX-15b review N3).
#[tokio::test]
async fn detonate_skips_dead_players() {
    let logs = LogCapture::install();
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    add_player(&mut mgr, PLAYER_IN, 3.0, 4.0);
    add_player(&mut mgr, PLAYER_OUT, 3.0, 4.0);
    mgr.get_entity_mut(PLAYER_OUT)
        .unwrap()
        .stats
        .get_mut(HEALTH)
        .unwrap()
        .update(0, 0, 100);
    install_blast(&mut mgr);
    cast(&mut mgr, CREATE_TASKER, PLAYER_IN).await;
    cast(&mut mgr, DETONATE_TASKER, PLAYER_IN).await;
    assert_eq!(health(&mgr, PLAYER_IN), 100 - BLAST_DAMAGE);
    assert_eq!(health(&mgr, PLAYER_OUT), 0);
    assert!(
        logs.all()
            .iter()
            .any(|r| r.has_field("event", "tasker_detonated") && r.has_field("targets_hit", "1")),
        "only the live player is a target"
    );
}
