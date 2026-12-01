//! The Fighting handler's cover step: ask the cover system where to stand,
//! walk there, hold the slot with Cover Stance, and report why when the
//! answer is "nowhere".
//!
//! Split out of `fight.rs` along the cover seam when NA02 added the
//! `no_cover` reasons and the `cover.selection` sample. NA22 made cover a
//! firing position: the step runs whether or not the target is in range
//! (audit C3), an NPC standing at its slot holds still and fires from it,
//! and the walk to a slot is `chase::walk_to_cover_slot`, not the target
//! chase (NA15's stop distance and unreachable hold are for targets).
//! NA23 made the slot's sight real: a pick needs a shot from the slot's peek
//! point, an NPC with no shot from its slot holds fire and then gives it up
//! ([`blind_in_slot`]), and a slot given up as flanked, blind or unreachable
//! cools for `COVER_REPICK_COOLDOWN`.

use std::time::{Duration, Instant};

use cimmeria_common::{EntityId, Vector3};
use tokio::sync::mpsc;

use crate::cell::cover::{
    grant_cover_stance, horizontal, maintain_cover_for_npc_checked, release_npc_cover,
    revoke_cover_stance, CoverDecision, CoverQuery, CoverSlotKey, CoverWeights, NoCoverReason,
    PickTrace, ReleaseReason, COVER_ARRIVE_RADIUS, COVER_BLIND_GRACE, COVER_REPICK_COOLDOWN,
    MAX_COVER_DISTANCE, SEEK_RETRY,
};
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// `cover.selection` rows at most once per NPC per this window.
const SELECTION_SAMPLE_INTERVAL: Duration = Duration::from_secs(10);
/// `no_cover` rows at most once per NPC per this window.
const NO_COVER_SAMPLE_INTERVAL: Duration = Duration::from_secs(10);
/// Inside this horizontal distance of its slot an NPC has arrived even
/// with route left: the last waypoint is the slot, projected on the mesh.
const COVER_SNAP_RADIUS: f32 = 0.5;

/// The inputs the cover step needs from the fight handler.
pub(super) struct CoverStep {
    pub npc_id: u32,
    pub target_id: u32,
    pub npc_pos: Vector3,
    /// The NPC's `resources.worlds.world_id`: cover is indexed per world.
    pub world_id: Option<i32>,
    pub target_pos: Vector3,
    pub in_range: bool,
    /// The chosen ability's `max_range`: a slot must reach the target.
    pub attack_range: f32,
    pub use_cover: bool,
    pub is_stationary: bool,
    /// Every known ability is a melee swing: cover is not for this NPC.
    pub melee_only: bool,
    /// Every known ability is ranged: the cover pick keeps its engagement band (NM-B07a).
    pub ranged_only: bool,
}

/// Where the fight tick goes after the cover step.
#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) enum CoverRoute {
    /// No cover this tick: chase or fight the target as usual.
    Target,
    /// Walking to the held slot; the route is installed. Nothing else to do
    /// this tick.
    ToSlot,
    /// Standing at the held slot, stopped, with Cover Stance: fire from
    /// here and do not chase.
    InSlot,
}

