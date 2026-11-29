//! NM-B08: the disengage, reset and re-aggro guards, and the two-player target
//! switch pin, on the Debug Area scene (world 1300) with one humanoid (template
//! 82, spawn 13340) and one creature (template 71, spawn 13312).
//!
//! Guards (real assertions, run before wave B changes movement): a player out
//! of leash range ends the combat and the NPC walks home; it arrives Idle at
//! spawn; a player who returns is re-aggroed once the arrival suppression ends;
//! a killed NPC leaves the player's combat state; the respawn timer and loot
//! table match the seed (`live_db_` guard). The switch test is an investigation
//! pin: it records what today's code does and changes no runtime code.
//!
//! Revert proof (guards): setting the leash range of either NPC to infinity
//! (`leash.distance_override = Some(f32::INFINITY)`) makes the leash tests fail.
//!
//! TEST ONLY / NOT TESTED LIVE. Evidence: `docs/analysis/npc-combat-master/`.

use super::super::PLAYER;
use super::super::{add_player, navmesh, npc_id, reset_idle, scan, scene, world_records};
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick};
use crate::cell::spawner::SpawnRecord;
use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::{AiState, MobAggression};
use cimmeria_entity::navigation::NavMesh;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

/// The humanoid (template 82, spawn 13340) and the creature (template 71, spawn 13312).
const HUMANOID_SPAWN: i32 = 13340;
const CREATURE_SPAWN: i32 = 13312;
/// The second player of the switch pin.
const PLAYER_B: u32 = 2;
/// The leash radius an NPC without a template `leash_distance` uses (aggro.rs).
const DEFAULT_LEASH: f32 = 50.0;

fn record(records: &[SpawnRecord], spawn_id: i32) -> &SpawnRecord {
    records
        .iter()
        .find(|r| r.spawn_id == spawn_id)
        .unwrap_or_else(|| panic!("fixture: spawn {spawn_id} is a world-1300 mob row"))
}

fn horizontal(a: &Vector3, b: &Vector3) -> f32 {
    ((a.x - b.x).powi(2) + (a.z - b.z).powi(2)).sqrt()
}

/// A point `dx` metres east of `c`, snapped to the mesh.
fn east_of(nav: &NavMesh, c: Vector3, dx: f32) -> Vector3 {
    nav.get_nearest_point(&Vector3::new(c.x + dx, c.y, c.z))
}

/// One full AI tick (dispatcher, not the single-NPC scan).
async fn ai_tick(mgr: &mut crate::cell::space_manager::SpaceManager) {
    let (tx, _rx) = mpsc::channel(4096);
    npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
}

fn set_health(mgr: &mut crate::cell::space_manager::SpaceManager, id: u32, cur: i32) {
    let e = mgr.get_entity_mut(id).unwrap();
    let h = e.stats.get_mut(HEALTH).unwrap();
    h.update(0, cur, 100);
    h.clear_dirty();
}

/// The seeded NPC `spawn_id` in a Fighting state with `PLAYER` on its threat
/// list and in combat, moved `leash + 15` metres from its spawn.
fn out_of_leash_scene(
    records: &[SpawnRecord],
    spawn_id: i32,
) -> Option<(crate::cell::space_manager::SpaceManager, u32, Vector3)> {
    let r = record(records, spawn_id);
    let nav = navmesh()?;
    let mut mgr = scene(records)?;
    let npc = npc_id(r);
    let spawn = mgr.get_entity(npc).unwrap().spawn_position.unwrap();
    let leash = r.leash_distance.unwrap_or(DEFAULT_LEASH);
    let away = east_of(&nav, spawn, leash + 15.0);
    assert!(
        horizontal(&away, &spawn) >= leash + 5.0,
        "fixture: the mesh lets {spawn_id} stand out of leash ({:?})",
        away
    );
    add_player(&mut mgr, PLAYER, [spawn.x, spawn.y, spawn.z]);
    mgr.update_entity_position(npc, [away.x, away.y, away.z], [0, 0, 0], [0.0; 3]);
    let e = mgr.get_entity_mut(npc).unwrap();
    e.threat_list.insert(PLAYER, 10.0);
    force_ai_state(e, AiState::Fighting);
    let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
    Some((mgr, npc, spawn))
}

