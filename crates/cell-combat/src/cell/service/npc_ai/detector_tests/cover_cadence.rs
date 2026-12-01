//! NY-54j: the cover step's timing, pinned on today's code.
//!
//! TEST ONLY / NOT TESTED LIVE. These tests change no runtime code. They
//! pin what Lomiada's "NID cover is laggy" report (handoff 6.1) can and
//! cannot be: the AI cadence itself (2 s, owned by NY-53n and
//! `message_loop.rs:240`) is not re-measured here; this file pins only the
//! cover-specific parts.
//!
//! - a cover pick installs its route in the same AI tick; an NPC walking to
//!   its slot fires only when it faces its target with line of sight (D-NM7,
//!   NM-B07b), and otherwise launches nothing (the first two tests pin the
//!   facing-away case);
//! - arrival is noticed only by an AI tick, and then the launch fires from
//!   the slot in that same tick;
//! - a seek that finds no slot is retried after `SEEK_RETRY` (4 s), not on
//!   every 2 s tick.

use std::time::{Duration, Instant};

use cimmeria_common::{EntityId, Vector3};
use cimmeria_entity::abilities::AbilityDef;
use cimmeria_entity::cell_entity::AiState;

use super::{add_npc, add_threat_player, ai_tick, castle_mgr, NPC};
use crate::cell::cover::{
    maintain_cover_for_npc_checked, Cover, CoverDecision, CoverHeight, CoverNode, CoverQuality,
    CoverQuery, CoverWeights, NoCoverReason, SEEK_RETRY,
};
use crate::cell::space_manager::SpaceManager;
use crate::test_support::LogCapture;

/// Auto Attack: template 24's ranged auto-attack in the seed.
const AUTO_ATTACK: i32 = 559;
/// Where the one world-8 cover node stands: 6 u from the NPC, on the line to
/// the target, 14 u from the target.
const SLOT: [f32; 3] = [6.0, 0.0, 0.0];

fn node() -> CoverNode {
    CoverNode {
        chunk_id: 800_001,
        node_id: 0,
        world_id: 8,
        pos: Vector3::new(SLOT[0], SLOT[1], SLOT[2]),
        orient: 0.0,
        height: CoverHeight::Mid,
        quality: CoverQuality::Good,
        width: 1.0,
        tail: [0; 4],
    }
}

fn auto_attack_def() -> AbilityDef {
    AbilityDef {
        ability_id: AUTO_ATTACK,
        name: "Auto Attack".to_string(),
        cooldown: 8.0,
        warmup: 0.0,
        flags: 0,
        is_ranged: true,
        min_range: 0.0,
        max_range: 30.0,
        target_type_id: 0,
        effect_ids: vec![],
        moniker_ids: vec![],
        item_monikers: vec![],
        required_ammo: 0,
        event_set_id: None,
        velocity: 0.0,
        type_id: Default::default(),
        passive: false,
    }
}

/// A meshless Castle fight: a cover NPC at the origin with 559 known, one
/// cover node 6 u away, the target 20 u away (in range, so the pick is the
/// in-range kind with a 10 u move limit).
fn fight() -> SpaceManager {
    let mut mgr = castle_mgr();
    mgr.cover = Cover::from_loaded(Vec::new(), vec![node()]);
    mgr.ability_defs.insert(AUTO_ATTACK, auto_attack_def());
    add_npc(&mut mgr, "Castle", [0.0; 3], None, AiState::Fighting);
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.use_cover = true;
        npc.is_stationary = false;
        npc.abilities.add_ability(AUTO_ATTACK);
    }
    add_threat_player(&mut mgr, "Castle", [20.0, 0.0, 0.0]);
    mgr
}

fn outcomes(logs: &crate::test_support::LogCaptureGuard, outcome: &str) -> usize {
    logs.all()
        .iter()
        .filter(|c| c.target == "npc_ai" && c.has_field("decision_outcome", outcome))
        .count()
}

fn on_cooldown(mgr: &SpaceManager) -> bool {
    mgr.get_entity(NPC)
        .unwrap()
        .abilities
        .is_on_cooldown(AUTO_ATTACK)
}

/// Investigation (NY-54j): pins current behaviour; TEST ONLY, not a fix.
///
/// The AI tick that picks a slot installs the route to it in that same
/// tick (so the NPC moves on the next 100 ms movement tick: movement runs
/// before the AI in a pass, `message_loop.rs:232` then `:240`), and fires
/// nothing that tick: facing away, `fight.rs` returns while walking (D-NM7).
/// Class CURRENT CIMMERIA IMPLEMENTATION; Lomiada label "Current Cimmeria
/// runtime observed" is NOT claimed (no live run).
#[tokio::test]
async fn a_cover_pick_facing_away_installs_the_route_and_drops_the_launch() {
    let mut mgr = fight();
    // D-NM7 facing-away pin: facing -X, away from the player at +X.
    mgr.get_entity_mut(NPC).unwrap().direction =
        Vector3::new(0.0, -std::f32::consts::FRAC_PI_2, 0.0);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    let npc = mgr.get_entity(NPC).unwrap();
    let end = npc
        .nav_path
        .back()
        .expect("route installed in the pick tick");
    assert!(
        (end.x - SLOT[0]).abs() < 0.01,
        "route ends at the slot: {end:?}"
    );
    assert_eq!(outcomes(&logs, "move_to_cover"), 1, "{:#?}", logs.all());
    assert_eq!(outcomes(&logs, "attack_in_place"), 0, "{:#?}", logs.all());
    assert!(!on_cooldown(&mgr), "559 was not launched in the pick tick");
}

