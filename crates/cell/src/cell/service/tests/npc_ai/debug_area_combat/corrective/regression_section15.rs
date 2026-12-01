//! NM-G08 regression guards for review 3 § 15 (items 15.2, 15.19 and 15.20), on
//! the Debug Area fight space with the seeded templates, abilities and effects.
//!
//! The Bull Jaffa (template 1455, ability set 390: 733 Fists Melee AA) and the
//! Carnosaur (template 1559, ability set 381: 983 Bite) are the visual-lineup
//! rows the spec calls 82 and 71 (`entity_templates_debug_area_lineup.sql`).
//! Guard 1 pins player death and Release, guard 2 pins several attackers, and
//! guard 3 pins the seeded cooldowns. Each is a live-DB test that skips
//! without a database.

use std::path::Path;
use std::time::Instant;

use super::super::live_db::{fight_space, set_pools, spawn};
use super::super::PLAYER;
use crate::cell::abilities::resolve_death_for_test;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;
use cimmeria_entity::abilities::{AbilityManager, RC_MISS};
use cimmeria_entity::cell_entity::AiState;
use tokio::sync::mpsc;

/// The Bull Jaffa (template 1455, lineup spawn 13915), ability 733.
const BULL: u32 = 400_082;
const BULL_TEMPLATE: i32 = 1455;
const BULL_ABILITIES: [i32; 1] = [733];
/// The Carnosaur (template 1559, lineup spawn 14019), ability 983.
const CARN: u32 = 400_071;
const CARN_TEMPLATE: i32 = 1559;
const CARN_ABILITIES: [i32; 1] = [983];

/// Make `npc` fight `player`: the threat entry and the combat set both ways.
fn engage(mgr: &mut SpaceManager, npc: u32, player: u32) {
    if let Some(e) = mgr.get_entity_mut(npc) {
        e.threat_list.insert(player, 1.0);
        force_ai_state(e, AiState::Fighting);
    }
    if let Some(p) = mgr.get_entity_mut(player) {
        p.threatened_mobs.insert(npc);
    }
}

/// One AI pass as `live_db::pass` runs it (warmups fired, cooldowns cleared),
/// returning every message it sent instead of draining them.
async fn tick(mgr: &mut SpaceManager, ids: &[u32]) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(65_536);
    let engine = cimmeria_content_engine::chain::ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    npc_ai_tick(&tx, mgr, &events).await;
    // NM-A10: finish the turn the aim gate held
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(&tx, mgr, &events)
        .await;
    for &id in ids {
        if let Some(pc) = mgr.get_entity_mut(id).and_then(|e| e.pending_cast.as_mut()) {
            pc.fire_at = Instant::now();
        }
    }
    crate::cell::abilities::warmup_tick(&tx, mgr, &events).await;
    for &id in ids {
        if let Some(e) = mgr.get_entity_mut(id) {
            e.abilities = AbilityManager::with_abilities(&e.abilities.known_ability_ids());
        }
    }
    let mut out = Vec::new();
    while let Ok(m) = rx.try_recv() {
        out.push(m);
    }
    out
}

/// Hits `attacker` landed: its `onEffectResults` with a result code other than
/// a miss. An NPC attacker has no client, so its result reaches the player as
/// a `WitnessEntityMethod` naming the attacker as `entity_id`.
fn hits_by(msgs: &[CellToBaseMsg], attacker: u32) -> usize {
    msgs.iter()
        .filter(|m| {
            matches!(
                m,
                CellToBaseMsg::WitnessEntityMethod {
                    entity_id,
                    method_index,
                    args,
                    ..
                } if *entity_id == attacker
                    && *method_index == crate::mercury::method_idx::ON_EFFECT_RESULTS
                    && args.get(16).is_some_and(|&code| code != RC_MISS)
            )
        })
        .count()
}

