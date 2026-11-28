//! In-memory spawner tests: NPC id allocation, class-id mapping, and
//! `spawn_npc_from_record` / `spawn_*_npcs_from_records` behavior (including
//! the ability-bucket fallback) against a hand-built `SpaceManager`.
//!
//! Split out of the monolithic `spawner/tests.rs` (issue #529) — every
//! test body and assertion is byte-identical to the original.

use crate::cell::space_manager::{
    spawn_instance_npcs_from_records, spawn_npcs_from_records, SpaceManager,
};
use crate::cell::spawner::*;

fn make_manager_with_worlds() -> SpaceManager {
    let mut mgr = SpaceManager::new(1);
    let spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces>
    <Space WorldName="Agnos" Instanced="false" MinX="-2400" MaxX="2200" MinY="-3200" MaxY="2800" />
    <Space WorldName="Castle" Instanced="false" MinX="0" MaxX="2400" MinY="0" MaxY="2400" />
    <Space WorldName="Castle_CellBlock" Instanced="true" MinX="-800" MaxX="800" MinY="-800" MaxY="800" />
</Spaces>"#;
    let cell_spaces_xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<Spaces>
    <Space WorldName="Agnos" />
    <Space WorldName="Castle" />
</Spaces>"#;
    mgr.parse_spaces_xml(spaces_xml).unwrap();
    mgr.create_startup_spaces(cell_spaces_xml).unwrap();
    mgr
}

fn make_test_record(world_name: &str, tag: Option<&str>, class: &str) -> SpawnRecord {
    SpawnRecord {
        spawn_id: 1,
        world_name: world_name.to_string(),
        x: 10.0,
        y: 0.0,
        z: 20.0,
        heading: 1.57,
        tag: tag.map(|t| t.to_string()),
        template_id: 14,
        template_name: "Test Entity".to_string(),
        class: class.to_string(),
        static_mesh: Some("Props.TestMesh".to_string()),
        body_set: "GLB_Components.WorldObject_Small".to_string(),
        components: None,
        flags: 0,
        interaction_type: 0,
        event_set_id: None,
        level: Some(5),
        alignment: Some(0),
        faction: Some(1),
        name_id: Some(7031),
        speaker_id: None,
        static_interaction_sets: vec![],
        has_dynamic_properties: true,
        loot_table_id: None,
        is_stationary: false,
        ability_ids: vec![],
        respawn_secs: None,
        patrol_path: vec![],
        patrol_point_delay_secs: 2.0,
        wander_radius: 0.0,
        wander_min_dwell_secs: 3.0,
        wander_max_dwell_secs: 8.0,
        follow_min_distance: 2.0,
        follow_max_distance: 5.0,
        move_speed: 0.6,
        leash_distance: None,
        aggro_radius: None,
        assist_radius: None,
        aggression_override: None,
        use_cover: None,
        vault_scope: cimmeria_entity::cell_entity::VaultScope::Personal,
        training_dummy: false,
        display_name: None,
        tint: None,
    }
}

#[test]
fn npc_ids_are_sequential() {
    let mut mgr = make_manager_with_worlds();
    let id1 = mgr.allocate_npc_id();
    let id2 = mgr.allocate_npc_id();
    assert_eq!(id1, 100_000);
    assert_eq!(id2, 100_001);
}

#[test]
fn spawn_in_unknown_world_skipped() {
    let mut mgr = SpaceManager::new(1);
    let npc_id = mgr.allocate_npc_id();
    let result = mgr.spawn_npc(npc_id, "Nonexistent", [0.0; 3], [0.0; 3]);
    assert!(result.is_err());
}

#[test]
fn class_id_mapping() {
    assert_eq!(class_id_for_class("spawnable"), 0x00);
    assert_eq!(class_id_for_class("being"), 0x01);
    assert_eq!(class_id_for_class("mob"), 0x04);
    // Pet templates (`class = 'pet'`, pets PT-S) build a GamePet.
    assert_eq!(class_id_for_class("pet"), 0x05);
    assert_eq!(class_id_for_class("unknown"), 0x04); // fallback
}

#[test]
fn spawn_npc_from_record_sets_template_fields() {
    let mut mgr = make_manager_with_worlds();
    let record = make_test_record("Agnos", Some("TestTag"), "being");

    let npc_id = mgr.allocate_npc_id();
    let space_id = mgr.spawn_npc_from_record(npc_id, &record).unwrap();
    assert!(space_id > 0);

    let npc = mgr.get_entity(npc_id).unwrap();
    assert_eq!(npc.class_id, 0x01); // SGWBeing
    assert_eq!(npc.template_id, Some(14));
    assert_eq!(npc.tag.as_deref(), Some("TestTag"));
    assert_eq!(npc.name_id, Some(7031));
    assert_eq!(npc.faction, 1);
    assert_eq!(npc.level, 5);
    assert_eq!(npc.npc_name.as_deref(), Some("Test Entity"));
    assert!(npc.has_dynamic_properties);
}

