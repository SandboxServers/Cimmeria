//! Quest credit follows encounter ownership (NM-O03f). Each test drives a
//! kill through `credit_single_target` and reads the `EntityDeath` and
//! `EntityDeathMissionOnly` rows the owner, squad and contributors raise.
//!
//! The owner gets the world chains (`EntityDeath`). Squad members and in-range
//! contributors get only the mission-gated chains (`EntityDeathMissionOnly`).
//! An NPC-held kill raises nothing. A kill with no ownership state keeps the
//! killing-blow rule.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use std::time::Instant;

use cimmeria_cell_world::cell::squad::{SquadMember, SquadResources};
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::super::kill_credit::credit_single_target;
use super::*;
use crate::cell::abilities::owned_plain_npc_kill;
use crate::cell::combat::HOSTILE_FACTION;
use crate::cell::content_events::ContentEvents;
use crate::cell::ownership::{Contribution, EncounterOwnership, Holder};
use crate::test_support::{
    add_pet_owner, seed_pet_template, RecordedContentEvent, RecordingContentEvents,
    PET_FIXTURE_TEMPLATE_ID,
};

pub(super) const OWNER: u32 = 10;
pub(super) const OWNER_PID: i32 = 700;
const MATE: u32 = 11;
const MATE_PID: i32 = 701;
const THIRD: u32 = 12;
const THIRD_PID: i32 = 702;
const CONTRIB: u32 = 13;
const CONTRIB_PID: i32 = 703;
pub(super) const ATTACKER: u32 = 14;
const ATTACKER_PID: i32 = 800;
const FAR: u32 = 15;
const FAR_PID: i32 = 704;
pub(super) const NPC_TAG: &str = "Hallway01_Guard";

/// The owner, a squad mate, a second squad member, an in-range contributor,
/// a player attacker and a far contributor 200 m out (past the 150 m
/// ownership range), all in Castle, and one hostile tagged mob 4 m from the
/// owner. Returns `(mgr, mob)`.
pub(super) fn world() -> (SpaceManager, u32) {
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
        (FAR, FAR_PID, [200.0, 0.0, 0.0]),
    ] {
        add_pet_owner(&mut mgr, eid, "Castle", pos, 12);
        mgr.get_entity_mut(eid).unwrap().player_id = Some(pid);
    }
    let mob = mgr.allocate_npc_id();
    mgr.spawn_npc(mob, "Castle", [4.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(m) = mgr.get_entity_mut(mob) {
        m.faction = HOSTILE_FACTION;
        m.tag = Some(NPC_TAG.to_string());
        if let Some(stat) = m.stats.get_mut(HEALTH) {
            stat.update(0, 100, 100);
            stat.clear_dirty();
        }
    }
    let _ = mgr.compute_aoi_changes();
    (mgr, mob)
}

/// Gives `npc` the ownership state `holder`, with `contributors` as
/// (entity_id, player_id) pairs.
fn hold(mgr: &mut SpaceManager, npc: u32, holder: Holder, contributors: &[(u32, i32)]) {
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
        holder,
        tapped_at: now,
        last_holder_damage: now,
        last_presence: now,
        contributors,
    };
    mgr.get_entity_mut(npc).unwrap().extensions.insert(state);
}

/// The owner's hold on `npc`, the usual case.
pub(super) fn owner_hold(mgr: &mut SpaceManager, npc: u32, contributors: &[(u32, i32)]) {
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

/// Kills `mob` as `attacker` through the primary-target credit path, then
/// returns the quest-credit rows the recorder saw (`EntityDeath` and
/// `EntityDeathMissionOnly`), oldest first.
async fn kill(mgr: &mut SpaceManager, mob: u32, attacker: u32) -> Vec<RecordedContentEvent> {
    if let Some(stat) = mgr
        .get_entity_mut(mob)
        .and_then(|m| m.stats.get_mut(HEALTH))
    {
        stat.update(0, 0, 100);
    }
    let recorder = RecordingContentEvents::new();
    let events: &dyn ContentEvents = &recorder;
    let (tx, _rx) = mpsc::channel(128);
    credit_single_target(attacker, mob as i32, true, true, events, &tx, mgr).await;
    deaths(&recorder)
}

/// The `EntityDeath` and `EntityDeathMissionOnly` rows, in order.
pub(super) fn deaths(recorder: &RecordingContentEvents) -> Vec<RecordedContentEvent> {
    recorder
        .events()
        .into_iter()
        .filter(|e| {
            matches!(
                e,
                RecordedContentEvent::EntityDeath { .. }
                    | RecordedContentEvent::EntityDeathMissionOnly { .. }
            )
        })
        .collect()
}

pub(super) fn world_death(killer: u32, player: i32) -> RecordedContentEvent {
    RecordedContentEvent::EntityDeath {
        killer_entity_id: killer,
        player_id: player,
        entity_tag: NPC_TAG.to_string(),
    }
}

fn mission_death(killer: u32, player: i32) -> RecordedContentEvent {
    RecordedContentEvent::EntityDeathMissionOnly {
        killer_entity_id: killer,
        player_id: player,
        entity_tag: NPC_TAG.to_string(),
    }
}

/// D-NM36: an owned NPC killed by another player raises the owner's world
/// chains. The attacker is in range but is neither the owner nor a member.
#[tokio::test]
async fn the_owner_gets_entity_death_when_another_player_kills() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(rows, vec![world_death(OWNER, OWNER_PID)]);
}

