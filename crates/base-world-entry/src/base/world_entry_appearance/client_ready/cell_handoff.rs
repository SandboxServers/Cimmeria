//! Ordered, session-bound base-to-cell world-entry handoff. What makes a session
//! the same world entry is verified in base-session's `session_match_kernel.pf`.

use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;

use cimmeria_base_session::base::helpers::derive_letter_turn_in_token;
use cimmeria_base_session::base::helpers::session_match_kernel::{
    self as rules, EntryFacts, LiveOwner,
};
use cimmeria_wire::cell::messages::{
    BaseToCellMsg, LetterTurnInEntryEpoch, LetterTurnInSession, LetterTurnInToken,
};
use tokio::sync::mpsc;

use super::super::super::ConnectedClientState;
use crate::base::PendingClientReadyInfo;

static NEXT_ENTRY_EPOCH: AtomicU64 = AtomicU64::new(0);

pub(super) fn assign_entry_epoch(
    state: &mut ConnectedClientState,
) -> Option<LetterTurnInEntryEpoch> {
    state.extensions.remove::<LetterTurnInEntryEpoch>();
    let prior = NEXT_ENTRY_EPOCH
        .fetch_update(Ordering::AcqRel, Ordering::Acquire, |value| {
            rules::next_epoch(value)
        })
        .ok()?;
    let epoch = LetterTurnInEntryEpoch::new(rules::next_epoch(prior)?);
    state.extensions.insert(epoch);
    Some(epoch)
}

/// Identity captured with the pending finalization under one session lock.
#[derive(Clone)]
pub(super) struct SessionSnapshot {
    cancelled: Arc<AtomicBool>,
    generation: Instant,
    token: LetterTurnInToken,
    epoch: LetterTurnInEntryEpoch,
}

impl SessionSnapshot {
    pub(super) fn capture(
        state: &ConnectedClientState,
        pending: Option<&PendingClientReadyInfo>,
    ) -> Option<Self> {
        let pending = pending?;
        let epoch = *state.extensions.get::<LetterTurnInEntryEpoch>()?;
        let snapshot = Self {
            cancelled: Arc::clone(&state.cancelled),
            generation: state.connected_at,
            token: derive_letter_turn_in_token(&state.key),
            epoch,
        };
        snapshot
            .matches(state, pending.entity_id, pending.player_id)
            .then_some(snapshot)
    }

    pub(super) fn matches(
        &self,
        state: &ConnectedClientState,
        entity_id: u32,
        player_id: i32,
    ) -> bool {
        let facts = EntryFacts {
            same_connection: Arc::ptr_eq(&self.cancelled, &state.cancelled),
            canceled: state.cancelled.load(Ordering::Acquire),
            same_login_time: state.connected_at == self.generation,
            same_key: derive_letter_turn_in_token(&state.key) == self.token,
            epoch: state
                .extensions
                .get::<LetterTurnInEntryEpoch>()
                .map(|epoch| epoch.value()),
        };
        rules::same_entry(
            facts,
            self.epoch.value(),
            entity_id,
            player_id,
            LiveOwner::of(state),
        )
    }

    pub(super) fn is_current(
        &self,
        connected: &Arc<Mutex<HashMap<SocketAddr, ConnectedClientState>>>,
        addr: SocketAddr,
        entity_id: u32,
        player_id: i32,
    ) -> bool {
        connected.lock().ok().and_then(|clients| {
            clients
                .get(&addr)
                .map(|state| self.matches(state, entity_id, player_id))
        }) == Some(true)
    }
}

/// Context for three ordered sends, with one live-session guard per permit.
pub(super) struct HandoffContext<'a> {
    pub addr: SocketAddr,
    pub connected: &'a Arc<Mutex<HashMap<SocketAddr, ConnectedClientState>>>,
    pub tx: &'a mpsc::Sender<BaseToCellMsg>,
    pub session: &'a SessionSnapshot,
    pub entity_id: u32,
    pub player_id: i32,
    pub account_id: u32,
    pub account_name: Option<&'a str>,
    pub player_name: Option<&'a str>,
    pub world_name: &'a str,
}

enum SendOutcome {
    Sent,
    Replaced,
    Closed,
}