#[test]
fn spawn_from_records_only_in_startup_spaces() {
    let mut mgr = make_manager_with_worlds();
    let records = vec![
        make_test_record("Agnos", Some("Tag1"), "mob"),
        make_test_record("Castle_CellBlock", Some("Tag2"), "being"), // instanced, not loaded
    ];

    let count = spawn_npcs_from_records(&records, &mut mgr);
    assert_eq!(count, 1); // Only Agnos (startup), not Castle_CellBlock (instanced)
}

/// A `SpawnRecord` carrying a populated `ability_ids` (template has a
/// non-null `ability_set_id`, the join in `load_spawns_from_db` produced
/// rows) seeds the NPC's ability bucket with those IDs and does NOT add
/// `NPC_DEFAULT_ABILITY`. Bug shape: the previous spawn path
/// unconditionally added the default ability, so the Castle_CellBlock
/// drone (template 4 → ability_set 2 → [221] Energy Shock) ended up
/// holding the wrong weapon — every NPC fired Pistol Shot regardless of
/// template.
#[test]
fn spawn_record_with_ability_ids_skips_default_fallback() {
    let mut mgr = make_manager_with_worlds();
    let mut record = make_test_record("Agnos", Some("Drone"), "mob");
    // Mirror the drone's row: ability_set 2 → [221].
    record.ability_ids = vec![221];

    let npc_id = mgr.allocate_npc_id();
    mgr.spawn_npc_from_record(npc_id, &record).unwrap();

    let npc = mgr.get_entity(npc_id).unwrap();
    assert!(
        npc.abilities.has_ability(221),
        "template-driven ability 221 must land in the NPC's bucket"
    );
    assert!(
        !npc.abilities
            .has_ability(crate::cell::combat::NPC_DEFAULT_ABILITY),
        "NPC with a template-driven ability set must NOT also pick up \
         NPC_DEFAULT_ABILITY — the bucket would otherwise contain both \
         and the selector would alternate based on sort order",
    );
}

/// Resolver wiring (NR-15, D-NR5): a record whose `ability_ids` are empty and
/// whose components carry a human firearm spawns knowing nothing; the 592
/// placeholder is retired under `Never`. Revert proof: restoring
/// `RequireWeaponEvidence` gives the NPC [592] and fails here.
#[test]
fn spawn_record_with_empty_ability_ids_and_human_firearm_knows_no_ability() {
    let mut mgr = make_manager_with_worlds();
    let mut record = make_test_record("Agnos", Some("Placeholder"), "mob");
    record.template_id = 0x7000_0204;
    record.components = Some(vec!["WP-Human.WP_Pistol_01".to_string()]);
    let npc_id = mgr.allocate_npc_id();
    mgr.spawn_npc_from_record(npc_id, &record).unwrap();

    let npc = mgr.get_entity(npc_id).unwrap();
    assert!(npc.abilities.known_ability_ids().is_empty());
}

/// Resolver wiring: an explicit set spawns knowing exactly those abilities
/// and no placeholder.
#[test]
fn spawn_record_with_explicit_set_knows_exactly_that_set() {
    let mut mgr = make_manager_with_worlds();
    let mut record = make_test_record("Agnos", Some("Explicit"), "mob");
    record.ability_ids = vec![584, 710];
    let npc_id = mgr.allocate_npc_id();
    mgr.spawn_npc_from_record(npc_id, &record).unwrap();

    let npc = mgr.get_entity(npc_id).unwrap();
    let mut known = npc.abilities.known_ability_ids();
    known.sort_unstable();
    assert_eq!(known, vec![584, 710]);
}

/// A `SpawnRecord` with empty `ability_ids` and no weapon evidence (D-NC1)
/// gets no placeholder: it spawns knowing nothing, so the AI idles and
/// warns instead of firing 592.
#[test]
fn spawn_record_with_empty_ability_ids_knows_no_ability() {
    let mut mgr = make_manager_with_worlds();
    let record = make_test_record("Agnos", Some("Unspeced"), "mob");
    assert!(record.ability_ids.is_empty(), "fixture must start empty");

    let npc_id = mgr.allocate_npc_id();
    mgr.spawn_npc_from_record(npc_id, &record).unwrap();

    let npc = mgr.get_entity(npc_id).unwrap();
    assert!(
        !npc.abilities
            .has_ability(crate::cell::combat::NPC_DEFAULT_ABILITY),
        "empty ability_ids with no weapon evidence must not fall back to 592",
    );
    assert_eq!(
        npc.abilities.known_count(),
        0,
        "an unresolved NPC must know no ability",
    );
}

#[test]
fn spawn_instance_npcs_filters_by_world() {
    let mut mgr = make_manager_with_worlds();
    // Create the instanced space first — returns a new space_id each time
    let space_id = mgr.find_or_create_space("Castle_CellBlock").unwrap();

    let records = vec![
        make_test_record("Castle_CellBlock", Some("Tag1"), "being"),
        make_test_record("Castle_CellBlock", Some("Tag2"), "spawnable"),
        make_test_record("Agnos", Some("Tag3"), "mob"), // wrong world
    ];

    let count = spawn_instance_npcs_from_records(&records, "Castle_CellBlock", space_id, &mut mgr);
    assert_eq!(count, 2);
}

