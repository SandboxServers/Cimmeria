//! NM-J22 (D-NM99): the cover step reads the NPC's tactical band, not the
//! chosen ability's range. TEST ONLY / NOT TESTED LIVE: these run the
//! Castle fixture and the real AI tick, not a live client.
//!
//! - a hybrid NPC (584 ranged, 710 melee) too close for melee takes cover in
//!   its ranged band, so the pick is the far node;
//! - a hybrid inside its melee reach asks for no cover slot;
//! - a melee NPC with a beneficial heal (NM-J23) asks for no cover slot;
//! - a hybrid that closes to melee while holding a slot releases it (NM-J27).

use cimmeria_common::Vector3;
use cimmeria_entity::abilities::{AbilityDef, AbilityType, EffectDef, EF_BENEFICIAL_EFFECT};
use cimmeria_entity::cell_entity::AiState;

use super::{add_npc, add_threat_player, ai_tick, castle_mgr, rows, NPC, PLAYER};
use crate::cell::cover::{Cover, CoverHeight, CoverNode, CoverQuality};
use crate::cell::service::npc_ai::walk_fire::set_hybrid_walk_fire_for_test;
use crate::cell::space_manager::SpaceManager;
use crate::test_support::{Captured, LogCapture, LogCaptureGuard};

/// The seeded ranged auto-attack: `is_ranged`, `max_range` 0 (the seed's
/// sentinel for `NPC_ATTACK_RANGE`).
const RANGED: i32 = 584;
/// The seeded melee swing.
const MELEE: i32 = 710;
/// NM-J23: a Heal-typed beneficial ability, `is_ranged` (the old reading
/// made it a ranged attack).
const HEAL: i32 = 9001;
/// NM-J23: the `HealHealth` effect of `HEAL`, with the beneficial bit.
const HEAL_EFFECT: i32 = 9201;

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

/// A cover node on world 8 at `x`, on the X axis.
fn node(chunk_id: i32, node_id: i32, x: f32) -> CoverNode {
    CoverNode {
        chunk_id,
        node_id,
        world_id: 8,
        pos: Vector3::new(x, 0.0, 0.0),
        orient: 0.0,
        height: CoverHeight::Mid,
        quality: CoverQuality::Good,
        width: 1.0,
        tail: [0; 4],
    }
}

/// A Castle fight: a cover-using, mobile NPC at the origin that knows both
/// 584 and 710, the given cover `nodes`, and a threat player at `player`.
fn fight(nodes: Vec<CoverNode>, player: [f32; 3]) -> SpaceManager {
    let mut mgr = castle_mgr();
    mgr.cover = Cover::from_loaded(Vec::new(), nodes);
    mgr.ability_defs.insert(RANGED, def(RANGED, true));
    mgr.ability_defs.insert(MELEE, def(MELEE, false));
    add_npc(&mut mgr, "Castle", [0.0; 3], None, AiState::Fighting);
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.use_cover = true;
        npc.is_stationary = false;
        npc.abilities.add_ability(RANGED);
        npc.abilities.add_ability(MELEE);
    }
    add_threat_player(&mut mgr, "Castle", player);
    mgr
}

/// Every `npc_ai` row whose `decision_outcome` is `outcome`.
fn outcome_rows(logs: &LogCaptureGuard, outcome: &str) -> Vec<Captured> {
    rows(logs, "npc_ai", "decision")
        .into_iter()
        .filter(|c| c.has_field("decision_outcome", outcome))
        .collect()
}

/// Revert: today a hybrid is not `ranged_only`, takes the short-walk pick
/// (chunk 800001, 5 u out, `engage_band=false`). With the band, the NPC is
/// at 8 m in its ranged band and the pick is the far node, chunk 800002.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_too_close_takes_cover_in_its_band() {
    let mut mgr = fight(
        vec![node(800_001, 0, 5.0), node(800_002, 1, -12.0)],
        [8.0, 0.0, 0.0],
    );
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let picks = outcome_rows(&logs, "move_to_cover");
    assert_eq!(picks.len(), 1, "one cover pick: {:#?}", logs.all());
    assert!(
        picks[0].has_field("chunk_id", "800002"),
        "the far node is the band pick: {:#?}",
        picks[0]
    );
    assert!(
        picks[0].has_field("engage_band", "true"),
        "the pick is made in the engage band: {:#?}",
        picks[0]
    );
}

/// Revert: today a hybrid inside its melee reach takes the cover branch and
/// logs one `no_cover` row (`in_range_no_better_slot`). With the band it
/// engages in melee and asks for no cover slot. TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_in_melee_reach_asks_for_no_cover() {
    let mut mgr = fight(Vec::new(), [2.0, 0.0, 0.0]);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let asks = outcome_rows(&logs, "no_cover");
    assert!(asks.is_empty(), "no cover ask in melee: {asks:#?}");
}

