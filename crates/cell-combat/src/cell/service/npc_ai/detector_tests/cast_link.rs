//! NM-J25: the AI attack row names the cast it launched. TEST ONLY / NOT
//! TESTED LIVE: this runs the Castle fixture and the real AI tick, not a
//! live client.
//!
//! A Castle NPC with a ranged def (559, 30 m) and `use_cover = false` fires
//! at a player 20 m away. The one `ai_cast_link` row carries the `cast_id`
//! of the launch's warmup `cast_phase` row, the join key `(npc_id, cast_id)`.

use cimmeria_entity::abilities::AbilityDef;
use cimmeria_entity::cell_entity::AiState;

use super::{add_npc, add_threat_player, ai_tick, castle_mgr, rows, NPC, PLAYER};
use crate::test_fixtures::aim_npc_at;
use crate::test_support::LogCapture;

/// The seeded ranged auto-attack used by the cover cadence fixtures.
const AUTO_ATTACK: i32 = 559;

fn auto_attack_def() -> AbilityDef {
    AbilityDef {
        ability_id: AUTO_ATTACK,
        name: "Auto Attack".to_string(),
        cooldown: 8.0,
        warmup: 0.0,
        flags: 0,
        is_ranged: true,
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

/// A Castle fight: a stationary NPC at the origin that knows 559, no cover,
/// aimed at a threat player 20 m away on +X.
fn fight() -> crate::cell::space_manager::SpaceManager {
    let mut mgr = castle_mgr();
    mgr.ability_defs.insert(AUTO_ATTACK, auto_attack_def());
    add_npc(&mut mgr, "Castle", [0.0; 3], None, AiState::Fighting);
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.use_cover = false;
        npc.is_stationary = true;
        npc.abilities.add_ability(AUTO_ATTACK);
    }
    add_threat_player(&mut mgr, "Castle", [20.0, 0.0, 0.0]);
    aim_npc_at(&mut mgr, NPC, PLAYER);
    mgr
}

/// Revert: with no `ai_cast_link` emit the launch has no link row and the
/// first assert fails. Without the `cast_id` field the equality fails.
/// TEST ONLY / NOT TESTED LIVE.
#[tokio::test]
async fn a_fired_launch_links_its_row_to_the_warmup_cast_id() {
    let mut mgr = fight();
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let links = rows(&logs, "npc_ai", "ai_cast_link");
    assert_eq!(links.len(), 1, "one link row per launch: {:#?}", logs.all());
    let warmups: Vec<_> = rows(&logs, "abilities.lifecycle", "cast_phase")
        .into_iter()
        .filter(|c| c.has_field("phase", "warmup") && c.has_field("caster_id", &NPC.to_string()))
        .collect();
    assert_eq!(warmups.len(), 1, "one warmup row: {:#?}", logs.all());
    let cast_id = warmups[0]
        .fields
        .get("cast_id")
        .expect("the warmup row carries cast_id");
    assert!(
        links[0].has_field("cast_id", cast_id),
        "the link names the warmup's cast: {:#?}",
        links[0]
    );
    assert!(
        links[0].has_field("tactical_intent", "ranged_engage"),
        "the link carries the band intent: {:#?}",
        links[0]
    );
}
