//! Tests for the string and object-array property writes (NM-K12), on
//! synthetic Epic-486 packages.

use super::fixtures::{write_temp, Builder};
use crate::patcher::property_values::object_array_refs;
use crate::patcher::property_write::{
    set_property, set_property_reporting, Outcome, PropertyEdit, PropertyTarget,
};
use crate::patcher::PatchSession;
use crate::properties::{parse_tagged_properties, PropValue, TaggedProperty};
use crate::Package;

/// Export 1 (`Socketed`): the tags `body` writes, then `None`, then `tail`
/// (the bytes after `None`, a native tail the writer must keep).
fn package_with(tail: &[u8], body: impl FnOnce(&mut Builder, &mut Vec<u8>)) -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "Thing");
    let mut data = vec![0; 4]; // NetIndex
    body(&mut b, &mut data);
    b.none(&mut data);
    data.extend_from_slice(tail);
    b.export(class, 0, "Socketed", data);
    b.mark_client_loaded();
    b.build()
}

/// A `StrProperty` tag and its value, written by hand.
fn str_prop(b: &mut Builder, out: &mut Vec<u8>, name: &str, text: &str) {
    let mut value = ((text.len() + 1) as i32).to_le_bytes().to_vec();
    value.extend_from_slice(text.as_bytes());
    value.push(0);
    b.tag(out, name, "StrProperty", value.len() as i32);
    out.extend_from_slice(&value);
}

fn socketed(refs: &[i32]) -> Vec<u8> {
    package_with(&[], |b, d| b.object_array_prop(d, "Sockets", refs))
}

fn session_of(tag: &str, bytes: &[u8]) -> PatchSession {
    // Temp files are left: packages read their bytes lazily.
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

fn target(name: &str) -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: name.into(),
        array_index: 0,
    }
}

fn reopen(tag: &str, s: PatchSession) -> Package {
    Package::open(write_temp(tag, &s.finish().unwrap())).unwrap()
}

fn props(p: &Package) -> Vec<TaggedProperty> {
    let data = p.read_export_data(&p.exports[0]).unwrap();
    parse_tagged_properties(&data, 4, &p.names)
}

fn value<'a>(props: &'a [TaggedProperty], name: &str) -> &'a PropValue {
    &props
        .iter()
        .find(|p| p.name == name)
        .unwrap_or_else(|| panic!("no {name} in {props:?}"))
        .value
}

fn refs(v: &PropValue) -> Vec<i32> {
    match v {
        PropValue::Array(bytes) => object_array_refs(bytes).unwrap(),
        other => panic!("not an array: {other:?}"),
    }
}

#[test]
fn str_inserts_and_reparses() {
    let mut s = session_of("pv-str-insert", &package_with(&[], |_, _| {}));
    let edit = PropertyEdit::Str("SGWTitan".into());
    set_property(&mut s, &target("AnimationTreeName"), &edit).unwrap();
    let p = reopen("pv-str-insert-out", s);
    let props = props(&p);
    assert_eq!(props.len(), 1);
    assert!(matches!(
        value(&props, "AnimationTreeName"),
        PropValue::Str(t) if t.as_str() == "SGWTitan"
    ));
}

#[test]
fn str_replaces_existing() {
    let bytes = package_with(&[], |b, d| str_prop(b, d, "AnimationTreeName", "Old"));
    let mut s = session_of("pv-str-replace", &bytes);
    let edit = PropertyEdit::Str("SGWTitanLong".into());
    let outcome = set_property_reporting(&mut s, &target("AnimationTreeName"), &edit).unwrap();
    assert_eq!(outcome, Outcome::Replaced);
    let p = reopen("pv-str-replace-out", s);
    let props = props(&p);
    assert_eq!(props.len(), 1);
    assert!(matches!(
        value(&props, "AnimationTreeName"),
        PropValue::Str(t) if t.as_str() == "SGWTitanLong"
    ));
}

