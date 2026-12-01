//! `verify` accepts a touched Level whose actor list gained new exports, and
//! still refuses every other change to a Level tail (NM-K18-FU14).

use super::fixtures::{clone_actors, source_package, target_package, write_temp};
use super::verify::run;
use crate::patcher::host_splice::splice_level_actors;
use crate::patcher::verify::Expect;
use crate::patcher::{PatchSession, Placement};

/// The cloned component carries a 4-byte native tail (its LODData count).
fn component_tail() -> Vec<Expect> {
    vec![Expect {
        export: 4,
        class: None,
        tail_bytes: Some(4),
    }]
}

/// The target package with the source actor cloned into its level (ref 1).
fn cloned_into_level(tag: &str) -> Vec<u8> {
    let src = PatchSession::open(write_temp(&format!("{tag}-src"), &source_package())).unwrap();
    let mut target =
        PatchSession::open(write_temp(&format!("{tag}-dst"), &target_package())).unwrap();
    clone_actors(&mut target, &src, &[2], Placement::Offset([0.0; 3])).unwrap();
    target.finish().unwrap()
}

#[test]
fn level_actor_list_splice_verifies() {
    let stock = target_package();
    let patched = cloned_into_level("vl-ok");
    let report = run("vl-ok", &stock, &patched, &[1], &component_tail());
    assert!(report.ok, "{:?}", report.lines);
    assert!(
        report
            .lines
            .iter()
            .any(|l| l.contains("Level 1 actor list 1 -> 2")),
        "{:?}",
        report.lines
    );
}

#[test]
fn level_tail_after_the_list_must_match_stock() {
    let stock = target_package();
    let mut patched = cloned_into_level("vl-tail");
    // The fixture level ends in "TAIL"; change it wherever it appears.
    let mut changed = 0;
    for i in 0..patched.len().saturating_sub(3) {
        if &patched[i..i + 4] == b"TAIL" {
            patched[i + 3] = b'X';
            changed += 1;
        }
    }
    assert!(changed > 0);
    let report = run("vl-tail", &stock, &patched, &[1], &component_tail());
    assert!(!report.ok, "{:?}", report.lines);
    assert!(
        report.lines.last().unwrap().contains("check 4"),
        "{:?}",
        report.lines
    );
}

#[test]
fn level_actor_list_may_not_gain_a_stock_export() {
    let stock = target_package();
    let mut session = PatchSession::open(write_temp("vl-stock-src", &stock)).unwrap();
    // Ref 2 is the stock Trigger, not a new export.
    splice_level_actors(&mut session, 0, &[2]).unwrap();
    let patched = session.finish().unwrap();
    let report = run("vl-stock", &stock, &patched, &[1], &[]);
    assert!(!report.ok, "{:?}", report.lines);
    assert!(
        report.lines.last().unwrap().contains("check 4"),
        "{:?}",
        report.lines
    );
}
