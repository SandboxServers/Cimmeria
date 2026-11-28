//! NR-26a: the first half of the lineup rows (D-NR4). Each lineup row takes the
//! set of its source template, the template its spawn tag
//! `DebugArea_VisualLineup_<source>` names. The rows here are the Jaffa and
//! human lineup actors on set 390 = {733 Fists Melee AA} (D-NR6, STRONGLY
//! INFERRED), and lineup 1486 on set 4, which its source 189 (Praxis Jaffa
//! Guard) already holds. NR-26b adds the second half: 1497-1516, 1523 and
//! 1524 on set 390, and 1555 on set 6, which its source 76 (ScavDog) already
//! holds.

use super::assert_set_for_templates;

/// The 27 first-half lineup rows and their sets. Revert proof: reverting the
/// 1455 row to NULL fails here by its id.
#[test]
fn lineup_first_half_carries_its_sets() {
    let pairs: Vec<(i32, i32)> = [1429, 1430]
        .into_iter()
        .chain(1455..=1475)
        .chain([1482, 1483, 1484])
        .map(|id| (id, 390))
        .chain([(1486, 4)])
        .collect();
    assert_eq!(pairs.len(), 27, "the first half holds 27 lineup rows");
    assert_set_for_templates(&pairs);
}

/// The 23 second-half lineup rows and their sets. Revert proof: reverting the
/// 1497 row to NULL fails here by its id.
#[test]
fn lineup_second_half_carries_its_sets() {
    let pairs: Vec<(i32, i32)> = (1497..=1516)
        .chain([1523, 1524])
        .map(|id| (id, 390))
        .chain([(1555, 6)])
        .collect();
    assert_eq!(pairs.len(), 23, "the second half holds 23 lineup rows");
    assert_set_for_templates(&pairs);
}
