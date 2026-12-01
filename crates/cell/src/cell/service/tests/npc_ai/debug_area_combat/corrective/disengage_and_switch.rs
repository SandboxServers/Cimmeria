//! NM-B08: the disengage, reset and re-aggro guards, and the two-player target
//! switch pin, on the Debug Area scene (world 1300) with one humanoid (template
//! 82, spawn 13340) and one creature (template 71, spawn 13312).
//!
//! Guards (real assertions, run before wave B changes movement): a player out
//! of leash range ends the combat and the NPC walks home; it arrives Idle at
//! spawn; a Hostile NPC re-aggroes a player who returns once the arrival
//! suppression ends; a killed NPC leaves the player's combat state and clears
//! the killer's stored target. The respawn and loot guard (5) lives in
//! `loot_and_respawn`. The switch test is an investigation pin: it records what
//! today's code sends and changes no runtime code. Revert proofs are listed per
//! test, in its doc comment.
//!
//! TEST ONLY / NOT TESTED LIVE. Evidence: `docs/analysis/npc-combat-master/`.

use super::super::PLAYER;
use super::super::{add_player, navmesh, npc_id, reset_idle, scan, scene, world_records};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{force_ai_state, npc_ai_tick};
use crate::cell::spawner::SpawnRecord;
use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::{AiState, MobAggression};
use cimmeria_entity::navigation::NavMesh;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

/// The humanoid (template 82, spawn 13340) and the creature (template 71, spawn 13312).
pub(super) const HUMANOID_SPAWN: i32 = 13340;
pub(super) const CREATURE_SPAWN: i32 = 13312;
/// The second player of the switch pin and of guard 4.
const PLAYER_B: u32 = 2;
/// The leash radius an NPC without a template `leash_distance` uses (aggro.rs).
const DEFAULT_LEASH: f32 = 50.0;

pub(super) fn record(records: &[SpawnRecord], spawn_id: i32) -> &SpawnRecord {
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
    let _ = ai_tick_msgs(mgr).await;
}

