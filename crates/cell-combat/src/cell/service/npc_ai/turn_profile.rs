//! Per-body turn profile (NM-J24, D-NM91).
//!
//! D-NM91 (OWNER DECISION, 2026-12-08) keeps one turn profile per body, with
//! the per-body values taken from the NM-U16 and U16a rows
//! (`worknotes/nm-u16-rotation.md`, "Per-body profile table"). The rows
//! measured the same rate and the same hold for every body, so every row here
//! carries today's values and no number changes. The global
//! `NPC_TURN_RATE_UNITS_PER_SEC` is not changed (D-NM90).
//!
//! The rate is ORIGINAL CLIENT VERIFIED (NR-41b). The hold is RECONSTRUCTED
//! (D-NM55) for the humanoid bodies. For ScavDog the hold, and for Titan and
//! Drone both the hold and the ramp, are UNRESOLVED: their rows hold today's
//! value until a measured clip says otherwise. TEST ONLY / NOT TESTED LIVE.

use cimmeria_entity::cell_entity::CellEntity;

use super::turn_rate::{NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD};

/// Rate label shared by every row (ORIGINAL CLIENT VERIFIED, NR-41b).
const RATE_LABEL: &str = "ORIGINAL CLIENT VERIFIED (NR-41b)";

/// Hold label of the humanoid rows (RECONSTRUCTED, D-NM55).
const HUMANOID_HOLD_LABEL: &str = "RECONSTRUCTED (D-NM55)";

/// Hold label of the non-humanoid rows: today's value, not yet measured.
const UNRESOLVED_HOLD_LABEL: &str = "UNRESOLVED (D-NM91): today's value, RECONSTRUCTED (D-NM55)";

/// The turn values of one body, resolved from its body set.
#[allow(dead_code)] // The labels and `body` are read by the tests; the runtime reads the two numbers.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct TurnProfile {
    /// Body class name (`humanoid`, `scavdog`, `titan`, `drone`).
    pub body: &'static str,
    /// Yaw rate, radians per second.
    pub rate_rad_per_sec: f32,
    /// Largest heading error the body walks with, radians.
    pub pre_turn_hold_rad: f32,
    /// Provenance label of the rate.
    pub rate_label: &'static str,
    /// Provenance label of the hold.
    pub hold_label: &'static str,
}

/// One row of [`TURN_PROFILES`]: a body set prefix and its body class.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) struct TurnRow {
    /// Body set prefix (the part before the `.`), matched with `starts_with`.
    pub prefix: &'static str,
    /// Body class name.
    pub body: &'static str,
    /// Provenance label of the hold for this body.
    pub hold_label: &'static str,
}

/// The fallback row: a body set no row matches, or no body set at all.
pub(super) const HUMANOID_ROW: TurnRow = TurnRow {
    prefix: "",
    body: "humanoid",
    hold_label: HUMANOID_HOLD_LABEL,
};

/// The per-body table (D-NM91). Every row uses the same two constants.
pub(super) const TURN_PROFILES: &[TurnRow] = &[
    TurnRow {
        prefix: "BS_JaffaMale.",
        body: "humanoid",
        hold_label: HUMANOID_HOLD_LABEL,
    },
    TurnRow {
        prefix: "BS_JaffaFemale.",
        body: "humanoid",
        hold_label: HUMANOID_HOLD_LABEL,
    },
    TurnRow {
        prefix: "MOB_ScavDog.",
        body: "scavdog",
        hold_label: UNRESOLVED_HOLD_LABEL,
    },
    TurnRow {
        prefix: "MOB_StraegisTitan.",
        body: "titan",
        hold_label: UNRESOLVED_HOLD_LABEL,
    },
    TurnRow {
        prefix: "MOB_AncientDrone.",
        body: "drone",
        hold_label: UNRESOLVED_HOLD_LABEL,
    },
];

/// The turn profile of `npc`, from its body set. A body set no row matches,
/// or no body set, resolves to the humanoid row.
pub(super) fn turn_profile(npc: &CellEntity) -> TurnProfile {
    let set = npc.body_set.as_deref().unwrap_or("");
    let row = TURN_PROFILES
        .iter()
        .find(|r| set.starts_with(r.prefix))
        .unwrap_or(&HUMANOID_ROW);
    TurnProfile {
        body: row.body,
        rate_rad_per_sec: NPC_TURN_RATE_RAD_PER_SEC,
        pre_turn_hold_rad: PRE_TURN_HOLD_RAD,
        rate_label: RATE_LABEL,
        hold_label: row.hold_label,
    }
}
