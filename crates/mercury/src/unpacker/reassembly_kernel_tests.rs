//! `reassembly_kernel` against the checks it replaced, kept here as they were
//! written before the kernel. `cap_tests` runs whole floods through the
//! assembler.

use super::reassembly_kernel::{
    held_after, is_full, judge_place, judge_room, FragmentPlace, RoomVerdict,
};
use crate::consts::{MAX_FRAGMENTS, MAX_PENDING_FRAGMENTED_BUNDLES, MAX_PENDING_FRAGMENT_BYTES};

#[test]
fn every_index_and_total_is_judged_as_before() {
    for total in 0..=u8::MAX {
        for index in 0..=u8::MAX {
            let old = if total == 0 {
                FragmentPlace::NoFragments
            } else if total as usize > MAX_FRAGMENTS {
                FragmentPlace::TooMany
            } else if index >= total {
                FragmentPlace::PastEnd
            } else {
                FragmentPlace::Valid
            };
            assert_eq!(judge_place(index, total, MAX_FRAGMENTS), old);
        }
    }
}

#[test]
fn bytes_are_kept_up_to_the_same_cap() {
    let cap = MAX_PENDING_FRAGMENT_BYTES;
    for held in [0, 1, cap - 1400, cap - 1, cap] {
        for incoming in [0, 1, 1399, 1400, 1401, cap, cap + 1] {
            for has_other in [false, true] {
                let old = if held + incoming <= cap {
                    RoomVerdict::Keep(held + incoming)
                } else if has_other {
                    RoomVerdict::EvictOther
                } else {
                    RoomVerdict::DropBundle
                };
                assert_eq!(judge_room(held, incoming, cap, has_other), old);
            }
        }
        assert_eq!(held_after(held, held), 0);
        assert_eq!(held_after(held, held / 2), held - held / 2);
    }
    // The old sum wrapped here in a release build, and let the bytes in.
    assert_eq!(
        judge_room(1, usize::MAX, cap, false),
        RoomVerdict::DropBundle
    );
    assert_eq!(held_after(1, 2), 0);
    for open in 0..40 {
        let old = open >= MAX_PENDING_FRAGMENTED_BUNDLES;
        assert_eq!(is_full(open, MAX_PENDING_FRAGMENTED_BUNDLES), old);
    }
}
