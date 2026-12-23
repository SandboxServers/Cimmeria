//! AI tick entry + fast-retry sweep — the state-machine dispatchers
//! that route each NPC to its per-state handler.

use std::time::{Duration, Instant};

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::{EntityNames, SpaceManager};

use super::fight::npc_ai_fight;
use super::follow::npc_ai_follow;
use super::idle_aggro::npc_ai_idle_auto_aggro;
use super::investigate::npc_ai_investigate;
use super::leash::npc_ai_leash;
use super::lifecycle::{npc_ai_despawn, npc_ai_error, npc_ai_submit};
use super::patrol::npc_ai_patrol;
use super::wander::npc_ai_wander;

/// Defence-in-depth admit filter: an NPC at or below zero HEALTH never
/// gets an AI turn, whatever its `ai_state` says.
///
/// `ai_state = Dead` (stamped by `combat::mark_npc_dead` inside
/// `abilities::death::resolve_death`) is the primary mechanism and this
/// filter should be redundant. It is not free redundancy: a 0-HP NPC that
/// slipped past the death path kept its `Fighting` state and kept
/// attacking — the playtest symptom where a guard bled to zero by an
/// effect script went on hitting the player for 86 damage while sitting
/// at 0 HP. Gating on the health stat rather than on `ai_state` means the
/// AI cannot act on a target the combat layer already considers finished,
/// even if a future kill path forgets to stamp the state.
///
/// A 0-HP NPC *without* `BSF_DEAD` is an invariant violation, so it warns
/// (a proper corpse carries the bit and is silently skipped, whatever its
/// HEALTH, unless it is Despawning: `npc_ai_despawn` must still remove it).
/// See `docs/architecture/negative-logging-convention.md`.
///
/// The warning is throttled per NPC. Nothing clears the condition — the NPC
/// stays in `all_npc_entity_ids()` at 0 HEALTH — so the natural tick would
/// otherwise repeat it for as long as the zone is up. One row per NPC per
/// [`ZERO_HEALTH_WARN_MIN_INTERVAL`], carrying `suppressed = N` for the
/// skipped ticks in between, keeps the fact and the rate without the volume.
pub(in crate::cell::service) fn npc_is_incapacitated(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    now: Instant,
) -> bool {
    let Some(e) = space_mgr.get_entity(npc_id) else {
        return false;
    };
    if crate::cell::combat::is_dead_state(e.state_field) {
        // A corpse gets no turn, whatever its HEALTH (out-of-band kills leave
        // it positive), except to be removed (ARCHITECT RULING NM-S04a-R1).
        return e.ai_state() != cimmeria_entity::cell_entity::AiState::Despawning;
    }
    let zeroed = e
        .stats
        .get(cimmeria_entity::stats::HEALTH)
        .is_some_and(|s| s.cur <= 0);
    if !zeroed {
        return false;
    }
    let Some(suppressed) = space_mgr.zero_health_npc_log.admit(
        npc_id,
        "zero_health",
        now,
        ZERO_HEALTH_WARN_MIN_INTERVAL,
    ) else {
        return true;
    };
    // Re-borrowed: `admit` above needed `&mut`.
    if let Some(e) = space_mgr.get_entity(npc_id) {
        let names = EntityNames::of(e);
        tracing::warn!(
            target: "npc_ai.tick",
            npc_id,
            npc_name = names.entity_name,
            template_id = names.template_id,
            template_name = names.template_name,
            tag = e.tag.as_deref(),
            ai_state = ?e.ai_state(),
            state_field = e.state_field,
            state_field_names = %cimmeria_wire::state_field::STATE_FLAGS.render(e.state_field),
            suppressed,
            "npc_ai: skipping NPC at 0 HEALTH with no BSF_DEAD — a kill path \
             zeroed health without running abilities::death::resolve_death"
        );
    }
    true
}

/// Minimum gap between two zero-health invariant warnings for one NPC. The
/// AI tick reaches a stuck NPC about every two seconds; a minute is frequent
/// enough to show the condition persisting and rare enough to leave on.
pub(in crate::cell::service) const ZERO_HEALTH_WARN_MIN_INTERVAL: Duration =
    Duration::from_secs(60);

