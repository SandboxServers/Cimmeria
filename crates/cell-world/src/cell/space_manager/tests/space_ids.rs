//! Space ids at the end of a cell's range (`space_id_kernel.pf`).

use super::super::space_id_kernel::{take_id, SpaceIds};
use super::make_manager;

/// The arithmetic the kernel replaced.
fn old_allocate(cell_id: u16, next_local_id: &mut u32) -> u32 {
    let id = ((cell_id as u32) << 16) | *next_local_id;
    *next_local_id += 1;
    id
}

/// Same ids as before for the whole range of a cell, at both ends of the
/// cell-id range, each one once.
#[test]
fn every_id_of_a_cell_matches_the_old_arithmetic() {
    for cell_id in [0u16, 1, 2, 0x7FFF, 0xFFFF] {
        let mut ids = SpaceIds::try_new(cell_id, 0).unwrap();
        let mut old = 0;
        for _ in 0..=0xFFFF {
            assert_eq!(take_id(&mut ids), Some(old_allocate(cell_id, &mut old)));
        }
        assert_eq!(take_id(&mut ids), None, "cell {cell_id}");
        assert_eq!(take_id(&mut ids), None, "a refusal is not undone");
    }
}

/// The bug: the 65,537th space of cell 1 got id 65536 again, and
/// `create_space_instance` replaced the shared world living there. For cell 2
/// it got an id of cell 3.
#[test]
fn the_old_arithmetic_repeated_an_id_and_left_its_cell() {
    assert_eq!(old_allocate(1, &mut 65_536), old_allocate(1, &mut 0));
    assert_eq!(old_allocate(2, &mut 65_536) >> 16, 3);
}

/// With every id spent, a new instance is refused and the shared worlds stay.
#[test]
fn spent_ids_refuse_a_new_instance_and_keep_the_shared_worlds() {
    let mut mgr = make_manager();
    let agnos = mgr.space_id_for_world("Agnos").unwrap();
    mgr.space_ids = SpaceIds::try_new(1, 65_535).unwrap();
    assert!(mgr.world_is_enterable("Castle_CellBlock"));

    let last = mgr.find_or_create_space("Castle_CellBlock").unwrap();
    assert_eq!(last, 0x1_FFFF);

    let spaces = mgr.space_count();
    let refused = mgr.find_or_create_space("Castle_CellBlock");
    assert_eq!(refused, Err("Cell 1 has no space ids left".to_string()));
    assert!(mgr
        .create_entity(7, "Castle_CellBlock", [0.0; 3], [0.0; 3])
        .is_err());
    assert_eq!(mgr.space_count(), spaces);
    assert_eq!(mgr.world_name_for_space(agnos), Some("Agnos"));

    // Travel asks this before it removes the player from their world.
    assert!(!mgr.world_is_enterable("Castle_CellBlock"));
    assert!(mgr.world_is_enterable("Agnos"));
    assert_eq!(mgr.find_or_create_space("Agnos"), Ok(agnos));
}
