//! NM-D05: peaceful NPCs stay peaceful. Template 69 (Malfunctioning Drone,
//! faction 1, pen spawn 14347) and template 63861 (Union Omega ambient Free
//! Jaffa Warrior, faction 1, UO-14) must never cast, aggro or leave `Idle`
//! while a player stands near them, including after the player attacks a
//! neighbour. The guards are live-DB; the investigations pin today's behaviour
//! and change no runtime code. TEST ONLY / NOT TESTED LIVE. Findings NF-16, NF-21.
//!
//! The kit check is the one place a new ability bucket would show: the casts,
//! aggro and `aiState` checks stay idle for a peaceful NPC, so they alone would
//! not catch a bucket added to it. Template 69 holds set 373 (the drone kit,
//! ability 1216, NR-13) and template 63861 holds no set (`ability_set_id` NULL).
//! Revert proof: setting template 69 to set 6 fails the kit assertion by name.
//! The player is connected and witnesses every NPC (`connect_entity`,
//! `compute_aoi_changes`): the Idle aggro scan reads the witness list, so
//! without it no NPC could aggro and the guards would pass for a hostile NPC
//! too (control test below).
//! The player's HP in phase 1 is the direct cast signal: nothing else in range can hurt the player.

use cimmeria_entity::cell_entity::AiState;
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

use super::super::live_db::{fight_space, pass, spawn};
use crate::cell::combat::{generate_threat, AggroCause};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::load_spawn_templates;
use crate::test_support::require_db_or_skip;

const PLAYER: u32 = 1;
const DRONE: u32 = 200_901;
const AMBIENT: u32 = 200_902;
const NEIGHBOUR: u32 = 200_903;
const DRONE_TEMPLATE: i32 = 69;
const AMBIENT_TEMPLATE: i32 = 63861;
/// The hostile drone (faction 10, set 373) that the player attacks as the neighbour.
const HOSTILE_DRONE_TEMPLATE: i32 = 1396;
/// The player watches from 10 u (inside the 18 u default aggro radius), the
/// peaceful pair stand 12 u apart, the neighbour 8 u in front of them.
const WATCHER: [f32; 3] = [6.0, 0.0, -8.0];
const PASSES: usize = 10;

/// The sorted known ability ids on an entity, the bucket the AI selects from.
fn kit(mgr: &SpaceManager, id: u32) -> Vec<i32> {
    let mut ids = mgr.get_entity(id).unwrap().abilities.known_ability_ids();
    ids.sort_unstable();
    ids
}

/// The current health of `id`.
fn hp(mgr: &SpaceManager, id: u32) -> i32 {
    mgr.get_entity(id).unwrap().stats.get(HEALTH).unwrap().cur
}

/// True when `id` has aggroed or left `Idle`. An NPC casts only from the
/// fight tick, which never runs in `Idle`, so this also covers every cast.
/// `pending_cast` is not read: `pass()` fires and clears every due cast
/// before it returns, so it is always `None` here.
fn engaged(mgr: &SpaceManager, id: u32) -> bool {
    let e = mgr.get_entity(id).unwrap();
    !e.threat_list.is_empty() || e.ai_state() != AiState::Idle
}

#[tokio::test]
async fn live_db_peaceful_guard_templates_hold_only_the_pinned_kit() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool)
        .await
        .expect("load_spawn_templates must succeed");
    let mut mgr = fight_space(&pool, WATCHER).await;
    spawn(&mut mgr, &templates, DRONE, DRONE_TEMPLATE, 0.0, 0.0);
    spawn(&mut mgr, &templates, AMBIENT, AMBIENT_TEMPLATE, 12.0, 0.0);
    assert_eq!(
        kit(&mgr, DRONE),
        vec![1216],
        "template 69 holds set 373 only (the drone kit 1216); a new bucket fails here"
    );
    assert_eq!(
        kit(&mgr, AMBIENT),
        Vec::<i32>::new(),
        "template 63861 holds no ability bucket (ability_set_id NULL)"
    );
}

#[tokio::test]
async fn live_db_peaceful_guard_idle_passes_and_neighbour_attack_leave_them_peaceful() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool)
        .await
        .expect("load_spawn_templates must succeed");
    let mut mgr = fight_space(&pool, WATCHER).await;
    spawn(&mut mgr, &templates, DRONE, DRONE_TEMPLATE, 0.0, 0.0);
    spawn(&mut mgr, &templates, AMBIENT, AMBIENT_TEMPLATE, 12.0, 0.0);
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    assert!(
        !mgr.get_witnesses_of(DRONE).is_empty() && !mgr.get_witnesses_of(AMBIENT).is_empty(),
        "the player must witness both peaceful NPCs, or the scan has nothing to reject"
    );
    let peaceful = [DRONE, AMBIENT];
    let (tx, mut rx) = mpsc::channel(65_536);

    // Ten AI passes with the player in range and nothing else engaged.
    let mut engaged_ever = false;
    let hp0 = peaceful.map(|id| hp(&mgr, id));
    let player_hp0 = hp(&mgr, PLAYER);
    for _ in 0..PASSES {
        pass(&mut mgr, &peaceful, &tx, &mut rx).await;
        engaged_ever |= peaceful.iter().any(|&id| engaged(&mgr, id));
    }
    assert_eq!(
        hp(&mgr, PLAYER),
        player_hp0,
        "the player lost health with only peaceful NPCs in range: a peaceful NPC cast"
    );
    assert!(!engaged_ever, "a peaceful NPC engaged with no attack");

    // The player attacks a neighbour: a hostile drone 8 u in front of the pair.
    spawn(
        &mut mgr,
        &templates,
        NEIGHBOUR,
        HOSTILE_DRONE_TEMPLATE,
        0.0,
        8.0,
    );
    let _ = mgr.compute_aoi_changes();
    let _ = generate_threat(&mut mgr, PLAYER, NEIGHBOUR, 1.0, AggroCause::Damage);
    for _ in 0..PASSES {
        pass(&mut mgr, &[NEIGHBOUR], &tx, &mut rx).await;
        pass(&mut mgr, &peaceful, &tx, &mut rx).await;
        engaged_ever |= peaceful.iter().any(|&id| engaged(&mgr, id));
    }
    assert!(
        !engaged_ever,
        "a neighbour's fight must not pull a peaceful NPC into combat"
    );
    for (i, id) in peaceful.into_iter().enumerate() {
        let e = mgr.get_entity(id).unwrap();
        assert_eq!(e.ai_state(), AiState::Idle, "{id} stays Idle");
        assert!(e.threat_list.is_empty(), "{id} holds no threat");
        assert_eq!(hp(&mgr, id), hp0[i], "{id} takes no damage");
    }
    assert_eq!(kit(&mgr, DRONE), vec![1216], "the drone kit is unchanged");
    assert!(
        kit(&mgr, AMBIENT).is_empty(),
        "the ambient kit is unchanged"
    );
}