/// NPC AI tick — drives Fighting, Leashing, and hostile Idle NPCs. An
/// Idle NPC is admitted when it is hostile to players (NA13: its
/// aggression override, else the faction reaction — see
/// [`crate::cell::combat::is_hostile_to_players`]), fights NPCs (#1009:
/// [`crate::cell::combat::seeks_npc_targets`]), has a patrol path, or
/// has a wander radius. Hostility is what makes both faction-10 mobs and
/// the `set_aggression` content action trigger combat; see
/// `cimmeria_cell_content::cell::content::executor::world::set_aggression`.
pub async fn npc_ai_tick(
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) {
    use cimmeria_entity::cell_entity::AiState;

    // Snapshot NPC IDs and their AI state so we don't hold a borrow on space_mgr
    // while calling handle_use_ability (which needs &mut SpaceManager).
    let now = Instant::now();
    let mut npc_ids = space_mgr.ai_driven_npc_entity_ids();
    npc_ids.retain(|&eid| !npc_is_incapacitated(space_mgr, eid, now));
    let npc_snapshot: Vec<(u32, AiState, bool, bool, bool)> = npc_ids
        .iter()
        .filter_map(|&eid| {
            space_mgr.get_entity(eid).map(|e| {
                (
                    eid,
                    e.ai_state(),
                    // The same predicate `idle_parked` uses to decide an
                    // Idle NPC will never be ticked, so the two cannot
                    // disagree.
                    super::detectors::idle_parked::idle_is_ticked(e),
                    !e.patrol_path.is_empty(),
                    e.wander_radius > 0.0,
                )
            })
        })
        .filter(|(_, state, idle_ticked, _, _)| {
            // Admit any state that has a per-tick handler. Idle is
            // admitted when the NPC has a patrol path, a wander
            // radius, or is hostile to players, so the tick can promote
            // it into the matching behavior state.
            *state == AiState::Fighting
                || *state == AiState::Leashing
                || *state == AiState::Patrol
                || *state == AiState::Wander
                || *state == AiState::Investigating
                || *state == AiState::Follow
                || *state == AiState::Despawning
                || *state == AiState::Submit
                || *state == AiState::Error
                || (*state == AiState::Idle && *idle_ticked)
        })
        .collect();

    // Detectors over every NPC, admitted or not: the idle-unticked gauge
    // counts the Idle NPCs not admitted here, including an incapacitated one
    // removed by the retain above, and a training dummy in Idle (dummies are
    // not in `ai_driven_npc_entity_ids`).
    let admitted: std::collections::HashSet<u32> =
        npc_snapshot.iter().map(|(id, ..)| *id).collect();
    super::detectors::sweep::before_tick(space_mgr, &admitted, now);

    use tracing::Instrument;

    for (npc_id, snapshot_state, _, has_patrol, has_wander) in npc_snapshot {
        // Re-read the state: an earlier NPC's turn this tick may have changed
        // it. Since NPC-vs-NPC combat (#1009) an NPC is routinely killed, or
        // shot out of Idle, by another NPC's turn in the same pass. Running
        // the snapshot's handler on a corpse took it from Dead to Leashing
        // (its cleared threat list read as "fight over"), and running the Idle
        // handler on an NPC just shot into Fighting could let the patrol
        // fall-through overwrite the fight. A corpse, or an NPC at 0 HEALTH,
        // gets no turn; anything else runs the handler of the state it is in
        // now. (Pets killing mobs in the AI tick had the same hazard.)
        let Some(ai_state) = space_mgr.get_entity(npc_id).map(|e| e.ai_state()) else {
            continue;
        };
        if matches!(ai_state, AiState::Dead | AiState::Spawning)
            || npc_is_incapacitated(space_mgr, npc_id, now)
        {
            continue;
        }
        if ai_state != snapshot_state {
            tracing::debug!(
                target: "npc_ai",
                event = "state_changed_mid_tick",
                npc_id,
                npc_name = space_mgr.entity_label(npc_id),
                from = snapshot_state.label(),
                to = ai_state.label(),
                "NPC AI: state changed by an earlier turn this tick; running the current state"
            );
        }
        // An Idle NPC that is ticked only to look for NPC targets (#1009)
        // has nothing to do while no player watches it: its NPC scan is
        // witness-gated. Skipping the whole turn keeps a zone full of such
        // NPCs (a Praxis garrison nobody is near) as cheap as before #1009.
        // It stays in `admitted`: it is not parked, and the next tick a
        // player arrives it runs.
        if ai_state == AiState::Idle
            && space_mgr
                .get_entity(npc_id)
                .is_some_and(npc_seeks_only_npc_targets)
            && space_mgr.get_witnesses_of(npc_id).is_empty()
        {
            continue;
        }
        // Combat stance: `BSF_InCombat` follows `Fighting`. A Fighting NPC
        // is announced here or at the top of `npc_ai_fight`; an NPC that
        // just left the fight (leash, submit, give-up) gets its clear here.
        super::combat_stance::sync_combat_stance(npc_id, tx, space_mgr).await;
        // `.instrument()` (not `.entered()`) — the handler bodies await,
        // so a thread-local guard would silently fall off across runtime
        // thread switches.
        let space_id = space_mgr.get_entity(npc_id).map(|e| e.space_id.0);
        let ai_span = tracing::debug_span!(
            "npc_ai.decision",
            npc_id,
            ai_state = ?ai_state,
            space_id = space_id.unwrap_or(0),
            // Filled by each handler via Span::current().record(...).
            // The vocab is enumerated in docs/architecture/observability.md
            // §npc_ai.decision_outcome enum — adding a new outcome
            // requires updating that table so SigNoz queries stay
            // stable.
            decision_outcome = tracing::field::Empty,
        );
        super::with_outcome_slot(async {
            // Pets (PT-05): the owner-relative pre-pass runs first. It keeps
            // the pet following its owner, teleports it back when it falls
            // too far behind, applies its stance and mirrors its fight into
            // the owner's combat state. It hands back the state to run this
            // turn, or `None` when it used the turn itself. Any other NPC
            // passes through unchanged.
            let Some(run_state) = super::pet::pre_pass(npc_id, ai_state, tx, space_mgr).await
            else {
                let outcome = super::take_last_outcome();
                log_ai_tick(space_mgr, npc_id, ai_state, outcome, now);
                super::detectors::sweep::after_handler(space_mgr, npc_id, ai_state, outcome, now);
                return;
            };
            match run_state {
                AiState::Fighting => npc_ai_fight(npc_id, tx, space_mgr, events).await,
                AiState::Leashing => npc_ai_leash(npc_id, tx, space_mgr).await,
                AiState::Patrol => npc_ai_patrol(npc_id, tx, space_mgr).await,
                AiState::Wander => npc_ai_wander(npc_id, tx, space_mgr).await,
                AiState::Investigating => npc_ai_investigate(npc_id, tx, space_mgr).await,
                AiState::Follow => npc_ai_follow(npc_id, tx, space_mgr).await,
                AiState::Despawning => npc_ai_despawn(npc_id, tx, space_mgr).await,
                AiState::Submit => npc_ai_submit(npc_id, tx, space_mgr).await,
                AiState::Error => npc_ai_error(npc_id, tx, space_mgr).await,
                AiState::Idle => {
                    // Priority order: proximity aggro > patrol > wander.
                    // A hostile NPC scans first so a guard standing on a
                    // waypoint seeds threat on a passing player rather
                    // than striding past; when nobody qualifies it falls
                    // through, so faction-derived hostility (NA13) does
                    // not freeze a hostile patroller or wanderer. Patrol
                    // beats wander because explicit waypoint authoring is
                    // more intentional than a wander radius.
                    // An NPC that fights NPCs (#1009) scans too, for NPC
                    // targets only when it is not hostile to players.
                    let scans = space_mgr.get_entity(npc_id).is_some_and(|e| {
                        crate::cell::combat::is_hostile_to_players(e)
                            || crate::cell::combat::seeks_npc_targets(e)
                    });
                    let engaged = scans && npc_ai_idle_auto_aggro(npc_id, tx, space_mgr).await;
                    // Engaged means Fighting now; the next tick runs it.
                    if !engaged && has_patrol {
                        super::set_ai_state(
                            space_mgr,
                            npc_id,
                            AiState::Patrol,
                            super::AiTransitionReason::PatrolStart,
                        );
                        npc_ai_patrol(npc_id, tx, space_mgr).await;
                    } else if !engaged && has_wander {
                        super::set_ai_state(
                            space_mgr,
                            npc_id,
                            AiState::Wander,
                            super::AiTransitionReason::WanderStart,
                        );
                        npc_ai_wander(npc_id, tx, space_mgr).await;
                    }
                }
                AiState::Dead | AiState::Spawning => {
                    // Excluded by the snapshot filter above. Listing
                    // them explicitly keeps the match exhaustive so a
                    // new `AiState` variant lands as a compile error
                    // here rather than a silent admit / no-op.
                }
            }
            let outcome = super::take_last_outcome();
            log_ai_tick(space_mgr, npc_id, ai_state, outcome, now);
            super::detectors::sweep::after_handler(space_mgr, npc_id, ai_state, outcome, now);
        })
        .instrument(ai_span)
        .await;
    }
}

