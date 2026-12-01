//! `clone-subtree --map`: refs to a sibling outside the subtree are redirected
//! to an existing target export, or refused. Synthetic packages only.

use super::fixtures::{temp_path, write_temp, Builder};
use crate::patcher::export_create::{clone_subtree, clone_subtree_mapped};
use crate::patcher::property_write::{list_start, walk};
use crate::patcher::subtree_verified::{clone_subtree_verified, SubtreeRequest};
use crate::patcher::PatchSession;

/// [1] Parent (Sequence), [2] Branch (outer 1, `Children` = one element whose
/// `Anim` points at 3), [3] Leaf (outer 1: a sibling, outside Branch's subtree).
fn package() -> Vec<u8> {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut parent = vec![0, 0, 0, 0];
    b.none(&mut parent);
    b.export(seq, 0, "Parent", parent);
    let mut branch = vec![0, 0, 0, 0];
    let mut element = Vec::new();
    b.object_prop(&mut element, "Anim", 3);
    b.none(&mut element);
    b.struct_array_prop(&mut branch, "Children", &[element]);
    b.none(&mut branch);
    b.export(seq, 1, "Branch", branch);
    let mut leaf = vec![0, 0, 0, 0];
    b.none(&mut leaf);
    b.export(seq, 1, "Leaf", leaf);
    b.build()
}

fn open(tag: &str) -> PatchSession {
    PatchSession::open(write_temp(tag, &package())).unwrap()
}

fn err_of(map: &[(i32, i32)], tag: &str) -> String {
    let mut target = open(&format!("{tag}-t"));
    let source = open(&format!("{tag}-s"));
    clone_subtree_mapped(&mut target, &source, 2, 1, None, map)
        .unwrap_err()
        .to_string()
}

#[test]
fn mapped_children_ref_reaches_the_target_export() {
    let mut target = open("sm-a-t");
    let source = open("sm-a-s");
    let refs = clone_subtree_mapped(&mut target, &source, 2, 1, None, &[(3, 3)]).unwrap();
    assert_eq!(refs, vec![4]);
    let out = target.finish().unwrap();
    let r = PatchSession::open(write_temp("sm-a-out", &out)).unwrap();
    let data = r.export_data(3).unwrap();
    let (tags, _) = walk(&r, data, list_start(&r, 3).unwrap()).unwrap();
    let tag = tags.iter().find(|t| t.name == "Children").unwrap();
    let value = &data[tag.value.clone()];
    // The element ends with the 4-byte Anim value and the 8-byte None name.
    let at = value.len() - 12;
    assert_eq!(i32::from_le_bytes(value[at..at + 4].try_into().unwrap()), 3);
}

#[test]
fn unmapped_sibling_ref_is_refused() {
    let mut target = open("sm-b-t");
    let source = open("sm-b-s");
    let e = clone_subtree(&mut target, &source, 2, 1, None).unwrap_err();
    assert!(e.to_string().contains("which is not being cloned"), "{e}");
}

#[test]
fn bad_map_pairs_are_refused_with_their_own_message() {
    let cases: [(&[(i32, i32)], &str); 4] = [
        (&[(2, 1)], "both cloned and mapped"),
        (&[(1, 1)], "both cloned and mapped"),
        (&[(9, 1)], "out of range"),
        (&[(3, 3), (3, 2)], "mapped twice"),
    ];
    for (n, (map, want)) in cases.iter().enumerate() {
        let e = err_of(map, &format!("sm-c{n}"));
        assert!(e.contains(want), "{map:?}: {e}");
    }
}

#[test]
fn verified_run_with_map_writes_an_ok_output() {
    let input = write_temp("sm-d-in", &package());
    let output = temp_path("sm-d-out");
    let (i, o) = (input.to_str().unwrap(), output.to_str().unwrap());
    let req = SubtreeRequest {
        root: 2,
        outer: 1,
        rename: None,
        depends_parent: Some(1),
        map: &[(3, 3)],
    };
    let (_, report) = clone_subtree_verified(i, i, o, &req, |_| {}).unwrap();
    assert!(report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7);
    let _ = std::fs::remove_file(&output);
}

/// Check 5 must not read a new export's `TargetWeight` float array as refs: 1.0f
/// (0x3F800000) has the bytes of a one-element ref list.
#[test]
fn verify_check_5_skips_a_cloned_float_array() {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut parent = vec![0, 0, 0, 0];
    b.none(&mut parent);
    b.export(seq, 0, "Parent", parent);
    let mut blend = vec![0, 0, 0, 0];
    b.object_array_prop(&mut blend, "TargetWeight", &[1.0f32.to_bits() as i32]);
    b.none(&mut blend);
    b.export(seq, 1, "Blend", blend);
    let input = write_temp("sm-e-in", &b.build());
    let output = temp_path("sm-e-out");
    let (i, o) = (input.to_str().unwrap(), output.to_str().unwrap());
    let req = SubtreeRequest {
        root: 2,
        outer: 1,
        rename: None,
        depends_parent: Some(1),
        map: &[],
    };
    let (_, report) = clone_subtree_verified(i, i, o, &req, |_| {}).unwrap();
    assert!(report.ok, "{:?}", report.lines);
    let _ = std::fs::remove_file(&output);
}
