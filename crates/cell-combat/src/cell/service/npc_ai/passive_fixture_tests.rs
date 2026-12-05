//! NM-D43 (D-NM41): a passive lineup fixture never falls back to an attack,
//! even when it carries a combat kit.
//!
//! The Horden (template 72) keeps its set 361 / Bite 983 as data. Its lineup
//! clone (template 1558) has no set and is faction 1 (World Object). The
//! passive mechanism is the faction: no player or NPC may attack a faction 1
//! actor, none of them is hostile to players, and none seeks NPC targets, so
//! nothing ever hands it a threat. The kit is NOT a guard: `generate_threat`
//! has no faction check, and `choose_npc_ability` would pick 983 for any
//! faction 1 actor that did get one (see
//! `a_forced_threat_would_make_a_kitted_fixture_bite`, a characterization).
//!
//! Revert proof: give the fixture faction 10 (the hostile faction) and
//! `a_faction_one_fixture_with_a_combat_kit_cannot_fight_or_be_fought` fails
//! on its first assertion; `the_same_kit_on_a_hostile_faction_is_fightable`
//! is the control that proves the gates are what hold the fixture back.

use cimmeria_entity::cell_entity::AiState;

use crate::cell::combat::{self, AggroCause};
use crate::cell::space_manager::SpaceManager;

/// Bite, the one ability of Horden set 361.
const BITE: i32 = 983;
const PLAYER: u32 = 1;
const FIXTURE: u32 = 100;
/// The World Object faction every lineup actor carries.
const FACTION_WORLD_OBJECT: u8 = 1;
/// The hostile faction (`faction_reaction::HOSTILE_FACTION`).
const FACTION_HOSTILE: u8 = 10;

fn world(faction: u8) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" Instanced="false" MinX="0" MaxX="100" MinY="0" MaxY="100" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Agnos" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_entity(PLAYER, "Agnos", [10.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(PLAYER).unwrap().is_player = true;
    mgr.spawn_npc(FIXTURE, "Agnos", [11.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    let e = mgr.get_entity_mut(FIXTURE).unwrap();
    e.faction = faction;
    // `spawn_npc` grants the 592 placeholder; the Horden kit is 983 alone.
    e.abilities.remove_ability(combat::NPC_DEFAULT_ABILITY);
    e.abilities.add_ability(BITE);
    mgr
}

#[test]
fn a_faction_one_fixture_with_a_combat_kit_cannot_fight_or_be_fought() {
    let mut mgr = world(FACTION_WORLD_OBJECT);
    mgr.spawn_npc(200, "Agnos", [12.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(200).unwrap().faction = FACTION_HOSTILE;
    let player = mgr.get_entity(PLAYER).unwrap();
    let fixture = mgr.get_entity(FIXTURE).unwrap();
    assert!(fixture.abilities.known_ability_ids().contains(&BITE));
    assert!(
        !combat::player_may_attack_pve(player, fixture),
        "a player cannot attack the fixture, so no damage can threaten it"
    );
    assert!(
        !combat::is_hostile_to_players(fixture),
        "no proximity aggro"
    );
    assert!(!combat::seeks_npc_targets(fixture), "no NPC-target scan");
    assert!(
        !combat::may_hit_in_area(player, fixture, &Default::default()),
        "a player's area ability skips it"
    );
    assert!(
        !combat::npc_may_target_npc(mgr.get_entity(200).unwrap(), fixture),
        "no hostile NPC takes the fixture as a target"
    );
    assert_eq!(fixture.ai_state(), AiState::Idle);
}

#[test]
fn the_same_kit_on_a_hostile_faction_is_fightable() {
    let mgr = world(FACTION_HOSTILE);
    let player = mgr.get_entity(PLAYER).unwrap();
    let fixture = mgr.get_entity(FIXTURE).unwrap();
    assert!(combat::player_may_attack_pve(player, fixture));
    assert!(combat::is_hostile_to_players(fixture));
}

/// Characterization, not a guard: only the faction keeps a kitted fixture
/// out of a fight. A threat forced onto it (a content `generate_threat`)
/// moves it to Fighting and the selector picks Bite. Pinned so a later
/// faction check in `generate_threat` shows up as a deliberate change.
#[test]
fn a_forced_threat_would_make_a_kitted_fixture_bite() {
    let mut mgr = world(FACTION_WORLD_OBJECT);
    let _ = combat::generate_threat(&mut mgr, PLAYER, FIXTURE, 10.0, AggroCause::ContentThreat);
    assert_eq!(
        mgr.get_entity(FIXTURE).unwrap().ai_state(),
        AiState::Fighting
    );
    assert_eq!(
        super::ability_select::choose_npc_ability(FIXTURE, &mgr),
        Some(BITE)
    );
}

/// With no kit at all (the lineup clone, set NULL) the selector holds fire,
/// so even a forced threat cannot make it attack (`PLACEHOLDER_POLICY` is
/// `Never`). This is the second layer of the passive mechanism.
#[test]
fn a_kitless_fixture_selects_no_ability_even_when_fighting() {
    let mut mgr = world(FACTION_WORLD_OBJECT);
    mgr.get_entity_mut(FIXTURE)
        .unwrap()
        .abilities
        .remove_ability(BITE);
    let _ = combat::generate_threat(&mut mgr, PLAYER, FIXTURE, 10.0, AggroCause::ContentThreat);
    assert_eq!(
        super::ability_select::choose_npc_ability(FIXTURE, &mgr),
        None
    );
}
