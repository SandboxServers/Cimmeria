//! Loot-rights gates (NM-O03g, ruling R-OA-7): who may open a corpse's loot
//! window and who may take an item from it. A refusal always says why, on the
//! looter's feedback channel, and logs `loot_refused`.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use std::time::Instant;

use cimmeria_wire::cell::chat::{serialize_on_player_communication, CHAN_FEEDBACK};
use cimmeria_wire::cell::client_methods::communicator::ON_PLAYER_COMMUNICATION;
use tokio::sync::mpsc;

use cimmeria_cell_world::cell::ownership::loot_kernel::TakeVerdict;
use cimmeria_cell_world::cell::ownership::LootRights;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// Feedback line for a refused `lootItem`.
pub(in crate::cell::interactions) const REFUSED_ITEM_LINE: &str =
    "That item belongs to another player.";
/// Feedback line for a refused corpse open.
pub(in crate::cell::interactions) const REFUSED_CORPSE_LINE: &str =
    "This corpse's loot belongs to another player.";
/// Feedback line for an eligible press on a corpse whose only loot is still
/// reserved for others. PROPOSAL text, D-NM76.
pub(in crate::cell::interactions) const RESERVED_FOR_OTHERS_LINE: &str =
    "The rest of this corpse's loot is reserved for your squad for now.";

/// Why `player_id` may not open corpse `target_eid` (`index` is `None`) or take
/// item `index` from it now, as a `loot_refused` reason. `None` when the take is
/// allowed, or when the corpse has no loot rights (the legacy shared list).
pub(in crate::cell::interactions) fn refusal(
    space_mgr: &SpaceManager,
    target_eid: u32,
    player_id: i32,
    index: Option<i32>,
) -> Option<&'static str> {
    let rights = space_mgr
        .get_entity(target_eid)?
        .extensions
        .get::<LootRights>()?;
    if let Some(i) = index {
        return match rights.take_verdict(player_id, i, Instant::now()) {
            TakeVerdict::Allowed => None,
            TakeVerdict::NotEligible => Some("not_eligible"),
            TakeVerdict::HeldForOther => Some("assigned_to_other"),
        };
    }
    if !rights.may_see(player_id) {
        return Some("not_eligible");
    }
    match index {
        None if space_mgr.loot_view(target_eid, Some(player_id)).is_empty()
            && space_mgr.corpse_loot_remaining(target_eid) =>
        {
            Some("reserved_for_others")
        }
        _ => None,
    }
}

/// Log INFO `loot_refused` for `reason` and send `line` to the looter on the
/// feedback channel. The caller refreshes the window.
pub(in crate::cell::interactions) async fn refuse(
    entity_id: u32,
    target_eid: u32,
    index: Option<i32>,
    reason: &'static str,
    line: &str,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) {
    let player_id = space_mgr.get_entity(entity_id).and_then(|e| e.player_id);
    tracing::info!(
        entity_id,
        entity_name = space_mgr.entity_label(entity_id),
        player_id,
        player_name = space_mgr.player_identity(entity_id).player_name,
        target_eid,
        target_entity_name = space_mgr.entity_label(target_eid),
        index,
        event = "loot_refused",
        reason,
        "loot refused"
    );
    let sent = tx
        .send(CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index: ON_PLAYER_COMMUNICATION,
            args: serialize_on_player_communication("SYSTEM", 0, CHAN_FEEDBACK, line),
        })
        .await;
    if sent.is_err() {
        tracing::warn!(
            event = "loot_refused_feedback_failed",
            entity_id,
            entity_name = space_mgr.entity_label(entity_id),
            reason = "base_channel_closed",
            "loot refusal feedback line not queued"
        );
    }
}
