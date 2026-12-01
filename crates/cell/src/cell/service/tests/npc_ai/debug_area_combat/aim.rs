//! NM-A10: the shared helper for live-DB drivers that tick the AI without the
//! 100 ms loop.

use std::f32::consts::TAU;

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{
    npc_ai_retry_sweep, settle_facing, AimHeld, FacingGoal, NPC_AIM_TOLERANCE_RAD,
};
use crate::cell::space_manager::SpaceManager;

/// NM-A10: for drivers that call `npc_ai_tick` without the 100 ms loop (no
/// `facing_tick`, no retry sweep). The NPCs the aim gate held this tick are the
/// pending-retry NPCs whose `FacingGoal` is still more than
/// `NPC_AIM_TOLERANCE_RAD` from their yaw. Finish their turn and run the fight
/// pass again, so a fixture that is not about aim fires in the tick it always
/// did. It runs `npc_ai_retry_sweep`, as `message_loop` does (NM-A10c). Call it
/// right after `npc_ai_tick`, before any drain or `pending_cast` edit.
pub(in crate::cell::service::tests::npc_ai) async fn finish_aim(
    tx: &mpsc::Sender<CellToBaseMsg>,
    mgr: &mut SpaceManager,
    events: &crate::cell::content::EngineEvents<'_>,
) {
    // NM-A10b: a deferred NPC holds `AimHeld`: the first forced pass turns it
    // into tolerance and holds it one more tick, the second fires. At most two.
    // The held set is captured before the first settle, so only the NPCs the
    // gate held this tick have their retry deadlines forced, on both passes.
    let held: Vec<u32> = mgr
        .pending_ai_retries
        .iter()
        .copied()
        .filter(|id| {
            mgr.get_entity(*id).is_some_and(|e| {
                e.extensions.contains::<AimHeld>()
                    || e.extensions.get::<FacingGoal>().is_some_and(|g| {
                        let d = (g.0 - e.direction.y).rem_euclid(TAU);
                        d.min(TAU - d) > NPC_AIM_TOLERANCE_RAD
                    })
            })
        })
        .collect();
    if held.is_empty() {
        return;
    }
    for _ in 0..2 {
        settle_facing(mgr);
        for &id in &held {
            if let Some(e) = mgr.get_entity_mut(id) {
                e.ai_retry_at = Some(std::time::Instant::now());
            }
        }
        npc_ai_retry_sweep(tx, mgr, events).await;
    }
}
