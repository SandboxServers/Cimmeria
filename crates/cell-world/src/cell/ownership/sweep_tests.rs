//! Sweep tests (NM-O03d): the 1 Hz release and its presence rule. Each test
//! names the single revert that makes it fail. Expiry is 30 s (the default).

use std::collections::BTreeMap;
use std::time::{Duration, Instant};

use cimmeria_common::Vector3;
use cimmeria_wire::state_field::BSF_DEAD;

use super::*;
use crate::cell::space_manager::SpaceManager;
use crate::cell::squad::SquadMember;
use crate::test_fixtures::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};

/// The owner in most tests: entity id and player id 1007.
const HOLDER: u32 = 7;
/// A squad mate of `HOLDER` (player id 1008).
const MATE: u32 = 8;

/// Agnos is loaded, a pet fixture is seeded, and the owner and its mate exist.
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
    for id in [HOLDER, MATE] {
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

/// Puts the owner and its mate in one squad (the mate joins the owner's squad).
fn form_squad(mgr: &mut SpaceManager) {
    let leader = SquadMember {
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
        .force_join(mate, leader)
        .expect("fixture: the squad forms");
}

/// Reverting the presence check (always absent) makes this fail: the owner
/// in range would be released at the expiry although it never left.
#[test]
fn an_owner_in_range_keeps_ownership_past_expiry() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    let t1 = t0 + Duration::from_secs(60);
    assert_eq!(ownership_sweep_tick(&mut mgr, t1), 0);
    assert!(
        state(&mgr, npc).is_some(),
        "the owner in range keeps the hold"
    );
    assert_eq!(state(&mgr, npc).unwrap().last_presence, t1);
}

/// Reverting the expiry check in the player arm makes the second assertion
/// fail: an absent owner's hold would never end.
#[test]
fn an_owner_out_of_range_releases_after_expiry() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(HOLDER).unwrap().position = far_away();
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(29)),
        0
    );
    assert!(
        state(&mgr, npc).is_some(),
        "within the expiry the hold stays"
    );
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(31)),
        1
    );
    assert!(
        state(&mgr, npc).is_none(),
        "past the expiry the hold is released"
    );
}

/// A disconnected owner has no entity, so it is absent and releases on the
/// same 30 s clock (item 7). Reverting the presence check to count a missing
/// entity as present makes the release fail to happen.
#[test]
fn a_disconnected_owner_releases_after_the_same_expiry() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    mgr.destroy_entity(HOLDER);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(29)),
        0
    );
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(31)),
        1
    );
    assert!(state(&mgr, npc).is_none());
}

/// A dead owner's body is still an entity in range, so it keeps the hold
/// while it lies there (item 5). Reverting to "dead counts as absent" makes
/// the first assertion fail.
#[test]
fn a_dead_owner_keeps_ownership_while_present() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    mgr.get_entity_mut(HOLDER).unwrap().state_field |= BSF_DEAD;
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(60)),
        0
    );
    assert!(
        state(&mgr, npc).is_some(),
        "the body in range keeps the hold"
    );
}

/// A squad mate in range keeps the hold when the owner has walked away
/// (item 1). Reverting the squad lookup makes the assertion fail.
#[test]
fn a_squad_member_in_range_keeps_ownership() {
    let mut mgr = world();
    form_squad(&mut mgr);
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(HOLDER).unwrap().position = far_away();
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(60)),
        0
    );
    assert!(state(&mgr, npc).is_some(), "a mate in range keeps the hold");
}

/// A member who left the squad no longer counts, so the hold releases at the
/// expiry (item 2). Reverting the membership read to a stale list makes it fail.
#[test]
fn a_member_who_left_the_squad_no_longer_keeps_it() {
    let mut mgr = world();
    form_squad(&mut mgr);
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(HOLDER).unwrap().position = far_away();
    mgr.get_entity_mut(MATE).unwrap().position = Vector3::new(10.0, 0.0, 10.0);
    mgr.resources.squads_mut().leave(1008);
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(31)),
        1
    );
    assert!(
        state(&mgr, npc).is_none(),
        "the one who left no longer holds"
    );
}

/// A dead NPC keeps its ownership: credit and loot run after death (NM-O03e).
/// Reverting the dead skip in `verdict` makes the release happen on the corpse.
#[test]
fn a_dead_npc_keeps_its_ownership() {
    let mut mgr = world();
    let npc = spawn_npc(&mut mgr);
    mgr.get_entity_mut(HOLDER).unwrap().position = far_away();
    let t0 = Instant::now();
    hold_by_owner(&mut mgr, npc, t0);
    mgr.get_entity_mut(npc).unwrap().state_field |= BSF_DEAD;
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(60)),
        0
    );
    assert!(state(&mgr, npc).is_some(), "the corpse keeps the hold");
}

/// An NPC hold ends the moment its holder is dead, without waiting for the
/// expiry (item 15). Reverting the dead-holder check leaves the hold until
/// the expiry, so the release at `t0` does not happen.
#[test]
fn an_npc_hold_releases_when_its_holder_dies() {
    let mut mgr = world();
    let holder = spawn_npc(&mut mgr);
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    let hold = EncounterOwnership {
        holder: Holder::Npc { entity_id: holder },
        tapped_at: t0,
        last_holder_damage: t0,
        last_presence: t0,
        contributors: BTreeMap::new(),
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(hold);
    mgr.get_entity_mut(holder).unwrap().state_field |= BSF_DEAD;
    assert_eq!(ownership_sweep_tick(&mut mgr, t0), 1);
    assert!(
        state(&mgr, npc).is_none(),
        "the holder's death releases the hold"
    );
}

/// Gives `npc` an NPC hold by `holder`, last hit at `t0`.
fn npc_hold(mgr: &mut SpaceManager, npc: u32, holder: u32, t0: Instant) {
    let hold = EncounterOwnership {
        holder: Holder::Npc { entity_id: holder },
        tapped_at: t0,
        last_holder_damage: t0,
        last_presence: t0,
        contributors: BTreeMap::new(),
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(hold);
}

/// An NPC hold whose holder still lives ends at the expiry, not before.
/// Replacing the `is_expired` branch of the `Holder::Npc` arm with `Keep` fails it.
#[test]
fn an_npc_hold_releases_after_expiry_with_a_live_holder() {
    let mut mgr = world();
    let holder = spawn_npc(&mut mgr);
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    npc_hold(&mut mgr, npc, holder, t0);
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(29)),
        0
    );
    assert!(
        state(&mgr, npc).is_some(),
        "within the expiry the hold stays"
    );
    assert_eq!(
        ownership_sweep_tick(&mut mgr, t0 + Duration::from_secs(31)),
        1
    );
    assert!(state(&mgr, npc).is_none(), "past the expiry the hold ends");
}

/// An NPC hold ends at once when its holder entity no longer exists.
/// Treating a missing holder as alive (`is_none_or` -> `is_some_and`) fails it.
#[test]
fn an_npc_hold_releases_when_its_holder_is_gone() {
    let mut mgr = world();
    let holder = spawn_npc(&mut mgr);
    let npc = spawn_npc(&mut mgr);
    let t0 = Instant::now();
    npc_hold(&mut mgr, npc, holder, t0);
    mgr.destroy_entity(holder);
    assert_eq!(ownership_sweep_tick(&mut mgr, t0), 1);
    assert!(
        state(&mgr, npc).is_none(),
        "a gone holder releases the hold"
    );
}
