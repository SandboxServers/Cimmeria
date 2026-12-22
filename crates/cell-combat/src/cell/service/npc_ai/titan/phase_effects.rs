//! The damaged-phase (`D`) Heart and Idle effects, route R2 (NM-D34-79e-2).
//!
//! No effect row: the server re-sends two `onSequence` ids while the Titan is
//! in `D`. The client loop ends by `pfx1LifeSpan`, so a stop is just "no more
//! sends" (leash reset, death).

use std::time::{Duration, Instant};

use tokio::sync::mpsc;

use crate::cell::abilities::wire_ledger::{self, WireCtx};
use crate::cell::abilities::WireRoute;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::{EntityNames, SpaceManager};

use super::super::fight_rules_kernel::{phase_step, PhaseStep};
use super::super::{nanos, nanos_since};

/// Sequences 3035 (HeartD) and 3036 (IdleD), `straegis_titan_events.sql`.
pub(super) const PHASE_EFFECT_SEQUENCES: [i32; 2] = [3035, 3036];
/// How often the pair is re-sent while in `D`. The period is a whole number of
/// the 2 s fight ticks, so the nominal gap equals the period. Provisional
/// (D-NM51), not the original timing: `due` runs only on the tick, so a 5 s
/// period fired on the third tick (6 s) and measured 7.17 to 7.91 s.
pub(super) const RESEND_PERIOD: Duration = Duration::from_secs(4);
/// Must match `pfx1LifeSpan` `8.0` in the seed.
pub(super) const LIFESPAN: Duration = Duration::from_secs(8);
// Re-sends ride the NPC fight tick, which runs every 2 s (`message_loop.rs`),
// so the worst-case gap is the period plus 2 s and must stay under the lifespan.
const _: () = assert!(RESEND_PERIOD.as_secs() + 2 < LIFESPAN.as_secs());

/// Entity extension: when the pair was last sent. Absent outside phase `D`.
#[derive(Debug, Default)]
pub(super) struct TitanPhaseFx {
    pub(super) sent_at: Option<Instant>,
}

/// The 26-byte `onSequence` args, NPC as source and target.
pub(super) fn sequence_args(sequence: i32, npc_id: u32) -> Vec<u8> {
    let mut args = Vec::with_capacity(26);
    args.extend_from_slice(&sequence.to_le_bytes()); // KismetEventSetSeqID
    args.extend_from_slice(&(npc_id as i32).to_le_bytes()); // SourceID
    args.extend_from_slice(&(npc_id as i32).to_le_bytes()); // TargetID
    args.push(1); // PrimaryTarget
    args.extend_from_slice(&0.0f32.to_le_bytes()); // ImpactTime
    args.extend_from_slice(&0u32.to_le_bytes()); // NameValuePairs count
    args.push(0); // ViewType
    args.extend_from_slice(&0i32.to_le_bytes()); // InstanceId
    args
}

/// Whether the pair is due: never sent, or a full period has passed.
pub(super) fn due(sent_at: Option<Instant>, now: Instant) -> bool {
    let sent_ago = sent_at.map(|at| nanos_since(at, now));
    // Only phase `D` has effects to re-send, and health plays no part in it.
    phase_step(true, 0, 0, true, sent_ago, nanos(RESEND_PERIOD)) == PhaseStep::SendEffects
}

/// Send both phase-D sequences to the Titan and its witnesses.
pub(super) async fn send(
    npc_id: u32,
    reason: &'static str,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    for sequence in PHASE_EFFECT_SEQUENCES {
        wire_ledger::send(
            npc_id,
            crate::mercury::method_idx::ON_SEQUENCE,
            sequence_args(sequence, npc_id),
            WireRoute::SelfAndWitnesses,
            WireCtx::new("titan").reason(reason),
            tx,
            space_mgr,
        )
        .await;
    }
}

/// `titan_phase_effects_started` / `_stopped` row.
pub(super) fn log_fx(names: EntityNames, entity_id: u32, event: &'static str, cause: &'static str) {
    tracing::info!(
        target: "npc.creature",
        event,
        template_id = names.template_id,
        template_name = names.template_name,
        entity_id, // nt:id-only the titan's numeric entity id, no name in scope
        cause,
        "titan phase effects ({})",
        event,
    );
}
