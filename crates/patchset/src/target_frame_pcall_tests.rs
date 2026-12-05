//! The committed `018-nm-target-frame-pcall` zip against its sources in the
//! repo.
//!
//! 018 appends `TargetFramePcall.lua` to the stock `UnitFrames.lua` (21867
//! bytes) and starts from the stock file, so a modded one is refused. CI has
//! no stock client, so the delta is decoded against two synthetic sources of
//! the stock length, all `0x00` and all `0x01`: the stock part must come out
//! as a plain copy and every byte the delta stores must be the block's byte at
//! that offset. `real_client_target_frame_pcall`, ignored, applies the zip to a
//! real stock file.
//!
//! An edit to the block without a rebuilt zip fails here. 018 is reserved, not
//! published; a rebuilt zip after publishing must ship under a new id.

use std::path::{Path, PathBuf};

use crate::apply::bspatch;
use crate::debug_area_rings_tests::{entry, recipe};

const ID: &str = "018-nm-target-frame-pcall";
const TARGET: &str = "Working/SGWGame/Content/UI/Core/UnitFrames/UnitFrames.lua";
const STOCK_LEN: usize = 21867;
const STOCK_SHA256: &str = "dcdfdb3400b246f7cf36afbacbb67cb9a395ec9fa2ea1be56c7339a28055f72a";
const RESULT_SHA256: &str = "3b43ca2b90e8c91bb2f6fbb4442e6c1050f0cb5160ded36984a22b7dc09cd65a";

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn block() -> Vec<u8> {
    std::fs::read(repo().join("data/client-patches/018-nm-target-frame-pcall/TargetFramePcall.lua"))
        .unwrap()
}

/// One op, from the stock file only, no alternatives.
#[test]
fn committed_018_patches_only_the_stock_unit_frames_script() {
    let (r, z) = recipe(ID);
    assert_eq!(r.ops.len(), 1, "{r:?}");
    let op = &r.ops[0];
    assert_eq!(op.target, TARGET);
    assert_eq!(op.sources.len(), 1, "{op:?}");
    assert_eq!(op.sources[0].path, TARGET);
    assert_eq!(op.sources[0].sha256, STOCK_SHA256);
    assert!(op.sources[0].output_of.is_none(), "{op:?}");
    assert!(op.alternatives.is_empty(), "{op:?}");
    assert_eq!(op.result_sha256, RESULT_SHA256);
    assert_eq!(z.len(), 2, "the recipe and the one delta");
}

#[test]
fn target_frame_pcall_block_is_ascii_crlf() {
    let block = block();
    assert!(block.is_ascii(), "the block must be ASCII");
    let lf = block.iter().filter(|&&b| b == b'\n').count();
    let crlf = block.windows(2).filter(|w| w == b"\r\n").count();
    assert_eq!(crlf, lf, "the block must use CRLF line endings");
    assert!(lf < 120, "the block is under 120 lines");
}

/// The stock part is copied unchanged and the rest is the committed block.
#[test]
fn committed_018_delta_appends_exactly_the_committed_block() {
    let block = block();
    let (r, mut z) = recipe(ID);
    let delta = entry(&mut z, &r.ops[0].delta);
    let zeros = bspatch(&vec![0u8; STOCK_LEN], &delta).unwrap();
    let ones = bspatch(&vec![1u8; STOCK_LEN], &delta).unwrap();
    assert_eq!(
        zeros.len(),
        STOCK_LEN + block.len(),
        "the delta builds a file of another length: TargetFramePcall.lua changed without a rebuilt 018 zip"
    );
    for i in 0..STOCK_LEN {
        assert!(
            zeros[i] == 0 && ones[i] == 1,
            "output byte {i} is not a plain copy of the stock byte"
        );
    }
    let mut pinned = 0usize;
    for (k, &want) in block.iter().enumerate() {
        let i = STOCK_LEN + k;
        if zeros[i] == ones[i] {
            assert_eq!(
                zeros[i], want,
                "block byte {k} differs from the delta: TargetFramePcall.lua changed without a rebuilt 018 zip"
            );
            pinned += 1;
        }
    }
    // The block repeats stock text, so bsdiff derives about half of it from
    // the source; the other half is pinned here, and `RESULT_SHA256` plus the
    // ignored real-client test cover the whole file.
    assert!(
        pinned * 2 >= block.len(),
        "only {pinned} of {} block bytes are pinned",
        block.len()
    );
}

// Needs the client's stock UnitFrames.lua. Set SGW_STOCK_UNIT_FRAMES to it.
//   cargo test -p cimmeria-patchset real_client_target_frame_pcall -- --ignored --nocapture
#[test]
#[ignore = "needs a stock client's UnitFrames.lua; see the comment"]
fn real_client_target_frame_pcall() {
    let path = std::env::var("SGW_STOCK_UNIT_FRAMES").unwrap();
    let stock = std::fs::read(&path).unwrap_or_else(|e| panic!("{path}: {e}"));
    assert_eq!(
        crate::sha256_hex(&stock),
        STOCK_SHA256,
        "not the stock file"
    );
    let zip = repo().join(format!("data/client-patches/{ID}.zip"));
    let tree = tempfile::tempdir().unwrap();
    let to = tree.path().join(TARGET);
    std::fs::create_dir_all(to.parent().unwrap()).unwrap();
    std::fs::write(&to, &stock).unwrap();
    let report = crate::apply(&zip, tree.path(), &mut |_| {}).unwrap();
    assert_eq!(report.rebuilt, vec![TARGET.to_string()]);
    let rebuilt = std::fs::read(&to).unwrap();
    assert_eq!(crate::sha256_hex(&rebuilt), RESULT_SHA256);
    assert_eq!(&rebuilt[..stock.len()], &stock[..]);
    assert_eq!(&rebuilt[stock.len()..], &block()[..]);
    let again = crate::apply(&zip, tree.path(), &mut |_| {}).unwrap();
    assert_eq!(again.already_current, vec![TARGET.to_string()]);

    // Another file is refused and left alone.
    let mut other = stock.clone();
    other.push(b'\n');
    std::fs::write(&to, &other).unwrap();
    assert!(crate::apply(&zip, tree.path(), &mut |_| {}).is_err());
    assert_eq!(std::fs::read(&to).unwrap(), other);
}
