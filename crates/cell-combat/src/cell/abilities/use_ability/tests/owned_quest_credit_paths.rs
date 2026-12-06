//! Quest credit for an owned NPC on the ground and AoE paths (NM-O03f). The
//! fixtures are `owned_quest_credit`'s. The ground hook is
//! `credit_ground_deaths` and the AoE hook is the secondary loop in
//! `credit_single_target`; each test fails if its own hook is reverted. The
//! DoT hook is covered in `registered_pet_kill_credit.rs`.

use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::super::kill_credit::{credit_ground_deaths, credit_single_target};
use super::owned_quest_credit::{
    deaths, owner_hold, world, world_death, ATTACKER, OWNER, OWNER_PID,
};
use super::*;
use crate::cell::content_events::ContentEvents;
use crate::test_support::RecordingContentEvents;

/// Sets `mob` to 0 HP, the state after its killing blow.
fn kill_hp(mgr: &mut SpaceManager, mob: u32) {
    if let Some(stat) = mgr
        .get_entity_mut(mob)
        .and_then(|m| m.stats.get_mut(HEALTH))
    {
        stat.update(0, 0, 100);
    }
}

/// A ground cast's kill of an owned NPC pays the owner the world chains.
#[tokio::test]
async fn a_ground_kill_of_an_owned_npc_credits_the_owner() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    kill_hp(&mut mgr, mob);
    let recorder = RecordingContentEvents::new();
    let events: &dyn ContentEvents = &recorder;
    let (tx, _rx) = mpsc::channel(128);
    credit_ground_deaths(ATTACKER, vec![mob], events, &tx, &mut mgr).await;
    assert_eq!(deaths(&recorder), vec![world_death(OWNER, OWNER_PID)]);
}

/// An AoE secondary kill of an owned NPC, recorded on the attacker's
/// scratchpad, pays the owner the world chains.
#[tokio::test]
async fn an_aoe_secondary_kill_of_an_owned_npc_credits_the_owner() {
    let (mut mgr, mob) = world();
    owner_hold(&mut mgr, mob, &[]);
    kill_hp(&mut mgr, mob);
    mgr.get_entity_mut(ATTACKER)
        .unwrap()
        .last_aoe_deaths
        .push(mob);
    let recorder = RecordingContentEvents::new();
    let events: &dyn ContentEvents = &recorder;
    let (tx, _rx) = mpsc::channel(128);
    credit_single_target(ATTACKER, 0, true, false, events, &tx, &mut mgr).await;
    assert_eq!(deaths(&recorder), vec![world_death(OWNER, OWNER_PID)]);
}
