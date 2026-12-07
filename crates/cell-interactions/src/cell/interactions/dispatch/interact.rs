//! `handle_interact` — the `interact(targetEntityId)` cell method: validate
//! the player + target, distance-check, pin the interaction target, then
//! dispatch by per-player available interaction or static interaction type.

use tokio::sync::mpsc;

use cimmeria_entity::cell_entity::NpcInteractionType;
use cimmeria_wire::cell::chat::{serialize_on_player_communication, CHAN_FEEDBACK};
use cimmeria_wire::cell::client_methods::communicator::ON_PLAYER_COMMUNICATION;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use super::super::dialog::send_dialog_display;
use super::super::loot::{rights_gate, send_loot_display};
use super::super::vendor::send_store_open;
use super::MAX_INTERACT_DISTANCE;

/// Handle `interact(targetEntityId)` cell method call.
///
/// Flow:
/// 1. Validate player and target entities exist
/// 2. Check distance (max 5.0 units)
/// 3. Look up target's interaction type
/// 4. Send appropriate client method response
///
/// Returns `Some(dialog_id)` if a dialog was opened (for content engine events).
#[tracing::instrument(
    name = "interaction.interact",
    level = "info",
    skip_all,
    fields(entity_id, target_entity_id, space_id = tracing::field::Empty)
)]
pub async fn handle_interact(
    entity_id: u32,
    target_entity_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> Option<i32> {
    // Validate player exists
    let (player_pos, player_space_id) = match space_mgr.get_entity(entity_id) {
        Some(e) => (e.position, e.space_id.0),
        None => {
            tracing::warn!(
                entity_id, // nt:id-only the player's entity is gone, so there is no live name
                "interact: player entity not found"
            );
            return None;
        }
    };
    tracing::Span::current().record("space_id", player_space_id);

    // Validate target exists and get interaction data
    let (target_pos, interaction_type, target_template_id) =
        match space_mgr.get_entity(target_entity_id) {
            Some(e) => (e.position, e.interaction_type.clone(), e.template_id),
            None => {
                tracing::info!(
                    entity_id,
                    entity_name = space_mgr.entity_label(entity_id),
                    target_entity_id,
                    target_entity_name = space_mgr.entity_label(target_entity_id),
                    "interact: target entity not found"
                );
                return None;
            }
        };

    {
        let names = cimmeria_names::book();
        tracing::info!(
            entity_id,
            entity_name = space_mgr.entity_label(entity_id),
            target_entity_id,
            target_entity_name = space_mgr.entity_label(target_entity_id),
            ?interaction_type,
            target_template_id,
            target_template_name = target_template_id.and_then(|t| names.template(t)),
            "interact: target resolved"
        );
    }

    // Distance check
    let dist = player_pos.distance_squared_to(&target_pos).sqrt();
    if dist > MAX_INTERACT_DISTANCE {
        tracing::info!(
            entity_id,
            entity_name = space_mgr.entity_label(entity_id),
            target_entity_id,
            target_entity_name = space_mgr.entity_label(target_entity_id),
            dist,
            "interact: too far away"
        );
        // A line on every too-far click (DA-F5): the Banker's or
        // registrar's own, else the generic one.
        super::reject_interact_out_of_range(entity_id, target_entity_id, tx, space_mgr).await;
        return None;
    }

    // Pin the interaction target on the player. Downstream dispatchers
    // that don't get the NPC entity ID on their own wire frame
    // (`handle_initial_response`, content-engine `display_dialog`
    // fired from a follow-up trigger like `OnDialogChoice`) read this
    // to fill the wire `EntityId` field of `onDialogDisplay`. The
    // dialog portrait widget binds its actor by that ID via
    // `LookupEntityListenerEntry`, so passing the player's ID there
    // (the prior bug) made the dialog speak as the player. Mirrors
    // python's `SGWPlayer.lastInteractionTarget` write in `interact()`.
    //
    // The pin also ends a vault session pinned to another target (D-BV05).
    super::super::bank::pin_interaction_target(space_mgr, entity_id, target_entity_id);

    // Check per-player available interactions (from add_dialog_set content actions).
    // These take priority over static interaction_type.
    //
    // `find_map` rather than `first()`: an interaction-only bind
    // (`dialog_set_maps.dialog_id IS NULL` — an indicator bit with no dialog
    // behind it, e.g. Castle row 3062) sits in this list with `dialog_id:
    // None`. It must not swallow the click, and it must not be mistaken for a
    // dialog. Scanning past it leaves a sibling bind that *does* carry a dialog
    // free to answer; with no such sibling we fall through to the static
    // interaction type, which is what the original does — the dialog for a
    // flag-only bind comes from an `interact_tag` chain, dispatched earlier in
    // `cell_methods/player/interaction/interact.rs`.
    if let Some(tmpl_id) = target_template_id {
        let entry_count = space_mgr
            .get_entity(entity_id)
            .and_then(|p| p.available_interactions.get(&tmpl_id))
            .map_or(0, |entries| entries.len());
        let dialog_id = space_mgr
            .get_entity(entity_id)
            .and_then(|p| p.available_interactions.get(&tmpl_id))
            .and_then(|entries| entries.iter().find_map(|&(_, dialog_id, _)| dialog_id));

        if let Some(dialog_id) = dialog_id {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                target_template_id = tmpl_id,
                target_template_name = cimmeria_names::book().template(tmpl_id),
                dialog_id,
                dialog_name = cimmeria_names::book().dialog(dialog_id),
                "interact: per-player dialog set → onDialogDisplay"
            );
            send_dialog_display(entity_id, target_entity_id as i32, dialog_id, tx, space_mgr).await;
            return Some(dialog_id);
        } else if entry_count > 0 {
            // Binds exist but every one of them is interaction-only. Not an
            // error: the indicator is the whole point of the bind. Logged
            // distinctly from "nothing bound" so an operator debugging a
            // silent click can tell the two apart.
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_template_id = tmpl_id,
                target_template_name = cimmeria_names::book().template(tmpl_id),
                entry_count,
                "interact: per-player binds are all interaction-only (no dialog) -- \
                 falling through to static interaction type"
            );
        } else {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_template_id = tmpl_id,
                target_template_name = cimmeria_names::book().template(tmpl_id),
                "interact: no per-player interactions for template"
            );
        }
    }

    // DHD — a static prop flag (`INT_DHD` on `entity_templates.interaction_type`),
    // so it belongs with the static interaction types below rather than with
    // the per-player dialog sets above; content that binds a dialog set to a
    // DHD prop still wins. Mirrors `deprecated/python/cell/interactions/DHD.py`,
    // which is an `Interaction` subclass on the prop itself.
    if super::super::dhd::try_open_dhd(entity_id, target_entity_id, tx, space_mgr).await {
        return None;
    }
    // Organization registrar (ORG-05): also a static seed flag
    // (`INT_Organization` plus a registrar interaction set), so it sits
    // beside the DHD, after any content bind.
    if super::super::org_registrar::try_open_org_registrar(
        entity_id,
        target_entity_id,
        tx,
        space_mgr,
    )
    .await
    {
        return None;
    }

    // Dispatch based on static interaction type
    match interaction_type {
        Some(NpcInteractionType::Dialog { dialog_id }) => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                dialog_id,
                dialog_name = cimmeria_names::book().dialog(dialog_id),
                "interact: static dialog → onDialogDisplay"
            );
            send_dialog_display(entity_id, target_entity_id as i32, dialog_id, tx, space_mgr).await;
            Some(dialog_id)
        }
        Some(NpcInteractionType::Vendor) => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                "interact: vendor → OpenVendorStore"
            );
            send_store_open(entity_id, target_entity_id, tx, space_mgr).await;
            None
        }
        Some(NpcInteractionType::Trainer { archetype_id }) => {
            // Deprecated routing arm. The canonical trainer path is the
            // `template_trainer_lists` lookup in
            // `cell_methods/player/interaction.rs::dispatch`, which calls
            // `interactions::try_open_trainer` BEFORE falling through to
            // `handle_interact`. By the time control reaches this arm,
            // `try_open_trainer` has already either opened the trainer
            // (returning `true`, in which case we don't get here) or
            // determined the NPC isn't a trainer (no `trainer_ability_list_id`
            // on the template). If the NPC has the `Trainer` tag but no
            // template-registered list, the only sane action is to log
            // and drop — emitting `onTrainerOpen` from here would bypass
            // the per-archetype offering, already-known, level, and
            // prereq filters that the canonical handler enforces.
            tracing::warn!(
                target: "abilities",
                event = "trainer_deprecated_routing_arm",
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                archetype_id,
                archetype_name = cimmeria_names::archetype_name(archetype_id),
                reason = "deprecated_routing_arm",
                "interact: deprecated NpcInteractionType::Trainer arm hit — \
                 template_trainer_lists is the canonical path; set \
                 entity_templates.trainer_ability_list_id on this NPC's \
                 template instead of using the Trainer interaction tag"
            );
            None
        }
        Some(NpcInteractionType::Banker { scope }) => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                scope = scope.as_str(),
                "interact: banker → onVaultOpen"
            );
            super::super::bank::open_vault_at_banker(
                entity_id,
                target_entity_id,
                scope,
                tx,
                space_mgr,
            )
            .await;
            None
        }
        Some(NpcInteractionType::Auctioneer) => {
            // The auctioneer's `interact_tag` chain opens the Black Market
            // (`open_black_market`) and claims the click before this
            // dispatch runs. Reaching here means no chain answered: none is
            // bound to this auctioneer's tag, or its conditions failed.
            let id = space_mgr.player_identity(entity_id);
            tracing::warn!(
                event = "bm.open_unwired",
                reason = "auctioneer_without_chain",
                entity_id,
                entity_name = id.player_name,
                account_id = id.account_id,
                account_name = id.account_name,
                player_id = id.player_id,
                player_name = id.player_name,
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                "interact: auctioneer clicked but no interact_tag chain opened the Black \
                 Market -- bind an open_black_market chain to its tag"
            );
            let line = "The auctioneer is not trading right now.";
            let sent = tx
                .send(CellToBaseMsg::EntityMethodCall {
                    entity_id,
                    method_index: ON_PLAYER_COMMUNICATION,
                    args: serialize_on_player_communication("SYSTEM", 0, CHAN_FEEDBACK, line),
                })
                .await;
            if sent.is_err() {
                tracing::warn!(
                    event = "bm.feedback_send_failed",
                    entity_id,
                    entity_name = space_mgr.entity_label(entity_id),
                    reason = "base_channel_closed",
                    "auctioneer feedback line not queued"
                );
            }
            None
        }
        Some(NpcInteractionType::Loot) => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                "interact: loot → onLootDisplay"
            );
            // Loot rights (NM-O03g): a corpse whose loot belongs to others does
            // not open for this press, and the press says why.
            let player_id = space_mgr.get_entity(entity_id).and_then(|e| e.player_id);
            let refused = player_id
                .and_then(|pid| rights_gate::refusal(space_mgr, target_entity_id, pid, None));
            if let Some(reason) = refused {
                // A corpse whose only loot is reserved for others says so, rather
                // than claiming it belongs to another player (D-NM76).
                let line = match reason {
                    "reserved_for_others" => rights_gate::RESERVED_FOR_OTHERS_LINE,
                    _ => rights_gate::REFUSED_CORPSE_LINE,
                };
                rights_gate::refuse(
                    entity_id,
                    target_entity_id,
                    None,
                    reason,
                    line,
                    tx,
                    space_mgr,
                )
                .await;
                return None;
            }
            // Track which entity the player is looting (for lootItem calls)
            if let Some(player) = space_mgr.get_entity_mut(entity_id) {
                player.looting_entity = Some(target_entity_id);
            }
            send_loot_display(entity_id, target_entity_id as i32, 1, tx, space_mgr).await;
            None
        }
        None => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_label(entity_id),
                target_entity_id,
                target_entity_name = space_mgr.entity_label(target_entity_id),
                "interact: target has no static interaction type"
            );
            // Stuck-player detector: a target that advertises interaction
            // flags but dead-ends here is a missing handler (the Castle DHD
            // took 76 clicks like this with no warning).
            let flags = space_mgr
                .get_entity(target_entity_id)
                .map_or(0, |t| t.interaction_type_flags);
            crate::cell::playtest_friction::interact_no_effect(
                space_mgr,
                entity_id,
                target_entity_id,
                flags,
            );
            None
        }
    }
}