/// Whether an Idle NPC is admitted to the AI tick *only* because it fights
/// NPCs (#1009): not a pet, not hostile to players, no patrol route, no wander
/// radius, and [`crate::cell::combat::seeks_npc_targets`]. Such an NPC's only
/// Idle work is the witness-gated NPC scan.
fn npc_seeks_only_npc_targets(e: &cimmeria_entity::cell_entity::CellEntity) -> bool {
    !e.extensions
        .contains::<cimmeria_entity::cell_entity::PetState>()
        && !crate::cell::combat::is_hostile_to_players(e)
        && e.patrol_path.is_empty()
        && e.wander_radius <= 0.0
        && crate::cell::combat::seeks_npc_targets(e)
}

/// Retry sweep — runs every AoI tick (100ms) from
/// `cell/service/message_loop.rs`. Iterates NPCs whose `ai_retry_at`
/// deadline has passed and runs `npc_ai_fight` on each, clearing the
/// retry slot afterward. Lets a launch-failure-driven re-attempt land
/// in 500-600ms instead of waiting for the 2-second natural-cadence
/// tick — see `AI_LAUNCH_FAILURE_RETRY_DELAY`.
///
/// The natural-cadence tick (`npc_ai_tick`, every 20th AoI tick)
/// continues to drive Idle-auto-aggro, Leashing, and the baseline
/// Fighting pass for NPCs without a pending retry — this sweep ONLY
/// services the retry path. Keeping the two functions separate avoids
/// changing the per-AoI-tick cost for healthy NPCs.
///
/// # Iteration cost
///
/// Iterates `space_mgr.pending_ai_retries` (a `HashSet<u32>` of NPCs
/// with a scheduled retry) rather than scanning every NPC in every
/// space. The set is maintained by `npc_ai_fight` on schedule and
/// cleared here on consume, so the per-AoI-tick cost is
/// `O(pending)` — typically 0 for a healthy server, bounded by the
/// number of NPCs that just lost a target mid-launch. A prior
/// implementation walked `all_npc_entity_ids()` every tick and was
/// `O(total NPCs)`; that's the cost this set avoids.
///
/// # Filter discipline
///
/// The set is a "candidates for fast-retry" pointer set, not the
/// source of truth — entries can become stale if an NPC is destroyed
/// or transitions out of `Fighting` while a retry is pending. The
/// double-check filter below combines `ai_retry_at.is_some_and(|t|
/// t <= now)` with `ai_state == Fighting` and handles stale cases by
/// skipping them and removing the entry, so the set self-heals.
pub async fn npc_ai_retry_sweep(
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) {
    use cimmeria_entity::cell_entity::AiState;

    if space_mgr.pending_ai_retries.is_empty() {
        return;
    }

    let now = std::time::Instant::now();
    // Snapshot the candidate set so the entity-mut + npc_ai_fight calls
    // below can borrow `space_mgr` mutably without aliasing the set.
    let candidates: Vec<u32> = space_mgr.pending_ai_retries.iter().copied().collect();

    let mut to_remove: Vec<u32> = Vec::new();
    let mut to_run: Vec<u32> = Vec::new();
    for npc_id in candidates {
        if npc_is_incapacitated(space_mgr, npc_id, now) {
            // At or below zero HEALTH — the retry slot is meaningless and
            // the corpse must not get a fast-retry swing in. Drop it.
            to_remove.push(npc_id);
            continue;
        }
        let Some(e) = space_mgr.get_entity(npc_id) else {
            // NPC was destroyed mid-flight — drop the stale set entry.
            to_remove.push(npc_id);
            continue;
        };
        let deadline_due = e.ai_retry_at.is_some_and(|t| t <= now);
        let fighting = e.ai_state() == AiState::Fighting;
        if !fighting {
            // State-transitioned out of Fighting (Idle / Leashing /
            // Dead) — the natural-cadence tick handles those states
            // and the retry slot is meaningless. Drop the entry.
            to_remove.push(npc_id);
            continue;
        }
        if !deadline_due {
            // Set member but deadline still in the future — leave
            // alone, the next sweep tick will pick it up.
            continue;
        }
        to_run.push(npc_id);
    }

    for npc_id in to_remove {
        space_mgr.pending_ai_retries.remove(&npc_id);
    }

    run_due_retries(to_run, tx, space_mgr, events).await;
}