/// The `cooldown` column of ability `id`'s row in the shipped seed
/// (`db/resources/Abilities/Seed/abilities.sql`), read from the file itself.
fn seed_cooldown(id: i32) -> f32 {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../db/resources/Abilities/Seed/abilities.sql");
    let sql = std::fs::read_to_string(&path).expect("read abilities.sql seed");
    let start = sql
        .find(&format!("VALUES ({id}, '"))
        .unwrap_or_else(|| panic!("ability {id} has a seed row"));
    let rest = &sql[start..];
    let type_at = rest
        .find("'ABILITY_TYPE_")
        .unwrap_or_else(|| panic!("ability {id} names a type"));
    let after_type = rest[type_at..]
        .split_once("', ")
        .expect("type column is followed by the cooldown")
        .1;
    after_type
        .split(',')
        .next()
        .and_then(|v| v.trim().parse::<f32>().ok())
        .unwrap_or_else(|| panic!("ability {id} has a numeric cooldown"))
}

/// **Regression guard (15.20, player death and Release).** Bull Jaffa and
/// Carnosaur fight one player at melee range, both holding it on their threat
/// lists. The player dies (`resolve_death_for_test`): neither NPC keeps the
/// corpse on its threat list, and no NPC damages it over the next 10 AI passes.
/// Released 30 m away, outside both aggro radii, neither NPC is Fighting it
/// after 10 more passes. Revert proof: remove the two `purge_dead_target_from_threat`
/// calls in `cell-combat/src/cell/abilities/death/mod.rs` (lines 578 and 587);
/// the threat-list assert right after the death then fails (the corpse stays).
/// The no-damage assert after the death has no revert proof of its own: the
/// threat-list assert fires first. The pre-death control shows the harness
/// sees hits on the living player, so the zero count after death means something.
#[tokio::test]
async fn live_db_section15_player_death_and_release_drop_both_attackers() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, [0.0; 3]).await;
    set_pools(&mut mgr, PLAYER, 100_000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, BULL, BULL_TEMPLATE, 2.0, 0.0);
    spawn(&mut mgr, &templates, CARN, CARN_TEMPLATE, -2.0, 0.0);
    engage(&mut mgr, BULL, PLAYER);
    engage(&mut mgr, CARN, PLAYER);
    let _ = mgr.compute_aoi_changes();
    let ids = [BULL, CARN];

    // Control: the living player takes hits, so the harness can see an attack.
    let mut before = Vec::new();
    for _ in 0..10 {
        before.extend(tick(&mut mgr, &ids).await);
    }
    assert!(
        hits_by(&before, CARN) >= 1,
        "control: the Carnosaur lands a hit on the living player, so a zero after death means something"
    );
    assert!(
        hits_by(&before, BULL) >= 1,
        "control: the Bull Jaffa lands a hit on the living player"
    );

    // Death, with the killing blow from the Bull Jaffa.
    set_pools(&mut mgr, PLAYER, 0, 1000);
    let (tx, _rx) = mpsc::channel(1024);
    assert!(resolve_death_for_test(PLAYER, BULL, &tx, &mut mgr).await);
    for id in ids {
        let npc = mgr.get_entity(id).unwrap();
        assert!(
            !npc.threat_list.contains_key(&PLAYER),
            "{id}: the corpse leaves every attacker's threat list at death: {:?}",
            npc.threat_list
        );
    }

    // The corpse takes no damage over 10 AI passes.
    let mut after_death = Vec::new();
    for _ in 0..10 {
        after_death.extend(tick(&mut mgr, &ids).await);
    }
    for id in ids {
        assert_eq!(
            hits_by(&after_death, id),
            0,
            "{id} must not damage the corpse after the death tick"
        );
    }

    // Release: state flags cleared, HEALTH full, 30 m away.
    mgr.get_entity_mut(PLAYER).unwrap().clear_all_state_flags();
    set_pools(&mut mgr, PLAYER, 1000, 1000);
    mgr.update_entity_position(PLAYER, [30.0, 0.0, 0.0], [0, 0, 0], [0.0; 3]);
    let mut after_release = Vec::new();
    for _ in 0..10 {
        after_release.extend(tick(&mut mgr, &ids).await);
    }
    for id in ids {
        let npc = mgr.get_entity(id).unwrap();
        assert_ne!(
            npc.ai_state(),
            AiState::Fighting,
            "{id} must not be Fighting the released player"
        );
        assert!(
            !npc.threat_list.contains_key(&PLAYER),
            "{id} must not re-acquire the released player: {:?}",
            npc.threat_list
        );
    }
}

