//! NM-D29 rooted bodies: the Twilla Tree (`MOB_TwillaTree.BS_MOB_TwillaTree`)
//! keeps its heading and its position in Fighting, fires in every direction on
//! the first pass, and does not chase. A mobile control with the same fixture
//! still turns first. Set-up is RECONSTRUCTED (D-NM35). TEST ONLY / NOT TESTED
//! LIVE.
//!
//! Revert proofs (the guards are named in the commit body): removing the
//! `turn_toward` guard fails the yaw assertions; removing the
//! `defer_until_facing` guard fails the 180-degree launch; removing the
//! `fight_target` change sends the NPC down the movement arm (`npc_ai.path_fail`) instead of the stationary hold branch.

use super::*;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::service::npc_ai::{facing_tick, npc_ai_tick, FacingGoal};
use crate::cell::service::ticks::npc_movement_tick;
use crate::cell::spawner::EVENT_ABILITY_END;
use crate::mercury::method_idx::ON_SEQUENCE;
use cimmeria_common::Vector3;
use cimmeria_content_engine::chain::ChainEngine;
use tokio::sync::mpsc;

const NPC: u32 = 200;
const TARGET: u32 = 101;
/// Pistol Shot's seeded event set and its Ability_End sequence.
const EVENT_SET: i32 = 3;
const END_SEQ: i32 = 3;
const TWILLA: &str = "MOB_TwillaTree.BS_MOB_TwillaTree";

fn drain(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<CellToBaseMsg> {
    let mut msgs = Vec::new();
    while let Ok(m) = rx.try_recv() {
        msgs.push(m);
    }
    msgs
}

fn npc_on_sequence(m: &CellToBaseMsg) -> bool {
    matches!(
        m,
        CellToBaseMsg::WitnessEntityMethod {
            witness_id: TARGET,
            entity_id: NPC,
            method_index: ON_SEQUENCE,
            ..
        }
    )
}

/// A Fighting NPC at the origin facing yaw 0 (due +Z), with `body_set` and
/// `is_stationary = false` so the body set alone decides rooting. The target
/// player stands at `target_at`, and it is the NPC's only threat.
fn fixture(target_at: [f32; 3], body_set: Option<&str>) -> SpaceManager {
    let mut mgr = make_ai_fixture([0.0; 3], [0.0; 3]);
    seed_default_ability(&mut mgr, 0, 30);
    mgr.ability_defs
        .get_mut(&crate::cell::combat::NPC_DEFAULT_ABILITY)
        .unwrap()
        .event_set_id = Some(EVENT_SET);
    mgr.sequence_map
        .insert((EVENT_SET, EVENT_ABILITY_END), END_SEQ);
    mgr.create_entity(TARGET, "Castle", target_at, [0.0; 3])
        .unwrap();
    let p = mgr.get_entity_mut(TARGET).unwrap();
    p.is_player = true;
    p.player_id = Some(TARGET as i32);
    if let Some(h) = p.stats.get_mut(HEALTH) {
        h.update(0, 100, 100);
        h.clear_dirty();
    }
    mgr.connect_entity(TARGET);
    let npc = mgr.get_entity_mut(NPC).unwrap();
    npc.abilities
        .add_ability(crate::cell::combat::NPC_DEFAULT_ABILITY);
    npc.threat_list.insert(TARGET, 10.0);
    npc.direction = Vector3::new(0.0, 0.0, 0.0);
    npc.is_stationary = false;
    npc.move_speed = 0.6;
    npc.body_set = body_set.map(str::to_string);
    let _ = mgr.compute_aoi_changes();
    mgr
}

fn npc_position(mgr: &SpaceManager) -> [f32; 3] {
    let p = mgr.get_entity(NPC).unwrap().position;
    [p.x, p.y, p.z]
}

fn npc_yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

/// Each target bearing from the NPC's yaw 0: due +Z is 0 degrees, +X is 90,
/// -Z is 180 and -X is 270 (the `face_target` convention, yaw = atan2(dx, dz)).
const BEARINGS: [(&str, [f32; 3]); 4] = [
    ("0 degrees", [0.0, 0.0, 10.0]),
    ("90 degrees", [10.0, 0.0, 0.0]),
    ("180 degrees", [0.0, 0.0, -10.0]),
    ("270 degrees", [-10.0, 0.0, 0.0]),
];

/// NM-D29 acceptance D29-1 and D29-2: a rooted body fires on its first pass
/// from every direction, and its yaw and position stay put through the AI
/// pass and three facing ticks.
#[tokio::test]
async fn a_rooted_body_keeps_its_heading_and_fires_in_every_direction() {
    for (label, target_at) in BEARINGS {
        let mut mgr = fixture(target_at, Some(TWILLA));
        let (tx, mut rx) = mpsc::channel(512);
        let engine = ChainEngine::new();
        let events = crate::cell::content::EngineEvents(&engine);
        let (yaw0, pos0) = (npc_yaw(&mgr), npc_position(&mgr));

        npc_ai_tick(&tx, &mut mgr, &events).await;
        let first = drain(&mut rx);
        assert!(
            first.iter().any(npc_on_sequence),
            "a rooted body fires on the first pass at {label}: {first:#?}"
        );
        for _ in 0..3 {
            facing_tick(&mut mgr);
        }

        assert_eq!(npc_yaw(&mgr), yaw0, "a rooted body never turns ({label})");
        assert_eq!(
            npc_position(&mgr),
            pos0,
            "a rooted body never moves ({label})"
        );
        assert!(
            !mgr.get_entity(NPC)
                .unwrap()
                .extensions
                .contains::<FacingGoal>(),
            "no facing goal is kept for a rooted body ({label})"
        );
    }
}

/// NM-D29 acceptance D29-2 (the 180-degree case): the rooted body that has its
/// target directly behind it still fires on the first pass, with no aim defer.
#[tokio::test]
async fn a_rooted_body_behind_it_does_not_defer_for_aim() {
    let mut mgr = fixture([0.0, 0.0, -10.0], Some(TWILLA));
    let (tx, mut rx) = mpsc::channel(512);
    let engine = ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);

    let t0 = std::time::Instant::now();
    npc_ai_tick(&tx, &mut mgr, &events).await;

    let first = drain(&mut rx);
    assert!(
        first.iter().any(npc_on_sequence),
        "the rooted body launches at once: {first:#?}"
    );
    // Since NM-A15 a fired cast registers the NPC for its next-cast wake
    // (`cast_schedule`), so the NPC may sit in `pending_ai_retries`. That wake
    // is at least the 500 ms cast floor away; the aim defer's retry is 100 ms
    // and leaves an `AimHeld` mark. Neither aim artefact may exist here.
    let npc = mgr.get_entity(NPC).unwrap();
    assert!(
        !npc.extensions
            .contains::<crate::cell::service::npc_ai::AimHeld>(),
        "a rooted body never holds for aim"
    );
    if let Some(at) = npc.ai_retry_at {
        assert!(
            at >= t0 + std::time::Duration::from_millis(500),
            "a retry on a rooted body is the cast schedule, not an aim retry"
        );
    }
    assert!((npc_yaw(&mgr)).abs() < f32::EPSILON);
}

