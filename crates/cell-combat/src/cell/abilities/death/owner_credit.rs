//! Kill credit and XP through the encounter owner (NM-O03e).
//!
//! A kill on an NPC that carries [`EncounterOwnership`] pays the owner, the
//! owner's squad members in range and the in-range contributors, split by
//! [`xp_shares`]. The kill's facts are gathered here and the split is decided
//! by `credit_set` in cell-world. An NPC-held kill pays nobody. A kill with no
//! ownership state keeps the killing-blow rule in `side_effects.rs`.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use cimmeria_cell_world::cell::service::npc_ai::leash::policy::horizontal_distance;
use cimmeria_cell_world::cell::squad::SquadResources;

use crate::cell::ownership::{
    credit_set, xp_shares, CreditFacts, CreditSet, EncounterOwnership, Holder, OwnershipExceptions,
    OwnershipSettings,
};
use crate::cell::space_manager::SpaceManager;

use super::npc_only_kill::npc_only_kill;
use super::side_effects::{kill_xp_payout, MAX_KILL_XP};

#[cfg(test)]
#[path = "owner_credit_tests.rs"]
mod tests;

/// Who a kill's XP goes to, from the target's ownership state.
pub(crate) enum KillCredit {
    /// No ownership state: the killing-blow rule applies.
    Legacy,
    /// The NPC held by an NPC pays nobody (item 15).
    NpcHeld,
    /// The owner and the members in range are paid by `credit_set`.
    Owned(CreditSet),
}

/// Gathers the kill's facts for `target_eid` and decides its credit.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub(crate) fn kill_credit(space_mgr: &SpaceManager, target_eid: u32) -> KillCredit {
    let Some(target) = space_mgr.get_entity(target_eid) else {
        return KillCredit::Legacy;
    };
    let Some(state) = target.extensions.get::<EncounterOwnership>() else {
        return KillCredit::Legacy;
    };
    let Holder::Player {
        entity_id: owner_eid,
        player_id: owner_pid,
    } = state.holder
    else {
        return KillCredit::NpcHeld;
    };
    let range_m = space_mgr
        .resources
        .get::<OwnershipSettings>()
        .copied()
        .unwrap_or_default()
        .range_m;
    let owner_in_space = in_space(space_mgr, owner_eid, target_eid);
    let squads = space_mgr.resources.squads();
    let mates: Vec<i32> = squads
        .squad_of(owner_pid)
        .and_then(|sid| squads.squad(sid))
        .map(|s| s.members().iter().map(|m| m.player_id).collect())
        .unwrap_or_default();
    let members_in_range = mates
        .into_iter()
        .filter_map(|pid| {
            space_mgr
                .player_entity_by_player_id(pid)
                .map(|eid| (eid, pid))
        })
        .filter(|&(eid, _)| in_range(space_mgr, target_eid, eid, range_m))
        .collect();
    let contributors_in_range = state
        .contributors
        .iter()
        .map(|(&pid, c)| (c.entity_id, pid))
        .filter(|&(eid, _)| in_range(space_mgr, target_eid, eid, range_m))
        .collect();
    let mode = space_mgr
        .resources
        .get::<OwnershipExceptions>()
        .and_then(|x| target.template_id.and_then(|tid| x.0.get(&tid)))
        .copied();
    let facts = CreditFacts {
        owner_in_space,
        members_in_range,
        contributors_in_range,
        mode,
    };
    match credit_set(state.holder, &facts) {
        Some(set) => KillCredit::Owned(set),
        None => KillCredit::NpcHeld,
    }
}

/// Whether the kill pays nobody, so it rolls no loot either. `Legacy` keeps
/// the NPC-only rule; an NPC-held kill pays nobody; an owned kill pays.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub(crate) fn pays_nobody(space_mgr: &SpaceManager, target_eid: u32, attacker_id: u32) -> bool {
    match kill_credit(space_mgr, target_eid) {
        KillCredit::Legacy => npc_only_kill(space_mgr, attacker_id),
        KillCredit::NpcHeld => true,
        KillCredit::Owned(_) => false,
    }
}

