//! Kill credit through the encounter owner (NM-O03e). Each test kills a mob
//! through the real resolver and reads the `GrantXP` messages it sends. The
//! mob carries an `EncounterOwnership` state set up by the test, so the owned
//! branch runs; `a_kill_with_no_ownership_state...` runs the legacy branch.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use std::collections::BTreeMap;
use std::time::Instant;

use cimmeria_entity::cell_entity::PetState;
use tokio::sync::mpsc;

use super::super::*;
use super::*;
use crate::cell::combat::HOSTILE_FACTION;
use crate::cell::ownership::Contribution;
use crate::cell::spawner::LootTableEntry;
use crate::test_support::{add_pet_owner, seed_pet_template, PET_FIXTURE_TEMPLATE_ID};
use cimmeria_cell_world::cell::squad::{SquadMember, SquadResources};

use super::super::super::loot_drop::INT_NORMAL_LOOT;

const OWNER: u32 = 10;
const OWNER_PID: i32 = 700;
const MATE: u32 = 11;
const MATE_PID: i32 = 701;
const THIRD: u32 = 12;
const THIRD_PID: i32 = 702;
const CONTRIB: u32 = 13;
const CONTRIB_PID: i32 = 703;
const ATTACKER: u32 = 14;
const ATTACKER_PID: i32 = 800;
const FAR: u32 = 15;
/// Mob level 5 pays `kill_xp(5)` = 50 XP.
const MOB_LEVEL: u32 = 5;
const MOB_XP: u64 = 50;
const LOOT_TABLE: i32 = 0x7000_0F70;
/// A friendly (faction 3) NPC killer, as in `npc_only_kill_tests`.
const FRIENDLY_FACTION: u8 = 3;

/// The owner, a squad mate, a third squad member, a non-member contributor
/// and a player attacker, all in Castle within 4 m of the mob, and one
/// hostile level-5 mob whose loot table always drops. Returns `(mgr, mob)`.
fn world() -> (SpaceManager, u32) {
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
    for (eid, pid, pos) in [
        (OWNER, OWNER_PID, [0.0, 0.0, 0.0]),
        (MATE, MATE_PID, [3.0, 0.0, 0.0]),
        (THIRD, THIRD_PID, [0.0, 0.0, 3.0]),
        (CONTRIB, CONTRIB_PID, [2.0, 0.0, 2.0]),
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
        m.loot_table_id = Some(LOOT_TABLE);
    }
    mgr.loot_tables.insert(
        LOOT_TABLE,
        vec![LootTableEntry {
            design_id: Some(7),
            min_quantity: 1,
            max_quantity: 1,
            probability: 1.0,
        }],
    );
    let _ = mgr.compute_aoi_changes();
    (mgr, mob)
}

/// A friendly NPC in Castle at `pos`, the killer of the NPC-owned tests.
fn friendly_npc(mgr: &mut SpaceManager, pos: [f32; 3]) -> u32 {
    let id = mgr.allocate_npc_id();
    mgr.spawn_npc(id, "Castle", pos, [0.0; 3]).unwrap();
    mgr.get_entity_mut(id).unwrap().faction = FRIENDLY_FACTION;
    id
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

/// Gives `npc` the ownership state `holder`, with `contributors` as
/// (entity_id, player_id) pairs.
fn hold(mgr: &mut SpaceManager, npc: u32, holder: Holder, contributors: &[(u32, i32)]) {
    let now = Instant::now();
    let contributors: BTreeMap<i32, Contribution> = contributors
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
        holder,
        tapped_at: now,
        last_holder_damage: now,
        last_presence: now,
        contributors,
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(state);
}

/// The owner's hold on `npc`, the usual case.
fn owner_hold(mgr: &mut SpaceManager, npc: u32, contributors: &[(u32, i32)]) {
    let holder = Holder::Player {
        entity_id: OWNER,
        player_id: OWNER_PID,
    };
    hold(mgr, npc, holder, contributors);
}

/// Puts `leader` and each of `mates` in one squad, by player_id.
fn form_squad(mgr: &mut SpaceManager, leader: i32, mates: &[i32]) {
    let member = |pid: i32| SquadMember {
        player_id: pid,
        name: format!("P{pid}"),
        level: 12,
        archetype: 1,
    };
    for &mate in mates {
        mgr.resources
            .squads_mut()
            .force_join(member(mate), member(leader))
            .expect("fixture: the squad forms");
    }
}

/// D-NM36: an owned NPC killed by another player pays the owner, not the
/// killer. The attacker is in range but is neither the owner nor a member.
#[tokio::test]
async fn an_owned_npc_killed_by_another_player_pays_the_owner() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP)], "the owner is paid alone");
}

