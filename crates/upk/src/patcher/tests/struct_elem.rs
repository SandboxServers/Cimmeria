//! `StructArrayElement`: one element of an existing struct array is edited in
//! place, and every other element, tag and the native tail stay byte for byte.

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{write_temp, Builder};
use crate::patcher::property_values::encode_str;
use crate::patcher::property_write::{
    apply_edits, parse_edits, set_property, walk, PropertyEdit, PropertyTarget, Tag,
};
use crate::patcher::struct_write::FieldEdit;
use crate::patcher::PatchSession;

fn field(name: &str, value: PropertyEdit) -> FieldEdit {
    FieldEdit {
        name: name.into(),
        array_index: 0,
        value,
    }
}

fn target(name: &str) -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: name.into(),
        array_index: 0,
    }
}

/// The `BodyParticles` element written by the tests.
fn p_fields() -> Vec<FieldEdit> {
    vec![
        field("BodySlot", PropertyEdit::Str("Systems".into())),
        field("SocketName", PropertyEdit::Str("Heart".into())),
        field("ParticleSystem", PropertyEdit::Object(-1)),
        field("bHidden", PropertyEdit::Bool(false)),
        field("InstanceParameters", PropertyEdit::ObjectArray(vec![])),
    ]
}

/// Edit element `index` of `BodyVisuals`, appending `elements` to its `BodyParticles`.
fn append_particles(index: usize, elements: Vec<Vec<FieldEdit>>) -> PropertyEdit {
    PropertyEdit::StructArrayElement {
        index,
        fields: vec![field(
            "BodyParticles",
            PropertyEdit::StructArrayAppend {
                struct_name: "BodyParticle".into(),
                base: None,
                elements,
            },
        )],
    }
}

fn str_tag(b: &mut Builder, out: &mut Vec<u8>, name: &str, s: &str) {
    let value = encode_str(s).unwrap();
    b.tag(out, name, "StrProperty", value.len() as i32);
    out.extend_from_slice(&value);
}

/// One `BodyParticles` item: `BodySlot`, `SocketName`, `ParticleSystem` 3, None.
fn particle_item(b: &mut Builder) -> Vec<u8> {
    let mut item = Vec::new();
    str_tag(b, &mut item, "BodySlot", "A");
    str_tag(b, &mut item, "SocketName", "S");
    b.object_prop(&mut item, "ParticleSystem", 3);
    b.none(&mut item);
    item
}

/// Export 1 `Body`: its tags start after its 4-byte NetIndex. `BodyVisuals` (two
/// elements), a top-level `BodySockets`, an `Other` int and the 8-byte native tail. Element 0 holds a `BodyParticles`
/// array of one item when `with_particles` is set.
fn body_package(with_particles: bool) -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "BodyComponent");
    let mut e0 = Vec::new();
    b.object_array_prop(&mut e0, "BodySockets", &[5]);
    str_tag(&mut b, &mut e0, "KismetData", "K");
    if with_particles {
        let item = particle_item(&mut b);
        b.struct_array_prop(&mut e0, "BodyParticles", &[item]);
    }
    b.none(&mut e0);
    let mut e1 = Vec::new();
    b.object_array_prop(&mut e1, "BodySockets", &[6]);
    b.none(&mut e1);
    let mut body = vec![31u8, 0, 0, 0];
    b.struct_array_prop(&mut body, "BodyVisuals", &[e0, e1]);
    b.object_array_prop(&mut body, "BodySockets", &[5]);
    b.tag(&mut body, "Other", "IntProperty", 4);
    Builder::i32s(&mut body, &[7]);
    b.none(&mut body);
    body.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);
    b.export(class, 0, "Body", body);
    b.build()
}

/// Opens `bytes` as a patch session over a temp file.
fn open(bytes: &[u8], tag: &str) -> PatchSession {
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

/// Export 1's data and its top-level tags.
fn body(session: &PatchSession) -> (Vec<u8>, Vec<Tag>) {
    let data = session.export_data(0).unwrap().to_vec();
    let (tags, _) = walk(session, &data, 4).unwrap();
    (data, tags)
}

fn find<'a>(tags: &'a [Tag], name: &str) -> &'a Tag {
    tags.iter().find(|t| t.name == name).unwrap()
}

fn names(tags: &[Tag]) -> Vec<&str> {
    tags.iter().map(|t| t.name.as_str()).collect()
}

fn element_tags(session: &PatchSession, elem: &[u8]) -> Vec<Tag> {
    walk(session, elem, 0).unwrap().0
}

