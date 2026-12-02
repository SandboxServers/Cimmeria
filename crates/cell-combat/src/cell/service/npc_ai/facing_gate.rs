//! Aim gate (NM-A10): an NPC launches an aimed ability only once its current
//! yaw is within [`NPC_AIM_TOLERANCE_RAD`] of the bearing to its target.
//! Until then it keeps turning (its [`super::turn_rate`] goal) and the AI
//! retries on the next 100 ms tick. The gate only delays the launch: it never
//! changes a cooldown or the chosen ability, and it sends nothing itself.
//!
//! The tolerance is RECONSTRUCTED: no NM-A07 row records an aim tolerance.
//! TEST ONLY / NOT TESTED LIVE.

use std::f32::consts::{PI, TAU};
use std::time::{Duration, Instant};

use crate::cell::space_manager::SpaceManager;

use super::turn_rate::turn_toward;

/// Largest yaw error at which an NPC may launch an aimed ability.
/// Value: RECONSTRUCTED, 15 degrees. It is about one 100 ms turn step at
/// `NPC_TURN_RATE_RAD_PER_SEC` (1.92 rad/s x 0.1 s = 0.19 rad) plus margin, so
/// a turning NPC waits at most two ticks past alignment (one is the NM-A10b hold).
/// The legacy 45 degree front arc (`CAS_FRONT_FACING`, EARLIEST LEGACY DATA) was
/// rejected: it names a side of the target, not aim, and would still fire before the NPC faces.
pub const NPC_AIM_TOLERANCE_RAD: f32 = 0.2618;

/// Retry delay while a deferred NPC turns: one AoI tick.
const AIM_RETRY_DELAY: Duration = Duration::from_millis(100);

/// Marker (target id) on an NPC the gate deferred. When its yaw next reaches
/// tolerance the NPC is held one more tick: the AoI tick that sends the aimed
/// yaw runs before the retry that fires, so witnesses see the yaw before the
/// Source `onSequence` (NM-A10b, D-NM4). Already-aimed NPCs never get it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AimHeld(pub u32);

/// Signed smallest difference `wanted - current`, wrapped to [-PI, PI].
pub(super) fn yaw_error(current: f32, wanted: f32) -> f32 {
    let diff = (wanted - current).rem_euclid(TAU);
    if diff > PI {
        diff - TAU
    } else {
        diff
    }
}

/// The bearing to `target_id` and the NPC's signed yaw error to it, or
/// `None` when either entity is missing or the target is coincident in XZ.
fn aim_error(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> Option<(f32, f32)> {
    let (npc, target) = space_mgr
        .get_entity(npc_id)
        .zip(space_mgr.get_entity(target_id))?;
    let (dx, dz) = (
        target.position.x - npc.position.x,
        target.position.z - npc.position.z,
    );
    if dx * dx + dz * dz < f32::EPSILON {
        return None;
    }
    let bearing = dx.atan2(dz);
    Some((bearing, yaw_error(npc.direction.y, bearing)))
}

/// D-NM7: a ranged NPC walking to cover may shoot only when it already
/// faces its target. True when its yaw is within NPC_AIM_TOLERANCE_RAD of
/// the bearing; never turns it and never defers.
pub(super) fn faces_target(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> bool {
    target_id != npc_id
        && aim_error(space_mgr, npc_id, target_id)
            .is_some_and(|(_, e)| e.abs() <= NPC_AIM_TOLERANCE_RAD)
}

/// True when the cast must wait: the ability needs aim (its target is not the
/// caster) and the NPC's yaw is more than [`NPC_AIM_TOLERANCE_RAD`] off the
/// bearing to the target. When it returns true it has turned the NPC toward
/// the bearing, set its `ai_retry_at` to 100 ms after `now`, queued it in
/// `pending_ai_retries`, and logged one debug row. A target with no bearing
/// (coincident in XZ, or missing) never defers.
pub(super) fn defer_until_facing(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    ability_id: i32,
    now: Instant,
) -> bool {
    if target_id == npc_id {
        return false;
    }
    // A rooted body fires in any direction: it cannot turn to aim (NM-D29).
    if space_mgr
        .get_entity(npc_id)
        .is_some_and(|n| n.is_rooted_body())
    {
        return false;
    }
    let Some((bearing, error)) = aim_error(space_mgr, npc_id, target_id) else {
        return false;
    };
    if error.abs() <= NPC_AIM_TOLERANCE_RAD {
        let held = space_mgr
            .get_entity_mut(npc_id)
            .and_then(|npc| npc.extensions.remove::<AimHeld>());
        if held != Some(AimHeld(target_id)) {
            return false;
        }
        if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
            npc.ai_retry_at = Some(now + AIM_RETRY_DELAY);
        }
        space_mgr.pending_ai_retries.insert(npc_id);
        tracing::debug!(
            target: "npc_ai",
            event = "npc_ai_decision",
            decision_outcome = "facing_sent",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_id,
            target_name = space_mgr.entity_label(target_id),
            ability_id,
            ability_name = cimmeria_names::book().ability(ability_id),
            "NPC AI: holding one tick so the aimed yaw is sent before launch"
        );
        return true;
    }
    let yaw_error_deg = error.to_degrees();

    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        turn_toward(npc, bearing);
        npc.extensions.insert(AimHeld(target_id));
        npc.ai_retry_at = Some(now + AIM_RETRY_DELAY);
    }
    space_mgr.pending_ai_retries.insert(npc_id);
    tracing::debug!(
        target: "npc_ai",
        event = "npc_ai_decision",
        decision_outcome = "facing",
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        yaw_error_deg,
        "NPC AI: turning to face target before launch"
    );
    true
}

