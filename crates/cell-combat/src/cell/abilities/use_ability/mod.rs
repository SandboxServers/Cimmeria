//! The `useAbility(abilityId, targetId)` flow, split along its phases.
//!
//! Submodule layout:
//! - `handle` — the main `handle_use_ability` validate → consume → fire →
//!   resolve flow. It mints the cast's `cast_id` (AB-T1) and opens the cast
//!   scope around a zero-warmup fire.
//! - `weapon_requirement` — the players-only weapon-moniker requirement
//!   (CS-07, OD-CS11): `WrongWeaponType` feedback, no cooldown.
//! - `auto_cycle_commit` — the launch's auto-cycle arm / deactivate-flag
//!   clear, once the cooldown has started.
//! - `beneficial` — who a player's cast lands on (AB-01): the #444 target
//!   gate, `resolve_cast_target` (Self casts on the caster, heals on allies,
//!   the D-AB02 fallback) and the damage-free `fire_beneficial`.
//! - `gate_rows` — the launch's refusal rows (AB-T2): one `abilities` row
//!   for every early return that has no answer of its own.
//! - `cast_gate_kernel` — the proven rules of a cast (generated from
//!   `cast_gate_kernel.pf`): the order of the caster checks, whom a cast may
//!   be aimed at, the ammo and weapon gates, auto-cycle, and the warmup
//!   re-check.
//! - `cast_range` — the range gate shared by the launch and the warmup
//!   fire: the maximum for every caster, the `min_range` for players
//!   (#1016), and the `onErrorCode` 42 refusal.
//! - `fire_los` — the players-only fire-time line-of-sight gate (NA31).
//! - `auto_reload` — the post-fire auto-reload trigger (`maybe_trigger_auto_reload`).
//! - `kill_credit` — `handle_use_ability_with_kill_credit`, the content-engine
//!   `EntityDeath` wrapper for single-target player-driven casts.
//! - `fire` — the post-warmup half of a cast (ammo, `Ability_End`, target
//!   resolution), run at once for a zero warmup or by the warmup tick.
//! - `warmup` — the pending cast between `Ability_Begin` and the fire: the
//!   launch side, the 100 ms tick, and the interrupt (AT-10).
//! - `not_known` — the `onErrorCode` 167 answer to a press of an ability
//!   the player does not know.
//! - `no_mechanics` — `ability_has_mechanics` and the AB-12 refusal of a
//!   press that cannot do anything: `onErrorCode`, a feedback line, no
//!   cooldown (D-AB10).
//! - `weapon_gate` — the weapon-attack launch gates: the holstered-draw
//!   queue, one queued shot at a time, the slot-swap lockout.
//! - `summon` — the pet-summon diversions (pets PT-03): the launch refusals,
//!   and the fire that spawns the pet instead of resolving a target.
//! - `owner_pet` — owner abilities that act on the owner's pet (pets PT-08):
//!   the same launch/fire diversions, and the tick that expires pet buffs
//!   and carries out To The Death.
//! - `support_shot` — beneficial ammo (AM-11d): the ally/self admission and
//!   hostile refusal at launch and fire, and the damage-free resolve that
//!   runs only the ammo's on-hit effect.
//! - `npc_weapon_nvps` — NY-22a: the NPC getAmmoType NVP on phase sequences.
//! - `presentation` — NY-24b (D-NY4): an NPC template's own event set for a
//!   shared ability, read at the phase sequence send.
//! - `sequence` — the Ability_Begin / Ability_End / Ability_Interrupt
//!   `onSequence`: shared packing, owner + witnesses routing, and the NPC
//!   attack-animation WARNs (NA43).

mod auto_cycle_commit;
mod auto_reload;
mod beneficial;
mod cast_gate_kernel;
mod cast_range;
mod fire;
mod fire_los;
mod gate_rows;
mod handle;
mod incapacitated;
mod kill_credit;
mod kill_credit_owned;
mod no_mechanics;
mod not_known;
mod npc_weapon_nvps;
mod owner_pet;
mod presentation;
mod projectile_travel;
mod sequence;
mod shield_full;
mod summon;
mod support_shot;
mod warmup;
mod weapon_gate;
mod weapon_requirement;

#[cfg(test)]
mod tests;

// Public re-exports — keep `crate::cell::abilities::use_ability::Foo` paths
// stable for callers (and `super::*` resolution for `tests`).
pub use handle::handle_use_ability;
pub use kill_credit::handle_use_ability_with_kill_credit;
pub(crate) use kill_credit_owned::{
    owned_credit_pays_owner, owned_entity_death, owned_plain_npc_kill,
};
pub use owner_pet::{is_owner_pet_ability, owner_pet_tick, owner_pet_tick_at};
pub use projectile_travel::drain_due_hits;

pub(super) use fire::fire_cast;
pub use kill_credit::credit_ground_deaths;
pub(crate) use kill_credit::credited_player;
pub(in crate::cell::abilities) use sequence::ability_sequence_args;
pub(super) use sequence::{play_ability_sequence, AbilityPhase, PhaseSequence};
#[cfg(test)]
pub(crate) use warmup::resolve_warmups;
pub(crate) use warmup::{attach_ground_point, interrupt_pending_cast, is_casting, InterruptReason};
pub use warmup::{interrupt_unlearned_cast, warmup_tick};

pub use fire_los::{fire_line_of_sight, FireLos};
pub(in crate::cell::abilities) use support_shot::{classify, SupportTarget};

#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub use auto_reload::maybe_trigger_auto_reload_for_test;