/// Byte ranges of the elements of the struct array whose value is `value`.
fn elements(
    session: &PatchSession,
    data: &[u8],
    value: std::ops::Range<usize>,
) -> Vec<std::ops::Range<usize>> {
    let count = LittleEndian::read_i32(&data[value.start..]) as usize;
    let mut pos = value.start + 4;
    (0..count)
        .map(|_| {
            let (_, none) = walk(session, data, pos).unwrap();
            let range = pos..none + 8;
            pos = none + 8;
            range
        })
        .collect()
}

#[test]
fn element_edit_inserts_a_nested_struct_array_and_keeps_the_rest() {
    let stock = open(&body_package(false), "se-stock");
    let (old, old_tags) = body(&stock);
    let mut session = open(&body_package(false), "se-insert");
    let edit = append_particles(0, vec![p_fields()]);
    set_property(&mut session, &target("BodyVisuals"), &edit).unwrap();
    let out = session.finish().unwrap();
    let session = open(&out, "se-insert-out");
    let (data, tags) = body(&session);

    let visuals = find(&tags, "BodyVisuals");
    assert_eq!(LittleEndian::read_i32(&data[visuals.value.start..]), 2);
    assert_eq!(
        LittleEndian::read_i32(&data[visuals.start + 16..]) as usize,
        visuals.value.len()
    );
    let new_el = elements(&session, &data, visuals.value.clone());
    let old_el = elements(&stock, &old, find(&old_tags, "BodyVisuals").value.clone());
    assert_eq!(
        &data[new_el[1].clone()],
        &old[old_el[1].clone()],
        "element 1"
    );

    let (new0, old0) = (&data[new_el[0].clone()], &old[old_el[0].clone()]);
    let keep = old0.len() - 8;
    assert_eq!(&new0[..keep], &old0[..keep], "stock tags, then the insert");
    assert_eq!(&new0[new0.len() - 8..], &old0[keep..], "element None");
    let e0 = element_tags(&session, new0);
    assert_eq!(
        names(&e0),
        vec!["BodySockets", "KismetData", "BodyParticles"]
    );

    let bp = find(&e0, "BodyParticles");
    let v = &new0[bp.value.clone()];
    assert_eq!(LittleEndian::read_i32(v), 1);
    let item = walk(&session, v, 4).unwrap().0;
    assert_eq!(
        names(&item),
        vec![
            "BodySlot",
            "SocketName",
            "ParticleSystem",
            "bHidden",
            "InstanceParameters"
        ]
    );
    assert_eq!(
        &v[item[0].value.clone()],
        encode_str("Systems").unwrap().as_slice()
    );
    assert_eq!(
        &v[item[1].value.clone()],
        encode_str("Heart").unwrap().as_slice()
    );
    assert_eq!(LittleEndian::read_i32(&v[item[2].value.start..]), -1);
    assert_eq!(LittleEndian::read_i32(&v[item[4].value.start..]), 0);

    let (o, n) = (find(&old_tags, "Other"), find(&tags, "Other"));
    assert_eq!(&data[n.start..n.end], &old[o.start..o.end]);
    assert_eq!(&data[data.len() - 8..], &[1, 2, 3, 4, 5, 6, 7, 8]);
}

#[test]
fn element_edit_replaces_a_field_in_place() {
    let stock = open(&body_package(false), "se-replace-stock");
    let (old, old_tags) = body(&stock);
    let mut session = open(&body_package(false), "se-replace");
    let edit = PropertyEdit::StructArrayElement {
        index: 0,
        fields: vec![field("KismetData", PropertyEdit::Str("New".into()))],
    };
    set_property(&mut session, &target("BodyVisuals"), &edit).unwrap();
    let out = session.finish().unwrap();
    let session = open(&out, "se-replace-out");
    let (data, tags) = body(&session);

    let old_el = elements(&stock, &old, find(&old_tags, "BodyVisuals").value.clone());
    let new_el = elements(&session, &data, find(&tags, "BodyVisuals").value.clone());
    let (old0, new0) = (&old[old_el[0].clone()], &data[new_el[0].clone()]);
    let (ok, nk) = {
        let (old_t, new_t) = (element_tags(&stock, old0), element_tags(&session, new0));
        let o = find(&old_t, "KismetData");
        let n = find(&new_t, "KismetData");
        ((o.start, o.end), (n.start, n.end))
    };
    assert_eq!(nk.0, ok.0, "same position");
    assert_eq!(&new0[..nk.0], &old0[..ok.0], "tags before it");
    assert_eq!(
        &new0[nk.0..nk.0 + 16],
        &old0[ok.0..ok.0 + 16],
        "name and type"
    );
    assert_eq!(&new0[nk.1..], &old0[ok.1..], "tags and None after it");
    assert_eq!(
        &new0[nk.0 + 24..nk.1],
        encode_str("New").unwrap().as_slice()
    );
    assert_eq!(
        LittleEndian::read_i32(&new0[nk.0 + 16..]) as usize,
        encode_str("New").unwrap().len()
    );
}

