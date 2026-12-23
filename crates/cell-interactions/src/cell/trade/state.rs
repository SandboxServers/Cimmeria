//! Trade session state-machine helpers.
//!
//! Owns the lifecycle transitions on the two `CellEntity`s — opening a
//! session, applying proposals, tearing down on cancel/disconnect, and
//! the geometric proximity check.
//!
//! These functions don't talk to the wire directly; they mutate cell
//! state and then defer outbound serialization to [`super::wire`].

use std::collections::HashSet;

use cimmeria_entity::cell_entity::CellEntity;
use cimmeria_entity::trade::{TradeProposal, ETRADELOCKSTATE_NONE, ETRADERESULTS_CANCELLED};
use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

use super::trade_state_kernel::{self, BeginTradeDecision, TradeParty};
use super::wire::{send_on_trade_results, send_on_trade_state_to_both};
use super::MAX_INTERACT_DISTANCE;

/// Open a trade session between two entities. Performs the Python
/// `beginTrading` validation gauntlet: not already trading, not self,
/// partner exists and is a player in the same space within
/// MAX_INTERACT_DISTANCE, partner not already trading.
///
/// On success, writes `trade_partner_entity_id` + fresh empty
/// `trade_proposal` on BOTH entities and returns `true`.
pub fn begin_trading(entity_id: u32, partner_entity_id: i32, space_mgr: &mut SpaceManager) -> bool {
    // Gather every fact first; the verified kernel owns the refusal order.
    // Symmetric `is_player` gate — non-player partners are rejected, and the
    // same gate must apply to the caller. Without this, any non-player entity
    // that gets routed into this handler (e.g., an NPC granted a player_id by
    // a content-engine bug, or a future entity type that reuses cell methods)
    // could open a trade session from the server side. Python only reached
    // this code path from SGWPlayer.def-dispatched methods, so the guarantee
    // was structural; our Rust split routes inbound methods through `dispatch`
    // which does NOT enforce that structurally, so we enforce it here.
    let me = space_mgr.get_entity(entity_id);
    let partner = space_mgr.get_entity(partner_entity_id as u32);
    let party = |e: Option<&CellEntity>| TradeParty {
        found: e.is_some(),
        is_player: e.is_some_and(|e| e.is_player),
        in_trade: e.is_some_and(|e| e.trade_partner_entity_id.is_some()),
    };
    let (same_space, dist) = match (me, partner) {
        (Some(m), Some(p)) => (
            m.space_id == p.space_id,
            m.position.distance_squared_to(&p.position).sqrt(),
        ),
        _ => (false, 0.0),
    };
    let decision = trade_state_kernel::begin_trade_admission(
        i64::from(entity_id),
        i64::from(partner_entity_id),
        party(me),
        party(partner),
        same_space,
        dist > MAX_INTERACT_DISTANCE,
    );

    match decision {
        BeginTradeDecision::Accept => {}
        BeginTradeDecision::InvalidPartnerId => {
            tracing::warn!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id, // nt:id-only not a valid entity id, so nothing to name
                event = "trade.session_refused",
                "beginTrading: invalid id"
            );
            return false;
        }
        BeginTradeDecision::SelfTrade => {
            tracing::warn!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                event = "trade.session_refused",
                "beginTrading: cannot trade with self"
            );
            return false;
        }
        BeginTradeDecision::CallerMissing => {
            tracing::warn!(
                entity_id, // nt:id-only the caller entity is gone, nothing left to name
                event = "trade.session_refused",
                "beginTrading: caller entity not found"
            );
            return false;
        }
        BeginTradeDecision::CallerNotPlayer => {
            tracing::warn!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id,
                partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
                event = "trade.session_refused",
                "beginTrading: caller is not a player — rejecting"
            );
            return false;
        }
        BeginTradeDecision::CallerAlreadyTrading => {
            tracing::warn!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                event = "trade.session_refused",
                "beginTrading: caller already in another trade session"
            );
            return false;
        }
        BeginTradeDecision::PartnerMissing => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id, // nt:id-only the partner entity is gone, nothing left to name
                event = "trade.session_refused",
                "beginTrading: partner not found"
            );
            return false;
        }
        BeginTradeDecision::PartnerNotPlayer => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id,
                partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
                event = "trade.session_refused",
                "beginTrading: target is not a player"
            );
            return false;
        }
        BeginTradeDecision::SpaceMismatch => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id,
                partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
                event = "trade.session_refused",
                "beginTrading: partner in a different space"
            );
            return false;
        }
        BeginTradeDecision::OutOfRange => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id,
                partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
                dist,
                event = "trade.session_refused",
                "beginTrading: too far away"
            );
            return false;
        }
        BeginTradeDecision::PartnerAlreadyTrading => {
            tracing::info!(
                entity_id,
                entity_name = space_mgr.entity_names(entity_id).entity_name,
                partner_entity_id,
                partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
                event = "trade.session_refused",
                "beginTrading: partner already trading"
            );
            return false;
        }
    }

    // All validations passed — wire both sides into the session.
    if let Some(me) = space_mgr.get_entity_mut(entity_id) {
        me.trade_partner_entity_id = Some(partner_entity_id as u32);
        me.trade_proposal = Some(TradeProposal::default());
    }
    if let Some(p) = space_mgr.get_entity_mut(partner_entity_id as u32) {
        p.trade_partner_entity_id = Some(entity_id);
        p.trade_proposal = Some(TradeProposal::default());
    }
    let who = space_mgr.player_identity(entity_id);
    let target = space_mgr.player_identity(partner_entity_id as u32);
    tracing::info!(
        event = "trade.session_opened",
        account_id = who.account_id,
        account_name = who.account_name,
        player_id = who.player_id,
        player_name = who.player_name,
        target_account_id = target.account_id,
        target_account_name = target.account_name,
        target_player_id = target.player_id,
        target_player_name = target.player_name,
        entity_id,
        entity_name = space_mgr.entity_names(entity_id).entity_name,
        partner_entity_id,
        partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
        "trade session opened"
    );
    true
}

