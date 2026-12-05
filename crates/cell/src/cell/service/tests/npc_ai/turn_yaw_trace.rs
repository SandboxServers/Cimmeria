//! NPC yaw trace for the turning scenarios (NM-T05). Each test drives one
//! scenario of her § 7.4 that a unit test can reach: one AI pass and one
//! `facing_tick` per 100 ms, and the yaw the server holds after every tick is
//! checked. The traces pin the CURRENT CIMMERIA IMPLEMENTATION so NM-T07
//! changes them knowingly. They are server-state traces, not the client-visible
//! acceptance (NM-V07). Pursuit stop, leash return and long-range tracking of a
//! moving player need the movement and leash ticks and are V07 rows only.
//! (h) now pins the NM-T06a pre-turn hold: the NPC stands still until the leg
//! is within 35 degrees, and the yaw still settles on tick 17.
//! TEST ONLY / NOT TESTED LIVE.

use super::*;
use cimmeria_common::Vector3;
use std::f32::consts::{FRAC_PI_2, FRAC_PI_4, PI, TAU};
use tokio::sync::mpsc;

use crate::cell::service::npc_ai::{facing_tick, NPC_TURN_RATE_RAD_PER_SEC, PRE_TURN_HOLD_RAD};

/// One 100 ms facing step at the engine turn rate (about 0.1917 rad).
const STEP: f32 = NPC_TURN_RATE_RAD_PER_SEC * 0.1;

/// Slack for float rounding in the per-tick bounds.
const EPS: f32 = 1e-4;

/// Signed short-way angle from `from` to `to`, in `(-PI, PI]`. The same
/// convention as `turn_rate::wrap_angle`, so an exact half turn goes the
/// positive way.
fn short_way(from: f32, to: f32) -> f32 {
    PI - (PI - (to - from)).rem_euclid(TAU)
}

/// The position `dist` metres away on bearing `yaw`, so that `atan2(x, z)`
/// gives back `yaw`. Not exact on the half turn (`sin(PI)` is not zero in
/// f32), so tests that need the seam use [`bearing_of`] on an exact position.
fn at_bearing(yaw: f32, dist: f32) -> [f32; 3] {
    [dist * yaw.sin(), 0.0, dist * yaw.cos()]
}

/// The yaw the AI turns to for a target at `pos` from the origin: the same
/// `atan2(dx, dz)` as `face_target`.
fn bearing_of(pos: [f32; 3]) -> f32 {
    pos[0].atan2(pos[2])
}

/// NPC 200 at the origin, pinned, facing yaw 0 at rest, with player 101 at
/// `target` as its only threat.
fn pinned_npc(target: [f32; 3]) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_target_with_threat(&mut mgr, 200, 101, target);
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.threat_list.insert(101, 10.0);
        npc.is_stationary = true;
    }
    mgr
}

fn set_target(mgr: &mut SpaceManager, id: u32, pos: [f32; 3]) {
    if let Some(p) = mgr.get_entity_mut(id) {
        p.position = Vector3::new(pos[0], pos[1], pos[2]);
    }
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(200).unwrap().direction.y
}

/// The 100 ms server tick: one AI pass (sets the facing goal), then one step.
async fn tick(mgr: &mut SpaceManager) {
    let (tx, _rx) = mpsc::channel(8);
    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;
    facing_tick(mgr);
}

/// The per-tick rules, checked against the target yaw of that tick: the step
/// is at most one turn-rate step, it moves the short way, and it never passes
/// the target.
fn assert_step(n: usize, prev: f32, next: f32, target: f32) {
    let step = short_way(prev, next);
    assert!(
        step.abs() <= STEP + EPS,
        "tick {n}: the yaw moved {step} rad, above the cap {STEP}"
    );
    let before = short_way(prev, target);
    let after = short_way(next, target);
    assert!(
        after.abs() <= before.abs() + EPS,
        "tick {n}: the turn moved away from {target} (gap {before} -> {after})"
    );
    if before.abs() > EPS {
        assert!(
            step * before >= -EPS,
            "tick {n}: the turn took the long way (step {step}, gap {before})"
        );
        assert!(
            after * before >= -EPS,
            "tick {n}: the yaw overshot {target} (gap {before} -> {after})"
        );
    }
}

/// Runs `ticks` ticks. `aim` places the target for tick `n` (1-based) and
/// returns its yaw. Returns the largest per-tick change and the first tick the
/// yaw sat within 1e-3 rad of the target.
async fn drive(
    mgr: &mut SpaceManager,
    ticks: usize,
    mut aim: impl FnMut(&mut SpaceManager, usize) -> f32,
) -> (f32, Option<usize>) {
    let (mut prev, mut max_step, mut settled) = (yaw(mgr), 0.0_f32, None);
    for n in 1..=ticks {
        let target = aim(mgr, n);
        tick(mgr).await;
        let next = yaw(mgr);
        assert_step(n, prev, next, target);
        max_step = max_step.max(short_way(prev, next).abs());
        if settled.is_none() && short_way(next, target).abs() < 1e-3 {
            settled = Some(n);
        }
        prev = next;
    }
    (max_step, settled)
}

/// A turn from rest to the fixed `target` takes `ticks` ticks, which is
/// `ceil(angle / STEP)`, and the yaw first lands on the target on the last one.
async fn turn_from_rest(target: [f32; 3], ticks: usize) {
    let angle = bearing_of(target);
    assert_eq!((angle.abs() / STEP).ceil() as usize, ticks);
    let mut mgr = pinned_npc(target);
    let (_, settled) = drive(&mut mgr, ticks, |_, _| angle).await;
    assert_eq!(
        settled,
        Some(ticks),
        "a {angle} rad turn from rest must land on tick {ticks}"
    );
}