#[test]
fn element_edit_extends_an_existing_nested_array() {
    let stock = open(&body_package(true), "se-extend-stock");
    let (old, old_tags) = body(&stock);
    let mut session = open(&body_package(true), "se-extend");
    let edit = append_particles(0, vec![p_fields(), p_fields()]);
    set_property(&mut session, &target("BodyVisuals"), &edit).unwrap();
    let out = session.finish().unwrap();
    let session = open(&out, "se-extend-out");
    let (data, tags) = body(&session);

    let old_el = elements(&stock, &old, find(&old_tags, "BodyVisuals").value.clone());
    let new_el = elements(&session, &data, find(&tags, "BodyVisuals").value.clone());
    // Tag ranges are relative to the element, so they are shifted to the export.
    let (old_t, new_t) = (
        element_tags(&stock, &old[old_el[0].clone()]),
        element_tags(&session, &data[new_el[0].clone()]),
    );
    let old_r = &find(&old_t, "BodyParticles").value;
    let new_r = &find(&new_t, "BodyParticles").value;
    let old_bp = old_el[0].start + old_r.start..old_el[0].start + old_r.end;
    let new_bp = new_el[0].start + new_r.start..new_el[0].start + new_r.end;
    let (old_v, new_v) = (&old[old_bp], &data[new_bp]);
    assert_eq!(
        LittleEndian::read_i32(new_v),
        3,
        "one stock item and two new"
    );
    let item_len = old_v.len() - 4;
    assert_eq!(
        &new_v[4..4 + item_len],
        &old_v[4..],
        "item 0 is byte-identical"
    );
}

#[test]
fn element_edit_refuses_bad_targets() {
    let mut session = open(&body_package(false), "se-refuse");
    let kismet = |v: PropertyEdit| PropertyEdit::StructArrayElement {
        index: 0,
        fields: vec![field("KismetData", v)],
    };
    let cases: Vec<(&str, PropertyEdit, Vec<&str>)> = vec![
        (
            "BodyVisuals",
            PropertyEdit::StructArrayElement {
                index: 2,
                fields: vec![field("KismetData", PropertyEdit::Str("X".into()))],
            },
            vec!["no element 2"],
        ),
        (
            "Missing",
            kismet(PropertyEdit::Str("X".into())),
            vec!["needs an existing struct array"],
        ),
        (
            "BodySockets",
            kismet(PropertyEdit::Str("X".into())),
            vec!["not a struct array"],
        ),
        (
            "BodyVisuals",
            kismet(PropertyEdit::Int(3)),
            vec!["StrProperty", "IntProperty"],
        ),
    ];
    for (name, edit, wanted) in cases {
        let before = session.export_data(0).unwrap().to_vec();
        let err = set_property(&mut session, &target(name), &edit)
            .unwrap_err()
            .to_string();
        for w in wanted {
            assert!(err.contains(w), "{name}: {err}");
        }
        assert_eq!(session.export_data(0).unwrap(), before.as_slice(), "{name}");
    }
}

#[test]
fn element_edit_round_trips_through_the_edit_list_json() {
    let json = r#"[{"export": 1, "name": "BodyVisuals", "value": {"StructArrayElement": {"index": 0,
        "fields": [{"name": "BodyParticles", "value": {"StructArrayAppend": {"struct_name": "BodyParticle",
        "elements": [[{"name": "BodySlot", "value": {"Str": "Systems"}},
        {"name": "SocketName", "value": {"Str": "Heart"}},
        {"name": "ParticleSystem", "value": {"Object": -1}},
        {"name": "bHidden", "value": {"Bool": false}},
        {"name": "InstanceParameters", "value": {"ObjectArray": []}}]]}}}]}}}]"#;
    let edits = parse_edits(json).unwrap();
    let mut via_json = open(&body_package(false), "se-json");
    apply_edits(&mut via_json, &edits, |_| {}).unwrap();

    let mut direct = open(&body_package(false), "se-direct");
    let edit = append_particles(0, vec![p_fields()]);
    set_property(&mut direct, &target("BodyVisuals"), &edit).unwrap();
    assert_eq!(
        via_json.export_data(0).unwrap(),
        direct.export_data(0).unwrap()
    );
}