/// Run the fight pass for each id the sweep selected. `to_run` is a snapshot,
/// and an earlier fighter in the same sweep may have killed (or leashed) a
/// later one (NM-A10c): a corpse run through `npc_ai_fight` finds its threat
/// list empty and leashes from Dead (`threat_empty`), so each id is re-checked
/// for `Fighting` before it runs.
pub(super) async fn run_due_retries(
    to_run: Vec<u32>,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) {
    use cimmeria_entity::cell_entity::AiState;

    for npc_id in to_run {
        let fighting = space_mgr
            .get_entity(npc_id)
            .is_some_and(|e| e.ai_state() == AiState::Fighting);
        // Clear the retry slot BEFORE running the fight pass, so a
        // failure inside the pass can set a fresh deadline without
        // racing this sweep's iteration. Same idempotence rationale
        // for the set; `npc_ai_fight`'s failure path will re-insert
        // if it schedules a new retry.
        if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
            npc.ai_retry_at = None;
        }
        space_mgr.pending_ai_retries.remove(&npc_id);
        if fighting {
            npc_ai_fight(npc_id, tx, space_mgr, events).await;
        }
    }
}

/// How often an Idle NPC nobody can see writes its tick row (NA24, UAT-1 E).
pub(in crate::cell::service) const IDLE_UNWITNESSED_TICK_SAMPLE: Duration = Duration::from_secs(60);