/// NM-J23: a melee NPC (710) that also knows a Heal-typed beneficial ability
/// (`HEAL`, `is_ranged`) is a melee fighter, so at 8 m it asks for no cover
/// slot. With no nodes, a ranged band would log one `no_cover` row.
/// Revert: undo the J23 role change only (keep J22) and the heal makes the
/// NPC a Hybrid, so the 8 m ranged intent logs one `no_cover` row.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_melee_npc_with_a_heal_asks_for_no_cover() {
    let mut mgr = castle_mgr();
    mgr.cover = Cover::from_loaded(Vec::new(), Vec::new());
    mgr.ability_defs.insert(MELEE, def(MELEE, false));
    let mut heal = def(HEAL, true);
    heal.type_id = AbilityType::Heal;
    heal.effect_ids = vec![HEAL_EFFECT];
    mgr.ability_defs.insert(HEAL, heal);
    mgr.effect_defs.insert(
        HEAL_EFFECT,
        EffectDef {
            effect_id: HEAL_EFFECT,
            flags: EF_BENEFICIAL_EFFECT,
            script_name: Some("HealHealth".to_string()),
            ..EffectDef::default()
        },
    );
    add_npc(&mut mgr, "Castle", [0.0; 3], None, AiState::Fighting);
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.use_cover = true;
        npc.is_stationary = false;
        npc.abilities.add_ability(MELEE);
        npc.abilities.add_ability(HEAL);
    }
    add_threat_player(&mut mgr, "Castle", [8.0, 0.0, 0.0]);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let asks = outcome_rows(&logs, "no_cover");
    assert!(asks.is_empty(), "no cover ask for a melee NPC: {asks:#?}");
}

/// NM-J27 (D-NM99): a hybrid that holds a cover slot and closes inside its
/// melee reach gives the slot up on the next AI tick, with one
/// `cover.hold released` row for `melee_engage`. Revert: no release row, and
/// the slot stays reserved. TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_closing_to_melee_leaves_its_slot() {
    let mut mgr = fight(
        vec![node(800_001, 0, 5.0), node(800_002, 1, -12.0)],
        [8.0, 0.0, 0.0],
    );
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let picks = outcome_rows(&logs, "move_to_cover");
    assert_eq!(picks.len(), 1, "one cover pick: {:#?}", logs.all());
    // Two metres from the NPC: inside the melee reach, so the band is melee.
    mgr.get_entity_mut(PLAYER).unwrap().position = Vector3::new(2.0, 0.0, 0.0);
    ai_tick(&mut mgr).await;
    let released = rows(&logs, "cover.hold", "released");
    assert_eq!(released.len(), 1, "one release row: {:#?}", logs.all());
    assert!(
        released[0].has_field("reason", "melee_engage"),
        "the release names the melee band: {:#?}",
        released[0]
    );
}

/// NM-J33 (D-NM102): a hybrid walking to its cover slot at 8 m, facing its
/// target, fires 584 while it keeps its route when `CIMMERIA_HYBRID_WALK_FIRE`
/// is on. Revert: restore the old `ranged_only` gate in `fight.rs`; the
/// walking hybrid holds, and this fails with 0 `attack_while_walking` rows.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_walking_to_cover_fires_584_when_the_switch_is_on() {
    set_hybrid_walk_fire_for_test(Some(true));
    let mut mgr = fight(
        vec![node(800_001, 0, 5.0), node(800_002, 1, -12.0)],
        [8.0, 0.0, 0.0],
    );
    ai_tick(&mut mgr).await;
    crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    set_hybrid_walk_fire_for_test(None);
    let shots = outcome_rows(&logs, "attack_while_walking");
    assert_eq!(shots.len(), 1, "one walking shot: {:#?}", logs.all());
    assert!(shots[0].has_field("ability_id", "584"), "{:#?}", shots[0]);
    assert!(
        !mgr.get_entity(NPC).unwrap().nav_path.is_empty(),
        "still walking"
    );
}

/// NM-J33 (D-NM102): the same walk with the switch off holds fire, and a held
/// row is logged only with the switch on, so none appears. Revert: drop the
/// `hybrid_switch_off` hold and the hybrid fires, so this fails.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_walking_to_cover_holds_fire_when_the_switch_is_off() {
    set_hybrid_walk_fire_for_test(Some(false));
    let mut mgr = fight(
        vec![node(800_001, 0, 5.0), node(800_002, 1, -12.0)],
        [8.0, 0.0, 0.0],
    );
    ai_tick(&mut mgr).await;
    crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    set_hybrid_walk_fire_for_test(None);
    assert!(
        outcome_rows(&logs, "attack_while_walking").is_empty(),
        "{:#?}",
        logs.all()
    );
    assert!(
        rows(&logs, "npc_ai", "walk_fire_held").is_empty(),
        "{:#?}",
        logs.all()
    );
}

/// NM-J33 (D-NM102): a walking hybrid inside its client melee window (reach
/// 3 from `NPC_MELEE_RANGE` + 0.5, so 3.5 m; the player is at 3.2 m) holds fire
/// with one `walk_fire_held` row and no walking shot.
/// Revert: remove the melee-window hold and the hybrid fires at 3.2 m.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_hybrid_inside_the_client_melee_window_holds_fire() {
    set_hybrid_walk_fire_for_test(Some(true));
    let mut mgr = fight(
        vec![node(800_001, 0, 5.0), node(800_002, 1, -12.0)],
        [8.0, 0.0, 0.0],
    );
    ai_tick(&mut mgr).await;
    mgr.get_entity_mut(PLAYER).unwrap().position = Vector3::new(3.2, 0.0, 0.0);
    crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    set_hybrid_walk_fire_for_test(None);
    assert!(
        outcome_rows(&logs, "attack_while_walking").is_empty(),
        "{:#?}",
        logs.all()
    );
    let held = rows(&logs, "npc_ai", "walk_fire_held");
    assert_eq!(held.len(), 1, "{:#?}", logs.all());
    assert!(
        held[0].has_field("reason", "client_melee_mode"),
        "{:#?}",
        held[0]
    );
}
