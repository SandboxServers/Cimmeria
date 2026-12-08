//! Fighting state: attack the top-threat target (with cover routing,
//! range/LOS gating, and min-range backup) or transition to Leashing.
//! The Idle auto-aggro seed that promotes an aggressive idle NPC into
//! combat lives in [`super::idle_aggro`].

use std::time::{Duration, Instant};

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::{EntityNames, SpaceManager};

use super::ability_select::{ability_ranges, choose_npc_ability_within_reach};
use super::fight_target::{select_target, Engagement};
use super::leash::policy as leash_policy;

/// Minimum gap between two `attack_not_fired` WARNs for one NPC. A retry
/// burst logs one row, then a `suppressed` count of the rows it swallowed.
const ATTACK_NOT_FIRED_WARN_INTERVAL: Duration = Duration::from_secs(15);

/// WARN that an attack tick fired no ability, at most once per NPC per
/// [`ATTACK_NOT_FIRED_WARN_INTERVAL`]. The caller schedules the retry
/// whether or not this row is emitted.
fn warn_attack_not_fired(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    target_id: u32,
    ability_id: i32,
    distance: f32,
    now: Instant,
) {
    let Some(suppressed) = space_mgr.npc_detectors.admit_warn(
        npc_id,
        "attack_not_fired",
        now,
        ATTACK_NOT_FIRED_WARN_INTERVAL,
    ) else {
        return;
    };
    let names = space_mgr.get_entity(npc_id).map(EntityNames::of);
    tracing::warn!(
        target: "npc_ai",
        event = "attack_not_fired",
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        template_id = names.as_ref().and_then(|n| n.template_id),
        template_name = names.as_ref().and_then(|n| n.template_name),
        world = %super::world_label(space_mgr, npc_id),
        space_id = space_mgr.get_entity_space_id(npc_id),
        target = target_id,
        target_name = space_mgr.entity_label(target_id),
        ability_id,
        ability_name = cimmeria_names::book().ability(ability_id),
        distance,
        reason = "handle_use_ability_returned_false",
        suppressed,
        "NPC AI: attack tick produced no ability fire -- mob may appear stuck"
    );
}

