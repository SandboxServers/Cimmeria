//! Tests for `export_create`: new exports and subtree clones in packages that
//! have no `Level`. Synthetic packages only; nothing here touches a real client file.

use super::fixtures::{write_temp, Builder};
use crate::patcher::export_create::{
    apply_spec, clone_subtree, create_export, ExportBody, NewExport,
};
use crate::patcher::property_write::PropertyEdit;
use crate::patcher::struct_write::FieldEdit;
use crate::patcher::verify::{verify, Expect, VerifyReport};
use crate::patcher::PatchSession;
use crate::Package;

fn open(tag: &str, bytes: &[u8]) -> PatchSession {
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

fn reopen(tag: &str, bytes: &[u8]) -> PatchSession {
    open(tag, bytes)
}

fn int_field(name: &str, v: i32) -> FieldEdit {
    FieldEdit {
        name: name.into(),
        array_index: 0,
        value: PropertyEdit::Int(v),
    }
}

fn node(name: &str, class: &str, outer: i32, body: ExportBody) -> NewExport {
    NewExport {
        name: name.into(),
        class: class.into(),
        class_package: "Engine".into(),
        outer,
        archetype: 0,
        object_flags: 0,
        body,
        depends: Vec::new(),
        depends_parent: None,
    }
}

/// [1] Root (Sequence), [2] Comp (StaticMeshComponent, outer 1, 4 zero tail
/// bytes). No Level anywhere.
fn plain_package() -> Vec<u8> {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let smc = b.import("Core", "Class", 0, "StaticMeshComponent");
    let mut root = vec![0, 0, 0, 0];
    b.none(&mut root);
    b.export(seq, 0, "Root", root);
    let mut comp = Vec::new();
    Builder::i32s(&mut comp, &[0, 99]);
    b.none(&mut comp);
    comp.extend_from_slice(&[0; 4]);
    b.export(smc, 1, "Comp", comp);
    b.build()
}

/// [1] Root, [2] Seq (outer 1, ParentSequence -> 1, plus `Mat` -> an Engine
/// import when `with_import`), [3] Leaf (outer 2, ParentSequence -> 2).
fn tree_package(with_import: bool) -> Vec<u8> {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mat = with_import.then(|| {
        let pkg = b.import("Core", "Package", 0, "Engine");
        b.import("Engine", "Material", pkg, "M1")
    });
    let mut root = vec![0, 0, 0, 0];
    b.none(&mut root);
    b.export(seq, 0, "Root", root);
    let mut d = vec![0, 0, 0, 0];
    b.object_prop(&mut d, "ParentSequence", 1);
    if let Some(m) = mat {
        b.object_prop(&mut d, "Mat", m);
    }
    b.none(&mut d);
    b.export(seq, 1, "Seq", d);
    let mut d = vec![0, 0, 0, 0];
    b.object_prop(&mut d, "ParentSequence", 2);
    b.none(&mut d);
    b.export(seq, 2, "Leaf", d);
    b.build()
}

fn word(data: &[u8], at: usize) -> i32 {
    i32::from_le_bytes(data[at..at + 4].try_into().unwrap())
}

fn run_verify(
    tag: &str,
    stock: &[u8],
    patched: &[u8],
    touched: &[i32],
    expect: &[Expect],
) -> VerifyReport {
    let a = write_temp(&format!("{tag}-stock"), stock);
    let b = write_temp(&format!("{tag}-patched"), patched);
    let report = verify(
        &Package::open(&a).unwrap(),
        &Package::open(&b).unwrap(),
        touched,
        expect,
    )
    .unwrap();
    let _ = (std::fs::remove_file(a), std::fs::remove_file(b));
    report
}

#[test]
fn create_export_in_package_without_level() {
    let stock = plain_package();
    let mut s = open("ec-create", &stock);
    let spec = node(
        "Node",
        "Material",
        1,
        ExportBody::Properties(vec![int_field("Count", 5)]),
    );
    let r = create_export(&mut s, &spec).unwrap();
    assert_eq!(r, 3);
    let patched = s.finish().unwrap();
    let p = Package::open(write_temp("ec-create-out", &patched)).unwrap();
    assert_eq!(p.exports.len(), 3);
    assert_eq!(p.export_class_name(&p.exports[2]), "Material");
    let expect = [Expect {
        export: 3,
        class: Some("Material".into()),
        tail_bytes: None,
    }];
    let report = run_verify("ec-create", &stock, &patched, &[3], &expect);
    assert!(report.ok, "{:?}", report.lines);
}

#[test]
fn class_import_is_appended_once() {
    let mut s = open("ec-once", &plain_package());
    let before = s.imports.len();
    let body = || ExportBody::Properties(vec![int_field("Count", 1)]);
    create_export(&mut s, &node("A", "Material", 1, body())).unwrap();
    // Core.Package "Engine" and Core.Class "Material".
    assert_eq!(s.imports.len(), before + 2);
    create_export(&mut s, &node("B", "Material", 1, body())).unwrap();
    assert_eq!(s.imports.len(), before + 2);
}

#[test]
fn clone_subtree_same_package_remaps_internal_refs() {
    let bytes = tree_package(false);
    let mut target = open("ec-tree-t", &bytes);
    let source = open("ec-tree-s", &bytes);
    let refs = clone_subtree(&mut target, &source, 2, 1, Some("SeqCopy")).unwrap();
    assert_eq!(refs, vec![4, 5]);
    let out = target.finish().unwrap();
    let s = reopen("ec-tree-out", &out);
    let root = s.export_data(3).unwrap();
    let leaf = s.export_data(4).unwrap();
    // Root's ref to its old outer maps to the new outer; the leaf's ref to the
    // old root follows the clone, not the original.
    assert_eq!(word(root, 28), 1);
    assert_eq!(word(leaf, 28), 4);
    assert_eq!(s.raw_export(3).unwrap().outer, 1);
    assert_eq!(s.raw_export(4).unwrap().outer, 4);
    let name = s.package.export_full_path(&s.package.exports[3]);
    assert!(name.contains("SeqCopy"), "{name}");
}

#[test]
fn clone_subtree_from_donor_package_adds_imports() {
    let mut target = open("ec-donor-t", &tree_package(false));
    let source_bytes = tree_package(true);
    let source = open("ec-donor-s", &source_bytes);
    let before = target.imports.len();
    clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    assert!(target.imports.len() > before);
    let out = target.finish().unwrap();
    let s = reopen("ec-donor-out", &out);
    let r = word(s.export_data(3).unwrap(), 56);
    assert!(r < 0, "Mat should be an import ref, got {r}");
    let sp = Package::open(write_temp("ec-donor-src", &source_bytes)).unwrap();
    let src_ref = word(&sp.read_export_data(&sp.exports[1]).unwrap(), 56);
    assert_eq!(
        s.package.resolve_object_path(r),
        sp.resolve_object_path(src_ref)
    );
}

#[test]
fn new_node_wired_into_parent_children() {
    let stock = plain_package();
    let mut s = open("ec-wire", &stock);
    let spec = r#"[{"name":"Node","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Count","value":{"Int":3}}]}}]"#;
    let edits = r#"[{"export":1,"name":"Children","value":{"ObjectArrayAppend":["@Node"]}}]"#;
    let made = apply_spec(&mut s, spec, Some(edits), |_| {}).unwrap();
    assert_eq!(made.created, vec![("Node".to_string(), 3)]);
    assert_eq!(made.touched, vec![1, 3]);
    let out = s.finish().unwrap();
    let r = reopen("ec-wire-out", &out);
    let parent = r.export_data(0).unwrap();
    // NetIndex, then the Children tag (24 bytes), then count 1 and the new ref.
    assert_eq!(word(parent, 28), 1);
    assert_eq!(word(parent, 32), 3);
}

#[test]
fn socket_appended_to_sockets_keeps_mesh_tail() {
    let stock = plain_package();
    let before = reopen("ec-sock-before", &stock)
        .export_data(1)
        .unwrap()
        .to_vec();
    let mut s = open("ec-sock", &stock);
    let spec = r#"[{"name":"Socket0","class":"StaticMeshSocket","class_package":"Engine","outer":2,
        "body":{"Properties":[{"name":"Tag","value":{"Int":1}}]}}]"#;
    let edits = r#"[{"export":2,"name":"Sockets","value":{"ObjectArrayAppend":["@Socket0"]}}]"#;
    apply_spec(&mut s, spec, Some(edits), |_| {}).unwrap();
    let out = s.finish().unwrap();
    let after = reopen("ec-sock-out", &out).export_data(1).unwrap().to_vec();
    // The Sockets tag and its 8-byte value go in before the terminator; the
    // 4-byte native tail after the terminator is untouched.
    assert_eq!(after.len(), before.len() + 24 + 8);
    assert_eq!(after[after.len() - 4..], before[before.len() - 4..]);
    assert_eq!(word(&after, 32), 1);
    assert_eq!(word(&after, 36), 3);
}

