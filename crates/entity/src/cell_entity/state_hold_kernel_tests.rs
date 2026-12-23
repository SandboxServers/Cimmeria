//! The proven state-flag holds against a copy of the Rust rules they replaced.

use super::state_hold_kernel::*;

const HOLDS: [u32; 5] = [0, 1, 2, 7, u32::MAX];

#[test]
fn holds_match_the_old_rules() {
    for holds in HOLDS {
        for is_set in [false, true] {
            // `set_state_flag` as it was, where `+= 1` overflowed at `u32::MAX`.
            let added = add_hold(holds, is_set);
            assert_eq!(added.holds, holds.saturating_add(1));
            assert_eq!(added.flip, !is_set);

            // `unset_state_flag` as it was.
            let old = if holds == 0 {
                (0, false)
            } else if holds - 1 == 0 {
                (0, is_set)
            } else {
                (holds - 1, false)
            };
            let dropped = drop_hold(holds, is_set);
            assert_eq!((dropped.holds, dropped.flip), old);
        }
    }
}