/// NPC fighting behavior: attack top-threat target or leash if too far from spawn.
pub(super) async fn npc_ai_fight(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
    events: &dyn crate::cell::content_events::ContentEvents,
) {
    use crate::cell::combat;
    use cimmeria_entity::cell_entity::MobMovementType;

    // Draw before the first shot: the stance reaches every witness ahead of
    // the Ability_End `onSequence` on the same reliable channel. This pass
    // is also the fast-retry sweep's entry, which never passes the tick's
    // own sync.
    super::combat_stance::sync_combat_stance(npc_id, tx, space_mgr).await;
    super::titan::tick_phase(npc_id, tx, space_mgr).await;
    super::titan::tick_tasker(npc_id, space_mgr);

    // Record CombatAdvance in the movement-type cache. Nothing goes on the
    // wire: the client has no movement-type receiver (NA10, see
    // `broadcast_movement_type`).
    crate::cell::abilities::broadcast_movement_type(
        npc_id,
        Some(MobMovementType::CombatAdvance),
        tx,
        space_mgr,
    )
    .await;

    // Who to fight, or why to stop (target-selection seam, NA12). A dead,
    // vanished or lost target is pruned there, with its combat state drained;
    // an empty list starts the walk home.
    let Some(Engagement {
        target_id,
        target_pos,
        spawn_pos,
        npc_pos,
        is_stationary,
        use_cover,
        leash_distance,
    }) = select_target(npc_id, tx, space_mgr).await
    else {
        return;
    };

    // Stunned or knocked down (`BSF_MovementLock`, held by a timed-effect
    // entry, ability mechanics AB-09a): no launch, no step, no leash walk
    // until the lock clears. The target list above still prunes, so the
    // fight resumes on a live target. The movement tick freezes any path
    // already in progress.
    if space_mgr
        .get_entity(npc_id)
        .is_some_and(|e| e.has_state_flag(crate::cell::combat::BSF_MOVEMENT_LOCK))
    {
        super::note_outcome("stunned");
        tracing::debug!(
            target: "npc_ai",
            event = "decision",
            decision_outcome = "stunned",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_id,
            target_name = space_mgr.entity_label(target_id),
            "NPC AI: movement locked (stun or knockdown), holding"
        );
        return;
    }

    // Hard leash: the NPC itself is beyond the hysteresis band around its
    // spawn, or too far above or below it. Measured on the NPC, never on the
    // target (audit S3): a player 49.9 u from spawn no longer leashes an NPC
    // standing at its spawn.
    if let Some(spawn) = spawn_pos {
        if let Some(trigger) =
            leash_policy::leash_trigger(&npc_pos, &spawn, &target_pos, leash_distance, false)
        {
            let at = super::leash::LeashOutAt {
                spawn,
                npc_pos,
                target_pos,
                leash_distance,
            };
            super::leash::leash_out(npc_id, target_id, trigger, at, tx, space_mgr).await;
            return;
        }
    }

    // Mid-cast (AT-10): the ability it launched is still in its warmup.
    // Hold still and let the warmup tick fire it; a launch now would only
    // be refused as busy, and moving would interrupt the cast.
    if crate::cell::abilities::is_casting(space_mgr, npc_id) {
        super::note_outcome("casting");
        tracing::debug!(
            target: "npc_ai",
            event = "decision",
            decision_outcome = "casting",
            npc_id,
            npc_name = space_mgr.entity_label(npc_id),
            target_id,
            target_name = space_mgr.entity_label(target_id),
            "NPC AI: ability warming up, holding"
        );
        return;
    }

    // Distance is needed before the pick, not after: since H09 an ability
    // set can hold both a ranged and a melee auto-attack, and which of the
    // two is usable depends on how far away the target is.
    let dist_to_target = npc_pos.distance_to(&target_pos);

    // Pick the ability up front so the range check can gate on the
    // ability's own `min_range` / `max_range` instead of a flat
    // server-wide constant. `choose_npc_ability_within_reach` returns:
    //   - `Some(id)` for the lowest-id off-cooldown ability that can be
    //     used at `dist_to_target` — a melee ability only inside
    //     the NPC's melee reach, so a staff or ribbon swing is never played at
    //     a target the NPC cannot touch.
    //   - `Some(id)` for the lowest-id off-cooldown ability regardless of
    //     reach when none is in reach and no ranged ability reaches the
    //     target, so the out-of-range arm below can walk the NPC in (or
    //     hold it, if stationary). While a ranged ability that reaches the
    //     target is cooling, `None` instead (D-NY3, tactical_range.rs): the
    //     NPC holds its band.
    //   - `None` when the NPC has no known abilities (D-NC1, NC-30: no
    //     592 fallback; the NPC idles and warns).
    //   - `None` when every known ability is cooling, or a Jaffa waits for melee (D-NM89).
    //
    // In the `None` case we keep the range/LOS logic running against the
    // server-wide fallback so the NPC still walks toward / tracks the
    // target while waiting for an off-cooldown ability — same effective
    // behavior as the pre-issue-329 flat-30.0 code path.
    let chosen_ability = choose_npc_ability_within_reach(
        npc_id,
        space_mgr,
        dist_to_target,
        combat::NPC_ATTACK_RANGE,
    );
    let (max_range, min_range) =
        ability_ranges(npc_id, chosen_ability, space_mgr, combat::NPC_ATTACK_RANGE);

    // Range check: don't attack until target is within the chosen
    // ability's `max_range` (or `NPC_ATTACK_RANGE` if the def is missing
    // or carries the `0` sentinel meaning "use server default", or
    // the NPC's melee reach if the ability is melee). Pinned
    // Previously: prior code used the flat constant and ignored
    // per-ability `max_range`, which produced "NPC walks into firing
    // distance but stands there" for any ability with `max_range < 30`
    // (e.g., a grenade at `max_range = 15`).
    let in_range = dist_to_target <= max_range;
    // Cover (NA22). Cover is a firing position: an NPC that uses cover
    // holds the slot it spawned at or reached, walks to a free slot that
    // reaches its target (the walk is routed by `chase::cover_slot`), and
    // fires from the slot once there. It runs whether or not the target is
    // in range (audit C3). Reservation state is owned by the cover module;
    // release on death / leash / surrender goes through
    // `cover::release_npc_cover`.
    let melee_only = super::ability_select::npc_is_melee_only(npc_id, space_mgr);
    let ranged_only = super::ability_select::npc_is_ranged_only(npc_id, space_mgr);
    let route = super::fight_cover::route_via_cover(
        super::fight_cover::CoverStep {
            npc_id,
            target_id,
            npc_pos,
            world_id: space_mgr.get_entity_world_id(npc_id),
            target_pos,
            in_range,
            attack_range: max_range,
            use_cover,
            is_stationary,
            melee_only,
            ranged_only,
        },
        tx,
        space_mgr,
        events,
    )
    .await;
    // Standing at its slot the NPC fires over the cover and does not chase.
    // The cover step only holds a slot while the target is in range, so
    // `in_cover` implies `in_range`. Walking to its slot, a ranged NPC fires
    // only when facing its target (D-NM7); otherwise it launches nothing.
    let walking = route == super::fight_cover::CoverRoute::ToSlot;
    let in_cover = route == super::fight_cover::CoverRoute::InSlot;
    let nav_target_pos = target_pos;

    // A stationary NPC does not treat a same-storey navmesh `Blocked` as a
    // wall: the mesh cannot see over a desk and the NPC cannot walk around
    // one (NA16 / audit S11). A mobile NPC keeps the strict verdict and
    // paths toward its target instead. An NPC at its cover slot looks from
    // the slot's peek point past the prop (the prop is a hole in the mesh, so
    // its own ray reads as blocked by construction), strictly from there, so
    // a wall past the cover still stops the shot (`AttackLosPolicy::CoverPeek`,
    // NA23, D-NA12). Computed after the cover step, which may have just
    // walked it onto its slot.
    let has_los = space_mgr.attack_line_of_sight(npc_id, target_id, is_stationary);
    if walking
        && !(ranged_only
            && in_range
            && has_los
            && chosen_ability.is_some()
            && super::facing_gate::faces_target(space_mgr, npc_id, target_id))
    {
        return;
    }
    // In cover with no line from the peek point (a wall past the cover, or a
    // slot with no peek point): hold fire, then give the slot up (NA23).
    let in_cover = if in_cover && !has_los {
        match super::fight_cover::blind_in_slot(
            space_mgr,
            npc_id,
            target_id,
            std::time::Instant::now(),
        ) {
            super::fight_cover::BlindInSlot::Hold => {
                face_target(space_mgr, npc_id, npc_pos, target_pos);
                return;
            }
            super::fight_cover::BlindInSlot::Released => false,
        }
    } else {
        if in_cover {
            super::fight_cover::clear_blind(space_mgr, npc_id);
        }
        in_cover
    };

    // Out of range OR occluded — keep pathfinding so the NPC can reposition
    // to regain line of sight. Treating "in range but blocked" as a stop
    // condition would freeze the NPC behind walls/corners; making it a repath
    // condition lets the AI walk around the obstruction.
    //
    // Stationary NPCs (turrets, fixed defenders) skip pathfinding entirely:
    // they hold position and only fire when the target enters range + LOS.
    // A pinned NPC never leaves its spawn, so the NPC-distance leash never
    // fires for it; it disengages when its target is lost instead (dead,
    // gone, or out of its AoI for the grace period, see `fight_target`).
    if !in_cover && (!in_range || !has_los) {
        if is_stationary {
            // Stationary NPC out of range OR with no LoS — silently
            // skipped pre-fix. Emit a structured info log so this
            // branch is observable in SigNoz without code spelunking.
            // The Ambernol drone (template 4, ability_set 2 / Energy
            // Shock) sat in this branch for 54 s of aggro on every
            // tick because the navmesh raycast fail-closed on
            // off-mesh flyer positions — and no log line surfaced
            // it. Same pattern that the existing `no_path` log
            // catches for non-stationary NPCs.
            //
            // Turn toward the target even while holding fire. A pinned
            // NPC never gets a nav path, so the movement tick never
            // writes its yaw; without this a sentry being shot from out
            // of range (or across a navmesh gap that reads as no LoS)
            // keeps its authored heading and stands with its back to the
            // attacker. Harset seeds thirteen stationary sentries.
            face_target(space_mgr, npc_id, npc_pos, target_pos);
            super::note_outcome("stationary_holds");
            tracing::info!(
                target: "npc_ai",
                event = "decision",
                decision_outcome = "stationary_holds",
                npc_id,
                npc_name = space_mgr.entity_label(npc_id),
                target_id,
                target_name = space_mgr.entity_label(target_id),
                in_range,
                has_los,
                dist_to_target,
                max_range,
                "NPC AI: stationary mob holding fire (out of range or no LoS) — \
                 verify position is on the navmesh and target is reachable"
            );
            return;
        }
        // Soft leash (hysteresis band): about to chase, already past the
        // leash radius, and the target is further from home than the NPC.
        // Inside the band an NPC that can hit its target keeps fighting;
        // only a chase that would drag it further out gives up.
        if let Some(spawn) = spawn_pos {
            if let Some(trigger) =
                leash_policy::leash_trigger(&npc_pos, &spawn, &target_pos, leash_distance, true)
            {
                let at = super::leash::LeashOutAt {
                    spawn,
                    npc_pos,
                    target_pos,
                    leash_distance,
                };
                super::leash::leash_out(npc_id, target_id, trigger, at, tx, space_mgr).await;
                return;
            }
        }
        // Route toward the target, pulled up short of it; hold at the end of
        // a route that cannot reach it; recover an off-mesh start or target
        // (NA15, see `chase`).
        super::chase::chase(
            super::chase::ChaseStep {
                npc_id,
                target_id,
                npc_pos,
                target_pos,
                nav_target_pos,
                stop_distance: super::melee_reach::chase_stop_m(
                    space_mgr, npc_id, min_range, max_range,
                ),
                in_range,
                has_los,
                dist_to_target,
            },
            tx,
            space_mgr,
        )
        .await;
        return;
    }

    // Ranged step-back (NA32, D-NA15): a ranged NPC whose target is inside
    // its comfort range, `max(min_range, 2 u)`, walks back across the
    // navmesh to 3 u past it, at most once every 3 s. Inside a hard
    // `min_range` the ability would refuse to fire, so during the cooldown
    // (or with its back to a wall) the NPC holds instead. See `step_back`.
    //
    // Stationary NPCs are pinned by design: a sniper turret with a
    // min-range gap just won't fire on a close target. An NPC in cover
    // holds its slot (NA22); a flanked one has given it up already.
    if !is_stationary && !in_cover && !walking {
        let step = super::step_back::step_back(
            space_mgr,
            super::step_back::StepBackStep {
                npc_id,
                target_id,
                npc_pos,
                target_pos,
                dist_to_target,
                min_range,
                ranged_only,
                ability_id: chosen_ability,
            },
            std::time::Instant::now(),
        );
        match step {
            super::step_back::StepBackOutcome::Stepped => return,
            super::step_back::StepBackOutcome::Hold => {
                face_target(space_mgr, npc_id, npc_pos, target_pos);
                return;
            }
            super::step_back::StepBackOutcome::Fire => {}
        }
    }

    // NPC separation (NM-B12, D-NM31; RECONSTRUCTED): a mobile NPC in reach
    // that stands inside another NPC's body or its target's takes one short
    // step round the target, at most once every 3 s. See `separation`.
    if !is_stationary
        && !in_cover
        && !walking
        && super::separation::make_room(
            space_mgr,
            super::separation::MakeRoomStep {
                npc_id,
                target_id,
                npc_pos,
                target_pos,
                dist_to_target,
                max_range,
            },
            std::time::Instant::now(),
        )
    {
        return;
    }

    // In range, LOS confirmed, and not too close — stop moving and attack.
    //
    // Stopping zeroes velocity as well as clearing the path. Clearing only
    // the path left velocity at the chase speed, and the AoI tick kept
    // telling every witness the NPC was moving, so it ran in place (NA10,
    // audit S1).
    //
    // Face the target too. `direction` was only ever written by the movement
    // tick, which skips path-less NPCs -- and this branch clears the path --
    // so an attacker's yaw froze the moment it stopped while the player
    // strafed around it. Done before the ability check so a mob waiting on a
    // cooldown still tracks its target. No extra wire traffic: the AoI tick
    // already sends direction with every position update.
    if !walking {
        super::stop_npc_movement(space_mgr, npc_id, super::StopReason::AttackInPlace);
        face_target(space_mgr, npc_id, npc_pos, target_pos);
    }
    // It can hit its target: whatever chase came before, the target is not
    // unreachable (NA15).
    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        npc.leash.clear_chase();
    }

    // `chosen_ability` may still be `None` here when every known ability
    // is on cooldown — hold fire and let the next tick re-evaluate.
    let chosen_ability = match chosen_ability {
        Some(id) => id,
        None => {
            let melee_wait = super::melee_wait::hold_for_melee_swing(
                npc_id,
                space_mgr,
                dist_to_target,
                combat::NPC_ATTACK_RANGE,
            );
            let (outcome, message) = if melee_wait {
                (
                    "melee_wait",
                    "NPC AI: Jaffa in melee reach, waiting for its melee swing (D-NM89)",
                )
            } else {
                (
                    "no_ability",
                    "NPC AI: no usable ability (all cooling or needs-ammo), holding fire",
                )
            };
            super::note_outcome(outcome);
            tracing::debug!(
                target: "npc_ai",
                event = "decision",
                decision_outcome = outcome,
                npc_id,
                npc_name = space_mgr.entity_label(npc_id),
                target_id,
                target_name = space_mgr.entity_label(target_id),
                dist_to_target,
                "{}",
                message
            );
            return;
        }
    };
    // Aim gate (NM-A10): wait, turning, until the NPC faces its target.
    if !walking && super::facing_gate::defers_now(space_mgr, npc_id, target_id, chosen_ability) {
        return;
    }

    let outcome = if walking {
        "attack_while_walking"
    } else {
        "attack_in_place"
    };
    super::note_outcome(outcome);
    tracing::debug!(
        target: "npc_ai",
        event = "decision",
        decision_outcome = outcome,
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        target_id,
        target_name = space_mgr.entity_label(target_id),
        ability_id = chosen_ability,
        ability_name = cimmeria_names::book().ability(chosen_ability),
        dist_to_target,
        max_range,
        min_range,
        in_cover,
        "NPC AI: attacking top threat target"
    );
    // A pet's kills credit its owner's missions (pets PT-06), so a pet
    // fires through the kill-credit wrapper. A plain mob keeps the bare
    // call: it credits nobody, and the wrapper's health-below drain stays
    // on the player-driven paths.
    let fired = if space_mgr.credit_recipient_quiet(npc_id).is_some() {
        crate::cell::abilities::handle_use_ability_with_kill_credit(
            npc_id,
            chosen_ability,
            target_id as i32,
            events,
            tx,
            space_mgr,
        )
        .await
    } else {
        // A plain NPC credits no player, so an owned target's quest credit
        // for its death is fired here (N2).
        let target_was_alive = space_mgr.get_entity(target_id).is_some_and(|t| {
            t.stats
                .get(cimmeria_entity::stats::HEALTH)
                .is_some_and(|s| s.cur > 0)
        });
        let fired = crate::cell::abilities::handle_use_ability(
            npc_id,
            chosen_ability,
            target_id as i32,
            tx,
            space_mgr,
        )
        .await;
        crate::cell::abilities::owned_plain_npc_kill(
            target_id,
            target_was_alive,
            events,
            tx,
            space_mgr,
        )
        .await;
        fired
    };
    if fired {
        super::cast_schedule::schedule_next_cast(space_mgr, npc_id, std::time::Instant::now());
        super::titan::on_npc_cast(npc_id, chosen_ability, target_id, tx, space_mgr).await;
    }
    if !fired {
        // handle_use_ability returns false when the
        // pre-consume guard rejected the call (entity missing/dead, no
        // ability, on cooldown, reload in flight, no ammo, or
        // out-of-range). For NPC AI ticks this is normally a cooldown
        // race against the pick logic; warn! so player-visible "mob
        // standing still" can be diagnosed without attaching a profiler.
        warn_attack_not_fired(
            space_mgr,
            npc_id,
            target_id,
            chosen_ability,
            dist_to_target,
            std::time::Instant::now(),
        );

        // Schedule a 500ms retry so the NPC doesn't sit visibly idle
        // until the natural 2-second AI tick — mirrors the
        // `Atrea.addTimer(t + 0.5, doAiAction)` pattern in
        // `python/cell/SGWMob.py`. The retry sweep
        // (`npc_ai_retry_sweep`) runs every AoI tick (100ms) and
        // consumes any `ai_retry_at <= now`, so the worst-case
        // observable retry latency is one AoI tick (~100ms) above the
        // 500ms deadline.
        if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
            npc.ai_retry_at = Some(std::time::Instant::now() + AI_LAUNCH_FAILURE_RETRY_DELAY);
        }
        // Mirror into the SpaceManager-level pending set so the sweep
        // can iterate `O(pending)` instead of `O(total NPCs)`. Borrow
        // sequencing matters: the entity-mut block above ends before
        // we re-borrow `space_mgr` for the set.
        space_mgr.pending_ai_retries.insert(npc_id);
    }
}

