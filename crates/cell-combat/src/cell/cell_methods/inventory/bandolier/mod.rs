//! Bandolier slot operations, split by concern:
//! - [`active_slot`]: dirty-ammo persistence flush + the active-slot swap
//!   (holster choreography).
//! - [`ammo_change`]: the per-slot ammo-type swap.
//! - [`switch_return`]: unfired special rounds back to the bags on an
//!   ammo-type swap (ammo campaign AM-02; created empty by AM-F).
//! - [`weapon_abilities`]: the abilities a weapon grants and their swap on
//!   an active-slot change or an active-weapon change.

mod active_slot;
#[cfg(test)]
mod active_slot_flush_tests;
mod ammo_change;
pub(in crate::cell::cell_methods) mod ammo_rules_kernel;
#[cfg(test)]
mod ammo_rules_kernel_tests;
#[cfg(test)]
mod bandolier_identity_tests;
mod switch_return;
mod weapon_abilities;

// Re-export discipline: keep the import paths the inventory `mod.rs`
// re-exports and `dispatch.rs` reaches for identical after the split.
pub use active_slot::handle_request_active_slot_change;
pub use active_slot::{flush_dirty_bandolier_ammo, flush_dirty_bandolier_ammo_at_logout};
pub use ammo_change::handle_request_ammo_change;
pub use switch_return::{begin_switch_return, handle_switch_returned, SwitchReturn};
pub use weapon_abilities::{on_active_weapon_changed, weapon_ability_set};
