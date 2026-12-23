//! Space management for the CellService.
//!
//! Loads world definitions from `entities/spaces.xml` and creates startup
//! spaces from `entities/cell_spaces.xml`. Manages the lifecycle of space
//! instances and the cell entities within them.

use std::collections::{HashMap, HashSet};

use cimmeria_entity::cell_entity::CellEntity;
use cimmeria_entity::movement_validation::MovementValidator;
use cimmeria_entity::navigation::NavMesh;
use cimmeria_entity::space::Space;

pub use authoring::{AuthoringChange, SpawnRowChange, SpawnRowOp};
pub use client_move_lock::{MovementHold, HOLD_FEEDBACK_INTERVAL, HOLD_RADIUS, HOLD_SNAP_INTERVAL};
pub use client_move_outcome::ClientMoveOutcome;
pub use crossing_hold_state::PendingCrossing;
pub use deferred_content_actions::PendingContentAction;
pub use entities::DespawnOutcome;
pub use gate_dial_state::PendingGateDial;
// The mode is plain data owned by the spawner's world loader; the
// containment predicate over it (`navmesh_containment`) stays here.
pub use super::spawner::NavmeshMode;
pub use queries::PlayerNameLookup;

/// The type-keyed map behind [`SpaceManager::resources`]: the same storage as
/// `CellEntity::extensions`, one value per type, for space-wide feature state.
pub type SpaceResources = cimmeria_entity::cell_entity::EntityExtensions;

mod aoi;
mod phase;
pub use phase::PhaseError;
mod chain_debounce;
pub use chain_debounce::{ChainDebounce, CHAIN_DEBOUNCE};
mod authoring;
mod client_move;
mod client_move_lock;
mod client_move_outcome;
mod client_move_recovery;
mod cover_hit;
pub use cover_hit::{CoverStanding, PLAYER_COVER_MAX_DY};
mod cover_sight;
pub use cover_sight::{NpcSight, SightOrigin};
mod crossing_hold_state;
mod deferred_content_actions;
mod departed_ring;
pub use departed_ring::{DepartedEntities, DepartedEntity, DEPARTED_CAP, DEPARTED_RETENTION};
mod discord_labels;
mod entities;
mod entity_labels;
pub use entity_labels::EntityNames;
mod gate_dial_state;
mod interact_range;
pub use interact_range::{interact_range, InteractRangeFail, MAX_INTERACT_DISTANCE};
mod lab_dummy;
pub use lab_dummy::{
    LabCaster, LabDummy, LAB_CASTER_DEFAULT_INTERVAL, LAB_DUMMY_HEALTH, LAB_DUMMY_LIFETIME,
    LAB_DUMMY_MAX_PER_OWNER,
};
mod lab_snapshots;
mod lifecycle;
mod live_tags;
mod loot_lists;
mod method_names;
mod movement_lock;
mod movement_telemetry;
mod navmesh_containment;
mod npc_combat_timing;
pub mod npc_identity;
mod npc_melee_range;
pub use npc_combat_timing::{NpcCombatTiming, PendingHit, ProjectileTravel};
mod npc_population;
pub use npc_population::{spawn_instance_npcs_from_records, spawn_npcs_from_records};
// Moved to `test_fixtures`; re-exported at its old path.
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub use crate::test_fixtures::occluder_fixtures;
mod occlusion;
mod player_presence;
pub use occlusion::{eye_height_for, occluder_probe, DEFAULT_EYE_HEIGHT, RESIDENCY_RADIUS};
mod queries;
mod space_files;
mod space_id_kernel;
mod spatial;
pub use spatial::AttackLosPolicy;
mod spawn;
mod spawn_sets;
pub use spawn_sets::{partition_spawn_sets, SpawnSet, SpawnSetCatalog, SpawnSetError};
mod step_region_replay;
mod target_lifetime;
mod training_dummy;
mod tree_grant;
pub use training_dummy::{TrainingDummy, TRAINING_DUMMY_COMBAT_TIMEOUT, TRAINING_DUMMY_HEALTH};
pub use tree_grant::{TreeGrantPlan, TreeGrantRefusal};
mod vault_access;
pub use vault_access::{vault_access, vault_move_allowed, VaultReject};
mod vault_session_end;
pub use vault_session_end::log_vault_session_closed;
/// Test hook: the spawn-time `use_cover` default (`spawn::resolve_use_cover`),
/// for the live-DB seed guards above this crate.
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub fn resolve_use_cover(record: &super::spawner::SpawnRecord) -> bool {
    spawn::resolve_use_cover(record)
}
pub use step_region_replay::{StepRegionReplayGuard, MAX_REPLAY_DEPTH};
mod xml;

pub use movement_telemetry::{
    ApproachPoint, ApproachTrail, HardReject, LogThrottle, MovementTelemetry, RecoveryReport,
    RejectReport, SuppressionReport,
};

#[cfg(test)]
mod tests;