/// [`defer_until_facing`] at the current clock, so the `fight.rs` call stays
/// within its added-line cap.
pub(super) fn defers_now(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    ability_id: i32,
) -> bool {
    defer_until_facing(space_mgr, npc_id, target_id, ability_id, Instant::now())
}

#[cfg(test)]
mod tests {
    use super::super::turn_rate::FacingGoal;
    use super::*;
    use cimmeria_common::Vector3;

    const NPC: u32 = 900;
    const TARGET: u32 = 901;

    /// NPC at the origin facing `yaw`, one target at `target_at`.
    fn world(yaw: f32, target_at: [f32; 3]) -> SpaceManager {
        let mut mgr = SpaceManager::new(1);
        mgr.parse_spaces_xml(
            r#"<?xml version="1.0"?><Spaces>
            <Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" />
            </Spaces>"#,
        )
        .unwrap();
        mgr.create_startup_spaces(
            r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
        )
        .unwrap();
        mgr.spawn_npc(NPC, "Castle", [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        mgr.spawn_npc(TARGET, "Castle", target_at, [0.0; 3])
            .unwrap();
        if let Some(npc) = mgr.get_entity_mut(NPC) {
            npc.direction = Vector3::new(0.0, yaw, 0.0);
        }
        mgr
    }

    #[test]
    fn yaw_error_wraps_across_pi() {
        // From 3.0 to -3.0 the short way crosses PI: about +0.283, not -6.0.
        let e = yaw_error(3.0, -3.0);
        assert!((e - 0.283).abs() < 1e-3, "expected about 0.283, got {e}");
    }

    #[test]
    fn within_tolerance_does_not_defer() {
        // Yaw 0 and the target due +Z: the bearing is 0, no error.
        let mut mgr = world(0.0, [0.0, 0.0, 10.0]);
        let now = Instant::now();
        assert!(!defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
        let npc = mgr.get_entity(NPC).unwrap();
        assert_eq!(npc.ai_retry_at, None);
        assert!(!npc.extensions.contains::<FacingGoal>());
        assert!(!mgr.pending_ai_retries.contains(&NPC));
    }

    #[test]
    fn faces_target_reads_yaw_and_never_turns() {
        assert!(faces_target(&world(0.0, [0.0, 0.0, 10.0]), NPC, TARGET));
        let mgr = world(0.0, [10.0, 0.0, 0.0]);
        assert!(!faces_target(&mgr, NPC, TARGET));
        let npc = mgr.get_entity(NPC).unwrap();
        assert!(!npc.extensions.contains::<FacingGoal>());
        assert_eq!(npc.ai_retry_at, None);
        assert!(!mgr.pending_ai_retries.contains(&NPC));
        assert!(!faces_target(&world(0.0, [0.0, 0.0, 0.0]), NPC, TARGET));
    }

    #[test]
    fn outside_tolerance_defers_and_sets_a_retry() {
        // Yaw 0 and the target due +X: the bearing is PI/2, far outside 15 deg.
        let mut mgr = world(0.0, [10.0, 0.0, 0.0]);
        let now = Instant::now();
        assert!(defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
        let npc = mgr.get_entity(NPC).unwrap();
        assert_eq!(npc.ai_retry_at, Some(now + AIM_RETRY_DELAY));
        assert_eq!(
            npc.extensions.get::<FacingGoal>(),
            Some(&FacingGoal(PI / 2.0))
        );
        assert!(mgr.pending_ai_retries.contains(&NPC));
    }

    #[test]
    fn in_tolerance_after_a_hold_waits_one_more_tick() {
        let mut mgr = world(0.0, [10.0, 0.0, 0.0]);
        let now = Instant::now();
        assert!(defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
        mgr.get_entity_mut(NPC).unwrap().direction = Vector3::new(0.0, PI / 2.0, 0.0);
        assert!(defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
        let npc = mgr.get_entity(NPC).unwrap();
        assert!(!npc.extensions.contains::<AimHeld>());
        assert_eq!(npc.ai_retry_at, Some(now + AIM_RETRY_DELAY));
        assert!(mgr.pending_ai_retries.contains(&NPC));
        // The extra hold is spent: the next pass fires.
        assert!(!defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
    }

    #[test]
    fn already_aimed_npc_fires_without_an_extra_hold() {
        let mut mgr = world(0.0, [0.0, 0.0, 10.0]);
        let now = Instant::now();
        assert!(!defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
    }

    #[test]
    fn marker_for_an_old_target_is_dropped() {
        let mut mgr = world(0.0, [0.0, 0.0, 10.0]);
        let now = Instant::now();
        mgr.get_entity_mut(NPC)
            .unwrap()
            .extensions
            .insert(AimHeld(555));
        assert!(!defer_until_facing(&mut mgr, NPC, TARGET, 1, now));
        assert!(!mgr
            .get_entity(NPC)
            .unwrap()
            .extensions
            .contains::<AimHeld>());
    }

    /// NM-A10c: the retry sweep's snapshot can hold an NPC that an earlier
    /// fighter in the same sweep killed. Running it leashed the corpse from
    /// Dead on `threat_empty` (the arena's NPC-vs-NPC fighters). Fails when
    /// the `Fighting` re-check in `run_due_retries` is removed.
    #[tokio::test]
    async fn a_retry_for_an_npc_killed_mid_sweep_is_dropped() {
        use cimmeria_entity::cell_entity::AiState;

        let mut mgr = world(0.0, [0.0, 0.0, 10.0]);
        {
            let npc = mgr.get_entity_mut(NPC).unwrap();
            crate::cell::service::npc_ai::force_ai_state(npc, AiState::Dead);
            npc.ai_retry_at = Some(Instant::now());
        }
        mgr.pending_ai_retries.insert(NPC);
        let (tx, _rx) = tokio::sync::mpsc::channel(64);
        super::super::dispatch::run_due_retries(
            vec![NPC],
            &tx,
            &mut mgr,
            &crate::test_support::NoContentEvents,
        )
        .await;
        let npc = mgr.get_entity(NPC).unwrap();
        assert_eq!(npc.ai_state(), AiState::Dead, "a corpse is not leashed");
        assert_eq!(npc.ai_retry_at, None);
        assert!(!mgr.pending_ai_retries.contains(&NPC));
    }

    #[test]
    fn self_target_is_never_gated() {
        let mut mgr = world(0.0, [10.0, 0.0, 0.0]);
        assert!(!defer_until_facing(&mut mgr, NPC, NPC, 1, Instant::now()));
        assert_eq!(mgr.get_entity(NPC).unwrap().ai_retry_at, None);
    }
}
