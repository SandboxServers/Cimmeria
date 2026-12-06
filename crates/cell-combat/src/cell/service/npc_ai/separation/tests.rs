//! Unit tests for the separation geometry (NM-B12a). Each test names the
//! revert that makes it fail.

use super::policy::*;
use cimmeria_common::Vector3;
use std::time::{Duration, Instant};

fn v(x: f32, z: f32) -> Vector3 {
    Vector3::new(x, 0.0, z)
}

fn hd(a: &Vector3, b: &Vector3) -> f32 {
    (a.x - b.x).hypot(a.z - b.z)
}

/// Revert proof: `OVERLAP_TOLERANCE` of 0.0 makes 0.96 m overlap; a tolerance of 0.1 makes 0.94 m clear.
#[test]
fn touching_bodies_are_clear() {
    let other = Body {
        pos: v(0.0, 0.0),
        radius: 0.5,
    };
    assert!(is_clear(&v(1.0, 0.0), 0.5, &[other]));
    assert!(!is_clear(&v(0.9, 0.0), 0.5, &[other]));
    assert!(is_clear(&v(0.96, 0.0), 0.5, &[other]));
    assert!(!is_clear(&v(0.94, 0.0), 0.5, &[other]));
}

/// Revert proof: a wrong bearing or step breaks the first two candidates.
#[test]
fn the_first_candidate_is_the_current_bearing() {
    let c = ring_candidates(&v(0.0, 0.0), &v(3.0, 0.0), 3.0, 0.5);
    assert!(hd(&c[0], &v(3.0, 0.0)) < 1e-4);
    let deg = 19.19_f32.to_radians();
    let expect_pos = v(3.0 * deg.cos(), 3.0 * deg.sin());
    let expect_neg = v(3.0 * deg.cos(), -3.0 * deg.sin());
    let (a, b) = (c[1], c[2]);
    assert!(
        hd(&a, &expect_pos) < 0.02 || hd(&a, &expect_neg) < 0.02,
        "{a:?}"
    );
    assert!(
        hd(&b, &expect_pos) < 0.02 || hd(&b, &expect_neg) < 0.02,
        "{b:?}"
    );
    assert!(a.z * b.z < 0.0, "one candidate on each side: {a:?} {b:?}");
    for p in &c {
        assert!((hd(p, &v(0.0, 0.0)) - 3.0).abs() < 1e-4);
    }
}

/// Revert proof: a step clamp of 2 degrees or 45 degrees changes the counts.
#[test]
fn candidates_cover_both_sides_up_to_half_a_turn() {
    let wide = ring_candidates(&v(0.0, 0.0), &v(1.0, 0.0), 1.0, 0.5);
    assert_eq!(wide.len(), 13);
    let (a, b) = (wide[11], wide[12]);
    assert!(hd(&a, &v(-1.0, 0.0)) < 1e-3, "{a:?}");
    assert!(hd(&b, &v(-1.0, 0.0)) < 1e-3, "{b:?}");
    let narrow = ring_candidates(&v(0.0, 0.0), &v(30.0, 0.0), 30.0, 0.5);
    assert_eq!(narrow.len(), 25);
}

/// Revert proof: dropping `ring.min(cap)` returns 3.0 instead of 2.75.
#[test]
fn make_room_ring_stays_inside_reach() {
    assert_eq!(make_room_ring(3.0, 0.5, 0.25, 3.0), 2.75);
    assert_eq!(make_room_ring(0.3, 0.5, 0.25, 3.0), 0.75);
    assert_eq!(make_room_ring(24.0, 0.5, 0.25, 30.0), 24.0);
    assert!((make_room_ring(1.0, 1.42, 0.25, 1.5) - 1.67).abs() < 1e-5);
}

/// Revert proof: `n.id > own_id` makes the first assert fail.
#[test]
fn the_higher_id_yields() {
    let own = Body {
        pos: v(2.0, 0.0),
        radius: 0.5,
    };
    let target = Body {
        pos: v(0.0, 0.0),
        radius: 0.25,
    };
    let neighbour = |id, holds| Neighbour {
        id,
        body: Body {
            pos: v(2.2, 0.0),
            radius: 0.5,
        },
        holds,
    };
    assert_eq!(
        crowding(2, &own, &target, &[neighbour(1, false)]),
        Crowd::Npc
    );
    assert_eq!(
        crowding(1, &own, &target, &[neighbour(2, false)]),
        Crowd::Clear
    );
    assert_eq!(
        crowding(1, &own, &target, &[neighbour(2, true)]),
        Crowd::Npc
    );
}

/// Revert proof: dropping the target branch in `crowding` fails the first assert.
#[test]
fn inside_the_target_is_crowded() {
    let target = Body {
        pos: v(0.0, 0.0),
        radius: 0.25,
    };
    let inside = Body {
        pos: v(0.3, 0.0),
        radius: 0.5,
    };
    let outside = Body {
        pos: v(0.75, 0.0),
        radius: 0.5,
    };
    assert_eq!(crowding(1, &inside, &target, &[]), Crowd::Target);
    assert_eq!(crowding(1, &outside, &target, &[]), Crowd::Clear);
}

