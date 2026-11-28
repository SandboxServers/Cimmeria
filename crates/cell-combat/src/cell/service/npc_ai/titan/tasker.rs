//! The Straegis Titan's tasker rules (NX-15a, `docs/analysis/npc-combat-v1-1/
//! kit-spec.md` section 6, decision D-NX5). RECONSTRUCTED.
//!
//! The tasker is a marked ground point, not an entity: 3502 records it and
//! 3503 detonates it as a delayed area hit. Everything here is pure; the cast
//! hook (NX-15b) owns the I/O.

#![allow(dead_code)] // NX-15b removes this allow: its cast hook is the caller; until then only tests use these.

use std::time::{Duration, Instant};

use cimmeria_common::Vector3;

use super::{TitanState, CREATE_TASKER, DETONATE_TASKER};

/// Seconds a tasker must be live before 3503 may detonate it. Evidence: the
/// duration of the `Str-TitanCreateTasker` system (NX-05).
pub(super) const TASKER_ARM_S: f32 = 4.6;
/// Detonation radius in metres, horizontal (x/z). RECONSTRUCTED.
pub(super) const TASKER_RADIUS_M: f32 = 8.0;
/// Seconds before an undetonated tasker lapses; one 3502 cooldown.
/// RECONSTRUCTED.
pub(super) const TASKER_EXPIRE_S: f32 = 20.0;

/// A marked ground point waiting to be detonated.
#[derive(Debug, Clone, Copy)]
pub(in crate::cell) struct Tasker {
    pub point: Vector3,
    pub created_at: Instant,
}

fn age(t: &Tasker, now: Instant) -> Duration {
    now.saturating_duration_since(t.created_at)
}

fn expired(t: &Tasker, now: Instant) -> bool {
    age(t, now) > Duration::from_secs_f32(TASKER_EXPIRE_S)
}

/// Whether the tasker rules let the Titan cast `id` now. 3502 needs no live
/// tasker (an expired one counts as none); 3503 needs one at least
/// [`TASKER_ARM_S`] old. Any other id is not ours to gate.
pub(super) fn allowed(state: &TitanState, id: i32, now: Instant) -> bool {
    let live = state.tasker.as_ref().filter(|t| !expired(t, now));
    match id {
        CREATE_TASKER => live.is_none(),
        DETONATE_TASKER => {
            live.is_some_and(|t| age(t, now) >= Duration::from_secs_f32(TASKER_ARM_S))
        }
        _ => true,
    }
}

/// Marks `point`. A live tasker is never replaced: at most one per Titan.
pub(super) fn record(state: &mut TitanState, point: Vector3, now: Instant) {
    if state.tasker.as_ref().is_some_and(|t| !expired(t, now)) {
        return;
    }
    state.tasker = Some(Tasker {
        point,
        created_at: now,
    });
}

/// Drops the tasker (after a detonation, or when the Titan dies or resets).
pub(super) fn clear(state: &mut TitanState) {
    state.tasker = None;
}

/// Clears a tasker older than [`TASKER_EXPIRE_S`]; true when it did.
pub(super) fn expire(state: &mut TitanState, now: Instant) -> bool {
    if state.tasker.as_ref().is_some_and(|t| expired(t, now)) {
        state.tasker = None;
        return true;
    }
    false
}

