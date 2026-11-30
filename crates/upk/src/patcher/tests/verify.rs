//! Tests for `verify` on fixture packages: a stock package whose Texture2D
//! export (ref 1) is referred to by the Material export's `Diffuse` (ref 2).

use super::fixtures::{write_temp, Builder, NAME_FLAGS};
use crate::patcher::raw_tables::RawExport;
use crate::patcher::verify::{verify, Expect, VerifyReport};
use crate::patcher::PatchSession;
use crate::Package;

/// A package whose Material export holds `Diffuse` = `diffuse` and then `tail`
/// as native data. `lead` is a name put first in the name table, which shifts
/// every name index.
fn package(lead: Option<&str>, texture: &[u8], diffuse: i32, tail: &[u8]) -> Vec<u8> {
    let mut b = Builder::default();
    if let Some(name) = lead {
        b.name(name);
    }
    let texture_class = b.import("Engine", "Class", 0, "Texture2D");
    let material_class = b.import("Engine", "Class", 0, "Material");
    b.export(texture_class, 0, "Diffuse", texture.to_vec());
    let mut mat = Vec::new();
    b.object_prop(&mut mat, "Diffuse", diffuse);
    b.none(&mut mat);
    mat.extend_from_slice(tail);
    b.export(material_class, 0, "Mat", mat);
    b.build()
}

fn stock() -> Vec<u8> {
    package(None, &[0xCD; 16], 1, b"TAIL")
}

/// Verifies `patched` against `stock` through temp files.
fn run(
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
    }]
}

#[test]
fn untouched_patch_verifies() {
    // The patch appends one export through the real writer, reusing the stock
    // names, so the name table, the stock entries and their data all stay exact.
    let stock_bytes = stock();
    let stock_path = write_temp("vf-appended-stock", &stock_bytes);
    let mut session = PatchSession::open(&stock_path).unwrap();
    let none = session.ensure_name_with_flags("None", NAME_FLAGS);
    let object_name = session.ensure_name_with_flags("Mat", NAME_FLAGS);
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
    Builder::i32s(&mut data, &[none, 0]);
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
    assert_eq!(report.lines.len(), 6, "{:?}", report.lines);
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
