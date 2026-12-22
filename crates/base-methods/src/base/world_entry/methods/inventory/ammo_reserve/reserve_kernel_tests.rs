//! The reserve plans and clip rules against the ones the kernel replaced.

use super::plan::{plan_draw, plan_return, ReturnPlan};
use super::reserve_kernel::*;

fn old_draw(stacks: &[i32], requested: i32) -> Vec<i32> {
    let mut left = requested.max(0);
    stacks
        .iter()
        .map(|&size| {
            let take = size.max(0).min(left);
            left -= take;
            take
        })
        .collect()
}

fn old_return(stacks: &[i32], cap: i32, free_slots: usize, n: i32) -> ReturnPlan {
    let cap = cap.max(0);
    let mut left = n.max(0);
    let merges = stacks
        .iter()
        .map(|&size| {
            let add = (cap - size).max(0).min(left);
            left -= add;
            add
        })
        .collect();
    let mut new_stacks = Vec::new();
    while left > 0 && cap > 0 && new_stacks.len() < free_slots {
        let size = cap.min(left);
        new_stacks.push(size);
        left -= size;
    }
    ReturnPlan {
        merges,
        new_stacks,
        remainder: left,
    }
}

/// `locked_stacks` reads only stacks above zero.
const STACKS: [i32; 6] = [1, 5, 499, 500, 501, i32::MAX];
const ROUNDS: [i32; 8] = [i32::MIN, -1, 0, 1, 12, 500, 1200, i32::MAX];

#[test]
fn draws_match_the_old_plan() {
    for a in STACKS {
        for b in STACKS {
            for c in STACKS {
                for n in ROUNDS {
                    let stacks = [a, b, c];
                    assert_eq!(plan_draw(&stacks, n), old_draw(&stacks, n));
                }
            }
        }
    }
}

#[test]
fn returns_match_the_old_plan() {
    for a in STACKS {
        for b in STACKS {
            for cap in [-1, 0, 1, 4, 500, i32::MAX] {
                for free in 0..4 {
                    for n in ROUNDS {
                        assert_eq!(
                            plan_return(&[a, b], cap, free, n),
                            old_return(&[a, b], cap, free, n),
                            "[{a}, {b}] cap {cap} free {free} n {n}"
                        );
                    }
                }
            }
        }
    }
}

#[test]
fn clip_rules_match_the_old_ones() {
    for clip_size in [-1, 0, 1, 30, i32::MAX] {
        for ammo in [i32::MIN, -1, 0, 1, 18, 30, 31, i32::MAX] {
            let loaded = ammo.clamp(0, clip_size.max(0));
            let room = clip_room(clip_size, ammo);
            assert_eq!(
                (room.loaded, room.room),
                (loaded, (clip_size - loaded).max(0))
            );
        }
    }
    for remainder in [0, 1, 30, i32::MAX] {
        let old = if remainder == 0 {
            (0, 9)
        } else {
            (remainder, 4)
        };
        let now = settle_switch(remainder, 4, 9);
        assert_eq!((now.rounds, now.ammo_type), old);
        assert_eq!(now.switched, remainder == 0);
    }
}
