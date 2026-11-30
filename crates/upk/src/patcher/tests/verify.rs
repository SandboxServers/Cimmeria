//! Tests for `verify` on fixture packages: a stock package whose Texture2D
//! export (ref 1) is referred to by the Material export's `Diffuse` (ref 2).

use super::fixtures::{write_temp, Builder, NAME_FLAGS};
use crate::patcher::property_write::{set_property, PropertyEdit, PropertyTarget};
use crate::patcher::raw_tables::RawExport;
use crate::patcher::verify::{verify, Expect, VerifyReport};
use crate::patcher::PatchSession;
use crate::properties::parse_tagged_properties_strict;
use crate::{NameEntry, Package};

/// A package whose Material export holds `Diffuse` = `diffuse` and then `tail`
/// as native data. `lead` is a name put first in the name table, which shifts
/// every name index.
fn package(lead: Option<&str>, texture: &[u8], diffuse: i32, tail: &[u8]) -> Vec<u8> {
    package_plus(lead, texture, diffuse, tail, |_| {})
}

/// [`package`], then `extra` appends to the finished builder (new names last,
/// so the stock name table stays a prefix). Class refs are -1 Texture2D, -2 Material.
fn package_plus(
    lead: Option<&str>,
    texture: &[u8],
    diffuse: i32,
    tail: &[u8],
    extra: impl FnOnce(&mut Builder),
) -> Vec<u8> {
    let mut b = Builder::default();
    if let Some(name) = lead {
        b.name(name);
    }
    let texture_class = b.import("Engine", "Class", 0, "Texture2D");
    let material_class = b.import("Engine", "Class", 0, "Material");
    b.export(texture_class, 0, "Diffuse", [&[0; 4][..], texture].concat());
    let mut mat = Vec::new();
    Builder::i32s(&mut mat, &[0]); // NetIndex
    b.object_prop(&mut mat, "Diffuse", diffuse);
    b.none(&mut mat);
    mat.extend_from_slice(tail);
    b.export(material_class, 0, "Mat", mat);
    extra(&mut b);
    b.build()
}

fn stock() -> Vec<u8> {
    package(None, &[0xCD; 16], 1, b"TAIL")
}

/// Verifies `patched` against `stock` through temp files.
pub(super) fn run(
    tag: &str,
    stock: &[u8],
    patched: &[u8],
    touched: &[i32],
    expect: &[Expect],
) -> VerifyReport {
    let stock_path = write_temp(&format!("{tag}-stock"), stock);
    let patched_path = write_temp(&format!("{tag}-patched"), patched);
    let report = verify(
        &Package::open(&stock_path).unwrap(),
        &Package::open(&patched_path).unwrap(),
        touched,
        expect,
    )
    .unwrap();
    let _ = (
        std::fs::remove_file(stock_path),
        std::fs::remove_file(patched_path),
    );
    report
}

/// The last line of a report, which names the check that stopped it.
fn failure(report: &VerifyReport) -> &str {
    assert!(!report.ok, "expected a failure: {:?}", report.lines);
    report.lines.last().unwrap()
}

fn texture_expect(class: &str) -> Vec<Expect> {
    vec![Expect {
        export: 1,
        class: Some(class.to_string()),
        tail_bytes: None,
    }]
}

#[test]
fn untouched_patch_verifies() {
    // The patch appends one export and its new name through the real writer;
    // the stock tables stay a prefix and the stock entries and data stay exact.
    let stock_bytes = stock();
    let stock_path = write_temp("vf-appended-stock", &stock_bytes);
    let mut session = PatchSession::open(&stock_path).unwrap();
    let none = session.ensure_name_with_flags("None", NAME_FLAGS);
    let object_name = session.ensure_name_with_flags("Mat2", NAME_FLAGS);
    let entry = RawExport {
        class_index: -2,
        super_index: 0,
        outer: 0,
        object_name: (object_name, 0),
        archetype: 0,
        object_flags: 0,
        serial_size: 0,
        serial_offset: 0,
        component_map: Vec::new(),
        export_flags: 0,
        gen_net_obj_count: Vec::new(),
        package_guid: [0; 4],
    };
    let mut data = Vec::new();
    Builder::i32s(&mut data, &[-1, none, 0]);
    session.add_export(entry, data);
    let patched = session.finish().unwrap();
    let _ = std::fs::remove_file(stock_path);

    let report = run(
        "vf-untouched",
        &stock_bytes,
        &patched,
        &[],
        &texture_expect("Texture2D"),
    );
    assert!(report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7, "{:?}", report.lines);
}

