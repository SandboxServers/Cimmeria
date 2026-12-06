//! NPC `onTargetUpdate` (NY-35). The client reads Being method 16 for any
//! being, not only the player, so an NPC's target is sent to its witnesses
//! when it changes: on aggro, on a switch inside the fight and cleared on
//! leash. The server used to send an NPC's target only as 0 at entity creation
//! and on death. The legacy sent it on every target change (`SGWBeing.py:500-512`,
//! EARLIEST LEGACY DATA). Pets are excluded: their target is the owner's fight.

use tokio::sync::mpsc;

use crate::cell::abilities::wire_ledger::{self, WireCtx};
use crate::cell::abilities::WireRoute;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// The target this NPC last showed its witnesses; `None` is the 0 the client
/// starts from. Kept in the entity's extensions, so it is built on first use.
#[derive(Default)]
struct ShownTarget(Option<u32>);

/// Shows `target` (or clears it with `None`) to the NPC's witnesses.
///
/// A send happens only when the value differs from the one last shown, or
/// when `force` is set (the aggro that puts the NPC into Fighting always
/// announces its target). A pet returns at once.
pub(in crate::cell::service::npc_ai) async fn show_target(
    npc_id: u32,
    target: Option<u32>,
    force: bool,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    if super::pet::is_pet(space_mgr, npc_id) {
        return;
    }
    let Some(npc) = space_mgr.get_entity_mut(npc_id) else {
        return;
    };
    if !npc.extensions.contains::<ShownTarget>() {
        npc.extensions.insert(ShownTarget::default());
    }
    let Some(shown) = npc.extensions.get_mut::<ShownTarget>() else {
        return;
    };
    if !force && shown.0 == target {
        return;
    }
    shown.0 = target;

    let args = target.map_or(0, |t| t as i32).to_le_bytes().to_vec();
    let reason = if target.is_some() {
        "target_shown"
    } else {
        "target_cleared"
    };
    tracing::debug!(
        target: "npc_ai",
        npc_id,
        npc_name = space_mgr.entity_label(npc_id),
        target_id = target,
        target_name = space_mgr.entity_label(target),
        reason,
        "NPC AI: onTargetUpdate to witnesses"
    );
    wire_ledger::send(
        npc_id,
        crate::mercury::method_idx::ON_TARGET_UPDATE,
        args,
        WireRoute::Witnesses,
        WireCtx::new("npc_ai").reason(reason),
        tx,
        space_mgr,
    )
    .await;
}

/// Forgets the target this NPC last showed, so its next target is sent again.
/// The respawn calls this: a respawned NPC is a new entity to its witnesses,
/// which start from 0 again.
pub fn forget_shown_target(npc: &mut cimmeria_entity::cell_entity::CellEntity) {
    npc.extensions.remove::<ShownTarget>();
}

/// Forgets the per-encounter extensions a fight left on this NPC: the Titan
/// state, the combat stance, the aim hold, the facing goal, the pre-turn hold,
/// the encounter ownership (NM-O03d) and the loot rights (NM-O03g). The respawn
/// calls this with
/// `forget_shown_target`, so a reused entity id inherits no encounter state
/// (NM-D38). Survivors, kept on purpose: `EntitySquad`,
/// `PhaseState`, `PetState`, the lab and training dummies, `RegenTelemetry`,
/// `ChainDebounce` (per-player click debounce) and the content `MovementHold`
/// (set by a chain, not by a fight).
pub fn forget_encounter_extensions(npc: &mut cimmeria_entity::cell_entity::CellEntity) {
    super::titan::forget_titan_state(npc);
    npc.extensions
        .remove::<super::combat_stance::NpcCombatStance>();
    npc.extensions.remove::<super::facing_gate::AimHeld>();
    npc.extensions.remove::<super::turn_rate::FacingGoal>();
    npc.extensions.remove::<super::turn_rate::PreTurnHold>();
    crate::cell::ownership::clear_ownership(npc, "respawn");
    npc.extensions
        .remove::<crate::cell::ownership::LootRights>();
}