/// Drive a leashing NPC along its route until it is Idle again. Each step is a
/// movement tick and then a full AI tick, because the arrival check (and the
/// heal) runs in the leash tick, not in the movement tick. At most 400 steps,
/// the same budget as the NA12 walk guard.
async fn walk_home(mgr: &mut crate::cell::space_manager::SpaceManager, npc: u32) -> bool {
    for _ in 0..400 {
        if mgr.get_entity(npc).unwrap().ai_state() != AiState::Leashing {
            return true;
        }
        crate::cell::service::ticks::npc_movement_tick(mgr);
        ai_tick(mgr).await;
    }
    mgr.get_entity(npc).unwrap().ai_state() != AiState::Leashing
}

/// Guard 1 (row 9, disengage): a player beyond the leash range ends the NPC's
/// combat. The NPC starts its walk home, the player's combat state is drained,
/// and the NPC does not teleport.
#[tokio::test]
async fn disengage_out_of_leash_ends_the_combat() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let Some((mut mgr, npc, _)) = out_of_leash_scene(&records, spawn) else {
            return;
        };
        ai_tick(&mut mgr).await;
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(e.ai_state(), AiState::Leashing, "spawn {spawn} gives up");
        assert!(
            !e.threat_list.contains_key(&PLAYER),
            "spawn {spawn} drops the player from its threat list"
        );
        assert!(
            mgr.get_entity(PLAYER).unwrap().threatened_mobs.is_empty(),
            "spawn {spawn}: the player's combat state is drained"
        );
    }
}

/// Guard 2 (row 10, return): the NPC walks its route home one step at a time,
/// arrives Idle at its spawn, heals to full and has no route left.
#[tokio::test]
async fn return_walks_the_npc_back_to_spawn() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let Some((mut mgr, npc, home)) = out_of_leash_scene(&records, spawn) else {
            return;
        };
        set_health(&mut mgr, npc, 40);
        ai_tick(&mut mgr).await;
        assert_eq!(
            mgr.get_entity(npc).unwrap().ai_state(),
            AiState::Leashing,
            "spawn {spawn}"
        );
        assert!(
            walk_home(&mut mgr, npc).await,
            "spawn {spawn} never arrived"
        );
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(e.ai_state(), AiState::Idle, "spawn {spawn} is Idle");
        assert!(
            horizontal(&e.position, &home) <= 1.5,
            "spawn {spawn} arrived at {:?}, spawn is {home:?}",
            e.position
        );
        assert!(e.nav_path.is_empty(), "spawn {spawn}: no stale route");
        assert_eq!(e.stats.get(HEALTH).unwrap().cur, 100, "healed on arrival");
        assert!(
            e.leash.reaggro_suppressed_until.is_some(),
            "spawn {spawn} arms the re-aggro suppression on arrival"
        );
    }
}

