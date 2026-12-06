//! Quest credit for an owned NPC's death (NM-O03f).
//!
//! The killing-blow rule (`kill_credit.rs`, `pulse.rs`) credits one player,
//! the killer. An NPC with encounter ownership credits its credit set
//! instead: the owner gets the world chains (`entity_death`), and each squad
//! member or in-range contributor gets only the mission-gated chains
//! (`entity_death_mission_only`), per OWNER DECISION D-NM63 item 3 and D-NM68.
//! An NPC-held kill fires nothing.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use tokio::sync::mpsc;

use crate::cell::content_events::ContentEvents;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use cimmeria_entity::stats::HEALTH;

use super::super::death::owner_credit::{kill_credit, KillCredit};

/// Quest credit for one dead NPC under ownership. Returns `false` for a
/// `Legacy` kill (no ownership state), so the caller runs the killing-blow
/// code; returns `true` when the owned path handled the death, with or
/// without a credited player.
///
/// `Owned`: the owner gets `entity_death` (every chain). Each member and each
/// contributor gets `entity_death_mission_only`, so only mission-gated chains
/// move. `NpcHeld`: nothing fires (item 15), and the DEBUG row says why.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub(crate) async fn owned_entity_death(
    dead_eid: u32,
    tag: &str,
    events: &dyn ContentEvents,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    match kill_credit(space_mgr, dead_eid) {
        KillCredit::Legacy => false,
        KillCredit::NpcHeld => {
            tracing::debug!(
                target: "npc.ownership",
                event = "entity_death_skipped",
                reason = "npc_held",
                npc = dead_eid,
                npc_name = space_mgr.entity_label(dead_eid),
                entity_tag = tag,
                "owned_entity_death: NPC-held kill pays nobody"
            );
            true
        }
        KillCredit::Owned(set) => {
            tracing::info!(
                target: "npc.ownership",
                event = "owned_kill_credit",
                npc = dead_eid,
                npc_name = space_mgr.entity_label(dead_eid),
                entity_tag = tag,
                owner = ?set.owner.map(|(eid, _)| eid),
                members = set.members.len(),
                contributors = set.contributors.len(),
                "owned_entity_death: kill credited through the owner"
            );
            if let Some((owner_eid, owner_pid)) = set.owner {
                events
                    .entity_death(owner_eid, owner_pid, tag, tx, space_mgr)
                    .await;
            }
            for &(eid, pid) in set.members.iter().chain(set.contributors.iter()) {
                events
                    .entity_death_mission_only(eid, pid, tag, tx, space_mgr)
                    .await;
            }
            true
        }
    }
}

/// True when `dead_eid` is paid through a player owner (`KillCredit::Owned`).
/// A DoT kill checks this first: an NPC-held kill (a pet's DoT on a mob the
/// pet holds) keeps the legacy DoT rules, which already stay silent for an
/// NPC-only kill and warn when a pet's owner has left.
pub(crate) fn owned_credit_pays_owner(space_mgr: &SpaceManager, dead_eid: u32) -> bool {
    matches!(kill_credit(space_mgr, dead_eid), KillCredit::Owned(_))
}

/// Quest credit for an owned NPC that a plain NPC killed (N2). A plain
/// attacker has no kill-credit wrapper, so the death is fired here. Only a
/// death this attack caused counts: `was_alive` says the target was alive
/// before it. A tagless NPC runs no chain, as on the wrapper path.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub(crate) async fn owned_plain_npc_kill(
    target_eid: u32,
    was_alive: bool,
    events: &dyn ContentEvents,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    if !was_alive {
        return;
    }
    let Some(target) = space_mgr.get_entity(target_eid) else {
        return;
    };
    if !target.stats.get(HEALTH).is_some_and(|s| s.cur <= 0) {
        return;
    }
    let Some(tag) = target.tag.clone() else {
        return;
    };
    owned_entity_death(target_eid, &tag, events, tx, space_mgr).await;
}