#[test]
fn class_with_uncopyable_tail_is_refused() {
    let mut b = Builder::default();
    let class = b.import("Engine", "Class", 0, "Decoy");
    let mut d = vec![0, 0, 0, 0];
    b.none(&mut d);
    d.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8, 9]);
    b.export(class, 0, "Odd", d);
    let mut s = open("ec-tail", &b.build());
    let spec = node("Copy", "Decoy", 0, ExportBody::CloneOf { export: 1 });
    let err = create_export(&mut s, &spec).unwrap_err().to_string();
    assert!(err.contains("post-property"), "{err}");
    assert_eq!(s.export_count(), 1);
}

#[test]
fn cli_runs_verify_and_fails_on_dangling_ref() {
    // The CLI arm is apply_spec, finish, then verify with the touched refs and
    // expectations: run that sequence on a spec whose Object ref is out of range.
    let stock = plain_package();
    let mut s = open("ec-dangle", &stock);
    let spec = r#"[{"name":"Bad","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Target","value":{"Object":999}}]}}]"#;
    let made = apply_spec(&mut s, spec, None, |_| {}).unwrap();
    let out = s.finish().unwrap();
    let report = run_verify("ec-dangle", &stock, &out, &made.touched, &made.expect);
    assert!(!report.ok, "{:?}", report.lines);
    assert!(
        report.lines.last().unwrap().starts_with("check 5 "),
        "{:?}",
        report.lines
    );
}

#[test]
fn new_export_depends_and_parent_list_are_written() {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut root = vec![0, 0, 0, 0];
    b.none(&mut root);
    b.export(seq, 0, "Root", root.clone());
    b.export(seq, 1, "Child", root);
    b.depends.insert(1, vec![-1]);
    let mut s = open("ec-deps", &b.build());
    let mut spec = node(
        "Node",
        "Material",
        1,
        ExportBody::Properties(vec![int_field("Count", 1)]),
    );
    spec.depends = vec![1];
    spec.depends_parent = Some(2);
    assert_eq!(create_export(&mut s, &spec).unwrap(), 3);
    let out = s.finish().unwrap();
    let r = reopen("ec-deps-out", &out);
    assert_eq!(r.depends_list(3).unwrap(), vec![1]);
    assert_eq!(r.depends_list(2).unwrap(), vec![-1, 3]);
}
