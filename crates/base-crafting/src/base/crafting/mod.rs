//! Crafting subsystem — BaseApp side, as a base plugin (#962 step 5; the
//! registrations are in `crate::CraftingPlugin`).
//!
//! Crafting state and inventory are base-owned, so every crafting verb is
//! decided here (`docs/analysis/crafting/work-packets.md`, "Contract fixed
//! by this ledger"):
//!
//! - [`request`]: the entry point for a crafting request (a [`CraftRequest`]
//!   the cell sends in the `CellToBaseMsg::Plugin` envelope). It logs the
//!   request and routes each verb to its handler.
//!
//! [`CraftRequest`]: crate::cell::messages::CraftRequest
//! - [`spend`]: `spendAppliedSciencePoints`, learning a discipline.
//! - [`research`] and [`reverse_engineer`]: the `research` and
//!   `reverseEngineer` inductions; [`induction_verb`] and [`item_lookup`]
//!   hold what an induction verb does around its own rule.
//! - [`alloy`]: `alloying`, one component plus elementary components into
//!   an alloy, as an induction.
//! - [`feedback`]: the rejection path. Every refused request gets a visible
//!   text line.
//! - [`sync`]: the owner-only pushes of crafting state to the client (136,
//!   138, 139, the ASP property) and the login sync.
//! - [`persistence`]: the `CraftingState` load/save round-trip between
//!   `sgw_player` + `sgw_player_discipline_expertise` and
//!   `cimmeria_entity::crafting::CraftingState`, with the starting paradigm
//!   levels applied on load.
//! - [`telemetry`]: the identity every crafting event carries, the three
//!   counters (`crafting_requests_total`, `crafting_rejections_total`,
//!   `crafting_jobs_total`), the induction job ids and the checked sends.
//! - [`handlers`]: the GM grants (`gmGiveExpertise`,
//!   `gmGiveAppliedSciencePoints`).
//! - [`gate`]: the station gate every craft-family verb passes first: a
//!   station in reach, a covering Field Crafting Tool, or "craft anywhere".
//! - [`tools`]: the Field Crafting Tool rule.
//! - [`options`]: `onUpdateCraftingOptions` (140) and the per-session
//!   stations, tools and "craft anywhere" behind it.
//! - [`allcraft`]: the GM `.allcraft` grant.
//! - [`gm_grant`]: the GM `.craftkit` and `.learnblueprint` grants.
//! - [`inventory_locks`]: the advisory locks every crafting write takes
//!   on a player's inventory before any row. Re-exported from
//!   `cimmeria-base-session`, where the rest of the inventory code takes the
//!   same locks.
//! - [`session`]: the induction engine. Each player runs one induction at
//!   a time, with up to [`session::MAX_INDUCTIONS`] held; the client's bar
//!   is the type-16 timer, and the job runs when it expires.
//! - [`transaction`]: the one database transaction an item verb's job
//!   runs at completion (consume inputs, grant products, adjust
//!   expertise), and the client updates after it.
//! - [`rng`]: the injectable RNG the rolling verbs use.
//! - [`item_use`]: using a Blueprint item or a Racial Paradigm Guide.
//! - [`craft`]: `craft`, making a known blueprint's product from one of
//!   its component sets.
//! - [`respec`]: `.respeccraft` and `respecCrafting` (100), the two-step
//!   crafting respec.

pub mod allcraft;
pub mod alloy;
pub mod craft;
mod crafting_kernel;
pub mod feedback;
pub mod gate;
pub mod gm_grant;
pub mod handlers;
pub mod induction_verb;
pub use cimmeria_base_session::base::inventory_locks;
pub mod item_lookup;
pub mod item_use;
pub mod options;
pub mod persistence;
pub mod request;
pub mod research;
pub mod respec;
pub mod reverse_engineer;
pub mod rng;
pub mod session;
pub mod spend;
pub mod sync;
pub mod telemetry;
pub mod tools;
pub mod transaction;

#[cfg(test)]
mod lock_order_tests;
#[cfg(test)]
mod test_packets;
#[cfg(test)]
mod test_players;
#[cfg(test)]
mod test_verbs;

#[cfg(test)]
mod kernel_tests {
    use super::crafting_kernel::*;

    #[test]
    fn expertise_is_monotone_in_the_delta_even_across_machine_limits() {
        for current in [i32::MIN, -1, 0, 37, 100, 101, i32::MAX] {
            let mut previous = 0;
            for delta in [i32::MIN, -101, -37, -1, 0, 1, 63, 101, i32::MAX] {
                let after = add_expertise(current, delta);
                let expected = (i64::from(current) + i64::from(delta)).clamp(0, 100);
                assert_eq!(i64::from(after), expected);
                assert!(after >= previous);
                previous = after;
            }
        }
    }

    #[test]
    fn asp_adjustments_saturate_and_spends_conserve_points() {
        assert_eq!(grant_asp(12, i32::MAX), i32::MAX);
        assert_eq!(grant_asp(i32::MIN, i32::MIN), 0);
        assert_eq!(grant_asp(12, -5), 7);
        assert_eq!(grant_asp(12, i32::MIN), 0);
        for current in [i32::MIN, -1, 0, 1, 10, i32::MAX] {
            for cost in [i32::MIN, -1, 0, 1, 10, i32::MAX] {
                let after = spend_asp(current, cost);
                assert_eq!(after.is_some(), (0..=current).contains(&cost));
                if let Some(left) = after {
                    assert!(left >= 0);
                    assert_eq!(i64::from(left) + i64::from(cost), i64::from(current));
                    assert_eq!(grant_asp(left, cost), current);
                }
            }
        }
    }

    #[test]
    fn crafting_refuses_bad_quantities_while_kits_saturate() {
        assert_eq!(craft_quantity(13, 3), Some(39));
        assert_eq!(craft_quantity(i32::MAX, 1), Some(i32::MAX));
        assert_eq!(craft_quantity(i32::MAX, 2), None);
        assert_eq!(craft_quantity(0, 1), None);
        assert_eq!(craft_quantity(i32::MIN, -1), None);
        assert_eq!(kit_quantity(i32::MAX, 2), i32::MAX);
        assert_eq!(kit_quantity(i32::MIN, 2), 2);
    }

    #[test]
    fn stack_changes_preserve_leftovers_and_never_overfill() {
        assert_eq!(take_stack(3, 7), (3, 0, 4));
        assert_eq!(take_stack(i32::MAX, 1), (1, i32::MAX - 1, 0));
        assert_eq!(take_stack(i32::MIN, 1), (0, i32::MIN, 1));
        assert_eq!(take_stack(1, i32::MIN), (0, 1, i32::MIN));
        assert_eq!(merge_stack(7, 3, 10), Some(10));
        assert_eq!(merge_stack(i32::MAX, 1, i32::MAX), None);
        assert_eq!(merge_stack(1, i32::MIN, 10), None);
    }

    #[test]
    fn progression_and_queue_limits_are_strict() {
        assert_eq!(elementary_tier(i32::MIN), None);
        assert_eq!(elementary_tier(2), Some(1));
        assert_eq!(raise_paradigm(9, 10), Some(10));
        assert_eq!(raise_paradigm(i8::MAX, 10), None);
        assert!(!research_eligible(50, 50));
        assert!(research_eligible(49, 50));
        assert!(induction_has_room(9, false, 10));
        assert!(!induction_has_room(9, true, 10));
        assert!(!induction_has_room(u64::MAX, true, u64::MAX));
    }
}
