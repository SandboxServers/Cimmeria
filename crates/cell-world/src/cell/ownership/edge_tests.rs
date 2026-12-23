//! Ownership edge cases (NM-O06d; OWNER DECISION D-NM63; RECONSTRUCTED, NOT
//! TESTED LIVE). Each test's doc names the production line it guards. The
//! kill-credit edges (range, disconnect, relog, tag and run) are in `cell-combat`,
//! `death/owner_credit_edge_tests.rs`.

use std::time::{Duration, Instant};

use cimmeria_wire::state_field::BSF_DEAD;

use super::fixture::*;
use super::*;
use crate::cell::space_manager::SpaceManager;

/// A player who is in no squad at the start (player id 1009).
const THIRD: u32 = 9;

/// Agnos is loaded, a pet fixture is seeded, and the three players exist.
fn world() -> SpaceManager {
    world_with(&[HOLDER, MATE, THIRD])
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
