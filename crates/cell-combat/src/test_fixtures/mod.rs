//! Fixtures for this crate's tests and, behind the `test-support` feature,
//! the tests of the crates above it (docs/architecture/services-crate-split.md
//! §3).
//!
//! - [`npc_detectors`]: the one-NPC spaces the NA02 detector tests share.
//!   `ground`, `stale_velocity` and one `state` test drive the service loop's
//!   movement tick, so they are `cimmeria-cell`'s (`cimmeria-services`' until
//!   wave C6), which imports the same fixtures.
//! - [`npc_surrender`]: the H08 surrender guards' Castle space, players,
//!   hostile NPCs and auto-fire loop. `auto_cycle` and `health_crossing` drive
//!   the service loop's auto-cycle tick, so they are `cimmeria-cell`'s too.

pub mod npc_detectors;
pub mod npc_surrender;

/// NM-A10: aim NPC `npc_id` straight at `target_id` (yaw = dx.atan2(dz), the
/// `face_target` convention) for fixtures that are not about aim, so the aim
/// gate lets the first AI pass fire. Same contract as `cimmeria-cell`'s
/// `aim_npc_at`, which this crate's tests cannot reach. A coincident target
/// (no XZ bearing) is left alone.
pub fn aim_npc_at(
    mgr: &mut cimmeria_cell_world::cell::space_manager::SpaceManager,
    npc_id: u32,
    target_id: u32,
) {
    let (Some(n), Some(t)) = (mgr.get_entity(npc_id), mgr.get_entity(target_id)) else {
        return;
    };
    let (dx, dz) = (t.position.x - n.position.x, t.position.z - n.position.z);
    if dx * dx + dz * dz < f32::EPSILON {
        return;
    }
    if let Some(npc) = mgr.get_entity_mut(npc_id) {
        npc.direction = cimmeria_common::Vector3::new(0.0, dx.atan2(dz), 0.0);
    }
}
