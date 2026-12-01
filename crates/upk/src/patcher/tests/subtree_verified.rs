//! `clone-subtree` on synthetic packages: the verified run, the depends wiring,
//! the refusals that must write nothing, and the native tail length.

use std::path::PathBuf;

use super::fixtures::{temp_path, write_temp, Builder};
use crate::patcher::export_create::clone_subtree;
use crate::patcher::subtree_verified::{
    clone_subtree_verified, subtree_order, tail_len, SubtreeRequest,
};
use crate::patcher::PatchSession;

/// [1] Parent (Sequence), [2] Root (outer 1, 8 zero tail bytes), [3] Child (outer 2).
fn tree_package() -> Vec<u8> {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut parent = vec![0, 0, 0, 0];
    b.none(&mut parent);
    b.export(seq, 0, "Parent", parent);
    let mut root = vec![0, 0, 0, 0];
    b.none(&mut root);
    root.extend_from_slice(&[0; 8]);
    b.export(seq, 1, "Root", root);
    let mut child = vec![0, 0, 0, 0];
    b.none(&mut child);
    b.export(seq, 2, "Child", child);
    b.build()
}

fn request(depends_parent: Option<i32>) -> SubtreeRequest<'static> {
    SubtreeRequest {
        root: 2,
        outer: 1,
        rename: None,
        depends_parent,
        map: &[],
    }
}

#[test]
fn clone_subtree_cli_writes_verified_output() {
    let input = write_temp("cs-in", &tree_package());
    let output = temp_path("cs-out");
    let partial = PathBuf::from(format!("{}.partial", output.display()));
    let (i, o) = (input.to_str().unwrap(), output.to_str().unwrap());
    let mut calls = Vec::new();
    let (refs, report) =
        clone_subtree_verified(i, i, o, &request(Some(1)), |l| calls.push(l)).unwrap();
    assert!(report.ok, "{:?}", report.lines);
    assert_eq!(report.lines.len(), 7);
    assert_eq!(refs, vec![4, 5]);
    assert_eq!(calls.len(), 1);
    assert!(calls[0].starts_with("cloned 2 exports: "), "{calls:?}");
    assert!(output.exists());
    assert!(!partial.exists());
    let s = PatchSession::open(&output).unwrap();
    assert_eq!(s.depends_list(1).unwrap().last(), Some(&4));
    let _ = std::fs::remove_file(&output);
}

#[test]
fn subtree_order_matches_clone_refs() {
    let bytes = tree_package();
    let source = PatchSession::open(write_temp("so-src", &bytes)).unwrap();
    let order = subtree_order(&source, 2).unwrap();
    assert_eq!(order, vec![2, 3]);
    let mut target = PatchSession::open(write_temp("so-tgt", &bytes)).unwrap();
    let refs = clone_subtree(&mut target, &source, 2, 1, None).unwrap();
    assert_eq!(refs.len(), order.len());
}

#[test]
fn bad_depends_parent_writes_nothing() {
    let bytes = tree_package();
    let input = write_temp("bd-in", &bytes);
    let output = temp_path("bd-out");
    let partial = PathBuf::from(format!("{}.partial", output.display()));
    let (i, o) = (input.to_str().unwrap(), output.to_str().unwrap());
    // The stock package has 3 exports: 0 and 4 are both outside it.
    for parent in [0, 4] {
        let err = clone_subtree_verified(i, i, o, &request(Some(parent)), |_| {}).unwrap_err();
        assert!(err.to_string().contains("not a stock export"), "{err}");
        assert!(!output.exists());
        assert!(!partial.exists());
    }
    assert_eq!(std::fs::read(&input).unwrap(), bytes);
}

#[test]
fn output_equal_to_input_is_refused() {
    let bytes = tree_package();
    let output = temp_path("eq-out");
    let (o, i) = (
        output.to_str().unwrap().to_string(),
        format!("{}.partial", output.display()),
    );
    std::fs::write(&i, &bytes).unwrap();
    let err = clone_subtree_verified(&i, &i, &o, &request(None), |_| {}).unwrap_err();
    assert!(err.to_string().contains("is the input"), "{err}");
    assert_eq!(std::fs::read(&i).unwrap(), bytes);
    let _ = std::fs::remove_file(&i);
}

#[test]
fn tail_len_matches_source_tail() {
    let mut b = Builder::default();
    let seq = b.import("Core", "Class", 0, "Sequence");
    let mut tailed = vec![0, 0, 0, 0];
    b.none(&mut tailed);
    tailed.extend_from_slice(&[0; 12]);
    b.export(seq, 0, "Tailed", tailed);
    let mut bare = vec![0, 0, 0, 0];
    b.none(&mut bare);
    b.export(seq, 0, "Bare", bare);
    let s = PatchSession::open(write_temp("tl", &b.build())).unwrap();
    assert_eq!(tail_len(&s, 1).unwrap(), 12);
    assert_eq!(tail_len(&s, 2).unwrap(), 0);
}