/// Run the cover step. See [`CoverRoute`].
pub(super) async fn route_via_cover(
    step: CoverStep,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) -> CoverRoute {
    let CoverStep {
        npc_id,
        target_id,
        npc_pos,
        world_id,
        target_pos,
        in_range,
        attack_range,
        use_cover,
        is_stationary,
        melee_only,
        ranged_only,
    } = step;
    // An NPC that does not use cover, cannot move, or only swings never
    // asks. Not logged: it would be one row per fight tick for a fact the
    // `spawner.npc_behaviour` spawn row already records (`use_cover`,
    // `is_stationary`).
    if !use_cover || is_stationary || melee_only {
        return CoverRoute::Target;
    }

    let now = Instant::now();
    // A new slot must give the NPC a shot at its target from its peek point
    // (NA23): cover is a firing position.
    let sm: &SpaceManager = space_mgr;
    let has_shot =
        |node: &crate::cell::cover::CoverNode| sm.slot_has_shot(npc_id, node, target_pos);
    let (decision, trace) = maintain_cover_for_npc_checked(
        CoverQuery {
            npc_id: EntityId(npc_id as i32),
            npc_pos,
            world_id,
            threat_pos: target_pos,
            in_range,
            attack_range,
            use_cover: true,
            ranged_only,
            now,
        },
        &sm.cover,
        &CoverWeights::default(),
        &has_shot,
    );
    if let Some(pick) = &trace.pick {
        log_selection(space_mgr, npc_id, pick, now);
    }
    match decision {
        CoverDecision::StayInCover { pos, slot } | CoverDecision::MoveToCover { pos, slot } => {
            let picked = matches!(decision, CoverDecision::MoveToCover { .. });
            let arrived = has_arrived(space_mgr, npc_id, npc_pos, pos);
            let outcome = if picked {
                "move_to_cover"
            } else {
                "stay_in_cover"
            };
            if picked {
                let names = space_mgr.entity_names(npc_id);
                tracing::info!(
                    target: "npc_ai",
                    event = "decision",
                    decision_outcome = "move_to_cover",
                    npc_id,
                    npc_name = space_mgr.entity_label(npc_id),
                    target_id,
                    target_name = space_mgr.entity_label(target_id),
                    template_id = names.template_id,
                    template_name = names.template_name,
                    space_id = space_mgr.get_entity(npc_id).map(|e| e.space_id.0),
                    world = %super::world_label(space_mgr, npc_id),
                    chunk_id = slot.chunk_id, // nt:id-only cover chunks carry no names
                    node_id = slot.node_id, // nt:id-only cover nodes carry no names
                    in_range,
                    arrived,
                    engage_band = trace.engage_band,
                    "NPC AI: picked cover slot"
                );
            } else {
                let names = space_mgr.entity_names(npc_id);
                tracing::debug!(
                    target: "npc_ai",
                    event = "decision",
                    decision_outcome = "stay_in_cover",
                    npc_id,
                    npc_name = space_mgr.entity_label(npc_id),
                    target_id,
                    target_name = space_mgr.entity_label(target_id),
                    template_id = names.template_id,
                    template_name = names.template_name,
                    space_id = space_mgr.get_entity(npc_id).map(|e| e.space_id.0),
                    world = %super::world_label(space_mgr, npc_id),
                    chunk_id = slot.chunk_id, // nt:id-only cover chunks carry no names
                    node_id = slot.node_id, // nt:id-only cover nodes carry no names
                    arrived,
                    "NPC AI: holding cover slot"
                );
            }
            if arrived {
                // Stand still at the slot (zero velocity reaches every
                // witness on the next AoI tick) and take the stance. The
                // attack branch that follows sets the tick's outcome.
                super::stop_npc_movement(space_mgr, npc_id, super::StopReason::InCover);
                grant_cover_stance(space_mgr, npc_id);
                return CoverRoute::InSlot;
            }
            super::note_outcome(outcome);
            if super::chase::walk_to_cover_slot(space_mgr, npc_id, target_id, npc_pos, pos, now) {
                return CoverRoute::ToSlot;
            }
            // The slot cannot be reached: give it back, and do not pick
            // again for a while (the scorer would choose the same slot).
            release_npc_cover(space_mgr, npc_id, "unreachable");
            lock_defer(space_mgr, npc_id, now);
            cool_slot(space_mgr, npc_id, slot, now);
            report_release(
                space_mgr,
                npc_id,
                target_id,
                slot,
                ReleaseReason::Unreachable,
            );
            CoverRoute::Target
        }
        CoverDecision::Released { prior_slot, reason } => {
            revoke_cover_stance(space_mgr, npc_id);
            report_release(space_mgr, npc_id, target_id, prior_slot, reason);
            // Stop walking toward the abandoned slot (and zero the
            // velocity) until the re-pick lands next AI tick (NA10).
            super::stop_npc_movement(space_mgr, npc_id, super::StopReason::CoverReleased);
            if reason == ReleaseReason::Flanked {
                fire_flank_triggers(npc_id, target_id, tx, space_mgr, events).await;
            }
            CoverRoute::Target
        }
        CoverDecision::NoCover => {
            let reason = trace.no_cover.unwrap_or(NoCoverReason::NoCandidateInRadius);
            report_no_cover(
                space_mgr,
                npc_id,
                target_id,
                reason,
                trace.pick.as_ref(),
                now,
            );
            CoverRoute::Target
        }
    }
}

