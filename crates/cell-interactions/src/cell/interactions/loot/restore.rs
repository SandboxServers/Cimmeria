//! Putting a looted item back on its corpse when the grant never happened.
//!
//! `lootItem` takes the item off the corpse before the base writes it to
//! the looter's inventory. When the base refuses the grant (the bag is
//! full, the item cannot be carried, a database error) it answers with
//! `BaseToCellMsg::LootGrantRefused`, and [`handle_loot_grant_refused`] puts
//! the item back and tells the looter. A grant the cell could not even
//! send comes back through [`return_unsent`].

use cimmeria_entity::cell_entity::{LootItem, NpcInteractionType, PlayerIdentity};
use cimmeria_wire::cell::chat::{serialize_on_player_communication, CHAN_FEEDBACK};
use tokio::sync::mpsc;

use cimmeria_cell_world::cell::ownership::loot_kernel::{restore_verdict, RestoreVerdict};

use crate::cell::messages::{CellToBaseMsg, GrantRefusal, LootGrantSource};
use crate::cell::space_manager::SpaceManager;

/// Why an item could not go back on its corpse.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum RestoreMiss {
    /// The corpse entity no longer exists.
    CorpseGone,
    /// The entity is a different body now: it respawned (and maybe died
    /// again) or its template changed while the grant was in flight.
    CorpseChanged,
    /// The corpse already has an entry with that index.
    IndexTaken,
}

impl RestoreMiss {
    fn as_str(self) -> &'static str {
        match self {
            Self::CorpseGone => "corpse_gone",
            Self::CorpseChanged => "corpse_changed",
            Self::IndexTaken => "index_taken",
        }
    }
}

/// Put `item` back on the corpse `source` names, or into `player_id`'s own
/// roll when `source` is a live container. `Ok(true)` when the corpse had lost
/// its loot bit (it was emptied) and got it back, so the caller must
/// broadcast the interaction flags again; a container never needs that.
pub(super) fn put_back(
    space_mgr: &mut SpaceManager,
    player_id: i32,
    source: LootGrantSource,
    item: LootItem,
) -> Result<bool, RestoreMiss> {
    let corpse = space_mgr
        .get_entity_mut(source.corpse_id)
        .ok_or(RestoreMiss::CorpseGone)?;
    let same_respawn = corpse.respawn_at == source.corpse_respawn_at;
    let same_template = corpse.template_id == source.corpse_template_id;
    let next_index = corpse.next_loot_index;
    let is_container = corpse.is_loot_container;
    // Read only: the looter's roll is created below, once the item may go back.
    let held = if is_container {
        corpse.container_loot.get(&player_id)
    } else {
        Some(&corpse.loot)
    };
    let index_held = held.is_some_and(|l| l.iter().any(|li| li.index == source.index));
    match restore_verdict(
        same_respawn,
        same_template,
        source.index,
        next_index,
        index_held,
    ) {
        RestoreVerdict::PutBack => {}
        RestoreVerdict::CorpseChanged => return Err(RestoreMiss::CorpseChanged),
        RestoreVerdict::IndexTaken => return Err(RestoreMiss::IndexTaken),
    }
    let list = if is_container {
        // The looter's roll may have been pruned when this was its last item.
        corpse.container_loot.entry(player_id).or_default()
    } else {
        &mut corpse.loot
    };
    let at = list
        .iter()
        .position(|li| li.index > source.index)
        .unwrap_or(list.len());
    list.insert(at, item);
    if is_container {
        return Ok(false);
    }
    let reflagged = corpse.interaction_type_flags & crate::cell::abilities::INT_NORMAL_LOOT == 0;
    if reflagged {
        corpse.interaction_type_flags |= crate::cell::abilities::INT_NORMAL_LOOT;
        corpse.interaction_type = Some(NpcInteractionType::Loot);
    }
    Ok(reflagged)
}

/// Where a refused item went back to, as the feedback line names it.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum LootPlace {
    Corpse,
    Container,
}

fn place(space_mgr: &SpaceManager, source: u32) -> LootPlace {
    if space_mgr
        .get_entity(source)
        .is_some_and(|e| e.is_loot_container)
    {
        LootPlace::Container
    } else {
        LootPlace::Corpse
    }
}

/// The line the looter reads after a refused pickup whose item went back.
fn restored_text(reason: GrantRefusal, container_id: i32, on: LootPlace) -> &'static str {
    use LootPlace::{Container, Corpse};
    match (reason, on) {
        (GrantRefusal::ContainerFull, Corpse) if container_id == 15 => {
            "Your crafting bag is full. The item was left on the corpse."
        }
        (GrantRefusal::ContainerFull, Container) if container_id == 15 => {
            "Your crafting bag is full. The item was left in the container."
        }
        (GrantRefusal::ContainerFull, Corpse) => {
            "Your inventory is full. The item was left on the corpse."
        }
        (GrantRefusal::ContainerFull, Container) => {
            "Your inventory is full. The item was left in the container."
        }
        (GrantRefusal::StorageOnly | GrantRefusal::NotGrantable, Corpse) => {
            "That item cannot be carried. It was left on the corpse."
        }
        (GrantRefusal::StorageOnly | GrantRefusal::NotGrantable, Container) => {
            "That item cannot be carried. It was left in the container."
        }
        (GrantRefusal::NoDatabase | GrantRefusal::DatabaseError, Corpse) => {
            "That item could not be picked up right now. It was left on the corpse."
        }
        (GrantRefusal::NoDatabase | GrantRefusal::DatabaseError, Container) => {
            "That item could not be picked up right now. It was left in the container."
        }
    }
}

