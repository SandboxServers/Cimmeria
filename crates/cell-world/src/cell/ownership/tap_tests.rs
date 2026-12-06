//! Tap guards (NM-O03c) that the ownership policy tests cannot reach: the
//! `note_damaging_hit` entry checks and the squad flag it passes to the
//! policy. Each test names the single revert that makes it fail.

use std::time::{Duration, Instant};

use super::*;
use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::{SquadMember, SquadResources};
use crate::test_fixtures::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};

/// The first player in the squad test, entity id and player id 1007.
const HOLDER: u32 = 7;
/// A squad mate of `HOLDER` (player id 1008).
const MATE: u32 = 8;
/// A player outside the squad (player id 1009).
const STRANGER: u32 = 9;

/// A connected player `entity_id` (player id `entity_id + 1000`) in Agnos.
fn add_player(mgr: &mut SpaceManager, entity_id: u32) {
    add_pet_owner(mgr, entity_id, "Agnos", [10.0, 0.0, 10.0], 12);
}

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
    for id in [HOLDER, MATE, STRANGER] {
        add_player(&mut mgr, id);
    }
    mgr
}

/// An untapped NPC in Agnos.
fn spawn_npc(mgr: &mut SpaceManager) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Agnos", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    id
}

/// The encounter state on `npc`, if any.
fn state(mgr: &SpaceManager, npc: u32) -> Option<&EncounterOwnership> {
    mgr.get_entity(npc)?.extensions.get::<EncounterOwnership>()
}

/// Reverting the `BSF_DEAD` clause in `note_damaging_hit` makes this fail:
/// a dead NPC would take a hold and pay out on a corpse.
#[test]
fn a_dead_target_is_not_tapped() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(npc).unwrap().state_field |= BSF_DEAD;
    let outcome = note_damaging_hit(&mut mgr, npc, HOLDER, 5.0, Instant::now());
    assert_eq!(outcome, TapOutcome::Ignored);
    assert!(state(&mgr, npc).is_none(), "no ownership on a dead NPC");
}

/// Reverting the `None if space_mgr.pets.is_pet(attacker) => None,` arm makes
/// this fail: an orphaned pet would then count as an NPC and take a hold.
#[test]
fn an_orphaned_pet_does_not_tap() {
    let mut mgr = world();
    let pet = mgr
        .spawn_pet_from_template(HOLDER, PET_FIXTURE_TEMPLATE_ID, 1643)
        .expect("fixture: the pet spawns");
    let npc = spawn_npc(&mut mgr);
    // The summoner's entity id is now another player's: the pet is orphaned.
    mgr.destroy_entity(HOLDER);
    add_player(&mut mgr, HOLDER);
    mgr.get_entity_mut(HOLDER).unwrap().player_id = Some(4243);
    let outcome = note_damaging_hit(&mut mgr, npc, pet, 5.0, Instant::now());
    assert_eq!(outcome, TapOutcome::Ignored);
    assert!(state(&mgr, npc).is_none(), "an orphaned pet takes no hold");
}

/// Reverting the `npc.class_id != SGWMOB_CLASS_ID` clause in
/// `note_damaging_hit` makes this fail: a pet hit by a player would take a
/// hold that no sweep, leash or respawn ever clears.
#[test]
fn a_pet_target_is_never_tapped() {
    let mut mgr = world();
    let pet = mgr
        .spawn_pet_from_template(HOLDER, PET_FIXTURE_TEMPLATE_ID, 1643)
        .expect("fixture: the pet spawns");
    let outcome = note_damaging_hit(&mut mgr, pet, STRANGER, 5.0, Instant::now());
    assert_eq!(outcome, TapOutcome::Ignored);
    assert!(state(&mgr, pet).is_none(), "a pet takes no hold");
}

/// Reverting the squad flag (`now, same_squad)` to `now, false)`) makes the
/// first assertion fail: a squad mate's hit would no longer refresh the
/// holder's damage clock. The control player outside the squad leaves it.
#[test]
fn a_squad_mate_hit_refreshes_the_holder_clock() {
    let mut mgr = world();
    let t0 = Instant::now();
    let t1 = t0 + Duration::from_secs(10);
    let holder = SquadMember {
        player_id: 1007,
        name: "Holder".to_string(),
        level: 12,
        archetype: 1,
    };
    let mate = SquadMember {
        player_id: 1008,
        name: "Mate".to_string(),
        level: 12,
        archetype: 1,
    };
    mgr.resources
        .squads_mut()
        .force_join(mate, holder)
        .expect("fixture: the squad forms");

    let npc = spawn_npc(&mut mgr);
    assert_eq!(
        note_damaging_hit(&mut mgr, npc, HOLDER, 5.0, t0),
        TapOutcome::Tapped
    );
    assert_eq!(
        note_damaging_hit(&mut mgr, npc, MATE, 5.0, t1),
        TapOutcome::Contributed
    );
    assert_eq!(
        state(&mgr, npc).expect("tapped").last_holder_damage,
        t1,
        "a squad mate's hit refreshes the holder's clock"
    );

    let control = spawn_npc(&mut mgr);
    note_damaging_hit(&mut mgr, control, HOLDER, 5.0, t0);
    note_damaging_hit(&mut mgr, control, STRANGER, 5.0, t1);
    assert_eq!(
        state(&mgr, control).expect("tapped").last_holder_damage,
        t0,
        "a player outside the squad does not refresh the clock"
    );
}

/// Reverting the focus term of `loss` in `tap_after_hit` makes this fail: a focus-only hit would not tap.
#[test]
fn a_focus_only_loss_taps() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    let (health, focus) = pools(&mgr, npc);

    assert_eq!(
        tap_after_hit(&mut mgr, npc, HOLDER, (health, focus)),
        TapOutcome::Ignored
    );
    assert_eq!(
        tap_after_hit(&mut mgr, npc, HOLDER, (health, focus + 5)),
        TapOutcome::Tapped
    );
    assert!(state(&mgr, npc).is_some());
}
