//! Death: the one resolver every kill path funnels through, and the ordered
//! burst of methods sent to the client when an entity's HEALTH drops to zero.
//!
//! - [`resolve_death`] is the entry point. It owns the kill-site state
//!   mutations, calls [`apply_death_transition`], drains the corpse's threat
//!   list, then runs the [`side_effects`] (death animation, kill XP, player
//!   Defeat Window). It is idempotent on `BSF_DEAD`, which is what makes
//!   "exactly one death per corpse" hold across its three callers:
//!   `damage_apply`'s direct-damage arm, `damage_apply`'s post-effect-script
//!   sweep, and [`kill_npc_out_of_band`] (GM `.kill`, DoT pulse).
//! - [`apply_death_transition`] is the wire burst alone. It does **not**
//!   mutate the dying entity's state (HEALTH=0, BSF_Dead, AI state Dead) —
//!   `resolve_death` has already done that and hands the result in as
//!   `target_state`.
//!
//! The order on the wire is **load-bearing**:
//!
//! 1. (attacker only) `onTargetUpdate(0)` — drop the targeting reticle.
//! 2. (attacker only) `onStateFieldUpdate` with `BSF_InCombat` cleared — stops
//!    the client routing right-click on selected entities to `useAbility`.
//! 3. (NPC target only) `generate_loot_on_death` + `InteractionType` — the
//!    `InteractionType` update MUST land before the dead-state bit, otherwise
//!    the client locks in "shootable" cursor state on dead-state arrival and
//!    ignores the later flag change. Mirrors python `SGWMob.onDead()` which
//!    calls `setInteractionType` before the state field flip propagates.
//! 4. `onStateFieldUpdate` with the corpse's new state (dead bit set) — flips
//!    visuals + cursor.
//!
//! `apply_death_transition` handles outbound messages and the attacker's
//! BSF_InCombat clear only; the state mutations are `resolve_death`'s.

use tokio::sync::mpsc;

use cimmeria_wire::base::contact_list::wire::EVENT_DEATH;

use super::super::messages::CellToBaseMsg;
use super::super::space_manager::SpaceManager;
use super::loot_drop::generate_loot_on_death;
use super::messaging::WireRoute;
use super::wire_ledger::{self, WireCtx};

