//! NPC spawn system + DB-backed startup caches for the CellService.
//!
//! Loads spawn data and several lookup tables from the database
//! (`resources.spawnlist` joined with `resources.entity_templates` and
//! `resources.worlds`, plus mission/dialog/stargate/region/loot caches)
//! that `SpaceManager` uses to populate world spaces with NPC entities.
//!
//! Submodule layout:
//! - `missions` — mission definitions + step objectives.
//! - `dialogs` — dialog set map cache.
//! - `npcs` — the `spawnlist` loader and its `SpawnRecord` normalisers. The
//!   record type itself is wire contract (`cimmeria_wire::cell::spawn_record`),
//!   and populating spaces from it is `space_manager::spawn_npcs_from_records`.
//! - `respawners` — defeat-window respawn locations.
//! - `eye_heights` — per-body-set eye heights for line of sight (NA31).
//! - `stargates` — gate destination cache.
//! - `worlds` — world name → `world_id` map (the DB-only half of `spaces.xml`).
//! - `navmesh_mode` — the per-world `NavmeshMode` those rows carry.
//! - `regions` — generic region (AreaSet) loading.
//! - `abilities` — ability/effect defs + event-set sequence map.
//! - `loot` — loot tables + item container map + weapon defs.
//! - `ammo_catalog` — special ammo: reserve item per type and the per-shot
//!   modifier (`resources.ammo_item_types`, `resources.ammo_modifiers`).
//! - `pet_summons` — summon ability → pet template (`resources.pet_summons`).
//! - `deployables` — deployable ability → template and its timing and pulse
//!   effects (`resources.deployables`).
//! - `ambient_chatter` — NPC-to-NPC say-chat groups and their scripted
//!   exchanges (`resources.ambient_chatter_groups`, `ambient_chatter_lines`).
//! - `templates` — prototype `SpawnRecord` per `entity_templates` row, for
//!   the content engine's `spawn_entity` action (no `spawnlist` row exists
//!   for a mission-scoped spawn).
//!
//! Reference: `python/base/SGWSpawnSet.py`, `python/cell/SGWMob.py`,
//!            `python/cell/SGWSpawnableEntity.py`

mod abilities;
mod ability_presentation;
mod ability_sets;
mod aggro_presentation;
mod ambient_chatter;
mod ammo_catalog;
mod deployables;
mod dialogs;
mod encounter_ownership;
mod eye_heights;
mod loot;
mod missions;
mod navmesh_mode;
mod npc_melee_reach;
mod npc_projectile_travel;
mod npcs;
mod pet_summons;
mod regions;
mod respawners;
mod spawn_sets;
mod stargates;
mod templates;
mod weapon_monikers;
mod weapon_ranges;
mod worlds;

#[cfg(test)]
mod tests;

// Public re-exports — keep `super::spawner::Foo` paths stable for sibling modules.
pub use abilities::{
    archetype_item_event_set, load_ability_defs, load_effect_defs, load_event_set_sequences,
    load_item_event_set_abilities, load_template_trainer_lists, load_trainer_abilities,
    EVENT_ABILITY_BEGIN, EVENT_ABILITY_END, EVENT_ABILITY_INTERRUPT, EVENT_ITEM_EQUIP,
    EVENT_ITEM_MELEE, EVENT_ITEM_RANGED, EVENT_ITEM_RELOAD, EVENT_ITEM_UNEQUIP, EVENT_ITEM_USE,
    EVENT_ITEM_USE_ABILITY,
};
pub use ability_presentation::load_npc_ability_presentation;
pub use ability_sets::load_ability_sets;
pub use aggro_presentation::load_npc_aggro_presentation;
pub use ambient_chatter::{
    load_ambient_chatter, AmbientChatterCatalog, ChatterExchange, ChatterGroup, ChatterGroupRow,
    ChatterLine, ChatterLineRow,
};
pub use ammo_catalog::{
    load_ammo_catalog, load_ammo_item_types, load_ammo_modifiers, AmmoCatalog, AmmoModifier,
};
pub use deployables::{load_deployables, DeployableCatalog, DeployableSpec};
pub use dialogs::{
    load_dialog_screen_text, load_dialog_set_maps, load_monologue_dialog_ids,
    load_tutorial_dialog_ids, DialogSetMapEntry,
};
pub use encounter_ownership::{
    load_encounter_ownership_exceptions, load_encounter_ownership_settings,
    OWNERSHIP_DEFAULT_EXPIRY_SECS, OWNERSHIP_DEFAULT_LOOT_RESERVATION_SECS,
    OWNERSHIP_DEFAULT_RANGE_M,
};
pub use eye_heights::load_body_set_eye_heights;
pub use loot::{load_item_containers, load_item_defs, load_loot_tables, LootTableEntry, WeaponDef};
pub use missions::{
    load_mission_defs, load_step_missions, load_step_objectives, MissionDefEntry,
    MissionObjectiveDef,
};
pub use navmesh_mode::NavmeshMode;
pub use npc_melee_reach::{
    load_npc_body_radius, load_npc_melee_body, load_npc_melee_reach, split_melee_rows,
};
pub use npc_projectile_travel::{load_npc_projectile_travel, TravelRow};
pub use npcs::{class_id_for_class, load_spawns_from_db, SpawnRecord};
pub use pet_summons::{load_pet_summons, PetSummon, PetSummonCatalog};
// Reused by the base-side GM spawn handler
// (`base::gm_spawn::load_spawn_record_for_template` in cimmeria-base-session).
pub use npcs::load_patrol_points;
pub use regions::{
    is_point_in_region, load_regions_from_db, RegionLoadData, GENERIC_REGION_CHECK_THRESHOLD,
};
// Exact XZ containment, re-exported for the playtest-friction watcher and
// the `.bug` bookmark, which reach it via `playtest_friction`.
pub use regions::region_contains_xz;
// The client's own region hit test, for the friction watcher's
// `region_dwell_no_hint` candidates.
pub use regions::client_would_hint_region;
pub use respawners::{load_respawners, offered_in_world, RespawnerDef};
pub use spawn_sets::{load_spawn_sets, SpawnSetDef};
pub use stargates::{load_stargates, StargateEntry};
pub use templates::load_spawn_templates;
pub use weapon_monikers::load_weapon_monikers;
pub use weapon_ranges::load_weapon_ranges;
// The `entity_templates` SELECT + row mapper, shared between the cell's
// startup template cache and the base-side GM spawn handler so a schema
// change can only be missed in one place (PR #662 review, finding 3).
// `entity_template_select!` is `#[macro_export]`ed, so it lives at the crate
// root and is re-exported here at its old path.
// `cargo fmt` sorts these re-exports, so keep this comment glued to the
// line below rather than to the group.
pub use crate::entity_template_select;
pub use templates::build_prototype;
pub use worlds::{load_world_rows, WorldRow};
