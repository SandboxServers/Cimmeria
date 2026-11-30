//! Depends-table parse, write and rewrite (U23, ops O14 and O15).

use super::fixtures::{write_temp, Builder};
use crate::patcher::depends::DependsTable;
use crate::patcher::PatchSession;
use crate::Package;

/// Three exports; export 2 (1-based) lists [1, 3]; one import (ref -1).
fn real_depends() -> Vec<u8> {
    let mut b = Builder::default();
    b.import("Core", "Package", 0, "Dep");
    b.export(0, 0, "First", vec![1, 2, 3, 4]);
    b.export(0, 0, "Second", vec![5, 6, 7, 8]);
    b.export(0, 0, "Third", vec![9, 9, 9, 9]);
    b.depends.insert(1, vec![1, 3]);
    b.build()
}

fn depends_bytes(bytes: &[u8]) -> (Vec<u8>, usize) {
    let path = write_temp("dep-read", bytes);
    let pkg = Package::open(&path).unwrap();
    let h = &pkg.header;
    let span = bytes[h.depends_offset as usize..h.total_header_size as usize].to_vec();
    let n = pkg.exports.len();
    let _ = std::fs::remove_file(path);
    (span, n)
}

fn tables(bytes: &[u8]) -> Vec<Vec<i32>> {
    let (span, n) = depends_bytes(bytes);
    DependsTable::parse(&span, n).unwrap().lists
}

fn session(bytes: &[u8]) -> PatchSession {
    PatchSession::open(write_temp("dep-in", bytes)).unwrap()
}

fn add_one(s: &mut PatchSession) -> i32 {
    let entry = s.raw_export(0).unwrap().clone();
    s.add_export(entry, vec![0; 4])
}

#[test]
fn stock_lists_parse_and_write_byte_equal() {
    let (span, n) = depends_bytes(&real_depends());
    let table = DependsTable::parse(&span, n).unwrap();
    assert_eq!(table.lists, vec![vec![], vec![1, 3], vec![]]);
    let mut out = Vec::new();
    table.write(&mut out);
    assert_eq!(out, span);
}

#[test]
fn malformed_depends_table_is_refused() {
    let le = |v: &[i32]| v.iter().flat_map(|x| x.to_le_bytes()).collect::<Vec<u8>>();
    assert!(
        DependsTable::parse(&le(&[-1]), 1).is_err(),
        "negative count"
    );
    assert!(
        DependsTable::parse(&le(&[2, 7]), 1).is_err(),
        "list past the end"
    );
    assert!(
        DependsTable::parse(&le(&[0, 0]), 1).is_err(),
        "leftover bytes"
    );
    assert!(DependsTable::parse(&le(&[0]), 2).is_err(), "too few lists");
}

#[test]
fn new_export_with_real_depends_gets_an_empty_list() {
    let input = real_depends();
    let (stock, _) = depends_bytes(&input);
    let mut s = session(&input);
    assert_eq!(add_one(&mut s), 4);
    let out = s.finish().unwrap();
    let (span, n) = depends_bytes(&out);
    assert_eq!(n, 4);
    assert_eq!(span, [stock, vec![0; 4]].concat());
}

#[test]
fn add_depends_writes_parent_and_new_lists() {
    let input = real_depends();
    let mut s = session(&input);
    let new = add_one(&mut s);
    s.add_depends(2, new).unwrap();
    s.add_depends(new, 1).unwrap();
    s.add_depends(new, -1).unwrap();
    assert_eq!(s.depends_list(2).unwrap(), vec![1, 3, 4]);
    assert_eq!(s.depends_list(new).unwrap(), vec![1, -1]);
    let lists = tables(&s.finish().unwrap());
    assert_eq!(
        lists,
        vec![vec![], vec![1, 3, 4], vec![], vec![1, -1]],
        "untouched lists stay as they were"
    );
}

#[test]
fn add_depends_duplicate_is_a_no_op_and_out_of_range_is_refused() {
    let input = real_depends();
    let mut s = session(&input);
    s.add_depends(2, 1).unwrap();
    assert_eq!(s.depends_list(2).unwrap(), vec![1, 3]);
    assert!(s.add_depends(0, 1).is_err(), "owner 0");
    assert!(s.add_depends(4, 1).is_err(), "owner past the end");
    assert!(s.add_depends(1, 0).is_err(), "dep 0");
    assert!(s.add_depends(1, 4).is_err(), "dep past the exports");
    assert!(s.add_depends(1, -2).is_err(), "dep past the imports");
    // A duplicate and refusals queue nothing: output equals the stock bytes.
    let (stock, _) = depends_bytes(&input);
    assert_eq!(depends_bytes(&s.finish().unwrap()).0, stock);
}

#[test]
fn all_empty_table_appends_empty_lists() {
    let mut b = Builder::default();
    b.export(0, 0, "A", vec![1; 4]);
    b.export(0, 0, "B", vec![2; 4]);
    let input = b.build();
    let (stock, _) = depends_bytes(&input);
    assert_eq!(stock.len(), 8);
    let mut s = session(&input);
    add_one(&mut s);
    add_one(&mut s);
    let (span, n) = depends_bytes(&s.finish().unwrap());
    assert_eq!(n, 4);
    assert_eq!(span, [stock, vec![0; 8]].concat());
}
