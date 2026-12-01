//! Cloning a lone Kismet object attaches it to its parent sequence, and an
//! uncloned reference reports itself instead of a misleading struct error (NM-K18-FU10).

use byteorder::{ByteOrder, LittleEndian};

use super::fixtures::{rig_package, write_temp};
use crate::patcher::{clone_objects, CloneRequest, PatchSession, Placement};
use crate::Package;

fn session(tag: &str) -> (std::path::PathBuf, PatchSession, PatchSession) {
    let path = write_temp(tag, &rig_package());
    let source = PatchSession::open(&path).unwrap();
    let target = PatchSession::open(&path).unwrap();
    (path, source, target)
}

#[test]
fn lone_seqvar_is_appended_to_its_parent_sequence_objects() {
    let (path, source, mut target) = session("kattach-a");
    // The var's parent (rig, 2) and its ring actor (5) map to themselves.
    let report = clone_objects(
        &mut target,
        &source,
        &CloneRequest {
            roots: &[3],
            mapped: &[(2, 2), (5, 5)],
            placement: Placement::Offset([0.0; 3]),
        },
    )
    .unwrap();
    // 8 exports in the rig package: the clone is ref 9, attached to rig (ref 3).
    assert_eq!(report.sequences_attached, vec![(2, 9)]);

    let out = write_temp("kattach-a-out", &target.finish().unwrap());
    let pkg = Package::open(&out).unwrap();
    let data = pkg.read_export_data(&pkg.exports[2]).unwrap();
    let prop = crate::parse_tagged_properties(&data, 4, &pkg.names)
        .into_iter()
        .find(|p| p.name == "SequenceObjects")
        .unwrap();
    let crate::PropValue::Array(bytes) = prop.value else {
        panic!("SequenceObjects is not an array");
    };
    let refs: Vec<i32> = bytes.chunks(4).map(LittleEndian::read_i32).collect();
    // Count 3, then the original var (4) and event (5), then the clone (9).
    assert_eq!(refs, vec![3, 4, 5, 9]);
    let _ = [path, out].map(std::fs::remove_file);
}

#[test]
fn link_to_an_uncloned_op_keeps_the_not_being_cloned_error() {
    let (path, source, mut target) = session("kattach-b");
    // The event links to the var (3), which is neither cloned nor mapped.
    let err = clone_objects(
        &mut target,
        &source,
        &CloneRequest {
            roots: &[4],
            mapped: &[(2, 2)],
            placement: Placement::Offset([0.0; 3]),
        },
    )
    .unwrap_err()
    .to_string();
    assert!(err.contains("which is not being cloned"), "{err}");
    assert!(!err.contains("is not a tagged struct"), "{err}");
    let _ = std::fs::remove_file(path);
}