/// The line the looter reads when the item could not go back.
const LOST_TEXT: &str = "That item could not be picked up, and the corpse it was on is gone.";

/// `BaseToCellMsg::LootGrantRefused`: put the item back on its corpse, show
/// it again, and tell the looter why the pickup failed.
pub async fn handle_loot_grant_refused(
    entity_id: u32,
    player_id: i32,
    source: LootGrantSource,
    design_id: i32,
    quantity: i32,
    container_id: i32,
    reason: GrantRefusal,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    // The looter's entity id may have been reused by now: only the same
    // player gets the line and the refreshed window.
    let looter = space_mgr
        .get_entity(entity_id)
        .filter(|e| e.player_id == Some(player_id))
        .map(|e| (e.identity(), e.looting_entity == Some(source.corpse_id)));
    // A reused entity id is someone else: log the grant's player, unnamed.
    let id = looter.map_or(PlayerIdentity::new(None, Some(player_id)), |(id, _)| id);
    let account_id = id.account_id;
    let item = LootItem {
        design_id: Some(design_id),
        quantity,
        index: source.index,
    };
    let on = place(space_mgr, source.corpse_id);
    match put_back(space_mgr, player_id, source, item) {
        Ok(reflagged) => {
            tracing::info!(
                target: "inventory",
                event = "loot_restored",
                account_id,
                account_name = id.account_name,
                player_id,
                player_name = id.player_name,
                entity_id,
                entity_name = id.player_name,
                corpse_id = source.corpse_id,
                corpse_name = space_mgr.entity_label(source.corpse_id),
                index = source.index,
                item_id = design_id,
                item_name = cimmeria_names::book().item(design_id),
                qty = quantity,
                container_id,
                container_name = cimmeria_names::book().container(container_id),
                reason = reason.as_str(),
                reflagged,
                "loot_restored: the refused item is back on the corpse"
            );
            if reflagged {
                let flags = space_mgr
                    .get_entity(source.corpse_id)
                    .map_or(0, |c| c.interaction_type_flags);
                crate::cell::abilities::send_entity_method(
                    source.corpse_id,
                    crate::mercury::method_idx::INTERACTION_TYPE,
                    (flags as u64).to_le_bytes().to_vec(),
                    tx,
                    space_mgr,
                )
                .await;
            }
            if let Some((_, still_looting)) = looter {
                send_feedback(
                    entity_id,
                    player_id,
                    id,
                    restored_text(reason, container_id, on),
                    tx,
                )
                .await;
                if still_looting {
                    super::send_loot_display(entity_id, source.corpse_id as i32, 0, tx, space_mgr)
                        .await;
                }
            }
        }
        Err(miss) => {
            tracing::warn!(
                target: "inventory",
                event = "loot_restore_failed",
                account_id,
                account_name = id.account_name,
                player_id,
                player_name = id.player_name,
                entity_id,
                entity_name = id.player_name,
                corpse_id = source.corpse_id,
                corpse_name = space_mgr.entity_label(source.corpse_id),
                index = source.index,
                item_id = design_id,
                item_name = cimmeria_names::book().item(design_id),
                qty = quantity,
                refusal = reason.as_str(),
                reason = miss.as_str(),
                "loot_restore_failed: the refused item could not go back on its corpse and is lost"
            );
            if looter.is_some() {
                send_feedback(entity_id, player_id, id, LOST_TEXT, tx).await;
            }
        }
    }
}

/// The grant never reached the base (the channel is closed): put the item
/// straight back. The corpse still holds its loot bit, because the empty-
/// loot clear runs after the send.
pub(super) fn return_unsent(
    entity_id: u32,
    player_id: i32,
    source: LootGrantSource,
    item: LootItem,
    space_mgr: &mut SpaceManager,
) {
    let item_id = item.design_id;
    let qty = item.quantity;
    let restored = put_back(space_mgr, player_id, source, item);
    let id = space_mgr.player_identity(entity_id);
    let names = cimmeria_names::book();
    tracing::warn!(
        target: "inventory",
        event = "loot_grant_send_failed",
        player_id,
        player_name = id.player_name,
        entity_id,
        entity_name = id.player_name,
        corpse_id = source.corpse_id,
        corpse_name = space_mgr.entity_label(source.corpse_id),
        index = source.index,
        item_id,
        item_name = item_id.and_then(|d| names.item(d)),
        qty,
        restored = restored.is_ok(),
        reason = restored.err().map_or("restored", RestoreMiss::as_str),
        "loot_grant_send_failed: the base channel is closed; the item stays on the corpse"
    );
}

async fn send_feedback(
    entity_id: u32,
    player_id: i32,
    id: PlayerIdentity,
    text: &str,
    tx: &mpsc::Sender<CellToBaseMsg>,
) {
    let args = serialize_on_player_communication("SYSTEM", 0, CHAN_FEEDBACK, text);
    if tx
        .send(CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index: crate::mercury::method_idx::ON_PLAYER_COMMUNICATION,
            args,
        })
        .await
        .is_err()
    {
        tracing::warn!(
            target: "inventory",
            event = "feedback_send_failed",
            account_id = id.account_id,
            account_name = id.account_name,
            player_id,
            player_name = id.player_name,
            entity_id,
            entity_name = id.player_name,
            reason = "send_error",
            "feedback_send_failed: the loot refusal line did not reach the base"
        );
    }
}