/// Whether the NPC stands at its slot: within [`COVER_ARRIVE_RADIUS`] with
/// no route left to walk, or within [`COVER_SNAP_RADIUS`] regardless.
fn has_arrived(space_mgr: &SpaceManager, npc_id: u32, npc_pos: Vector3, slot: Vector3) -> bool {
    let d = horizontal(&npc_pos, &slot);
    let route_left = space_mgr
        .get_entity(npc_id)
        .is_some_and(|e| !e.nav_path.is_empty());
    d <= COVER_SNAP_RADIUS || (d <= COVER_ARRIVE_RADIUS && !route_left)
}

/// The fight tick's answer for an NPC standing at its slot with no line of
/// sight to its target from the slot's peek point (NA23).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BlindInSlot {
    /// Still inside [`COVER_BLIND_GRACE`]: hold the slot, face the target,
    /// do not fire.
    Hold,
    /// The grace ran out: the slot and the stance are gone, and the slot is
    /// cooling. Fight on as an NPC out of cover.
    Released,
}

/// An NPC at its slot cannot see its target from the peek point. Before
/// NA23 the fight tick fired anyway (`in_cover_slot`), and a guard shot the
/// player through two walls (UAT-1). Now it holds fire for
/// [`COVER_BLIND_GRACE`], then gives the slot up
/// (`cover_released_no_shot`) so the chase can find it a line.
pub fn blind_in_slot(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    now: Instant,
) -> BlindInSlot {
    let id = EntityId(npc_id as i32);
    let (since, slot) = {
        let mut r = match space_mgr.cover.reservations.lock() {
            Ok(g) => g,
            Err(p) => p.into_inner(),
        };
        (r.note_blind(id, now), r.slot_for_entity(id))
    };
    let Some(slot) = slot else {
        return BlindInSlot::Released;
    };
    if now.duration_since(since) < COVER_BLIND_GRACE {
        super::note_outcome("cover_no_shot");
        let names = space_mgr.entity_names(npc_id);
        tracing::debug!(
            target: "npc_ai",
            event = "decision",
            decision_outcome = "cover_no_shot",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_id,
            target_name = space_mgr.entity_label(target_id),
            template_id = names.template_id,
            template_name = names.template_name,
            space_id = space_mgr.get_entity(npc_id).map(|e| e.space_id.0),
            world = %super::world_label(space_mgr, npc_id),
            chunk_id = slot.chunk_id, // nt:id-only cover chunks carry no names
            node_id = slot.node_id, // nt:id-only cover nodes carry no names
            blind_ms = now.duration_since(since).as_millis() as u64,
            "NPC AI: in cover with no line of sight from the peek point, holding fire"
        );
        return BlindInSlot::Hold;
    }
    {
        let mut r = match space_mgr.cover.reservations.lock() {
            Ok(g) => g,
            Err(p) => p.into_inner(),
        };
        r.release_for_entity(id);
        r.cool_slot(id, slot, now + COVER_REPICK_COOLDOWN);
    }
    revoke_cover_stance(space_mgr, npc_id);
    report_release(space_mgr, npc_id, target_id, slot, ReleaseReason::NoShot);
    BlindInSlot::Released
}

/// The NPC at its slot sees its target again: restart the blind clock.
pub(super) fn clear_blind(space_mgr: &SpaceManager, npc_id: u32) {
    let mut r = match space_mgr.cover.reservations.lock() {
        Ok(g) => g,
        Err(p) => p.into_inner(),
    };
    r.clear_blind(EntityId(npc_id as i32));
}

fn cool_slot(space_mgr: &SpaceManager, npc_id: u32, slot: CoverSlotKey, now: Instant) {
    let mut r = match space_mgr.cover.reservations.lock() {
        Ok(g) => g,
        Err(p) => p.into_inner(),
    };
    r.cool_slot(EntityId(npc_id as i32), slot, now + COVER_REPICK_COOLDOWN);
}

fn lock_defer(space_mgr: &SpaceManager, npc_id: u32, now: Instant) {
    let mut r = match space_mgr.cover.reservations.lock() {
        Ok(g) => g,
        Err(p) => p.into_inner(),
    };
    r.defer_seek(EntityId(npc_id as i32), now + SEEK_RETRY);
}

