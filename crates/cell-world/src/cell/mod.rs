//! The cell's world state, under the `cell::` paths it had in
//! `cimmeria-services`.
//!
//! `cimmeria-services`' `cell` module re-exports each of these modules at the
//! same path, beside the cell systems that sit above this crate (combat,
//! content, interactions, the cell-method handlers, the console and the
//! service loop).

pub mod arrival;
pub mod black_market;
pub mod combat;
pub mod combat_debug;
pub mod content_events;
pub mod cover;
pub mod deployables;
pub mod dispatch;
pub mod duel;
pub mod effects;
pub mod interaction_pose;
pub mod minigame_hold;
pub mod minigame_launch;
pub mod org_creation;
pub mod ownership;
pub mod pets;
pub mod playtest_friction;
pub mod playtest_friction_watch;
pub mod plugin;
pub mod ring_transport;
pub mod service;
pub mod space_manager;
pub mod squad;
mod summon_life_kernel;
#[cfg(test)]
mod summon_life_kernel_tests;

/// Seed-vs-navmesh guard for the Free Jaffa start on Dakara_E1 and its
/// plaza respawner (Class Start v6 CS-02).
#[cfg(test)]
mod dakara_start_tests;
/// Seed-vs-navmesh guards for the Debug Area gate (stargate 29, DA-07).
#[cfg(test)]
mod debug_area_gate_tests;
/// Seed guards for the Beta_Site_Evo_1 gate round trip (stargate 6's arrival
/// pin, UB-01a) and the two World 23 respawners placed from the Beta seal.
#[cfg(test)]
mod gate_beta_e1_tests;
/// Seed guards for the Dakara_E1 gate round trip (stargate 25's arrival
/// pin and the way back from an address granted on arrival, DK-01).
#[cfg(test)]
mod gate_dakara_e1_tests;
/// Seed guards for the SGC_W1 end of real gate travel (stargate 27's
/// arrival pin, DK-SGC-01; the dial terminal and the way-back guard, DK-SGC-02).
#[cfg(test)]
mod gate_sgc_w1_tests;
/// Seed-vs-navmesh guards for the Harset coordinates placed from map data
/// (`docs/analysis/harset-rebuild/placements/`). Test-only; in
/// `cimmeria-services` until wave C6 of the services crate split.
#[cfg(test)]
mod harset_placement_tests;
/// Seed-vs-navmesh guard for the interior / story-room respawners placed
/// from map data (rows 24-29). Test-only.
#[cfg(test)]
mod room_placement_tests;
/// The spawner tests that need `SpaceManager`, cover or the aggression
/// helpers. Test-only; in `cimmeria-services` until wave C6.
#[cfg(test)]
mod spawner_tests;

// Lower crates, at the `cell::` paths the moved code names them by.
pub(crate) use cimmeria_cell_catalog::cell::{respawner_fallback, spawner};
pub(crate) use cimmeria_wire::cell::{kismet, messages, player_journal};

use cimmeria_common::{EntityId, SpaceId};

/// Errors specific to the cell service.
#[derive(Debug, thiserror::Error)]
pub enum CellError {
    #[error("Space {0} not found")]
    SpaceNotFound(SpaceId),

    #[error("Entity {0} not found in any cell")]
    EntityNotFound(EntityId),

    #[error("Failed to create space: {0}")]
    SpaceCreationFailed(String),

    #[error("Service not running")]
    NotRunning,

    #[error("Network error: {0}")]
    Network(#[from] std::io::Error),

    #[error("Plugin registration: {0}")]
    Plugin(#[from] plugin::PluginError),
}
