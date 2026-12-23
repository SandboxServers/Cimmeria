//! Shared fixture for the ownership tests (NM-O06i): the players, the world
//! and the helpers that `edge_tests`, `sweep_tests`, `loot_rights_tests` and
//! `tap_tests` used to repeat. Test-only.

use std::collections::BTreeMap;
use std::time::Instant;

use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::LootItem;

use super::*;
use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadMember;
use crate::test_fixtures::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};

/// The owner: entity id 7, player id 1007.
pub(super) const HOLDER: u32 = 7;
/// A squad mate of `HOLDER` (player id 1008).
pub(super) const MATE: u32 = 8;

/// Agnos is loaded, a pet fixture is seeded, and one player exists per entity
/// id in `players` (player id `entity_id + 1000`).
pub(super) fn world_with(players: &[u32]) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces>
        <Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" />
        </Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#,
    )
    .unwrap();
    seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID);
    for &id in players {
        add_pet_owner(&mut mgr, id, "Agnos", [10.0, 0.0, 10.0], 12);
    }
    mgr
}

/// An untapped NPC in Agnos, 4 m from the owner's start point.
pub(super) fn spawn_npc(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Agnos", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    id
}

/// A position well outside the 150 m range of the NPC.
pub(super) fn far_away() -> Vector3 {
    Vector3::new(1000.0, 0.0, 1000.0)
}

/// Gives `npc` a player hold on `HOLDER`, tapped and last hit at `t0`.
pub(super) fn hold_by_owner(mgr: &mut SpaceManager, npc: u32, t0: Instant) {
    let state = EncounterOwnership {
        holder: Holder::Player {
            entity_id: HOLDER,
            player_id: 1007,
        },
        tapped_at: t0,
        last_holder_damage: t0,
        last_presence: t0,
        contributors: BTreeMap::new(),
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(state);
}

/// The encounter state on `npc`, if any.
pub(super) fn state(mgr: &SpaceManager, npc: u32) -> Option<&EncounterOwnership> {
    mgr.get_entity(npc)?.extensions.get::<EncounterOwnership>()
}

/// Puts the owner (1007) as leader and each of `mates` (player ids) in its squad.
pub(super) fn form_squad(mgr: &mut SpaceManager, mates: &[i32]) {
    let member = |pid: i32| SquadMember {
        player_id: pid,
        name: format!("P{pid}"),
        level: 12,
        archetype: 1,
    };
    for &mate in mates {
        mgr.resources
            .squads_mut()
            .force_join(member(mate), member(1007))
            .expect("fixture: the squad forms");
    }
}

/// A corpse in Agnos holding one loot item per index in `indices`.
pub(super) fn corpse_with_loot(mgr: &mut SpaceManager, indices: &[i32]) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Agnos", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(id).unwrap().loot = indices
        .iter()
        .map(|&index| LootItem {
            design_id: Some(2893),
            quantity: 1,
            index,
        })
        .collect();
    id
}

/// The rights stamped on `corpse`.
pub(super) fn rights(mgr: &SpaceManager, corpse: u32) -> &LootRights {
    mgr.get_entity(corpse)
        .unwrap()
        .extensions
        .get::<LootRights>()
        .expect("the corpse carries loot rights")
}