/// Investigation (NM-D05): pins current behaviour; TEST ONLY, not a fix.
/// The player attacks the peaceful drone (69) directly, 10 u away.
/// No cast column: `pass()` clears `pending_cast` before it returns, so HP changes are the evidence.
#[tokio::test]
async fn live_db_investigation_player_attack_on_drone_69() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool)
        .await
        .expect("load_spawn_templates must succeed");
    let mut mgr = fight_space(&pool, WATCHER).await;
    spawn(&mut mgr, &templates, DRONE, DRONE_TEMPLATE, 0.0, 0.0);
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(65_536);
    let drone_hp0 = hp(&mgr, DRONE);
    let player_hp0 = hp(&mgr, PLAYER);
    let _ = generate_threat(&mut mgr, PLAYER, DRONE, 1.0, AggroCause::Damage);
    for pass_no in 1..=PASSES {
        pass(&mut mgr, &[DRONE], &tx, &mut rx).await;
        let e = mgr.get_entity(DRONE).unwrap();
        println!(
            "69 pass {pass_no}: state={:?} threat={} drone_hp={} player_hp={}",
            e.ai_state(),
            e.threat_list.len(),
            hp(&mgr, DRONE),
            hp(&mgr, PLAYER),
        );
    }
    println!(
        "69 summary: drone_hp {drone_hp0} -> {}, player_hp {player_hp0} -> {}, kit={:?}",
        hp(&mgr, DRONE),
        hp(&mgr, PLAYER),
        kit(&mgr, DRONE),
    );
}

/// Investigation (NM-D05): pins current behaviour; TEST ONLY, not a fix.
/// The hostile drone (1396, faction 10, set 373) with no attack from the
/// player: records whether it aggroes and casts on the player at 10 u.
/// No cast column: `pass()` clears `pending_cast` before it returns, so HP changes are the evidence.
#[tokio::test]
async fn live_db_investigation_hostile_drone_1396_aggro_and_casts() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool)
        .await
        .expect("load_spawn_templates must succeed");
    let mut mgr = fight_space(&pool, WATCHER).await;
    spawn(
        &mut mgr,
        &templates,
        NEIGHBOUR,
        HOSTILE_DRONE_TEMPLATE,
        0.0,
        0.0,
    );
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(65_536);
    let player_hp0 = hp(&mgr, PLAYER);
    for pass_no in 1..=PASSES {
        pass(&mut mgr, &[NEIGHBOUR], &tx, &mut rx).await;
        let e = mgr.get_entity(NEIGHBOUR).unwrap();
        println!(
            "1396 pass {pass_no}: state={:?} threat={} player_hp={}",
            e.ai_state(),
            e.threat_list.len(),
            hp(&mgr, PLAYER),
        );
    }
    println!(
        "1396 summary: player_hp {player_hp0} -> {}, kit={:?}",
        hp(&mgr, PLAYER),
        kit(&mgr, NEIGHBOUR),
    );
}

/// Control (NM-D05): a hostile drone must engage at the watcher's range, or the
/// peaceful guard above is vacuous. The drone (1396) sits 10 u from the player.
#[tokio::test]
async fn live_db_peaceful_guard_control_hostile_drone_engages_at_watcher_range() {
    let pool = require_db_or_skip!();
    let templates = load_spawn_templates(&pool)
        .await
        .expect("load_spawn_templates must succeed");
    let mut mgr = fight_space(&pool, WATCHER).await;
    spawn(
        &mut mgr,
        &templates,
        NEIGHBOUR,
        HOSTILE_DRONE_TEMPLATE,
        0.0,
        0.0,
    );
    mgr.connect_entity(PLAYER);
    let _ = mgr.compute_aoi_changes();
    let (tx, mut rx) = mpsc::channel(65_536);
    for _ in 0..PASSES {
        pass(&mut mgr, &[NEIGHBOUR], &tx, &mut rx).await;
        if engaged(&mgr, NEIGHBOUR) {
            break;
        }
    }
    assert!(
        engaged(&mgr, NEIGHBOUR),
        "a hostile drone at 10 u must engage, or the peaceful guard is vacuous"
    );
}
