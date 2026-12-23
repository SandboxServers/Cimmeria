//! The proven order of the `petInvokeAbility` checks against a copy of the
//! early returns it replaced, for every combination of facts.

use super::super::pet_order_kernel::{order_target, pet_ready, OrderTarget, PetReady};

fn old_ready(f: [bool; 6]) -> PetReady {
    let [in_list, toggled_off, unimplemented, dead, casting, on_cooldown] = f;
    if !in_list {
        return PetReady::NotInList;
    }
    if toggled_off {
        return PetReady::ToggledOff;
    }
    if unimplemented {
        return PetReady::NotImplemented;
    }
    if dead {
        return PetReady::PetIsDead;
    }
    if casting {
        return PetReady::StillCasting;
    }
    if on_cooldown {
        return PetReady::OnCooldown;
    }
    PetReady::CanCast
}

fn old_target(target_id: i32, f: [bool; 6]) -> OrderTarget {
    let [present, same_space, may_fight, state_ok, in_range, in_sight] = f;
    if target_id <= 0 {
        return OrderTarget::MayHit;
    }
    match present.then_some(()) {
        Some(()) if same_space => {}
        Some(()) => return OrderTarget::OtherSpace,
        None => return OrderTarget::TargetGone,
    }
    if !may_fight {
        return OrderTarget::MayNotFight;
    }
    if !state_ok {
        return OrderTarget::WrongState;
    }
    if !in_range {
        return OrderTarget::OutOfRange;
    }
    if !in_sight {
        return OrderTarget::NoLineOfSight;
    }
    OrderTarget::MayHit
}

fn every_combination() -> impl Iterator<Item = [bool; 6]> {
    (0..64u8).map(|bits| std::array::from_fn(|i| bits & (1 << i) != 0))
}

#[test]
fn pet_ready_matches_the_old_checks() {
    for f in every_combination() {
        let new = pet_ready(f[0], f[1], f[2], f[3], f[4], f[5]);
        assert_eq!(new, old_ready(f), "{f:?}");
    }
}

#[test]
fn order_target_matches_the_old_checks() {
    for id in [i32::MIN, -1, 0, 1, i32::MAX] {
        for f in every_combination() {
            let new = order_target(id, f[0], f[1], f[2], f[3], f[4], f[5]);
            assert_eq!(new, old_target(id, f), "{id} {f:?}");
        }
    }
}
