//! Leash arrival and the facing goal: a turn still under way when the NPC
//! gets home must not turn it back toward the old goal after the arrival
//! writes its authored heading (NM-B02 review D1).

use std::f32::consts::PI;

use cimmeria_common::Vector3;
use tokio::sync::mpsc;

use super::{arrive, Arrival};
use crate::cell::service::npc_ai::{settle_facing, FacingGoal};
use crate::cell::space_manager::SpaceManager;

const NPC: u32 = 900;

/// One AI-driven NPC at the origin in a single-world space.
fn world() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    mgr.parse_spaces_xml(
        r#"<?xml version="1.0"?><Spaces>
        <Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" />
        </Spaces>"#,
    )
    .unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.spawn_npc(NPC, "Castle", [0.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    mgr
}

/// An NPC mid-turn toward PI, facing yaw 0, whose authored heading is yaw 1.0.
fn mid_turn_npc() -> SpaceManager {
    let mut mgr = world();
    if let Some(npc) = mgr.get_entity_mut(NPC) {
        npc.direction = Vector3::new(0.0, 0.0, 0.0);
        npc.spawn_direction = Some(Vector3::new(0.0, 1.0, 0.0));
        npc.extensions.insert(FacingGoal(PI));
    }
    mgr
}

fn yaw(mgr: &SpaceManager) -> f32 {
    mgr.get_entity(NPC).unwrap().direction.y
}

fn has_goal(mgr: &SpaceManager) -> bool {
    mgr.get_entity(NPC)
        .unwrap()
        .extensions
        .contains::<FacingGoal>()
}

#[tokio::test]
async fn walked_arrival_keeps_the_authored_heading() {
    let mut mgr = mid_turn_npc();
    let (tx, _rx) = mpsc::channel(16);
    arrive(NPC, Arrival::Walked, &tx, &mut mgr).await;
    assert!(!has_goal(&mgr), "arrival drops the turn in progress");
    settle_facing(&mut mgr);
    assert_eq!(yaw(&mgr), 1.0);
}

#[tokio::test]
async fn snap_arrival_keeps_the_authored_heading() {
    let mut mgr = mid_turn_npc();
    let (tx, _rx) = mpsc::channel(16);
    arrive(NPC, Arrival::SnapNoPath, &tx, &mut mgr).await;
    assert!(!has_goal(&mgr), "the snap drops the turn in progress");
    settle_facing(&mut mgr);
    assert_eq!(yaw(&mgr), 1.0);
}
