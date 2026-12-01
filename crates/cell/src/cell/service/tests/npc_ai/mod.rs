//! `npc_ai_tick` state-machine transitions and combat-decision coverage.
//!
//! Split into per-concern submodules when the original `npc_ai.rs`
//! crossed the 700-line hard cap from `CLAUDE.md`:
//!
//! - [`state_machine`] — Fighting → Leashing (empty threat, NPC past the
//!   leash radius), dead-target prune, stationary no-pathfind, leash
//!   snap-to-spawn / heal / cooldown clear, top-threat selection, NaN-threat
//!   safety, leash witness fan-out.
//! - [`leash_reset`]   — NA12 on meshless spaces: the NPC-distance leash
//!   metric and template override, the player-combat drain and regen, the
//!   lost target, the snap fallback, the evade, the re-aggro window and the
//!   60 s aggro/leash loop guard.
//! - [`leash_walk`]    — NA12 on the real `castle_cellblock.nav`: the walk
//!   home step by step, the reset on arrival, target death, the timeout snap.
//! - [`aggression`]    — NA13 Idle proximity aggro on a meshless space:
//!   faction-derived hostility, override precedence, enum levels, the radius
//!   and vertical band, dead players and the GM `.aggro off` switch.
//! - [`aggro_castle`]  — NA13 on the real `castle_cellblock.nav`: a NID
//!   Guard at 15 u in LoS, 25 u, behind a wall, on another storey, and the
//!   fail-closed `Unknown` line of sight.
//! - [`assist`]        — NA14 same-room assist on a meshless space: the
//!   neighbour joins, no chaining, NEUTRAL / busy / other-faction / other
//!   storey / template radius / GM exclusions, content threat and proximity.
//! - [`assist_castle`] — NA14 on the real `castle_cellblock.nav`: the
//!   MessHall pair assists, the Hallway guards 18.6 u apart do not.
//! - [`stationary_facing`] — a pinned NPC turns to face its target even
//!   while holding fire (`stationary_holds`), and keeps its yaw when the
//!   target has no XZ bearing.
//! - [`stationary_los`] — a pinned NPC fires across furniture the navmesh
//!   cuts out (real `castle_cellblock.nav`, NA16); a mobile one paths round it.
//! - [`off_mesh_sentry`] — a sentry outside navmesh coverage still has line
//!   of sight (real `harset.nav`), so it does not hold fire forever.
//! - [`path_robustness`] — NA15 on the real `castle_cellblock.nav`: the
//!   partial route to another island (hold, then give up), the partial route
//!   home, the off-mesh start snap, the degenerate repath, the stop distance,
//!   the ramp repath and the off-mesh target.
//! - [`selector`]      — `choose_npc_ability` three-bucket selection
//!   (cooldown skip, all-cooling, empty-bucket fallback, ammo-bearing).
//! - [`melee_reach`]   — the reach filter H09 added on top of that
//!   partition: a melee ability is only selectable inside
//!   `NPC_MELEE_RANGE`, a mobile NPC closes the distance first, and a
//!   pinned one uses its ranged half or holds.
//! - [`ability_range`] — per-ability min/max range gating, max_range=0
//!   fallback, min-range backup waypoint, launch-failure retry schedule
//!   + sweep, missing-def fallback, stationary no-backoff.
//! - [`step_back`]     — NA32: a ranged NPC steps back from a target inside
//!   its 2 u comfort range (not melee, stationary or in cover; flanked
//!   yes), the 3 s cooldown, the dead-zone hold, and the landing and the
//!   cornered case on the real `castle_cellblock.nav`.
//! - [`attack_sequence`] — NA43 / handoff §26 test 20: a fight tick sends
//!   each AoI witness the NPC's Ability_End `onSequence`.
//! - [`combat_stance`] — a Fighting NPC is announced `BSF_InCombat` to its
//!   witnesses before its first shot (once per fight), and announced clear
//!   when it leaves the fight.
//! - [`crowd_control`] — AB-09a: a stunned NPC holds its fire until the
//!   stun's ledger entry comes off.
//! - [`stop_hygiene`]  — NA10: a stopped NPC is broadcast with zero
//!   velocity, and the leash snap keeps the spatial grid in sync.
//! - [`training_dummy`] — D-DA7: an NPC spawned from a `training_dummy`
//!   record gets the mark and dummy Health, and never fires back.
//! - [`zero_health_guard`] — a 0-HEALTH NPC gets no AI turn, and an NPC
//!   killed by an effect script's HEALTH bleed does not shoot back.
//! - [`dead_player_drop`] — NA24: a killed player leaves every threat list at
//!   death, a healed corpse still counts as dead, and the respawned player is
//!   not re-acquired by the retry sweep.
//! - [`being_follower`] — NA24: a `being`-class follower (Col Marsh) is
//!   ticked and walks; an Idle or Fighting being (a prop) is not. NA42: a
//!   damaged being takes no threat and stays in Follow.
//! - [`follow_resume`] — NA42 on the real `castle_cellblock.nav`: a mob
//!   escort hit mid-follow fights, leashes in place and resumes Follow with
//!   its target kept; with its leader gone it clears the target and idles.
//! - [`npc_vs_npc`]    — #1009 NPC-vs-NPC combat on a meshless space: hostile
//!   NPCs in range engage each other, the witness gate, friendly rows never
//!   engage, the refusal rows, the closer of a player and an NPC, a mixed
//!   player/NPC threat table across an NPC death, and no credit for an
//!   NPC-only kill through the tick.
//! - [`npc_vs_npc_budget`] — #1009 CPU budget: the NPC scan is a bounded grid
//!   query (CI guard) and the `#[ignore]`d 10 v 10 tick benchmark.
//! - [`castle_standoff`] — #1009 on the real `castle.nav` / `castle.occ`: every
//!   `Castle_Standoff_*` seed row engages a NID guard.
//! - [`debug_area_combat`] — DA-04 on the real `ihpet_crater_light.nav` /
//!   `.occ` and world-1300 cover: the Z6 arena fights and their spectators,
//!   the Z8 riflemen's cover, the Z9 lethal squad and respawn targets, and
//!   live-DB guards for the same seed.
//! - [`debug_area`] — Debug Area DA-03 on the real `ihpet_crater_light.nav` /
//!   `.occ`: the faction yard, AI behaviour slope and enemy gallery rows
//!   stand on mesh and terrain, the gallery never pulls or rallies, the pen
//!   and the assist trio engage as documented, and no station reaches another.
//! - [`live_db_npc_vs_npc`] — #1009 live-DB smoke: a seeded standoff marine and
//!   NID guard fight to a death with the seeded abilities; nobody is paid.
//!
//! Uses a non-instanced `Castle` fixture rather than the parent
//! `make_test_space_mgr` (Castle_CellBlock, instanced) so the NPC and
//! its threat targets co-locate in the same space — otherwise
//! `has_line_of_sight` falls back to true and `find_path` to None,
//! masking what the in-range / LOS branches of `npc_ai_fight` actually do.
//!
//! `make_aggression_fixture` is `pub(super)` so the sibling
//! `npc_ai_auto_aggro` module (a peer under `service::tests`) keeps
//! resolving it as `super::npc_ai::make_aggression_fixture`.

