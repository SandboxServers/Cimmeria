//! NX-14 tests: the Titan's phase switch, its gating and its resets. No DB:
//! the NPC is built in memory with the four kit abilities.

use std::collections::HashMap;

use cimmeria_entity::abilities::{AbilityDef, EffectDef, EF_DONT_USE_QR};
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::{ability_allowed, on_npc_cast, Phase, TitanState, CREATE_TASKER, DETONATE_TASKER};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;
use crate::test_support::{LogCapture, LogCaptureGuard};

const TITAN: u32 = 600;
const MOB: u32 = 601;
/// The player inside the tasker radius, and the one outside it.
const PLAYER_IN: u32 = 602;
const PLAYER_OUT: u32 = 603;
/// Effect 9174's health damage, and the effect's id.
const BLAST_DAMAGE: i32 = 40;
const BLAST_EFFECT: i32 = 9174;

fn world() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces>
        <Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" />
        </Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#,
    )
    .unwrap();
    mgr
}

/// An NPC at `hp`/100 health; a Titan when `kit` is set.
fn add_npc(mgr: &mut SpaceManager, id: u32, hp: i32, kit: bool) {
    mgr.spawn_npc(id, "Agnos", [0.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let e = mgr.get_entity_mut(id).unwrap();
    if let Some(h) = e.stats.get_mut(cimmeria_entity::stats::HEALTH) {
        h.update(0, hp, 100);
        h.clear_dirty();
    }
    if kit {
        for a in [3500, 3501, CREATE_TASKER, DETONATE_TASKER] {
            e.abilities.add_ability(a);
        }
    }
}

fn set_health(mgr: &mut SpaceManager, id: u32, hp: i32) {
    let h = mgr
        .get_entity_mut(id)
        .unwrap()
        .stats
        .get_mut(cimmeria_entity::stats::HEALTH)
        .unwrap();
    h.update(0, hp, 100);
}

fn phase(mgr: &SpaceManager) -> Option<Phase> {
    mgr.get_entity(TITAN)
        .unwrap()
        .extensions
        .get::<TitanState>()
        .map(|s| s.phase)
}

async fn tick_phase(mgr: &mut SpaceManager) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(64);
    super::tick_phase(TITAN, &tx, mgr).await;
    drop(tx);
    let mut out = Vec::new();
    while let Some(m) = rx.recv().await {
        out.push(m);
    }
    out
}

fn changes(logs: &LogCaptureGuard, to: &str) -> usize {
    logs.all()
        .iter()
        .filter(|r| r.has_field("event", "creature_stance_changed") && r.has_field("to", to))
        .count()
}

#[tokio::test]
async fn titan_switches_phase_once_at_half_health() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    let logs = LogCapture::install();

    tick_phase(&mut mgr).await;
    assert_ne!(phase(&mgr), Some(Phase::D), "full health stays in S");

    set_health(&mut mgr, TITAN, 51);
    tick_phase(&mut mgr).await;
    assert_ne!(phase(&mgr), Some(Phase::D), "51% stays in S");

    set_health(&mut mgr, TITAN, 50);
    tick_phase(&mut mgr).await;
    assert_eq!(phase(&mgr), Some(Phase::D), "exactly half switches");
    let row = logs
        .all()
        .into_iter()
        .find(|r| r.has_field("event", "creature_stance_changed"))
        .expect("stance row");
    assert!(row.has_field("from", "S") && row.has_field("cause", "health_below_50"));
}

#[tokio::test]
async fn titan_phase_does_not_repeat() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 40, true);
    let logs = LogCapture::install();

    tick_phase(&mut mgr).await;
    tick_phase(&mut mgr).await;
    tick_phase(&mut mgr).await;
    assert_eq!(changes(&logs, "D"), 1, "one stance row");
}