/// (a) 45 degrees from rest: five ticks, the last one a partial step.
#[tokio::test]
async fn turn_45_degrees_from_rest() {
    turn_from_rest(at_bearing(FRAC_PI_4, 40.0), 5).await;
}

/// (b) 90 degrees from rest: nine ticks.
#[tokio::test]
async fn turn_90_degrees_from_rest() {
    turn_from_rest(at_bearing(FRAC_PI_2, 40.0), 9).await;
}

/// (c) 180 degrees from rest, the target dead astern: seventeen ticks. An
/// exact half turn has no short way, so it goes the positive way round.
#[tokio::test]
async fn turn_180_degrees_from_rest() {
    turn_from_rest([0.0, 0.0, -40.0], 17).await;
}

/// (d) Repeated changes: the target jumps between three bearings every three
/// ticks, for twelve ticks. Every step stays under the cap and the NPC moves.
#[tokio::test]
async fn repeated_bearing_changes_stay_within_the_cap() {
    const BEARINGS: [f32; 3] = [FRAC_PI_2, -FRAC_PI_2, PI * 0.75];
    let mut mgr = pinned_npc(at_bearing(FRAC_PI_2, 40.0));
    let (max_step, _) = drive(&mut mgr, 12, |m, n| {
        let pos = at_bearing(BEARINGS[((n - 1) / 3) % 3], 40.0);
        set_target(m, 101, pos);
        bearing_of(pos)
    })
    .await;
    assert!(
        max_step > 0.5 * STEP,
        "the NPC must actually turn; largest step {max_step}"
    );
}

/// (e) Circling: the target orbits at 5 m, 30 degrees a tick, for 24 ticks.
/// It outpaces the turn, so the yaw trails it at the cap.
#[tokio::test]
async fn circling_target_is_tracked_at_the_cap() {
    let mut mgr = pinned_npc(at_bearing(0.0, 5.0));
    let (max_step, _) = drive(&mut mgr, 24, |m, n| {
        let pos = at_bearing(n as f32 * PI / 6.0, 5.0);
        set_target(m, 101, pos);
        bearing_of(pos)
    })
    .await;
    assert!(
        max_step > 0.9 * STEP,
        "the NPC must keep turning at the cap; largest step {max_step}"
    );
}

/// (f) Run-past: the target crosses 6 m in front at 6 m/s (0.6 m a tick),
/// from x = -6 to x = +6 over 20 ticks.
#[tokio::test]
async fn run_past_at_six_metres_is_followed_across_the_front() {
    let mut mgr = pinned_npc([-6.0, 0.0, 6.0]);
    let (max_step, _) = drive(&mut mgr, 20, |m, n| {
        let x = -6.0 + 0.6 * n as f32;
        set_target(m, 101, [x, 0.0, 6.0]);
        bearing_of([x, 0.0, 6.0])
    })
    .await;
    assert!(
        max_step > 0.5 * STEP,
        "the NPC must turn across the run-past; largest step {max_step}"
    );
}

/// (g) Target switch: two targets 180 degrees apart. The threat moves from
/// the one behind (yaw PI) to the one ahead (yaw 0) at tick 4, so the turn
/// reverses and takes the short way back.
#[tokio::test]
async fn target_switch_reverses_the_turn_the_short_way() {
    let behind = [0.0, 0.0, -20.0];
    let ahead = [0.0, 0.0, 20.0];
    let mut mgr = pinned_npc(behind);
    let (_, settled) = drive(&mut mgr, 12, |m, n| {
        if n == 4 {
            seed_target_with_threat(m, 200, 102, ahead);
            if let Some(npc) = m.get_entity_mut(200) {
                npc.threat_list.remove(&101);
                npc.threat_list.insert(102, 10.0);
            }
        }
        bearing_of(if n < 4 { behind } else { ahead })
    })
    .await;
    let settled = settled.expect("the NPC must settle on the new target");
    assert!(settled > 4, "the switch must not land before tick 4");
    assert!(short_way(yaw(&mgr), 0.0).abs() < 1e-3);
}

/// (h) Pursuit start: a moving NPC turns onto a new leg due south (yaw PI)
/// from rest, one movement tick and one facing step per 100 ms.
#[test]
fn pursuit_start_turns_onto_the_new_leg_at_the_cap() {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -5.0));
        npc.nav_path.push_back(Vector3::new(0.0, 0.0, -10.0));
    }
    // NM-T06a: the NPC turns in place for `hold` ticks before it walks.
    let hold = ((PI - PRE_TURN_HOLD_RAD) / STEP).ceil() as usize;
    let mut prev = yaw(&mgr);
    let mut settled = None;
    for n in 1..=17 {
        crate::cell::service::ticks::npc_movement_tick(&mut mgr);
        facing_tick(&mut mgr);
        let next = yaw(&mgr);
        if n <= hold {
            assert_eq!(
                mgr.get_entity(200).unwrap().position.z,
                0.0,
                "held on tick {n}"
            );
        }
        assert_step(n, prev, next, PI);
        if settled.is_none() && short_way(next, PI).abs() < 1e-3 {
            settled = Some(n);
        }
        prev = next;
    }
    assert_eq!(settled, Some(17), "the leg turn must land on tick 17");
}
