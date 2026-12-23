//! Leashing: the walk home after a fight, the evade while walking, and the
//! reset on arrival (NA12, D-NA03 as corrected by D-NA10).
//!
//! - [`policy`] decides when a fighting NPC gives up, and holds the numbers.
//! - [`begin`] is the Fighting -> Leashing entry: drain player combat, clear
//!   threat, release cover, install the route home.
//! - This file is the per-tick Leashing handler: keep walking, replan a stale
//!   route, and on arrival heal, face the authored heading, clear cooldowns
//!   and go Idle. It snaps home only when there is no route or the walk times
//!   out. A follower is reset where it stands and goes back to Follow when its
//!   leader is still in the space (NA42), so an escort survives a fight.
//!
//! While Leashing the NPC evades: `combat::generate_threat` refuses it and
//! logs `npc_ai.leash event=damage_ignored`.

mod begin;
#[cfg(test)]
mod facing_tests;
// The leash policy (the radius and the give-up rules) is in
// `cimmeria-cell-world` (wave C1), with the NPC AI's other state primitives.
pub(in crate::cell) use cimmeria_cell_world::cell::service::npc_ai::leash::policy;

pub(super) use begin::{
    begin_leash, drain_player_combat, drop_threat_target, leash_out, LeashOutAt,
};

use std::time::Instant;

use cimmeria_common::Vector3;
use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use super::fight_rules_kernel::{home_step, HomeStep};
use policy::{horizontal_distance, LEASH_ARRIVE_RADIUS, LEASH_WALK_TIMEOUT, REAGGRO_SUPPRESSION};

/// How a leash ended. The label is the `arrival` field on the
/// `npc_ai.leash event=arrived` row.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Arrival {
    /// Walked the route and reached spawn.
    Walked,
    /// No route home could be planned: snapped.
    SnapNoPath,
    /// The walk took longer than [`LEASH_WALK_TIMEOUT`]: snapped.
    SnapTimeout,
    /// Spawn is on another mesh island: the NPC walked the partial route to
    /// its end, then snapped (NA15).
    SnapPartialRoute,
    /// A follower, or an NPC with no spawn point: reset where it stands.
    InPlace,
}

impl Arrival {
    fn label(self) -> &'static str {
        match self {
            Self::Walked => "walked",
            Self::SnapNoPath => "snap_no_path",
            Self::SnapTimeout => "snap_timeout",
            Self::SnapPartialRoute => "snap_partial_route",
            Self::InPlace => "in_place",
        }
    }

    fn is_snap(self) -> bool {
        matches!(
            self,
            Self::SnapNoPath | Self::SnapTimeout | Self::SnapPartialRoute
        )
    }
}

/// Per-tick Leashing handler.
pub(super) async fn npc_ai_leash(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    // A Titan's damaged-phase effects last through the walk home; the stop is
    // the reset in `arrive`. Before the arrival check so the last re-send can
    // still go out (D-NM52).
    super::titan::keep_phase_effects(npc_id, tx, space_mgr).await;
    let now = Instant::now();
    let Some(npc) = space_mgr.get_entity(npc_id) else {
        return;
    };
    let pos = npc.position;
    // A follower is not walked or snapped home. A fighting escort NPC
    // (Follow does not clear `follow_target_id` on a threat preempt) is
    // reset where it stands, and `arrive` puts it back in Follow when its
    // leader is still in the space (NA42). Walking it home first would only
    // lengthen the gap it then has to close (GC1b-0 hardening).
    let home = npc
        .spawn_position
        .filter(|_| npc.follow_target_id.is_none());
    let route_end = npc.nav_path.back().copied();
    let started = npc.leash.walk_started_at;
    let home_route_partial = npc.leash.home_route_partial;

    let started = started.unwrap_or(now);
    if home.is_some() {
        // Leashing reached without `begin_leash` (content `set_npc_ai_state`,
        // the GM console) has no walk clock yet: start it now.
        if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
            npc.leash.walk_started_at.get_or_insert(now);
        }
    }
    let near_home = |from: &Vector3, radius: f32| {
        home.is_some_and(|spawn| horizontal_distance(from, &spawn) <= radius)
    };
    let step = home_step(
        home.is_some(),
        route_end.is_some(),
        near_home(&pos, LEASH_ARRIVE_RADIUS),
        home_route_partial,
        // Only a route that ends at home (or the partial route planned toward
        // it) is a walk home. Anything else (none at all, or a chase route
        // left behind by a Leashing entry that skipped the transition's stop)
        // is replanned from where the NPC stands.
        route_end.is_some_and(|end| near_home(&end, LEASH_ARRIVE_RADIUS * 2.0)),
        super::nanos_since(started, now),
        super::nanos(LEASH_WALK_TIMEOUT),
    );
    let arrival = match step {
        HomeStep::StayInPlace => Arrival::InPlace,
        HomeStep::Arrive => Arrival::Walked,
        HomeStep::SnapTimeout => Arrival::SnapTimeout,
        // The end of a partial route home: spawn is on another mesh island,
        // and replanning from here would only find the same island edge again
        // until the walk timeout. Snap now (NA15).
        HomeStep::SnapPartialRoute => Arrival::SnapPartialRoute,
        HomeStep::KeepWalking => {
            super::note_outcome("leash_walking");
            return;
        }
        HomeStep::PlanRoute => match home {
            Some(spawn) if begin::plan_home_path(space_mgr, npc_id, pos, spawn) > 0 => {
                super::note_outcome("leash_replan");
                tracing::debug!(
                    target: "npc_ai.leash",
                    event = "replan",
                    npc_id,
                    npc_name = space_mgr.entity_label(npc_id),
                    had_route = route_end.is_some(),
                    npc_to_spawn = horizontal_distance(&pos, &spawn),
                    "NPC leashing without a route home: planned one"
                );
                return;
            }
            _ => Arrival::SnapNoPath,
        },
    };
    arrive(npc_id, arrival, tx, space_mgr).await;
}