/// Apply a new proposal to `entity_id`'s side. Returns `false` if the
/// version check fails (stale proposal — typically a replayed packet).
///
/// On success, both sides' `lock_state` is reset to `None` and the
/// updated `onTradeState` is fanned out to both clients.
pub async fn apply_proposal(
    entity_id: u32,
    partner_entity_id: i32,
    new_proposal: TradeProposal,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    // Per Trade.py:35-38: must monotonically bump version by 1.
    // A proposal already at `i32::MAX` has no next version, so it is refused
    // rather than wrapped.
    let current_version = space_mgr
        .get_entity(entity_id)
        .and_then(|e| e.trade_proposal.as_ref().map(|p| p.version));
    let has_proposal = current_version.is_some();
    let current_version = current_version.unwrap_or(0);
    if !trade_state_kernel::proposal_version_accepted(
        has_proposal,
        current_version,
        new_proposal.version,
    ) {
        let expected_version =
            trade_state_kernel::expected_proposal_version(has_proposal, current_version);
        tracing::warn!(
            entity_id,
            entity_name = space_mgr.entity_names(entity_id).entity_name,
            partner_entity_id,
            partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
            got = new_proposal.version,
            expected = expected_version,
            "applyProposal: bad version"
        );
        return false;
    }

    // De-duplicate item instances (Trade.py:53-58). A client sending the
    // same instance twice gets the second occurrence dropped silently —
    // INTENTIONAL Python parity, not an oversight. The partner's UI will
    // show fewer items than the actor's proposal claimed (the actor sent
    // `[A, A, A]` but the partner sees `[A]` after dedup); this is fine
    // because (a) the partner only commits after they personally lock,
    // so the visible-count mismatch is observable before any goods move,
    // and (b) the base-side atomic commit also dedups in `lock_items`
    // and rejects duplicate instance_ids outright — so even if a
    // hostile client managed to bypass cell-side dedup, the swap cannot
    // double-spend. We DON'T validate item ownership / canSell() here —
    // base-side commit re-validates against the DB inside the FOR UPDATE
    // transaction, which is the only TOCTOU-safe point to check.
    let mut seen = HashSet::with_capacity(new_proposal.items.len());
    let deduped_items: Vec<_> = new_proposal
        .items
        .iter()
        .filter(|it| seen.insert(it.instance_id))
        .copied()
        .collect();

    // Commit the new proposal on the actor; reset both sides' locks.
    let reset_lock = trade_state_kernel::lock_state_after_proposal_change();
    if let Some(me) = space_mgr.get_entity_mut(entity_id) {
        if let Some(p) = me.trade_proposal.as_mut() {
            p.version = new_proposal.version;
            p.cash = new_proposal.cash;
            p.items = deduped_items;
            p.lock_state = reset_lock;
        }
    }
    if let Some(partner) = space_mgr.get_entity_mut(partner_entity_id as u32) {
        if let Some(p) = partner.trade_proposal.as_mut() {
            p.lock_state = reset_lock;
        }
    }

    // Broadcast onTradeState to both sides.
    send_on_trade_state_to_both(entity_id, partner_entity_id, tx, space_mgr).await;
    true
}

