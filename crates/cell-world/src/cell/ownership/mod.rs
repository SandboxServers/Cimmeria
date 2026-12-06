//! Encounter ownership: who holds an NPC that has been tapped, and what that
//! holder is owed. The rule is OWNER DECISION D-NM63 (2026-12-06); the state
//! and the pure policy here are RECONSTRUCTED from the design and NOT TESTED
//! LIVE. The state is server-only and is never sent to a client (D-NM38).
//!
//! Ownership never writes threat, the current target, assist or group-AI state.

use std::collections::{BTreeMap, HashMap};
use std::time::{Duration, Instant};

mod policy;
#[cfg(test)]
mod tests;

pub use policy::*;

/// Who holds an encounter. Entity id at the tap, character DBID for loot
/// (OWNER DECISION D-NM63 item 17).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Holder {
    Player {
        entity_id: u32,
        player_id: i32,
    },
    /// Item 15: an NPC's first damaging hit on an untapped NPC. Pays nobody;
    /// any player's damaging hit replaces it.
    Npc {
        entity_id: u32,
    },
}

/// One damage contributor: the player's entity id and the damage they dealt
/// (health + focus) during this ownership. A record, never a credit driver
/// except for item 3's mission credit.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Contribution {
    pub entity_id: u32,
    pub damage: f32,
}

/// Per-NPC ownership, a `CellEntity::extensions` entry. Server-only.
#[derive(Debug, Clone)]
pub struct EncounterOwnership {
    pub holder: Holder,
    pub tapped_at: Instant,
    /// Last damaging hit by the holder (or, for a player hold, by the holder's squad).
    pub last_holder_damage: Instant,
    /// Last sweep that saw the owner or a current squad member in range.
    pub last_presence: Instant,
    /// player_id -> contribution, players only.
    pub contributors: BTreeMap<i32, Contribution>,
}

/// From `resources.encounter_ownership_settings` (O03b); defaults when the
/// row is missing: 30 s and 150 m.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct OwnershipSettings {
    pub expiry: Duration,
    pub range_m: f32,
}

impl Default for OwnershipSettings {
    /// 30 s and 150 m, used when the settings row is missing.
    fn default() -> Self {
        Self {
            expiry: Duration::from_secs(30),
            range_m: 150.0,
        }
    }
}

/// How an exception template is handled (`resources.encounter_ownership_exception`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExceptionMode {
    /// Every in-range contributor shares the credit as a member.
    Shared,
    /// The script decides the credit; ownership does not.
    Scripted,
}

/// template_id -> mode, from `resources.encounter_ownership_exception` (O03b).
#[derive(Debug, Clone, Default)]
pub struct OwnershipExceptions(pub HashMap<i32, ExceptionMode>);

/// What the tap did with one hit (O03a pure; O03c logs it).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TapOutcome {
    Tapped,
    Replaced,
    NpcHeld,
    Contributed,
    Ignored,
}