/// N1: the owner tapped as entity `OWNER`, then logged out. Its entity id now
/// belongs to another player, and the same player logs back in as `RELOG`.
/// The owner is resolved by player_id, so `RELOG` is paid and `OWNER` is not.
#[tokio::test]
async fn a_relogged_owner_is_paid_on_its_new_entity_id() {
    const RELOG: u32 = 9;
    const STRANGER_PID: i32 = 900;
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    mgr.get_entity_mut(OWNER).unwrap().player_id = Some(STRANGER_PID);
    add_pet_owner(&mut mgr, RELOG, "Castle", [0.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(RELOG).unwrap().player_id = Some(OWNER_PID);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(
        grants,
        vec![(RELOG, MOB_XP)],
        "the owner's new entity is paid"
    );
}

/// Item 15 with D-NM69: an owned NPC killed by an NPC still pays the owner,
/// and its loot rolls (the kill is not NPC-held).
#[tokio::test]
async fn an_owned_npc_killed_by_an_npc_pays_the_owner() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    let npc = friendly_npc(&mut mgr, [2.0, 0.0, 0.0]);
    let grants = kill(&mut mgr, mob, npc).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP)]);
    let corpse = mgr.get_entity(mob).unwrap();
    assert!(!corpse.loot.is_empty(), "an owned kill rolls loot");
    assert_ne!(corpse.interaction_type_flags & INT_NORMAL_LOOT, 0);
}

/// Item 15: an NPC-held kill pays nobody and rolls no loot.
#[tokio::test]
async fn an_npc_held_kill_pays_nobody_and_rolls_no_loot() {
    let (mut mgr, mob) = world();
    let holder_npc = friendly_npc(&mut mgr, [9.0, 0.0, 9.0]);
    hold(
        &mut mgr,
        mob,
        Holder::Npc {
            entity_id: holder_npc,
        },
        &[],
    );
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert!(
        grants.is_empty(),
        "an NPC-held kill pays nobody: {grants:?}"
    );
    let corpse = mgr.get_entity(mob).unwrap();
    assert!(corpse.loot.is_empty(), "no loot for an NPC-held kill");
    assert_eq!(corpse.interaction_type_flags & INT_NORMAL_LOOT, 0);
}

/// Item 4: the owner and two members in range split the base floor(50 / 3).
#[tokio::test]
async fn squad_members_in_range_split_the_xp() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID, THIRD_PID]);
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    let share = MOB_XP / 3;
    assert_eq!(
        grants,
        vec![(OWNER, share), (MATE, share), (THIRD, share)],
        "owner first, then members by player_id"
    );
}

/// D-NM66: a squad member out of the 150 m range gets no XP, so the owner
/// keeps the whole base.
#[tokio::test]
async fn a_squad_member_out_of_range_gets_no_xp() {
    let (mut mgr, mob) = world();
    add_pet_owner(&mut mgr, FAR, "Castle", [1000.0, 0.0, 1000.0], 12);
    mgr.get_entity_mut(FAR).unwrap().player_id = Some(704);
    form_squad(&mut mgr, OWNER_PID, &[704]);
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP)], "the far member is not paid");
}

/// Item 1: a player who joined the squad after the tap shares the kill.
#[tokio::test]
async fn a_player_who_joined_the_squad_after_the_tap_shares() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP / 2), (MATE, MOB_XP / 2)]);
}

