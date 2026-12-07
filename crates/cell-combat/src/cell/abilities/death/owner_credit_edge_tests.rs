//! Kill-credit edge cases through the encounter owner (NM-O06d; OWNER DECISION
//! D-NM63; RECONSTRUCTED, NOT TESTED LIVE). Each test's doc names the
//! production line it guards. The cell-world edges (expiry, owner death, Round
//! Robin, empty eligible) are in `ownership/edge_tests.rs`.

use std::time::Instant;

use cimmeria_common::Vector3;
use tokio::sync::mpsc;

use super::owner_credit::{kill_credit, KillCredit};
use super::*;
use crate::cell::combat::HOSTILE_FACTION;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::ownership::{Contribution, EncounterOwnership, Holder};
use crate::cell::space_manager::SpaceManager;
use crate::test_support::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};
use cimmeria_cell_world::cell::squad::{SquadMember, SquadResources};

const OWNER: u32 = 10;
const OWNER_PID: i32 = 700;
const MATE: u32 = 11;
const MATE_PID: i32 = 701;
const THIRD: u32 = 12;
const THIRD_PID: i32 = 702;
const ATTACKER: u32 = 14;
const ATTACKER_PID: i32 = 800;
const FAR: u32 = 15;
const FAR_PID: i32 = 805;
const MOB_LEVEL: u32 = 5;

/// Castle is loaded. The owner, a squad mate, a third player and a player
/// attacker stand in Castle within 4 m of one hostile level-5 mob. Returns
/// `(mgr, mob)`.
fn world() -> (SpaceManager, u32) {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /><Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /><Space WorldName="Agnos" /></Spaces>"#,
    )
    .unwrap();
    seed_pet_template(&mut mgr, PET_FIXTURE_TEMPLATE_ID);
    for (eid, pid, pos) in [
        (OWNER, OWNER_PID, [0.0, 0.0, 0.0]),
        (MATE, MATE_PID, [3.0, 0.0, 0.0]),
        (THIRD, THIRD_PID, [0.0, 0.0, 3.0]),
        (ATTACKER, ATTACKER_PID, [1.0, 0.0, 0.0]),
    ] {
        add_pet_owner(&mut mgr, eid, "Castle", pos, 12);
        mgr.get_entity_mut(eid).unwrap().player_id = Some(pid);
    }
    let mob = mgr.allocate_npc_id();
    mgr.spawn_npc(mob, "Castle", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    {
        let m = mgr.get_entity_mut(mob).unwrap();
        m.level = MOB_LEVEL;
        m.faction = HOSTILE_FACTION;
    }
    let _ = mgr.compute_aoi_changes();
    (mgr, mob)
}

/// Kills `target` as `attacker` through the resolver with XP enabled and
/// returns every `GrantXP` as `(entity_id, xp_amount)`.
async fn kill(mgr: &mut SpaceManager, target: u32, attacker: u32) -> Vec<(u32, u64)> {
    let (tx, mut rx) = mpsc::channel(512);
    let attacker_is_player = mgr.get_entity(attacker).is_some_and(|a| a.is_player);
    assert!(
        kill_npc_out_of_band(target, attacker, attacker_is_player, true, &tx, mgr).await,
        "fixture: the kill must resolve"
    );
    let mut out = Vec::new();
    while let Ok(m) = rx.try_recv() {
        if let CellToBaseMsg::GrantXP {
            entity_id,
            xp_amount,
            ..
        } = m
        {
            out.push((entity_id, xp_amount));
        }
    }
    out
}

/// The owner's hold on `npc`, with `contributors` as (entity_id, player_id).
fn owner_hold(mgr: &mut SpaceManager, npc: u32, contributors: &[(u32, i32)]) {
    let now = Instant::now();
    let contributors = contributors
        .iter()
        .map(|&(entity_id, pid)| {
            (
                pid,
                Contribution {
                    entity_id,
                    damage: 10.0,
                },
            )
        })
        .collect();
    let state = EncounterOwnership {
        holder: Holder::Player {
            entity_id: OWNER,
            player_id: OWNER_PID,
        },
        tapped_at: now,
        last_holder_damage: now,
        last_presence: now,
        contributors,
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(state);
}

/// Puts the owner as leader and each of `mates` (player ids) in its squad.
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
            .force_join(member(mate), member(OWNER_PID))
            .expect("fixture: the squad forms");
    }
}

/// D-NM63 item 5, as built: the owner earns the credit anywhere in the NPC's
/// space, not only within the 150 m range. Reverting `in_space` to a range
/// test (`owner_credit.rs:65`) makes the owner's share vanish.
#[tokio::test]
async fn owner_presence_in_space_keeps_credit_out_of_range() {
    let (mut mgr, mob) = world();
    mgr.get_entity_mut(OWNER).unwrap().position = Vector3::new(400.0, 0.0, 0.0);
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert!(
        grants.iter().any(|&(eid, _)| eid == OWNER),
        "the owner 400 m away, in the space, is paid"
    );
    assert!(!grants.iter().any(|&(eid, _)| eid == ATTACKER));
}

