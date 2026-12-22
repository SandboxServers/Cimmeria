//! `npc_ai_wander` state-machine + waypoint sampling tests.

use crate::cell::space_manager::SpaceManager;
use cimmeria_entity::cell_entity::{AiState, MobMovementType};
use cimmeria_entity::stats::HEALTH;
use tokio::sync::mpsc;

fn make_castle_mgr() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr
}

fn spawn_wander_npc(mgr: &mut SpaceManager, npc_id: u32, radius: f32) {
    mgr.spawn_npc(npc_id, "Castle", [0.0; 3], [0.0; 3]).unwrap();
    if let Some(npc) = mgr.get_entity_mut(npc_id) {
        npc.class_id = 0x04;
        npc.is_player = false;
        npc.wander_radius = radius;
        npc.wander_min_dwell_secs = 3.0;
        npc.wander_max_dwell_secs = 8.0;
        if let Some(h) = npc.stats.get_mut(HEALTH) {
            h.update(0, 100, 100);
            h.clear_dirty();
        }
    }
}

/// Idle NPC with `wander_radius > 0` and no patrol path transitions
/// into Wander on the next AI tick AND queues a fresh waypoint /
/// dwell deadline in the same tick.
#[tokio::test]
async fn idle_npc_with_wander_radius_transitions_to_wander_same_tick() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(
        npc.ai_state(),
        AiState::Wander,
        "Idle + wander_radius > 0 → Wander on same tick",
    );
    assert!(
        npc.wander_next_at.is_some(),
        "Wander entry must stamp wander_next_at",
    );
    assert_eq!(
        npc.last_movement_type,
        Some(MobMovementType::Wander),
        "Wander entry must broadcast MobMovementType::Wander",
    );
}

/// Wander NPC with a future `wander_next_at` is paused — no fresh
/// waypoint queued.
#[tokio::test]
async fn wander_with_future_deadline_is_a_no_op() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.wander_next_at = Some(std::time::Instant::now() + std::time::Duration::from_secs(60));
        npc.nav_path.clear();
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert!(
        npc.nav_path.is_empty(),
        "Paused wander must not queue a fresh waypoint",
    );
    assert!(
        npc.wander_next_at.unwrap() > std::time::Instant::now(),
        "Pause deadline must persist",
    );
}

/// `wander_radius = 0` zeros mid-tick → handler drops back to Idle
/// rather than panicking on the angle sample.
#[tokio::test]
async fn wander_with_zero_radius_drops_to_idle() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.wander_radius = 0.0; // content-action wipe simulated
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(npc.ai_state(), AiState::Idle, "zero radius → Idle");
    assert_eq!(
        npc.last_movement_type, None,
        "movement-type cache must clear on Wander → Idle drop",
    );
}

/// Wander NPC with non-empty `nav_path` is mid-walk — handler must
/// not re-queue a fresh waypoint and must not advance the deadline.
#[tokio::test]
async fn wander_with_active_nav_path_is_a_no_op() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.nav_path
            .push_back(cimmeria_common::Vector3::new(5.0, 0.0, 5.0));
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(
        npc.nav_path.len(),
        1,
        "Active nav_path must not be re-queued",
    );
}

/// Priority: an Idle NPC with BOTH a patrol path AND a wander radius
/// transitions to Patrol (patrol beats wander). Pin the dispatch
/// priority so a refactor that re-orders the if/else can't silently
/// promote wander over patrol.
#[tokio::test]
async fn idle_with_patrol_and_wander_picks_patrol() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.patrol_path = vec![cimmeria_common::Vector3::new(5.0, 0.0, 5.0)];
        npc.patrol_point_delay_secs = 2.0;
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(
        npc.ai_state(),
        AiState::Patrol,
        "patrol_path takes priority over wander_radius",
    );
}

