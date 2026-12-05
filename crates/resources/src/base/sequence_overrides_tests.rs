use super::*;

/// A shipped entry, verbatim from `CookedDataKismetSeqEvent.pak` (`_10015`).
/// The generator must reproduce this shape exactly: it is the only format
/// the client is known to parse for this element type.
const SHIPPED_10015: &str = concat!(
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n",
    "<COOKED_KISMET_EVENT_SEQUENCE xmlns:SOAP-ENV=\"http://schemas.xmlsoap.org/soap/envelope/\" ",
    "xmlns:SOAP-ENC=\"http://schemas.xmlsoap.org/soap/encoding/\" ",
    "xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\" ",
    "xmlns:xsd=\"http://www.w3.org/2001/XMLSchema\" xmlns:CookedData1=\"SGW\" ",
    "KismetScriptName=\"Castle_Cellblock-fffefffd.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_0\" ",
    "EventID=\"8000\" KismetEventSetSeqID=\"10015\"></COOKED_KISMET_EVENT_SEQUENCE>",
);

#[test]
fn generated_xml_matches_a_shipped_entry_byte_for_byte() {
    let xml = generate_sequence_xml(&SequenceOverride {
        sequence_id: 10015,
        event_id: 8000,
        kismet_script_name:
            "Castle_Cellblock-fffefffd.Main_Sequence.Prefabs.GLB-RingTransporterBase_TC00_Pf0_Seq_0",
        nvps: &[],
    });
    assert_eq!(String::from_utf8(xml).unwrap(), SHIPPED_10015);
}

#[test]
fn script_name_is_attribute_escaped() {
    let xml = generate_sequence_xml(&SequenceOverride {
        sequence_id: 1,
        event_id: 2,
        kismet_script_name: "A&B.\"C\"<D>",
        nvps: &[],
    });
    let xml = String::from_utf8(xml).unwrap();
    assert!(
        xml.contains("KismetScriptName=\"A&amp;B.&quot;C&quot;&lt;D&gt;\""),
        "{xml}"
    );
}

/// `_2822` is the shipped entry with NVP children. The generator must
/// reproduce its bytes, the NVPs in the shipped order.
const SHIPPED_2822: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<COOKED_KISMET_EVENT_SEQUENCE xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:CookedData1="SGW" KismetScriptName="KIS-abilities_human.KIS-SA_Effect_Target" EventID="1001" KismetEventSetSeqID="2822"><KismetScriptNVPs Value="Straegis-VFX.Str-AuraChemical" Name="pfx1"></KismetScriptNVPs><KismetScriptNVPs Value="Heart" Name="pfx1Socket"></KismetScriptNVPs><KismetScriptNVPs Value="sEmitAura" Name="cAnimOneShot"></KismetScriptNVPs><KismetScriptNVPs Value="sEmitAura" Name="sAnimOneShot"></KismetScriptNVPs><KismetScriptNVPs Value="1" Name="useAnims"></KismetScriptNVPs></COOKED_KISMET_EVENT_SEQUENCE>"#;

#[test]
fn generated_xml_with_nvps_matches_shipped_2822_byte_for_byte() {
    const NVPS: &[(&str, &str)] = &[
        ("pfx1", "Straegis-VFX.Str-AuraChemical"),
        ("pfx1Socket", "Heart"),
        ("cAnimOneShot", "sEmitAura"),
        ("sAnimOneShot", "sEmitAura"),
        ("useAnims", "1"),
    ];
    let xml = generate_sequence_xml(&SequenceOverride {
        sequence_id: 2822,
        event_id: 1001,
        kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Target",
        nvps: NVPS,
    });
    assert_eq!(String::from_utf8(xml).unwrap(), SHIPPED_2822);
}

#[test]
fn nvp_name_and_value_are_attribute_escaped() {
    let xml = generate_sequence_xml(&SequenceOverride {
        sequence_id: 1,
        event_id: 2,
        kismet_script_name: "X",
        nvps: &[("A&B", "<x\">")],
    });
    let xml = String::from_utf8(xml).unwrap();
    assert!(
        xml.contains(
            "<KismetScriptNVPs Value=\"&lt;x&quot;&gt;\" Name=\"A&amp;B\"></KismetScriptNVPs>"
        ),
        "{xml}"
    );
}

#[test]
fn override_ids_are_unique() {
    let mut ids: Vec<u32> = SEQUENCE_OVERRIDES.iter().map(|o| o.sequence_id).collect();
    ids.sort_unstable();
    let len = ids.len();
    ids.dedup();
    assert_eq!(
        ids.len(),
        len,
        "duplicate sequence_id in SEQUENCE_OVERRIDES"
    );
}