/// Ids of `candidates` within [`TASKER_RADIUS_M`] of `center`, measured on the
/// ground plane (x/z): height must not shield a player on a ledge.
pub(super) fn targets_in_radius(center: Vector3, candidates: &[(u32, Vector3)]) -> Vec<u32> {
    candidates
        .iter()
        .filter(|(_, p)| {
            let (dx, dz) = (p.x - center.x, p.z - center.z);
            (dx * dx + dz * dz).sqrt() <= TASKER_RADIUS_M
        })
        .map(|(id, _)| *id)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn v(x: f32, z: f32) -> Vector3 {
        Vector3 { x, y: 0.0, z }
    }

    fn secs(s: f32) -> Duration {
        Duration::from_secs_f32(s)
    }

    fn state_with(point: Vector3, at: Instant) -> TitanState {
        let mut s = TitanState::default();
        record(&mut s, point, at);
        s
    }

    #[test]
    fn tasker_detonates_once_at_its_point() {
        let t0 = Instant::now();
        let mut s = state_with(v(10.0, 5.0), t0);
        let now = t0 + secs(TASKER_ARM_S + 0.1);
        assert!(allowed(&s, DETONATE_TASKER, now));
        assert_eq!(s.tasker.unwrap().point.x, 10.0);
        clear(&mut s);
        assert!(
            !allowed(&s, DETONATE_TASKER, now),
            "a second detonation needs a new tasker"
        );
    }

    #[test]
    fn tasker_hits_only_targets_in_radius() {
        let c = v(0.0, 0.0);
        let hit = targets_in_radius(c, &[(1, v(7.9, 0.0)), (2, v(8.1, 0.0)), (3, v(0.0, -7.9))]);
        assert_eq!(hit, vec![1, 3]);
        // Height is ignored: a far-above player still counts.
        let up = Vector3 {
            x: 1.0,
            y: 50.0,
            z: 0.0,
        };
        assert_eq!(targets_in_radius(c, &[(4, up)]), vec![4]);
    }

    #[test]
    fn tasker_clears_on_titan_death() {
        let mut s = state_with(v(0.0, 0.0), Instant::now());
        clear(&mut s);
        assert!(s.tasker.is_none());
        assert!(allowed(&s, CREATE_TASKER, Instant::now()));
    }

    #[test]
    fn only_one_tasker_per_titan() {
        let t0 = Instant::now();
        let mut s = state_with(v(1.0, 1.0), t0);
        assert!(!allowed(&s, CREATE_TASKER, t0 + secs(1.0)));
        record(&mut s, v(9.0, 9.0), t0 + secs(1.0));
        let t = s.tasker.unwrap();
        assert_eq!(
            (t.point.x, t.created_at),
            (1.0, t0),
            "a live tasker is not replaced"
        );
    }

    #[test]
    fn detonate_waits_for_arm_time() {
        let t0 = Instant::now();
        let s = state_with(v(0.0, 0.0), t0);
        assert!(!allowed(&s, DETONATE_TASKER, t0 + secs(TASKER_ARM_S - 0.1)));
        assert!(allowed(&s, DETONATE_TASKER, t0 + secs(TASKER_ARM_S)));
        assert!(!allowed(&TitanState::default(), DETONATE_TASKER, t0));
        assert!(allowed(&s, 3500, t0), "other abilities are not gated");
    }

    #[test]
    fn tasker_expires() {
        let t0 = Instant::now();
        let mut s = state_with(v(0.0, 0.0), t0);
        assert!(!expire(&mut s, t0 + secs(TASKER_EXPIRE_S - 0.1)));
        assert!(s.tasker.is_some());
        let late = t0 + secs(TASKER_EXPIRE_S + 0.1);
        assert!(expire(&mut s, late));
        assert!(s.tasker.is_none());
        assert!(allowed(&s, CREATE_TASKER, late));
        assert!(!expire(&mut s, late));
    }

    #[test]
    fn expired_tasker_counts_as_absent() {
        let t0 = Instant::now();
        let mut s = state_with(v(1.0, 1.0), t0);
        let late = t0 + secs(TASKER_EXPIRE_S + 0.1);
        // expire() has not run: the stale tasker must not block 3502 or satisfy 3503.
        assert!(allowed(&s, CREATE_TASKER, late));
        assert!(!allowed(&s, DETONATE_TASKER, late));
        record(&mut s, v(9.0, 9.0), late);
        let t = s.tasker.unwrap();
        assert_eq!((t.point.x, t.created_at), (9.0, late));
    }
}
