//! Wander state: random walk within `wander_radius` of spawn, with
//! random dwell pauses between hops.

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use super::dispatch::admit_leg_row;
use super::record_decision_outcome;
use super::wander_dwell_kernel::roll_dwell_ms;

/// Rolls one dwell pause from `[min_secs, max_secs]`, in whole milliseconds.
///
/// The verified kernel owns the range: an inverted pair pauses for `min_secs`,
/// and no pause is under 0.5 s. The float casts saturate and send NaN to 0, so
/// a NaN or infinite DB value, which `random_range` panics on, is safe too.
fn roll_dwell(seed: u64, min_secs: f32, max_secs: f32) -> std::time::Duration {
    let to_ms = |secs: f32| (secs * 1000.0).round() as u32;
    let dwell_ms = roll_dwell_ms(seed, to_ms(min_secs), to_ms(max_secs));
    std::time::Duration::from_millis(u64::from(dwell_ms))
}

/// NPC wander behavior: pick a random point within `wander_radius` of
/// `spawn_position`, walk there via the navmesh, pause for a random
/// dwell drawn from `[wander_min_dwell_secs, wander_max_dwell_secs]`,
/// repeat.
///
/// State machine within Wander:
/// - **nav_path empty + no/elapsed dwell** → sample a fresh waypoint,
///   pathfind, queue into `nav_path`, stamp `wander_next_at`. RNG is
///   seeded from `(npc_id, current_dwell_deadline_nanos)` so the
///   sample is reproducible per-tick for tests but varies across
///   real-world ticks.
/// - **nav_path empty + future dwell deadline** → no-op (pausing).
/// - **nav_path non-empty** → movement-tick is walking, no work.
///
/// Off-mesh rejection: when `space_mgr.is_position_valid` fails for
/// the sampled point, the handler falls back to `spawn_position` so
/// the NPC heads home rather than walking through a wall. This is
/// deliberately simple — a future "re-sample N times before giving
/// up" would be a small refinement.
pub(super) async fn npc_ai_wander(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    use cimmeria_entity::cell_entity::MobMovementType;
    use rand::{RngExt, SeedableRng};

    let now = std::time::Instant::now();

    // Read wander config + current position via an immutable borrow.
    let (spawn_pos, npc_pos, radius, min_dwell, max_dwell, nav_empty, wander_next) =
        match space_mgr.get_entity(npc_id) {
            Some(e) => (
                e.spawn_position,
                e.position,
                e.wander_radius,
                e.wander_min_dwell_secs,
                e.wander_max_dwell_secs,
                e.nav_path.is_empty(),
                e.wander_next_at,
            ),
            None => return,
        };

    // Zero-radius drop fires BEFORE the Wander movement type is recorded,
    // so `last_movement_type` never reads Wander for an NPC that leaves
    // Wander this tick. Nothing goes on the wire either way (NA10).
    if radius <= 0.0 {
        super::set_ai_state(
            space_mgr,
            npc_id,
            cimmeria_entity::cell_entity::AiState::Idle,
            super::AiTransitionReason::WanderNoRadius,
        );
        crate::cell::abilities::broadcast_movement_type(npc_id, None, tx, space_mgr).await;
        return;
    }

    crate::cell::abilities::broadcast_movement_type(
        npc_id,
        Some(MobMovementType::Wander),
        tx,
        space_mgr,
    )
    .await;

    if !nav_empty {
        // Movement tick is walking — nothing to do.
        record_decision_outcome("wander_dwell");
        return;
    }

    // Arrival-based dwell semantics (matches Patrol + Investigating
    // and the column comment on `wander_min/max_dwell_secs`):
    //
    // - `wander_next_at` None + nav_empty → just arrived (or first
    //   entry). Sample a dwell duration and stamp the deadline.
    // - `wander_next_at` Some(future) + nav_empty → dwelling at the
    //   destination, no-op.
    // - `wander_next_at` Some(elapsed) + nav_empty → dwell complete,
    //   pick a fresh destination, route, clear the deadline so the
    //   next arrival re-stamps.
    //
    // The "first entry" case stamps dwell at spawn_position: the NPC
    // pauses at spawn for [min, max] seconds before its first hop.
    // Acceptable initial behavior; alternative would be to sample
    // immediately and skip the dwell-at-spawn beat.
    match wander_next {
        Some(deadline) if now < deadline => {
            // Dwelling at the current destination.
            record_decision_outcome("wander_dwell");
            return;
        }
        None => {
            // Just arrived (or first call). Stamp dwell.
            record_decision_outcome("wander_dwell");
            //
            // Seed the per-call RNG from a wall-clock source for real
            // entropy (`Instant::elapsed()` from a same-function-frame
            // `now` would give only nanosecond jitter). The
            // multiplicative golden-ratio constant per `npc_id` ensures
            // two NPCs sampling on the same nanosecond get different
            // dwell durations.
            let wall_nanos = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_nanos() as u64)
                .unwrap_or(0);
            let seed = u64::from(npc_id).wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ wall_nanos;
            let dwell = roll_dwell(seed, min_dwell, max_dwell);
            if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
                npc.wander_next_at = Some(now + dwell);
            }
            if let Some(suppressed) = admit_leg_row(space_mgr, npc_id, "wander_arrived") {
                tracing::debug!(
                    target: "npc_ai",
                    event = "wander_arrived",
                    npc_id,
                    npc_name = space_mgr.entity_label(npc_id),
                    dwell_secs = dwell.as_secs_f32(),
                    suppressed,
                    "NPC AI: wander → arrived, dwelling"
                );
            }
            return;
        }
        Some(_) => {
            // Dwell elapsed → fall through to "pick a fresh destination".
        }
    }

    let Some(spawn) = spawn_pos else {
        // No spawn anchor — wander can't pick a destination. Drop to Idle.
        super::set_ai_state(
            space_mgr,
            npc_id,
            cimmeria_entity::cell_entity::AiState::Idle,
            super::AiTransitionReason::WanderNoSpawn,
        );
        return;
    };

    let wall_nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(0);
    let seed = u64::from(npc_id).wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ wall_nanos;
    let mut rng = rand_chacha::ChaCha8Rng::seed_from_u64(seed);
    let angle = rng.random_range(0.0..(std::f32::consts::TAU));
    let distance = rng.random_range(0.0..radius);
    let _ = (min_dwell, max_dwell); // sampled in the arrival branch above
    let candidate = cimmeria_common::Vector3::new(
        spawn.x + angle.cos() * distance,
        spawn.y,
        spawn.z + angle.sin() * distance,
    );

    // Off-mesh rejection: fall back to spawn_position. A single
    // re-sample would be a nicer behavior but adds complexity for
    // marginal benefit at this stage.
    let target = if space_mgr.is_position_valid(npc_id, &candidate) {
        candidate
    } else {
        spawn
    };
    // The candidate carries the spawn's Y, which is only right on flat
    // ground; the meshless no-route fallback below walks straight to it
    // (audit M5).
    let target = space_mgr.snap_to_navmesh(npc_id, &target).unwrap_or(target);

    let routed = super::path_request::request_path(
        space_mgr,
        super::path_request::PathRequest {
            npc_id,
            state: "wander",
            from: npc_pos,
            to: target,
            target_id: None,
            partial_outcome: "wander_partial",
        },
        std::time::Instant::now(),
    );
    let (path, status) = (routed.waypoints, routed.status);
    // Clear the dwell deadline now that we're starting the next hop. The
    // next arrival (`nav_empty` again) will see `wander_next_at = None` and
    // re-stamp from the arrival branch above. A hold below arrives at once,
    // so the NPC dwells where it stands and then samples a fresh point.
    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        npc.wander_next_at = None;
    }
    match path {
        Some(path) if path.len() > 1 => {
            if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
                super::replace_nav_path_on(npc, path.into_iter().skip(1));
            }
        }
        path => {
            // No usable route: slide across the mesh or hold on a meshed
            // world, straight line only on a meshless one (NA41). See
            // `patrol.rs` for why the `Option` survives until here.
            let reason = super::path_failure::PathFailReason::classify(
                space_mgr,
                npc_id,
                status,
                path.as_deref(),
            );
            let unrouted =
                super::path_failure::UnroutedMove::plan(space_mgr, npc_id, npc_pos, target);
            super::path_failure::report_path_failure(
                space_mgr,
                super::path_failure::PathFailure {
                    npc_id,
                    state: "wander",
                    decision_outcome: "wander_no_path",
                    from: npc_pos,
                    to: target,
                    reason,
                    fallback: unrouted.fallback(),
                    target_id: None,
                },
                std::time::Instant::now(),
            );
            unrouted.apply(space_mgr, npc_id);
        }
    }
    // Picked a fresh waypoint and queued the path — the next tick
    // observes `nav_empty = false` and records wander_dwell while the
    // movement plays out.
    record_decision_outcome("wander_pick");
    if let Some(suppressed) = admit_leg_row(space_mgr, npc_id, "wander_waypoint_set") {
        tracing::debug!(
            target: "npc_ai",
            event = "wander_waypoint_set",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_x = target.x,
            target_z = target.z,
            radius,
            suppressed,
            "NPC AI: wander → fresh waypoint queued"
        );
    }
}