/// Item 2: a player who left the squad before the kill gets nothing.
#[tokio::test]
async fn a_player_who_left_the_squad_gets_nothing() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    mgr.resources.squads_mut().leave(MATE_PID);
    owner_hold(&mut mgr, mob, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP)], "the leaver is not paid");
}

/// Item 3: a contributor outside the squad is credited for quests only, so
/// the XP stays with the owner.
#[tokio::test]
async fn a_non_member_contributor_gets_no_xp() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[(CONTRIB, CONTRIB_PID)]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP)]);
}

/// R-OA-3: an absent owner (its player has no entity in the space) pays the
/// squad members in range, which here is one member.
#[tokio::test]
async fn an_absent_owner_pays_the_members_in_range() {
    let (mut mgr, mob) = world();
    mgr.destroy_entity(OWNER);
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    let holder = Holder::Player {
        entity_id: 9999,
        player_id: OWNER_PID,
    };
    hold(&mut mgr, mob, holder, &[]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(
        grants,
        vec![(MATE, MOB_XP)],
        "the member takes the whole base"
    );
}

/// Item 14 with `transfer_xp`: a pet's killing blow scales only its owner's
/// share; the squad member's share is paid as it is. The fixture sets 0.4
/// because the shipped 1.0 cannot tell a scaled share from an unscaled one.
#[tokio::test]
async fn a_pet_killing_blow_scales_only_its_owners_share() {
    let (mut mgr, mob) = world();
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    owner_hold(&mut mgr, mob, &[]);
    mgr.get_entity_mut(pet)
        .unwrap()
        .extensions
        .get_mut::<PetState>()
        .unwrap()
        .transfer_xp = 0.4;
    let grants = kill(&mut mgr, mob, pet).await;
    assert_eq!(grants, vec![(OWNER, 10), (MATE, MOB_XP / 2)]);
}

/// Legacy: a kill with no ownership state keeps the killing-blow rule, so the
/// killer is paid and the squad is not.
#[tokio::test]
async fn a_kill_with_no_ownership_state_keeps_the_killing_blow_rule() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(ATTACKER, MOB_XP)]);
}

/// Item 14: a pet's killing blow scales only the pet owner's share, here the
/// killer's. Base 50 over three recipients is 16 each; 16 x 0.4 rounds to 6 for
/// the killer, and the two members stay at 16. Scaling every share makes the
/// member assertions fail.
#[tokio::test]
async fn pet_scale_applies_only_to_the_killing_blow_share() {
    let (mut mgr, mob) = world();
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID, THIRD_PID]);
    owner_hold(&mut mgr, mob, &[]);
    mgr.get_entity_mut(pet)
        .unwrap()
        .extensions
        .get_mut::<PetState>()
        .unwrap()
        .transfer_xp = 0.4;
    let grants = kill(&mut mgr, mob, pet).await;
    assert_eq!(grants, vec![(OWNER, 6), (MATE, 16), (THIRD, 16)]);
}

/// Item 14: the owner of a pet that did not make the killing blow gets an
/// unscaled share. ATTACKER, a player with no pet, kills the owner's hold, so
/// the owner and the member split 50 as 25 each. Applying the pet's 0.4 to any
/// kill in the owner's name would pay the owner 10 and fails this test.
#[tokio::test]
async fn pet_owner_who_is_not_killer_gets_an_unscaled_share() {
    let (mut mgr, mob) = world();
    let pet = mgr
        .spawn_pet_from_template(OWNER, PET_FIXTURE_TEMPLATE_ID, 2826)
        .expect("fixture: the pet spawns");
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    owner_hold(&mut mgr, mob, &[]);
    mgr.get_entity_mut(pet)
        .unwrap()
        .extensions
        .get_mut::<PetState>()
        .unwrap()
        .transfer_xp = 0.4;
    let grants = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(grants, vec![(OWNER, MOB_XP / 2), (MATE, MOB_XP / 2)]);
}
