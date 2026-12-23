//! The pre-game minigame dialog (MG-21, D-MG19): the optional step between a
//! launch and the `StartMinigame` message.
//!
//! With the dialog switch on, a launch stores a [`PendingOffer`] and shows the
//! client its pre-game dialog (client 53). The player answers with cell 24
//! (`startMinigame`, [`accept_offer`]) or cell 30 (`minigameStartCancel`,
//! [`cancel_offer`]). With the switch off, [`start_or_offer`] is the direct
//! launch of MG-22.
//!
//! Two deviations from the original flow, both deliberate: the hold is taken
//! at launch, not when the dialog opens, and expiry is checked lazily when
//! cell 24 arrives. An unanswered dialog therefore never locks a player.

use std::collections::HashMap;
use std::time::{Duration, Instant};

use cimmeria_wire::cell::client_methods::minigame::{
    ON_START_MINIGAME_DIALOG, ON_START_MINIGAME_DIALOG_CLOSE,
};
use cimmeria_wire::mercury::write_wstring;
use cimmeria_wire::state_field::{BSF_DEAD, BSF_PLAYING_MINIGAME};
use tokio::sync::mpsc;

use super::launch_rules_kernel::{accept_check, queued_check, StartCheck};
use super::{launch_minigame, MinigameLaunchRequest, MINIGAME_TECH_COMPETENCY};
use crate::cell::duel::kernel_time::nanos_left;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// How long an offer waits for the player's answer.
pub const OFFER_TTL: Duration = Duration::from_secs(60);

/// The most launches the queue holds at once (MG-24 review, F3). One entity
/// queues at most one (see [`MinigameLaunchState::enqueue`]), so this bounds
/// a burst of casts across many entities between two drains.
pub const MAX_QUEUED_LAUNCHES: usize = 64;

/// The offers waiting on a player's answer, and the launches queued behind
/// them (MG-24 fills the queue).
#[derive(Debug, Default)]
pub struct MinigameLaunchState {
    /// Open offers by entity id; a newer offer replaces the old one.
    pub offers: HashMap<u32, PendingOffer>,
    /// Launches waiting their turn.
    pub queue: Vec<MinigameLaunchRequest>,
    /// The space each queued launch's entity was in when it was queued, by
    /// entity id. The drain refuses a launch whose entity has since moved.
    pub queued_spaces: HashMap<u32, u32>,
}

impl MinigameLaunchState {
    /// Queue `req` for the entity it names, made while the entity was in
    /// `space_id`. Refused with `queue_full` when the queue holds
    /// [`MAX_QUEUED_LAUNCHES`]; nothing is queued then. The one-launch-per-
    /// caster rule is the effect script's (it checks the queue before it
    /// calls this), and the drain re-checks each launch.
    pub fn enqueue(
        &mut self,
        req: MinigameLaunchRequest,
        space_id: u32,
    ) -> Result<(), &'static str> {
        if self.queue.len() >= MAX_QUEUED_LAUNCHES {
            return Err("queue_full");
        }
        self.queued_spaces.insert(req.entity_id, space_id);
        self.queue.push(req);
        Ok(())
    }
}

/// A launch the player has been asked to confirm. `space_id` is the space the
/// entity was in when the dialog opened; accept refuses if it has moved.
#[derive(Debug, Clone)]
pub struct PendingOffer {
    pub req: MinigameLaunchRequest,
    pub space_id: u32,
    pub expires_at: Instant,
}