/// Apply the death-transition message sequence for a target that just died.
///
/// Ordering and side effects are described at the module level. `target_state`
/// is the corpse's already-mutated `state_field` (with `BSF_Dead` set), passed
/// in by the caller because the caller already had a mutable borrow.
///
/// `level = "info"` because death is low-frequency, high-signal, and the
/// pipeline is multi-step (reticle clear, threat fanout, state-field
/// broadcast, loot drop, respawn arm). One span surfacing all five
/// stages makes regressions like "NPC died but loot didn't drop"
/// debuggable from a single SigNoz trace instead of grepping logs.
#[tracing::instrument(
    name = "combat.death",
    level = "info",
    skip_all,
    fields(target_eid, attacker_id, attacker_is_player, target_is_player,)
)]
pub(super) async fn apply_death_transition(
    target_eid: u32,
    attacker_id: u32,
    target_state: u32,
    attacker_is_player: bool,
    target_is_player: bool,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    // A Titan's damage phase and tasker end with it (no-op for anything else).
    crate::cell::service::npc_ai::titan::on_reset(space_mgr, target_eid, "death");

    // Discord gameplay-channel (off by default — content/debug signal). Only
    // player deaths post. Killer name + pvp/pve cause are best-effort from the
    // attacker entity; read before the mutation bursts below.
    //
    // Also sends `CellToBaseMsg::ContactListPresenceEvent` for PLAYER deaths so
    // base can fan out CM 89 (eventId=Death, data_value=0) to the deceased
    // player's contact-list watchers. NPC/mob deaths do NOT trigger a fanout —
    // the event makes no sense for mobs and would flood the channel during
    // combat.
    {
        // A player killer pairs with its `player_id`, an NPC with its
        // `entity_id`. No attacker entity (environment) means no killer.
        let killer = space_mgr
            .get_entity(attacker_id)
            .map(|_| space_mgr.discord_entity(attacker_id));
        let world = space_mgr.discord_world_of(target_eid);
        if target_is_player {
            let character_name = space_mgr
                .get_entity(target_eid)
                .and_then(|e| e.character_name.clone());
            let cause = if attacker_is_player { "pvp" } else { "pve" };
            cimmeria_discord::emit_player_death(
                space_mgr.discord_character(target_eid),
                killer,
                cause,
                world,
            );

            // Contact-list Death fanout — cell→base hop. The base handler calls
            // `fanout_contact_event` with the player's name and EVENT_DEATH.
            // data_value=0 per spec (client ignores it; shows "{Name} has died").
            // The deceased's `player_id` pairs with `player_name` (Rule 6).
            // Death fires only for player entities, which always carry one.
            // No character name means nothing to show, so no event is sent:
            // a bare `entity:{eid}` placeholder must not reach contact lists.
            match character_name {
                Some(player_name) => {
                    let subject_player_id = space_mgr
                        .player_identity(target_eid)
                        .player_id
                        .unwrap_or_default();
                    if tx
                        .send(CellToBaseMsg::ContactListPresenceEvent {
                            player_name,
                            player_id: subject_player_id,
                            event_id: EVENT_DEATH,
                            data_value: 0,
                        })
                        .await
                        .is_err()
                    {
                        let who = space_mgr.player_identity(target_eid);
                        crate::cell::abilities::metrics::wire_send_failed_in(
                            space_mgr,
                            target_eid,
                            crate::cell::abilities::metrics::WireMessage::ContactListPresenceEvent,
                        );
                        tracing::warn!(
                            target: "abilities.wire",
                            event = "wire_send_failed",
                            method = "ContactListPresenceEvent",
                            entity_id = target_eid,
                            entity_name = space_mgr.entity_label(target_eid),
                            account_id = who.account_id,
                            account_name = who.account_name,
                            player_id = who.player_id,
                            player_name = who.player_name,
                            reason = "cell_to_base_closed",
                            "death presence event not queued: the cell-to-base channel is closed, so                      contacts never see \"has died\""
                        );
                    }
                }
                None => {
                    let who = space_mgr.player_identity(target_eid);
                    tracing::debug!(
                        target: "abilities",
                        event = "contacts.presence_skipped",
                        reason = "no_character_name",
                        entity_id = target_eid,
                        entity_name = space_mgr.entity_label(target_eid),
                        account_id = who.account_id,
                        account_name = who.account_name,
                        player_id = who.player_id,
                        player_name = who.player_name,
                        "death presence skipped: the player has no character name, so contacts see no \"has died\""
                    );
                }
            }
        } else {
            // NPC / mob death (off by default — high volume during combat).
            // The NPC pairs its `entity_id` with its display name; the
            // template pairs `template_id` with the template's designer name.
            let npc = space_mgr.get_entity(target_eid);
            let template = npc.and_then(|e| e.template_id).map(|t| {
                cimmeria_discord::Named::new(
                    t,
                    cimmeria_names::book().template(t).map(str::to_string),
                )
            });
            let npc =
                cimmeria_discord::Named::new(target_eid, npc.and_then(|e| e.npc_name.clone()));
            let cause = if attacker_is_player { "player" } else { "npc" };
            cimmeria_discord::emit_npc_death(npc, template, killer, cause, world);
        }
    }

    // Phase J: any channelled effects the dying target was running die
    // with them. `cancel_channels_from_attacker` walks every entity's
    // active_effects list looking for entries sourced by this target,
    // which is the canonical "channeller died, drop their channels"
    // semantics. Runs BEFORE the targeting/threat/loot bursts so the
    // channel-cleared wire packets land before the death sequence.
    let _ = crate::cell::effects::cancel_channels_from_attacker(
        target_eid, None, // cancel all — they're dead
        tx, space_mgr,
    )
    .await;

    // A cast the dying entity was warming up never fires (python
    // `AbilityManager.onDead` → `interruptAbility`). Same spot as the
    // channel cancel, so its interrupt lands before the death sequence.
    let _ = super::use_ability::interrupt_pending_cast(
        target_eid,
        super::use_ability::InterruptReason::CasterDied,
        tx,
        space_mgr,
    )
    .await;

    // 1. Attacker side: clear targeting reticle. The server's stored copy
    //    is dropped at 2b', after the auto-cycle sweep that matches on it.
    if attacker_is_player {
        wire_ledger::send(
            attacker_id,
            crate::mercury::method_idx::ON_TARGET_UPDATE,
            0i32.to_le_bytes().to_vec(),
            WireRoute::EntityDefault,
            WireCtx::new("death").reason("target_cleared"),
            tx,
            space_mgr,
        )
        .await;
    }

    // 1b. Release any cover slot the dying entity was holding. Without
    //     this, dead NPCs leak their reservation indefinitely — the
    //     slot stays unavailable until the corpse despawns (which is
    //     never, for static spawns). Idempotent: cheap when the entity
    //     wasn't in cover. Players also pass through here on PvP death
    //     paths; they don't reserve NPC cover slots, so the call is a
    //     no-op for them but the symmetry is cleaner than gating on
    //     `target_is_player`. Also removes Cover Stance (NA22).
    crate::cell::cover::release_npc_cover(space_mgr, target_eid, "death");

    // 2. Drop the dying NPC from EVERY player's threatened_mobs set —
    //    not just the killer's. Multiple players can have the same mob on
    //    their threat lists; clearing only the killer's BSF_InCombat would
    //    leave others stuck in combat-ready cursor mode after the only mob
    //    they were threatened by died. Mirrors python `SGWPlayer.on
    //    RemovedFromThreatList` fanout from `SGWMob.onDead`.
    if !target_is_player {
        let to_broadcast =
            crate::cell::combat::clear_dead_npc_from_all_player_threat(space_mgr, target_eid);
        for (player_entity_id, new_state) in to_broadcast {
            tracing::debug!(
                target: "abilities",
                event = "death_in_combat_cleared",
                player_entity_id,
                player_entity_name = space_mgr.entity_label(player_entity_id),
                dying_npc = target_eid,
                new_state,
                new_state_names = %cimmeria_wire::state_field::STATE_FLAGS.render(new_state),
                "death: clearing player BSF_InCombat (last threatened mob died)"
            );
            wire_ledger::send(
                player_entity_id,
                crate::mercury::method_idx::ON_STATE_FIELD_UPDATE,
                new_state.to_le_bytes().to_vec(),
                WireRoute::EntityDefault,
                WireCtx::new("death").reason("left_combat"),
                tx,
                space_mgr,
            )
            .await;
            // No immediate appearance refresh: `exit_player_combat`
            // stamped the OOC timer instead of flipping the holster.
            // The deferred `holster_timer_tick` re-broadcasts
            // `BeingAppearance` after the grace window so chaining
            // mobs doesn't flicker the model (Phase 3).
        }
    }

    // 2b. Auto-cycle stop on target-death — sweep every player auto-firing
    //     at the dying entity and clear their loop. Mirrors the threat
    //     fanout above: multiple players can be auto-cycling at the same
    //     mob; one death must clear `BSF_AUTO_CYCLING` for all of them so
    //     the gun-icon button un-highlights. Applies to player targets too
    //     — a PvP scenario where one player is auto-firing at another
    //     should also stop on the target's death.
    let auto_cycle_broadcasts =
        crate::cell::combat::clear_auto_cycle_for_target(space_mgr, target_eid);
    for (player_entity_id, new_state) in auto_cycle_broadcasts {
        tracing::info!(
            target: "abilities",
            event = "death_auto_cycle_cleared",
            player_entity_id,
            player_entity_name = space_mgr.entity_label(player_entity_id),
            dying_target = target_eid,
            new_state,
            new_state_names = %cimmeria_wire::state_field::STATE_FLAGS.render(new_state),
            "death: clearing player auto-cycle loop (target died)"
        );
        crate::cell::abilities::send_auto_cycle_state(player_entity_id, new_state, tx, space_mgr)
            .await;
    }

    // 2b'. The killer's stored target goes with the reticle dropped in 1
    //      (#844), or the client and server disagree about what is
    //      selected. After 2b on purpose: the auto-cycle sweep finds the
    //      killer's loop through this very field. Only when the killer
    //      still had this target stored (one who switched keeps theirs),
    //      and nobody else's selection changes: a looter keeps the corpse.
    if attacker_is_player {
        space_mgr.clear_target_of(attacker_id, target_eid, "target_killed");
    }

    // 2c. Dying player's OWN auto-cycle clears. The sweep above only
    //     catches players TARGETING the dying entity. If the dying entity
    //     is itself an auto-cycling player (e.g., they got killed mid-
    //     loop), their `auto_cycle` flag + stash + `BSF_AUTO_CYCLING`
    //     stay armed. The tick will keep trying to re-fire on each
    //     cooldown tick — every invocation gets rejected by the
    //     `is_dead_state` guard in `handle_use_ability`, so it's wasted
    //     work. Worse: on respawn the player's `auto_cycle` is still
    //     true and the loop auto-resumes against the stashed target
    //     even though the player had no chance to consent.
    //
    //     Clear here so the dying player's button un-highlights on death
    //     and the post-respawn state is clean. NPCs don't have an
    //     `AbilityManager.auto_cycle`, so this branch is player-only.
    if target_is_player {
        if let Some(new_state) = crate::cell::combat::clear_auto_cycle(space_mgr, target_eid) {
            tracing::info!(
                target: "abilities",
                event = "death_own_auto_cycle_cleared",
                player_entity_id = target_eid,
                player_entity_name = space_mgr.entity_label(target_eid),
                new_state,
                new_state_names = %cimmeria_wire::state_field::STATE_FLAGS.render(new_state),
                "death: clearing dying player's own auto-cycle loop"
            );
            crate::cell::abilities::send_auto_cycle_state(target_eid, new_state, tx, space_mgr)
                .await;
        }
    }

    // 3. Target side: roll loot then push interaction flags. Player targets
    //    don't loot or change interaction type. An NPC-only kill rolls no
    //    loot (#1009): a friendly NPC that kills a guard must not leave a
    //    lootable corpse for whoever walks by.
    if !target_is_player {
        if owner_credit::pays_nobody(space_mgr, target_eid, attacker_id) {
            log_npc_only_kill(space_mgr, target_eid, attacker_id);
        } else {
            generate_loot_on_death(target_eid, space_mgr);
        }

        let interaction_flags = space_mgr
            .get_entity(target_eid)
            .map_or(0i64, |e| e.interaction_type_flags);
        wire_ledger::send(
            target_eid,
            crate::mercury::method_idx::INTERACTION_TYPE,
            (interaction_flags as u64).to_le_bytes().to_vec(),
            WireRoute::EntityDefault,
            WireCtx::new("death").reason("corpse_interaction"),
            tx,
            space_mgr,
        )
        .await;
    }

    // 4. Flip dead-state bit on the corpse — visuals + cursor change client-side.
    // Fan to self+witnesses so a spectator sees the entity become a corpse.
    // For NPC targets the self send is a no-op; for player targets it notifies
    // the dying player and all observers simultaneously.
    wire_ledger::send(
        target_eid,
        crate::mercury::method_idx::ON_STATE_FIELD_UPDATE,
        target_state.to_le_bytes().to_vec(),
        WireRoute::SelfAndWitnesses,
        WireCtx::new("death").reason("dead"),
        tx,
        space_mgr,
    )
    .await;
}

