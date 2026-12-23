//! The `S` to `D` switch and its reset (NX-14).

use std::time::Instant;

use tokio::sync::mpsc;

use crate::cell::abilities::wire_ledger::{self, WireCtx};
use crate::cell::abilities::WireRoute;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::{EntityNames, SpaceManager};

use super::super::fight_rules_kernel::{phase_step, PhaseStep};
use super::super::{nanos, nanos_since};
use super::phase_effects::{due, log_fx, send, sequence_args, TitanPhaseFx, RESEND_PERIOD};
use super::{is_titan, Phase, TitanState};

/// Sequence 3034, `Straegis-VFX.Str-TitanTransition` (kit-spec section 4).
const PHASE_TRANSITION_SEQUENCE: i32 = 3034;

fn log_change(names: EntityNames, entity_id: u32, from: Phase, to: Phase, cause: &'static str) {
    tracing::info!(
        target: "npc.creature",
        event = "creature_stance_changed",
        template_id = names.template_id,
        template_name = names.template_name,
        entity_id, // nt:id-only the titan's numeric entity id, no name in scope
        from = from.label(),
        to = to.label(),
        cause,
        "creature stance changed ({} to {})",
        from.label(),
        to.label(),
    );
}

/// Switch a Titan to phase `D` once, when its health reaches half.
pub(in crate::cell) async fn tick_phase(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    if !is_titan(npc) {
        return;
    }
    let Some(health) = npc.stats.get(cimmeria_entity::stats::HEALTH) else {
        return;
    };
    let (cur, max) = (health.cur, health.max);
    if !npc.extensions.contains::<TitanState>() {
        npc.extensions.insert(TitanState::default());
    }
    let in_d = npc
        .extensions
        .get::<TitanState>()
        .is_some_and(|state| state.phase == Phase::D);
    let sent_at = npc.extensions.get::<TitanPhaseFx>().map(|fx| fx.sent_at);
    let now = Instant::now();
    let step = phase_step(
        in_d,
        cur,
        max,
        sent_at.is_some(),
        sent_at.flatten().map(|at| nanos_since(at, now)),
        nanos(RESEND_PERIOD),
    );
    match step {
        PhaseStep::NothingDue => return,
        // Re-send the D effects once per period. The first send waits one tick
        // after 3034 (the switch tick), so the transition is not cut short.
        PhaseStep::SendEffects => {
            let first = sent_at.flatten().is_none();
            npc.extensions.insert(TitanPhaseFx { sent_at: Some(now) });
            let reason = if first {
                "phase_effects"
            } else {
                "phase_effects_resend"
            };
            send(npc_id, reason, tx, space_mgr).await;
            return;
        }
        PhaseStep::SwitchPhase => {}
    }
    if let Some(state) = npc.extensions.get_mut::<TitanState>() {
        state.phase = Phase::D;
    }
    let names = EntityNames::of(npc);
    log_change(names, npc_id, Phase::S, Phase::D, "health_below_50");
    npc.extensions.insert(TitanPhaseFx::default());
    log_fx(
        names,
        npc_id,
        "titan_phase_effects_started",
        "health_below_50",
    );

    wire_ledger::send(
        npc_id,
        crate::mercury::method_idx::ON_SEQUENCE,
        sequence_args(PHASE_TRANSITION_SEQUENCE, npc_id),
        WireRoute::SelfAndWitnesses,
        WireCtx::new("titan").reason("phase_transition"),
        tx,
        space_mgr,
    )
    .await;
}

/// Re-send the `D` effects while the Titan walks home (D-NM52): the effects
/// follow the authoritative state, which only ends at the leash reset, death
/// or despawn, not when the walk begins. No phase switch and no 3034.
pub(in crate::cell) async fn keep_phase_effects(
    npc_id: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    if !is_titan(npc) {
        return;
    }
    let now = Instant::now();
    let Some(fx) = npc.extensions.get_mut::<TitanPhaseFx>() else {
        return;
    };
    if !due(fx.sent_at, now) {
        return;
    }
    fx.sent_at = Some(now);
    send(npc_id, "phase_effects_hold", tx, space_mgr).await;
}

/// Back to phase `S` with the tasker cleared (leash reset or death). Logs only
/// when the phase was `D`.
pub(in crate::cell) fn on_reset(space_mgr: &mut SpaceManager, npc_id: u32, cause: &'static str) {
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    if npc.extensions.remove::<TitanPhaseFx>().is_some() {
        log_fx(
            EntityNames::of(npc),
            npc_id,
            "titan_phase_effects_stopped",
            cause,
        );
    }
    let Some(state) = npc.extensions.get_mut::<TitanState>() else {
        return;
    };
    let was = state.phase;
    state.phase = Phase::S;
    state.tasker = None;
    if was == Phase::D {
        let names = EntityNames::of(npc);
        log_change(names, npc_id, Phase::D, Phase::S, cause);
    }
}