/// The release row: `decision_outcome = cover_released_<reason>`.
fn report_release(
    space_mgr: &SpaceManager,
    npc_id: u32,
    target_id: u32,
    slot: crate::cell::cover::CoverSlotKey,
    reason: ReleaseReason,
) {
    super::note_outcome(reason.outcome());
    tracing::info!(
        target: "npc_ai",
        event = "decision",
        decision_outcome = reason.outcome(),
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        chunk_id = slot.chunk_id, // nt:id-only cover chunks carry no names
        node_id = slot.node_id, // nt:id-only cover nodes carry no names
        world = %super::world_label(space_mgr, npc_id),
        "NPC AI: released cover slot, re-evaluating"
    );
}

/// The `OnNpcFlanked` content trigger and its player-perspective twin, so
/// chain authors can hook narrative reactions (the AI itself already
/// repositions; this is just the affordance).
async fn fire_flank_triggers(
    npc_id: u32,
    target_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) {
    let npc_template = space_mgr
        .get_entity(npc_id)
        .and_then(|e| e.npc_name.clone())
        .unwrap_or_default();
    events
        .npc_flanked(npc_id, target_id, &npc_template, tx, space_mgr)
        .await;
    // Mission-scoped chains (flank objectives, C06) need the flanking
    // player as the action target. No-ops when the threat isn't a player.
    events
        .player_flanked_npc(npc_id, target_id, &npc_template, tx, space_mgr)
        .await;
}

/// The `decision_outcome=no_cover` row that replaces the silent
/// `NoCover => {}` arm (audit C7).
///
/// DEBUG and a log field only: it does not claim the tick's terminal
/// outcome (the chase / attack branch that follows does), so it goes
/// through neither `note_outcome` nor the decisions counter. Sampled per
/// NPC ([`NO_COVER_SAMPLE_INTERVAL`]): a fight without cover repeats the
/// same answer every tick.
fn report_no_cover(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    reason: NoCoverReason,
    pick: Option<&PickTrace>,
    now: Instant,
) {
    let Some(suppressed) =
        space_mgr
            .npc_detectors
            .admit_sample(npc_id, "no_cover", now, NO_COVER_SAMPLE_INTERVAL)
    else {
        return;
    };
    tracing::debug!(
        target: "npc_ai",
        event = "decision",
        decision_outcome = "no_cover",
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        tag = space_mgr
            .get_entity(npc_id)
            .and_then(|e| e.tag.as_deref())
            .unwrap_or(""),
        world = %super::world_label(space_mgr, npc_id),
        reason = reason.label(),
        candidates_scanned = pick.map(|p| p.scanned),
        reserved_skipped = pick.map(|p| p.reserved_skipped),
        no_shot = pick.map(|p| p.no_shot),
        out_of_reach = pick.map(|p| p.out_of_reach),
        search_radius = MAX_COVER_DISTANCE,
        cover_nodes_loaded = space_mgr.cover.node_count(),
        suppressed,
        "NPC AI: no cover this tick ({})",
        reason.label()
    );
}

/// `cover.selection`: what the scorer picked and the best of what it
/// passed over. Sampled per NPC.
fn log_selection(space_mgr: &mut SpaceManager, npc_id: u32, pick: &PickTrace, now: Instant) {
    let Some(suppressed) = space_mgr.npc_detectors.admit_sample(
        npc_id,
        "cover_selection",
        now,
        SELECTION_SAMPLE_INTERVAL,
    ) else {
        return;
    };
    if let Some(best) = pick.best {
        tracing::debug!(
            target: "cover.selection",
            event = "picked",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            chunk_id = best.chunk_id, // nt:id-only cover chunks carry no names
            node_id = best.node_id, // nt:id-only cover nodes carry no names
            score = best.score,
            move_dist = best.move_dist,
            threat_dist = best.threat_dist,
            scanned = pick.scanned,
            out_of_reach = pick.out_of_reach,
            suppressed,
            "cover.selection: best-scoring free node"
        );
    }
    for (rank, c) in pick.runners_up.iter().enumerate() {
        tracing::debug!(
            target: "cover.selection",
            event = "rejected",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            rank = rank + 1,
            chunk_id = c.chunk_id, // nt:id-only cover chunks carry no names
            node_id = c.node_id, // nt:id-only cover nodes carry no names
            score = c.score,
            move_dist = c.move_dist,
            threat_dist = c.threat_dist,
            reason = if c.reserved { "reserved" } else { "lower_score" },
            "cover.selection: candidate passed over"
        );
    }
}
