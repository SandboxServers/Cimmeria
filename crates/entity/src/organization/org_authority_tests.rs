//! `org_authority_kernel.pf` against copies of the handler checks it replaced,
//! over every rank, type and combination of the bits each rule reads.

use super::org_authority_kernel::{self as rules, LeavePlan, MaskEdit, MemberRef, OrgVerdict};
use super::{OrgPermission, OrgRank, OrgType};

use OrgVerdict as V;

const PROMOTE: u32 = OrgPermission::PROMOTE.bits();
const DEMOTE: u32 = OrgPermission::DEMOTE.bits();
const EJECT: u32 = OrgPermission::EJECT.bits();

/// Every mask over the bits the rules read, with and without the rest set.
fn masks() -> impl Iterator<Item = u32> {
    (0..8u32).flat_map(|n| {
        let picked = ((n & 1) * PROMOTE) | (((n >> 1) & 1) * DEMOTE) | (((n >> 2) & 1) * EJECT);
        let rest = OrgPermission::ALL.bits() & !(PROMOTE | DEMOTE | EJECT);
        [picked, picked | rest]
    })
}

/// The rank list each type had before the kernel.
fn old_valid(rank: i32, org_type: OrgType) -> bool {
    OrgRank::for_type(org_type)
        .iter()
        .any(|r| i32::from(r.as_u8()) == rank)
}

fn old_kick(mask: u32, is_self: bool, actor: u8, target: Option<u8>) -> V {
    if mask & EJECT != EJECT {
        return V::MissingPermission;
    }
    let Some(target) = target else {
        return V::NoTarget;
    };
    if is_self {
        return V::SelfTarget;
    }
    if actor <= target {
        return V::RankTooLow;
    }
    V::Allowed
}

fn old_rank_change(t: OrgType, mask: u32, actor: u8, is_self: bool, cur: u8, to: u8) -> V {
    if is_self {
        return V::SelfTarget;
    }
    if !old_valid(i32::from(to), t) {
        return V::RankNotInType;
    }
    if to == 8 {
        return V::LeaderPinned;
    }
    if to == cur {
        return V::RankUnchanged;
    }
    let needed = if to > cur { PROMOTE } else { DEMOTE };
    if mask & needed != needed {
        return V::MissingPermission;
    }
    if actor <= cur || actor <= to {
        return V::RankTooLow;
    }
    V::Allowed
}

fn old_gm_rank_change(t: OrgType, cur: u8, to: u8) -> V {
    if !old_valid(i32::from(to), t) {
        return V::RankNotInType;
    }
    if to == 8 || cur == 8 {
        return V::LeaderPinned;
    }
    if to == cur {
        return V::RankUnchanged;
    }
    V::Allowed
}

fn old_row_edit(t: OrgType, mask: u32, needed: u32, actor: u8, rank: i32, pinned: bool) -> V {
    if !old_valid(rank, t) {
        return V::RankNotInType;
    }
    if pinned && rank == 8 {
        return V::LeaderPinned;
    }
    if mask & needed != needed {
        return V::MissingPermission;
    }
    if i32::from(actor) == rank {
        return V::OwnRank;
    }
    if i32::from(actor) <= rank {
        return V::RankTooLow;
    }
    V::Allowed
}

fn old_add(t: OrgType, rank: u8, memberless: bool) -> V {
    if !old_valid(i32::from(rank), t) {
        return V::RankNotInType;
    }
    match (memberless, rank == 8) {
        (true, false) => V::NeedsLeader,
        (false, true) => V::LeaderPinned,
        _ => V::Allowed,
    }
}

#[test]
fn a_rank_belongs_to_the_types_that_list_it() {
    for t in OrgType::ALL {
        for rank in (-3..=300).chain([i32::MIN, i32::MAX, 258, 264]) {
            assert_eq!(rules::rank_in_type(t.into(), rank), old_valid(rank, t));
        }
    }
}

