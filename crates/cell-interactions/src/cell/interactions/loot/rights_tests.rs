//! Loot-rights tests for the `lootItem` gate (NM-O03g): a refused press says
//! why, an eligible looter takes its item, and the loot bit stays while items
//! remain for others.
//!
//! OWNER DECISION D-NM63. RECONSTRUCTED. NOT TESTED LIVE.

use std::collections::{BTreeMap, BTreeSet};
use std::time::{Duration, Instant};

use cimmeria_cell_world::cell::ownership::LootRights;
use cimmeria_entity::cell_entity::{LootItem, NpcInteractionType};
use cimmeria_wire::cell::chat::{serialize_on_player_communication, CHAN_FEEDBACK};
use cimmeria_wire::cell::client_methods::communicator::ON_PLAYER_COMMUNICATION;
use tokio::sync::mpsc;

use super::handle_loot_item;
use crate::cell::abilities::INT_NORMAL_LOOT;
use crate::cell::interactions::handle_interact;
use crate::cell::messages::CellToBaseMsg;
use crate::cell::space_manager::SpaceManager;

/// Player 42 (entity 1) and player 43 (entity 3) stand on corpse `npc`, which
/// holds two cash drops (index 1 and 2) and the loot bit. `eligible` and
/// `assigned` (index -> player) set the corpse's loot rights.
fn corpse_with_rights(eligible: &[i32], assigned: &[(i32, i32)]) -> (SpaceManager, u32) {
    let mut mgr = SpaceManager::new(1);
    let spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces><Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" /></Spaces>"#;
    let cell_spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces><Space WorldName="Agnos" /></Spaces>"#;
    mgr.parse_spaces_xml(spaces_xml).unwrap();
    mgr.create_startup_spaces(cell_spaces_xml).unwrap();

    for (eid, pid) in [(1, 42), (3, 43)] {
        mgr.create_entity(eid, "Agnos", [0.0, 0.0, 0.0], [0.0; 3])
            .unwrap();
        if let Some(e) = mgr.get_entity_mut(eid) {
            e.player_id = Some(pid);
        }
    }
    let npc = mgr.allocate_npc_id();
    mgr.spawn_npc(npc, "Agnos", [2.0, 0.0, 0.0], [0.0; 3])
        .unwrap();
    if let Some(corpse) = mgr.get_entity_mut(npc) {
        for index in [1, 2] {
            corpse.loot.push(LootItem {
                design_id: None,
                quantity: 50,
                index,
            });
        }
        corpse.interaction_type_flags = INT_NORMAL_LOOT;
        corpse.extensions.insert(LootRights {
            eligible: eligible.iter().copied().collect::<BTreeSet<i32>>(),
            assigned: assigned.iter().copied().collect::<BTreeMap<i32, i32>>(),
            stamped_at: Instant::now(),
            open_after: Duration::from_secs(30),
        });
    }
    for eid in [1, 3] {
        if let Some(e) = mgr.get_entity_mut(eid) {
            e.looting_entity = Some(npc);
        }
    }
    (mgr, npc)
}

/// A press by a non-eligible looter removes nothing, says why on the feedback
/// channel and logs `loot_refused`.
#[tokio::test]
async fn a_non_eligible_looter_is_refused_with_feedback() {
    use crate::test_support::LogCapture;

    let capture = LogCapture::install();
    let (mut mgr, npc) = corpse_with_rights(&[42], &[]);

    let (tx, mut rx) = mpsc::channel(16);
    handle_loot_item(3, 1, &tx, &mut mgr).await;

    assert_eq!(
        mgr.get_entity(npc).map(|e| e.loot.len()),
        Some(2),
        "a refused take removes nothing from the corpse"
    );
    let said = std::iter::from_fn(|| rx.try_recv().ok()).any(|m| {
        matches!(
            m,
            CellToBaseMsg::EntityMethodCall { method_index, .. }
                if method_index == ON_PLAYER_COMMUNICATION
        )
    });
    assert!(said, "the refusal must say why on the feedback channel");
    assert!(
        capture
            .find_message(
                tracing::Level::INFO,
                "loot refused: this corpse's loot belongs to another player"
            )
            .is_some(),
        "refusal must log loot_refused at INFO; got: {:#?}",
        capture.all()
    );
}