/// Whether both participants are at `LockedAndConfirmed`, the point where the
/// trade may be handed to the base for commit. A missing entity or proposal
/// counts as `None`.
pub fn both_sides_confirmed(
    entity_id: u32,
    partner_entity_id: i32,
    space_mgr: &SpaceManager,
) -> bool {
    let lock_of = |id: u32| {
        space_mgr
            .get_entity(id)
            .and_then(|e| e.trade_proposal.as_ref())
            .map_or(ETRADELOCKSTATE_NONE, |p| p.lock_state)
    };
    trade_state_kernel::both_confirmed(lock_of(entity_id), lock_of(partner_entity_id as u32))
}

/// Clear the trade state on both participants. Called from cancel /
/// commit / disconnect paths.
pub fn clear_trade_state(entity_id: u32, partner_entity_id: i32, space_mgr: &mut SpaceManager) {
    if let Some(e) = space_mgr.get_entity_mut(entity_id) {
        e.trade_partner_entity_id = None;
        e.trade_proposal = None;
    }
    if let Some(p) = space_mgr.get_entity_mut(partner_entity_id as u32) {
        p.trade_partner_entity_id = None;
        p.trade_proposal = None;
    }
}

/// Tear down a session and notify both clients with `onTradeResults(result)`.
///
/// `reason` names why the session ended (`user_cancel`, `bad_proposal`,
/// `out_of_range`, `handoff_out_of_range`, `disconnect`, `send_failed`) and
/// is logged on the `trade.session_cancelled` row.
pub async fn cancel_session(
    entity_id: u32,
    partner_entity_id: i32,
    result: i32,
    reason: &'static str,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    // Read identity before the clear so the row still names both players.
    let who = space_mgr.player_identity(entity_id);
    let target = space_mgr.player_identity(partner_entity_id as u32);
    clear_trade_state(entity_id, partner_entity_id, space_mgr);
    // Each player sees their partner's entity id in the wire payload.
    send_on_trade_results(entity_id, partner_entity_id, result, tx).await;
    send_on_trade_results(partner_entity_id as u32, entity_id as i32, result, tx).await;
    tracing::info!(
        event = "trade.session_cancelled",
        reason,
        account_id = who.account_id,
        account_name = who.account_name,
        player_id = who.player_id,
        player_name = who.player_name,
        target_account_id = target.account_id,
        target_account_name = target.account_name,
        target_player_id = target.player_id,
        target_player_name = target.player_name,
        entity_id,
        entity_name = space_mgr.entity_names(entity_id).entity_name,
        partner_entity_id,
        partner_entity_name = space_mgr.entity_names(partner_entity_id as u32).entity_name,
        result,
        "trade session cancelled"
    );
}

