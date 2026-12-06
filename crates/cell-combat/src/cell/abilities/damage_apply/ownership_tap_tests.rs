//! The encounter tap (NM-O03c, OWNER DECISION D-NM63 items 10-15), pinned
//! on `note_damaging_hit` with the fixtures the pet kill-credit tests use.
//! RECONSTRUCTED, NOT TESTED LIVE. Reverting the tap's body to return
//! `Ignored` makes every `Tapped` assertion here fail. These tests call the
//! tap directly; the damage-seam and DoT-pulse call sites are covered by the
//! report's leftover list, not by these tests.

use std::time::Instant;

use crate::cell::combat::HOSTILE_FACTION;
use crate::cell::ownership::{note_damaging_hit, EncounterOwnership, Holder, TapOutcome};
use crate::test_support::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};
use cimmeria_cell_world::cell::space_manager::SpaceManager;

const OWNER: u32 = 7;
const OWNER_PLAYER_ID: i32 = 700;
const SECOND_PLAYER: u32 = 8;
const SECOND_PLAYER_ID: i32 = 800;

/// Two players in the Castle space, a pet of `OWNER`, a hostile mob at 100
/// HP and a second NPC. Returns `(mgr, pet, mob, npc)`.
fn world() -> (SpaceManager, u32, u32, u32) {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID);
    add_pet_owner(&mut mgr, OWNER, "Castle", [0.0; 3], 12);
    mgr.get_entity_mut(OWNER).unwrap().player_id = Some(OWNER_PLAYER_ID);
    add_pet_owner(&mut mgr, SECOND_PLAYER, "Castle", [1.0; 3], 13);
    mgr.get_entity_mut(SECOND_PLAYER).unwrap().player_id = Some(SECOND_PLAYER_ID);
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    let mob = spawn_mob(&mut mgr);
    let npc = spawn_mob(&mut mgr);
    (mgr, pet, mob, npc)
}

/// A hostile NPC at 100 HP in the Castle space.
fn spawn_mob(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Castle", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(id).unwrap().faction = HOSTILE_FACTION;
    id
}

fn ownership(mgr: &SpaceManager, npc: u32) -> Option<EncounterOwnership> {
    mgr.get_entity(npc)
        .and_then(|e| e.extensions.get::<EncounterOwnership>().cloned())
}

/// A player's hit on an untapped NPC taps it for that player (D-NM63 item 10).
#[test]
fn a_player_hit_taps_the_npc() {
    let (mut mgr, _pet, mob, _npc) = world();
    let out = note_damaging_hit(&mut mgr, mob, OWNER, 5.0, Instant::now());
    assert_eq!(out, TapOutcome::Tapped);
    let state = ownership(&mgr, mob).expect("the hit leaves an ownership");
    assert!(matches!(
        state.holder,
        Holder::Player {
            entity_id: OWNER,
            ..
        }
    ));
}

/// A zero-loss hit (a miss) taps nothing (item 11).
#[test]
fn a_miss_does_not_tap() {
    let (mut mgr, _pet, mob, _npc) = world();
    let out = note_damaging_hit(&mut mgr, mob, OWNER, 0.0, Instant::now());
    assert_eq!(out, TapOutcome::Ignored);
    assert!(ownership(&mgr, mob).is_none());
}

/// A pet's hit taps the NPC for the pet's owner (item 14).
#[test]
fn a_pet_hit_taps_for_its_owner() {
    let (mut mgr, pet, mob, _npc) = world();
    let out = note_damaging_hit(&mut mgr, mob, pet, 5.0, Instant::now());
    assert_eq!(out, TapOutcome::Tapped);
    let state = ownership(&mgr, mob).expect("the pet's hit leaves an ownership");
    assert!(matches!(
        state.holder,
        Holder::Player {
            entity_id: OWNER,
            ..
        }
    ));
}

/// An NPC's first hit takes an NPC hold, and a player's hit replaces it
/// (item 15). The NPC hold pays nobody.
#[test]
fn an_npc_hit_takes_an_npc_hold_and_a_player_hit_replaces_it() {
    let (mut mgr, _pet, mob, npc) = world();
    let now = Instant::now();
    assert_eq!(
        note_damaging_hit(&mut mgr, mob, npc, 5.0, now),
        TapOutcome::NpcHeld
    );
    assert!(matches!(
        ownership(&mgr, mob).map(|s| s.holder),
        Some(Holder::Npc { .. })
    ));
    assert_eq!(
        note_damaging_hit(&mut mgr, mob, OWNER, 5.0, now),
        TapOutcome::Replaced
    );
    assert!(matches!(
        ownership(&mgr, mob).map(|s| s.holder),
        Some(Holder::Player {
            entity_id: OWNER,
            ..
        })
    ));
}

/// A second player's hit contributes and never steals the hold (D-NM36).
#[test]
fn a_second_player_does_not_steal() {
    let (mut mgr, _pet, mob, _npc) = world();
    let now = Instant::now();
    note_damaging_hit(&mut mgr, mob, OWNER, 5.0, now);
    let out = note_damaging_hit(&mut mgr, mob, SECOND_PLAYER, 5.0, now);
    assert_eq!(out, TapOutcome::Contributed);
    let state = ownership(&mgr, mob).unwrap();
    assert!(matches!(
        state.holder,
        Holder::Player {
            entity_id: OWNER,
            ..
        }
    ));
    assert_eq!(state.contributors.len(), 2);
}

/// A player is never tapped: a hit on a player target leaves no ownership.
#[test]
fn a_player_target_is_never_tapped() {
    let (mut mgr, _pet, _mob, _npc) = world();
    let out = note_damaging_hit(&mut mgr, SECOND_PLAYER, OWNER, 5.0, Instant::now());
    assert_eq!(out, TapOutcome::Ignored);
    assert!(ownership(&mgr, SECOND_PLAYER).is_none());
}
