//! Tests for struct and struct-array property writes, on synthetic packages
//! whose element fields mirror the NM-K11 donor layouts (`BodyStances`,
//! `BodyParticles`, `KismetData`, `Children`).

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{write_temp, Builder};
use crate::patcher::property_write::{set_property, PropertyEdit, PropertyTarget};
use crate::patcher::struct_write::{DonorElement, FieldEdit};
use crate::patcher::PatchSession;
use crate::Package;

fn f(name: &str, value: PropertyEdit) -> FieldEdit {
    FieldEdit {
        name: name.into(),
        array_index: 0,
        value,
    }
}

fn byte(name: &str, v: u8) -> FieldEdit {
    f(
        name,
        PropertyEdit::Byte {
            enum_name: String::new(),
            value: v.to_string(),
        },
    )
}

/// A `BodyStances` element as K11 read it: AnimationSet ref + four byte enums.
fn stance(b: &mut Builder, set: i32, combat: u8) -> Vec<u8> {
    let mut e = Vec::new();
    b.object_prop(&mut e, "AnimationSet", set);
    for (n, v) in [
        ("Combat", combat),
        ("MeleeDistance", 1),
        ("Weapon", 2),
        ("PadValue", 0),
    ] {
        b.tag(&mut e, n, "ByteProperty", 1);
        e.push(v);
    }
    b.none(&mut e);
    e
}

/// Exports (1-based): 1 = `Target` with `Stances` (one element, set 7);
/// 2 = `Donor` with `Stances` (two elements: set 20/combat 3, set 21/combat 4).
fn package() -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "Thing");
    let mut t = vec![0; 4];
    let e = stance(&mut b, 7, 1);
    b.struct_array_prop(&mut t, "Stances", &[e]);
    b.none(&mut t);
    b.export(class, 0, "Target", t);
    b.mark_client_loaded();
    let mut d = vec![0; 4];
    let (e1, e2) = (stance(&mut b, 20, 3), stance(&mut b, 21, 4));
    b.struct_array_prop(&mut d, "Stances", &[e1, e2]);
    b.none(&mut d);
    b.export(class, 0, "Donor", d);
    b.mark_client_loaded();
    b.build()
}

fn session(tag: &str) -> PatchSession {
    PatchSession::open(write_temp(tag, &package())).unwrap()
}

fn target(name: &str) -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: name.into(),
        array_index: 0,
    }
}

fn append(elements: Vec<Vec<FieldEdit>>, base: Option<DonorElement>) -> PropertyEdit {
    PropertyEdit::StructArrayAppend {
        struct_name: "BodyStance".into(),
        base,
        elements,
    }
}

/// The patched package's export 0 data and its parsed `Stances` elements as
/// (tag size, count, elements) with each element a (name, value bytes) list.
type Element = Vec<(String, Vec<u8>)>;

fn stances_of(tag: &str, s: PatchSession) -> (i32, Vec<Element>) {
    let p = Package::open(write_temp(tag, &s.finish().unwrap())).unwrap();
    let data = p.read_export_data(&p.exports[0]).unwrap();
    let name = |i: usize| {
        p.names[LittleEndian::read_i32(&data[i..]) as usize]
            .name
            .clone()
    };
    assert_eq!(name(4), "Stances");
    let size = LittleEndian::read_i32(&data[20..]);
    let count = LittleEndian::read_i32(&data[28..]);
    let mut pos = 32;
    let mut out = Vec::new();
    for _ in 0..count {
        let mut fields = Vec::new();
        loop {
            let n = name(pos);
            if n == "None" {
                pos += 8;
                break;
            }
            let sz = LittleEndian::read_i32(&data[pos + 16..]) as usize;
            fields.push((n, data[pos + 24..pos + 24 + sz].to_vec()));
            pos += 24 + sz;
        }
        out.push(fields);
    }
    assert_eq!(
        pos,
        28 + size as usize,
        "elements must end where the tag's size says"
    );
    (size, out)
}

fn int(v: &[u8]) -> i32 {
    LittleEndian::read_i32(v)
}

