//! Tests for `export_create`: new exports and subtree clones in packages that
//! have no `Level`. Synthetic packages only; nothing here touches a real client file.

use super::fixtures::{temp_path, write_temp, Builder};
use crate::patcher::export_create::{
    apply_spec, clone_subtree, create_export, create_verified, ExportBody, NewExport,
};
use crate::patcher::property_write::{list_start, walk, PropertyEdit};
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
    tree_with(with_import, |_, _| {}, &[])
}

/// [`tree_package`] with `seq_props` writing extra properties into Seq and
/// `depends` (0-based export index, list) set on the Builder.
fn tree_with(
    with_import: bool,
    seq_props: impl FnOnce(&mut Builder, &mut Vec<u8>),
    depends: &[(usize, Vec<i32>)],
) -> Vec<u8> {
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
    seq_props(&mut b, &mut d);
    b.none(&mut d);
    b.export(seq, 1, "Seq", d);
    let mut d = vec![0, 0, 0, 0];
    b.object_prop(&mut d, "ParentSequence", 2);
    b.none(&mut d);
    b.export(seq, 2, "Leaf", d);
    for (index, list) in depends {
        b.depends.insert(*index, list.clone());
    }
    b.build()
}

/// The raw value bytes (count first for an array) of tag `name` in export
/// `index` (0-based).
fn tag_value(s: &PatchSession, index: usize, name: &str) -> Vec<u8> {
    let data = s.export_data(index).unwrap();
    let start = list_start(s, index).unwrap();
    let (tags, _) = walk(s, data, start).unwrap();
    let tag = tags.iter().find(|t| t.name == name).unwrap();
    data[tag.value.clone()].to_vec()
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
    assert_eq!(made.expect.len(), 1);
    assert_eq!(made.expect[0].class.as_deref(), Some("Material"));
    assert_eq!(made.expect[0].tail_bytes, None);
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
fn create_verified_refuses_dangling_ref_and_writes_nothing() {
    let input = write_temp("ec-cv-in", &plain_package());
    let output = temp_path("ec-cv-out");
    let partial = format!("{}.partial", output.display());
    let (input, output_s) = (input.to_str().unwrap(), output.to_str().unwrap());
    let bad = r#"[{"name":"Bad","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Target","value":{"Object":999}}]}}]"#;
    let report = create_verified(input, output_s, bad, None, |_| {}).unwrap();
    assert!(!report.ok, "{:?}", report.lines);
    assert!(
        report.lines.last().unwrap().starts_with("check 5 "),
        "{:?}",
        report.lines
    );
    assert!(!output.exists());
    assert!(!std::path::Path::new(&partial).exists());
    let good = r#"[{"name":"Node","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Count","value":{"Int":5}}]}}]"#;
    let report = create_verified(input, output_s, good, None, |_| {}).unwrap();
    assert!(report.ok, "{:?}", report.lines);
    assert!(output.exists());
    assert!(!std::path::Path::new(&partial).exists());
}

#[test]
fn create_verified_refuses_a_partial_scratch_that_is_the_input() {
    // `{output}.partial` names the input: the scratch write must not clobber it.
    let output = temp_path("ec-partial-same");
    let input = format!("{}.partial", output.display());
    let stock = plain_package();
    std::fs::write(&input, &stock).unwrap();
    let good = r#"[{"name":"Node","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Count","value":{"Int":5}}]}}]"#;
    let result = create_verified(&input, output.to_str().unwrap(), good, None, |_| {});
    assert!(result.is_err());
    assert_eq!(std::fs::read(&input).unwrap(), stock);
}

#[test]
fn create_verified_with_missing_input_reports_the_open_error() {
    // Both paths missing: neither canonicalizes, so the input is not "the input".
    let input = temp_path("ec-missing-in");
    let output = temp_path("ec-missing-out");
    let good = r#"[{"name":"Node","class":"Material","class_package":"Engine","outer":1,
        "body":{"Properties":[{"name":"Count","value":{"Int":5}}]}}]"#;
    let err = create_verified(
        input.to_str().unwrap(),
        output.to_str().unwrap(),
        good,
        None,
        |_| {},
    )
    .unwrap_err()
    .to_string();
    assert!(!err.contains("is the input"), "{err}");
}

#[test]
fn clone_of_copies_donor_and_passes_tail_to_expect() {
    let mut s = open("ec-cloneof", &plain_package());
    let spec = r#"[{"name":"Copy","class":"StaticMeshComponent","class_package":"Engine","outer":1,"body":{"CloneOf":{"export":2}}}]"#;
    let made = apply_spec(&mut s, spec, None, |_| {}).unwrap();
    assert_eq!(made.expect.len(), 1);
    assert_eq!(made.expect[0].export, 3);
    assert_eq!(made.expect[0].tail_bytes, Some(4));
    let out = s.finish().unwrap();
    let r = reopen("ec-cloneof-out", &out);
    let d = r.export_data(2).unwrap();
    assert_eq!(word(d, 0), 0);
    assert_eq!(word(d, 4), -1);
    assert_eq!(d[d.len() - 4..], [0u8; 4]);
}

