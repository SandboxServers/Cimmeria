//! Tests for the tagged property writer, on synthetic Epic-486 packages.

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{write_temp, Builder};
use crate::patcher::name_audit::audit_client_names;
use crate::patcher::property_write::{
    apply_edits, parse_edits, set_property, PropertyEdit, PropertyTarget,
};
use crate::patcher::PatchSession;
use crate::properties::{parse_tagged_properties, PropValue, TaggedProperty};
use crate::Package;

/// Exports (1-based): 1 = target `Rig` with `Count` Int 5, `Location` Vector, `Alive` Bool;
/// 2 = donor `Donor` with `Location` Vector (1, 2, 3) and `Scale` Vector (4, 5, 6).
/// `extra` runs on the rig after `Alive`, before its `None` terminator.
fn package_with(extra: impl FnOnce(&mut Builder, &mut Vec<u8>)) -> Vec<u8> {
    let mut b = Builder::default();
    for n in [
        "CachedNodeNames",
        "ArrayProperty",
        "IntProperty",
        "FloatProperty",
    ] {
        b.name(n);
    }
    let class = b.import("Core", "Class", 0, "Thing");
    let mut rig = vec![0; 4]; // NetIndex
    b.tag(&mut rig, "Count", "IntProperty", 4);
    Builder::i32s(&mut rig, &[5]);
    b.vector_prop(&mut rig, "Location", [9.0, 9.0, 9.0]);
    b.bool_prop(&mut rig, "Alive", false);
    extra(&mut b, &mut rig);
    b.none(&mut rig);
    b.export(class, 0, "Rig", rig);
    b.mark_client_loaded();
    let mut donor = vec![0; 4];
    b.vector_prop(&mut donor, "Location", [1.0, 2.0, 3.0]);
    b.vector_prop(&mut donor, "Scale", [4.0, 5.0, 6.0]);
    b.none(&mut donor);
    b.export(class, 0, "Donor", donor);
    b.mark_client_loaded();
    b.build()
}

fn package() -> Vec<u8> {
    package_with(|_, _| {})
}

/// The package, with `Walk` as an editor-only name (no load-for-client bit),
/// the way a name the stock client never loads is stored.
fn package_with_editor_only_walk() -> Vec<u8> {
    package_with(|b, _| {
        b.name("Walk");
        b.name_flags.insert("Walk".into(), 0x0004_0000_0000_0000);
    })
}

fn session_of(tag: &str, bytes: &[u8]) -> PatchSession {
    // Temp files are left: packages read their bytes lazily.
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

fn session(tag: &str) -> PatchSession {
    session_of(tag, &package())
}

fn target(name: &str) -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: name.into(),
        array_index: 0,
    }
}

fn finish_and_open(tag: &str, s: PatchSession) -> Package {
    Package::open(write_temp(tag, &s.finish().unwrap())).unwrap()
}

fn props(p: &Package, export: usize) -> Vec<TaggedProperty> {
    let data = p.read_export_data(&p.exports[export]).unwrap();
    parse_tagged_properties(&data, 4, &p.names)
}

fn get<'a>(props: &'a [TaggedProperty], name: &str) -> &'a PropValue {
    &props
        .iter()
        .find(|p| p.name == name)
        .unwrap_or_else(|| panic!("no {name} in {props:?}"))
        .value
}

#[test]
fn replaces_an_int_and_reparses() {
    let mut s = session("pw-replace");
    set_property(&mut s, &target("Count"), &PropertyEdit::Int(9)).unwrap();
    let p = finish_and_open("pw-replace-out", s);
    let props = props(&p, 0);
    assert!(matches!(get(&props, "Count"), PropValue::Int(9)));
    // Neighbours keep their values and order.
    let names: Vec<_> = props.iter().map(|p| p.name.as_str()).collect();
    assert_eq!(names, ["Count", "Location", "Alive"]);
    assert!(matches!(get(&props, "Location"), PropValue::Vector { x, .. } if *x == 9.0));
    assert!(matches!(get(&props, "Alive"), PropValue::Bool(false)));
}

