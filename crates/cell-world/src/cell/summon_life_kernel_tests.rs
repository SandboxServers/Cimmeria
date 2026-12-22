//! The proven pet and deployable rules against copies of the Rust rules they
//! replaced.

use super::summon_life_kernel::*;

fn bit(bits: u32, i: u32) -> bool {
    bits & (1 << i) != 0
}

/// `pets::teardown::sweep_verdict` as it was. The timer test `now >= at` is
/// "no time left".
fn old_pet(
    in_world: bool,
    held: bool,
    same_space: bool,
    owner_dead: bool,
    pet_dead: bool,
    left: Option<u64>,
) -> SummonStep {
    if !in_world {
        return SummonStep::Scrub;
    }
    if !held {
        return SummonStep::OwnerGone;
    }
    if !same_space {
        return SummonStep::OwnerLeftSpace;
    }
    if owner_dead {
        return SummonStep::OwnerDead;
    }
    match left {
        Some(0) => {
            if pet_dead {
                SummonStep::CorpseTimeUp
            } else {
                SummonStep::TimeUp
            }
        }
        None if pet_dead => SummonStep::StartCorpseTimer,
        _ => SummonStep::Keep,
    }
}

/// `deployables::teardown::deployable_verdict` as it was.
fn old_deployable(
    in_world: bool,
    held: bool,
    same_space: bool,
    owner_dead: bool,
    pulses: u32,
    total: u32,
    left: u64,
) -> SummonStep {
    if !in_world {
        return SummonStep::Scrub;
    }
    if !held {
        return SummonStep::OwnerGone;
    }
    if !same_space {
        return SummonStep::OwnerLeftSpace;
    }
    if owner_dead {
        return SummonStep::OwnerDead;
    }
    if pulses >= total {
        return SummonStep::TimeUp;
    }
    if left == 0 {
        SummonStep::PulseDue
    } else {
        SummonStep::Keep
    }
}

#[test]
fn sweep_steps_match_the_old_rules() {
    for b in 0..1u32 << 5 {
        let f = |i| bit(b, i);
        for left in [None, Some(0), Some(1), Some(u64::MAX)] {
            assert_eq!(
                pet_step(f(0), f(1), f(2), f(3), f(4), left),
                old_pet(f(0), f(1), f(2), f(3), f(4), left),
                "{b:b} {left:?}"
            );
        }
        for (pulses, total) in [(0, 0), (0, 1), (29, 30), (30, 30), (31, 30), (0, u32::MAX)] {
            for left in [0, 1, u64::MAX] {
                assert_eq!(
                    deployable_step(f(0), f(1), f(2), f(3), pulses, total, left),
                    old_deployable(f(0), f(1), f(2), f(3), pulses, total, left),
                    "{b:b} {pulses}/{total} {left}"
                );
            }
        }
        assert_eq!(
            owner_holds(f(0), f(1), f(2), f(3)),
            f(0) && f(1) && (!f(2) || f(3))
        );
    }
}

#[test]
fn pulse_count_stops_at_the_largest_value() {
    assert_eq!(count_pulse(0), 1);
    assert_eq!(count_pulse(29), 30);
    assert_eq!(count_pulse(u32::MAX), u32::MAX);
}

/// `pets::arrival::arrival_step` as it was, for owner 7 and a 2 s timeout.
#[test]
fn arrival_steps_match_the_old_rule() {
    const TIMEOUT: u64 = 2_000_000_000;
    for registered in [None, Some(7), Some(8)] {
        for b in 0..1u32 << 3 {
            for waited in [0, TIMEOUT - 1, TIMEOUT, u64::MAX] {
                let (matches, in_world, witnesses) = (bit(b, 0), bit(b, 1), bit(b, 2));
                let old = match registered {
                    None => ArrivalVerdict::PetGone,
                    Some(o) if o != 7 => ArrivalVerdict::OwnerMismatch,
                    Some(_) if !matches => ArrivalVerdict::SummonerMismatch,
                    Some(_) if !in_world => ArrivalVerdict::PetGone,
                    Some(_) if witnesses => ArrivalVerdict::ShowNow,
                    Some(_) if waited >= TIMEOUT => ArrivalVerdict::NeverWitnessed,
                    Some(_) => ArrivalVerdict::WaitForOwner,
                };
                let new =
                    arrival_step(registered, 7, matches, in_world, witnesses, waited, TIMEOUT);
                assert_eq!(new, old, "{registered:?} {b:b} {waited}");
            }
        }
    }
}