/// One full AI tick, returning every message it sent.
async fn ai_tick_msgs(mgr: &mut crate::cell::space_manager::SpaceManager) -> Vec<CellToBaseMsg> {
    let (tx, mut rx) = mpsc::channel(4096);
    npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
    // NM-A10: finish the turn the aim gate held
    crate::cell::service::tests::npc_ai::debug_area_combat::aim::finish_aim(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
    let mut out = Vec::new();
    while let Ok(m) = rx.try_recv() {
        out.push(m);
    }
    out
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
/// and the NPC does not teleport. Revert proof: setting
/// `leash.distance_override = Some(f32::INFINITY)` in `out_of_leash_scene`
/// makes the NPC keep fighting, so the Leashing assert fails.
#[tokio::test]
async fn disengage_out_of_leash_ends_the_combat() {
    let records = world_records();
    for spawn in [HUMANOID_SPAWN, CREATURE_SPAWN] {
        let Some((mut mgr, npc, _)) = out_of_leash_scene(&records, spawn) else {
            return;
        };
        let before = mgr.get_entity(npc).unwrap().position;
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
        assert!(
            horizontal(&e.position, &before) < 1.0,
            "spawn {spawn} did not teleport"
        );
    }
}

/// Guard 2 (row 10, return): the NPC walks its route home one step at a time,
/// arrives Idle at its spawn, heals to full and has no route left. Revert
/// proof: the same infinite leash override makes `walk_home` or the Leashing
/// assert fail.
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

/// Guard 3 (row 11, re-aggro): a Hostile NPC at home re-aggroes a player who
/// returns once the arrival suppression ends. The seeded spawns are Neutral
/// (`aggression_override = 3`) and stay Idle (same class and status as the
/// rest); Hostile is a test-only override on the test NPC. Order per spawn:
/// (a) suppression armed: a near player is not engaged; (b) suppression
/// cleared by hand (its clock is the production one), player outside aggro:
/// not engaged; (c) player near, seeded Neutral restored: stays Idle; (d)
/// Hostile again: engaged, targeting the player. Which NPC UAT row 11 used is
/// UNRESOLVED, Not tested. Revert proofs: deleting the `if suppressed { .. }`
/// branch in `idle_aggro.rs` fails (a); making `is_hostile_to_players` return
/// `false` fails (d).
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
        let nav = nav.as_ref().unwrap();
        let aggro = record(&records, spawn).aggro_radius.unwrap_or(10.0);

        // (a) The seed is Neutral; the arrival suppression is armed and holds.
        let seeded = mgr.get_entity(npc).unwrap().aggro.override_level;
        assert_eq!(
            seeded,
            Some(MobAggression::Neutral),
            "spawn {spawn} is seeded Neutral"
        );
        assert!(
            mgr.get_entity(npc)
                .unwrap()
                .leash
                .reaggro_suppressed_until
                .is_some(),
            "spawn {spawn}: arrival arms the suppression"
        );
        reset_idle(&mut mgr, [npc]);
        mgr.get_entity_mut(npc).unwrap().aggro.override_level = Some(MobAggression::Hostile);
        let near = east_of(nav, home, 2.0);
        mgr.update_entity_position(PLAYER, [near.x, near.y, near.z], [0, 0, 0], [0.0; 3]);
        let _ = mgr.compute_aoi_changes();
        let (engaged, _) = scan(&mut mgr, npc).await;
        assert!(!engaged, "spawn {spawn}: arrival suppression holds");

        // (b) Suppression over, player outside the aggro radius.
        mgr.get_entity_mut(npc)
            .unwrap()
            .leash
            .reaggro_suppressed_until = None;
        let far = east_of(nav, home, aggro + 25.0);
        mgr.update_entity_position(PLAYER, [far.x, far.y, far.z], [0, 0, 0], [0.0; 3]);
        let _ = mgr.compute_aoi_changes();
        let (engaged, _) = scan(&mut mgr, npc).await;
        assert!(
            !engaged,
            "spawn {spawn}: a Hostile NPC ignores a player outside aggro"
        );

        // (c) Player back near; the seeded Neutral stays Idle.
        mgr.update_entity_position(PLAYER, [near.x, near.y, near.z], [0, 0, 0], [0.0; 3]);
        let _ = mgr.compute_aoi_changes();
        mgr.get_entity_mut(npc).unwrap().aggro.override_level = seeded;
        let (engaged, _) = scan(&mut mgr, npc).await;
        assert!(!engaged, "spawn {spawn}: seeded Neutral stays Idle");
        // (d) Hostile re-aggroes the returning player.
        mgr.get_entity_mut(npc).unwrap().aggro.override_level = Some(MobAggression::Hostile);
        let (engaged, targets) = scan(&mut mgr, npc).await;
        assert!(engaged, "spawn {spawn} re-aggroes the returning player");
        assert_eq!(targets, vec![PLAYER], "spawn {spawn} targets the player");
    }
}

/// Guard 4 (row 12): an NPC killed in combat leaves the player's combat state,
/// and the killer's stored target is cleared; another player's stays. Revert
/// proofs: commenting out `space_mgr.clear_target_of(.., "target_killed")` in
/// `abilities/death/mod.rs` fails the target assert.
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
        add_player(&mut mgr, PLAYER_B, [pos.x - 3.0, pos.y, pos.z]);
        let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
        for id in [PLAYER, PLAYER_B] {
            mgr.get_entity_mut(id).unwrap().current_target_id = Some(npc as i32);
        }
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
            "spawn {spawn}: the corpse leaves the player's combat state"
        );
        assert_eq!(
            mgr.get_entity(PLAYER).unwrap().current_target_id,
            None,
            "spawn {spawn}: the killer's stored target is cleared"
        );
        assert_eq!(
            mgr.get_entity(PLAYER_B).unwrap().current_target_id,
            Some(npc as i32),
            "spawn {spawn}: another player's target is untouched"
        );
    }
}

