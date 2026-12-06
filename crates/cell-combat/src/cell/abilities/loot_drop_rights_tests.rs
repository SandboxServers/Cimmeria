//! NM-O03g: the loot-rights stamp in `generate_loot_on_death`. An owned kill
//! stamps the rights on the corpse; an unowned kill stamps none. Fails with the
//! `stamp_loot_rights` call deleted: the owned test finds no rights.

use super::*;
use crate::cell::ownership::{EncounterOwnership, Holder, LootRights};
use crate::cell::space_manager::SpaceManager;
use crate::cell::spawner::LootTableEntry;
use crate::test_support::add_pet_owner;
use std::collections::{BTreeMap, BTreeSet};
use std::time::Instant;

const OWNER_EID: u32 = 2;
const OWNER_PID: i32 = 42;

/// A space with the corpse at id 1 (loot table 42, one certain item) and its
/// owner at id 2 with `player_id` 42.
fn make_mgr_with_owned_corpse() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces><Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" /></Spaces>"#;
    let cell_spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces><Space WorldName="Agnos" /></Spaces>"#;
    mgr.parse_spaces_xml(spaces_xml).unwrap();
    mgr.create_startup_spaces(cell_spaces_xml).unwrap();
    mgr.create_entity(1, "Agnos", [0.0; 3], [0.0; 3]).unwrap();
    add_pet_owner(&mut mgr, OWNER_EID, "Agnos", [1.0, 0.0, 0.0], 12);
    mgr.get_entity_mut(OWNER_EID).unwrap().player_id = Some(OWNER_PID);
    if let Some(e) = mgr.get_entity_mut(1) {
        e.loot_table_id = Some(42);
    }
    mgr.loot_tables.insert(
        42,
        vec![LootTableEntry {
            design_id: Some(7),
            min_quantity: 1,
            max_quantity: 1,
            probability: 1.0,
        }],
    );
    mgr
}

#[test]
fn owned_kill_stamps_loot_rights_on_the_corpse() {
    let mut mgr = make_mgr_with_owned_corpse();
    let now = Instant::now();
    mgr.get_entity_mut(1)
        .unwrap()
        .extensions
        .insert(EncounterOwnership {
            holder: Holder::Player {
                entity_id: OWNER_EID,
                player_id: OWNER_PID,
            },
            tapped_at: now,
            last_holder_damage: now,
            last_presence: now,
            contributors: BTreeMap::new(),
        });

    generate_loot_on_death(1, &mut mgr);

    let e = mgr.get_entity(1).unwrap();
    assert!(!e.loot.is_empty(), "the owned kill still rolls its loot");
    let rights = e
        .extensions
        .get::<LootRights>()
        .expect("an owned kill stamps the loot rights");
    assert_eq!(rights.eligible, BTreeSet::from([OWNER_PID]));
}

#[test]
fn unowned_kill_stamps_no_loot_rights() {
    let mut mgr = make_mgr_with_owned_corpse();

    generate_loot_on_death(1, &mut mgr);

    let e = mgr.get_entity(1).unwrap();
    assert!(!e.loot.is_empty(), "the unowned kill still rolls its loot");
    assert!(
        e.extensions.get::<LootRights>().is_none(),
        "an unowned kill stamps no loot rights"
    );
}