#[test]
fn armory_ring_rig_has_teleport_out_and_in() {
    let events: Vec<(u32, u32)> = SEQUENCE_OVERRIDES
        .iter()
        .filter(|o| o.kismet_script_name == ARMORY_RING_RIG)
        .map(|o| (o.sequence_id, o.event_id))
        .collect();
    assert_eq!(events, vec![(10187, 8000), (10188, 8001)]);
}

/// Every Debug Area rig is reachable from a client: one Teleport Out and
/// one Teleport In per station, at the ids
/// `db/resources/Events/Seed/debug_area_ring_events.sql` seeds. A rig
/// missing here never animates, because the client resolves the id only
/// through its own catalogue.
#[test]
fn each_debug_area_rig_has_teleport_out_and_in_at_its_seeded_ids() {
    for (n, rig) in DEBUG_AREA_RING_RIGS.iter().enumerate() {
        let events: Vec<(u32, u32)> = SEQUENCE_OVERRIDES
            .iter()
            .filter(|o| o.kismet_script_name == *rig)
            .map(|o| (o.sequence_id, o.event_id))
            .collect();
        let out = 10189 + 2 * n as u32;
        assert_eq!(
            events,
            vec![(out, 8000), (out + 1, 8001)],
            "station {n}: {rig}"
        );
    }
}

/// The nine copies have nine object paths. Two stations sharing one
/// path would make the second rig unreachable and fire the first.
#[test]
fn debug_area_rig_paths_are_distinct_and_in_the_patched_chunk() {
    let mut paths = DEBUG_AREA_RING_RIGS.to_vec();
    assert!(paths
        .iter()
        .all(|p| p.starts_with("Ihpet_Crater_Light-fff80002.Main_Sequence.Prefabs.")));
    paths.sort_unstable();
    paths.dedup();
    assert_eq!(paths.len(), 9);
}

/// `(sequence_id, event_id, kismet_script_name)` from every
/// `INSERT INTO sequences` row of a seed file.
fn seeded_sequences(rel: &str) -> Vec<(u32, u32, String)> {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../db/resources/Events/Seed")
        .join(rel);
    std::fs::read_to_string(&path)
        .unwrap_or_else(|e| panic!("{}: {e}", path.display()))
        .lines()
        .filter(|l| l.starts_with("INSERT INTO sequences ("))
        .map(|l| {
            let v = &l[l.find("VALUES (").unwrap() + 8..l.rfind(");").unwrap()];
            let mut f = v.splitn(3, ", ");
            let id = f.next().unwrap().parse().unwrap();
            let event = f.next().unwrap().parse().unwrap();
            (id, event, f.next().unwrap().trim_matches('\'').to_string())
        })
        .collect()
}

/// The client plays what `SEQUENCE_OVERRIDES` says; the server's event
/// sets resolve through the seeded `sequences` rows. Each override must
/// match its seed row exactly, or the server would fire one id while the
/// client plays another rig (a swapped pair passes every other test).
#[test]
fn every_override_matches_its_seeded_sequence_row() {
    let mut seeded = seeded_sequences("sequences.sql");
    seeded.extend(seeded_sequences("debug_area_ring_events.sql"));
    seeded.extend(seeded_sequences("straegis_titan_events.sql"));
    seeded.extend(seeded_sequences("scavdog_events.sql"));
    seeded.extend(seeded_sequences("creature_v2_events.sql"));
    seeded.extend(seeded_sequences("npc_master_events.sql"));
    for ov in SEQUENCE_OVERRIDES {
        let rows: Vec<_> = seeded.iter().filter(|r| r.0 == ov.sequence_id).collect();
        assert_eq!(
            rows,
            vec![&(
                ov.sequence_id,
                ov.event_id,
                ov.kismet_script_name.to_string()
            )],
            "sequence {} must be seeded once, as the override says",
            ov.sequence_id
        );
    }
    // And the Debug Area seed holds nothing the overrides do not deliver.
    for (id, _, path) in seeded_sequences("debug_area_ring_events.sql") {
        assert!(
            SEQUENCE_OVERRIDES.iter().any(|o| o.sequence_id == id),
            "seeded sequence {id} ({path}) never reaches a client"
        );
    }
}