#[test]
fn duplicate_spec_names_are_refused() {
    let mut s = open("ec-dup", &plain_package());
    let spec = r#"[{"name":"A","class":"Material","class_package":"Engine","outer":1,"body":{"Properties":[]}},
        {"name":"A","class":"Material","class_package":"Engine","outer":1,"body":{"Properties":[]}}]"#;
    let err = apply_spec(&mut s, spec, None, |_| {})
        .unwrap_err()
        .to_string();
    assert!(err.contains("already used"), "{err}");
}

#[test]
fn clone_subtree_copies_depends_through_the_map() {
    // Seq (export 2) depends on the Sequence class import; Leaf (export 3)
    // depends on Seq.
    let bytes = tree_with(false, |_, _| {}, &[(1, vec![-1]), (2, vec![2])]);
    let mut target = open("ec-dep-t", &bytes);
    let source = open("ec-dep-s", &bytes);
    clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    let out = target.finish().unwrap();
    let r = reopen("ec-dep-out", &out);
    assert_eq!(r.depends_list(4).unwrap(), vec![-1]);
    assert_eq!(r.depends_list(5).unwrap(), vec![4]);
}

#[test]
fn clone_subtree_remaps_sockets_and_children_object_arrays() {
    let bytes = tree_with(
        false,
        |b, d| {
            b.object_array_prop(d, "Sockets", &[3]);
            b.object_array_prop(d, "Children", &[3]);
        },
        &[],
    );
    let mut target = open("ec-arr-t", &bytes);
    let source = open("ec-arr-s", &bytes);
    clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    let out = target.finish().unwrap();
    let r = reopen("ec-arr-out", &out);
    // The clone is export 4; its arrays hold the cloned leaf, export 5.
    for name in ["Sockets", "Children"] {
        let value = tag_value(&r, 3, name);
        assert_eq!(word(&value, 0), 1, "{name}");
        assert_eq!(word(&value, 4), 5, "{name}");
    }
}

#[test]
fn clone_subtree_keeps_children_struct_array() {
    let bytes = tree_with(
        false,
        |b, d| {
            // One element: a tagged ObjectProperty `Anim` to export 3, then None.
            let mut element = Vec::new();
            b.object_prop(&mut element, "Anim", 3);
            b.none(&mut element);
            b.struct_array_prop(d, "Children", &[element]);
        },
        &[],
    );
    let mut target = open("ec-struct-t", &bytes);
    let source = open("ec-struct-s", &bytes);
    clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    let out = target.finish().unwrap();
    let r = reopen("ec-struct-out", &out);
    let value = tag_value(&r, 3, "Children");
    // The element ends with the 4-byte Anim value and the 8-byte None name.
    let anim = value.len() - 12;
    assert_eq!(word(&value, anim), 5);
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

/// Refusal text of a `CloneOf` of export 2 (Seq) whose `Mat` names export `mat`.
fn refused_clone(tag: &str, mat: i32) -> String {
    let pkg = tree_with(false, |b, d| b.object_prop(d, "Mat", mat), &[]);
    let mut s = open(tag, &pkg);
    let spec = node("Copy", "Sequence", 0, ExportBody::CloneOf { export: 2 });
    let err = create_export(&mut s, &spec).unwrap_err().to_string();
    assert_eq!(s.export_count(), 3);
    err
}

#[test]
fn clone_of_a_donor_that_refers_to_itself_is_refused() {
    let err = refused_clone("ec-self-ref", 2);
    assert!(err.contains("refers to export 2 inside itself"), "{err}");
    assert!(err.contains("use clone_subtree"), "{err}");
}

#[test]
fn clone_of_a_donor_that_refers_to_its_subobject_is_refused() {
    let err = refused_clone("ec-sub-ref", 3);
    assert!(err.contains("refers to export 3 inside itself"), "{err}");
}

#[test]
fn created_properties_export_starts_with_netindex() {
    let input = write_temp("ec-netindex-in", &plain_package());
    let output = temp_path("ec-netindex-out");
    // 0x0001_0000_0000_0000 is RF_LoadForClient, so check 6 walks the export.
    let spec = r#"[{"name":"Node","class":"Material","class_package":"Engine","outer":1,
        "object_flags":281474976710656,
        "body":{"Properties":[{"name":"Count","value":{"Int":5}}]}}]"#;
    let (input, output_s) = (input.to_str().unwrap(), output.to_str().unwrap());
    let report = create_verified(input, output_s, spec, None, |_| {}).unwrap();
    assert!(report.ok, "{:?}", report.lines);
    let out = Package::open(&output).unwrap();
    let data = out.read_export_data(&out.exports[2]).unwrap();
    assert_eq!(data[..4], (-1i32).to_le_bytes());
}

#[test]
fn created_properties_component_or_actor_is_refused() {
    let mut s = open("ec-refuse", &plain_package());
    let props = || ExportBody::Properties(vec![int_field("Count", 1)]);
    let component = node("C", "StaticMeshComponent", 1, props());
    let err = create_export(&mut s, &component).unwrap_err().to_string();
    assert!(
        err.contains("a new component needs its template prefix"),
        "{err}"
    );
    let mut actor = node("A", "Material", 1, props());
    actor.object_flags = 0x0200_0000_0000_0000; // RF_HasStack
    let err = create_export(&mut s, &actor).unwrap_err().to_string();
    assert!(err.contains("a new actor needs a level"), "{err}");
}