#[tokio::test]
async fn phase_switch_sends_the_transition_sequence() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 40, true);
    mgr.create_entity(602, "Agnos", [1.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(602).unwrap();
    p.is_player = true;
    p.player_id = Some(902);
    mgr.connect_entity(602);
    let _ = mgr.compute_aoi_changes();

    let msgs = tick_phase(&mut mgr).await;
    let args = msgs
        .iter()
        .find_map(|m| match m {
            CellToBaseMsg::WitnessEntityMethod {
                witness_id: 602,
                entity_id: TITAN,
                method_index,
                args,
                ..
            } if *method_index == crate::mercury::method_idx::ON_SEQUENCE => Some(args.clone()),
            _ => None,
        })
        .expect("the witness receives onSequence 3034");
    assert_eq!(&args[0..4], &3034i32.to_le_bytes(), "sequence id");
    assert_eq!(
        &args[4..8],
        &(TITAN as i32).to_le_bytes(),
        "source is the Titan"
    );
    assert_eq!(
        &args[8..12],
        &(TITAN as i32).to_le_bytes(),
        "target is the Titan"
    );
}

#[tokio::test]
async fn non_titan_never_switches() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 10, false);
    assert!(tick_phase(&mut mgr).await.is_empty());
    assert_eq!(phase(&mgr), None);
}

#[test]
fn phase_s_blocks_tasker_abilities() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    add_npc(&mut mgr, MOB, 100, false);
    let titan = mgr.get_entity(TITAN).unwrap();
    assert!(ability_allowed(&mgr, titan, 3500));
    assert!(ability_allowed(&mgr, titan, 3501));
    assert!(!ability_allowed(&mgr, titan, CREATE_TASKER));
    assert!(!ability_allowed(&mgr, titan, DETONATE_TASKER));

    // A non-Titan is never blocked, whatever it knows.
    let mob = mgr.get_entity(MOB).unwrap();
    for id in [3500, CREATE_TASKER, DETONATE_TASKER] {
        assert!(ability_allowed(&mgr, mob, id));
    }

    // Phase D lifts the block.
    mgr.get_entity_mut(TITAN)
        .unwrap()
        .extensions
        .insert(TitanState {
            phase: Phase::D,
            tasker: None,
        });
    let titan = mgr.get_entity(TITAN).unwrap();
    assert!(ability_allowed(&mgr, titan, CREATE_TASKER));
}

#[test]
fn phase_s_filters_the_selector() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    // Only the tasker pair is off cooldown: the selector must find nothing.
    // A templateless spawn may carry extras such as 592, so cool every id
    // except the tasker pair.
    let abilities = &mut mgr.get_entity_mut(TITAN).unwrap().abilities;
    for id in abilities.known_ability_ids() {
        if id != CREATE_TASKER && id != DETONATE_TASKER {
            abilities.start_ability_cooldown(id, std::time::Duration::from_secs(60));
        }
    }
    let pick = crate::cell::service::npc_ai::choose_npc_ability(TITAN, &mgr);
    assert_eq!(pick, None, "phase S never picks 3502 or 3503");
}

