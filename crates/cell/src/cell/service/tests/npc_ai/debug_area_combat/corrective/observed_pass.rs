//! NM-D05-F1: `pass()` with the launches and messages kept. TEST ONLY.

use tokio::sync::mpsc;

use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// What one observed pass saw.
pub(super) struct PassLog {
    /// Abilities of `npc` on cooldown after the warmup tick: each is a launch
    /// in this pass (a warmup of 0 fires inside the AI tick and leaves no
    /// `pending_cast`, so the cooldown is the only launch signal).
    pub launched: Vec<i32>,
    /// Every message the pass sent, in order.
    pub msgs: Vec<CellToBaseMsg>,
}

/// One fight pass for `npc`, as `live_db::pass`: AI tick, warmup fired at
/// once, warmup tick; then the launches and messages are read; then the
/// cooldowns are cleared.
pub(super) async fn pass_observed(
    mgr: &mut SpaceManager,
    npc: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    rx: &mut mpsc::Receiver<CellToBaseMsg>,
) -> PassLog {
    let events =
        crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new());
    crate::cell::service::npc_ai::npc_ai_tick(tx, mgr, &events).await;
    // NM-A10 (wave A3): the aim gate holds a launch until the NPC faces its
    // target; without the 100 ms loop the pass must finish that turn, as
    // `live_db::pass` does, or the drone never launches and the test sees 0.
    super::super::aim::finish_aim(tx, mgr, &events).await;
    if let Some(pc) = mgr
        .get_entity_mut(npc)
        .and_then(|e| e.pending_cast.as_mut())
    {
        pc.fire_at = std::time::Instant::now();
    }
    crate::cell::abilities::warmup_tick(tx, mgr, &events).await;

    // Read before the reset below: the reset is what erases the cooldowns.
    let mut launched = Vec::new();
    if let Some(e) = mgr.get_entity(npc) {
        launched = e
            .abilities
            .known_ability_ids()
            .into_iter()
            .filter(|&id| e.abilities.is_on_cooldown(id))
            .collect();
        launched.sort_unstable();
    }
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    if let Some(e) = mgr.get_entity_mut(npc) {
        e.abilities = cimmeria_entity::abilities::AbilityManager::with_abilities(
            &e.abilities.known_ability_ids(),
        );
    }
    PassLog { launched, msgs }
}