#[test]
fn struct_array_append_two_elements_reparses() {
    let mut s = session("sw-two");
    let els = vec![
        vec![
            f("AnimationSet", PropertyEdit::Object(30)),
            byte("Combat", 5),
        ],
        vec![
            f("AnimationSet", PropertyEdit::Object(31)),
            byte("Combat", 6),
        ],
    ];
    set_property(&mut s, &target("Stances"), &append(els, None)).unwrap();
    let (_, e) = stances_of("sw-two-out", s);
    assert_eq!(e.len(), 3);
    assert_eq!(int(&e[1][0].1), 30);
    assert_eq!(int(&e[2][0].1), 31);
    assert_eq!(e[2][1], ("Combat".to_string(), vec![6]));
}

#[test]
fn append_keeps_existing_elements() {
    let mut s = session("sw-keep");
    let el = vec![vec![f("AnimationSet", PropertyEdit::Object(40))]];
    set_property(&mut s, &target("Stances"), &append(el, None)).unwrap();
    let (_, e) = stances_of("sw-keep-out", s);
    assert_eq!(e.len(), 2);
    assert_eq!(int(&e[0][0].1), 7);
    assert_eq!(e[0].len(), 5);
    assert_eq!(e[1].len(), 1);
}

#[test]
fn donor_element_fields_are_copied_then_overridden() {
    let mut s = session("sw-donor");
    let base = DonorElement {
        export: 2,
        name: "Stances".into(),
        index: 1,
    };
    let el = vec![vec![
        f("AnimationSet", PropertyEdit::Object(99)),
        byte("Extra", 9),
    ]];
    set_property(&mut s, &target("Stances"), &append(el, Some(base))).unwrap();
    let (_, e) = stances_of("sw-donor-out", s);
    let new = &e[1];
    let names: Vec<_> = new.iter().map(|x| x.0.as_str()).collect();
    assert_eq!(
        names,
        [
            "AnimationSet",
            "Combat",
            "MeleeDistance",
            "Weapon",
            "PadValue",
            "Extra"
        ]
    );
    assert_eq!(int(&new[0].1), 99); // overridden
    assert_eq!(new[1].1, vec![4]); // copied from donor element 1, not 0
}

/// [1] `Target` whose `Stances` element 0 has an `Items` ref list [5, 6].
fn items_package() -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "Thing");
    let mut e = Vec::new();
    b.object_array_prop(&mut e, "Items", &[5, 6]);
    b.none(&mut e);
    let mut t = vec![0; 4];
    b.struct_array_prop(&mut t, "Stances", &[e]);
    b.none(&mut t);
    b.export(class, 0, "Target", t);
    b.mark_client_loaded();
    b.build()
}

#[test]
fn append_inside_a_donor_element_with_that_field_is_refused() {
    let mut s = PatchSession::open(write_temp("sw-items-refused", &items_package())).unwrap();
    let base = DonorElement {
        export: 1,
        name: "Stances".into(),
        index: 0,
    };
    let el = vec![vec![f("Items", PropertyEdit::ObjectArrayAppend(vec![9]))]];
    let err = set_property(&mut s, &target("Stances"), &append(el, Some(base)))
        .unwrap_err()
        .to_string();
    assert!(err.contains("would drop the donor's items"), "{err}");
}

#[test]
fn append_inside_an_element_without_that_donor_field_writes_the_items() {
    let mut s = session("sw-items-free");
    let base = DonorElement {
        export: 2,
        name: "Stances".into(),
        index: 1,
    };
    let el = vec![vec![f("Items", PropertyEdit::ObjectArrayAppend(vec![9]))]];
    set_property(&mut s, &target("Stances"), &append(el, Some(base))).unwrap();
    let (_, e) = stances_of("sw-items-free-out", s);
    assert!(e[1].iter().any(|x| x.0 == "Items"));
}