/// A melee-range, non-ranged definition, so the melee branch of the reach
/// selector can pick the ability.
fn melee_def(id: i32) -> cimmeria_entity::abilities::AbilityDef {
    cimmeria_entity::abilities::AbilityDef {
        ability_id: id,
        name: "test".to_string(),
        cooldown: 0.5,
        warmup: 0.0,
        flags: 0,
        is_ranged: false,
        min_range: 0.0,
        max_range: 30.0,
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

#[test]
fn phase_s_filters_the_within_reach_selector() {
    use crate::cell::service::npc_ai::choose_npc_ability_within_reach as within_reach;

    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    for id in [CREATE_TASKER, DETONATE_TASKER] {
        mgr.ability_defs.insert(id, melee_def(id));
    }
    // As in `phase_s_filters_the_selector`: only the tasker pair is off cooldown.
    let abilities = &mut mgr.get_entity_mut(TITAN).unwrap().abilities;
    for id in abilities.known_ability_ids() {
        if id != CREATE_TASKER && id != DETONATE_TASKER {
            abilities.start_ability_cooldown(id, std::time::Duration::from_secs(60));
        }
    }
    // 2.0 enters the melee branch; 20.0 skips it and takes the in-reach branch.
    assert_eq!(
        within_reach(TITAN, &mgr, 2.0, 40.0),
        None,
        "melee branch, phase S"
    );
    assert_eq!(
        within_reach(TITAN, &mgr, 20.0, 40.0),
        None,
        "in-reach branch, phase S"
    );

    // Phase D lifts the block, so the same call now finds the tasker.
    into_phase_d(&mut mgr);
    assert_eq!(within_reach(TITAN, &mgr, 20.0, 40.0), Some(CREATE_TASKER));
}

fn into_phase_d(mgr: &mut SpaceManager) {
    mgr.get_entity_mut(TITAN)
        .unwrap()
        .extensions
        .insert(TitanState {
            phase: Phase::D,
            tasker: None,
        });
}

#[tokio::test]
async fn phase_resets_on_leash_and_death() {
    // Leash: a Leashing Titan with no spawn point resets in place.
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, true);
    into_phase_d(&mut mgr);
    {
        let e = mgr.get_entity_mut(TITAN).unwrap();
        e.spawn_position = None;
        crate::cell::service::npc_ai::force_ai_state(e, AiState::Leashing);
    }
    let logs = LogCapture::install();
    let (tx, _rx) = mpsc::channel(4096);
    crate::cell::service::npc_ai::npc_ai_tick_for_test(
        &tx,
        &mut mgr,
        &crate::test_support::NoContentEvents,
    )
    .await;
    assert_eq!(phase(&mgr), Some(Phase::S), "leash reset returns to S");
    assert!(logs
        .all()
        .iter()
        .any(|r| r.has_field("event", "creature_stance_changed")
            && r.has_field("cause", "leash_reset")
            && r.has_field("to", "S")));

    // Death.
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, true);
    into_phase_d(&mut mgr);
    let logs = LogCapture::install();
    let killed =
        crate::cell::abilities::kill_npc_out_of_band(TITAN, 0, false, false, &tx, &mut mgr).await;
    assert!(killed);
    assert_eq!(phase(&mgr), Some(Phase::S), "death returns to S");
    assert!(logs
        .all()
        .iter()
        .any(|r| r.has_field("event", "creature_stance_changed") && r.has_field("cause", "death")));
}

#[test]
fn reset_from_s_logs_nothing() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 100, true);
    mgr.get_entity_mut(TITAN)
        .unwrap()
        .extensions
        .insert(TitanState::default());
    let logs = LogCapture::install();
    super::on_reset(&mut mgr, TITAN, "death");
    assert_eq!(changes(&logs, "S"), 0);
}

#[tokio::test]
async fn zero_max_health_does_not_switch() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 0, true);
    let h = mgr
        .get_entity_mut(TITAN)
        .unwrap()
        .stats
        .get_mut(cimmeria_entity::stats::HEALTH)
        .unwrap();
    h.update(0, 0, 0);
    tick_phase(&mut mgr).await;
    assert_ne!(phase(&mgr), Some(Phase::D), "0/0 health is not half");
}

#[tokio::test]
async fn fight_tick_switches_the_phase() {
    let mut mgr = world();
    add_npc(&mut mgr, TITAN, 30, true);
    mgr.create_entity(602, "Agnos", [2.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(602).unwrap();
    p.is_player = true;
    p.player_id = Some(902);
    mgr.connect_entity(602);
    let _ = mgr.compute_aoi_changes();
    let titan = mgr.get_entity_mut(TITAN).unwrap();
    titan.threat_list.insert(602, 10.0);
    crate::cell::service::npc_ai::force_ai_state(titan, AiState::Fighting);

    let (tx, _rx) = mpsc::channel(4096);
    crate::cell::service::npc_ai::npc_ai_tick_for_test(
        &tx,
        &mut mgr,
        &crate::test_support::NoContentEvents,
    )
    .await;
    assert_eq!(
        phase(&mgr),
        Some(Phase::D),
        "the Fighting tick switches the Titan"
    );
}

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