impl HandoffContext<'_> {
    async fn send(&self, msg: BaseToCellMsg) -> SendOutcome {
        let Ok(permit) = self.tx.reserve().await else {
            return SendOutcome::Closed;
        };
        #[cfg(test)]
        match msg {
            BaseToCellMsg::ConnectEntity { .. } => {
                super::session_token_tests::pause_after(self.addr, "connect_permit_acquired").await;
            }
            BaseToCellMsg::AdvanceRingDestination { .. } => {
                super::session_token_tests::pause_after(self.addr, "ring_permit_acquired").await;
            }
            _ => {}
        }
        let Ok(clients) = self.connected.lock() else {
            return SendOutcome::Replaced;
        };
        if !clients
            .get(&self.addr)
            .is_some_and(|c| self.session.matches(c, self.entity_id, self.player_id))
        {
            return SendOutcome::Replaced;
        }
        permit.send(msg);
        SendOutcome::Sent
    }
}

pub(super) async fn send_handoff(
    ctx: HandoffContext<'_>,
    init: BaseToCellMsg,
    advance_ring_destination_id: Option<i32>,
) -> bool {
    match ctx
        .send(BaseToCellMsg::ConnectEntity {
            entity_id: ctx.entity_id,
        })
        .await
    {
        SendOutcome::Sent => {}
        SendOutcome::Replaced => return false,
        SendOutcome::Closed => {
            tracing::error!(
                entity_id = ctx.entity_id,
                entity_name = ctx.player_name,
                account_id = ctx.account_id,
                account_name = ctx.account_name,
                player_id = ctx.player_id,
                player_name = ctx.player_name,
                "ConnectEntity: base→cell send failed -- cell will not see this player, all AoI traffic will drop: channel closed"
            );
            return false;
        }
    }
    #[cfg(test)]
    super::session_token_tests::pause_after(ctx.addr, "after_connect").await;

    let token = BaseToCellMsg::LetterTurnInSession {
        entity_id: ctx.entity_id,
        session: LetterTurnInSession {
            player_id: ctx.player_id,
            token: ctx.session.token,
            generation: ctx.session.generation,
            epoch: ctx.session.epoch,
        },
    };
    match ctx.send(token).await {
        SendOutcome::Sent => {}
        SendOutcome::Replaced => return false,
        SendOutcome::Closed => {
            tracing::error!(
                entity_id = ctx.entity_id,
                entity_name = ctx.player_name,
                player_id = ctx.player_id,
                player_name = ctx.player_name,
                "LetterTurnInSession: base→cell send failed -- withholding InitPlayerState: channel closed"
            );
            return false;
        }
    }
    #[cfg(test)]
    super::session_token_tests::pause_after(ctx.addr, "after_token").await;

    match ctx.send(init).await {
        SendOutcome::Sent => {}
        SendOutcome::Replaced => return false,
        SendOutcome::Closed => {
            tracing::error!(
                entity_id = ctx.entity_id,
                entity_name = ctx.player_name,
                account_id = ctx.account_id,
                account_name = ctx.account_name,
                player_id = ctx.player_id,
                player_name = ctx.player_name,
                world = ctx.world_name,
                "InitPlayerState: base→cell send failed -- player loaded with empty mission/ability state: channel closed"
            );
            return false;
        }
    }
    #[cfg(test)]
    super::session_token_tests::pause_after(ctx.addr, "after_init").await;

    if let Some(region_id) = advance_ring_destination_id {
        match ctx
            .send(BaseToCellMsg::AdvanceRingDestination {
                entity_id: ctx.entity_id,
                region_id,
            })
            .await
        {
            SendOutcome::Sent => {}
            SendOutcome::Replaced => return false,
            SendOutcome::Closed => {
                tracing::error!(
                    entity_id = ctx.entity_id,
                    entity_name = ctx.player_name,
                    region_id, // nt:id-only ring region index, the base holds no region names
                    "AdvanceRingDestination: base→cell send failed -- ring FSM stuck, player invisible to other ring riders: channel closed"
                );
            }
        }
    }
    ctx.session
        .is_current(ctx.connected, ctx.addr, ctx.entity_id, ctx.player_id)
}