/// `ON_TARGET_UPDATE` sends in `msgs`, as sorted `(witness, target)`.
fn target_updates(msgs: &[CellToBaseMsg], npc: u32) -> Vec<(u32, i32)> {
    let mut out: Vec<(u32, i32)> = msgs
        .iter()
        .filter_map(|m| match m {
            CellToBaseMsg::WitnessEntityMethod {
                witness_id,
                entity_id,
                method_index: crate::mercury::method_idx::ON_TARGET_UPDATE,
                args,
                ..
            } if *entity_id == npc => Some((
                *witness_id,
                i32::from_le_bytes(args[..4].try_into().unwrap()),
            )),
            _ => None,
        })
        .collect();
    out.sort_unstable();
    out
}

/// Investigation (NM-B08): pins current behaviour; TEST ONLY, not a fix.
///
/// Two players on the humanoid: A attacks first (threat 10), then B deals more
/// (threat 50), an NPC tick after each. Observed `onTargetUpdate` sends: tick 1
/// names A to both players, tick 2 names B to both (`select_target` takes the
/// highest threat). Facing is not written by the fight tick today; NM-B02 owns
/// it, so `direction` stays zero. Revert proof: `.max_by` to `.min_by` at
/// `fight_target.rs:86` fails the tick-2 assert.
#[tokio::test]
async fn investigation_two_player_switch_follows_the_higher_threat() {
    let records = world_records();
    let Some(mut mgr) = scene(&records) else {
        return;
    };
    let r = record(&records, HUMANOID_SPAWN);
    let npc = npc_id(r);
    let p = mgr.get_entity(npc).unwrap().position;
    add_player(&mut mgr, PLAYER, [p.x + 3.0, p.y, p.z]);
    add_player(&mut mgr, PLAYER_B, [p.x - 3.0, p.y, p.z]);
    let _ = mgr.compute_aoi_changes();
    let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER, npc);
    force_ai_state(mgr.get_entity_mut(npc).unwrap(), AiState::Fighting);
    mgr.get_entity_mut(npc)
        .unwrap()
        .threat_list
        .insert(PLAYER, 10.0);

    let msgs = ai_tick_msgs(&mut mgr).await;
    assert_eq!(
        target_updates(&msgs, npc),
        vec![(PLAYER, PLAYER as i32), (PLAYER_B, PLAYER as i32)],
        "tick 1 names A to both players"
    );
    {
        let e = mgr.get_entity(npc).unwrap();
        assert_eq!(e.ai_state(), AiState::Fighting, "after A's tick");
        assert_eq!(e.direction, Vector3::new(0.0, 0.0, 0.0), "facing after A");
    }
    let _ = crate::cell::combat::enter_player_combat(&mut mgr, PLAYER_B, npc);
    mgr.get_entity_mut(npc)
        .unwrap()
        .threat_list
        .insert(PLAYER_B, 50.0);
    let msgs = ai_tick_msgs(&mut mgr).await;
    assert_eq!(
        target_updates(&msgs, npc),
        vec![(PLAYER, PLAYER_B as i32), (PLAYER_B, PLAYER_B as i32)],
        "tick 2 names B to both players"
    );
    let e = mgr.get_entity(npc).unwrap();
    assert_eq!(e.ai_state(), AiState::Fighting, "after B passes A");
    assert_eq!(e.threat_list.get(&PLAYER), Some(&10.0), "A keeps threat 10");
    assert_eq!(
        e.threat_list.get(&PLAYER_B),
        Some(&50.0),
        "B holds threat 50"
    );
    // Facing is not written by the fight tick today; NM-B02 owns it.
    assert_eq!(e.direction, Vector3::new(0.0, 0.0, 0.0), "facing after B");
}