/// Delay before re-running `npc_ai_fight` after a `handle_use_ability`
/// launch failure. Pinned at 500ms per the Python fork's
/// `Atrea.addTimer(Atrea.getGameTime() + 0.5, lambda: self.doAiAction())`
/// call at [`deprecated/python/cell/SGWMob.py:287`]. The fork is the
/// closest behavioral reference we have for the original Stargate
/// Worlds AI cadence; treat the 0.5s as canon until a Ghidra trace of
/// the C++ AI tick says otherwise. The retry sweep tick is
/// 100ms granular, so the actual latency lands in `[500, 600)` ms.
const AI_LAUNCH_FAILURE_RETRY_DELAY: std::time::Duration = std::time::Duration::from_millis(500);

/// Point `npc_id`'s yaw at `target_pos`. `direction` is `[pitch, yaw, roll]`
/// in radians and yaw is `atan2(dx, dz)` (0 = +Z), the same convention the
/// movement tick writes. A target directly above or below (coincident in
/// XZ) has no bearing, so the current yaw is kept rather than snapped to 0.
/// No wire traffic of its own: the AoI tick sends direction with every
/// position update.
///
/// `pub(super)` so the surrender path in [`super::lifecycle`] can reuse
/// it: an NPC that disengages must end up facing the player it gave up
/// to, and that is the same geometry with a different trigger.
pub(super) fn face_target(
    space_mgr: &mut SpaceManager,
    npc_id: u32,
    npc_pos: cimmeria_common::Vector3,
    target_pos: cimmeria_common::Vector3,
) {
    let (dx, dz) = (target_pos.x - npc_pos.x, target_pos.z - npc_pos.z);
    if dx * dx + dz * dz < f32::EPSILON {
        return;
    }
    if let Some(npc) = space_mgr.get_entity_mut(npc_id) {
        super::turn_rate::turn_toward(npc, dx.atan2(dz));
    }
}