#[cfg(test)]
mod aoi_churn_smoke;

#[cfg(test)]
mod aoi_differential_test;

/// Grid cell size for spatial hashing (world units).
pub(crate) const GRID_CELL_SIZE: f32 = 50.0;

/// Flag indicating this region should be sent to the client for client-side
/// hit testing. Matches `Atrea.enums.REGION_FLAG_ClientHinted`.
pub const REGION_FLAG_CLIENT_HINTED: i32 = 1;

/// Flag marking a region as the walk-through volume in front of a
/// stargate. Matches `Atrea.enums.REGION_FLAG_Stargate`
/// (`entities/defs/enumerations.xml:1653`). Entering one dispatches
/// `stargatePassed` rather than a generic region event — see
/// `GenericRegion.py:174-176` and `cell::gate_travel`.
pub const REGION_FLAG_STARGATE: i32 = 2;

/// A registered generic region from the database.
///
/// Loaded from `resources.point_sets` (type='AreaSet') + `resources.point_set_points`.
/// Each region is assigned a server-side runtime ID (auto-incrementing from 1)
/// that the client sends back in `triggerClientHintedGenericRegion` calls.
///
/// Reference: `python/cell/GenericRegion.py`
#[derive(Debug, Clone)]
pub struct RegionData {
    pub runtime_id: u32,
    pub db_set_id: i32,
    /// Region tag from `point_sets.name` — used as the content engine event key
    /// (e.g., "Castle_Cellblock.Region2"). This IS the key the content engine
    /// matches on, NOT a constructed `{world}.Region{id}` string.
    pub tag: String,
    pub world_name: String,
    pub height: f32,
    pub radius: f32,
    pub flags: i32,
    /// Polygon vertices from `point_set_points`. After the cylinder→bbox workaround,
    /// all regions should have exactly 4 points.
    pub points: Vec<[f32; 3]>,
}

/// World definition parsed from `entities/spaces.xml`.
#[derive(Debug, Clone)]
pub struct WorldDef {
    pub world_name: String,
    /// Numeric `resources.worlds.world_id` — the id space `spawnlist`,
    /// `stargates` and `ring_transport_regions` reference, and the one a
    /// content-engine `world` condition row is authored against.
    ///
    /// `None` until [`SpaceManager::stamp_world_ids`] runs at startup, and
    /// permanently `None` for a world that exists in `spaces.xml` but has
    /// no `resources.worlds` row. `spaces.xml` itself carries names only,
    /// which is why this cannot be filled at parse time.
    pub world_id: Option<i32>,
    /// Whether this world's navmesh may gate player movement, from
    /// `resources.worlds.navmesh_mode`.
    ///
    /// [`NavmeshMode::Enforce`] until [`SpaceManager::stamp_world_rows`]
    /// runs, and permanently so for a world with no `resources.worlds` row
    /// — a DB-down startup must not silently drop a containment gate. Read
    /// through [`SpaceManager::enforces_navmesh_containment`], never
    /// directly, so every gate agrees about what the mode means.
    pub navmesh_mode: NavmeshMode,
    pub instanced: bool,
    pub min_x: i32,
    pub max_x: i32,
    pub min_y: i32,
    pub max_y: i32,
}

/// A live space instance with its entity population.
pub struct SpaceInstance {
    pub space_id: u32,
    pub world_name: String,
    pub space: Space,
    pub entities: HashMap<u32, CellEntity>,
    /// Entity IDs that have a client controller (players).
    pub players: HashSet<u32>,
    /// Navigation mesh for this space (if loaded).
    pub navmesh: Option<NavMesh>,
    /// Collision-geometry occluder (NA27), shared by every instance of the
    /// world. When present it is the line-of-sight source instead of the
    /// navmesh ray; see `space_manager::occlusion`.
    pub occluder: Option<std::sync::Arc<cimmeria_occluder::PagedOccluder>>,
}

