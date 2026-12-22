//! The proven special-ammo rules against copies of the Rust rules they replaced.

use super::ammo_rules_kernel::*;

const COUNTS: [i32; 8] = [i32::MIN, -1, 0, 1, 7, 30, 200, i32::MAX];

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

/// `validate_ammo_change`'s checks as they were.
#[test]
fn ammo_change_keeps_the_old_order() {
    for ammo_type in COUNTS {
        for slots in 0..4usize {
            for b in 0..8 {
                let (has_def, default, listed) = (bit(b, 0), bit(b, 1), bit(b, 2));
                let old = if ammo_type <= 0 {
                    AmmoChangeVerdict::NonPositiveType
                } else if slots == 0 {
                    AmmoChangeVerdict::NotInBandolier
                } else if slots > 1 {
                    AmmoChangeVerdict::AmbiguousSlot
                } else if !has_def {
                    AmmoChangeVerdict::NoWeaponDef
                } else if !default && !listed {
                    AmmoChangeVerdict::TypeNotAllowed
                } else {
                    AmmoChangeVerdict::Allowed
                };
                assert_eq!(ammo_change(ammo_type, slots, has_def, default, listed), old);
            }
        }
    }
}

/// `handle_switch_returned`'s settle and `reload_gate` as they were.
#[test]
fn settle_and_reload_match_the_old_rules() {
    for rounds in COUNTS {
        for remainder in COUNTS {
            for accepted in [false, true] {
                let old = match accepted {
                    true if remainder == 0 => (0, true),
                    true => (remainder, false),
                    false => (rounds, false),
                };
                let new = settle_switch(accepted, rounds, remainder);
                assert_eq!((new.clip, new.switched), old);
            }
        }
    }
    for b in 0..1u32 << 5 {
        let f = |i| bit(b, i);
        let old = if f(0) {
            ReloadGate::Blocked
        } else if !f(1) || !f(2) || !f(3) || f(4) {
            ReloadGate::Free
        } else {
            ReloadGate::Draw
        };
        assert_eq!(reload_plan(f(0), f(1), f(2), f(3), f(4)), old, "{b:b}");
    }
}

/// The old code added with `+` and let `set_slot_ammo` clamp to the clip. The
/// sum now stops at `i32::MAX`, where it overflowed.
#[test]
fn drawn_rounds_are_added_exactly() {
    for loaded in COUNTS {
        for drawn in COUNTS {
            let old = (drawn > 0).then(|| loaded.saturating_add(drawn));
            assert_eq!(clip_after_draw(loaded, drawn), old);
        }
    }
}
