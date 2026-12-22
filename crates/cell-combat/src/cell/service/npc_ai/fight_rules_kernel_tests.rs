//! The proven fight decisions against copies of the branches they replaced.

use std::time::{Duration, Instant};

use super::fight_rules_kernel::{
    engage_check, home_step, phase_step, target_step, EngageCheck, HomeStep, PhaseStep, TargetStep,
};
use super::{nanos, nanos_since};

const BOOLS: [bool; 2] = [false, true];
const GRACE: Duration = Duration::from_secs(5);

/// Ages around a limit of `GRACE`, one nanosecond either side included.
fn ages() -> [Duration; 5] {
    let one = Duration::from_nanos(1);
    [Duration::ZERO, one, GRACE - one, GRACE, GRACE + one]
}

fn old_target_step(
    present: bool,
    dead: bool,
    out: bool,
    lost: Option<Instant>,
    now: Instant,
) -> TargetStep {
    match present.then_some(dead) {
        None => TargetStep::DropGone,
        Some(true) => TargetStep::DropDead,
        Some(false) => match (out, lost) {
            (true, Some(since)) if now.saturating_duration_since(since) >= GRACE => {
                TargetStep::DropOutOfSight
            }
            (true, None) => TargetStep::StartGrace,
            (false, Some(_)) => TargetStep::EndGrace,
            _ => TargetStep::KeepTarget,
        },
    }
}

#[test]
fn target_step_matches_the_old_match() {
    let t0 = Instant::now();
    for age in ages() {
        let now = t0 + age;
        for lost in [None, Some(t0)] {
            for (present, dead, out) in triples() {
                let ago = lost.map(|t| nanos_since(t, now));
                let new = target_step(present, dead, out, ago, nanos(GRACE));
                assert_eq!(new, old_target_step(present, dead, out, lost, now));
            }
        }
    }
}

fn triples() -> impl Iterator<Item = (bool, bool, bool)> {
    BOOLS
        .into_iter()
        .flat_map(|a| BOOLS.into_iter().map(move |b| (a, b)))
        .flat_map(|(a, b)| BOOLS.into_iter().map(move |c| (a, b, c)))
}

fn old_home_step(
    (home, route, at_home): (bool, bool, bool),
    partial: bool,
    ends_home: bool,
    walked: Duration,
) -> HomeStep {
    if !home {
        return HomeStep::StayInPlace;
    }
    if !route && at_home {
        return HomeStep::Arrive;
    }
    if walked >= GRACE {
        return HomeStep::SnapTimeout;
    }
    if !route && partial {
        return HomeStep::SnapPartialRoute;
    }
    let heading_home = partial && route || route && ends_home;
    if heading_home {
        return HomeStep::KeepWalking;
    }
    HomeStep::PlanRoute
}

#[test]
fn home_step_matches_the_old_early_returns() {
    for walked in ages() {
        for (partial, ends_home) in [(false, false), (false, true), (true, false), (true, true)] {
            for facts in triples() {
                let (home, route, at_home) = facts;
                let (w, limit) = (nanos(walked), nanos(GRACE));
                let new = home_step(home, route, at_home, partial, ends_home, w, limit);
                assert_eq!(new, old_home_step(facts, partial, ends_home, walked));
            }
        }
    }
}

#[test]
fn engage_check_matches_the_old_refusals() {
    for health in [None, Some(i32::MIN), Some(0), Some(1), Some(i32::MAX)] {
        for (dead, leaving, not_ready) in triples() {
            for ordered in BOOLS {
                let old = if dead || health.is_none_or(|h| h <= 0) {
                    EngageCheck::TargetDead
                } else if leaving {
                    EngageCheck::TargetLeaving
                } else if not_ready && !ordered {
                    EngageCheck::TargetNotReady
                } else {
                    EngageCheck::MayEngage
                };
                let new = engage_check(dead, health, leaving, not_ready, ordered);
                assert_eq!(new, old);
            }
        }
    }
}

/// The old test for the switch used `f64`, which holds every doubled `i32`.
#[test]
fn phase_step_matches_the_old_switch_and_resend() {
    let values = [
        i32::MIN,
        -1,
        0,
        1,
        2,
        3,
        50,
        99,
        100,
        i32::MAX / 2,
        i32::MAX,
    ];
    for cur in values {
        for max in values {
            for (in_d, effects_on, sent) in triples() {
                for age in ages() {
                    let due = !sent || age >= GRACE;
                    let half = max > 0 && f64::from(cur) * 2.0 <= f64::from(max);
                    let old = match in_d {
                        true if effects_on && due => PhaseStep::SendEffects,
                        false if half => PhaseStep::SwitchPhase,
                        _ => PhaseStep::NothingDue,
                    };
                    let ago = sent.then(|| nanos(age));
                    let new = phase_step(in_d, cur, max, effects_on, ago, nanos(GRACE));
                    assert_eq!(new, old, "{cur}/{max}");
                }
            }
        }
    }
}