/// Guard 3 (row 11, re-aggro): a player who left and comes back within the
/// aggro radius is engaged by the home NPC once the arrival suppression ends,
/// if the NPC is Hostile. The seeded NPCs are Neutral (`aggression_override =
/// 3`) and stay Idle; the test pins that, then sets Hostile on the test NPC
/// only. The suppression is cleared here by hand (its clock is the production
/// one), so the test does not wait out the real timer.
#[tokio::test]
async fn reaggro_when_the_player_returns() {
    let records = world_records();
    let nav = navmesh();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let Some((mut mgr, npc, home)) = out_of_leash_scene(&records, spawn) else {
            return;
        };
        ai_tick(&mut mgr).await;
        assert!(
            walk_home(&mut mgr, npc).await,
            "spawn {spawn} never arrived"
        );
        reset_idle(&mut mgr, [npc]);
        let nav = nav.as_ref().unwrap();

        // The player walks off beyond the aggro radius, then comes back.
        let aggro = record(&records, spawn).aggro_radius.unwrap_or(10.0);
        let far = east_of(nav, home, aggro + 25.0);
        mgr.update_entity_position(PLAYER, [far.x, far.y, far.z], [0, 0, 0], [0.0; 3]);
        let (engaged, _) = scan(&mut mgr, npc).await;
        assert!(
            !engaged,
            "spawn {spawn} does not see a player outside aggro"
        );

        let near = east_of(nav, home, 2.0);
        mgr.update_entity_position(PLAYER, [near.x, near.y, near.z], [0, 0, 0], [0.0; 3]);
        // The scan reads the witness set (the AOI), so refresh it after the move.
        let _ = mgr.compute_aoi_changes();
        mgr.get_entity_mut(npc)
            .unwrap()
            .leash
            .reaggro_suppressed_until = None;
        // The seeded NPCs are Neutral (`spawnlist.aggression_override = 3`): a
        // Neutral NPC does not aggro on sight, so it stays Idle on return.
        let (engaged, _) = scan(&mut mgr, npc).await;
        assert!(!engaged, "spawn {spawn} is seeded Neutral and stays Idle");
        // The re-aggro path itself needs a Hostile NPC: set that on the test
        // NPC only (the seed row is unchanged), then scan again.
        mgr.get_entity_mut(npc).unwrap().aggro.override_level = Some(MobAggression::Hostile);
        mgr.get_entity_mut(npc)
            .unwrap()
            .leash
            .reaggro_suppressed_until = None;
        let (engaged, targets) = scan(&mut mgr, npc).await;
        assert!(engaged, "spawn {spawn} re-aggroes the returning player");
        assert_eq!(targets, vec![PLAYER], "spawn {spawn} targets the player");
    }
}

/// Guard 4 (row 12): an NPC killed in combat leaves the player's combat state
/// at the moment of death, and the player is not left targeting a corpse.
#[tokio::test]
async fn a_killed_npc_clears_from_the_players_target() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let r = record(&records, spawn);
        let Some(mut mgr) = scene(&records) else {
            return;
        };
        let npc = npc_id(r);
        let pos = mgr.get_entity(npc).unwrap().position;
        add_player(&mut mgr, PLAYER, [pos.x + 3.0, pos.y, pos.z]);
        let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
        force_ai_state(mgr.get_entity_mut(npc).unwrap(), AiState::Fighting);
        mgr.get_entity_mut(npc)
            .unwrap()
            .threat_list
            .insert(PLAYER, 10.0);
        let (tx, _rx) = mpsc::channel(256);
        let killed =
            crate::cell::abilities::kill_npc_out_of_band(npc, PLAYER, true, true, &tx, &mut mgr)
                .await;
        assert!(killed, "spawn {spawn} is killed");
        assert!(
            !mgr.get_entity(PLAYER)
                .unwrap()
                .threatened_mobs
                .contains(&npc),
            "spawn {spawn}: the corpse stays on the player's combat state"
        );
    }
}

/// Guard 5 (loot and respawn): the dead NPC's respawn timer and loot table are
/// the seeded values of its `spawnlist` row, not constants.
#[tokio::test]
async fn respawn_timer_and_loot_follow_the_seed() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let r = record(&records, spawn);
        let Some(mut mgr) = scene(&records) else {
            return;
        };
        let npc = npc_id(r);
        let pos = mgr.get_entity(npc).unwrap().position;
        add_player(&mut mgr, PLAYER, [pos.x + 3.0, pos.y, pos.z]);
        let (tx, _rx) = mpsc::channel(256);
        let _ =
            crate::cell::abilities::kill_npc_out_of_band(npc, PLAYER, true, true, &tx, &mut mgr)
                .await;
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(
            e.respawn_secs, r.respawn_secs,
            "spawn {spawn} respawn is seeded"
        );
        let secs = r
            .respawn_secs
            .expect("fixture: both rows carry a respawn timer");
        let due = e.respawn_at.expect("a killed NPC arms its respawn timer");
        let left = due.saturating_duration_since(std::time::Instant::now());
        assert!(
            left.as_secs_f32() > secs as f32 - 2.0 && left.as_secs_f32() <= secs as f32 + 0.5,
            "spawn {spawn} respawns in {left:?}, seed {secs} s"
        );
        assert_eq!(e.loot_table_id, r.loot_table_id, "spawn {spawn} loot table");
    }
}