/// Resolve a death end-to-end: kill-site state mutations, the wire burst,
/// the threat drain, the death animation, kill XP, and the player Defeat
/// Window.
///
/// **This is the only place a death is allowed to happen.** Every kill
/// path funnels through it — direct ability damage, an effect script's
/// HEALTH bleed applied *after* `damage_apply`'s own lethality check
/// already ran, a DoT pulse, and a GM `.kill`. Before it existed, each
/// caller reimplemented a different subset: the effect-script path
/// reimplemented none of it (the target sat at 0 HP, still `Fighting`,
/// still shooting back, until the attacker's next shot re-ran the
/// direct-damage check), and `kill_npc_out_of_band` reimplemented
/// everything except the death animation and the XP grant.
///
/// # Exactly-once
///
/// The `BSF_DEAD` probe at the top is the idempotency guard. Everything
/// below it is non-idempotent — the loot roll, the XP payout, the threat
/// drain — so re-entering on an already-dead target would double-pay.
/// That guard is what lets `damage_apply` call this twice per hit (once
/// for direct damage, once as a post-effect-script sweep) without the
/// second call doing anything when the first already killed, and what
/// makes a swing at a corpse inert.
///
/// # Parameters
///
/// - `attacker_id` — whoever gets credit: the shooter, the DoT's invoker,
///   or the GM entity.
/// - `ability_id` — the killing ability, for the log line. `None` for
///   out-of-band kills that had no ability (GM `.kill`).
/// - `attacker_is_player` — drives the `onTargetUpdate(0)` reticle drop.
///   A GM `.kill` passes `false` because the GM was never targeting
///   through the combat HUD.
/// - `grant_xp` — pay kill XP to the player `attacker_id` credits (itself,
///   or a pet's owner; nobody for a plain NPC — see
///   `side_effects::grant_kill_xp`). Combat and DoT kills pass
///   `true`; a GM `.kill` passes `false` so an admin command can't mint
///   levels. Ignored for player targets (PvP pays no XP).
///
/// Returns `true` when a death was resolved, `false` when the target was
/// missing or already carried `BSF_DEAD`.
pub(super) async fn resolve_death(
    target_eid: u32,
    attacker_id: u32,
    ability_id: Option<i32>,
    attacker_is_player: bool,
    grant_xp: bool,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    // Resolved before the `&mut` borrow: `mark_npc_dead` labels its
    // `npc_ai.transition` row with it.
    let world = crate::cell::service::npc_ai::world_label(space_mgr, target_eid);
    // A kill is player-side when a player or a pet is attacker or target
    // (TG-CMB-09 sets the INFO/DEBUG level of its rows from this).
    let player_side = attacker_is_player
        || space_mgr.get_entity(attacker_id).is_some_and(|e| {
            e.extensions
                .contains::<cimmeria_entity::cell_entity::PetState>()
        })
        || space_mgr.get_entity(target_eid).is_some_and(|e| {
            e.is_player
                || e.extensions
                    .contains::<cimmeria_entity::cell_entity::PetState>()
        });
    let (target_state, target_is_player) = {
        let target = match space_mgr.get_entity_mut(target_eid) {
            Some(t) => t,
            None => return false,
        };
        if crate::cell::combat::is_dead_state(target.state_field) {
            return false;
        }

        if target.is_player {
            // Player corpses keep the cell entity alive across same-world
            // respawn (`ReanchorPlayer` reuses the entity instead of
            // destroying and re-creating). Any in-flight weapon-action
            // timer survives unless cleared here, and the per-tick
            // sweeps fire deferred actions regardless of `BSF_DEAD`.
            // Pre-fix surface: a player who dies mid-reload would have
            // `reload_completion_tick` refill their clip during the
            // Defeat Window (free reload during the dead state); a
            // player who dies during the fire-while-holstered draw
            // queue would have `pending_attack_tick` fire `useAbility`
            // against the cached target post-respawn (re-fire against
            // a possibly-dead-or-departed entity). NPCs are destroyed
            // outright on death, so the cleanup is player-only.
            target.set_state_flag(crate::cell::combat::BSF_DEAD);
            target.set_state_flag(crate::cell::combat::BSF_MOVEMENT_LOCK);
            target.clear_weapon_action_state();
        } else {
            // NPC kill: route through the canonical helper so every kill
            // path gets the same state mutations — BSF_DEAD /
            // BSF_MOVEMENT_LOCK, ai_state = Dead, respawn_at stamp,
            // last_movement_type clear, nav_path / velocity reset.
            //
            // `ai_state = Dead` is also what takes the corpse out of the
            // AI tick's admit filter. An NPC that reaches 0 HP without
            // passing through here keeps its `Fighting` state and keeps
            // swinging — exactly the playtest symptom this function was
            // extracted to kill.
            //
            // Do NOT clear `threat_list` here: `apply_death_transition`
            // calls `clear_dead_npc_from_all_player_threat`, which walks
            // this list to drain each aggroed player's `threatened_mobs`
            // and broadcast the BSF_InCombat clear. Wiping it here leaves
            // every aggroed player permanently in-combat. The drain step
            // runs below, immediately after the transition consumes it.
            //
            // Do NOT zero `interaction_type_flags` here. Python
            // `SGWMob.onDead()` OR-merges `INT_NormalLoot` and
            // preserves all other bits — content-driven bits (quest
            // tags, mission interactions) must survive death.
            //
            // `BSF_IN_COMBAT` clear stays here as a raw bit op (see
            // python `SGWMob.py:292`) — `mark_npc_dead` deliberately
            // stays out of the combat-state-machine concerns.
            crate::cell::combat::mark_npc_dead_with_kill(target, &world, player_side);
            target.state_field &= !crate::cell::combat::BSF_IN_COMBAT;
        }
        (target.state_field, target.is_player)
    };

    // An NPC-on-NPC kill is background traffic: DEBUG, not INFO (TG-CMB-09).
    let attacker_name = space_mgr.entity_label(attacker_id);
    let target_name = space_mgr.entity_label(target_eid);
    let ability_name = cimmeria_cell_world::cell::effects::content_names::ability_name(ability_id);
    // The row names the player side of the kill: the attacker when it is a
    // player, otherwise the target (a player killed by an NPC or environment).
    let who = if attacker_is_player {
        space_mgr.player_identity(attacker_id)
    } else {
        space_mgr.player_identity(target_eid)
    };
    // One row body for both levels: `tracing` takes a constant level.
    macro_rules! killed_row {
        ($lvl:ident) => {
            tracing::$lvl!(
                target: "abilities",
                event = "target_killed",
                attacker_id,
                attacker_name,
                target_id = target_eid,
                target_name,
                account_id = who.account_id,
                account_name = who.account_name,
                player_id = who.player_id,
                player_name = who.player_name,
                ability_id,
                ability_name,
                is_npc = !target_is_player,
                "Target killed!"
            )
        };
    }
    if player_side {
        killed_row!(info);
    } else {
        killed_row!(debug);
    }
    // AB-T5: what the player died with, before the clear-on-death strip
    // below takes it off. Players only: see `effects::ability_snapshot`.
    if target_is_player {
        cimmeria_cell_world::cell::effects::ability_snapshot::log_ability_snapshot(
            space_mgr,
            target_eid,
            cimmeria_cell_world::cell::effects::ability_snapshot::SnapshotTrigger::Death,
            None,
        );
    }

    apply_death_transition(
        target_eid,
        attacker_id,
        target_state,
        attacker_is_player,
        target_is_player,
        tx,
        space_mgr,
    )
    .await;

    // Deferred threat-list clear — the transition consumer reads
    // `threat_list` to fan out the BSF_InCombat clear; drain it only
    // after, or the corpse holds stale aggro entries indefinitely.
    if !target_is_player {
        if let Some(corpse) = space_mgr.get_entity_mut(target_eid) {
            corpse.threat_list.clear();
        }
    }

    side_effects::send_death_sequence(target_eid, tx, space_mgr).await;

    // Timed stat buffs whose effect carries `EF_ClearOnDeath` end with the
    // death (python `AbilityManager.onDead`). The stimpacks do not carry it
    // (their rows say `EF_Offline_Time_Counts`), so they outlast a same-world
    // respawn, which keeps this entity; every other way out of the world
    // rebuilds the entity and its stats from scratch.
    crate::cell::effects::clear_stat_buffs_on_death(target_eid, tx, space_mgr).await;

    if grant_xp {
        side_effects::grant_kill_xp(target_eid, attacker_id, tx, space_mgr).await;
    }

    if !target_is_player {
        // NPC-vs-NPC (#1009): every NPC fighting the dead NPC lets go now and
        // turns to its next target (or starts home), exactly as for a dead
        // player, instead of waiting for its next fight pass to find a corpse.
        crate::cell::service::npc_ai::purge_dead_target_from_threat(target_eid, tx, space_mgr)
            .await;
    }

    if target_is_player {
        side_effects::send_begin_aid_wait(target_eid, attacker_id, ability_id, tx, space_mgr).await;
        // Every NPC fighting the corpse lets go now, not on its next AI pass
        // (NA24, UAT-1 A). Last, so the drop's BSF_InCombat clear lands after
        // the dead-state broadcast above instead of racing it.
        crate::cell::service::npc_ai::purge_dead_target_from_threat(target_eid, tx, space_mgr)
            .await;
        // SS-D3: a duelist killed by anyone else loses the duel (the
        // partner's damage never gets here: it is clamped at 1 HP, D-SS20).
        // The partner hears "You won the duel"; a challenge or countdown is
        // withdrawn. The duel plugin does this at this hook point (#962).
        space_mgr
            .fire_death_hook(
                cimmeria_cell_world::cell::plugin::DeathHookPoint::AfterPlayerThreatPurge,
                target_eid,
                attacker_id,
                tx,
            )
            .await;
        // D-PT08: the owner's pets go with the owner's death, now rather than
        // on the next pet sweep. The owner sees them leave (its client stays).
        cimmeria_cell_world::cell::pets::on_owner_left(
            target_eid,
            cimmeria_cell_world::cell::pets::PetDespawnReason::OwnerDead,
            cimmeria_cell_world::cell::pets::OwnerPath::OwnerDeath,
            tx,
            space_mgr,
        )
        .await;
    }

    true
}