#[test]
fn replaces_a_bool_keeping_the_four_byte_value() {
    let mut s = session("pw-bool");
    set_property(&mut s, &target("Alive"), &PropertyEdit::Bool(true)).unwrap();
    let p = finish_and_open("pw-bool-out", s);
    let props = props(&p, 0);
    assert!(matches!(get(&props, "Alive"), PropValue::Bool(true)));
    let names: Vec<_> = props.iter().map(|p| p.name.as_str()).collect();
    assert_eq!(names, ["Count", "Location", "Alive"]);
    assert!(matches!(get(&props, "Count"), PropValue::Int(5)));
}

#[test]
fn array_index_selects_the_element() {
    let mut s = session("pw-index");
    let second = PropertyTarget {
        array_index: 1,
        ..target("Count")
    };
    set_property(&mut s, &second, &PropertyEdit::Int(7)).unwrap();
    let p = finish_and_open("pw-index-out", s);
    let got: Vec<(i32, i32)> = props(&p, 0)
        .iter()
        .filter_map(|x| match (x.name.as_str(), &x.value) {
            ("Count", PropValue::Int(v)) => Some((x.array_index, *v)),
            _ => None,
        })
        .collect();
    assert_eq!(got, [(0, 5), (1, 7)]);
}

#[test]
fn replace_keeps_the_name_number() {
    let mut s = session("pw-number");
    // Count's tag starts at 4 (after NetIndex); its name FName number is at 8..12.
    let mut data = s.export_data(0).unwrap().to_vec();
    LittleEndian::write_i32(&mut data[8..], 2);
    s.replace_export_data(0, data).unwrap();
    set_property(&mut s, &target("Count"), &PropertyEdit::Int(9)).unwrap();
    let p = finish_and_open("pw-number-out", s);
    let data = p.read_export_data(&p.exports[0]).unwrap();
    assert_eq!(LittleEndian::read_i32(&data[8..]), 2);
    assert!(matches!(get(&props(&p, 0), "Count"), PropValue::Int(9)));
}

#[test]
fn inserts_a_missing_property_before_none() {
    let mut s = session("pw-insert");
    let edits = [
        ("Health", PropertyEdit::Float(2.5)),
        ("Armed", PropertyEdit::Bool(true)),
        (
            "Mode",
            PropertyEdit::Byte {
                enum_name: "EMode".into(),
                value: "3".into(),
            },
        ),
        ("Tag", PropertyEdit::Name("Idle".into())),
        ("Owner", PropertyEdit::Object(-1)),
    ];
    for (name, edit) in &edits {
        set_property(&mut s, &target(name), edit).unwrap();
    }
    let p = finish_and_open("pw-insert-out", s);
    let props = props(&p, 0);
    let names: Vec<_> = props.iter().map(|p| p.name.as_str()).collect();
    assert_eq!(
        names,
        ["Count", "Location", "Alive", "Health", "Armed", "Mode", "Tag", "Owner"]
    );
    assert!(matches!(get(&props, "Health"), PropValue::Float(f) if *f == 2.5));
    assert!(matches!(get(&props, "Armed"), PropValue::Bool(true)));
    assert!(matches!(get(&props, "Mode"), PropValue::Byte(b) if b == &[3]));
    assert!(matches!(get(&props, "Tag"), PropValue::Name(n) if n == "Idle"));
    assert!(matches!(get(&props, "Owner"), PropValue::Object(-1)));
}

#[test]
fn name_array_adds_new_names_once() {
    let mut s = session("pw-names");
    let edit = PropertyEdit::NameArray(vec!["Walk".into(), "Run".into(), "Walk".into()]);
    set_property(&mut s, &target("CachedNodeNames"), &edit).unwrap();
    // "CachedNodeNames" and "ArrayProperty" are in the table already.
    assert_eq!(s.additions().0, 2, "Walk and Run, once each");
    // Writing the same list again replaces it and adds no names.
    set_property(&mut s, &target("CachedNodeNames"), &edit).unwrap();
    assert_eq!(s.additions().0, 2);
    let p = finish_and_open("pw-names-out", s);
    let props = props(&p, 0);
    let PropValue::Array(bytes) = get(&props, "CachedNodeNames") else {
        panic!("not an array: {props:?}");
    };
    assert_eq!(LittleEndian::read_i32(bytes), 3);
    let decoded: Vec<_> = (0..3)
        .map(|i| {
            let idx = LittleEndian::read_i32(&bytes[4 + i * 8..]) as usize;
            p.names[idx].name.clone()
        })
        .collect();
    assert_eq!(decoded, ["Walk", "Run", "Walk"]);
    assert_eq!(
        props.iter().filter(|p| p.name == "CachedNodeNames").count(),
        1
    );
}