/// An eligible looter takes an item it may take: the drop leaves the corpse
/// and a grant is queued.
#[tokio::test]
async fn an_eligible_looter_takes_an_item() {
    let (mut mgr, npc) = corpse_with_rights(&[42], &[]);

    let (tx, mut rx) = mpsc::channel(16);
    handle_loot_item(1, 2, &tx, &mut mgr).await;

    assert_eq!(
        mgr.get_entity(npc).map(|e| e.loot.len()),
        Some(1),
        "the eligible take removes its item"
    );
    let granted = std::iter::from_fn(|| rx.try_recv().ok())
        .any(|m| matches!(m, CellToBaseMsg::GrantCash { .. }));
    assert!(granted, "the eligible take must queue a grant");
}

/// Index 1 is dealt to player 43. Player 42 takes index 2 and is left with
/// nothing it may take, yet index 1 remains: the window closes for 42 and the
/// loot bit stays set for 43.
#[tokio::test]
async fn the_loot_bit_stays_while_items_remain_for_others() {
    let (mut mgr, npc) = corpse_with_rights(&[42, 43], &[(1, 43)]);

    let (tx, _rx) = mpsc::channel(16);
    handle_loot_item(1, 2, &tx, &mut mgr).await;

    let corpse = mgr.get_entity(npc).expect("corpse still present");
    assert_eq!(corpse.loot.len(), 1, "index 1 stays for player 43");
    assert_ne!(
        corpse.interaction_type_flags & INT_NORMAL_LOOT,
        0,
        "the loot bit must stay while items remain for others"
    );
    assert_eq!(
        mgr.get_entity(1).and_then(|e| e.looting_entity),
        None,
        "this looter's window must close"
    );
}

/// Index 1 is dealt to player 43, and player 42 (eligible for the corpse) presses
/// it: the take is refused as `assigned_to_other`, the corpse keeps both items,
/// the refusal is said and the window is refreshed.
#[tokio::test]
async fn an_item_dealt_to_another_player_is_refused() {
    use super::rights_gate;

    let (mut mgr, npc) = corpse_with_rights(&[42, 43], &[(1, 43)]);
    assert_eq!(
        rights_gate::refusal(&mgr, npc, 42, Some(1)),
        Some("assigned_to_other"),
        "the gate names the reason"
    );

    let (tx, mut rx) = mpsc::channel(16);
    handle_loot_item(1, 1, &tx, &mut mgr).await;

    assert_eq!(
        mgr.get_entity(npc).map(|e| e.loot.len()),
        Some(2),
        "a refused take removes nothing from the corpse"
    );
    let sent = queued_methods(&mut rx);
    let count = |idx: u16| {
        sent.iter()
            .filter(|m| {
                matches!(m, CellToBaseMsg::EntityMethodCall { method_index, .. } if *method_index == idx)
            })
            .count()
    };
    assert_eq!(
        count(ON_PLAYER_COMMUNICATION),
        1,
        "one feedback line says why"
    );
    assert_eq!(
        count(crate::mercury::method_idx::ON_LOOT_DISPLAY),
        1,
        "the window is refreshed after the refusal"
    );
}

/// Drains every message queued on `rx` so far.
fn queued_methods(rx: &mut mpsc::Receiver<CellToBaseMsg>) -> Vec<CellToBaseMsg> {
    std::iter::from_fn(|| rx.try_recv().ok()).collect()
}

/// A press on a corpse by a player it does not belong to is refused at the
/// open: the window stays closed, the refusal is said, no loot list is sent.
#[tokio::test]
async fn a_non_eligible_player_cannot_open_the_corpse() {
    let (mut mgr, npc) = corpse_with_rights(&[42], &[]);
    if let Some(corpse) = mgr.get_entity_mut(npc) {
        corpse.interaction_type = Some(NpcInteractionType::Loot);
    }
    mgr.get_entity_mut(3).unwrap().looting_entity = None;

    let (tx, mut rx) = mpsc::channel(16);
    handle_interact(3, npc, &tx, &mut mgr).await;

    assert_eq!(
        mgr.get_entity(3).and_then(|e| e.looting_entity),
        None,
        "a refused player must not open the corpse"
    );
    let sent = queued_methods(&mut rx);
    let sent_method = |idx: u16| {
        sent.iter().any(|m| {
            matches!(m, CellToBaseMsg::EntityMethodCall { method_index, .. } if *method_index == idx)
        })
    };
    assert!(
        sent_method(ON_PLAYER_COMMUNICATION),
        "the refusal must say why on the feedback channel"
    );
    assert!(
        !sent_method(crate::mercury::method_idx::ON_LOOT_DISPLAY),
        "a refused player must get no loot window"
    );
}

