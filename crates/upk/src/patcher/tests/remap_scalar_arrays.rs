//! The remapper copies named scalar arrays (`TargetWeight`) through a clone and
//! still refuses an unnamed or malformed number array.

use super::fixtures::{write_temp, Builder};
use crate::patcher::export_create::clone_subtree;
use crate::patcher::property_write::{list_start, walk};
use crate::patcher::PatchSession;

/// [1] Parent (Sequence), [2] Root (outer 1) holding `prop` as a float array
/// with `extra` stray bytes after the floats, [3] Child (outer 2).
fn package(prop: &str, floats: &[f32], extra: usize) -> Vec<u8> {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut parent = vec![0, 0, 0, 0];
    b.none(&mut parent);
    b.export(seq, 0, "Parent", parent);
    let mut root = vec![0, 0, 0, 0];
    let n = floats.len() as i32;
    b.tag(&mut root, prop, "ArrayProperty", 4 + 4 * n + extra as i32);
    Builder::i32s(&mut root, &[n]);
    for f in floats {
        root.extend_from_slice(&f.to_le_bytes());
    }
    root.extend(std::iter::repeat_n(0u8, extra));
    b.none(&mut root);
    b.export(seq, 1, "Root", root);
    let mut child = vec![0, 0, 0, 0];
    b.none(&mut child);
    b.export(seq, 2, "Child", child);
    b.build()
}

fn open(tag: &str, bytes: &[u8]) -> PatchSession {
    PatchSession::open(write_temp(tag, bytes)).unwrap()
}

/// The raw value bytes (count first) of tag `name` in export `index` (0-based).
fn tag_value(s: &PatchSession, index: usize, name: &str) -> Vec<u8> {
    let data = s.export_data(index).unwrap();
    let start = list_start(s, index).unwrap();
    let (tags, _) = walk(s, data, start).unwrap();
    let tag = tags.iter().find(|t| t.name == name).unwrap();
    data[tag.value.clone()].to_vec()
}

#[test]
fn target_weight_passes_through_a_clone() {
    let bytes = package("TargetWeight", &[1.0], 0);
    let source = open("rs-a-src", &bytes);
    let mut target = open("rs-a-tgt", &bytes);
    let refs = clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    assert_eq!(refs.len(), 2);
    let out = target.finish().unwrap();
    let reopened = PatchSession::open(write_temp("rs-a-out", &out)).unwrap();
    let cloned = (refs[0] - 1) as usize;
    let want = tag_value(&source, 1, "TargetWeight");
    assert_eq!(want.len(), 8);
    assert_eq!(tag_value(&reopened, cloned, "TargetWeight"), want);
}

#[test]
fn stray_byte_in_target_weight_is_refused() {
    let bytes = package("TargetWeight", &[1.0, 0.5], 1);
    let source = open("rs-b-src", &bytes);
    let mut target = open("rs-b-tgt", &bytes);
    let err = clone_subtree(&mut target, &source, 2, 1, None).unwrap_err();
    assert!(
        err.to_string()
            .contains("TargetWeight is not 4 bytes per element"),
        "{err}"
    );
}

#[test]
fn unnamed_number_array_is_still_refused() {
    let bytes = package("Weights", &[1.0], 0);
    let source = open("rs-c-src", &bytes);
    let mut target = open("rs-c-tgt", &bytes);
    let err = clone_subtree(&mut target, &source, 2, 1, None).unwrap_err();
    assert!(
        err.to_string().contains("cannot remap property Weights"),
        "{err}"
    );
}
