//! NM-A10: the shared helper for live-DB drivers that tick the AI without the
//! 100 ms loop.

use std::f32::consts::TAU;

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    npc_ai_tick, settle_facing, AimHeld, FacingGoal, NPC_AIM_TOLERANCE_RAD,
};
use crate::cell::space_manager::SpaceManager;

/// NM-A10: for drivers that call `npc_ai_tick` without the 100 ms loop (no
/// `facing_tick`, no retry sweep). The NPCs the aim gate held this tick are the
/// pending-retry NPCs whose `FacingGoal` is still more than
/// `NPC_AIM_TOLERANCE_RAD` from their yaw. Finish their turn and run the fight
/// pass again, so a fixture that is not about aim fires in the tick it always
/// did. A second `npc_ai_tick`, not `npc_ai_retry_sweep`: the sweep runs the
/// held NPCs in hash order, and the arena's NPC-vs-NPC fighters then give up on
/// `threat_empty` (the leash-loop guard fails). Call it right after
/// `npc_ai_tick`, before any drain or `pending_cast` edit.
pub(in crate::cell::service::tests::npc_ai) async fn finish_aim(
    tx: &mpsc::Sender<CellToBaseMsg>,
    mgr: &mut SpaceManager,
    events: &crate::cell::content::EngineEvents<'_>,
) {
    // NM-A10b: a deferred NPC holds `AimHeld`: the first forced pass turns it
    // into tolerance and holds it one more tick, the second fires. At most two.
    let deferred = mgr.pending_ai_retries.iter().any(|id| {
        mgr.get_entity(*id).is_some_and(|e| {
            e.extensions.contains::<AimHeld>()
                || e.extensions.get::<FacingGoal>().is_some_and(|g| {
                    let d = (g.0 - e.direction.y).rem_euclid(TAU);
                    d.min(TAU - d) > NPC_AIM_TOLERANCE_RAD
                })
        })
    });
    if !deferred {
        return;
    }
    for _ in 0..2 {
        settle_facing(mgr);
        npc_ai_tick(tx, mgr, events).await;
    }
}