/// `(sequence_id, name, value)` from every `INSERT INTO sequences_nvp` row
/// of a seed file, in file order.
fn seeded_nvps(rel: &str) -> Vec<(u32, String, String)> {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../db/resources/Events/Seed")
        .join(rel);
    std::fs::read_to_string(&path)
        .unwrap_or_else(|e| panic!("{}: {e}", path.display()))
        .lines()
        .filter(|l| l.starts_with("INSERT INTO sequences_nvp ("))
        .map(|l| {
            let v = &l[l.find("VALUES (").unwrap() + 8..l.rfind(");").unwrap()];
            let mut f = v.splitn(3, ", ");
            let id = f.next().unwrap().parse().unwrap();
            let name = f.next().unwrap().trim_matches('\'').to_string();
            (id, name, f.next().unwrap().trim_matches('\'').to_string())
        })
        .collect()
}

/// Each Titan override carries exactly the NVPs its seeded `sequences_nvp`
/// rows hold, in seed order. Dropping one pair from an override fails here.
#[test]
fn titan_overrides_carry_their_kit_nvps() {
    let seeded = seeded_nvps("straegis_titan_events.sql");
    let titan: Vec<&SequenceOverride> = SEQUENCE_OVERRIDES
        .iter()
        .filter(|o| (3030..=3036).contains(&o.sequence_id))
        .collect();
    assert_eq!(titan.len(), 7, "sequences 3030-3036 must all be overridden");
    for ov in &titan {
        let rows: Vec<(&str, &str)> = seeded
            .iter()
            .filter(|r| r.0 == ov.sequence_id)
            .map(|r| (r.1.as_str(), r.2.as_str()))
            .collect();
        assert_eq!(ov.nvps, rows.as_slice(), "sequence {} NVPs", ov.sequence_id);
    }
    // The damaged-phase pair (NM-D34-79e-2) must anchor at the feet and
    // expire on the 8 s lifespan that the server re-send cadence relies on.
    for id in [3035, 3036] {
        let ov = titan
            .iter()
            .find(|o| o.sequence_id == id)
            .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
        assert!(
            ov.nvps.contains(&("pfx1Socket", "Origin")),
            "sequence {id} pfx1Socket must be Origin"
        );
        assert!(
            ov.nvps.contains(&("pfx1LifeSpan", "8.0")),
            "sequence {id} pfx1LifeSpan must be 8.0"
        );
    }
}

/// The ScavDog override (NY-31) carries exactly the NVPs its seeded
/// `sequences_nvp` rows hold, in seed order. Dropping one pair fails here.
#[test]
fn scavdog_override_carries_its_seeded_nvps() {
    let seeded = seeded_nvps("scavdog_events.sql");
    let ov = SEQUENCE_OVERRIDES
        .iter()
        .find(|o| o.sequence_id == 3100)
        .expect("sequence 3100 must be overridden");
    let rows: Vec<(&str, &str)> = seeded
        .iter()
        .filter(|r| r.0 == 3100)
        .map(|r| (r.1.as_str(), r.2.as_str()))
        .collect();
    assert_eq!(rows.len(), 5, "five seeded NVPs");
    assert_eq!(ov.nvps, rows.as_slice(), "sequence 3100 NVPs");
}

/// The V2 creature overrides (NR-27a, NR-27b) each carry exactly the NVPs
/// their seeded `sequences_nvp` rows hold, in seed order. Dropping one pair
/// from an override, or the override itself, fails here.
#[test]
fn creature_v2_overrides_carry_their_seeded_nvps() {
    const CREATURE_V2: std::ops::RangeInclusive<u32> = 3120..=3124;
    let seeded = seeded_nvps("creature_v2_events.sql");
    for id in CREATURE_V2 {
        let ov = SEQUENCE_OVERRIDES
            .iter()
            .find(|o| o.sequence_id == id)
            .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
        let rows: Vec<(&str, &str)> = seeded
            .iter()
            .filter(|r| r.0 == id)
            .map(|r| (r.1.as_str(), r.2.as_str()))
            .collect();
        assert_eq!(rows.len(), 2, "sequence {id} seeds two NVPs");
        assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
    }
}

/// The NM-C14a sequences (3134 ScavDog, 3135 Lenny) must be overridden, or
/// the client cannot resolve the ids and the NM-V00 probe is a silent no-op.
/// Each carries exactly the three NVPs its seeded rows hold, in seed order.
#[test]
fn nm_c14a_overrides_carry_their_seeded_nvps() {
    let seeded = seeded_nvps("creature_v2_events.sql");
    for id in [3134, 3135] {
        let ov = SEQUENCE_OVERRIDES
            .iter()
            .find(|o| o.sequence_id == id)
            .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
        assert_eq!(ov.event_id, 1001, "sequence {id} event");
        assert_eq!(
            ov.kismet_script_name, "KIS-abilities_human.KIS-superAbilityGeneral",
            "sequence {id} script"
        );
        let rows: Vec<(&str, &str)> = seeded
            .iter()
            .filter(|r| r.0 == id)
            .map(|r| (r.1.as_str(), r.2.as_str()))
            .collect();
        assert_eq!(rows.len(), 3, "sequence {id} seeds three NVPs");
        assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
    }
}

