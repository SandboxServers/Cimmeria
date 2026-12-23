//! The proven cast rules against copies of the Rust rules they replaced, over
//! every combination of their flags.

use crate::cell::abilities::use_ability::cast_gate_kernel::*;

const SAMPLES: [i32; 9] = [i32::MIN, -5, -1, 0, 1, 2, 7, 30, i32::MAX];

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

#[test]
fn caster_gate_keeps_the_old_order() {
    for b in 0..1u32 << 9 {
        let old = if bit(b, 0) {
            CasterGate::Dead
        } else if bit(b, 1) {
            CasterGate::Incapacitated
        } else if bit(b, 2) {
            CasterGate::AlreadyWarming
        } else if !bit(b, 3) {
            if bit(b, 4) {
                CasterGate::NotKnown
            } else {
                CasterGate::UnknownId
            }
        } else if bit(b, 5) {
            CasterGate::WrongWeapon
        } else if bit(b, 6) {
            CasterGate::OnCooldown
        } else if bit(b, 7) {
            CasterGate::NoMechanics
        } else if bit(b, 8) {
            CasterGate::ShieldFull
        } else {
            CasterGate::Clear
        };
        let new = caster_gate(
            bit(b, 0),
            bit(b, 1),
            bit(b, 2),
            bit(b, 3),
            bit(b, 4),
            bit(b, 5),
            bit(b, 6),
            bit(b, 7),
            bit(b, 8),
        );
        assert_eq!(new, old, "{b:b}");
    }
}

/// The body `support_shot::classify` had.
fn old_classify(
    is_self: bool,
    may_attack: bool,
    is_player: bool,
    dummy: bool,
    same_space: bool,
) -> SupportTarget {
    if is_self {
        return SupportTarget::Ally;
    }
    if may_attack {
        return SupportTarget::Hostile;
    }
    if is_player && same_space {
        return SupportTarget::Ally;
    }
    if dummy && same_space {
        return SupportTarget::Ally;
    }
    SupportTarget::Other
}

/// The body `beneficial::target_gate` had, after the launch's dead check.
fn old_target_gate(
    dead: bool,
    is_player: bool,
    support_shot: bool,
    beneficial: bool,
    side: SupportTarget,
    may_attack: bool,
) -> TargetGate {
    if dead {
        return TargetGate::TargetDead;
    }
    if support_shot {
        match side {
            SupportTarget::Hostile => return TargetGate::SupportAtHostile,
            SupportTarget::Ally => return TargetGate::Friendly,
            SupportTarget::Other => {}
        }
    }
    if beneficial {
        if side == SupportTarget::Ally {
            return TargetGate::Friendly;
        }
        return TargetGate::BeneficialAtNonAlly;
    }
    if is_player && !may_attack {
        return TargetGate::NotAttackable;
    }
    TargetGate::Attack
}

#[test]
fn targeting_matches_the_old_rules() {
    for b in 0..1u32 << 5 {
        let f = |i| bit(b, i);
        assert_eq!(
            support_side(f(0), f(1), f(2), f(3), f(4)),
            old_classify(f(0), f(1), f(2), f(3), f(4)),
            "{b:b}"
        );
        for side in [
            SupportTarget::Ally,
            SupportTarget::Hostile,
            SupportTarget::Other,
        ] {
            assert_eq!(
                target_gate(f(0), f(1), f(2), f(3), side, f(4)),
                old_target_gate(f(0), f(1), f(2), f(3), side, f(4)),
                "{b:b} {side:?}"
            );
        }
        // The old `resolve`, with `no_ally` for the last branch.
        let (beneficial, self_only, named, living_ally, fall_back) = (f(0), f(1), f(2), f(3), f(4));
        let old = if !beneficial {
            if named {
                CastLanding::OnNamedTarget
            } else {
                CastLanding::Nowhere
            }
        } else if self_only {
            CastLanding::OnCaster
        } else if named && living_ally {
            CastLanding::OnAlly
        } else if fall_back {
            CastLanding::OnCaster
        } else {
            CastLanding::Nowhere
        };
        assert_eq!(
            cast_landing(beneficial, self_only, named, living_ally, fall_back),
            old,
            "{b:b}"
        );
    }
}