/// Off: launch now, as MG-22 does. On: store the offer (expiring after
/// [`OFFER_TTL`]) and send client 53. True when the launch was sent or the
/// dialog was shown.
pub async fn start_or_offer(
    req: MinigameLaunchRequest,
    start_dialog: bool,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    if !start_dialog {
        return launch_minigame(req, tx, space_mgr).await;
    }
    let entity_id = req.entity_id;
    if space_mgr.get_entity(entity_id).is_none() {
        tracing::warn!(
            entity_id,
            entity_name = space_mgr.entity_names(entity_id).entity_name,
            game_name = %req.game_name,
            reason = "entity_missing",
            "StartMinigame: entity not in the cell -- start dialog not shown"
        );
        return false;
    }
    let args = dialog_args(&req);
    if let Err(e) = tx
        .send(CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index: ON_START_MINIGAME_DIALOG,
            args,
        })
        .await
    {
        tracing::warn!(
            entity_id,
            entity_name = space_mgr.entity_names(entity_id).entity_name,
            game_name = %req.game_name,
            reason = "cell_to_base_send_failed",
            "StartMinigame: start dialog not sent -- minigame will not launch: {e}"
        );
        return false;
    }
    let expires_at = Instant::now() + OFFER_TTL;
    let space_id = space_mgr
        .entity_space
        .get(&entity_id)
        .copied()
        .unwrap_or_default();
    space_mgr.minigame_launch.offers.insert(
        entity_id,
        PendingOffer {
            req,
            space_id,
            expires_at,
        },
    );
    true
}

/// Cell 24. A live offer launches with source `"start_dialog"`. A missing or
/// expired offer, an offer whose entity now has another player or is dead or
/// has left its space, or a player already in a minigame, sends client 54 and
/// logs a WARN. True only when the launch was sent.
pub async fn accept_offer(
    entity_id: u32,
    now: Instant,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) -> bool {
    let Some(offer) = space_mgr.minigame_launch.offers.remove(&entity_id) else {
        return refuse_offer(entity_id, "no_offer", tx, space_mgr).await;
    };
    let entity = space_mgr.get_entity(entity_id);
    let check = accept_check(
        nanos_left(offer.expires_at, now),
        // Fails closed: an entity with no player id never matches an offer.
        entity.is_some_and(|e| e.player_id == Some(offer.req.player_id)),
        entity.is_some_and(|e| e.state_field & BSF_DEAD != 0),
        space_mgr.entity_space.get(&entity_id) == Some(&offer.space_id),
        entity.is_some_and(|e| e.state_field & BSF_PLAYING_MINIGAME != 0),
    );
    let refusal = match check {
        StartCheck::MayStart | StartCheck::OfferPending => None,
        StartCheck::OfferExpired => Some("offer_expired"),
        StartCheck::PlayerMismatch => Some("player_mismatch"),
        StartCheck::PlayerDead | StartCheck::PlayerMoved => Some("stale_offer"),
        StartCheck::AlreadyPlaying => Some("already_playing"),
    };
    if let Some(reason) = refusal {
        return refuse_offer(entity_id, reason, tx, space_mgr).await;
    }
    let req = MinigameLaunchRequest {
        source: "start_dialog",
        ..offer.req
    };
    launch_minigame(req, tx, space_mgr).await
}

/// Cell 30. Remove the offer, INFO when one existed. Nothing is sent: no 54,
/// no chains and no base message.
pub fn cancel_offer(entity_id: u32, space_mgr: &mut SpaceManager) -> bool {
    let Some(offer) = space_mgr.minigame_launch.offers.remove(&entity_id) else {
        return false;
    };
    tracing::info!(
        entity_id,
        entity_name = space_mgr.entity_names(entity_id).entity_name,
        game_name = %offer.req.game_name,
        reason = "player_cancelled",
        "StartMinigame: start dialog cancelled"
    );
    true
}

/// WARN with `reason`, then send client 54 so the client closes its dialog.
async fn refuse_offer(
    entity_id: u32,
    reason: &'static str,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &SpaceManager,
) -> bool {
    tracing::warn!(
        entity_id,
        entity_name = space_mgr.entity_names(entity_id).entity_name,
        reason,
        "StartMinigame: start dialog answer refused"
    );
    if let Err(e) = tx
        .send(CellToBaseMsg::EntityMethodCall {
            entity_id,
            method_index: ON_START_MINIGAME_DIALOG_CLOSE,
            args: Vec::new(),
        })
        .await
    {
        tracing::warn!(
            entity_id,
            entity_name = space_mgr.entity_names(entity_id).entity_name,
            reason = "cell_to_base_send_failed",
            "StartMinigame: dialog close not sent: {e}"
        );
    }
    false
}

