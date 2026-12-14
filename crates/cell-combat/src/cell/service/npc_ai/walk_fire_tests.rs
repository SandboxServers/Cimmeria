//! NM-J33 (D-NM102): the walk-fire verdict. TEST ONLY / NOT TESTED LIVE.
//!
//! Each hold reason has a test; the ranged-only `Fire` stays unchanged with
//! the switch off; a hybrid fires at 8 m with the switch on and holds inside
//! the client melee window (4 m reach + 0.5 m) with it on.

use super::tactical_profile::{AbilityRole, EngageMode, TacticalIntent};
use super::walk_fire::{walk_fire, WalkFire, WalkFireCheck};

/// A ranged hybrid that faces and aims at its target, has line of sight and
/// an ability, at 8 m, with a 4 m client melee reach. Every hold is clear.
fn ok_hybrid() -> WalkFireCheck {
    WalkFireCheck {
        ranged_only: false,
        mode: EngageMode::Hybrid,
        intent: TacticalIntent::RangedEngage,
        role: AbilityRole::AttackRanged,
        dist_m: 8.0,
        client_melee_m: 4,
        in_range: true,
        has_los: true,
        faces_target: true,
        has_ability: true,
    }
}

/// Revert: a ranged-only NPC facing its target fires while walking with the
/// switch off, as today; a change to `walk_fire` that holds it breaks this.
#[test]
fn ranged_only_walking_fire_is_unchanged_with_the_switch_off() {
    let c = WalkFireCheck {
        ranged_only: true,
        mode: EngageMode::Ranged,
        role: AbilityRole::AttackRanged,
        ..ok_hybrid()
    };
    assert_eq!(walk_fire(&c, false), WalkFire::Fire);
}

/// Revert: with the switch off, a hybrid that otherwise qualifies must hold
/// with `hybrid_switch_off`; dropping that check makes it fire.
#[test]
fn a_hybrid_with_the_switch_off_holds_fire() {
    assert_eq!(
        walk_fire(&ok_hybrid(), false),
        WalkFire::Hold("hybrid_switch_off")
    );
}

/// Revert: with the switch on, a hybrid at 8 m that faces and aims fires.
/// Dropping the hybrid branch (or its melee window) breaks this.
#[test]
fn a_hybrid_with_the_switch_on_fires_at_eight_metres() {
    assert_eq!(walk_fire(&ok_hybrid(), true), WalkFire::Fire);
}

/// Revert: the client-melee boundary. At 4.5 m (reach 4 + 0.5) the hybrid is
/// still inside the window; at 4.51 m it fires. Moving the margin breaks it.
#[test]
fn the_client_melee_window_boundary_is_four_and_a_half_metres() {
    let at_edge = WalkFireCheck {
        dist_m: 4.5,
        ..ok_hybrid()
    };
    assert_eq!(
        walk_fire(&at_edge, true),
        WalkFire::Hold("client_melee_mode")
    );
    let past = WalkFireCheck {
        dist_m: 4.51,
        ..ok_hybrid()
    };
    assert_eq!(walk_fire(&past, true), WalkFire::Fire);
}

/// Revert: a missing reach (`client_melee_m` 0) falls back to the client
/// default of 2 m, so the window is 2.5 m: 2.5 m holds, 2.6 m fires; reading
/// 0 as a 0 m window would fire at 2.5 m.
#[test]
fn a_missing_client_reach_uses_the_two_metre_default() {
    let inside = WalkFireCheck {
        client_melee_m: 0,
        dist_m: 2.5,
        ..ok_hybrid()
    };
    assert_eq!(
        walk_fire(&inside, true),
        WalkFire::Hold("client_melee_mode")
    );
    let outside = WalkFireCheck {
        client_melee_m: 0,
        dist_m: 2.6,
        ..ok_hybrid()
    };
    assert_eq!(walk_fire(&outside, true), WalkFire::Fire);
}

/// Revert: each hold reason is checked in the documented order and returns
/// its own name. Removing one of these checks changes its reason.
#[test]
fn each_hold_reason_names_its_condition() {
    let ok = ok_hybrid();
    let cases = [
        (
            WalkFireCheck {
                in_range: false,
                ..ok
            },
            "out_of_range",
        ),
        (
            WalkFireCheck {
                has_los: false,
                ..ok
            },
            "no_los",
        ),
        (
            WalkFireCheck {
                has_ability: false,
                ..ok
            },
            "no_ability",
        ),
        (
            WalkFireCheck {
                faces_target: false,
                ..ok
            },
            "not_facing",
        ),
        (
            WalkFireCheck {
                mode: EngageMode::Ranged,
                ..ok
            },
            "not_ranged_kit",
        ),
        (
            WalkFireCheck {
                intent: TacticalIntent::MeleeEngage,
                ..ok
            },
            "melee_intent",
        ),
        (
            WalkFireCheck {
                role: AbilityRole::AttackMelee,
                ..ok
            },
            "not_ranged_role",
        ),
    ];
    for (check, reason) in cases {
        let want = WalkFire::Hold(reason);
        assert_eq!(walk_fire(&check, true), want, "{check:?}");
    }
}
