//! Inventory container capacities and classification.
//!
//! The one capacity table is `cimmeria_entity::inventory::bag_max_slots`
//! (D-BV06). It lives in `cimmeria-entity` because `BAG_SIZES`, which
//! `onBagInfo` sends, is derived from it there, and this crate depends on
//! `cimmeria-entity` rather than the other way round.
//!
//! This path is kept for the callers that already use it: the cell's
//! bandolier slot check, and `cimmeria-resources`, which re-exports it again
//! as `base::resources::bag_max_slots`.
//!
//! The wire entry point returns the verified kernel ceiling, which matches
//! that entity table for every `i32` (declared ids 1-20, and 0 otherwise).

/// Max items per container. Same values as the entity table.
pub fn bag_max_slots(container_id: i32) -> i32 {
    let slots = crate::wire_kernel::bag_max_slots(container_id);
    debug_assert_eq!(
        slots,
        cimmeria_entity::inventory::bag_max_slots(container_id)
    );
    debug_assert!(slots >= 0);
    let declared = is_declared_container(container_id);
    let carried = is_carried_container(container_id);
    let vault = is_vault_container(container_id);
    if declared && (carried || vault || container_id == 18) {
        slots
    } else {
        0
    }
}

/// True when `container_id` is a declared inventory bag (ids 1 through 20).
pub fn is_declared_container(container_id: i32) -> bool {
    crate::wire_kernel::is_declared_container(container_id)
}

/// True when `container_id` is a player-carried bag (ids 1 through 16).
pub fn is_carried_container(container_id: i32) -> bool {
    crate::wire_kernel::is_carried_container(container_id)
}

/// True for the personal vault (17), Team vault (19), or Command vault (20).
pub fn is_vault_container(container_id: i32) -> bool {
    crate::wire_kernel::is_vault_container(container_id)
}

/// True only for the personal vault container (17).
pub fn is_personal_vault_container(container_id: i32) -> bool {
    crate::wire_kernel::is_personal_vault_container(container_id)
}

/// True for the Team vault (19) or Command vault (20).
pub fn is_org_vault_container(container_id: i32) -> bool {
    crate::wire_kernel::is_org_vault_container(container_id)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Unknown ids have no slots; declared ids keep the Constants.py ceilings.
    #[test]
    fn unknown_container_ids_have_zero_capacity() {
        for unknown in [-1, 0, 21, 100, i32::MIN, i32::MAX] {
            assert!(!is_declared_container(unknown), "container {unknown}");
            assert_eq!(bag_max_slots(unknown), 0, "container {unknown}");
        }
        assert_eq!(bag_max_slots(1), 40);
        assert_eq!(bag_max_slots(3), 4);
        assert_eq!(bag_max_slots(17), 100);
        assert!(is_carried_container(1));
        assert!(!is_carried_container(17));
        assert!(is_vault_container(17));
        assert!(is_personal_vault_container(17));
        assert!(is_org_vault_container(19));
        assert!(is_org_vault_container(20));
        assert!(!is_org_vault_container(17));
        assert!(!is_vault_container(18));
    }
}