#[test]
fn struct_with_object_ref_field() {
    let mut s = session("sw-ref");
    let edit = PropertyEdit::Struct {
        struct_name: "Holder".into(),
        base: None,
        fields: vec![
            f("Target", PropertyEdit::Object(-3)),
            f("Name", PropertyEdit::Name("Hand".into())),
        ],
    };
    set_property(&mut s, &target("Slot"), &edit).unwrap();
    let p = Package::open(write_temp("sw-ref-out", &s.finish().unwrap())).unwrap();
    let data = p.read_export_data(&p.exports[0]).unwrap();
    let mut pos = 4;
    let mut found = None;
    while pos + 24 <= data.len() {
        let n = LittleEndian::read_i32(&data[pos..]) as usize;
        if p.names[n].name == "None" {
            break;
        }
        let sz = LittleEndian::read_i32(&data[pos + 16..]) as usize;
        if p.names[n].name == "Slot" {
            found = Some(sz);
        }
        pos += 24
            + sz
            + if p.names[LittleEndian::read_i32(&data[pos + 8..]) as usize].name == "StructProperty"
            {
                8
            } else {
                0
            };
    }
    // Two tags (Object 28, Name 32) plus the None terminator.
    assert_eq!(found, Some(28 + 32 + 8));
}

#[test]
fn vector_field_is_raw() {
    let mut s = session("sw-vec");
    let edit = PropertyEdit::Struct {
        struct_name: "Vector".into(),
        base: None,
        fields: vec![
            f("X", PropertyEdit::Float(1.0)),
            f("Y", PropertyEdit::Float(2.0)),
            f("Z", PropertyEdit::Float(3.0)),
        ],
    };
    set_property(&mut s, &target("Pos"), &edit).unwrap();
    let data = s.export_data(0).unwrap().to_vec();
    let tail = &data[data.len() - 8 - 12..data.len() - 8];
    let floats: Vec<f32> = tail.chunks(4).map(LittleEndian::read_f32).collect();
    assert_eq!(floats, [1.0, 2.0, 3.0]);
    // size 12 in the tag, 24-byte tag + 8-byte struct name before the value.
    assert_eq!(
        LittleEndian::read_i32(&data[data.len() - 8 - 12 - 8 - 8..]),
        12
    );
}

#[test]
fn rotator_field_is_raw_ints() {
    let mut s = session("sw-rot");
    let edit = PropertyEdit::Struct {
        struct_name: "Rotator".into(),
        base: None,
        fields: vec![
            f("Pitch", PropertyEdit::Int(16384)),
            f("Yaw", PropertyEdit::Int(-2)),
        ],
    };
    set_property(&mut s, &target("Rot"), &edit).unwrap();
    let data = s.export_data(0).unwrap().to_vec();
    let tail = &data[data.len() - 8 - 12..data.len() - 8];
    let ints: Vec<i32> = tail.chunks(4).map(LittleEndian::read_i32).collect();
    assert_eq!(ints, [16384, -2, 0]);
    assert_eq!(
        LittleEndian::read_i32(&data[data.len() - 8 - 12 - 8 - 8..]),
        12
    );
}

#[test]
fn rotator_rejects_float_field() {
    let mut s = session("sw-rot-f");
    let edit = PropertyEdit::Struct {
        struct_name: "Rotator".into(),
        base: None,
        fields: vec![f("Pitch", PropertyEdit::Float(1.0))],
    };
    let before = s.export_data(0).unwrap().to_vec();
    let err = set_property(&mut s, &target("Rot"), &edit)
        .unwrap_err()
        .to_string();
    assert!(err.contains("Rotator.Pitch"), "{err}");
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
}

#[test]
fn lowercase_vector_is_refused() {
    let mut s = session("sw-vec-lc");
    let edit = PropertyEdit::Struct {
        struct_name: "vector".into(),
        base: None,
        fields: vec![f("X", PropertyEdit::Float(1.0))],
    };
    let before = s.export_data(0).unwrap().to_vec();
    let err = set_property(&mut s, &target("Pos"), &edit)
        .unwrap_err()
        .to_string();
    assert!(err.contains("Vector"), "{err}");
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
    // The append path refuses the same spelling.
    let el = vec![vec![f("X", PropertyEdit::Float(1.0))]];
    let edit = PropertyEdit::StructArrayAppend {
        struct_name: "vector".into(),
        base: None,
        elements: el,
    };
    let err = set_property(&mut s, &target("Stances"), &edit)
        .unwrap_err()
        .to_string();
    assert!(err.contains("Vector"), "{err}");
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
}