use crate::cell::space_manager::SpaceManager;
use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;

mod ability_range;
mod aggression;
mod aggro_castle;
mod assist;
mod assist_barracks;
mod assist_castle;
mod attack_sequence;
mod being_follower;
mod castle_standoff;
mod combat_stance;
mod crowd_control;
mod dead_player_drop;
mod debug_area;
mod debug_area_combat;
mod despawning_release;
mod facing_gate;
mod facing_gate_scenarios;
mod follow_resume;
mod lab_dummy;
mod leash_reset;
mod leash_walk;
mod leg_rows;
mod live_db_npc_vs_npc;
mod melee_reach;
mod no_route;
mod npc_vs_npc;
mod npc_vs_npc_budget;
mod occluder_los;
mod occluder_los_eye_heights;
mod off_mesh_sentry;
mod path_robustness;
mod pet_kill_credit;
mod selector;
mod state_machine;
mod stationary_facing;
mod stationary_los;
mod step_back;
mod stop_hygiene;
mod tick_row;
mod training_dummy;
mod turn_rate;
mod zero_health_guard;

/// Build a non-instanced "Castle" space and seed an NPC at id=200 in
/// AiState::Fighting with the given spawn position. Returns the
/// SpaceManager. Caller layers in the threat list and ability defs.
pub(super) fn make_ai_fixture(npc_spawn: [f32; 3], npc_pos: [f32; 3]) -> SpaceManager {
    use cimmeria_common::Vector3;
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_entity(200, "Castle", npc_pos, [0.0; 3]).unwrap();
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.is_player = false;
        npc.class_id = 0x04; // SGWMob — required for all_npc_entity_ids()
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Fighting);
        npc.spawn_position = Some(Vector3::new(npc_spawn[0], npc_spawn[1], npc_spawn[2]));
        if let Some(h) = npc.stats.get_mut(HEALTH) {
            h.update(0, 100, 100);
            h.clear_dirty();
        }
    }
    mgr
}