/// **Regression guard (15.19, several attackers).** Bull Jaffa and Carnosaur
/// fight one living player (HEALTH 100,000, so no death inside the run). Over
/// 20 AI passes both land hits. Carnosaur then dies: the dead Carnosaur lands
/// no hit over 10 passes, the Bull Jaffa still lands hits and keeps Fighting.
/// Revert proof: none of its own; reverting the threat purge fails guard 1 instead.
#[tokio::test]
async fn live_db_section15_several_attackers_both_land_and_survivor_keeps_fighting() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, [0.0; 3]).await;
    set_pools(&mut mgr, PLAYER, 100_000, 1000);
    mgr.connect_entity(PLAYER);
    spawn(&mut mgr, &templates, BULL, BULL_TEMPLATE, 2.0, 0.0);
    spawn(&mut mgr, &templates, CARN, CARN_TEMPLATE, -2.0, 0.0);
    engage(&mut mgr, BULL, PLAYER);
    engage(&mut mgr, CARN, PLAYER);
    let _ = mgr.compute_aoi_changes();
    let ids = [BULL, CARN];

    let mut before = Vec::new();
    for _ in 0..20 {
        before.extend(tick(&mut mgr, &ids).await);
    }
    assert!(hits_by(&before, CARN) >= 1, "the Carnosaur lands a hit");
    assert!(hits_by(&before, BULL) >= 1, "the Bull Jaffa lands a hit");

    // Carnosaur dies. Both NPCs are ticked, so a dead attacker that still
    // acted would show as a hit.
    set_pools(&mut mgr, CARN, 0, 1000);
    let (tx, _rx) = mpsc::channel(1024);
    assert!(resolve_death_for_test(CARN, PLAYER, &tx, &mut mgr).await);
    let mut alone = Vec::new();
    for _ in 0..10 {
        alone.extend(tick(&mut mgr, &ids).await);
    }
    assert_eq!(
        hits_by(&alone, CARN),
        0,
        "the dead Carnosaur lands no hit after its death tick"
    );
    assert!(
        hits_by(&alone, BULL) >= 1,
        "the Bull Jaffa still lands hits after the Carnosaur dies"
    );
    assert_eq!(
        mgr.get_entity(BULL).unwrap().ai_state(),
        AiState::Fighting,
        "the Bull Jaffa keeps fighting the player"
    );
}

/// **Regression guard (15.2, seeded cooldowns).** The abilities of the Bull
/// Jaffa (733) and the Carnosaur (983) as the scene loads them carry the
/// cooldown of their seed row, read from `abilities.sql` in the test. Revert
/// proof (run locally, then removed): setting the loaded cooldown of 983 to
/// 4.0 makes the final assert fail with "983 cooldown is the seed's 3".
#[tokio::test]
async fn live_db_section15_seeded_cooldowns_match_the_seed() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool).await.expect("templates");
    let mut mgr = fight_space(&pool, [0.0; 3]).await;
    spawn(&mut mgr, &templates, BULL, BULL_TEMPLATE, 2.0, 0.0);
    spawn(&mut mgr, &templates, CARN, CARN_TEMPLATE, -2.0, 0.0);

    for (id, expected) in [(BULL, BULL_ABILITIES), (CARN, CARN_ABILITIES)] {
        let known = mgr.get_entity(id).unwrap().abilities.known_ability_ids();
        for ability in expected {
            assert!(known.contains(&ability), "{id} knows ability {ability}");
            let loaded = mgr
                .ability_defs
                .get(&ability)
                .unwrap_or_else(|| panic!("ability {ability} is loaded"))
                .cooldown;
            assert_eq!(
                loaded,
                seed_cooldown(ability),
                "{ability} cooldown is the seed's {}",
                seed_cooldown(ability)
            );
        }
    }
}
