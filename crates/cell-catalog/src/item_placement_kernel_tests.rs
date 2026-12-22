//! The placement rules against the ones the kernel replaced, over every list
//! of up to three bags and every request.

use crate::item_placement::*;

fn old_never_granted(c: i32) -> bool {
    c == INV_BUYBACK || STORAGE_CONTAINERS.contains(&c)
}

fn old_first(sets: &[i32]) -> Option<i32> {
    if sets.is_empty() {
        return Some(INV_MAIN);
    }
    sets.iter()
        .copied()
        .find(|&c| c == INV_MAIN || c == INV_CRAFTING)
}

fn old_grant(sets: &[i32], requested: i32) -> Option<i32> {
    if old_never_granted(requested) {
        return old_first(sets);
    }
    if requested != INV_MAIN && requested != INV_CRAFTING {
        return Some(requested);
    }
    let allowed = if sets.is_empty() {
        requested == INV_MAIN
    } else {
        sets.contains(&requested)
    };
    if allowed {
        return Some(requested);
    }
    Some(
        old_first(sets)
            .or_else(|| sets.contains(&2).then_some(2))
            .unwrap_or(requested),
    )
}

#[test]
fn placement_matches_the_old_rules() {
    let bags = [0, 1, 2, 3, 14, 15, 16, 17, 20, 21];
    let mut lists: Vec<Vec<i32>> = vec![vec![]];
    for a in bags {
        lists.push(vec![a]);
        for b in bags {
            lists.push(vec![a, b]);
            lists.extend(bags.map(|c| vec![a, b, c]));
        }
    }
    for list in &lists {
        assert_eq!(first_player_container(list), old_first(list), "{list:?}");
        for requested in (-1..=22).chain([i32::MIN, i32::MAX]) {
            assert_eq!(never_granted(requested), old_never_granted(requested));
            assert_eq!(
                grant_container(list, requested),
                old_grant(list, requested),
                "{list:?} asked for {requested}"
            );
        }
    }
}
