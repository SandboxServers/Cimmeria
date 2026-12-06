//! NM-D38 (D-NM54): a respawn reuses the entity id in place, and the reused
//! id must inherit no per-encounter state. The fight's extensions (the aim
//! hold, the facing goal and the pre-turn hold here) are dropped with the rest of the reset, and
//! the in-flight hits that name the respawned id (as caster or target) are
//! dropped with them; hits between other entities stay queued.
//!
//! Fails without the `forget_encounter_extensions` call in `npc_respawn_tick`:
//! `AimHeld`, `FacingGoal` and `PreTurnHold` survive the respawn. Fails without the
//! `pending_hits` `retain` in `npc_respawn_tick`: a hit queued on the id lands
//! on the respawned NPC once its `due` passes.

use super::super::*;
use super::fixtures::{drain, make_mgr_with_dead_npc};
use crate::cell::service::npc_ai::{AimHeld, FacingGoal, PreTurnHold};
use cimmeria_entity::cell_entity::AiState;

#[tokio::test]
async fn respawn_clears_encounter_extensions() {
    let past = std::time::Instant::now() - std::time::Duration::from_millis(1);
    let mut mgr = make_mgr_with_dead_npc(Some(30), Some(past));
    let (tx, mut rx) = mpsc::channel(64);

    // A fight left its extensions and a threat behind on the corpse.
    let npc = mgr.get_entity_mut(50).unwrap();
    npc.extensions.insert(AimHeld(1));
    npc.extensions.insert(FacingGoal(1.0));
    npc.extensions.insert(PreTurnHold {
        leg_yaw: 1.0,
        ticks: 3,
    });
    npc.threat_list.insert(1, 10.0);

    // Hits in flight: two name the corpse (as target and as caster), one does not.
    let due = std::time::Instant::now() + std::time::Duration::from_secs(60);
    for (caster_id, target_id) in [(50, 1), (1, 50), (7, 8)] {
        mgr.npc_combat_timing
            .pending_hits
            .push(crate::cell::space_manager::PendingHit {
                due,
                caster_id,
                target_id,
                ability_id: 1,
                effect_seq: 1,
                target_def: None,
            });
    }

    npc_respawn_tick(&tx, &mut mgr).await;
    let _ = drain(&mut rx);

    let npc = mgr.get_entity(50).expect("the respawned NPC keeps its id");
    assert!(
        !npc.extensions.contains::<AimHeld>(),
        "the aim hold must not survive the respawn"
    );
    assert!(
        !npc.extensions.contains::<FacingGoal>(),
        "the facing goal must not survive the respawn"
    );
    assert!(
        !npc.extensions.contains::<PreTurnHold>(),
        "the pre-turn hold must not survive the respawn"
    );
    assert!(npc.threat_list.is_empty(), "threat_list must be wiped");
    assert_eq!(npc.ai_state(), AiState::Idle, "AI state must reset to Idle");

    assert_eq!(
        mgr.npc_combat_timing.pending_hits.len(),
        1,
        "hits that name the respawned id must be dropped; others stay"
    );
    assert_eq!(mgr.npc_combat_timing.pending_hits[0].caster_id, 7);
}

/// NM-O03d: the encounter ownership is the same kind of per-fight state. A hold
/// on the corpse must not reach the respawned id. Fails without the
/// `clear_ownership(npc, "respawn")` call in `forget_encounter_extensions`.
#[tokio::test]
async fn respawn_clears_encounter_ownership() {
    use cimmeria_cell_world::cell::ownership::{EncounterOwnership, Holder};
    use std::collections::BTreeMap;

    let past = std::time::Instant::now() - std::time::Duration::from_millis(1);
    let mut mgr = make_mgr_with_dead_npc(Some(30), Some(past));
    let (tx, mut rx) = mpsc::channel(64);

    let now = std::time::Instant::now();
    mgr.get_entity_mut(50)
        .unwrap()
        .extensions
        .insert(EncounterOwnership {
            holder: Holder::Player {
                entity_id: 1,
                player_id: 30,
            },
            tapped_at: now,
            last_holder_damage: now,
            last_presence: now,
            contributors: BTreeMap::new(),
        });

    npc_respawn_tick(&tx, &mut mgr).await;
    let _ = drain(&mut rx);

    let npc = mgr.get_entity(50).expect("the respawned NPC keeps its id");
    assert!(
        !npc.extensions.contains::<EncounterOwnership>(),
        "the encounter ownership must not survive the respawn"
    );
}

/// NM-O03g: the loot rights stamped at the old death belong to the old fight.
/// Fails without the `LootRights` removal in `forget_encounter_extensions`.
#[tokio::test]
async fn respawn_drops_loot_rights() {
    use cimmeria_cell_world::cell::ownership::LootRights;
    use std::collections::BTreeSet;

    let past = std::time::Instant::now() - std::time::Duration::from_millis(1);
    let mut mgr = make_mgr_with_dead_npc(Some(30), Some(past));
    let (tx, mut rx) = mpsc::channel(64);

    mgr.get_entity_mut(50)
        .unwrap()
        .extensions
        .insert(LootRights {
            eligible: BTreeSet::from([30]),
            assigned: Default::default(),
            stamped_at: std::time::Instant::now(),
            open_after: std::time::Duration::from_secs(30),
        });

    npc_respawn_tick(&tx, &mut mgr).await;
    let _ = drain(&mut rx);

    let npc = mgr.get_entity(50).expect("the respawned NPC keeps its id");
    assert!(
        npc.extensions.get::<LootRights>().is_none(),
        "the loot rights must not survive the respawn"
    );
}
