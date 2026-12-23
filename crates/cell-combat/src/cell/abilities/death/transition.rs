//! The death wire burst: `apply_death_transition`, moved out of `mod.rs`.
//! Ordering is documented in the parent module; `resolve_death` calls it.

use tokio::sync::mpsc;

use cimmeria_wire::base::contact_list::wire::EVENT_DEATH;

use super::super::super::messages::CellToBaseMsg;
use super::super::super::space_manager::SpaceManager;
use super::super::loot_drop::generate_loot_on_death;
use super::super::messaging::WireRoute;
use super::super::wire_ledger::{self, WireCtx};
use super::npc_only_kill::log_npc_only_kill;
use super::owner_credit;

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
pub(in crate::cell::abilities) async fn apply_death_transition(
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