#[test]
fn changed_untouched_export_fails() {
    let mut texture = vec![0xCD; 16];
    texture[3] ^= 0xFF;
    let patched = package(None, &texture, 1, b"TAIL");
    let report = run("vf-changed", &stock(), &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 3 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn reordered_name_table_fails() {
    let patched = package(Some("Zeta"), &[0xCD; 16], 1, b"TAIL");
    let report = run("vf-reorder", &stock(), &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 2 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn dangling_object_ref_fails() {
    // Ref 99 is past the two exports and no import.
    let patched = package(None, &[0xCD; 16], 99, b"TAIL");
    let report = run("vf-dangling", &stock(), &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 5 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn ref_to_wrong_class_fails() {
    let bytes = stock();
    let wrong = run(
        "vf-wrong-class",
        &bytes,
        &bytes,
        &[2],
        &texture_expect("Material"),
    );
    assert!(failure(&wrong).starts_with("check 5 "), "{:?}", wrong.lines);
    let right = run(
        "vf-right-class",
        &bytes,
        &bytes,
        &[2],
        &texture_expect("Texture2D"),
    );
    assert!(right.ok, "{:?}", right.lines);
}

#[test]
fn lost_native_tail_fails() {
    // The Material export keeps its property list but loses the bytes after it.
    let patched = package(None, &[0xCD; 16], 1, b"");
    let report = run("vf-tail", &stock(), &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 4 "),
        "{:?}",
        report.lines
    );
}

/// A Material export whose `Values` array is `raw` (an `ArrayProperty` body).
fn array_package(raw: &[i32]) -> Vec<u8> {
    let mut b = Builder::default();
    let texture_class = b.import("Engine", "Class", 0, "Texture2D");
    let material_class = b.import("Engine", "Class", 0, "Material");
    b.export(
        texture_class,
        0,
        "Diffuse",
        [&[0; 4][..], &[0xCD; 16]].concat(),
    );
    let mut mat = Vec::new();
    Builder::i32s(&mut mat, &[0]); // NetIndex
    b.tag(&mut mat, "Values", "ArrayProperty", raw.len() as i32 * 4);
    Builder::i32s(&mut mat, raw);
    b.none(&mut mat);
    b.export(material_class, 0, "Mat", mat);
    b.build()
}

/// Stock plus one export "Extra" (ref 3) of Texture2D, appended through the
/// real writer (which keeps stock offsets), whose data is an empty property
/// list followed by `tail`.
fn with_new_export(tail: &[u8]) -> (Vec<u8>, Vec<u8>) {
    with_new_export_class(tail, -1)
}

fn with_new_export_class(tail: &[u8], class_index: i32) -> (Vec<u8>, Vec<u8>) {
    let stock_bytes = stock();
    let mut session = PatchSession::open(write_temp("vf-new-stock", &stock_bytes)).unwrap();
    let none = session.ensure_name_with_flags("None", NAME_FLAGS);
    let name = session.ensure_name_with_flags("Extra", NAME_FLAGS);
    let entry = RawExport {
        class_index,
        super_index: 0,
        outer: 0,
        object_name: (name, 0),
        archetype: 0,
        object_flags: 0,
        serial_size: 0,
        serial_offset: 0,
        component_map: Vec::new(),
        export_flags: 0,
        gen_net_obj_count: Vec::new(),
        package_guid: [0; 4],
    };
    let mut data = Vec::new();
    Builder::i32s(&mut data, &[-1, none, 0]);
    data.extend_from_slice(tail);
    session.add_export(entry, data);
    (stock_bytes, session.finish().unwrap())
}

#[test]
fn appended_import_with_dangling_outer_fails() {
    let patched = package_plus(None, &[0xCD; 16], 1, b"TAIL", |b| {
        b.import("Engine", "Class", 99, "Orphan");
    });
    let report = run("vf-import", &stock(), &patched, &[], &[]);
    assert!(
        failure(&report).starts_with("check 2 ") && failure(&report).contains("outer 99"),
        "{:?}",
        report.lines
    );
}

#[test]
fn new_export_with_expected_tail_verifies() {
    let (stock_bytes, patched) = with_new_export(b"ABCD");
    let expect = [Expect {
        export: 3,
        class: None,
        tail_bytes: Some(4),
    }];
    let report = run("vf-tail-ok", &stock_bytes, &patched, &[], &expect);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn new_export_with_unexpected_tail_fails() {
    let (stock_bytes, patched) = with_new_export(b"ABCD");
    let report = run("vf-tail-bad", &stock_bytes, &patched, &[], &[]);
    assert!(
        failure(&report).starts_with("check 4 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn tail_bytes_on_a_stock_export_fails() {
    let bytes = stock();
    let expect = [Expect {
        export: 2,
        class: None,
        tail_bytes: Some(4),
    }];
    let report = run("vf-tail-stock", &bytes, &bytes, &[2], &expect);
    assert!(
        failure(&report).starts_with("check 5 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn touched_new_export_number_is_accepted() {
    let (stock_bytes, patched) = with_new_export(b"");
    let report = run("vf-touch-new", &stock_bytes, &patched, &[3], &[]);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn unchanged_four_byte_array_is_not_checked() {
    // Two floats read as refs 0x3F800000 and 0x40000000 would be out of range.
    let bytes = array_package(&[2, 0x3F80_0000, 0x4000_0000]);
    let report = run("vf-array-same", &bytes, &bytes, &[2], &[]);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn changed_ref_array_is_checked() {
    let stock_bytes = array_package(&[2, 0x3F80_0000, 0x4000_0000]);
    let patched = array_package(&[1, 99]);
    let report = run("vf-array-changed", &stock_bytes, &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 5 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn expect_for_missing_export_fails() {
    let bytes = stock();
    let expect = [Expect {
        export: 9,
        class: None,
        tail_bytes: None,
    }];
    let report = run("vf-expect-missing", &bytes, &bytes, &[2], &expect);
    assert!(
        failure(&report).starts_with("check 5 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn set_properties_output_verifies() {
    // The real set-properties path: inserting `Count` appends two names.
    let stock_bytes = stock();
    let mut session = PatchSession::open(write_temp("vf-sp-stock", &stock_bytes)).unwrap();
    let target = PropertyTarget {
        export: 2,
        name: "Count".into(),
        array_index: 0,
    };
    set_property(&mut session, &target, &PropertyEdit::Int(7)).unwrap();
    let patched = session.finish().unwrap();
    let report = run("vf-sp", &stock_bytes, &patched, &[2], &[]);
    assert!(report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7, "{:?}", report.lines);
    assert!(
        report.lines.iter().all(|l| l.contains(": ok,")),
        "{:?}",
        report.lines
    );
}

#[test]
fn tail_bytes_found_on_second_expect_for_same_export() {
    let (stock_bytes, patched) = with_new_export(b"ABCD");
    let expect = [
        Expect {
            export: 3,
            class: None,
            tail_bytes: None,
        },
        Expect {
            export: 3,
            class: None,
            tail_bytes: Some(4),
        },
    ];
    let report = run("vf-tail-second", &stock_bytes, &patched, &[], &expect);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn new_export_with_dangling_class_fails() {
    let (stock_bytes, patched) = with_new_export_class(b"", -99);
    let report = run("vf-class-dangling", &stock_bytes, &patched, &[], &[]);
    assert!(
        failure(&report).starts_with("check 2 ") && failure(&report).contains("class -99"),
        "{:?}",
        report.lines
    );
}

/// One IntProperty tag named `name` with size -1 and array index 0: its value
/// would run backwards, so the strict reader must end the list unclosed.
fn negative_size_tag(name: i32, int_type: i32) -> Vec<u8> {
    let mut data = Vec::new();
    Builder::i32s(&mut data, &[name, 0, int_type, 0, -1, 0]);
    data
}

#[test]
fn negative_tag_size_does_not_reparse_or_panic() {
    // The strict reader refuses the unclosed list; a closed list still reads.
    let names = ["None", "Bad", "IntProperty"].map(|n| NameEntry {
        name: n.to_string(),
        flags: 0,
    });
    assert!(parse_tagged_properties_strict(&negative_size_tag(1, 2), 0, &names).is_none());
    assert!(parse_tagged_properties_strict(&[0u8; 8], 0, &names).is_some());

    // A patched new export holding that tag fails check 6 and does not panic.
    let stock_bytes = stock();
    let mut session = PatchSession::open(write_temp("vf-negsize-stock", &stock_bytes)).unwrap();
    let bad = session.ensure_name_with_flags("Bad", NAME_FLAGS);
    let int_type = session.ensure_name_with_flags("IntProperty", NAME_FLAGS);
    let name = session.ensure_name_with_flags("Negative", NAME_FLAGS);
    let entry = RawExport {
        class_index: -1,
        super_index: 0,
        outer: 0,
        object_name: (name, 0),
        archetype: 0,
        object_flags: 0,
        serial_size: 0,
        serial_offset: 0,
        component_map: Vec::new(),
        export_flags: 0,
        gen_net_obj_count: Vec::new(),
        package_guid: [0; 4],
    };
    let tag = negative_size_tag(bad, int_type);
    session.add_export(entry, [&(-1i32).to_le_bytes()[..], &tag].concat());
    let patched = session.finish().unwrap();
    let report = run("vf-negsize", &stock_bytes, &patched, &[], &[]);
    assert!(!report.ok, "{:?}", report.lines);
    assert!(
        report.lines.iter().any(|l| l.contains("does not reparse")),
        "{:?}",
        report.lines
    );
}