/// Manages spaces and cell entities for one CellApp.
pub struct SpaceManager {
    /// This cell's ID and the space ids it has given out. The scheme is
    /// `(cell_id << 16) | local_index`; an id is never given twice
    /// (`space_id_kernel.pf`).
    pub(crate) space_ids: space_id_kernel::SpaceIds,
    /// World definitions keyed by WorldName (from spaces.xml).
    pub worlds: HashMap<String, WorldDef>,
    /// Active space instances keyed by space_id.
    pub spaces: HashMap<u32, SpaceInstance>,
    /// Non-instanced world name → space_id (one instance per world).
    pub(crate) world_spaces: HashMap<String, u32>,
    /// Entity ID → space_id lookup for quick entity → space resolution.
    pub entity_space: HashMap<u32, u32>,
    /// Recently destroyed entities per space, so a late log row can still
    /// name a recycled entity ID (NT-02; see `entity_label_at`).
    pub departed: DepartedEntities,
    /// Next NPC entity ID (starts at 100_000 to avoid player ID collision).
    pub(crate) next_npc_id: u32,
    /// Cached dialog_set_maps: dialog_set_map_id → (dialog_id, interaction_flags).
    /// Populated at startup from `resources.dialog_set_maps`.
    pub dialog_set_maps: HashMap<i32, super::spawner::DialogSetMapEntry>,
    /// Set of dialog ids whose every screen has `speaker_id = 0`
    /// (player-monologue / inner-thought dialogs). Populated at startup
    /// from `resources.dialog_screens`. Used by the `DisplayDialog`
    /// executor: when no NPC entity can be resolved from chain context
    /// AND the dialog is in this set, bind the player as the wire
    /// `EntityId` of `onDialogDisplay` (correct render for monologue
    /// — speaker name falls back to player, portrait shows player's
    /// character). Dialogs NOT in this set continue to bail-and-warn
    /// when no NPC resolves, since binding the player there would
    /// blank an NPC portrait and substitute the player's name for
    /// every NPC line.
    pub monologue_dialog_ids: std::collections::HashSet<i32>,
    /// Dialog ids whose screen type is `DUIST_DefaultTutorial`. The client
    /// opens some of these itself, so a close for one that was never
    /// offered is expected, not a forgery; `dialogButtonChoice` still
    /// rejects it but logs at DEBUG. Populated at startup.
    pub tutorial_dialog_ids: std::collections::HashSet<i32>,
    /// Line text for every dialog screen: `screen_id → text`. Populated
    /// at startup from `resources.dialog_screens`. Read only by the
    /// `npc_bark` content action, which speaks an original 2009 line
    /// into the triggering player's chat window rather than opening a
    /// dialog window (the client has no non-modal dialog path). Keeping
    /// the text here is what lets a bark seed row name a `screen_id`
    /// instead of retyping the line and drifting from the catalogue.
    pub dialog_screen_text: HashMap<i32, String>,
    /// Cached mission definitions: mission_id → (first step_id, objectives).
    /// Populated at startup from `resources.mission_steps` + `resources.mission_objectives`.
    pub mission_defs: HashMap<i32, super::spawner::MissionDefEntry>,
    /// Cached stargate destinations: stargate_id → (world_name, position, yaw).
    /// Populated at startup from `resources.stargates` + `resources.worlds`.
    pub stargates: HashMap<i32, super::spawner::StargateEntry>,
    /// Cached step objectives: step_id → objectives for that step.
    /// Populated at startup from `resources.mission_objectives`.
    /// Used by `advance_step` to load new objectives when advancing a mission step.
    pub step_objectives: HashMap<i32, Vec<super::spawner::MissionObjectiveDef>>,
    /// Cached step owners: step_id → mission_id, every row of
    /// `resources.mission_steps`. `gmMissionAdvance` refuses a step its
    /// mission does not have (CS-08 review S1).
    pub step_missions: HashMap<i32, i32>,
    /// Registered generic regions keyed by runtime_id (auto-incrementing from 1).
    /// Loaded from `resources.point_sets` (type='AreaSet') at startup.
    pub regions: HashMap<u32, RegionData>,
    /// Next runtime region ID (auto-incrementing, starts at 1).
    /// Matches Python `GenericRegionManager.lastRegionId`.
    pub next_region_id: u32,
    /// Ability definitions: ability_id → AbilityDef.
    /// Loaded from `resources.abilities` at startup.
    pub ability_defs: HashMap<i32, cimmeria_entity::abilities::AbilityDef>,
    /// Effect definitions: effect_id → EffectDef.
    /// Loaded from `resources.effects` + `resources.effect_nvps` at startup.
    pub effect_defs: HashMap<i32, cimmeria_entity::abilities::EffectDef>,
    /// Event set sequence lookup: (event_set_id, event_id) → sequence_id.
    /// Used to resolve the correct KismetEventSetSeqID for onSequence calls.
    /// Loaded from `resources.event_sets_sequences` + `resources.sequences` at startup.
    pub sequence_map: HashMap<(i32, i32), i32>,
    /// (template_id, ability_id) -> event_set_id (D-NY4, NY-24).
    pub ability_presentation: HashMap<(i32, i32), i32>,
    /// template_id -> melee reach in metres from the NPC centre (NX-32c, D-NY13).
    /// Templates without a row keep `NPC_MELEE_RANGE`. Loaded from `resources.npc_melee_reach`.
    pub npc_melee_reach: HashMap<i32, f32>,
    /// Per-template body radius in metres (NM-B04, contract C8; registry
    /// body-dimensions column 2). A template without a row has none (0.0).
    pub npc_body_radius: HashMap<i32, f32>,
    /// Per-ability projectile travel rows (D-NM6, NM-A16).
    pub npc_combat_timing: NpcCombatTiming,
    /// Item → preferred container mapping from `resources.items.container_sets`.
    /// Loaded at startup so runtime item grants go into the correct inventory bag
    /// (e.g. mission items into INV_Mission, weapons into bandolier).
    pub item_containers: HashMap<i32, i32>,
    /// Per-item ability bindings: `(item_id, event_id) → ability_id`.
    /// Loaded from `resources.items_event_sets` at startup. Resolves the
    /// correct ability for a weapon's ranged/melee/use action — e.g., the
    /// pistol (item 55) fires ability 579 on `EVENT_ITEM_RANGED`, while
    /// the P90 (item 21) fires ability 559 for the same event. Previously
    /// the server hardcoded `592` (Pistol Shot) regardless of equipped
    /// weapon. Use `cimmeria_services::cell::abilities::ability_for_item` for the
    /// lookup; it returns `Option<i32>` and callers decide their fallback
    /// (e.g., the right-click handler falls back to `592` so a fresh
    /// checkout without seeded bindings stays responsive).
    pub item_event_set_abilities: HashMap<(i32, i32), i32>,
    /// Every archetype's ability tree, loaded from
    /// `resources.archetype_ability_tree` at startup. Read by
    /// `ability_tree::evaluate_train` for both the `trainAbility` purchase
    /// gate and the trainer window's `trainable` byte.
    pub ability_tree_catalog: crate::ability_tree::AbilityTreeCatalog,
    /// Trainer NPC ability lists: `(list_id, archetype_id) → Vec<ability_id>`.
    /// Loaded from `resources.trainer_abilities` at startup. Used by the
    /// trainer NPC interaction flow (`onInteract` → `sendAbilityList`) to
    /// enumerate which abilities a specific trainer offers to a player
    /// of a given archetype.
    pub trainer_abilities: HashMap<(i32, i32), Vec<i32>>,
    /// Trainer template → ability-list mapping: `template_id → list_id`.
    /// Loaded from `resources.entity_templates` rows with non-NULL
    /// `trainer_ability_list_id`. Used to identify a trainer NPC at
    /// interaction time (fast HashMap miss for the 95%+ of templates that
    /// aren't trainers).
    pub template_trainer_lists: HashMap<i32, i32>,
    /// Weapon defs (clip_size + default_ammo_type) keyed by item_id.
    /// Loaded from `resources.items` at startup. Read by the holster tick,
    /// the active-slot swap, `requestAmmoChange` and the bandolier sync.
    pub item_defs: HashMap<i32, super::spawner::WeaponDef>,
    /// Weapon reach in metres, keyed by item design id, for every item with a
    /// non-zero range (`spawner::load_weapon_ranges`). Read through
    /// `cimmeria_entity::abilities::caster_range_bounds` for abilities flagged
    /// `UseWeaponRange` (#1017). Separate from `item_defs`, which holds only
    /// `clip_size > 0` rows: most seeded weapons (every Jaffa staff) have
    /// clip 0 but a real reach.
    pub weapon_ranges: HashMap<i32, cimmeria_entity::abilities::WeaponRanges>,
    /// `resources.items.moniker_ids` keyed by item design id, for every item
    /// that has any (`spawner::load_weapon_monikers`). The use_ability launch
    /// reads the active bandolier item's entry for the player weapon
    /// requirement (`AbilityDef::item_monikers`, OD-CS11).
    pub item_monikers: HashMap<i32, Vec<i64>>,
    /// Loot tables: loot_table_id → entries.
    /// Loaded from `resources.loot` at startup for NPC death loot generation.
    pub loot_tables: HashMap<i32, Vec<super::spawner::LootTableEntry>>,
    /// Respawner definitions loaded from `resources.respawners`.
    /// Used to populate the Defeat Window and look up respawn positions.
    pub respawners: Vec<super::spawner::RespawnerDef>,
    /// Prototype `SpawnRecord` per `resources.entity_templates` row, keyed
    /// by `template_id`. Loaded at startup by
    /// [`super::spawner::load_spawn_templates`].
    ///
    /// Separate from the `spawn_records` the cell loop threads around:
    /// those are `spawnlist` rows (a template *placed* somewhere), and a
    /// mission-scoped `spawn_entity` deliberately has no `spawnlist` row.
    /// This cache is what lets the content executor spawn a template
    /// synchronously instead of round-tripping through the base — see
    /// `cell/spawner/templates.rs` for why the round-trip is wrong for a
    /// chain's ordered action list.
    pub spawn_templates: HashMap<i32, super::spawner::SpawnRecord>,
    /// NPC ability sets (`resources.ability_set_abilities`), set id → ids,
    /// loaded at startup by [`super::spawner::load_ability_sets`]. Read by
    /// `gmSetMobAbilitySet` (AB-N2); empty when the load failed.
    pub ability_sets: HashMap<i32, Vec<i32>>,
    /// Summon ability → pet template (`resources.pet_summons`), loaded at
    /// startup by [`super::spawner::load_pet_summons`]. The ability pipeline
    /// asks `pet_summons.pet_summon_for(ability_id)` whether a fired ability
    /// summons a pet; the template itself comes from `spawn_templates`.
    pub pet_summons: super::spawner::PetSummonCatalog,
    /// Deployable ability → template, lifetime and pulse effects
    /// (`resources.deployables`), loaded at startup by
    /// [`super::spawner::load_deployables`]. The ability pipeline asks
    /// `deployable_specs.deployable_for(ability_id)` whether a fired ability
    /// places a deployable.
    pub deployable_specs: super::spawner::DeployableCatalog,
    /// Special ammo (ammo campaign, `docs/analysis/ammo/`): the reserve item
    /// per `EAmmoType` and the per-shot modifier, loaded at startup by
    /// [`super::spawner::load_ammo_catalog`]. The damage path asks
    /// `ammo_catalog.modifier(ammo_type)` (AM-04, D-AM07) and the GM tooling
    /// asks `ammo_catalog.item_id_for(ammo_type)` (AM-06).
    pub ammo_catalog: super::spawner::AmmoCatalog,
    /// Ring transporter region definitions keyed by `region_id` (cross-world unique).
    /// Loaded once at startup from `resources.ring_transport_regions`.
    pub ring_regions: HashMap<i32, super::ring_transport::RingRegion>,
    /// Reverse index: `point_set_id` → `region_id` for O(1) ring trigger
    /// lookup. Populated alongside `ring_regions`.
    pub ring_point_set_to_region: HashMap<i32, i32>,
    /// Live ring transporter state machines keyed by `region_id`.
    /// Built from `ring_regions` at startup; one entry per ring pad.
    pub ring_transporters: super::ring_transport::RingTransporterManager,
    /// Owner <-> pet maps (issue #570, PT-01): the ownership source of truth
    /// for every client command that names a pet. Scrubbed by
    /// `destroy_entity` / `destroy_space`; see `cell::pets`.
    pub pets: super::pets::PetRegistry,
    /// Live deployables and the ground points their casts wait on
    /// (deployables Phase 0). Scrubbed by `destroy_entity` /
    /// `destroy_space`; see `cell::deployables`.
    pub deployables: super::deployables::DeployableRegistry,
    /// NPCs with a pending `ai_retry_at` deadline. Updated whenever
    /// `npc_ai_fight` schedules a launch-failure retry and whenever
    /// `npc_ai_retry_sweep` consumes one. The retry sweep iterates
    /// THIS set instead of `all_npc_entity_ids()`, so the per-AoI-tick
    /// (100ms) sweep cost is `O(pending)` instead of `O(total NPCs)`.
    /// Stale entries (NPC destroyed, state-transitioned away from
    /// Fighting, deadline not yet reached) are skipped by the sweep's
    /// double-check filter — the set is a "candidate" pointer set, not
    /// the source of truth.
    pub pending_ai_retries: std::collections::HashSet<u32>,
    /// Casters holding a `pending_cast` (an ability in its warmup, AT-10).
    /// The warmup tick walks this set instead of every entity. Like
    /// `pending_ai_retries` it is a candidate set: an entry whose entity
    /// is gone or whose `pending_cast` is `None` is dropped by the tick.
    pub pending_casts: std::collections::HashSet<u32>,
    /// Interrupts an effect script queued for combat to resolve (AB-09c,
    /// `effects::interrupt_request`). Empty between bursts.
    pub pending_interrupts: Vec<crate::cell::effects::interrupt_request::InterruptRequest>,
    /// The last nonce handed to an interrupt request (its roll seed).
    pub interrupt_nonce: u64,
    /// The cast being resolved right now, if any (AB-T1,
    /// `effects::cast_scope`): what the effect rows, ledger entries, pulsing
    /// instances and interrupt requests created under it carry as `cast_id`.
    pub current_cast_id: Option<i32>,
    /// The invoker of the deferred effect being resolved right now (a pulse,
    /// an expiry, a channel cancel), with the identity it snapshotted when
    /// its cast registered it (`effects::cast_scope`). `None` inside a live
    /// cast, where the caster is looked up. The third field is its name,
    /// snapshotted with the identity (an NPC's too).
    pub current_invoker: Option<(
        u32,
        cimmeria_entity::cell_entity::PlayerIdentity,
        Option<&'static str>,
    )>,
    /// In-game combat and ability debug (AB-N1, `cell::combat_debug`): who
    /// has it on, and the notes of the casts being resolved.
    pub combat_debug: crate::cell::combat_debug::CombatDebug,
    /// Server-authoritative movement validator. Consulted by
    /// `apply_client_position_update` on every inbound client position:
    /// bounds + navmesh + teleport hard-reject, speed warn-only. Holds a
    /// per-entity server-clock sample for the speed/teleport layer; that
    /// state is released in `destroy_entity` via `forget`.
    pub movement_validator: MovementValidator,
    /// Per-entity observability state for the movement path: the
    /// reject-log and NPC-path-failure throttles, and the last accepted
    /// position sample. Purely a reporting aid — nothing here changes
    /// what is accepted. Released in `destroy_entity` alongside
    /// `movement_validator.forget`, so it cannot outlive the entity
    /// population. See
    /// [`movement_telemetry`] for why each piece exists.
    pub movement_telemetry: MovementTelemetry,
    /// Gates the NPC AI's "0 HEALTH with no `BSF_DEAD`" invariant warning,
    /// one slot per NPC — see `cell::service::npc_ai::dispatch`. Released in
    /// `destroy_entity`.
    pub zero_health_npc_log: LogThrottle,
    /// Gates the NPC attack-animation WARNs (`abilities.sequence`
    /// `no_event_set` / `no_end_sequence` / `no_witnesses`), keyed by
    /// **ability id**, not entity: the missing sequence is a fact about the
    /// ability's seed row, so every NPC firing it repeats one fact. Bounded
    /// by the ability table, so nothing is released per entity. See
    /// `cell::abilities::use_ability::sequence`.
    pub ability_sequence_log: LogThrottle,
    /// Gates the player weapon-refusal rows (`wrong_weapon_refused`, the
    /// right-click `weapon_unbound`), keyed by the player's entity: both sit
    /// on client-controlled paths a held key or a script can repeat (CS-07).
    /// The refusal metric counts every press. Released in `destroy_entity`
    /// and `destroy_space`.
    pub ability_refusal_log: LogThrottle,
    /// Gates the `combat_state_stale` WARN (TG-CMB-02), keyed by the player's
    /// entity and the reason. Released in `destroy_entity`. See
    /// `cimmeria_cell_combat::cell::combat::vitals`.
    pub combat_state_stale_log: LogThrottle,
    /// NPC AI detector state (NA02): stuck / stale / floating / leash-loop
    /// trackers and their WARN throttles. Reporting only; released in
    /// `destroy_entity` and `destroy_space`. See
    /// `cell::service::npc_ai::detectors`.
    pub npc_detectors: super::service::npc_ai::detectors::NpcDetectors,
    /// Loaded occluders by world file key (`castle_cellblock`), misses
    /// included; see `SpaceManager::occluder_for_world`.
    pub occluders: HashMap<String, Option<std::sync::Arc<cimmeria_occluder::PagedOccluder>>>,
    /// World name key -> the `occluders` key its `.occ` resolved to: the
    /// world's own, or its client map's (D-DA5, `space_files`).
    pub(crate) occluder_files: HashMap<String, String>,
    /// Where `.nav` / `.occ` files load from: `data/spaces` under the CWD.
    /// A field so a test can point it at the repo copy.
    pub space_data_dir: std::path::PathBuf,
    /// The residency gauges last reported per world key; see
    /// `SpaceManager::refresh_occluder_residency`.
    pub(crate) occluder_residency: HashMap<String, occlusion::ResidencyGauge>,
    /// Eye height per body set (`resources.body_sets.eye_height`, NA31),
    /// keyed by the full body-set name (`BS_HumanMale.BS_HumanMale`).
    /// Loaded at startup; read through [`SpaceManager::eye_height_of`].
    pub body_set_eye_heights: HashMap<String, f32>,
    /// Switchable spawn sets (DA-10): members that stay unspawned until a GM
    /// switches their set on. Built at startup by [`partition_spawn_sets`].
    pub spawn_sets: SpawnSetCatalog,
    /// Cover-system service handle. Loaded from `resources.cover_sets` +
    /// `resources.cover_nodes` at startup; carries the spatial index,
    /// reservation table, and per-set metadata. See
    /// `crates/cell-cover/src/cell/cover/` for details and
    /// `docs/architecture/cover-system.md` for the design.
    pub cover: super::cover::Cover,
    /// Per-player cover-detection state. Updated by the
    /// `cover_detection_tick` to track which cover sets each player is
    /// currently inside (drives `onEnterCoverSet` / `onLeaveCoverSet`
    /// fanout + content-engine `OnPlayerEnteredCover` triggers).
    pub cover_detection: super::cover::CoverDetectionTable,
    /// Per-GM `.`-console authoring buffer: `entity_id → [change]`.
    /// Spawn/patrol authoring commands queue their generated seed SQL here
    /// and touch no database; `.seedconfirm` writes the live DB and emits the
    /// changes to telemetry, `.seedcancel` discards them. Server-side,
    /// ephemeral (never persisted). See
    /// `cimmeria_cell_console::cell::console::seed`.
    pub authoring_changes: HashMap<u32, Vec<AuthoringChange>>,
    /// NPC entity ids whose new-spawn `INSERT` was confirmed this session.
    /// Such an NPC now has a spawnlist row but still no `spawn_id` in memory,
    /// so a second `.savespawn` would insert a duplicate row; it is refused
    /// instead. Scrubbed when the entity is destroyed.
    pub confirmed_new_spawns: HashSet<u32>,
    /// GMs (`entity_id`) who toggled `.autosavespawn` on. A session preference;
    /// informational hook for spawn-authoring. Never persisted.
    pub autosave_spawns: HashSet<u32>,
    /// Characters (`player_id`, the character DB id) whose GM switched
    /// proximity aggro off with `.aggro off` (NA13, D-NA02). Keyed by
    /// character rather than entity so the toggle survives zone changes and
    /// relogs; lost on a server restart, never persisted. Honoured only
    /// while the entity still has GM access. Damage and content threat still
    /// engage a GM; only the Idle auto-aggro scan skips them.
    pub gm_aggro_off: HashSet<i32>,
    /// In-memory patrol-path authoring buffer: `path_id → [waypoint]`, for
    /// `.path_add`/`.path_show`/`.path_assign`. Holds the waypoints a GM is
    /// authoring this session so `.path_assign` can apply them to an NPC's
    /// `patrol_path` immediately; the durable copy is the recorded
    /// `point_set_points` seed SQL. Path id == `point_sets.set_id`.
    pub patrol_authoring: HashMap<i32, Vec<cimmeria_common::Vector3>>,
    /// Content-engine actions deferred by `content_actions.delay_ms > 0`,
    /// keyed by the entity that triggered the chain. Drained by
    /// `content::executor::deferred_content_action_tick` on the existing
    /// 100ms cell tick — see `deferred_content_actions` for the scheduling
    /// API and `SpaceManager::destroy_entity` for the disconnect/leave-space
    /// cleanup (same choke point as `authoring_changes`/`autosave_spawns`).
    pub pending_content_actions: HashMap<u32, Vec<PendingContentAction>>,
    /// Pre-hit health percentages sampled at the damage-application seams,
    /// awaiting the content-layer `entity_health_below` drain. Filled by
    /// `cimmeria_services::cell::combat::note_pre_damage_health`, emptied by
    /// `content::fire_pending_health_below`. See
    /// `cimmeria_services::cell::combat::damage_credit` for why the sample cannot
    /// live at the ability caller.
    pub pending_health_below: Vec<super::combat::HealthBelowSample>,
    /// `(player entity id, mob entity id)` for every player whose
    /// `BSF_InCombat` flag just went on from an NPC's threat, awaiting the
    /// content-layer `player_entered_combat` drain (Class Start v6, CS-03).
    /// Filled by `cell::combat::enter_player_combat`, emptied by
    /// `content::fire_pending_combat_entries` on the 100ms cell tick. A
    /// queue because the threat seam is synchronous and sits below the
    /// content engine in the crate split; a duel's combat flag never queues.
    pub pending_combat_entries: Vec<(u32, u32)>,
    /// In-flight stargate dials, keyed by the dialing player. Armed by
    /// `cell::gate_travel::handle_dial_gate`, opened (and marked passable)
    /// by `cell::gate_travel::gate_dial_tick` on the 100ms cell tick, and
    /// consumed by the stargate-region crossing. Scrubbed by
    /// `destroy_entity` / `disconnect_entity` so a dialer who leaves the
    /// space never gets a late `Stargate_MakeGate`. See
    /// `gate_dial_state` for the state machine.
    pub pending_gate_dials: HashMap<u32, PendingGateDial>,
    /// In-flight post-crossing holds, keyed by the crossing player. Armed by
    /// `cell::gate_travel::on_stargate_passage` right after
    /// `Stargate_CrossGate`/`onStargatePassage` are sent, drained (and the
    /// deferred `perform_gate_travel` run) by
    /// `cell::gate_travel::tick::crossing_tick` on the 100ms cell tick.
    /// Scrubbed by `destroy_entity` / `disconnect_entity` so a crossing
    /// player who leaves mid-hold never gets a deferred travel run against
    /// a dead session. See `crossing_hold_state` for the state machine
    /// (NA35).
    pub pending_crossings: HashMap<u32, PendingCrossing>,
    /// Re-entrancy bound for the H52 step-activation region replay. A
    /// replayed `enter_region` chain can advance another step, which replays
    /// again; this caps the depth and remembers which `(entity, mission,
    /// step)` triples the current outermost activation has already served.
    /// Owned here because the recursion runs through
    /// `content::executor::execute_actions`, which cannot thread a depth
    /// parameter back to the dispatcher — the `&mut SpaceManager` every frame
    /// already holds is the exclusive token. See
    /// `content::event_dispatch::step_activation`.
    pub step_region_replay: StepRegionReplayGuard,
    /// Black Market sessions (BM-02): the auctioneer each player was sent
    /// to, keyed by `player_id`; see `cell::black_market`.
    pub black_market: super::black_market::BlackMarketSessions,
    /// Pending minigame start-dialog offers and queued launches (MG-21, MG-22).
    pub minigame_launch: crate::cell::minigame_launch::MinigameLaunchState,
    /// Space-wide feature state keyed by type (#962,
    /// `docs/architecture/plugin-architecture.md` §3.5): one value per
    /// feature type, so a feature adds no field here. The duel registry
    /// (`cell::duel::DuelRegistry`, read through `cell::duel::DuelResources`),
    /// the squad registry (`cell::squad::SquadResources`) and the open
    /// registrar offers (`cell::org_creation::OrgCreationResources`) live
    /// here. Not replicated and not persisted.
    pub resources: SpaceResources,
    /// The feature plugins' handlers and hooks (#962,
    /// `docs/architecture/plugin-architecture.md`). Empty until the cell
    /// service installs the plugin table; see `cell::plugin`.
    pub(crate) plugins: super::plugin::CellPlugins,
    /// The effect scripts `effects::dispatch_by_name` looks up (#962 step 4).
    /// Empty until the cell service installs the registry the composition
    /// root built from `cimmeria-cell-effect-scripts`; see
    /// `cell::effects::registry`.
    pub(crate) effect_scripts: super::effects::registry::EffectScripts,
}

