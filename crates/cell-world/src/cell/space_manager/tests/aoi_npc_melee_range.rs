//! The NPC's melee reach rides every AoI introduction as `onMeleeRangeUpdate`
//! (NM-J26, D-NM101): the enter event carries the whole-metre reach from
//! `npc_melee_range_m`, so the client sees the server's swing reach.

use super::super::super::messages::CellToBaseMsg;
use super::make_manager;

fn entered_melee_range(events: &[CellToBaseMsg], witness: u32, npc: u32) -> Option<Option<i32>> {
    events.iter().find_map(|e| match e {
        CellToBaseMsg::EnteredAoI {
            witness_id,
            entity_id,
            npc_data,
            ..
        } if *witness_id == witness && *entity_id == npc => {
            Some(npc_data.as_ref().and_then(|d| d.melee_range_m))
        }
        _ => None,
    })
}

/// A 7.2 m template sends 7 m, a 0.4 m row is floored to 1.0 m first and sends
/// 1 m, and a template with no row sends the 3 m default. Revert proof: delete
/// the `data.melee_range_m = ...` line in `compute_aoi_changes`; all three
/// NPCs then carry `None` and the asserts fail.
#[test]
fn enter_event_carries_the_whole_metre_melee_reach() {
    let mut mgr = make_manager();
    mgr.npc_melee_reach = std::collections::HashMap::from([(79, 7.2), (80, 0.4)]);
    let titan = mgr.allocate_npc_id();
    mgr.spawn_npc(titan, "Agnos", [12.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(titan).unwrap().template_id = Some(79);
    let floored = mgr.allocate_npc_id();
    mgr.spawn_npc(floored, "Agnos", [14.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(floored).unwrap().template_id = Some(80);
    let plain = mgr.allocate_npc_id();
    mgr.spawn_npc(plain, "Agnos", [16.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.get_entity_mut(plain).unwrap().template_id = Some(999);

    mgr.create_entity(100, "Agnos", [10.0, 0.0, 10.0], [0.0; 3])
        .unwrap();
    mgr.connect_entity(100);
    let events = mgr.compute_aoi_changes();
    assert_eq!(
        entered_melee_range(&events, 100, titan),
        Some(Some(7)),
        "7.2 m rounds to 7"
    );
    assert_eq!(
        entered_melee_range(&events, 100, floored),
        Some(Some(1)),
        "0.4 m floors to 1.0 m, then 1"
    );
    assert_eq!(
        entered_melee_range(&events, 100, plain),
        Some(Some(3)),
        "no row keeps the 3 m default"
    );
}
