//! The proven effect rules against copies of the Rust rules they replaced, over
//! every combination of their flags.

use super::effect_rules_kernel::*;

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

/// The body `effect_routing::route_effect` had.
fn old_route(
    user_flag: bool,
    self_ability: bool,
    has_area: bool,
    damage: bool,
    shape: EffectShape,
    ground: bool,
    player: bool,
    helpful: bool,
) -> EffectLanding {
    let pure_self_single = self_ability && !has_area && shape == EffectShape::Single;
    if user_flag || pure_self_single {
        if damage {
            return EffectLanding::TargetDealsDamage;
        }
        return if user_flag {
            EffectLanding::UserByFlag
        } else {
            EffectLanding::UserBySelfAbility
        };
    }
    if shape == EffectShape::Radius && !ground && player && helpful {
        return EffectLanding::AlliesInRadius;
    }
    if shape == EffectShape::GroupOrAura {
        return EffectLanding::TargetGroupPending;
    }
    EffectLanding::TargetDefault
}

#[test]
fn effect_landing_matches_the_old_rule() {
    for shape in [
        EffectShape::Single,
        EffectShape::Radius,
        EffectShape::GroupOrAura,
        EffectShape::OtherArea,
    ] {
        for b in 0..1u32 << 7 {
            let f = |i| bit(b, i);
            assert_eq!(
                effect_landing(f(0), f(1), f(2), f(3), shape, f(4), f(5), f(6)),
                old_route(f(0), f(1), f(2), f(3), shape, f(4), f(5), f(6)),
                "{shape:?} {b:b}"
            );
        }
    }
}

#[test]
fn launch_aim_and_rolls_match_the_old_rules() {
    for off in [0usize, 1, 3, usize::MAX] {
        for on in [0usize, 1, 3, usize::MAX] {
            for attackable in [false, true] {
                let old = if off == 0 {
                    LaunchAim::KeepTarget
                } else if on == 0 {
                    LaunchAim::DropAllOffTarget
                } else if attackable {
                    LaunchAim::KeepTarget
                } else {
                    LaunchAim::DropUserHalfOnly
                };
                assert_eq!(launch_aim(off, on, attackable), old);
            }
        }
    }
    // The old gate: at least one known effect, and all of them unrolled.
    for flags in [&[][..], &[true], &[false], &[true, true], &[true, false]] {
        let old = !flags.is_empty() && flags.iter().all(|&unrolled| unrolled);
        let rolled = flags.iter().filter(|&&unrolled| !unrolled).count();
        assert_eq!(hit_skips_roll(flags.len(), rolled), old, "{flags:?}");
    }
    for b in 0..4 {
        assert_eq!(effect_lands(bit(b, 0), bit(b, 1)), bit(b, 0) || !bit(b, 1));
    }
}

#[test]
fn area_damage_matches_the_old_rule() {
    for b in 0..1u32 << 5 {
        let (health, focus, direct) = (bit(b, 0), bit(b, 1), bit(b, 2));
        let (h_unrolled, f_unrolled) = (bit(b, 3), bit(b, 4));
        let old = if !health && !focus {
            AreaDamage::Nothing
        } else if direct {
            AreaDamage::LeftToFanOut
        } else if health && focus && h_unrolled == f_unrolled {
            AreaDamage::OneEntry
        } else {
            AreaDamage::EntryPerPool
        };
        assert_eq!(
            area_damage(health, focus, direct, h_unrolled, f_unrolled),
            old,
            "{b:b}"
        );
    }
}
