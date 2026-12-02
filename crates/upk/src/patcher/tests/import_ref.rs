//! Tests for `PropertyEdit::Import`: an object in another package written as a
//! property value, on synthetic packages (no client files).

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{write_temp, Builder};
use crate::patcher::import_ref::ImportRef;
use crate::patcher::property_write::{
    list_start, parse_edits, set_property, walk, PropertyEdit, PropertyTarget,
};
use crate::patcher::struct_write::FieldEdit;
use crate::patcher::PatchSession;
use crate::Package;

/// `Straegis-VFX.Str-TitanHeart` of class `Engine.ParticleSystem`.
fn import_ref() -> ImportRef {
    ImportRef {
        package: "Straegis-VFX".into(),
        class_package: "Engine".into(),
        class: "ParticleSystem".into(),
        name: "Str-TitanHeart".into(),
    }
}

/// Export 1 = `Target`, empty. With `with_imports`, the package and object
/// imports already exist (import refs -2 and -3).
fn base_package(with_imports: bool) -> Vec<u8> {
    let mut b = Builder::default();
    let class = b.import("Core", "Class", 0, "Thing");
    if with_imports {
        let pkg = b.import("Core", "Package", 0, "Straegis-VFX");
        b.import("Engine", "ParticleSystem", pkg, "Str-TitanHeart");
    }
    let mut t = vec![0; 4];
    b.none(&mut t);
    b.export(class, 0, "Target", t);
    b.mark_client_loaded();
    b.build()
}

fn session(tag: &str, with_imports: bool) -> PatchSession {
    PatchSession::open(write_temp(tag, &base_package(with_imports))).unwrap()
}

fn target(name: &str) -> PropertyTarget {
    PropertyTarget {
        export: 1,
        name: name.into(),
        array_index: 0,
    }
}

/// The ObjectProperty value `name` on export `index` (0-based).
fn object_value(s: &PatchSession, index: usize, name: &str) -> i32 {
    let data = s.export_data(index).unwrap();
    let (tags, _) = walk(s, data, list_start(s, index).unwrap()).unwrap();
    let tag = tags.iter().find(|t| t.name == name).unwrap();
    LittleEndian::read_i32(&data[tag.value.clone()])
}

#[test]
fn import_value_appends_the_package_and_object_once() {
    let mut s = session("ir-once", false);
    let before = s.imports.len();
    let edit = PropertyEdit::Import(import_ref());
    set_property(&mut s, &target("PS1"), &edit).unwrap();
    set_property(&mut s, &target("PS2"), &edit).unwrap();
    assert_eq!(s.imports.len(), before + 2);
    let r = object_value(&s, 0, "PS1");
    assert_eq!(object_value(&s, 0, "PS2"), r);
    assert_eq!(r, -(before as i32 + 2));
    let out = write_temp("ir-once-out", &s.finish().unwrap());
    let pkg = Package::open(&out).unwrap();
    assert_eq!(pkg.resolve_object_path(r), "Straegis-VFX.Str-TitanHeart");
    let obj = &pkg.imports[(-r - 1) as usize];
    assert_eq!(obj.class_package, "Engine");
    assert_eq!(obj.class_name, "ParticleSystem");
    let parent = &pkg.imports[(-obj.package_index - 1) as usize];
    assert_eq!(parent.class_package, "Core");
    assert_eq!(parent.class_name, "Package");
    assert_eq!(parent.package_index, 0);
}

#[test]
fn import_value_reuses_an_existing_import() {
    let mut s = session("ir-reuse", true);
    let before = s.imports.len();
    set_property(&mut s, &target("PS"), &PropertyEdit::Import(import_ref())).unwrap();
    assert_eq!(s.imports.len(), before);
    assert_eq!(object_value(&s, 0, "PS"), -3);
}

#[test]
fn import_value_inside_a_struct_array_element() {
    let mut s = session("ir-struct", false);
    let before = s.imports.len();
    let field = FieldEdit {
        name: "ParticleSystem".into(),
        array_index: 0,
        value: PropertyEdit::Import(import_ref()),
    };
    let edit = PropertyEdit::StructArrayAppend {
        struct_name: "Emitter".into(),
        base: None,
        elements: vec![vec![field]],
    };
    set_property(&mut s, &target("Emitters"), &edit).unwrap();
    assert_eq!(s.imports.len(), before + 2);
    let r = -(before as i32 + 2);
    let data = s.export_data(0).unwrap();
    let (tags, _) = walk(&s, data, list_start(&s, 0).unwrap()).unwrap();
    let emitters = tags.iter().find(|t| t.name == "Emitters").unwrap();
    assert!(data[emitters.value.clone()]
        .windows(4)
        .any(|w| w == r.to_le_bytes()));
}

#[test]
fn import_value_refuses_a_dotted_or_empty_field() {
    let mut s = session("ir-refuse", false);
    let before = s.export_data(0).unwrap().to_vec();
    let dotted = ImportRef {
        name: "A.B".into(),
        ..import_ref()
    };
    let err = set_property(&mut s, &target("PS"), &PropertyEdit::Import(dotted)).unwrap_err();
    assert!(format!("{err}").contains("name"));
    assert_eq!(s.export_data(0).unwrap(), before.as_slice());
    let empty = ImportRef {
        package: String::new(),
        ..import_ref()
    };
    let err = set_property(&mut s, &target("PS"), &PropertyEdit::Import(empty)).unwrap_err();
    assert!(format!("{err}").contains("package"));
    assert_eq!(s.export_data(0).unwrap(), before.as_slice());
}

#[test]
fn import_value_parses_from_an_edit_list() {
    let ok = r#"[{"export":1,"name":"PS","value":{"Import":{"package":"Straegis-VFX","class_package":"Engine","class":"ParticleSystem","name":"Str-TitanHeart"}}}]"#;
    assert_eq!(parse_edits(ok).unwrap().len(), 1);
    let extra = r#"[{"export":1,"name":"PS","value":{"Import":{"package":"S","class_package":"Engine","class":"P","name":"N","group":"X"}}}]"#;
    assert!(parse_edits(extra).is_err());
}