/// Kill an NPC outside the single-hit damage pipeline (GM command, DoT
/// pulse, scripted death).
///
/// Thin NPC-only wrapper over [`resolve_death`] — it exists so callers
/// outside `abilities` (the GM `.kill` handler, the DoT pulse tick) get
/// the player-target rejection for free rather than each re-deriving it.
/// See [`resolve_death`] for the parameter semantics.
///
/// Returns `true` if a kill was applied, `false` if the target was absent,
/// a player, or already dead.
pub async fn kill_npc_out_of_band(
    target_eid: u32,
    attacker_id: u32,
    attacker_is_player: bool,
    grant_xp: bool,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    // Fail closed: this entry point is NPC-only. Player corpses go through
    // the PvP/respawn path, not here.
    if space_mgr.get_entity(target_eid).is_none_or(|t| t.is_player) {
        return false;
    }

    resolve_death(
        target_eid,
        attacker_id,
        // No ability drove this kill — the log line records -1.
        None,
        attacker_is_player,
        grant_xp,
        tx,
        space_mgr,
    )
    .await
}

/// Test shim: the NPC-AI suite (`service::tests::npc_ai::dead_player_drop`)
/// kills a *player* through the real resolver, which `kill_npc_out_of_band`
/// refuses by design.
#[cfg(any(test, feature = "test-support"))]
#[doc(hidden)]
pub async fn resolve_death_for_test(
    target_eid: u32,
    attacker_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    resolve_death(target_eid, attacker_id, None, false, false, tx, space_mgr).await
}

mod npc_only_kill;
pub(in crate::cell::abilities) mod owner_credit;
mod side_effects;

use npc_only_kill::log_npc_only_kill;
pub(crate) use npc_only_kill::npc_only_kill;

#[cfg(test)]
mod attribution_aoe_tests;
#[cfg(test)]
mod attribution_live_db_tests;
#[cfg(test)]
mod attribution_tests;
#[cfg(test)]
mod npc_only_kill_tests;
#[cfg(test)]
mod owner_credit_edge_tests;
#[cfg(test)]
mod pet_credit_log_tests;
#[cfg(test)]
mod pet_credit_tests;
#[cfg(test)]
mod pet_tests;
#[cfg(test)]
mod row_keys_tests;
#[cfg(test)]
mod snapshot_tests;
#[cfg(test)]
mod tests;