#[test]
fn acting_on_a_member_matches_the_old_kick_checks() {
    for mask in masks() {
        for actor in 0..=8 {
            for is_self in [false, true] {
                for target in std::iter::once(None).chain((0..=8).map(Some)) {
                    let found = target.map(|rank| MemberRef {
                        player_id: if is_self { 5 } else { 6 },
                        rank,
                    });
                    assert_eq!(
                        rules::act_on_member(mask, EJECT, 5, actor, found),
                        old_kick(mask, is_self, actor, target),
                        "mask {mask:#x} actor {actor} self {is_self} target {target:?}"
                    );
                }
            }
        }
    }
}

#[test]
fn rank_changes_match_the_old_checks() {
    for t in OrgType::ALL {
        for cur in 0..=8 {
            for to in 0..=u8::MAX {
                assert_eq!(
                    rules::gm_change_rank(t.into(), cur, to),
                    old_gm_rank_change(t, cur, to)
                );
                for mask in masks() {
                    for actor in 0..=8 {
                        for me in [false, true] {
                            assert_eq!(
                                rules::change_rank(
                                    t.into(),
                                    mask,
                                    PROMOTE,
                                    DEMOTE,
                                    actor,
                                    me,
                                    cur,
                                    to
                                ),
                                old_rank_change(t, mask, actor, me, cur, to),
                                "{t:?} mask {mask:#x} actor {actor} self {me} {cur} -> {to}"
                            );
                        }
                    }
                }
            }
        }
    }
}

#[test]
fn rank_row_edits_match_the_old_checks() {
    for t in OrgType::ALL {
        for mask in masks() {
            for actor in 0..=8 {
                for rank in (-1..=9).chain([i32::MIN, 258, i32::MAX]) {
                    for pinned in [false, true] {
                        assert_eq!(
                            rules::edit_rank_row(t.into(), mask, EJECT, actor, rank, pinned),
                            old_row_edit(t, mask, EJECT, actor, rank, pinned)
                        );
                    }
                }
            }
        }
    }
}

#[test]
fn leaving_inviting_and_joining_match_the_old_checks() {
    for rank in 0..=8 {
        for count in 0..=4 {
            let old = if count > 1 && rank == 8 {
                LeavePlan::LeaderMustStay
            } else if count <= 1 {
                LeavePlan::Disband
            } else {
                LeavePlan::Leave
            };
            assert_eq!(rules::leave_plan(count, rank), old);
        }
        for t in OrgType::ALL {
            for memberless in [false, true] {
                assert_eq!(
                    rules::add_at_rank(t.into(), rank, memberless),
                    old_add(t, rank, memberless)
                );
            }
        }
    }
    for (mask, held, verdict) in [
        (0, None, V::MissingPermission),
        (0, Some(9), V::MissingPermission),
        (EJECT, None, V::Allowed),
        (EJECT, Some(9), V::AlreadyMember),
        (EJECT, Some(8), V::AlreadyInType),
    ] {
        assert_eq!(rules::invite(mask, EJECT, 9, held), verdict);
    }
}

/// The old formula, over a spread of masks that sets every bit both ways.
#[test]
fn mask_edits_match_the_old_formula() {
    let mut word = 0x9E37_79B9u32;
    let mut next = || {
        word ^= word << 13;
        word ^= word >> 17;
        word ^= word << 5;
        word & OrgPermission::ALL.bits()
    };
    for _ in 0..200_000 {
        let (stored, asked, held) = (next(), next(), next() | next());
        for t in OrgType::ALL {
            let editable = OrgPermission::editable_for(t).bits();
            let new = (stored & !editable) | (asked & editable);
            let unheld = (new ^ stored) & !held;
            let old = if unheld != 0 {
                MaskEdit::Unheld(unheld)
            } else {
                MaskEdit::Store(new)
            };
            assert_eq!(rules::edit_mask(stored, asked, editable, held), old);
        }
    }
}