/// N1: the owner taps as `OWNER`, logs out, and the same player returns as
/// `RELOG`. Another player then takes the old `OWNER` id. The owner's
/// `entity_death` goes to `RELOG` and nothing goes to the reused id.
#[tokio::test]
async fn a_relogged_owner_gets_entity_death_on_its_new_entity_id() {
    const RELOG: u32 = 9;
    const STRANGER_PID: i32 = 900;
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    mgr.destroy_entity(OWNER);
    add_pet_owner(&mut mgr, RELOG, "Castle", [0.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(RELOG).unwrap().player_id = Some(OWNER_PID);
    add_pet_owner(&mut mgr, OWNER, "Castle", [0.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(OWNER).unwrap().player_id = Some(STRANGER_PID);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(rows, vec![world_death(RELOG, OWNER_PID)]);
}

/// Items 1 and 3: each squad member gets mission-only credit, the owner
/// keeps the world credit.
#[tokio::test]
async fn squad_members_get_mission_only_entity_death() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID, THIRD_PID]);
    owner_hold(&mut mgr, mob, &[]);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(rows.len(), 3, "owner plus two members: {rows:?}");
    assert!(rows.contains(&world_death(OWNER, OWNER_PID)));
    assert!(rows.contains(&mission_death(MATE, MATE_PID)));
    assert!(rows.contains(&mission_death(THIRD, THIRD_PID)));
    assert!(
        !rows.contains(&mission_death(OWNER, OWNER_PID)),
        "the owner gets the world credit only"
    );
}

/// Item 3 with D-NM68: an in-range contributor who is not in the squad gets
/// mission-only credit.
#[tokio::test]
async fn an_in_range_contributor_gets_mission_only_entity_death() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[(CONTRIB, CONTRIB_PID)]);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert!(rows.contains(&world_death(OWNER, OWNER_PID)));
    assert!(rows.contains(&mission_death(CONTRIB, CONTRIB_PID)));
    assert_eq!(rows.len(), 2, "no other row: {rows:?}");
}

/// Item 3: a contributor out of range of the kill gets nothing; the owner
/// still gets the world credit.
#[tokio::test]
async fn an_out_of_range_contributor_gets_nothing() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[(FAR, FAR_PID)]);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(rows, vec![world_death(OWNER, OWNER_PID)]);
}

/// Item 15: an NPC-held kill fires no quest credit at all, and the killing
/// blow does not fall through to the player.
#[tokio::test]
async fn an_npc_held_kill_fires_no_entity_death() {
    let (mut mgr, mob) = world();
    let holder = Holder::Npc { entity_id: mob };
    hold(&mut mgr, mob, holder, &[]);
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert!(rows.is_empty(), "an NPC-held kill pays nobody: {rows:?}");
}

/// No ownership state: the killing-blow rule credits the killer.
#[tokio::test]
async fn a_legacy_kill_still_credits_the_killer() {
    let (mut mgr, mob) = world();
    let rows = kill(&mut mgr, mob, ATTACKER).await;
    assert_eq!(rows, vec![world_death(ATTACKER, ATTACKER_PID)]);
}

/// N2: an owned NPC killed by a plain NPC fires the owner's `entity_death` and
/// the in-range squad member's mission-only credit. The plain attacker has no
/// kill-credit wrapper, so the death is fired by `owned_plain_npc_kill` after
/// the attack.
#[tokio::test]
async fn an_owned_npc_killed_by_a_plain_npc_fires_quest_credit() {
    let (mut mgr, mob) = world();
    form_squad(&mut mgr, OWNER_PID, &[MATE_PID]);
    owner_hold(&mut mgr, mob, &[]);
    if let Some(stat) = mgr
        .get_entity_mut(mob)
        .and_then(|m| m.stats.get_mut(HEALTH))
    {
        stat.update(0, 0, 100);
    }
    let recorder = RecordingContentEvents::new();
    let events: &dyn ContentEvents = &recorder;
    let (tx, _rx) = mpsc::channel(128);
    owned_plain_npc_kill(mob, true, events, &tx, &mut mgr).await;
    let rows = deaths(&recorder);
    assert_eq!(rows.len(), 2, "owner plus one member: {rows:?}");
    assert!(rows.contains(&world_death(OWNER, OWNER_PID)));
    assert!(rows.contains(&mission_death(MATE, MATE_PID)));
}