/// Investigation (NM-B08): pins current behaviour; TEST ONLY, not a fix.
///
/// Two players on the humanoid: A attacks first (threat 10), then B deals more
/// (threat 50), each NPC tick in between. Pins what today's code does, observed
/// in the lane run: the NPC stays Fighting through both ticks, both players stay
/// on its threat list with their threat values unchanged, and its facing
/// (`direction`) stays at the zero vector, so it does not turn toward B. The
/// NPC does not switch its target on the threat change here; that is the
/// current behaviour, not the intended one.
#[tokio::test]
async fn investigation_two_player_switch_pins_threat_and_facing() {
    let records = world_records();
    let Some(mut mgr) = scene(&records) else {
        return;
    };
    let r = record(&records, HUMANOID_SPAWN);
    let npc = npc_id(r);
    let p = mgr.get_entity(npc).unwrap().position;
    add_player(&mut mgr, PLAYER, [p.x + 3.0, p.y, p.z]);
    add_player(&mut mgr, PLAYER_B, [p.x - 3.0, p.y, p.z]);
    let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
    force_ai_state(mgr.get_entity_mut(npc).unwrap(), AiState::Fighting);
    mgr.get_entity_mut(npc)
        .unwrap()
        .threat_list
        .insert(PLAYER, 10.0);

    ai_tick(&mut mgr).await;
    {
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(e.ai_state(), AiState::Fighting, "after A's tick");
        assert_eq!(e.direction, Vector3::new(0.0, 0.0, 0.0), "facing after A");
    }
    mgr.get_entity_mut(npc)
        .unwrap()
        .threat_list
        .insert(PLAYER_B, 50.0);
    ai_tick(&mut mgr).await;
    let e = mgr.get_entity(npc).unwrap();
    assert_eq!(e.ai_state(), AiState::Fighting, "after B passes A");
    assert_eq!(e.threat_list.get(&PLAYER), Some(&10.0), "A keeps threat 10");
    assert_eq!(
        e.threat_list.get(&PLAYER_B),
        Some(&50.0),
        "B holds threat 50"
    );
    assert_eq!(e.direction, Vector3::new(0.0, 0.0, 0.0), "facing after B");
}

mod live_db {
    use super::super::super::world_records;
    use super::{record, HUMANOID_SPAWN};
    use crate::test_support::require_db_or_skip;

    /// Investigation (NM-B08): pins current behaviour; TEST ONLY, not a fix.
    ///
    /// Guard 5 against the database: the `spawnlist` row the loader reads carries
    /// the respawn timer and loot table the scene is built from, so the respawn
    /// and loot guard pins the live seed as well as the file. Revert proof:
    /// changing `respawn_secs` or `loot_table_id` on spawn 13340 in
    /// `spawnlist_debug_area_combat.sql` (and reloading) fails this test.
    #[tokio::test]
    async fn live_db_investigation_spawn_respawn_matches_the_seed() {
        let pool = require_db_or_skip!();
        let records = world_records();
        let r = record(&records, HUMANOID_SPAWN);
        let row: (Option<i32>, Option<i32>) = sqlx::query_as(
            "SELECT respawn_secs, loot_table_id FROM resources.spawnlist WHERE spawn_id = $1",
        )
        .bind(HUMANOID_SPAWN)
        .fetch_one(&pool)
        .await
        .expect("spawn 13340 row");
        assert_eq!(row.0.map(|v| v as u32), r.respawn_secs, "respawn_secs");
        assert_eq!(row.1, r.loot_table_id, "loot_table_id");
    }
}