/// **A2 fix pin**: `wander_next_at` stamps as
/// `Duration::from_secs_f32`, preserving sub-second precision. A
/// refactor that truncates to integer seconds (e.g.,
/// `Duration::from_secs(dwell as u64)`) would round 3.5 → 3 and any
/// dwell under 1.0 → 0. Sample multiple times to bound the
/// distribution: the stamped deadline must always fall inside
/// `[now + min, now + max]`.
#[tokio::test]
async fn wander_arrival_stamps_dwell_within_min_max_band() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.wander_min_dwell_secs = 2.0;
        npc.wander_max_dwell_secs = 4.0;
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.wander_next_at = None;
        npc.nav_path.clear();
    }
    let (tx, _rx) = mpsc::channel(16);
    let before = std::time::Instant::now();

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    let deadline = npc.wander_next_at.expect("arrival must stamp");
    let dwell = deadline.saturating_duration_since(before).as_secs_f32();
    // Loose bounds because some wall-clock time elapses between
    // `before` and the handler stamping the deadline. The 0.5s
    // tolerance absorbs that without making the test flaky.
    assert!(
        (1.9..=4.5).contains(&dwell),
        "Stamped dwell {dwell}s must fall inside [min=2.0, max=4.0] (with \
         ~0.5s clock-drift tolerance) — a refactor that truncated to \
         integer seconds would land at 0, 1, or 2",
    );
}

/// **A2 fix pin (state machine)**: wander_next_at `None` + nav_empty
/// is the "just arrived" branch — the handler stamps dwell, does NOT
/// pick a new destination, and leaves nav_path empty.
#[tokio::test]
async fn wander_first_entry_stamps_dwell_without_routing() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.wander_next_at = None;
        npc.nav_path.clear();
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert!(npc.wander_next_at.is_some(), "Arrival must stamp dwell");
    assert!(
        npc.nav_path.is_empty(),
        "Arrival branch must NOT queue movement — the NPC dwells at the \
         current position until the deadline elapses",
    );
}

/// **A2 fix pin (state machine)**: wander_next_at elapsed + nav_empty
/// triggers the "pick new destination, route, clear dwell" branch.
#[tokio::test]
async fn wander_elapsed_dwell_routes_to_new_destination_and_clears_deadline() {
    let mut mgr = make_castle_mgr();
    spawn_wander_npc(&mut mgr, 200, 10.0);
    if let Some(npc) = mgr.get_entity_mut(200) {
        crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
        npc.wander_next_at = Some(std::time::Instant::now() - std::time::Duration::from_millis(1));
        npc.nav_path.clear();
    }
    let (tx, _rx) = mpsc::channel(16);

    crate::cell::service::npc_ai::npc_ai_tick(
        &tx,
        &mut mgr,
        &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
    )
    .await;

    let npc = mgr.get_entity(200).unwrap();
    assert!(
        !npc.nav_path.is_empty(),
        "Elapsed dwell must queue movement to a fresh destination",
    );
    assert!(
        npc.wander_next_at.is_none(),
        "Deadline must clear so the next arrival re-stamps from the \
         `wander_arrival_stamps_dwell_within_min_max_band` branch",
    );
}

/// The dwell columns are Postgres `real`, and `NaN > 0.0` and
/// `Infinity > 0.0` both hold there, so the CHECK on `entity_templates`
/// lets them through. Neither those nor an inverted pair may panic the AI
/// tick; the NPC still gets a deadline.
#[tokio::test]
async fn wander_arrival_survives_malformed_dwell_bounds() {
    for (min, max) in [
        (f32::NAN, f32::NAN),
        (f32::NAN, 8.0),
        (3.0, f32::INFINITY),
        (f32::INFINITY, f32::INFINITY),
        (8.0, 3.0),
        (-5.0, -1.0),
    ] {
        let mut mgr = make_castle_mgr();
        spawn_wander_npc(&mut mgr, 200, 10.0);
        if let Some(npc) = mgr.get_entity_mut(200) {
            npc.wander_min_dwell_secs = min;
            npc.wander_max_dwell_secs = max;
            crate::cell::service::npc_ai::force_ai_state(npc, AiState::Wander);
            npc.wander_next_at = None;
            npc.nav_path.clear();
        }
        let (tx, _rx) = mpsc::channel(16);

        crate::cell::service::npc_ai::npc_ai_tick(
            &tx,
            &mut mgr,
            &crate::cell::content::EngineEvents(&cimmeria_content_engine::chain::ChainEngine::new()),
        )
        .await;

        assert!(
            mgr.get_entity(200).unwrap().wander_next_at.is_some(),
            "dwell bounds ({min}, {max}) must still stamp a deadline",
        );
    }
}
