//! The catch-up step after a stall (NM-A25).

use super::*;
use crate::cell::space_manager::SpaceManager;

/// A mob at the origin with `move_speed` 5 and one waypoint at `(wp_x, 0, 0)`.
fn walker(wp_x: f32) -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let xml = r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" Instanced="false" MinX="-800" MaxX="800" MinY="-800" MaxY="800" /></Spaces>"#;
    mgr.parse_spaces_xml(xml).unwrap();
    mgr.create_startup_spaces(
        r#"<?xml version="1.0"?><Spaces><Space WorldName="Castle" /></Spaces>"#,
    )
    .unwrap();
    mgr.create_entity(200, "Castle", [0.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(npc) = mgr.get_entity_mut(200) {
        npc.is_player = false;
        npc.class_id = 0x04;
        npc.move_speed = 5.0;
        npc.nav_path
            .push_back(cimmeria_common::Vector3::new(wp_x, 0.0, 0.0));
        // NM-T06a: not a turning test
        crate::cell::service::npc_ai::face_first_leg(npc);
    }
    mgr
}

/// Revert proof: stepping `move_speed` instead of `step` leaves x at 5.
#[test]
fn a_catch_up_tick_steps_the_elapsed_periods_at_the_same_speed() {
    let mut mgr = walker(100.0);

    npc_movement_tick_scaled(&mut mgr, 4.0);

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(npc.position.x, 20.0);
    assert_eq!(npc.velocity[0], 50.0);
    assert_eq!(npc.nav_path.len(), 1);
}

#[test]
fn a_catch_up_step_snaps_to_a_waypoint_inside_it() {
    let mut mgr = walker(12.0);

    npc_movement_tick_scaled(&mut mgr, 4.0);

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(npc.position.x, 12.0);
    assert!(npc.nav_path.is_empty());
}

#[test]
fn scale_one_is_todays_step() {
    let mut mgr = walker(100.0);

    npc_movement_tick_scaled(&mut mgr, 1.0);

    let npc = mgr.get_entity(200).unwrap();
    assert_eq!(npc.position.x, 5.0);
    assert_eq!(npc.velocity[0], 50.0);
}

#[test]
fn vertical_speed_divides_the_rise_by_the_step_duration() {
    assert_eq!(grounded_vertical_speed(0.0, 2.0, 50.0, 0.4), 5.0);
    assert_eq!(
        grounded_vertical_speed(0.0, 2.0, 50.0, MOVEMENT_TICK_SECS),
        20.0
    );
}
