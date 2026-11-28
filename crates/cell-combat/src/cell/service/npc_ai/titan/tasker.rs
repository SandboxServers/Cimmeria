//! NX-15a fills this.

use std::time::Instant;

use cimmeria_common::Vector3;

use super::TitanState;

/// A marked ground point waiting to be detonated.
// NX-15a reads both fields; until then only the type is used.
#[allow(dead_code)]
#[derive(Debug, Clone, Copy)]
pub(in crate::cell) struct Tasker {
    pub point: Vector3,
    pub created_at: Instant,
}

/// Whether the tasker rules let the Titan cast `id` now. A stub until NX-15a.
pub(super) fn allowed(_state: &TitanState, _id: i32, _now: Instant) -> bool {
    true
}