/// The instanced summary row: one INFO on target `spawner` carrying the
/// world, the space, the record count and how many spawned or failed.
#[test]
fn spawn_instance_summary_row_counts_spawned_and_failed() {
    let logs = crate::test_support::LogCapture::install();
    let mut mgr = make_manager_with_worlds();
    let space_id = mgr.find_or_create_space("Castle_CellBlock").unwrap();
    let records = vec![
        make_test_record("Castle_CellBlock", Some("Tag1"), "being"),
        make_test_record("Castle_CellBlock", Some("Tag2"), "spawnable"),
        make_test_record("Agnos", Some("Tag3"), "mob"),
    ];

    let count = spawn_instance_npcs_from_records(&records, "Castle_CellBlock", space_id, &mut mgr);
    assert_eq!(count, 2);

    let summary = logs
        .find_message(tracing::Level::INFO, "instance NPC population summary")
        .expect("the instance summary row must be logged");
    assert_eq!(summary.target, "spawner");
    assert!(summary.has_field("event", "instance_populated"));
    assert!(summary.has_field("world", "Castle_CellBlock"));
    assert!(summary.has_field("space_id", &space_id.to_string()));
    // Only the two Castle_CellBlock rows count; the Agnos row is another world.
    assert!(summary.has_field("record_count", "2"));
    assert!(summary.has_field("spawned", "2"));
    assert!(summary.has_field("failed", "0"));
}

/// A matching record whose spawn errors is counted under `failed`, not
/// `spawned`. The spawn errors because the target `space_id` is not a live
/// space (`spawn_npc_from_record_into` reports "Space N disappeared").
#[test]
fn spawn_instance_summary_row_counts_failed_spawn() {
    let logs = crate::test_support::LogCapture::install();
    let mut mgr = make_manager_with_worlds();
    let records = vec![make_test_record("Castle_CellBlock", Some("Tag1"), "being")];

    let count = spawn_instance_npcs_from_records(&records, "Castle_CellBlock", 999_999, &mut mgr);
    assert_eq!(count, 0);

    let summary = logs
        .find_message(tracing::Level::INFO, "instance NPC population summary")
        .expect("the instance summary row must be logged");
    assert!(summary.has_field("record_count", "1"));
    assert!(summary.has_field("spawned", "0"));
    assert!(summary.has_field("failed", "1"));
}

/// A record for a known instanced world (Castle_CellBlock is in spaces.xml but
/// has no startup space) is skipped by design and must not WARN.
#[test]
fn spawn_instanced_world_skips_without_warn() {
    let logs = crate::test_support::LogCapture::install();
    let mut mgr = make_manager_with_worlds();
    let records = vec![make_test_record("Castle_CellBlock", Some("Tag1"), "being")];

    assert_eq!(spawn_npcs_from_records(&records, &mut mgr), 0);

    let warns: Vec<_> = logs
        .all()
        .into_iter()
        .filter(|c| c.level == tracing::Level::WARN && c.has_field("event", "spawn_world_unknown"))
        .collect();
    assert!(
        warns.is_empty(),
        "instanced world must not WARN: {warns:#?}"
    );
}

/// Records naming a world absent from spaces.xml are skipped, and that world
/// WARNs once with the number of records it swallowed, not once per record.
#[test]
fn spawn_unknown_world_warns_once_per_world() {
    let logs = crate::test_support::LogCapture::install();
    let mut mgr = make_manager_with_worlds();
    let records = vec![
        make_test_record("NoSuchWorld", Some("Lost1"), "mob"),
        make_test_record("NoSuchWorld", Some("Lost2"), "mob"),
        make_test_record("Agnos", Some("Tag1"), "mob"),
    ];

    assert_eq!(spawn_npcs_from_records(&records, &mut mgr), 1);

    let warns: Vec<_> = logs
        .all()
        .into_iter()
        .filter(|c| c.level == tracing::Level::WARN && c.has_field("event", "spawn_world_unknown"))
        .collect();
    assert_eq!(warns.len(), 1, "one WARN per unknown world: {warns:#?}");
    assert_eq!(warns[0].target, "spawner");
    assert!(warns[0].has_field("world", "NoSuchWorld"));
    assert!(warns[0].has_field("records", "2"));
}

#[test]
fn find_entity_by_tag_works() {
    let mut mgr = make_manager_with_worlds();
    let record = make_test_record("Agnos", Some("TestTag"), "being");
    let npc_id = mgr.allocate_npc_id();
    mgr.spawn_npc_from_record(npc_id, &record).unwrap();

    // Use the NPC itself as the source entity -- it lives in Agnos, so the
    // search runs against that single space.
    let found = mgr.find_entity_by_tag(npc_id, "TestTag");
    assert_eq!(found, Some(npc_id));

    let not_found = mgr.find_entity_by_tag(npc_id, "NonexistentTag");
    assert_eq!(not_found, None);
}
