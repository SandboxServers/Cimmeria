//! SGW `BodyComponent` serializes only `NetIndex` before its tags (no
//! `TemplateOwnerClass`), so its tag list starts at +4 and an edit inside it
//! reads from there (NM-K04-T3).

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{write_temp, Builder};
use crate::patcher::import_ref::ImportRef;
use crate::patcher::layout::{has_template_prefix, props_start};
use crate::patcher::object_clone::Kind;
use crate::patcher::property_write::{set_property, walk, PropertyEdit, PropertyTarget, Tag};
use crate::patcher::struct_write::FieldEdit;
use crate::patcher::PatchSession;

fn field(name: &str, value: PropertyEdit) -> FieldEdit {
    FieldEdit {
        name: name.into(),
        array_index: 0,
        value,
    }
}

/// Export 1 `BodyVisuals`: the element edited by the tests.
fn target() -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: "BodyVisuals".into(),
        array_index: 0,
    }
}

/// One `BodyParticles` item: the five fields of the layout table, with a
/// `ParticleSystem` import that is appended to the package once.
fn particle(socket: &str) -> Vec<FieldEdit> {
    vec![
        field("BodySlot", PropertyEdit::Str("Systems".into())),
        field("SocketName", PropertyEdit::Str(socket.into())),
        field(
            "ParticleSystem",
            PropertyEdit::Import(ImportRef {
                package: "Straegis-VFX".into(),
                class_package: "Engine".into(),
                class: "ParticleSystem".into(),
                name: "Str-TitanHeart".into(),
            }),
        ),
        field("bHidden", PropertyEdit::Bool(false)),
        field("InstanceParameters", PropertyEdit::ObjectArray(vec![])),
    ]
}

/// Export 0 `Body` (`BodyComponent`, no `TemplateOwnerClass`): NetIndex 31, then
/// `BodyVisuals` with one element (`BodySetList`, an empty `BodyParticles`),
/// then None. No native tail.
fn body_component_package() -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "BodyComponent");
    let mut e0 = Vec::new();
    b.object_array_prop(&mut e0, "BodySetList", &[5]);
    b.struct_array_prop(&mut e0, "BodyParticles", &[]);
    b.none(&mut e0);
    let mut body = vec![31u8, 0, 0, 0];
    b.struct_array_prop(&mut body, "BodyVisuals", &[e0]);
    b.none(&mut body);
    b.export(class, 0, "Body", body);
    b.build()
}

/// Export 0 a `BodyComponent` and export 1 a `StaticMeshComponent`, both with
/// an empty tag list.
fn mixed_package() -> Vec<u8> {
    let mut b = Builder::default();
    let body_class = b.import("Core", "Class", 0, "BodyComponent");
    let mesh_class = b.import("Core", "Class", 0, "StaticMeshComponent");
    let mut body = vec![0u8; 4];
    b.none(&mut body);
    let mut mesh = vec![0u8; 8];
    b.none(&mut mesh);
    b.export(body_class, 0, "Body", body);
    b.export(mesh_class, 0, "Mesh", mesh);
    b.build()
}

/// Opens `bytes` as a patch session over a temp file.
fn open(bytes: &[u8], tag: &str) -> PatchSession {
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

fn names(tags: &[Tag]) -> Vec<&str> {
    tags.iter().map(|t| t.name.as_str()).collect()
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
fn template_prefix_follows_the_class_name() {
    let cases = [
        ("StaticMeshComponent", true),
        ("ActorComponent", true),
        ("BodyComponent", false),
        ("bodycomponent", false),
        ("SkeletalMeshSocket", false),
        ("Body", false),
    ];
    for (class, want) in cases {
        assert_eq!(has_template_prefix(class), want, "{class}");
    }
}

#[test]
fn a_body_component_edit_reads_after_the_net_index() {
    let mut session = open(&body_component_package(), "bc-edit");
    let edit = PropertyEdit::StructArrayElement {
        index: 0,
        fields: vec![field(
            "BodyParticles",
            PropertyEdit::StructArrayAppend {
                struct_name: "BodyParticle".into(),
                base: None,
                elements: vec![particle("Heart"), particle("Base")],
            },
        )],
    };
    set_property(&mut session, &target(), &edit).unwrap();
    let out = session.finish().unwrap();

    let session = open(&out, "bc-edit-out");
    let data = session.export_data(0).unwrap().to_vec();
    assert_eq!(&data[..4], &[31, 0, 0, 0], "NetIndex");
    let (tags, none) = walk(&session, &data, 4).unwrap();
    assert_eq!(names(&tags), ["BodyVisuals"]);
    let visuals = &tags[0];
    assert_eq!(
        LittleEndian::read_i32(&data[visuals.start + 16..]) as usize,
        visuals.value.len()
    );
    assert_eq!(none + 8, data.len(), "outer None ends the export, no tail");

    let el = elements(&session, &data, visuals.value.clone());
    assert_eq!(el.len(), 1);
    let e0 = &data[el[0].clone()];
    let (e0_tags, _) = walk(&session, e0, 0).unwrap();
    assert_eq!(names(&e0_tags), ["BodySetList", "BodyParticles"]);

    let parts = e0_tags.iter().find(|t| t.name == "BodyParticles").unwrap();
    assert_eq!(LittleEndian::read_i32(&e0[parts.value.start..]), 2);
    let items = elements(&session, e0, parts.value.clone());
    let mut refs = Vec::new();
    for item in items {
        let (item_tags, _) = walk(&session, e0, item.start).unwrap();
        assert_eq!(
            names(&item_tags),
            [
                "BodySlot",
                "SocketName",
                "ParticleSystem",
                "bHidden",
                "InstanceParameters"
            ]
        );
        let ps = item_tags
            .iter()
            .find(|t| t.name == "ParticleSystem")
            .unwrap();
        refs.push(LittleEndian::read_i32(&e0[ps.value.start..]));
    }
    assert!(refs[0] < 0, "import ref");
    assert_eq!(refs[0], refs[1], "the import is appended once");
}

#[test]
fn body_component_offsets_are_plain_object_offsets() {
    let session = open(&mixed_package(), "bc-offsets");
    let body = &session.package.exports[0];
    let mesh = &session.package.exports[1];
    assert_eq!(props_start(&session.package, body), 4);
    assert_eq!(props_start(&session.package, mesh), 8);
    assert_eq!(Kind::of(&session, 0).unwrap(), Kind::Object);
    assert_eq!(Kind::of(&session, 1).unwrap(), Kind::Component);
}