impl SpaceManager {
    /// Create a new SpaceManager with the given cell ID.
    pub fn new(cell_id: u16) -> Self {
        Self {
            space_ids: space_id_kernel::fresh_ids(cell_id),
            worlds: HashMap::new(),
            spaces: HashMap::new(),
            world_spaces: HashMap::new(),
            entity_space: HashMap::new(),
            departed: DepartedEntities::default(),
            next_npc_id: 100_000,
            dialog_set_maps: HashMap::new(),
            monologue_dialog_ids: std::collections::HashSet::new(),
            tutorial_dialog_ids: std::collections::HashSet::new(),
            dialog_screen_text: HashMap::new(),
            mission_defs: HashMap::new(),
            stargates: HashMap::new(),
            step_objectives: HashMap::new(),
            step_missions: HashMap::new(),
            regions: HashMap::new(),
            next_region_id: 1,
            ability_defs: HashMap::new(),
            effect_defs: HashMap::new(),
            sequence_map: HashMap::new(),
            ability_presentation: HashMap::new(),
            npc_melee_reach: HashMap::new(),
            npc_body_radius: HashMap::new(),
            npc_combat_timing: NpcCombatTiming::default(),
            item_containers: HashMap::new(),
            item_event_set_abilities: HashMap::new(),
            ability_tree_catalog: crate::ability_tree::AbilityTreeCatalog::default(),
            trainer_abilities: HashMap::new(),
            template_trainer_lists: HashMap::new(),
            item_defs: HashMap::new(),
            weapon_ranges: HashMap::new(),
            item_monikers: HashMap::new(),
            loot_tables: HashMap::new(),
            respawners: Vec::new(),
            spawn_templates: HashMap::new(),
            ability_sets: HashMap::new(),
            pet_summons: super::spawner::PetSummonCatalog::default(),
            deployable_specs: super::spawner::DeployableCatalog::default(),
            ammo_catalog: super::spawner::AmmoCatalog::default(),
            ring_regions: HashMap::new(),
            ring_point_set_to_region: HashMap::new(),
            ring_transporters: super::ring_transport::RingTransporterManager::new(),
            pets: super::pets::PetRegistry::default(),
            deployables: super::deployables::DeployableRegistry::default(),
            pending_ai_retries: std::collections::HashSet::new(),
            pending_casts: std::collections::HashSet::new(),
            pending_interrupts: Vec::new(),
            interrupt_nonce: 0,
            current_cast_id: None,
            current_invoker: None,
            combat_debug: Default::default(),
            movement_validator: MovementValidator::new(),
            movement_telemetry: MovementTelemetry::default(),
            zero_health_npc_log: LogThrottle::default(),
            ability_sequence_log: LogThrottle::default(),
            ability_refusal_log: LogThrottle::default(),
            combat_state_stale_log: LogThrottle::default(),
            npc_detectors: Default::default(),
            occluders: HashMap::new(),
            occluder_files: HashMap::new(),
            space_data_dir: std::path::PathBuf::from(space_files::SPACE_DATA_DIR),
            occluder_residency: HashMap::new(),
            body_set_eye_heights: HashMap::new(),
            spawn_sets: SpawnSetCatalog::default(),
            cover: super::cover::Cover::empty(),
            cover_detection: super::cover::CoverDetectionTable::new(),
            authoring_changes: HashMap::new(),
            confirmed_new_spawns: HashSet::new(),
            autosave_spawns: HashSet::new(),
            gm_aggro_off: HashSet::new(),
            patrol_authoring: HashMap::new(),
            pending_content_actions: HashMap::new(),
            pending_health_below: Vec::new(),
            pending_combat_entries: Vec::new(),
            step_region_replay: StepRegionReplayGuard::default(),
            pending_gate_dials: HashMap::new(),
            pending_crossings: HashMap::new(),
            black_market: super::black_market::BlackMarketSessions::new(),
            minigame_launch: Default::default(),
            resources: SpaceResources::new(),
            plugins: super::plugin::CellPlugins::empty(),
            effect_scripts: super::effects::registry::EffectScripts::empty(),
        }
    }
}
