//! Tests that `verify` reads a touched export's properties after its
//! serialization prefix (NetIndex, or TemplateOwnerClass and NetIndex for a
//! `*Component` class), not from offset 0.

use super::fixtures::{write_temp, Builder};
use super::verify::run;
use crate::patcher::property_write::{set_property, PropertyEdit, PropertyTarget};
use crate::patcher::verify::VerifyReport;
use crate::patcher::PatchSession;

/// A stock package with one export `Obj` of class `class` whose data is
/// `prefix` then `None`, with no tags.
fn prefixed_package(class: &str, prefix: &[i32]) -> Vec<u8> {
    let mut b = Builder::default();
    let class_index = b.import("Engine", "Class", 0, class);
    let mut data = Vec::new();
    Builder::i32s(&mut data, prefix);
    b.none(&mut data);
    b.export(class_index, 0, "Obj", data);
    b.build()
}

/// Inserts `Count` = 7 into export 1 through the real writer, then verifies it.
fn insert_count_and_verify(tag: &str, stock: &[u8]) -> VerifyReport {
    let stock_path = write_temp(&format!("{tag}-stock"), stock);
    let mut session = PatchSession::open(stock_path).unwrap();
    let target = PropertyTarget {
        export: 1,
        name: "Count".into(),
        array_index: 0,
    };
    set_property(&mut session, &target, &PropertyEdit::Int(7)).unwrap();
    let patched = session.finish().unwrap();
    run(tag, stock, &patched, &[1], &[])
}

#[test]
fn verify_reads_a_touched_object_after_its_netindex() {
    // NetIndex 1000 is past the name table, so a read from offset 0 fails.
    let stock = prefixed_package("Object", &[1000]);
    let report = insert_count_and_verify("vp-object", &stock);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn verify_reads_a_touched_component_after_its_prefix() {
    // TemplateOwnerClass 0, then NetIndex 1000.
    let stock = prefixed_package("TestComponent", &[0, 1000]);
    let report = insert_count_and_verify("vp-component", &stock);
    assert!(report.ok, "{:?}", report.lines);
}