/// Castle test space + one NPC at the origin and one player. NPC defaults
/// to `class_id = 0x04` so `npc_ai_tick` sees it; the caller flips
/// faction / aggression as needed. The NPC's default ability bucket is
/// left intact (Pistol Shot 592) so the fight path doesn't wedge on an
/// empty selector.
///
/// Visibility is `pub(super)` so the sibling `npc_ai_auto_aggro`
/// module (split out when this file crossed the 700-line cap) can
/// reuse the same setup.
pub(super) fn make_aggression_fixture(
    npc_id: u32,
    npc_faction: u8,
    player_id: u32,
    player_pos: [f32; 3],
) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.spawn_npc(npc_id, "Castle", [0.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(npc) = mgr.get_entity_mut(npc_id) {
        npc.faction = npc_faction;
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Idle);
    }
    mgr.create_entity(player_id, "Castle", player_pos, [0.0; 3])
        .unwrap();
    if let Some(p) = mgr.get_entity_mut(player_id) {
        p.is_player = true;
        p.player_id = Some(player_id as i32);
        p.faction = 0;
    }
    mgr.connect_entity(player_id);
    let _ = mgr.compute_aoi_changes();
    mgr
}

/// Seed an `AbilityDef` for `NPC_DEFAULT_ABILITY` with explicit min/max
/// range, in metres (the unit `AbilityDef` holds after the loader's #919
/// conversion). Cooldown stays at the same 1.0s used by
/// `selector_picks_ammo_bearing_ability_for_npc` so a future cooldown
/// bump doesn't accidentally start gating these tests.
pub(super) fn seed_default_ability(mgr: &mut SpaceManager, min_range: i32, max_range: i32) {
    use cimmeria_entity::abilities::AbilityDef;
    mgr.ability_defs.insert(
        crate::cell::combat::NPC_DEFAULT_ABILITY,
        AbilityDef {
            ability_id: crate::cell::combat::NPC_DEFAULT_ABILITY,
            name: "Test Ability".to_string(),
            cooldown: 1.0,
            warmup: 0.0,
            flags: 0,
            is_ranged: true,
            min_range: min_range as f32,
            max_range: max_range as f32,
            target_type_id: 0,
            effect_ids: vec![],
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

/// Spawn an in-range threat player with full HP at the given position
/// and seed the NPC's threat_list. Mirrors the pattern from the
/// existing leash / dead-target tests so the fight tick runs.
pub(super) fn seed_target_with_threat(
    mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    target_pos: [f32; 3],
) {
    mgr.create_entity(target_id, "Castle", target_pos, [0.0; 3])
        .unwrap();
    if let Some(p) = mgr.get_entity_mut(target_id) {
        p.is_player = true;
        p.player_id = Some(target_id as i32);
        if let Some(h) = p.stats.get_mut(HEALTH) {
            h.update(0, 100, 100);
            h.clear_dirty();
        }
    }
    if let Some(npc) = mgr.get_entity_mut(npc_id) {
        npc.threat_list.insert(target_id, 1.0);
    }
}

/// NM-A10: aim NPC `npc_id` straight at `target_id` (yaw = dx.atan2(dz), the
/// `face_target` convention) for fixtures that are not about aim, so the aim
/// gate lets the first AI pass fire. Call it once both entities stand where
/// the test fires. A coincident target (no XZ bearing) is left alone.
pub(super) fn aim_npc_at(mgr: &mut SpaceManager, npc_id: u32, target_id: u32) {
    let (Some(n), Some(t)) = (mgr.get_entity(npc_id), mgr.get_entity(target_id)) else {
        return;
    };
    let (dx, dz) = (t.position.x - n.position.x, t.position.z - n.position.z);
    if dx * dx + dz * dz < f32::EPSILON {
        return;
    }
    if let Some(npc) = mgr.get_entity_mut(npc_id) {
        npc.direction = cimmeria_common::Vector3::new(0.0, dx.atan2(dz), 0.0);
    }
}