#[test]
fn ammo_rules_match_the_old_rules() {
    for required in SAMPLES {
        for loaded in SAMPLES {
            for b in 0..1u32 << 5 {
                let f = |i| bit(b, i);
                let (is_player, reloading) = (f(0), f(1));
                let old = if required > 0 && is_player && reloading {
                    AmmoGate::Reloading
                } else if required > 0 && is_player && loaded < required {
                    AmmoGate::TooFewRounds
                } else {
                    AmmoGate::Ready
                };
                assert_eq!(ammo_gate(is_player, required, reloading, loaded), old);

                // The old code subtracted and let `set_slot_ammo` clamp at 0.
                let old =
                    (required > 0 && is_player).then(|| loaded.saturating_sub(required).max(0));
                assert_eq!(rounds_after_shot(is_player, required, loaded), old);

                let same_weapon = f(2);
                let old = if f(3) {
                    FireGate::CasterDied
                } else if is_player && !same_weapon {
                    FireGate::WeaponChanged
                } else if required > 0 && is_player && (reloading || loaded < required) {
                    FireGate::AmmoUnavailable
                } else {
                    FireGate::CasterReady
                };
                assert_eq!(
                    fire_gate(f(3), is_player, same_weapon, required, reloading, loaded),
                    old
                );

                // `required` stands in for the clip size here.
                let old =
                    f(4) && is_player && f(2) && required > 0 && loaded == 0 && !f(1) && !f(3);
                assert_eq!(
                    auto_reload_due(f(4), is_player, f(2), required, loaded, f(1), f(3)),
                    old
                );
            }
        }
    }
}

#[test]
fn weapon_hold_auto_cycle_and_warmup_match_the_old_rules() {
    for b in 0..1u32 << 6 {
        let f = |i| bit(b, i);
        for required in SAMPLES {
            let old = if required <= 0 {
                WeaponHold::Proceed
            } else if f(0) {
                WeaponHold::AlreadyQueued
            } else if f(1) {
                WeaponHold::SwapInProgress
            } else if f(2) && f(3) && !f(4) {
                WeaponHold::DrawFirst
            } else {
                WeaponHold::Proceed
            };
            assert_eq!(weapon_hold(required, f(0), f(1), f(2), f(3), f(4)), old);
        }

        let (is_player, armed, friendly, stops, never_arms) = (f(0), f(1), f(2), f(3), f(4));
        let old = if !(is_player && armed && !friendly && (stops || !never_arms)) {
            AutoCycleStep::Leave
        } else if stops {
            AutoCycleStep::Stop
        } else {
            AutoCycleStep::Arm
        };
        assert_eq!(
            auto_cycle_step(is_player, armed, friendly, stops, never_arms),
            old
        );

        let (left_space, may_move, too_far, over) = (f(0), f(1), f(2), f(3));
        let moved = if left_space {
            true
        } else if may_move {
            false
        } else {
            too_far
        };
        let old = if moved {
            WarmupStep::Interrupt
        } else if !over {
            WarmupStep::KeepWarming
        } else {
            WarmupStep::TryToFire
        };
        assert_eq!(warmup_step(left_space, may_move, too_far, over), old);

        let (dead, same_space, is_player, helpful, may_attack, pet_refused) =
            (f(0), f(1), f(2), f(3), f(4), f(5));
        let lost = dead || !same_space || (is_player && !helpful && !may_attack) || pet_refused;
        assert_eq!(
            target_still_valid(
                dead,
                same_space,
                is_player,
                helpful,
                may_attack,
                pet_refused
            ),
            !lost
        );
    }
}