/// Revert proof: `MAKE_ROOM_COOLDOWN` at 2 s makes the 2 s assert true.
#[test]
fn cooldown_runs_three_seconds() {
    let t0 = Instant::now();
    assert!(cooldown_elapsed(None, t0));
    assert!(!cooldown_elapsed(Some(t0), t0 + Duration::from_secs(2)));
    assert!(cooldown_elapsed(Some(t0), t0 + Duration::from_secs(3)));
}

/// Revert proof: spreading with no others would move the goal.
#[test]
fn spread_goal_leaves_a_lone_npc_alone() {
    let goal = v(1.0, 0.0);
    assert_eq!(spread_goal(goal, &v(0.0, 0.0), 0.5, &[], None), goal);
}

/// Revert proof: returning the goal unchanged fails the ring and clearance asserts.
#[test]
fn spread_goal_stays_on_the_ring() {
    let other = Body {
        pos: v(1.0, 0.0),
        radius: 0.5,
    };
    let goal = v(1.0, 0.0);
    let got = spread_goal(goal, &v(0.0, 0.0), 0.5, &[other], None);
    assert!((hd(&got, &v(0.0, 0.0)) - 1.0).abs() < 1e-4);
    assert!(hd(&got, &v(1.0, 0.0)) >= 0.95);
    assert!(is_clear(&got, 0.5, &[other]));
}

/// Revert proof: removing the `previous` branch moves the goal to (0.5, 0.87).
#[test]
fn spread_goal_keeps_a_clear_previous_goal() {
    let other = Body {
        pos: v(1.0, 0.0),
        radius: 0.5,
    };
    let got = spread_goal(v(1.0, 0.0), &v(0.0, 0.0), 0.5, &[other], Some(v(0.0, 1.0)));
    assert_eq!(got, v(0.0, 1.0));
}

/// Revert proof: dropping the `same_ring` test returns the off-ring previous goal.
#[test]
fn spread_goal_drops_a_previous_goal_on_another_ring() {
    let other = Body {
        pos: v(1.0, 0.0),
        radius: 0.5,
    };
    let got = spread_goal(v(1.0, 0.0), &v(0.0, 0.0), 0.5, &[other], Some(v(0.0, 2.0)));
    assert!((hd(&got, &v(0.0, 0.0)) - 1.0).abs() < 1e-4);
    assert_ne!(got, v(0.0, 2.0));
    let high = Vector3::new(0.0, 5.0, 1.0);
    let got = spread_goal(v(1.0, 0.0), &v(0.0, 0.0), 0.5, &[other], Some(high));
    assert_ne!(got, high);
}

/// Revert proof: without the `unwrap_or(goal)` path a full ring has no result.
#[test]
fn a_full_ring_returns_the_straight_goal() {
    let others: Vec<Body> = (0..12)
        .map(|k| {
            let a = (k as f32 * 30.0).to_radians();
            Body {
                pos: v(a.cos(), a.sin()),
                radius: 0.5,
            }
        })
        .collect();
    let goal = v(1.0, 0.0);
    assert_eq!(spread_goal(goal, &v(0.0, 0.0), 0.5, &others, None), goal);
}

/// Revert proof: changing either constant fails the pinned values. Also keeps
/// `DEFAULT_BODY_RADIUS` and `SEPARATION_SCAN_M` used in test builds, which
/// the `cfg_attr` on `mod policy` does not cover.
#[test]
fn contract_constants_hold() {
    assert_eq!(DEFAULT_BODY_RADIUS, 0.5);
    assert_eq!(SEPARATION_SCAN_M, 35.0);
}

/// Revert proof: dropping the `SPREAD_MAX_RING` guard moves the goal.
#[test]
fn a_wide_ring_is_left_alone() {
    let other = Body {
        pos: v(10.0, 0.0),
        radius: 0.5,
    };
    let goal = v(10.0, 0.0);
    assert_eq!(spread_goal(goal, &v(0.0, 0.0), 0.5, &[other], None), goal);
}

/// Revert proof: a cap of 5 m leaves the 6 m goal in place; a cap of 7 m moves the 6.5 m goal.
#[test]
fn the_spread_ring_cap_is_six_metres() {
    let at_cap = Body {
        pos: v(6.0, 0.0),
        radius: 0.5,
    };
    let got = spread_goal(v(6.0, 0.0), &v(0.0, 0.0), 0.5, &[at_cap], None);
    assert_ne!(got, v(6.0, 0.0));
    assert!((hd(&got, &v(0.0, 0.0)) - 6.0).abs() < 1e-3);
    let past_cap = Body {
        pos: v(6.5, 0.0),
        radius: 0.5,
    };
    let goal = v(6.5, 0.0);
    assert_eq!(
        spread_goal(goal, &v(0.0, 0.0), 0.5, &[past_cap], None),
        goal
    );
}
