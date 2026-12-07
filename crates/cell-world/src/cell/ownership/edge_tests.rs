//! Ownership edge cases (NM-O06d; OWNER DECISION D-NM63; RECONSTRUCTED, NOT
//! TESTED LIVE). Each test's doc names the production line it guards. The
//! kill-credit edges (range, disconnect, relog, tag and run) are in `cell-combat`,
//! `death/owner_credit_edge_tests.rs`.

use std::collections::BTreeMap;
use std::time::{Duration, Instant};

use cimmeria_common::Vector3;
use cimmeria_entity::cell_entity::LootItem;
use cimmeria_wire::state_field::BSF_DEAD;

use super::*;
use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadMember;
use crate::test_fixtures::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};

/// The owner: entity id 7, player id 1007.
const HOLDER: u32 = 7;
/// A squad mate of `HOLDER` (player id 1008).
const MATE: u32 = 8;
/// A player who is in no squad at the start (player id 1009).
const THIRD: u32 = 9;

/// Agnos is loaded, a pet fixture is seeded, and the three players exist.
fn world() -> SpaceManager {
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
    for id in [HOLDER, MATE, THIRD] {
        add_pet_owner(&mut mgr, id, "Agnos", [10.0, 0.0, 10.0], 12);
    }
    mgr
}

/// An untapped NPC in Agnos, 4 m from the owner's start point.
fn spawn_npc(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Agnos", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    id
}

/// A position well outside the 150 m range of the NPC.
fn far_away() -> Vector3 {
    Vector3::new(1000.0, 0.0, 1000.0)
}

/// Gives `npc` a player hold on `HOLDER`, tapped and last hit at `t0`.
fn hold_by_owner(mgr: &mut SpaceManager, npc: u32, t0: Instant) {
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
fn state(mgr: &SpaceManager, npc: u32) -> Option<&EncounterOwnership> {
    mgr.get_entity(npc)?.extensions.get::<EncounterOwnership>()
}

/// Puts the owner (1007) as leader and each of `mates` (player ids) in its squad.
fn form_squad(mgr: &mut SpaceManager, mates: &[i32]) {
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
fn corpse_with_loot(mgr: &mut SpaceManager, indices: &[i32]) -> u32 {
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
fn rights(mgr: &SpaceManager, corpse: u32) -> &LootRights {
    mgr.get_entity(corpse)
        .unwrap()
        .extensions
        .get::<LootRights>()
        .expect("the corpse carries loot rights")
}

/// Reverting the settings read (the 30 s default always used) makes the
/// release at 11 s fail: the hold would last until 30 s.
#[test]
fn expiry_releases_an_idle_encounter_at_the_setting() {
    let mut mgr = world();
    mgr.resources.insert(OwnershipSettings {
        expiry: Duration::from_secs(10),
        range_m: 150.0,
        loot_reservation: Duration::from_secs(30),
    });
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(HOLDER).unwrap().position = far_away();
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(9)),
        0,
        "within the configured 10 s the hold stays"
    );
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(11)),
        1,
        "past the configured 10 s the hold is released"
    );
    assert!(state(&mgr, npc).is_none());
}

/// Reverting the presence rule so that a dead owner counts as absent (a
/// BSF_DEAD check in `holder_present`) makes the sweep at 60 s release the
/// hold: the owner's body is still in range (item 5), and death never clears
/// ownership (D-NM70).
#[test]
fn owner_death_keeps_ownership_while_npc_fights() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    mgr.get_entity_mut(HOLDER).unwrap().state_field |= BSF_DEAD;
    let t1 = t0 + Duration::from_secs(60);
    assert_eq!(
        note_damaging_hit(&mut mgr, npc, THIRD, 5.0, t1),
        TapOutcome::Contributed,
        "a non-member's hit on the dead owner's NPC only contributes"
    );
    assert_eq!(ownership_sweep_tick(&mut mgr, t1), 0);
    assert!(matches!(
        state(&mgr, npc).map(|s| s.holder),
        Some(Holder::Player {
            player_id: 1007,
            ..
        })
    ));
}

/// Pins today's Round Robin (D-NM74 evidence): each corpse deals its items
/// from the start of the eligible order, so the lowest player_id gets the
/// first item of every corpse. A second corpse starts its Round Robin turn at
/// its own first contributor. A turn carried over from the first corpse moves
/// the second and third corpse to other players. Guards
/// `stamp_loot_rights` (loot_rights.rs:89-93). O06a, if approved, flips it.
#[test]
fn round_robin_restarts_each_corpse() {
    let mut mgr = world();
    form_squad(&mut mgr, &[1008, 1009]);
    let set = CreditSet {
        owner: Some((HOLDER, 1007)),
        members: vec![(MATE, 1008), (THIRD, 1009)],
        contributors: Vec::new(),
    };
    let now = Instant::now();
    for _ in 0..3 {
        let corpse = corpse_with_loot(&mut mgr, &[1]);
        stamp_loot_rights(&mut mgr, corpse, &set, now);
        let r = rights(&mgr, corpse);
        assert_eq!(r.eligible.len(), 3, "all three players are eligible");
        assert_eq!(
            r.assigned,
            [(1, 1007)].into(),
            "the lowest player_id gets it"
        );
    }
}

/// Pins D-NM75 case (ii): with the owner absent and no squad, a credit set of
/// contributors only stamps an empty eligible list, so nobody may see the
/// loot. Guards the eligible build in `stamp_loot_rights` (loot_rights.rs:80-83):
/// a change that adds contributors to `eligible` makes this fail. O06b, if
/// approved, flips it.
#[test]
fn owner_absent_no_squad_stamps_empty_eligible() {
    let mut mgr = world();
    let set = CreditSet {
        owner: None,
        members: Vec::new(),
        contributors: vec![(THIRD, 1009)],
    };
    let corpse = corpse_with_loot(&mut mgr, &[1]);
    stamp_loot_rights(&mut mgr, corpse, &set, Instant::now());
    let r = rights(&mgr, corpse);
    assert!(r.eligible.is_empty(), "no one is eligible");
    assert!(!r.may_see(1009), "the contributor sees nothing");
}