/// Start every launch an effect script queued (MG-24), in queue order, through
/// [`start_or_offer`], so the dialog switch applies to ability launches too.
/// The queue is taken first: a launch queued while draining waits for the
/// next drain. Called by combat after the effects of a tick or flush resolve.
/// A launch is checked again here, when it starts: see [`drain_refusal`].
pub async fn drain_launch_queue(tx: &mpsc::Sender<CellToBaseMsg>, space_mgr: &mut SpaceManager) {
    let queued = std::mem::take(&mut space_mgr.minigame_launch.queue);
    let spaces = std::mem::take(&mut space_mgr.minigame_launch.queued_spaces);
    let start_dialog = cimmeria_entity::minigame_feature::start_dialog();
    for req in queued {
        let queued_space = spaces.get(&req.entity_id).copied();
        if let Some(reason) = drain_refusal(&req, queued_space, space_mgr) {
            tracing::warn!(
                entity_id = req.entity_id,
                entity_name = space_mgr.entity_names(req.entity_id).entity_name,
                player_id = req.player_id, // nt:id-only the player's name is not held on this path
                game_name = %req.game_name,
                source = req.source,
                reason,
                "StartMinigame: queued launch refused when it came to start"
            );
            continue;
        }
        start_or_offer(req, start_dialog, tx, space_mgr).await;
    }
}

/// Why a queued launch must not start now (MG-24 review, F2 and F3), or
/// `None` to start it. The queue is checked at queue time, but a launch can
/// wait for the next drain: a caster may have died, moved, or left the
/// player's entity id to someone else, and an earlier launch in the same
/// drain may have taken the hold or the open offer. `queued_space` is the
/// space the launch was queued in, when it was queued through
/// [`MinigameLaunchState::enqueue`]. A missing entity is left to
/// [`launch_minigame`], which refuses it.
pub(super) fn drain_refusal(
    req: &MinigameLaunchRequest,
    queued_space: Option<u32>,
    space_mgr: &SpaceManager,
) -> Option<&'static str> {
    let entity = space_mgr.get_entity(req.entity_id)?;
    let check = queued_check(
        entity.player_id == Some(req.player_id),
        entity.state_field & BSF_DEAD != 0,
        queued_space.is_none_or(|s| space_mgr.entity_space.get(&req.entity_id) == Some(&s)),
        entity.state_field & BSF_PLAYING_MINIGAME != 0,
        space_mgr
            .minigame_launch
            .offers
            .contains_key(&req.entity_id),
    );
    match check {
        StartCheck::MayStart | StartCheck::OfferExpired => None,
        StartCheck::PlayerMismatch => Some("player_mismatch"),
        StartCheck::PlayerDead => Some("caster_dead"),
        StartCheck::PlayerMoved => Some("stale_queue"),
        StartCheck::AlreadyPlaying => Some("already_playing"),
        StartCheck::OfferPending => Some("offer_pending"),
    }
}

/// The client 53 arguments in the order `onStartMinigameDialog` declares them:
/// `Name`, `Difficulty`, `TCLevel`, `Verb`, `ArchetypeBitfield`, `CanPlay`,
/// `CanCall`, `CanSpectate`. Strings are wide strings, integers little-endian.
fn dialog_args(req: &MinigameLaunchRequest) -> Vec<u8> {
    let mut buf = Vec::new();
    write_wstring(&mut buf, &req.game_name);
    write_wstring(&mut buf, &format!("Difficulty {}", req.difficulty));
    buf.extend_from_slice(&(MINIGAME_TECH_COMPETENCY as i32).to_le_bytes());
    write_wstring(&mut buf, &req.game_name);
    buf.extend_from_slice(&0xFFFF_i32.to_le_bytes());
    buf.push(1); // CanPlay
    buf.push(0); // CanCall
    buf.push(0); // CanSpectate
    buf
}
