//! The Straegis Titan's damage phase (NX-14, `docs/analysis/npc-combat-v1-1/
//! kit-spec.md` section 5, decision D-NX6).
//!
//! The 50% threshold is RECONSTRUCTED and the phase mechanic is unconfirmed:
//! the original client's `D` animation set exists, but its meaning is
//! unresolved (README F11).
//!
//! The mechanic keys on the kit, not on a template id: an NPC whose known
//! abilities include [`CREATE_TASKER`] (3502) gets a [`TitanState`] extension.
//! In phase `S` it may cast only the two plain attacks; once its health falls
//! to half it switches once to phase `D` (see [`phase`]) and may also use the
//! tasker pair, subject to [`tasker`]. A leash reset or a death returns it to
//! `S`. Log target `npc.creature`.

mod cast;
#[cfg(test)]
mod cast_tests;
mod phase;
#[cfg(test)]
mod phase_effect_tests;
#[cfg(test)]
mod phase_hold_tests;
mod phase_effects;
mod tasker;
#[cfg(test)]
mod tests;

use std::time::Instant;

use crate::cell::space_manager::SpaceManager;
use cimmeria_entity::cell_entity::CellEntity;

pub(crate) use cast::{on_npc_cast, tick_tasker};
pub(in crate::cell) use phase::{keep_phase_effects, on_reset, tick_phase};

/// Ability 3502: marks a ground point under the target.
pub(super) const CREATE_TASKER: i32 = 3502;
/// Ability 3503: detonates the marked point.
pub(super) const DETONATE_TASKER: i32 = 3503;

/// The Titan's two phases: `S` (start) and `D` (damaged).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub(in crate::cell) enum Phase {
    #[default]
    S,
    D,
}

impl Phase {
    /// The label the `creature_stance_changed` row carries.
    pub(super) fn label(self) -> &'static str {
        match self {
            Phase::S => "S",
            Phase::D => "D",
        }
    }
}

/// Per-NPC Titan state, stored as an entity extension (created on first use).
#[derive(Debug, Default)]
pub(in crate::cell) struct TitanState {
    pub(in crate::cell) phase: Phase,
    pub(in crate::cell) tasker: Option<tasker::Tasker>,
}

/// Drops the Titan fight state: `TitanState` (phase and tasker) and the
/// damaged-phase effect slot `TitanPhaseFx`. A respawn calls this so the
/// reused entity id starts as a fresh Titan (NM-D38).
pub(in crate::cell) fn forget_titan_state(npc: &mut CellEntity) {
    npc.extensions.remove::<TitanState>();
    npc.extensions.remove::<phase_effects::TitanPhaseFx>();
}

/// Whether `npc` is a Titan: its kit includes the Create Tasker ability.
pub(super) fn is_titan(npc: &CellEntity) -> bool {
    npc.abilities.has_ability(CREATE_TASKER)
}

/// Whether the AI may pick `id` for `npc` now: always for a non-Titan; for a
/// Titan in phase `S` never the tasker pair; otherwise the tasker rules.
pub(super) fn ability_allowed(_space_mgr: &SpaceManager, npc: &CellEntity, id: i32) -> bool {
    if !is_titan(npc) {
        return true;
    }
    let default_state = TitanState::default();
    let state = npc.extensions.get::<TitanState>().unwrap_or(&default_state);
    if state.phase == Phase::S && matches!(id, CREATE_TASKER | DETONATE_TASKER) {
        return false;
    }
    tasker::allowed(state, id, Instant::now())
}