/// How often an unwitnessed NPC writes each of its leg rows (patrol and wander
/// arrivals and waypoints, ok path requests), per row kind (TG-NPC-09).
pub(in crate::cell::service) const UNWITNESSED_LEG_SAMPLE: Duration = Duration::from_secs(60);

/// Gate for one leg row of an NPC. `Some(None)`: a witnessed NPC writes every
/// row, with no `suppressed`. `Some(Some(n))`: an unwitnessed NPC writes one row
/// per [`UNWITNESSED_LEG_SAMPLE`] for this `kind`, and `n` rows were skipped since
/// the last one. `None`: skip this row. Only the rows that describe where an NPC
/// walks go through here; failures are never sampled.
pub(in crate::cell::service) fn admit_leg_row(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    kind: &'static str,
) -> Option<Option<u32>> {
    if space_mgr.has_witness(npc_id) {
        return Some(None);
    }
    space_mgr
        .npc_detectors
        .admit_sample(npc_id, kind, Instant::now(), UNWITNESSED_LEG_SAMPLE)
        .map(Some)
}

/// Whether this tick's row is written, and how many of this NPC's rows were
/// skipped since the last one. Every tick of a witnessed NPC, or of one whose
/// state changed, is written (`suppressed = 0`); an Idle, Patrol or Wander NPC
/// that stayed in its state and is in no player's AoI writes one row per
/// [`IDLE_UNWITNESSED_TICK_SAMPLE`] (TG-NPC-01).
///
/// Since NA13 every hostile Idle NPC is ticked every 2 s, so an empty server
/// wrote ~14 `npc_ai.tick` rows a second describing guards standing still in
/// rooms nobody was in. The rows that describe a decision -- any state change,
/// anything a player can see -- are untouched.
fn admit_ai_tick_row(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    state_before: cimmeria_entity::cell_entity::AiState,
    now: Instant,
) -> Option<u32> {
    use cimmeria_entity::cell_entity::AiState;
    let quiet_state = matches!(
        state_before,
        AiState::Idle | AiState::Patrol | AiState::Wander
    );
    let unchanged = quiet_state
        && space_mgr
            .get_entity(npc_id)
            .is_some_and(|e| e.ai_state() == state_before);
    if !unchanged || !space_mgr.get_witnesses_of(npc_id).is_empty() {
        return Some(0);
    }
    space_mgr.npc_detectors.admit_sample(
        npc_id,
        "idle_unwitnessed_tick",
        now,
        IDLE_UNWITNESSED_TICK_SAMPLE,
    )
}