/// What a leash reset does with the NPC's `follow_target_id`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum FollowAfterLeash {
    /// Not a follower: go Idle.
    NotFollowing,
    /// The leader is still spawned in the NPC's own space: go back to Follow
    /// with the target kept (NA42, handoff §17/§18).
    Resume,
    /// The leader despawned, disconnected or is in another space: clear the
    /// target and go Idle, as the Follow handler does for a lost target.
    Lost(u32),
}

fn follow_after_leash(space_mgr: &SpaceManager, npc_id: u32) -> FollowAfterLeash {
    let Some(target_id) = space_mgr
        .get_entity(npc_id)
        .and_then(|npc| npc.follow_target_id)
    else {
        return FollowAfterLeash::NotFollowing;
    };
    let npc_space = space_mgr.get_entity_space_id(npc_id);
    let same_space = npc_space.is_some()
        && space_mgr.get_entity(target_id).is_some()
        && space_mgr.get_entity_space_id(target_id) == npc_space;
    if same_space {
        FollowAfterLeash::Resume
    } else {
        FollowAfterLeash::Lost(target_id)
    }
}

/// The reset at the end of a leash: put the NPC home (snap only on the
/// fallback arms), heal it, restore the authored facing, clear threat and
/// cooldowns, go Idle (or back to Follow for a follower whose leader is
/// still here), and open the re-aggro suppression window.
async fn arrive(
    npc_id: u32,
    how: Arrival,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    use cimmeria_entity::cell_entity::AiState;

    let now = Instant::now();
    let (from, home, spawn_facing, walk_secs) = match space_mgr.get_entity(npc_id) {
        Some(npc) => (
            npc.position,
            npc.spawn_position,
            npc.spawn_direction,
            npc.leash
                .walk_started_at
                .map(|t| now.saturating_duration_since(t).as_secs_f32()),
        ),
        None => return,
    };

    match (how.is_snap(), home) {
        // Through the grid-updating writer, which also stops the NPC (NA10).
        (true, Some(spawn)) => {
            super::snap_npc_to(space_mgr, npc_id, spawn, spawn_facing);
            // The snap cannot see `FacingGoal` (it lives here), so a turn still
            // under way is dropped here, or the next facing tick turns it back.
            if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
                npc.extensions.remove::<super::FacingGoal>();
            }
        }
        _ => {
            if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
                super::stop_movement_on(npc);
                if how == Arrival::Walked {
                    if let Some(dir) = spawn_facing {
                        npc.direction = dir;
                        npc.extensions.remove::<super::FacingGoal>();
                    }
                }
            }
        }
    }

    // A Leashing NPC normally has an empty threat list (`begin_leash`
    // drained and cleared it, and the evade refuses new threat), but one put
    // into Leashing by content or the GM console may not. Draining again is
    // idempotent.
    drain_player_combat_then_clear(npc_id, tx, space_mgr).await;

    let world = super::world_label(space_mgr, npc_id);
    let follow = follow_after_leash(space_mgr, npc_id);
    let (to, reason) = match follow {
        // The next AI tick runs the Follow handler, which routes toward the
        // leader from here. Before NA42 every exit landed in Idle, which the
        // dispatcher never promotes back to Follow: one stray hit ended an
        // escort for good (chain 1302 was Zuritska's click-to-repair).
        FollowAfterLeash::Resume => (AiState::Follow, super::AiTransitionReason::FollowResumed),
        _ if how.is_snap() => (AiState::Idle, super::AiTransitionReason::LeashSnapFallback),
        _ => (AiState::Idle, super::AiTransitionReason::LeashArrived),
    };
    if let FollowAfterLeash::Lost(target_id) = follow {
        tracing::warn!(
            target: "npc_ai.leash",
            event = "follow_target_lost",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_id,
            target_name = space_mgr.entity_label(target_id),
            "NPC leash reset: follow target no longer in the space -- follow cleared, the escort idles until a chain re-arms it"
        );
    }
    // The reset restores health below, so a Titan's damage phase ends with it.
    super::titan::on_reset(space_mgr, npc_id, "leash_reset");
    let (stat_update, state_field) = {
        let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
            return;
        };
        if let Some(health) = npc.stats.get_mut(cimmeria_entity::stats::HEALTH) {
            health.set_current(health.max);
        }
        if matches!(follow, FollowAfterLeash::Lost(_)) {
            npc.follow_target_id = None;
        }
        super::set_ai_state_on(npc, &world, to, reason);
        npc.abilities.clear_all_cooldowns();
        npc.ai_retry_at = None;
        npc.leash.walk_started_at = None;
        npc.leash.target_lost_since = None;
        npc.leash.home_route_partial = false;
        npc.leash.reaggro_suppressed_until = Some(now + REAGGRO_SUPPRESSION);

        // No state-flag unsetting: a leashing NPC is alive, so BSF_DEAD was
        // never set on it, and a stun's BSF_MOVEMENT_LOCK reference belongs
        // to its timed-effect entry, which releases it on expiry.
        let stat_update = npc.stats.serialize_dirty();
        npc.stats.clear_dirty();
        (stat_update, npc.state_field)
    };

    // Back at spawn: an NPC authored in cover takes its slot again (NA22).
    // A follower going back to Follow is not at spawn and is about to move.
    if follow != FollowAfterLeash::Resume {
        crate::cell::cover::hold_spawn_cover(space_mgr, npc_id, "leash_home");
    }

    let outcome = if how.is_snap() {
        "leash_snap_fallback"
    } else {
        "leash_arrived"
    };
    super::note_outcome(outcome);
    // NA02's rows: `arrived` for a walk or an in-place reset,
    // `snap_fallback` (with `snap_dist`, the size of the pop the client saw)
    // for a snap. Then the S7 detector, which must find nobody after the
    // drain above.
    super::detectors::leash::on_complete(
        space_mgr,
        npc_id,
        super::detectors::leash::LeashEnd {
            from,
            arrival: how.label(),
            snapped: how.is_snap() && home.is_some(),
            walk_secs,
        },
    );
    super::detectors::threat::check_cleared(
        space_mgr,
        npc_id,
        super::detectors::threat::ThreatClear::LeashComplete,
        now,
    );

    crate::cell::abilities::send_entity_method(
        npc_id,
        crate::mercury::method_idx::ON_STAT_UPDATE,
        stat_update,
        tx,
        space_mgr,
    )
    .await;
    crate::cell::abilities::send_entity_method(
        npc_id,
        crate::mercury::method_idx::ON_STATE_FIELD_UPDATE,
        state_field.to_le_bytes().to_vec(),
        tx,
        space_mgr,
    )
    .await;

    // Leash over: clear the cached movement type. Nothing reaches the client
    // (NA10); what shows the NPC standing is the zero velocity above.
    crate::cell::abilities::broadcast_movement_type(npc_id, None, tx, space_mgr).await;
}

/// [`begin::drain_player_combat`], then clear the NPC's threat list.
async fn drain_player_combat_then_clear(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    begin::drain_player_combat(npc_id, tx, space_mgr).await;
    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        npc.threat_list.clear();
    }
}