#[test]
fn str_non_ascii_is_an_error() {
    let mut s = session_of("pv-str-ascii", &package_with(&[], |_, _| {}));
    let edit = PropertyEdit::Str("Dé".into());
    assert!(set_property(&mut s, &target("AnimationTreeName"), &edit).is_err());
    // The failed edit wrote nothing.
    let p = reopen("pv-str-ascii-out", s);
    assert!(props(&p).is_empty());
}

#[test]
fn str_embedded_nul_is_an_error() {
    let mut s = session_of("pv-str-nul", &package_with(&[], |_, _| {}));
    let edit = PropertyEdit::Str("a\0b".into());
    assert!(set_property(&mut s, &target("AnimationTreeName"), &edit).is_err());
    // The failed edit wrote nothing.
    let p = reopen("pv-str-nul-out", s);
    assert!(props(&p).is_empty());
}

#[test]
fn object_array_append_keeps_existing() {
    let mut s = session_of("pv-append", &socketed(&[12, -3]));
    let edit = PropertyEdit::ObjectArrayAppend(vec![41]);
    set_property(&mut s, &target("Sockets"), &edit).unwrap();
    let p = reopen("pv-append-out", s);
    assert_eq!(refs(value(&props(&p), "Sockets")), vec![12, -3, 41]);
}

#[test]
fn object_array_replace() {
    let mut s = session_of("pv-replace", &socketed(&[12, -3]));
    let edit = PropertyEdit::ObjectArray(vec![7]);
    set_property(&mut s, &target("Sockets"), &edit).unwrap();
    let p = reopen("pv-replace-out", s);
    assert_eq!(refs(value(&props(&p), "Sockets")), vec![7]);
}

#[test]
fn object_array_on_struct_array_is_an_error() {
    let elements = [vec![1u8; 8], vec![2u8; 8]];
    let bytes = package_with(&[], |b, d| b.struct_array_prop(d, "Sockets", &elements));
    let mut s = session_of("pv-struct-array", &bytes);
    let append = PropertyEdit::ObjectArrayAppend(vec![41]);
    let replace = PropertyEdit::ObjectArray(vec![41]);
    assert!(set_property(&mut s, &target("Sockets"), &append).is_err());
    assert!(set_property(&mut s, &target("Sockets"), &replace).is_err());
}

#[test]
fn native_tail_survives_an_edit() {
    let tail: [u8; 7] = [0xDE, 0xAD, 0xBE, 0xEF, 1, 2, 3];
    let bytes = package_with(&tail, |b, d| b.object_array_prop(d, "Sockets", &[12]));
    let mut s = session_of("pv-tail", &bytes);
    let append = PropertyEdit::ObjectArrayAppend(vec![41]);
    set_property(&mut s, &target("Sockets"), &append).unwrap();
    let name = PropertyEdit::Str("SGWTitan".into());
    set_property(&mut s, &target("AnimationTreeName"), &name).unwrap();
    let p = reopen("pv-tail-out", s);
    let data = p.read_export_data(&p.exports[0]).unwrap();
    assert!(data.ends_with(&tail));
    assert_eq!(refs(value(&props(&p), "Sockets")), vec![12, 41]);
}

#[test]
fn json_edit_list_accepts_the_new_shapes() {
    let json = r#"[{"export": 1, "name": "AnimationTreeName", "value": {"Str": "SGWTitan"}}, {"export": 1, "name": "Sockets", "value": {"ObjectArray": [12, -3]}}, {"export": 1, "name": "Sockets", "value": {"ObjectArrayAppend": [41]}}]"#;
    let edits = crate::patcher::property_write::parse_edits(json).unwrap();
    assert_eq!(edits.len(), 3);
    assert_eq!(edits[0].value, PropertyEdit::Str("SGWTitan".into()));
    assert_eq!(edits[1].value, PropertyEdit::ObjectArray(vec![12, -3]));
    assert_eq!(edits[2].value, PropertyEdit::ObjectArrayAppend(vec![41]));
}
