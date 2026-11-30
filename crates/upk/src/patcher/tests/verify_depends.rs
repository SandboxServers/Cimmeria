//! Tests for check 7 of `verify` (the depends table) on fixture packages, and
//! for `depends_lists` on raw spans.

use super::fixtures::{write_temp, Builder, NAME_FLAGS};
use crate::patcher::depends::DependsTable;
use crate::patcher::raw_tables::RawExport;
use crate::patcher::verify::{verify, VerifyReport};
use crate::patcher::verify_depends::depends_lists;
use crate::patcher::PatchSession;
use crate::Package;

/// A Texture2D export (ref 1) and a Material export (ref 2) whose `Diffuse` is
/// ref 1; the Material's depends list is `material_depends`.
fn pair_package(material_depends: &[i32]) -> Vec<u8> {
    let mut b = Builder::default();
    let texture_class = b.import("Engine", "Class", 0, "Texture2D");
    let material_class = b.import("Engine", "Class", 0, "Material");
    b.export(texture_class, 0, "Diffuse", vec![0xCD; 16]);
    let mut mat = Vec::new();
    b.object_prop(&mut mat, "Diffuse", 1);
    b.none(&mut mat);
    mat.extend_from_slice(b"TAIL");
    b.export(material_class, 0, "Mat", mat);
    b.depends.insert(1, material_depends.to_vec());
    b.build()
}

/// Verifies `patched` against `stock` through temp files, with no touched
/// exports and no expectations.
fn run(tag: &str, stock: &[u8], patched: &[u8]) -> VerifyReport {
    let stock_path = write_temp(&format!("{tag}-stock"), stock);
    let patched_path = write_temp(&format!("{tag}-patched"), patched);
    let report = verify(
        &Package::open(&stock_path).unwrap(),
        &Package::open(&patched_path).unwrap(),
        &[],
        &[],
    )
    .unwrap();
    let _ = (
        std::fs::remove_file(stock_path),
        std::fs::remove_file(patched_path),
    );
    report
}

/// The depends span of `lists`, as the writer lays it out.
fn span(lists: &[&[i32]]) -> Vec<u8> {
    let table = DependsTable {
        lists: lists.iter().map(|l| l.to_vec()).collect(),
    };
    let mut out = Vec::new();
    table.write(&mut out);
    out
}

#[test]
fn appended_lists_and_added_refs_verify() {
    // The patch appends export 3 and adds refs to the stock list of export 2
    // and to the new list of export 3.
    let stock_bytes = pair_package(&[1]);
    let stock_path = write_temp("vd-appended-stock", &stock_bytes);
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
    session.add_depends(2, 3).unwrap();
    session.add_depends(3, -1).unwrap();
    let patched = session.finish().unwrap();
    let _ = std::fs::remove_file(stock_path);

    let report = run("vd-appended", &stock_bytes, &patched);
    assert!(report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7, "{:?}", report.lines);
    let last = &report.lines[6];
    assert!(last.starts_with("check 7 depends: ok,"), "{last}");
    assert!(last.contains("1 extended by 1 refs"), "{last}");
    assert!(last.contains("1 new with 1 refs"), "{last}");
}

#[test]
fn replaced_stock_ref_fails_at_check_7() {
    // Same span length, so checks 1-6 pass; the stock ref 1 became -1.
    let stock_bytes = pair_package(&[1]);
    let patched = pair_package(&[-1]);
    let report = run("vd-replaced", &stock_bytes, &patched);
    assert!(!report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7, "{:?}", report.lines);
    let last = &report.lines[6];
    assert!(last.starts_with("check 7 depends: FAILED"), "{last}");
    assert!(last.contains("list 2"), "{last}");
}

#[test]
fn unchanged_table_passes() {
    let s = span(&[&[], &[1, 3]]);
    assert!(depends_lists(&s, 2, &s, 2, 1).is_ok());
}

#[test]
fn dropped_stock_ref_fails() {
    let stock = span(&[&[], &[1, 3]]);
    let patched = span(&[&[], &[1]]);
    let err = depends_lists(&stock, 2, &patched, 2, 1).unwrap_err();
    assert!(err.contains("list 2 does not start"), "{err}");
}

#[test]
fn list_count_not_export_count_fails() {
    // Two lists for three exports runs past the table; four lists for three
    // exports leaves bytes over.
    let two = span(&[&[], &[]]);
    let err = depends_lists(&two, 2, &two, 3, 0).unwrap_err();
    assert!(err.starts_with("patched depends table"), "{err}");
    let four = span(&[&[], &[], &[], &[]]);
    let err = depends_lists(&two, 2, &four, 3, 0).unwrap_err();
    assert!(err.starts_with("patched depends table"), "{err}");
}

#[test]
fn fewer_patched_exports_than_stock_fails() {
    let stock = span(&[&[], &[]]);
    let patched = span(&[&[]]);
    let err = depends_lists(&stock, 2, &patched, 1, 0).unwrap_err();
    assert!(err.contains("patched has 1 exports, stock has 2"), "{err}");
}

#[test]
fn added_ref_out_of_range_fails() {
    // Two stock exports; the patch has three exports and one import, so the
    // only legal added refs are 1..=3 and -1.
    let stock = span(&[&[], &[]]);
    for bad in [4, 0, -2] {
        let patched = span(&[&[], &[], &[bad]]);
        let err = depends_lists(&stock, 2, &patched, 3, 1).unwrap_err();
        assert!(err.contains("out of range"), "{bad}: {err}");
    }
}

#[test]
fn repeated_added_ref_fails() {
    let stock = span(&[&[1]]);
    let patched = span(&[&[1, 1]]);
    let err = depends_lists(&stock, 1, &patched, 1, 0).unwrap_err();
    assert!(err.contains("twice"), "{err}");
}

#[test]
fn unparseable_stock_span_must_stay_byte_equal() {
    // A negative count is not list form; the patched span may only match it.
    let stock = (-1i32).to_le_bytes();
    let ok = depends_lists(&stock, 1, &stock, 1, 0).unwrap();
    assert!(ok.contains("byte-equal"), "{ok}");
    let changed = 0i32.to_le_bytes();
    assert!(depends_lists(&stock, 1, &changed, 1, 0).is_err());
}

#[test]
fn unparseable_stock_span_with_added_exports_fails() {
    // Three bytes are not list form. Same span with one export added must fail:
    // no list was appended, so the table is no longer one list per export.
    let span = [1u8, 2, 3];
    let err = depends_lists(&span, 2, &span, 3, 0).unwrap_err();
    assert!(err.contains("exports were added"), "{err}");
    assert!(depends_lists(&span, 2, &span, 2, 0).is_ok());
}
