//! Ability invocation handler for the CellService.
//!
//! Processes `useAbility` calls from the client: validates the ability exists
//! in the entity's known list, checks cooldowns, starts warmup/cooldown timers,
//! resolves damage against the target, and sends results to the client.
//!
//! Submodule layout:
//! - `dispatch` — ground-targeted auto-aim entry point.
//! - `use_ability` — main `handle_use_ability` flow (validate → consume → fire → resolve),
//!   including the warmup between launch and fire (AT-10).
//! - `damage_apply` — per-target damage application, shared between the
//!   targeted path and ground-target AoE so cooldown/ammo consume happens
//!   once per invocation but damage applies to each target in radius.
//! - `death` — ordered wire protocol burst when a target dies.
//! - `effect_routing` — where each effect of a cast lands (AB-07): user
//!   halves on the caster, beneficial area halves on its allies, and the
//!   scoped defs a ground cast's and a splash's secondary targets take.
//! - `effect_plan` — the `abilities.effect` `effect_planned` row: one per
//!   effect per target, its path and reason (AB-T3).
//! - `deployable` — deployable abilities (Phase 0): the ground-point
//!   launch, the fire that places the object, and its pulse tick.
//! - `auto_cycle_state` — the broadcast every `BSF_AUTO_CYCLING` transition
//!   goes through.
//! - `messaging` — entity-method routing (player vs witness) + dirty-stat flush.
//! - `movement_type` — the NPC movement-type cache (nothing goes on the wire).
//! - `timer_update` — `onTimerUpdate` goes to the owning player's client only.
//! - `wire_ledger` — the `abilities.wire` row for every client-bound ability
//!   send (AB-T4).
//! - `metrics` — the AB-T6 counters and histograms and their label enums.
//! - `loot_drop` — on-death loot generation + interaction-flag updates.
//! - `resolve` — per-weapon ability resolution (items_event_sets lookup).
//! - `rng` — deterministic pseudo-random for combat rolls.
//!
//! Reference: `python/cell/AbilityManager.py:1004-1056`

mod auto_cycle_state;
pub(crate) mod cast_trace;
mod cone_aoe;
mod cooldown_reset;
mod damage_apply;
mod death;
mod deployable;
mod dispatch;
mod effect_plan;
mod effect_routing;
mod effect_rules_kernel;
#[cfg(test)]
mod effect_rules_kernel_tests;
#[cfg(test)]
mod enumerations_xml;
mod loot_drop;
mod messaging;
#[cfg(test)]
mod method_name_log_tests;
pub(crate) mod metrics;
mod movement_type;
#[cfg(test)]
mod movement_type_log_tests;
mod resolve;
mod rng;
mod timer_update;
mod use_ability;
pub(crate) mod wire_ledger;

#[cfg(test)]
mod tests;

// Public re-exports — keep `crate::cell::abilities::Foo` paths stable for callers.
pub use auto_cycle_state::send_auto_cycle_state;
pub use cone_aoe::{collect_cone_targets, fan_out_cone_effects, log_effect_flag_categories};
pub use cooldown_reset::{clear_cooldown_timer, reset_all_cooldowns, CooldownReset};
pub use death::kill_npc_out_of_band;
pub(crate) use death::npc_only_kill;
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub use death::resolve_death_for_test;
pub use deployable::{deployable_tick, deployable_tick_at};
pub use dispatch::handle_use_ability_on_ground;
pub use loot_drop::{roll_loot_entries, INT_NORMAL_LOOT};
pub use messaging::{
    request_appearance_refresh, send_entity_method, send_entity_method_to_self_and_witnesses,
    send_entity_method_to_witnesses, Delivery, WireRoute,
};
pub use movement_type::broadcast_movement_type;
pub use wire_ledger::{send_ledgered as send_entity_method_ledgered, WireCtx};
// `send_entity_method_to_witnesses` and `send_entity_method_to_self_and_witnesses`
// land here for #278 child PRs to adopt. They stay private to the `messaging`
// module until the first child callsite migrates — at which point the
// migrating PR adds the re-exports it needs.
pub use resolve::{
    ability_for_active_weapon, ability_for_item, is_ability_granted_by_active_weapon,
};
pub use timer_update::{send_timer_update, send_timer_update_ctx, TimerRoute};
pub use use_ability::{
    credit_ground_deaths, fire_line_of_sight, interrupt_unlearned_cast, warmup_tick, FireLos,
};
pub(crate) use use_ability::{
    credited_player, interrupt_pending_cast, is_casting, owned_credit_pays_owner,
    owned_entity_death, owned_plain_npc_kill, InterruptReason,
};
pub use use_ability::{drain_due_hits, is_owner_pet_ability, owner_pet_tick, owner_pet_tick_at};
pub use use_ability::{handle_use_ability, handle_use_ability_with_kill_credit};

pub(crate) use damage_apply::apply_damage_to_target;
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub use use_ability::maybe_trigger_auto_reload_for_test;
#[cfg(test)]
pub(crate) use use_ability::resolve_warmups;
