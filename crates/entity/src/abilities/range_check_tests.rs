//! The proven range check against the float comparisons it replaced.

use super::range::{order_key, RangeBounds, RangeRefusal, RangeSource};

/// `RangeBounds::refusal` as it was before the kernel, on plain floats.
fn float_refusal(b: &RangeBounds, distance: f32, enforce_min: bool) -> Option<RangeRefusal> {
    if distance > b.max {
        Some(RangeRefusal::TooFar)
    } else if enforce_min && distance < b.min {
        Some(RangeRefusal::TooClose)
    } else {
        None
    }
}

/// Every seeded ability and weapon bound with its two neighbouring floats,
/// a spread of other distances, and the special values, in both signs.
fn sample_floats() -> Vec<f32> {
    let mut out = vec![f32::NAN];
    let mut both = |v: f32| out.extend([v, -v]);
    for metres in [
        0.01, 0.5, 1.0, 2.0, 3.0, 5.0, 8.0, 10.0, 15.0, 20.0, 30.0, 35.0, 40.0, 50.0,
    ] {
        let bits = f32::to_bits(metres);
        for b in bits - 1..=bits + 1 {
            both(f32::from_bits(b));
        }
    }
    for v in [
        0.0,
        f32::from_bits(1),
        f32::MIN_POSITIVE,
        7.25,
        29.99,
        30.01,
        1.0e6,
        21_474_836.0,
        f32::MAX,
        f32::INFINITY,
    ] {
        both(v);
    }
    out
}

/// Every (distance, min, max) from the sample, inverted bounds included, for
/// a player and for an NPC. The deployable checks were `distance > max`,
/// which is the same rule with no minimum.
#[test]
fn the_kernel_gives_the_float_verdict() {
    let floats = sample_floats();
    let mut refused = [0u32; 3];
    for &min in &floats {
        for &max in &floats {
            let bounds = RangeBounds {
                min,
                max,
                source: RangeSource::Ability,
            };
            for &d in &floats {
                for enforce_min in [false, true] {
                    let old = float_refusal(&bounds, d, enforce_min);
                    let new = bounds.refusal(d, enforce_min);
                    assert_eq!(new, old, "d={d:?} {bounds:?} enforce_min={enforce_min}");
                    refused[old.map_or(0, |r| 1 + r as usize)] += 1;
                }
                assert_eq!(bounds.refusal(d, false).is_some(), d > max);
            }
        }
    }
    assert!(refused.iter().all(|&n| n > 0), "each verdict: {refused:?}");
}

/// Each `f32` and the next one up keep their order as keys.
fn check_adjacent(magnitudes: impl Iterator<Item = u32>) {
    for bits in magnitudes {
        let (a, b) = (f32::from_bits(bits), f32::from_bits(bits + 1));
        assert!(a < b);
        assert!(order_key(a) < order_key(b), "{a:?} {b:?}");
        assert!(order_key(-b) < order_key(-a), "-{b:?} -{a:?}");
    }
}

const INFINITY_BITS: u32 = 0x7f80_0000;

#[test]
fn order_keys_sort_as_floats() {
    assert_eq!(order_key(0.0), Some(0));
    assert_eq!(order_key(-0.0), Some(0));
    assert_eq!(order_key(f32::NAN), None);
    assert_eq!(order_key(-f32::NAN), None);
    check_adjacent((0..INFINITY_BITS).step_by(4093));
}

/// Every adjacent pair of `f32`s, so the order holds for all of them.
#[test]
#[ignore = "walks all 2^32 floats; run it when order_key changes"]
fn order_keys_sort_as_floats_exhaustive() {
    const THREADS: u32 = 8;
    std::thread::scope(|s| {
        for t in 0..THREADS {
            s.spawn(move || check_adjacent((t..INFINITY_BITS).step_by(THREADS as usize)));
        }
    });
}