#[cfg(test)]
mod tests {
    use super::roll_dwell;
    use std::time::Duration;

    #[test]
    fn dwell_is_repeatable_and_stays_in_the_band() {
        let (min, max) = (Duration::from_secs(3), Duration::from_secs(8));
        let rolls: Vec<_> = (0..1000).map(|seed| roll_dwell(seed, 3.0, 8.0)).collect();
        let again: Vec<_> = (0..1000).map(|seed| roll_dwell(seed, 3.0, 8.0)).collect();
        assert_eq!(rolls, again, "the same seed must roll the same dwell");
        assert!(rolls.iter().all(|d| (min..=max).contains(d)));
        // Spread over the band, with sub-second precision.
        assert!(*rolls.iter().min().unwrap() < Duration::from_millis(3100));
        assert!(*rolls.iter().max().unwrap() > Duration::from_millis(7900));
        assert!(rolls.iter().any(|d| d.subsec_millis() != 0));
    }

    #[test]
    fn odd_dwell_bounds_never_panic() {
        const FLOOR: Duration = Duration::from_millis(500);
        const LONGEST: Duration = Duration::from_millis(u32::MAX as u64);
        for seed in 0..50 {
            assert_eq!(roll_dwell(seed, 8.0, 3.0), Duration::from_secs(8));
            assert_eq!(roll_dwell(seed, 0.1, 0.2), FLOOR);
            assert_eq!(roll_dwell(seed, -5.0, -1.0), FLOOR);
            assert_eq!(roll_dwell(seed, f32::NAN, f32::NAN), FLOOR);
            assert_eq!(roll_dwell(seed, f32::INFINITY, f32::INFINITY), LONGEST);
            assert!(roll_dwell(seed, 3.0, f32::INFINITY) >= Duration::from_secs(3));
        }
    }
}