/// Revert proof (NM-O06d): delete the `squad_mate_ids` range filter at
/// `owner_credit.rs:77`. This test then fails, because the member 300 m away
/// is paid. Its in-range mate is paid either way.
#[tokio::test]
async fn squad_member_out_of_range_is_not_credited() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, &[MATE_PID, THIRD_PID]);
    mgr.get_entity_mut(THIRD).unwrap().position = Vector3::new(300.0, 0.0, 0.0);
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert!(
        grants.iter().any(|&(eid, _)| eid == MATE),
        "the in-range member is paid"
    );
    assert!(
        !grants.iter().any(|&(eid, _)| eid == THIRD),
        "the member 300 m away gets no share"
    );
}

/// A contributor 200 m from the NPC is left out of the credit set's
/// `contributors`, and the in-range contributor stays. In Shared mode (not set
/// here) these move into `members`.
/// The filter is the `in_range_of` term at
/// `owner_credit.rs:87`. Revert proof: removing that term keeps FAR in
/// `contributors`, and the assertion fails. The quest-credit guard in
/// `use_ability/tests/owned_quest_credit.rs` (`an_out_of_range_contributor_gets_nothing`)
/// fails on the same revert.
#[test]
fn a_contributor_out_of_range_gets_no_credit() {
    let (mut mgr, mob) = world();
    add_pet_owner(&mut mgr, FAR, "Castle", [200.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(FAR).unwrap().player_id = Some(FAR_PID);
    owner_hold(&mut mgr, mob, &[(ATTACKER, ATTACKER_PID), (FAR, FAR_PID)]);
    let KillCredit::Owned(set) = kill_credit(&mgr, mob) else {
        panic!("the owned branch runs for an owned NPC");
    };
    assert!(
        set.contributors.contains(&(ATTACKER, ATTACKER_PID)),
        "the in-range contributor stays in the credit set"
    );
    assert!(
        !set.contributors.iter().any(|&(eid, _)| eid == FAR),
        "the contributor 200 m away gets no credit"
    );
}

/// The owner disconnects (its entity is gone), then the NPC dies. Members in
/// range split the XP between themselves and the owner gets nothing. Reverting
/// the owner's share to the stored entity id (no presence check) would fail
/// the `paid` assertion. Guards `kill_credit` (owner_credit.rs:64-65).
#[tokio::test]
async fn owner_disconnect_then_kill_credits_members_only() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, &[MATE_PID, THIRD_PID]);
    owner_hold(&mut mgr, mob, &[]);
    mgr.destroy_entity(OWNER);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    let mut paid: Vec<u32> = grants.iter().map(|g| g.0).collect();
    paid.sort_unstable();
    assert_eq!(
        paid,
        vec![MATE, THIRD],
        "only the members in range are paid"
    );
    assert_eq!(grants[0].1, grants[1].1, "two members split the XP equally");
}

/// The owner relogs: the same player_id returns on a new entity id, and the
/// kill pays that new entity. Reverting the role lookup to the stored entity
/// id (`owner_credit.rs:64`) makes the relogged owner unpaid.
#[tokio::test]
async fn owner_relog_new_entity_id_keeps_ownership() {
    const RELOG: u32 = 16;
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    mgr.destroy_entity(OWNER);
    add_pet_owner(&mut mgr, RELOG, "Castle", [0.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(RELOG).unwrap().player_id = Some(OWNER_PID);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    let paid: Vec<u32> = grants.iter().map(|g| g.0).collect();
    assert_eq!(paid, vec![RELOG], "the owner is paid on its new entity id");
}

/// Records what happens; no anti-tagging (D-NM81). The owner holds the NPC, a
/// non-member player hits it, and then the owner is online in another space
/// (Agnos), not the NPC's space. Today the kill pays nobody: the owner is not
/// in the NPC's space, there is no squad, and a contributor is never paid
/// outside the Shared mode (D-NM81: no anti-tagging beyond D-NM63). Reverting
/// `owner_in_space` to always true (`owner_credit.rs:65`) makes the kill pay a
/// ghost owner and fails the `is_empty` assertion.
#[tokio::test]
async fn tag_and_run_owner_leaves_space_then_other_kills() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[(ATTACKER, ATTACKER_PID)]);
    mgr.destroy_entity(OWNER);
    add_pet_owner(&mut mgr, 15, "Agnos", [0.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(15).unwrap().player_id = Some(OWNER_PID);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert!(
        !grants.iter().any(|&(eid, _)| eid == OWNER),
        "the owner who left pays nothing"
    );
    assert!(
        grants.is_empty(),
        "the owner left, no member is online, and a contributor is not paid: nobody gets XP"
    );
}