/// Ten AI passes, each followed by a movement tick.
async fn ten_passes(mgr: &mut SpaceManager) {
    let (tx, mut rx) = mpsc::channel(512);
    let engine = ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);
    for _ in 0..10 {
        npc_ai_tick(&tx, mgr, &events).await;
        npc_movement_tick(mgr);
        drain(&mut rx);
    }
}

/// NM-D29 acceptance D29-1 (movement): a rooted body does not chase a player
/// at 40 m, which is beyond its 30 m reach. Ten AI passes and movement ticks
/// leave its position unchanged. This fixture has no navmesh, so a mobile NPC
/// would take the movement arm (`npc_ai.path_fail`); the rooted body must
/// take the stationary hold branch instead. The control is the same fixture
/// without a root, which takes the movement arm.
#[tokio::test]
async fn a_rooted_body_does_not_chase_out_of_range() {
    use crate::test_support::LogCapture;
    use tracing::Level;

    let mut mgr = fixture([0.0, 0.0, 40.0], Some(TWILLA));
    let pos0 = npc_position(&mgr);
    let capture = LogCapture::install();
    ten_passes(&mut mgr).await;
    assert_eq!(npc_position(&mgr), pos0, "a rooted body never walks");
    assert!(
        capture
            .find_message(Level::INFO, "NPC AI: stationary mob holding fire")
            .is_some(),
        "a rooted body takes the stationary hold branch. Captured: {:#?}",
        capture.all()
    );
    assert!(
        capture
            .find_message(
                Level::WARN,
                "npc_ai.path_fail: fight got no usable navmesh route and enqueued nothing"
            )
            .is_none(),
        "a rooted body never takes the movement arm"
    );
    drop(capture);

    let mobile_capture = LogCapture::install();
    let mut mobile = fixture([0.0, 0.0, 40.0], None);
    ten_passes(&mut mobile).await;
    assert!(
        mobile_capture
            .find_message(
                Level::WARN,
                "npc_ai.path_fail: fight got no usable navmesh route and enqueued nothing"
            )
            .is_some(),
        "control: an unrooted NPC takes the movement arm. Captured: {:#?}",
        mobile_capture.all()
    );
    drop(mobile_capture);
}

/// Control: the same fixture without a rooting body set is a mobile NPC that
/// turns first and defers its shot. Proves the tests above reach the guarded
/// code.
#[tokio::test]
async fn a_body_without_a_root_turns_first_and_defers() {
    let mut mgr = fixture([0.0, 0.0, -10.0], None);
    let (tx, mut rx) = mpsc::channel(512);
    let engine = ChainEngine::new();
    let events = crate::cell::content::EngineEvents(&engine);

    npc_ai_tick(&tx, &mut mgr, &events).await;

    let first = drain(&mut rx);
    assert!(
        !first.iter().any(npc_on_sequence),
        "an unrooted NPC facing away does not fire yet: {first:#?}"
    );
    assert!(mgr
        .get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<FacingGoal>());
    facing_tick(&mut mgr);
    assert!(npc_yaw(&mgr).abs() > 0.0, "an unrooted NPC turns");
}