/// The NM-C13 sequences (3128 BattleWalker Drone Strike, 3129 BattleWalker
/// Drone Ranged, 3130 hostile Malfunctioning Drone Ranged) must be overridden,
/// or the client cannot resolve the ids. Each carries exactly the two NVPs its
/// seeded rows hold, in seed order.
#[test]
fn nm_c13_overrides_carry_their_seeded_nvps() {
    let seeded = seeded_nvps("npc_master_events.sql");
    for id in [3128, 3129, 3130] {
        let ov = SEQUENCE_OVERRIDES
            .iter()
            .find(|o| o.sequence_id == id)
            .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
        assert_eq!(ov.event_id, 1001, "sequence {id} event");
        assert_eq!(
            ov.kismet_script_name, "KIS-abilities_human.KIS-SA_Effect_Source",
            "sequence {id} script"
        );
        let rows: Vec<(&str, &str)> = seeded
            .iter()
            .filter(|r| r.0 == id)
            .map(|r| (r.1.as_str(), r.2.as_str()))
            .collect();
        assert_eq!(rows.len(), 2, "sequence {id} seeds two NVPs");
        assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
    }
}

/// The NM-D07 sequence 3142 (Straegis Fighter Energy Shock) must be overridden,
/// or the client cannot resolve the id. It carries exactly the two NVPs its
/// seeded rows hold, in seed order.
#[test]
fn nm_d07_override_carries_its_seeded_nvps() {
    let seeded = seeded_nvps("npc_master_events.sql");
    let id = 3142;
    let ov = SEQUENCE_OVERRIDES
        .iter()
        .find(|o| o.sequence_id == id)
        .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
    assert_eq!(ov.event_id, 1001, "sequence {id} event");
    assert_eq!(
        ov.kismet_script_name, "KIS-abilities_human.KIS-SA_Effect_Source",
        "sequence {id} script"
    );
    let rows: Vec<(&str, &str)> = seeded
        .iter()
        .filter(|r| r.0 == id)
        .map(|r| (r.1.as_str(), r.2.as_str()))
        .collect();
    assert_eq!(rows.len(), 2, "sequence {id} seeds two NVPs");
    assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
}

/// The NM-D10 sequence 3154 (staff Jaffa Staff Auto Attack, pfxDart) must be
/// overridden, or the client cannot resolve the id. It carries exactly the one
/// NVP its seeded row holds.
#[test]
fn nm_d10_override_carries_its_seeded_nvps() {
    let seeded = seeded_nvps("npc_master_events.sql");
    let id = 3154;
    let ov = SEQUENCE_OVERRIDES
        .iter()
        .find(|o| o.sequence_id == id)
        .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
    assert_eq!(ov.event_id, 1001, "sequence {id} event");
    assert_eq!(
        ov.kismet_script_name, "KIS-abilities_human.KIS-SA_Sing_Source",
        "sequence {id} script"
    );
    let rows: Vec<(&str, &str)> = seeded
        .iter()
        .filter(|r| r.0 == id)
        .map(|r| (r.1.as_str(), r.2.as_str()))
        .collect();
    assert_eq!(rows.len(), 1, "sequence {id} seeds one NVP");
    assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
}

/// The NM-D13 sequence 3125 (Straegis Titan target beam through
/// Beam_Source_Generic) must be overridden, or the client cannot resolve the
/// id. It carries exactly the two NVPs its seeded rows hold, in seed order.
#[test]
fn nm_d13_override_carries_its_seeded_nvps() {
    let seeded = seeded_nvps("creature_v2_events.sql");
    let id = 3125;
    let ov = SEQUENCE_OVERRIDES
        .iter()
        .find(|o| o.sequence_id == id)
        .unwrap_or_else(|| panic!("sequence {id} must be overridden"));
    assert_eq!(ov.event_id, 1001, "sequence {id} event");
    assert_eq!(
        ov.kismet_script_name, "KIS-abilities_human.KIS-SA_Beam_Source_Generic",
        "sequence {id} script"
    );
    let rows: Vec<(&str, &str)> = seeded
        .iter()
        .filter(|r| r.0 == id)
        .map(|r| (r.1.as_str(), r.2.as_str()))
        .collect();
    assert_eq!(rows.len(), 2, "sequence {id} seeds two NVPs");
    assert_eq!(ov.nvps, rows.as_slice(), "sequence {id} NVPs");
}