/// The mirror: the owner's press opens the corpse for them.
#[tokio::test]
async fn an_eligible_player_opens_the_corpse() {
    let (mut mgr, npc) = corpse_with_rights(&[42], &[]);
    if let Some(corpse) = mgr.get_entity_mut(npc) {
        corpse.interaction_type = Some(NpcInteractionType::Loot);
    }
    mgr.get_entity_mut(1).unwrap().looting_entity = None;

    let (tx, _rx) = mpsc::channel(16);
    handle_interact(1, npc, &tx, &mut mgr).await;

    assert_eq!(
        mgr.get_entity(1).and_then(|e| e.looting_entity),
        Some(npc),
        "an eligible player opens the corpse"
    );
}

/// Round Robin: the corpse's only item is dealt to player 43 and player 42 (also
/// eligible) presses inside the reservation. The press gets one feedback line
/// that says the rest is reserved, and no loot window. Reverting the
/// `reserved_for_others` branch of `refusal` makes the press open an empty window
/// and the line never arrives (NM-O06c, D-NM76).
#[tokio::test]
async fn an_eligible_looter_with_nothing_left_is_told_why() {
    let (mut mgr, npc) = corpse_with_rights(&[42, 43], &[(1, 43)]);
    if let Some(corpse) = mgr.get_entity_mut(npc) {
        corpse.loot.retain(|li| li.index == 1);
        corpse.interaction_type = Some(NpcInteractionType::Loot);
    }
    mgr.get_entity_mut(1).unwrap().looting_entity = None;

    let (tx, mut rx) = mpsc::channel(16);
    handle_interact(1, npc, &tx, &mut mgr).await;

    let sent = queued_methods(&mut rx);
    let feedback: Vec<Vec<u8>> = sent
        .iter()
        .filter_map(|m| match m {
            CellToBaseMsg::EntityMethodCall {
                method_index, args, ..
            } if *method_index == ON_PLAYER_COMMUNICATION => Some(args.clone()),
            _ => None,
        })
        .collect();
    let expected = serialize_on_player_communication(
        "SYSTEM",
        0,
        CHAN_FEEDBACK,
        super::rights_gate::RESERVED_FOR_OTHERS_LINE,
    );
    assert_eq!(
        feedback,
        vec![expected],
        "exactly one feedback line says the rest is reserved"
    );
    assert!(
        !sent.iter().any(|m| matches!(
            m,
            CellToBaseMsg::EntityMethodCall { method_index, .. }
                if *method_index == crate::mercury::method_idx::ON_LOOT_DISPLAY
        )),
        "nothing is left to show, so no loot window opens"
    );
}

/// The same corpse once the 30 s reservation has run out: the item is open to
/// everyone eligible, so the press opens the window and says nothing about
/// reservation. Reverting the `reserved_for_others` branch of `refusal` changes
/// nothing here; this guards the open path (NM-O06c, D-NM76).
#[tokio::test]
async fn after_the_reservation_the_item_opens_normally() {
    let (mut mgr, npc) = corpse_with_rights(&[42, 43], &[(1, 43)]);
    if let Some(corpse) = mgr.get_entity_mut(npc) {
        corpse.loot.retain(|li| li.index == 1);
        corpse.interaction_type = Some(NpcInteractionType::Loot);
        if let Some(rights) = corpse.extensions.get_mut::<LootRights>() {
            rights.stamped_at = Instant::now() - Duration::from_secs(60);
        }
    }
    mgr.get_entity_mut(1).unwrap().looting_entity = None;

    let (tx, mut rx) = mpsc::channel(16);
    handle_interact(1, npc, &tx, &mut mgr).await;

    let sent = queued_methods(&mut rx);
    assert!(
        sent.iter().any(|m| matches!(
            m,
            CellToBaseMsg::EntityMethodCall { method_index, .. }
                if *method_index == crate::mercury::method_idx::ON_LOOT_DISPLAY
        )),
        "the item is open, so the loot window opens"
    );
    assert!(
        !sent.iter().any(|m| matches!(
            m,
            CellToBaseMsg::EntityMethodCall { method_index, .. }
                if *method_index == ON_PLAYER_COMMUNICATION
        )),
        "no refusal line once the reservation has run out"
    );
    assert_eq!(
        mgr.get_entity(1).and_then(|e| e.looting_entity),
        Some(npc),
        "the eligible player opens the corpse"
    );
}
