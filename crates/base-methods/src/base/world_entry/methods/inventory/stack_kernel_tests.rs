//! `stack_kernel` against the rules it replaced. Stacks run from 1, the
//! smallest a row can hold; the kernel's answer below that is pinned apart.

use cimmeria_entity::inventory::{INV_BANK, INV_CRAFTING, INV_MAIN};

use super::stack_kernel::*;

const COUNTS: [i32; 9] = [1, 2, 3, 7, 499, 500, 501, i32::MAX - 1, i32::MAX];
const ASKED: [i32; 12] = [
    i32::MIN,
    -1,
    0,
    1,
    2,
    3,
    7,
    499,
    500,
    501,
    i32::MAX - 1,
    i32::MAX,
];

#[test]
fn player_movable_matches_the_old_allowlist() {
    for id in (-2..=40).chain([i32::MIN, i32::MAX]) {
        let old = match id {
            INV_MAIN..=14 | INV_CRAFTING => Movable::Yes,
            INV_BANK => Movable::VaultSession,
            _ => Movable::No,
        };
        assert_eq!(player_movable(id), old, "container {id}");
    }
}

#[test]
fn slot_range_matches_the_old_checks() {
    for container in [-1, 0, 1, 3, 15, 17, 18] {
        for slot in [i32::MIN, -1, 0, 1, 39, 40, 99, 100, i32::MAX] {
            for max in [0, 1, 40, 100] {
                let over_ceiling = slot >= max && container != INV_BANK;
                assert_eq!(
                    slot_in_bag(container, slot, 0, max),
                    !(container <= 0 || slot < 0 || over_ceiling)
                );
                assert_eq!(slot_is_unlocked(slot, max), slot < max);
            }
        }
    }
}

#[test]
fn quantity_matches_the_old_rule() {
    for stack in COUNTS {
        for asked in ASKED {
            let quantity = if asked <= 0 { stack } else { asked };
            let old = if quantity > stack {
                MoveQuantity::OverStack
            } else {
                MoveQuantity::Take(quantity)
            };
            assert_eq!(resolve_quantity(asked, stack), old, "{asked} of {stack}");
        }
    }
}

fn stack(count: i32) -> ItemStack {
    ItemStack {
        type_id: 5,
        count,
        bound: false,
        durability: 100,
        charges: 3,
    }
}

/// The old `choose_shape`, with the stacks the old `accepted` reported.
fn old_plan(
    source: ItemStack,
    quantity: i32,
    occupant: Option<ItemStack>,
    max_stack: Option<i32>,
) -> MoveVerdict {
    let write = |shape, source_after, target_after| {
        MoveVerdict::Write(MovePlan {
            shape,
            source_after,
            target_after,
        })
    };
    let Some(occ) = occupant else {
        return if quantity < source.count {
            write(MoveShape::Split, source.count - quantity, quantity)
        } else {
            write(MoveShape::Whole, 0, source.count)
        };
    };
    let same = occ.bound == source.bound
        && occ.durability == source.durability
        && occ.charges == source.charges;
    if occ.type_id == source.type_id && same {
        let merged = occ.count.checked_add(quantity);
        if max_stack.zip(merged).is_some_and(|(max, n)| n <= max) {
            return write(
                MoveShape::Merge,
                source.count - quantity,
                occ.count + quantity,
            );
        }
    }
    if quantity < source.count {
        return MoveVerdict::SplitOntoOccupied;
    }
    write(MoveShape::Swap, occ.count, source.count)
}

/// Every resolved quantity (1 to the stack) against every occupant.
#[test]
fn plan_matches_the_old_shape_and_stacks() {
    let changes: [fn(&mut ItemStack); 5] = [
        |_| {},
        |s| s.type_id += 1,
        |s| s.bound = true,
        |s| s.durability -= 1,
        |s| s.charges -= 1,
    ];
    for count in COUNTS {
        for quantity in COUNTS.into_iter().filter(|q| *q <= count) {
            for max in [None, Some(0), Some(1), Some(500), Some(i32::MAX)] {
                let source = stack(count);
                assert_eq!(
                    plan_move(source, quantity, None, max),
                    old_plan(source, quantity, None, max)
                );
                for held in COUNTS {
                    for change in changes {
                        let mut occ = stack(held);
                        change(&mut occ);
                        assert_eq!(
                            plan_move(source, quantity, Some(occ), max),
                            old_plan(source, quantity, Some(occ), max),
                            "{quantity} of {count} onto {occ:?}, max {max:?}"
                        );
                    }
                }
            }
        }
    }
}

/// The removal paths, the vendor's item prices and the letter turn-in all
/// decided `count >= stack` and subtracted.
#[test]
fn take_matches_the_old_removals() {
    for held in COUNTS {
        for count in ASKED.into_iter().filter(|c| *c > 0) {
            let old = if count >= held {
                (held, 0)
            } else {
                (count, held - count)
            };
            let take = take_from_stack(held, count);
            assert_eq!((take.removed, take.left), old, "{count} of {held}");
        }
        assert_eq!(take_from_stack(held, -1).left, held);
    }
    assert_eq!(take_from_stack(-5, 1).removed, 0);
}

#[test]
fn vault_rights_match_the_old_bank_bits() {
    let need = |s, t, swap| {
        let r = vault_rights(s, t, swap);
        (r.deposit, r.withdraw)
    };
    // Deposit, withdraw, within; then the same as swaps.
    assert_eq!(need(false, true, false), (true, false));
    assert_eq!(need(true, false, false), (false, true));
    assert_eq!(need(true, true, false), (true, false));
    assert_eq!(need(false, true, true), (true, true));
    assert_eq!(need(true, false, true), (true, true));
    assert_eq!(need(true, true, true), (true, false));
}