#[test]
fn name_array_refuses_a_non_name_array() {
    let mut s = session_of(
        "pw-int-array",
        &package_with(|b, rig| {
            // Three ints in 12 bytes: the count reads as 2, which 12 bytes cannot hold as names.
            b.tag(rig, "Values", "ArrayProperty", 12);
            Builder::i32s(rig, &[2, 67, 68]);
        }),
    );
    let before = s.export_data(0).unwrap().to_vec();
    let counts = s.additions();
    let edit = PropertyEdit::NameArray(vec!["A".into()]);
    assert!(set_property(&mut s, &target("Values"), &edit).is_err());
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
    assert_eq!(s.additions(), counts, "a refused edit adds no names");
}

#[test]
fn copy_from_takes_the_donor_bytes() {
    let mut s = session("pw-copy");
    // Replace: the target's Location becomes the donor's.
    set_property(
        &mut s,
        &target("Location"),
        &PropertyEdit::CopyFrom { export: 2 },
    )
    .unwrap();
    // Insert: the target has no Scale.
    set_property(
        &mut s,
        &target("Scale"),
        &PropertyEdit::CopyFrom { export: 2 },
    )
    .unwrap();
    let p = finish_and_open("pw-copy-out", s);
    let props = props(&p, 0);
    assert!(matches!(
        get(&props, "Location"),
        PropValue::Vector { x, y, z } if (*x, *y, *z) == (1.0, 2.0, 3.0)
    ));
    assert!(matches!(
        get(&props, "Scale"),
        PropValue::Vector { x, y, z } if (*x, *y, *z) == (4.0, 5.0, 6.0)
    ));
    // The donor itself is untouched.
    let donor = self::props(&p, 1);
    assert!(matches!(get(&donor, "Location"), PropValue::Vector { x, .. } if *x == 1.0));
}

#[test]
fn type_mismatch_is_an_error_and_writes_nothing() {
    let mut s = session("pw-mismatch");
    let before = s.export_data(0).unwrap().to_vec();
    let counts = s.additions();
    for (name, edit) in [
        ("Count", PropertyEdit::Float(1.0)),
        (
            "Location",
            PropertyEdit::NameArray(vec!["Brand_New_Name".into()]),
        ),
        // The donor has no Count: also refused.
        ("Count", PropertyEdit::CopyFrom { export: 2 }),
    ] {
        assert!(
            set_property(&mut s, &target(name), &edit).is_err(),
            "{name} {edit:?}"
        );
    }
    assert!(set_property(&mut s, &target("Location"), &PropertyEdit::Bool(true)).is_err());
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
    assert_eq!(s.additions(), counts, "a refused edit adds no names");
}

#[test]
fn unknown_export_is_an_error() {
    let mut s = session("pw-unknown");
    for export in [0, -1, 3, 99] {
        let t = PropertyTarget {
            export,
            ..target("Count")
        };
        assert!(
            set_property(&mut s, &t, &PropertyEdit::Int(1)).is_err(),
            "export {export}"
        );
    }
    // A donor export that does not exist, and a donor without the property.
    assert!(set_property(
        &mut s,
        &target("Count"),
        &PropertyEdit::CopyFrom { export: 7 }
    )
    .is_err());
    assert!(set_property(
        &mut s,
        &target("Alive"),
        &PropertyEdit::CopyFrom { export: 2 }
    )
    .is_err());
    let mut bad_byte = PropertyEdit::Byte {
        enum_name: String::new(),
        value: "idle".into(),
    };
    assert!(set_property(&mut s, &target("Mode"), &bad_byte).is_err());
    bad_byte = PropertyEdit::Byte {
        enum_name: String::new(),
        value: "300".into(),
    };
    assert!(set_property(&mut s, &target("Mode"), &bad_byte).is_err());
}