/// Public entry point for the disconnect / DestroyEntity hook in
/// `service::base_messages`. If the entity has an open trade, this
/// closes it with `Cancelled` (NOT `Completed` — disconnect is a fault
/// path, not a user-initiated cancel).
///
/// Returns `Some(partner_entity_id)` so the caller can correlate logs.
pub async fn cancel_trade_on_disconnect(
    entity_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> Option<u32> {
    let partner = space_mgr.get_entity(entity_id)?.trade_partner_entity_id?;
    cancel_session(
        entity_id,
        partner as i32,
        ETRADERESULTS_CANCELLED,
        "disconnect",
        tx,
        space_mgr,
    )
    .await;
    Some(partner)
}

/// Whether the two participants are within `MAX_INTERACT_DISTANCE` AND
/// in the same space. `false` whenever either side cannot be looked up
/// (treat missing entities as out-of-range so we tear down cleanly).
///
/// Distance is 3D (includes Y/elevation) by convention — matches Python
/// `Atrea.utils.distance3d` used throughout the original cell, and the
/// same metric vendor / dialog / loot interactions use. A player on a
/// balcony 4m above another player is "in range" if they're within
/// 3m horizontally; a player on a balcony 6m above is not. Switching
/// to a 2D (horizontal-only) check would diverge from every other
/// interaction range gate in the codebase — out of scope for this PR.
pub fn partners_in_range(entity_id: u32, partner_entity_id: i32, space_mgr: &SpaceManager) -> bool {
    let me = match space_mgr.get_entity(entity_id) {
        Some(e) => e,
        None => return false,
    };
    let partner = match space_mgr.get_entity(partner_entity_id as u32) {
        Some(e) => e,
        None => return false,
    };
    if me.space_id != partner.space_id {
        return false;
    }
    me.position.distance_squared_to(&partner.position).sqrt() <= MAX_INTERACT_DISTANCE
}

#[cfg(test)]
mod tests {
    use cimmeria_entity::trade::{ETRADELOCKSTATE_LOCKED, ETRADELOCKSTATE_LOCKED_AND_CONFIRMED};

    use super::super::tests::make_two_players;
    use super::*;
    use crate::test_support::make_space_manager;

    fn set_proposal(mgr: &mut SpaceManager, id: u32, version: i32, lock_state: i8) {
        let proposal = mgr
            .get_entity_mut(id)
            .and_then(|e| e.trade_proposal.as_mut())
            .expect("open session");
        proposal.version = version;
        proposal.lock_state = lock_state;
    }

    fn proposal_of(mgr: &SpaceManager, id: u32) -> (i32, i8) {
        let proposal = mgr
            .get_entity(id)
            .and_then(|e| e.trade_proposal.as_ref())
            .expect("open session");
        (proposal.version, proposal.lock_state)
    }

    fn offer(version: i32) -> TradeProposal {
        TradeProposal {
            version,
            ..TradeProposal::default()
        }
    }

    #[test]
    fn begin_trading_accepts_the_exact_range_limit_and_refuses_beyond_it() {
        let mut mgr = make_space_manager();
        make_two_players(&mut mgr, 1, 2, MAX_INTERACT_DISTANCE);
        assert!(begin_trading(1, 2, &mut mgr));

        let mut mgr = make_space_manager();
        make_two_players(&mut mgr, 1, 2, MAX_INTERACT_DISTANCE + 0.01);
        assert!(!begin_trading(1, 2, &mut mgr));
        assert!(mgr.get_entity(1).unwrap().trade_proposal.is_none());
        assert!(mgr.get_entity(2).unwrap().trade_proposal.is_none());
    }

    #[test]
    fn begin_trading_refuses_non_positive_self_and_unknown_partner_ids() {
        let mut mgr = make_space_manager();
        make_two_players(&mut mgr, 1, 2, 1.0);
        for partner in [i32::MIN, -1, 0, 1, i32::MAX] {
            assert!(!begin_trading(1, partner, &mut mgr), "partner {partner}");
        }
        assert!(mgr.get_entity(1).unwrap().trade_partner_entity_id.is_none());
    }

    #[tokio::test]
    async fn apply_proposal_takes_only_the_next_version_and_never_wraps() {
        let (tx, _rx) = mpsc::channel(16);
        let mut mgr = make_space_manager();
        make_two_players(&mut mgr, 1, 2, 1.0);
        assert!(begin_trading(1, 2, &mut mgr));
        set_proposal(&mut mgr, 1, 0, ETRADELOCKSTATE_LOCKED);
        set_proposal(&mut mgr, 2, 0, ETRADELOCKSTATE_LOCKED);

        // A replay and a skip are both refused and leave the locks alone.
        assert!(!apply_proposal(1, 2, offer(0), &tx, &mut mgr).await);
        assert!(!apply_proposal(1, 2, offer(2), &tx, &mut mgr).await);
        assert_eq!(proposal_of(&mgr, 2), (0, ETRADELOCKSTATE_LOCKED));

        assert!(apply_proposal(1, 2, offer(1), &tx, &mut mgr).await);
        assert_eq!(proposal_of(&mgr, 1), (1, ETRADELOCKSTATE_NONE));
        assert_eq!(proposal_of(&mgr, 2), (0, ETRADELOCKSTATE_NONE));

        set_proposal(&mut mgr, 1, i32::MAX, ETRADELOCKSTATE_NONE);
        for version in [i32::MIN, 0, i32::MAX] {
            assert!(!apply_proposal(1, 2, offer(version), &tx, &mut mgr).await);
        }
        assert_eq!(proposal_of(&mgr, 1).0, i32::MAX);
    }

    #[test]
    fn both_sides_confirmed_needs_both_locked_and_confirmed() {
        let mut mgr = make_space_manager();
        make_two_players(&mut mgr, 1, 2, 1.0);
        assert!(!both_sides_confirmed(1, 2, &mgr), "no session yet");
        assert!(begin_trading(1, 2, &mut mgr));

        set_proposal(&mut mgr, 1, 0, ETRADELOCKSTATE_LOCKED_AND_CONFIRMED);
        set_proposal(&mut mgr, 2, 0, ETRADELOCKSTATE_LOCKED);
        assert!(!both_sides_confirmed(1, 2, &mgr));

        set_proposal(&mut mgr, 2, 0, ETRADELOCKSTATE_LOCKED_AND_CONFIRMED);
        assert!(both_sides_confirmed(1, 2, &mgr));
        assert!(!both_sides_confirmed(1, 3, &mgr), "missing partner");
    }
}