#[test]
fn unknown_atomic_struct_is_an_error() {
    let mut s = session("sw-atomic");
    let edit = PropertyEdit::Struct {
        struct_name: "Quat".into(),
        base: None,
        fields: vec![],
    };
    let before = s.export_data(0).unwrap().to_vec();
    let err = set_property(&mut s, &target("Rot"), &edit)
        .unwrap_err()
        .to_string();
    assert!(err.contains("Quat"), "{err}");
    assert_eq!(s.export_data(0).unwrap(), &before[..]);
}

#[test]
fn array_size_tag_matches_bytes() {
    let mut s = session("sw-size");
    let els = vec![vec![f("AnimationSet", PropertyEdit::Object(1))]; 3];
    set_property(&mut s, &target("Stances"), &append(els, None)).unwrap();
    // stances_of asserts the elements end exactly where the tag's size says.
    let (size, e) = stances_of("sw-size-out", s);
    assert_eq!(e.len(), 4);
    assert_eq!(size as usize, 4 + 136 + 3 * (28 + 8)); // count + existing 136 + 3 x (28 + None 8)
}

/// K15-2: elements built with K11's field names and types reparse at K11's
/// byte counts (BodyParticles 163, KismetData 74, Children 180).
#[test]
fn k11_element_layouts_have_the_donor_byte_counts() {
    let s = |v: &str| PropertyEdit::Str(v.into());
    let cases: [(&str, Vec<FieldEdit>, usize); 3] = [
        (
            "BodyParticles",
            vec![
                f("BodySlot", s("Systems")),
                f("SocketName", s("Ground")),
                f("ParticleSystem", PropertyEdit::Object(-6)),
                f("bHidden", PropertyEdit::Bool(false)),
                f("InstanceParameters", PropertyEdit::ObjectArray(vec![])),
            ],
            163,
        ),
        (
            "KismetData",
            vec![
                f("BodySlot", s("Abilities")),
                f("KismetData", PropertyEdit::Object(-27)),
            ],
            74,
        ),
        (
            "Children",
            vec![
                f("Name", PropertyEdit::Name("Child1".into())),
                f("Anim", PropertyEdit::Object(9)),
                f("Weight", PropertyEdit::Float(1.0)),
                f("TotalWeight", PropertyEdit::Float(0.0)),
                f("bMirrorSkeleton", PropertyEdit::Bool(false)),
                f("DrawY", PropertyEdit::Int(0)),
            ],
            180,
        ),
    ];
    for (name, fields, bytes) in cases {
        let mut s = session(&format!("sw-k11-{name}"));
        let edit = PropertyEdit::StructArrayAppend {
            struct_name: name.into(),
            base: None,
            elements: vec![fields],
        };
        set_property(&mut s, &target(name), &edit).unwrap();
        // Reparse the written export: the new array must be the last of the two
        // tags (Stances, then the new one) and nothing may follow its value but None.
        let p = Package::open(write_temp(
            &format!("sw-k11-{name}-out"),
            &s.finish().unwrap(),
        ))
        .unwrap();
        let data = p.read_export_data(&p.exports[0]).unwrap();
        let (props, _) = crate::properties::parse_tagged_properties_with_end(&data, 4, &p.names);
        assert_eq!(props.len(), 2, "{name}");
        assert_eq!(props.last().unwrap().name, name);
        // The new array is the last tag: its size field sits 8 bytes before its
        // value, which is count + element, then the export's None.
        let tag_size = LittleEndian::read_i32(&data[data.len() - 8 - 4 - bytes - 8..]);
        assert_eq!(tag_size as usize, 4 + bytes, "{name}");
    }
}