#[test]
fn audit_names_stays_clean_after_edits() {
    let mut s = session("pw-audit");
    set_property(&mut s, &target("Count"), &PropertyEdit::Int(2)).unwrap();
    set_property(
        &mut s,
        &target("Brand_New_Prop"),
        &PropertyEdit::Name("Brand_New_Value".into()),
    )
    .unwrap();
    set_property(
        &mut s,
        &target("CachedNodeNames"),
        &PropertyEdit::NameArray(vec!["Walk".into()]),
    )
    .unwrap();
    set_property(
        &mut s,
        &target("Scale"),
        &PropertyEdit::CopyFrom { export: 2 },
    )
    .unwrap();
    let p = finish_and_open("pw-audit-out", s);
    let audit = audit_client_names(&p, 0..p.exports.len()).unwrap();
    assert!(audit.unloadable.is_empty(), "{audit:?}");
    assert!(audit.not_audited.is_empty(), "{audit:?}");
    assert_eq!(audit.audited, 2);
    // The edits landed, so a writer that did nothing cannot pass this.
    let pr = props(&p, 0);
    assert!(matches!(get(&pr, "Count"), PropValue::Int(2)));
    assert!(matches!(get(&pr, "Brand_New_Prop"), PropValue::Name(n) if n == "Brand_New_Value"));
    assert!(pr.iter().any(|x| x.name == "Scale"));
}

#[test]
fn audit_flags_an_editor_only_name_that_an_edit_reuses() {
    let mut s = session_of("pw-audit-flags", &package_with_editor_only_walk());
    let edit = PropertyEdit::NameArray(vec!["Walk".into()]);
    set_property(&mut s, &target("CachedNodeNames"), &edit).unwrap();
    let p = finish_and_open("pw-audit-flags-out", s);
    let audit = audit_client_names(&p, 0..p.exports.len()).unwrap();
    assert!(audit.unloadable.is_empty(), "{audit:?}");
    // The array element must point at a name the client loads, not the editor-only entry.
    let pr = props(&p, 0);
    let PropValue::Array(bytes) = get(&pr, "CachedNodeNames") else {
        panic!("not an array: {pr:?}");
    };
    let idx = LittleEndian::read_i32(&bytes[4..]) as usize;
    assert!(
        p.names[idx].flags & 0x0001_0000_0000_0000 != 0,
        "{}",
        p.names[idx].name
    );
}

#[test]
fn json_edit_list_applies_by_path_and_index() {
    let mut s = session("pw-json");
    let path = s.package.export_full_path(&s.package.exports[0]);
    let json = format!(
        r#"[
            {{"export": 1, "name": "Count", "value": {{"Int": 11}}}},
            {{"export": "{path}", "name": "Names", "array_index": 0,
              "value": {{"NameArray": ["A", "B"]}}}},
            {{"export": 1, "name": "Scale", "value": {{"CopyFrom": {{"export": 2}}}}}},
            {{"export": 1, "name": "Mode",
              "value": {{"Byte": {{"enum_name": "E", "value": "2"}}}}}}
        ]"#
    );
    let edits = parse_edits(&json).unwrap();
    let mut lines = Vec::new();
    let changed = apply_edits(&mut s, &edits, |l| lines.push(l)).unwrap();
    assert_eq!(changed, [0]);
    assert_eq!(lines.len(), 4);
    assert!(lines[0].contains("Replaced") && lines[1].contains("Inserted"));
    let p = finish_and_open("pw-json-out", s);
    assert!(matches!(get(&props(&p, 0), "Count"), PropValue::Int(11)));

    // The first error stops the list; an unknown path is one.
    let bad = parse_edits(r#"[{"export": "No.Such", "name": "X", "value": {"Int": 1}}]"#).unwrap();
    let mut s = session("pw-json-bad");
    assert!(apply_edits(&mut s, &bad, |_| {}).is_err());
    assert!(parse_edits(r#"[{"export": 1, "name": "X", "value": {"Nope": 1}}]"#).is_err());
    // A misspelt key is an error, not a silent write to element 0.
    assert!(parse_edits(
        r#"[{"export": 1, "name": "Count", "arrayindex": 2, "value": {"Int": 1}}]"#
    )
    .is_err());
}