#[cfg(test)]
mod tests {
    use super::{warn_attack_not_fired, Duration, Instant};
    use crate::cell::space_manager::SpaceManager;
    use crate::test_support::{Captured, LogCapture, LogCaptureGuard};

    fn mgr() -> SpaceManager {
        let mut mgr = SpaceManager::new(1);
        let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" Instanced="false" MinX="0" MaxX="100" MinY="0" MaxY="100" /></Spaces>"#;
        let cxml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#;
        mgr.parse_spaces_xml(xml).unwrap();
        mgr.create_startup_spaces(cxml).unwrap();
        for id in [100, 101] {
            mgr.spawn_npc(id, "Agnos", [13.0, 0.0, 14.0], [0.0; 3])
                .unwrap();
        }
        mgr
    }

    fn attack_rows(logs: &LogCaptureGuard) -> Vec<Captured> {
        logs.all()
            .into_iter()
            .filter(|c| {
                c.fields
                    .get("event")
                    .is_some_and(|v| v == "attack_not_fired")
            })
            .collect()
    }

    /// Three fast retries for one NPC emit one WARN; the next row after the
    /// 15 s window carries `suppressed = 2`. A second NPC's first row is not
    /// swallowed by the first NPC's window. Fails if the `admit_warn` gate
    /// is removed from `warn_attack_not_fired`.
    #[test]
    fn retry_burst_warns_once_and_a_second_npc_is_not_swallowed() {
        let mut mgr = mgr();
        let logs = LogCapture::install();
        let t0 = Instant::now();

        for ms in [0, 10, 20] {
            warn_attack_not_fired(&mut mgr, 100, 1, 7, 4.0, t0 + Duration::from_millis(ms));
        }
        let rows = attack_rows(&logs);
        assert_eq!(rows.len(), 1, "{rows:?}");
        assert_eq!(
            rows[0].fields.get("npc_id").map(String::as_str),
            Some("100")
        );

        warn_attack_not_fired(&mut mgr, 101, 1, 7, 4.0, t0 + Duration::from_millis(30));
        let rows = attack_rows(&logs);
        assert_eq!(rows.len(), 2, "{rows:?}");
        assert_eq!(
            rows[1].fields.get("npc_id").map(String::as_str),
            Some("101")
        );

        warn_attack_not_fired(&mut mgr, 100, 1, 7, 4.0, t0 + Duration::from_secs(16));
        let rows = attack_rows(&logs);
        assert_eq!(rows.len(), 3, "{rows:?}");
        assert_eq!(
            rows[2].fields.get("suppressed").map(String::as_str),
            Some("2")
        );
    }
}