/// One row per ticked NPC per AI tick, emitted AFTER its handler ran, with no
/// silent paths: where the NPC is, where it is going, which way it faces (and
/// the byte clients are sent), and what it is fighting or following. An empty
/// `decision_outcome` means the handler returned without declaring one --
/// itself worth seeing. Unchanged Idle, Patrol and Wander NPCs that nobody
/// witnesses are sampled ([`admit_ai_tick_row`]); `suppressed` counts the rows
/// skipped.
fn log_ai_tick(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    state_before: cimmeria_entity::cell_entity::AiState,
    outcome: &'static str,
    now: Instant,
) {
    let Some(suppressed) = admit_ai_tick_row(space_mgr, npc_id, state_before, now) else {
        return;
    };
    let space_mgr: &SpaceManager = space_mgr;
    let Some(e) = space_mgr.get_entity(npc_id) else {
        return;
    };
    let (target_id, threat) = e
        .threat_list
        .iter()
        .max_by(|a, b| a.1.total_cmp(b.1))
        .map_or((e.follow_target_id.unwrap_or(0), 0.0), |(id, v)| (*id, *v));
    let target = space_mgr.get_entity(target_id).map(|t| t.position);
    let dest = e.nav_path.back().copied();
    let next = e.nav_path.front().copied();
    let [vx, vy, vz] = e.velocity;
    let los = target.map(|_| space_mgr.npc_line_of_sight(npc_id, target_id));
    // The sampler above admits every tick of a fighting, leashing or
    // witnessed NPC, so the row's own level gates the name lookup. Not
    // earlier: the line-of-sight query feeds the `npc_ai.los` detector's
    // sampler and rows, which must not depend on this row's level.
    if !tracing::enabled!(target: "npc_ai.tick", tracing::Level::DEBUG) {
        return;
    }
    let world = super::world_label(space_mgr, npc_id);
    let names = EntityNames::of(e);
    tracing::debug!(
        target: "npc_ai.tick",
        npc_id,
        npc_name = names.entity_name,
        template_id = names.template_id,
        template_name = names.template_name,
        tag = e.tag.as_deref(),
        world = %world,
        space_id = e.space_id.0,
        state_before = ?state_before,
        ai_state = ?e.ai_state(),
        decision_outcome = outcome,
        x = e.position.x,
        y = e.position.y,
        z = e.position.z,
        yaw_rad = e.direction.y,
        yaw_byte = crate::mercury::aoi::pack_angle(e.direction.y),
        last_movement_type = ?e.last_movement_type,
        // The velocity every witness is sent this tick. The client animates
        // NPC movement from velocity alone, so non-zero here with an empty
        // path is an NPC running in place.
        vx,
        vy,
        vz,
        nav_path_len = e.nav_path.len(),
        next_wp = ?next.map(|p| [p.x, p.y, p.z]),
        dest = ?dest.map(|p| [p.x, p.y, p.z]),
        dist_to_dest = ?dest.map(|p| p.distance_to(&e.position)),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        threat,
        threat_count = e.threat_list.len(),
        target_pos = ?target.map(|p| [p.x, p.y, p.z]),
        dist_to_target = ?target.map(|p| p.distance_to(&e.position)),
        // Three-state (`clear`, `blocked`, `unknown_off_mesh`): the AI treats
        // unknown as clear, but a row that says so hides an off-mesh NPC.
        los = los.map(|s| super::aggro_acquired::los_label(s.los)),
        // Which attack rule applied to that verdict (NA16, D-NA11). A
        // stationary NPC fires across a same-floor navmesh `blocked`
        // (`stationary_relaxed`), so `los=blocked` alone does not mean it
        // held fire.
        los_policy = los.map(|l| {
            space_mgr
                .attack_los_policy(npc_id, target_id, e.is_stationary || e.is_rooted_body(), l)
                .label()
        }),
        follow_target_id = e.follow_target_id,
        follow_target_name = e.follow_target_id.and_then(|f| space_mgr.entity_label(f)),
        npc_to_spawn = ?e.spawn_position.map(|p| p.distance_to(&e.position)),
        move_speed = e.move_speed,
        navmesh_loaded = space_mgr.space_has_navmesh(npc_id),
        suppressed,
        "NPC AI tick"
    );
}