/// Pays an NPC-held or owned kill: each share goes out as one `GrantXP`.
/// The share of the player who landed the killing blow goes through
/// `kill_xp_payout`, which keeps the pet `transfer_xp` scale and the zero and
/// overflow rules; every other share is sent as is.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
async fn grant_owned_kill_xp(
    target_eid: u32,
    attacker_id: u32,
    credit: KillCredit,
    base_xp: u64,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) {
    let set = match credit {
        KillCredit::Owned(set) => set,
        // Item 15: an NPC-held kill pays nobody.
        _ => {
            tracing::debug!(
                target: "abilities",
                event = "kill_xp_not_granted",
                reason = "npc_held",
                attacker = attacker_id,
                attacker_name = space_mgr.entity_label(attacker_id),
                target = target_eid,
                target_name = space_mgr.entity_label(target_eid),
                "Kill XP not granted: the NPC was held by an NPC"
            );
            return;
        }
    };
    let shares = xp_shares(base_xp, &set);
    if shares.is_empty() {
        let reason = if base_xp == 0 {
            "zero_xp"
        } else {
            "owner_absent"
        };
        tracing::info!(
            target: "abilities",
            event = "kill_xp_not_granted",
            reason,
            attacker = attacker_id,
            attacker_name = space_mgr.entity_label(attacker_id),
            target = target_eid,
            target_name = space_mgr.entity_label(target_eid),
            base_xp,
            "Kill XP not granted: no owner or member is in range"
        );
        return;
    }
    let killer = space_mgr.credit_recipient_quiet(attacker_id);
    let share_of = shares.len();
    for (recipient, share) in shares {
        let is_killer = killer == Some(recipient);
        let xp = if is_killer {
            match kill_xp_payout(space_mgr, attacker_id, share) {
                Ok(payout) => payout.xp,
                Err(no_xp) => {
                    log_share_not_granted(
                        no_xp.reason(),
                        recipient,
                        attacker_id,
                        target_eid,
                        space_mgr,
                    );
                    continue;
                }
            }
        } else if share == 0 {
            log_share_not_granted("zero_xp", recipient, attacker_id, target_eid, space_mgr);
            continue;
        } else if share > MAX_KILL_XP {
            log_share_not_granted("xp_overflow", recipient, attacker_id, target_eid, space_mgr);
            continue;
        } else {
            share
        };
        tracing::info!(
            target: "abilities",
            event = "kill_xp_granted",
            owned = true,
            share_of,
            attacker = attacker_id,
            attacker_name = space_mgr.entity_label(attacker_id),
            credited = recipient,
            via_pet = is_killer && recipient != attacker_id,
            target = target_eid,
            target_name = space_mgr.entity_label(target_eid),
            base_xp,
            xp,
            "Granting owned kill XP"
        );
        let sent = tx
            .send(CellToBaseMsg::GrantXP {
                entity_id: recipient,
                xp_amount: xp,
                // Mob-kill XP is not GM-sourced, so there is no GM feedback line.
                gm_feedback_to: None,
            })
            .await;
        if let Err(e) = sent {
            tracing::error!(
                target: "abilities",
                event = "kill_xp_send_failed",
                attacker = attacker_id,
                attacker_name = space_mgr.entity_label(attacker_id),
                credited = recipient,
                target = target_eid,
                target_name = space_mgr.entity_label(target_eid),
                xp,
                error = %e,
                "GrantXP send to base failed -- owned kill credit lost"
            );
        }
    }
}

/// Pays the kill when its target is owned or NPC-held and returns `true`.
/// A kill with no ownership state returns `false` and pays nothing here, so
/// the caller keeps the killing-blow rule.
///
/// OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.
pub(super) async fn grant_if_owned(
    target_eid: u32,
    attacker_id: u32,
    base_xp: u64,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) -> bool {
    let credit = kill_credit(space_mgr, target_eid);
    if matches!(credit, KillCredit::Legacy) {
        return false;
    }
    grant_owned_kill_xp(target_eid, attacker_id, credit, base_xp, tx, space_mgr).await;
    true
}

/// One share that paid nothing: `kill_xp_not_granted` with its reason. The
/// overflow and invalid-scale reasons are WARN, as on the legacy path; the
/// rest are INFO.
fn log_share_not_granted(
    reason: &'static str,
    recipient: u32,
    attacker_id: u32,
    target_eid: u32,
    space_mgr: &SpaceManager,
) {
    if matches!(reason, "xp_overflow" | "transfer_xp_invalid") {
        tracing::warn!(
            target: "abilities",
            event = "kill_xp_not_granted",
            reason,
            owned = true,
            credited = recipient,
            attacker = attacker_id,
            attacker_name = space_mgr.entity_label(attacker_id),
            target = target_eid,
            target_name = space_mgr.entity_label(target_eid),
            "Owned kill share paid no XP"
        );
        return;
    }
    tracing::info!(
        target: "abilities",
        event = "kill_xp_not_granted",
        reason,
        owned = true,
        credited = recipient,
        attacker = attacker_id,
        attacker_name = space_mgr.entity_label(attacker_id),
        target = target_eid,
        target_name = space_mgr.entity_label(target_eid),
        "Owned kill share paid no XP"
    );
}

/// Whether `entity_id` is in the same space as the corpse. A dead body keeps
/// its entity, so a corpse counts (item 5).
fn in_space(space_mgr: &SpaceManager, entity_id: u32, corpse: u32) -> bool {
    space_mgr.get_entity(entity_id).is_some()
        && space_mgr.get_entity_space_id(entity_id) == space_mgr.get_entity_space_id(corpse)
}

/// Whether `entity_id` is in the corpse's space within `range_m` (D-NM66).
fn in_range(space_mgr: &SpaceManager, corpse: u32, entity_id: u32, range_m: f32) -> bool {
    let (Some(p), Some(c)) = (
        space_mgr.get_entity(entity_id),
        space_mgr.get_entity(corpse),
    ) else {
        return false;
    };
    in_space(space_mgr, entity_id, corpse)
        && horizontal_distance(p.get_position(), c.get_position()) <= range_m
}
