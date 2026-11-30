//! Tests that `verify` check 5 walks the refs inside a struct array's elements
//! and still reads a ref-list array as refs. Packages are built in code; the
//! stock and patched packages differ only in the touched Material's array.

use super::fixtures::Builder;
use super::verify::run;
use crate::patcher::verify::{Expect, VerifyReport};

/// A Material export whose `Anims` is a struct array with one element per
/// `refs` entry. Each element is a tagged list holding `Anim` = that ref, then
/// `None`. Export 1 is a Texture2D, export 2 the Material.
fn struct_array_package(refs: &[i32]) -> Vec<u8> {
    let mut b = Builder::default();
    let texture_class = b.import("Engine", "Class", 0, "Texture2D");
    let material_class = b.import("Engine", "Class", 0, "Material");
    b.export(
        texture_class,
        0,
        "Diffuse",
        [&[0; 4][..], &[0xCD; 16]].concat(),
    );
    let mut body = Vec::new();
    Builder::i32s(&mut body, &[refs.len() as i32]);
    for r in refs {
        b.object_prop(&mut body, "Anim", *r);
        b.none(&mut body);
    }
    let mut mat = Vec::new();
    Builder::i32s(&mut mat, &[0]); // NetIndex
    b.tag(&mut mat, "Anims", "ArrayProperty", body.len() as i32);
    mat.extend_from_slice(&body);
    b.none(&mut mat);
    b.export(material_class, 0, "Mat", mat);
    b.build()
}

/// A Material export whose `Refs` is a ref-list array: `raw` is the count
/// then the refs, as `array_package` in `verify.rs` builds it.
fn ref_list_package(raw: &[i32]) -> Vec<u8> {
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
    b.tag(&mut mat, "Refs", "ArrayProperty", raw.len() as i32 * 4);
    Builder::i32s(&mut mat, raw);
    b.none(&mut mat);
    b.export(material_class, 0, "Mat", mat);
    b.build()
}

/// The last line of a failing report: the check that stopped it.
fn failure(report: &VerifyReport) -> &str {
    assert!(!report.ok, "expected a failure: {:?}", report.lines);
    report.lines.last().unwrap()
}

#[test]
fn struct_array_element_ref_out_of_range_fails() {
    let stock = struct_array_package(&[1]);
    let patched = struct_array_package(&[9999]);
    let report = run("vr-range", &stock, &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 5 ") && failure(&report).contains("out of range"),
        "{:?}",
        report.lines
    );
}

#[test]
fn struct_array_element_ref_of_the_wrong_class_fails() {
    // Element ref 1 is a Texture2D; the expectation says Material.
    let stock = struct_array_package(&[2]);
    let patched = struct_array_package(&[1]);
    let expect = [Expect {
        export: 1,
        class: Some("Material".into()),
        tail_bytes: None,
    }];
    let report = run("vr-class", &stock, &patched, &[2], &expect);
    assert!(
        failure(&report).starts_with("check 5 ")
            && failure(&report).contains("a Texture2D, expected Material"),
        "{:?}",
        report.lines
    );
}

#[test]
fn struct_array_element_refs_resolve() {
    let stock = struct_array_package(&[1]);
    let patched = struct_array_package(&[1, 1]);
    let expect = [Expect {
        export: 1,
        class: Some("Texture2D".into()),
        tail_bytes: None,
    }];
    let report = run("vr-resolve", &stock, &patched, &[2], &expect);
    assert!(report.ok, "{:?}", report.lines);
    let check5 = report
        .lines
        .iter()
        .find(|l| l.starts_with("check 5 "))
        .unwrap();
    assert!(check5.contains("2 object refs"), "{check5}");
}

#[test]
fn ref_list_array_is_still_read_as_refs() {
    // Count 2 then refs 1 and 9999: the ref-list rule still applies.
    let stock = ref_list_package(&[2, 1, 1]);
    let patched = ref_list_package(&[2, 1, 9999]);
    let report = run("vr-reflist", &stock, &patched, &[2], &[]);
    assert!(
        failure(&report).starts_with("check 5 ") && failure(&report).contains("9999"),
        "{:?}",
        report.lines
    );
}
