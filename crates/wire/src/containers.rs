//! Inventory container capacities, from the verified kernel.
//!
//! The capacity table behind `BAG_SIZES`, which `onBagInfo` sends, is
//! `cimmeria_entity::inventory::bag_max_slots` (D-BV06). `wire_kernel.pf`
//! restates it with its bounds proven (0 for unknown ids, 1-100 for declared
//! bags), and a test below holds the two equal.
//!
//! This path is kept for the callers that already use it: the cell's
//! bandolier slot check, and `cimmeria-resources`, which re-exports it again
//! as `base::resources::bag_max_slots`.

/// Max items in a container, or 0 for an id that is not a declared bag.
pub fn bag_max_slots(container_id: i32) -> i32 {
    crate::wire_kernel::bag_max_slots(container_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::wire_kernel;

    #[test]
    fn capacities_match_the_entity_table() {
        for id in (-64..=64).chain([i32::MIN, i32::MAX]) {
            assert_eq!(
                bag_max_slots(id),
                cimmeria_entity::inventory::bag_max_slots(id),
                "container {id}"
            );
        }
    }

    #[test]
    fn container_classes_partition_the_declared_ids() {
        for id in (-64..=64).chain([i32::MIN, i32::MAX]) {
            let declared = wire_kernel::is_declared_container(id);
            let carried = wire_kernel::is_carried_container(id);
            let vault = wire_kernel::is_vault_container(id);
            assert_eq!(declared, bag_max_slots(id) > 0, "container {id}");
            // 18 (auction) is declared but neither carried nor a vault.
            assert_eq!(declared && id != 18, carried || vault, "container {id}");
            assert!(!(carried && vault), "container {id}");
            assert_eq!(
                vault,
                wire_kernel::is_personal_vault_container(id)
                    || wire_kernel::is_org_vault_container(id),
                "container {id}"
            );
        }
    }
}