/// Investigation (NY-54j): pins current behaviour; TEST ONLY, not a fix.
///
/// While the NPC is still walking (route left, not within the arrive
/// radius) and faces away, every later AI tick keeps the route and launches
/// nothing.
#[tokio::test]
async fn a_walking_npc_facing_away_launches_nothing() {
    let mut mgr = fight();
    ai_tick(&mut mgr).await;
    let logs = LogCapture::install();
    // 2 s later: the NPC has moved 3 u, a route is left, the slot is 3 u off.
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.position = Vector3::new(3.0, 0.0, 0.0);
        npc.direction = Vector3::new(0.0, -std::f32::consts::FRAC_PI_2, 0.0);
    }
    ai_tick(&mut mgr).await;
    assert_eq!(outcomes(&logs, "attack_in_place"), 0, "{:#?}", logs.all());
    assert_eq!(
        outcomes(&logs, "attack_while_walking"),
        0,
        "{:#?}",
        logs.all()
    );
    assert_eq!(
        outcomes(&logs, "move_to_cover"),
        0,
        "slot kept, not re-picked"
    );
    assert!(!mgr.get_entity(NPC).unwrap().nav_path.is_empty());
    assert!(!on_cooldown(&mgr));
}

/// D-NM7 (NM-B07b): TEST ONLY / NOT TESTED LIVE. Walking to its slot and facing
/// its target, the NPC fires 559 and keeps its route.
#[tokio::test]
async fn a_walking_npc_facing_its_target_fires_559_and_keeps_walking() {
    let mut mgr = fight();
    ai_tick(&mut mgr).await;
    mgr.get_entity_mut(NPC).unwrap().position = Vector3::new(3.0, 0.0, 0.0);
    crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    assert_eq!(
        outcomes(&logs, "attack_while_walking"),
        1,
        "{:#?}",
        logs.all()
    );
    assert_eq!(outcomes(&logs, "attack_in_place"), 0, "{:#?}", logs.all());
    assert_eq!(outcomes(&logs, "move_to_cover"), 0, "{:#?}", logs.all());
    assert!(on_cooldown(&mgr), "559 launched while walking");
    assert!(
        !mgr.get_entity(NPC).unwrap().nav_path.is_empty(),
        "still walking"
    );
}

/// Investigation (NY-54j): pins current behaviour; TEST ONLY, not a fix.
///
/// Arrival is noticed only by an AI tick: at the slot (no route left) that
/// tick takes the stance and launches 559 in the same pass. So the delay
/// from "NPC stands on the slot" to the first shot is the wait for the next
/// 2 s AI tick (0 to 2 s), not a cover-specific timer.
#[tokio::test]
async fn investigation_a_standing_at_the_slot_the_next_ai_tick_fires_559() {
    let mut mgr = fight();
    ai_tick(&mut mgr).await;
    {
        let npc = mgr.get_entity_mut(NPC).unwrap();
        npc.position = Vector3::new(SLOT[0], SLOT[1], SLOT[2]);
        npc.nav_path.clear();
    }
    assert!(!on_cooldown(&mgr), "arriving fires nothing by itself");
    // NM-A10: fixture is not about aim.
    crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER);
    let logs = LogCapture::install();
    ai_tick(&mut mgr).await;
    assert_eq!(outcomes(&logs, "attack_in_place"), 1, "{:#?}", logs.all());
    assert!(on_cooldown(&mgr), "559 launched from the slot");
}

/// Investigation (NY-54j): pins current behaviour; TEST ONLY, not a fix.
///
/// Cover re-evaluation: a seek that found no slot while in range is not
/// repeated until `SEEK_RETRY` (4 s) has passed, so at the 2 s AI cadence it
/// is every second tick; an NPC out of range rescans every tick.
#[test]
fn investigation_a_seek_with_no_slot_waits_out_seek_retry() {
    let cover = Cover::from_loaded(Vec::new(), Vec::new());
    let t0 = Instant::now();
    let q = |now| CoverQuery {
        npc_id: EntityId(NPC as i32),
        npc_pos: Vector3::new(0.0, 0.0, 0.0),
        world_id: Some(8),
        threat_pos: Vector3::new(20.0, 0.0, 0.0),
        in_range: true,
        attack_range: 30.0,
        use_cover: true,
        ranged_only: false,
        now,
    };
    let reason = |now| {
        let (d, t) =
            maintain_cover_for_npc_checked(q(now), &cover, &CoverWeights::default(), &|_| true);
        assert_eq!(d, CoverDecision::NoCover);
        t.no_cover.unwrap()
    };
    assert_eq!(reason(t0), NoCoverReason::InRangeNoBetterSlot);
    assert_eq!(
        reason(t0 + Duration::from_secs(2)),
        NoCoverReason::SeekCooldown
    );
    assert_eq!(
        reason(t0 + SEEK_RETRY + Duration::from_millis(1)),
        NoCoverReason::InRangeNoBetterSlot
    );
    // Out of range there is no deferral: every AI tick rescans.
    let mut far = q(t0 + Duration::from_secs(2));
    far.in_range = false;
    let (_, t) = maintain_cover_for_npc_checked(far, &cover, &CoverWeights::default(), &|_| true);
    assert_eq!(t.no_cover, Some(NoCoverReason::NoCandidateInRadius));
}
