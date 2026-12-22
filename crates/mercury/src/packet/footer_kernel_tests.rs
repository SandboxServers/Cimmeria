//! The verified footer walk against the hand-written parser it replaced, and
//! the numbers written in the kernels against the constants in this crate.

use bytes::Bytes;
use cimmeria_common::{CimmeriaError, Result};
use proptest::prelude::*;

use super::footer_kernel::footer_layout;
use super::fragment_seq_kernel::{bundles_overlap, fragment_slot, is_strictly_newer};
use super::{
    ack_budget, ack_budget_kernel::acks_that_fit, encrypted_len, parse_incoming, ParsedPacket,
    FLAG_FRAGMENTED, FLAG_HAS_ACKS, FLAG_HAS_REQUESTS, FLAG_HAS_SEQUENCE, NULL_SEQUENCE,
    SEQUENCE_MASK,
};
use crate::consts::{MAX_FRAGMENTS, PACKET_MAX_SIZE};
use crate::encryption::EncryptionVersion;

/// The parser as it was before the kernel, kept as the reference.
fn reference_parse(raw: &[u8]) -> Result<ParsedPacket> {
    if raw.is_empty() {
        return Err(CimmeriaError::BufferUnderflow {
            needed: 1,
            available: 0,
        });
    }

    let flags = raw[0];
    let mut end = raw.len(); // exclusive upper bound; shrinks as footers are popped

    // ── Inner pop helpers ──────────────────────────────────────────────────
    macro_rules! pop_u8 {
        () => {{
            if end < 1 {
                return Err(CimmeriaError::BufferUnderflow {
                    needed: 1,
                    available: end,
                });
            }
            end -= 1;
            raw[end]
        }};
    }

    macro_rules! pop_u16_le {
        () => {{
            if end < 2 {
                return Err(CimmeriaError::BufferUnderflow {
                    needed: 2,
                    available: end,
                });
            }
            end -= 2;
            u16::from_le_bytes([raw[end], raw[end + 1]])
        }};
    }

    macro_rules! pop_u32_le {
        () => {{
            if end < 4 {
                return Err(CimmeriaError::BufferUnderflow {
                    needed: 4,
                    available: end,
                });
            }
            end -= 4;
            u32::from_le_bytes([raw[end], raw[end + 1], raw[end + 2], raw[end + 3]])
        }};
    }

    // ── Strip footers (outermost first) ────────────────────────────────────

    // 1. ack_count + acks (outermost)
    //
    // Each ack is a sequence number the peer is acknowledging. They share
    // the 28-bit valid range with locally-stamped seqs — any ack value
    // `>= NULL_SEQUENCE` is out of band (either a buggy peer or a
    // hostile one) and would corrupt server-side reliability state if
    // forwarded into `Channel::process_ack`. Drop the entire packet at
    // parse time, matching the seq_id rejection below.
    let mut acks = Vec::new();
    if flags & FLAG_HAS_ACKS != 0 {
        let ack_count = pop_u8!();
        if ack_count == 0 {
            return Err(CimmeriaError::Protocol(
                "FLAG_HAS_ACKS set but ack_count=0".into(),
            ));
        }
        acks.reserve(ack_count as usize);
        // acks are stored before ack_count; pop them in reverse to reconstruct order
        for _ in 0..ack_count {
            let raw_ack = pop_u32_le!();
            if raw_ack >= NULL_SEQUENCE {
                return Err(CimmeriaError::Channel(format!(
                    "packet with ack sequence outside valid range: ack=0x{:08X} (max 0x{:08X})",
                    raw_ack,
                    NULL_SEQUENCE - 1,
                )));
            }
            acks.push(raw_ack);
        }
        acks.reverse();
    }

    // 2. seq_id
    //
    // R4 per `mercury-wire-format` spec §2.4: the valid sequence range
    // is 28 bits (`0x00000000`..`0x0FFFFFFF`). `NULL_SEQUENCE`
    // (`0x10000000`) is the reserved "unset" sentinel; any value at or
    // above it is out of band. Drop the packet at parse time rather
    // than letting an invalid seq propagate into the channel's RX
    // window logic.
    let seq_id = if flags & FLAG_HAS_SEQUENCE != 0 {
        let raw_seq = pop_u32_le!();
        if raw_seq >= NULL_SEQUENCE {
            return Err(CimmeriaError::Channel(format!(
                "packet with sequence number outside valid range: seq=0x{:08X} (max 0x{:08X})",
                raw_seq,
                NULL_SEQUENCE - 1,
            )));
        }
        Some(raw_seq)
    } else {
        None
    };

    // 3. frag_end then frag_begin (pop order from C++: lastFragId, then firstFragId)
    let (frag_begin, frag_end) = if flags & FLAG_FRAGMENTED != 0 {
        let fe = pop_u32_le!();
        let fb = pop_u32_le!();
        (Some(fb), Some(fe))
    } else {
        (None, None)
    };

    // 4. first_req_offset (innermost — closest to body)
    let first_req_offset = if flags & FLAG_HAS_REQUESTS != 0 {
        Some(pop_u16_le!())
    } else {
        None
    };

    // Body is everything between the flags byte (index 0) and the first footer.
    if end < 1 {
        return Err(CimmeriaError::BufferUnderflow {
            needed: 1,
            available: end,
        });
    }
    let body = Bytes::copy_from_slice(&raw[1..end]);

    Ok(ParsedPacket {
        flags,
        body,
        seq_id,
        first_req_offset,
        frag_begin,
        frag_end,
        acks,
    })
}

fn assert_same(raw: &[u8]) {
    // `ParsedPacket` and `CimmeriaError` have no `PartialEq`; `Debug` shows
    // every field and the full error text.
    assert_eq!(
        format!("{:?}", parse_incoming(raw)),
        format!("{:?}", reference_parse(raw)),
        "{raw:02x?}"
    );
}

/// Every flags byte, with every length up to 24, for tails that reach each
/// footer's accept and reject paths.
#[test]
fn matches_the_reference_for_every_flags_byte_and_short_length() {
    for flags in 0..=u8::MAX {
        for len in 0..=24usize {
            for (fill, last) in [(0, 0), (1, 1), (0, 2), (0x0F, 5), (0xFF, 1), (0x10, 3)] {
                let mut raw = vec![fill; len];
                if let Some(tail) = raw.last_mut() {
                    *tail = last;
                }
                if let Some(head) = raw.first_mut() {
                    *head = flags;
                }
                assert_same(&raw);
            }
        }
    }
}

/// The largest ACK count, exactly fitting, one byte short, and one byte over.
#[test]
fn matches_the_reference_at_255_acks() {
    for len in [1 + 255 * 4, 1 + 255 * 4 + 1, 1 + 255 * 4 + 2] {
        let mut raw = vec![0u8; len];
        raw[0] = FLAG_HAS_ACKS;
        raw[len - 1] = 255;
        assert_same(&raw);
    }
}

/// The kernels write these numbers out, so a changed constant must fail here.
#[test]
fn kernel_numbers_match_the_crate_constants() {
    let raw = |flags: u8| {
        let mut raw = vec![0u8; 32];
        raw[0] = flags;
        raw[31] = 1;
        footer_layout(&raw).expect("every footer fits in 32 bytes")
    };
    assert_eq!(raw(FLAG_HAS_ACKS).ack_count, 1);
    assert!(raw(FLAG_HAS_SEQUENCE).seq_id.is_some() == (0x0100_0000 < NULL_SEQUENCE));
    assert!(raw(FLAG_FRAGMENTED).frag_end.is_some());
    assert!(raw(FLAG_HAS_REQUESTS).first_req_offset.is_some());

    let with_seq = |seq: u32| {
        let mut raw = vec![FLAG_HAS_SEQUENCE];
        raw.extend_from_slice(&seq.to_le_bytes());
        footer_layout(&raw).is_ok()
    };
    assert!(with_seq(NULL_SEQUENCE - 1) && !with_seq(NULL_SEQUENCE));

    assert!(!is_strictly_newer(SEQUENCE_MASK + 1, 0));
    assert!(is_strictly_newer(0, SEQUENCE_MASK));

    let max = MAX_FRAGMENTS as u32;
    assert_eq!(fragment_slot(0, 0, max - 1).map(|s| s.total()), Ok(max));
    assert!(fragment_slot(0, 0, max).is_err());

    // The plaintext that fills the client's buffer leaves room for no ACK.
    let last_block = PACKET_MAX_SIZE / 16 * 16;
    assert_eq!(acks_that_fit(last_block - 6, 0), 1);
    assert_eq!(acks_that_fit(last_block - 5, 0), 0);
}

/// The ACK budget as it was before the kernel: count down until it fits.
#[test]
fn ack_budget_matches_the_reference() {
    for version in [EncryptionVersion::V1, EncryptionVersion::V2] {
        let around = encrypted_len(0, version) - 16;
        for plain in 0..=PACKET_MAX_SIZE + 64 {
            let reference = (0..=255usize)
                .rev()
                .find(|n| {
                    let padded = ((plain + 1 + n * 4) / 16 + 1) * 16;
                    padded + around <= PACKET_MAX_SIZE || *n == 0
                })
                .expect("0 always matches");
            assert_eq!(ack_budget(plain, version), reference, "{version:?} {plain}");
        }
    }
}

/// The modular comparisons as they were before the kernel. The fragment cap
/// tests use them too, as a model that does not depend on the kernel.
pub(crate) fn is_strictly_newer_mod28(later: u32, earlier: u32) -> bool {
    let diff = later.wrapping_sub(earlier) & SEQUENCE_MASK;
    diff != 0 && diff < 0x0800_0000
}

pub(crate) fn ranges_overlap_mod28(a_begin: u32, a_end: u32, b_begin: u32, b_end: u32) -> bool {
    let a_len = a_end.wrapping_sub(a_begin) & SEQUENCE_MASK;
    let b_len = b_end.wrapping_sub(b_begin) & SEQUENCE_MASK;
    (b_begin.wrapping_sub(a_begin) & SEQUENCE_MASK) <= a_len
        || (a_begin.wrapping_sub(b_begin) & SEQUENCE_MASK) <= b_len
}

proptest! {
    #![proptest_config(ProptestConfig { cases: 4096, ..ProptestConfig::default() })]

    #[test]
    fn matches_the_reference_on_arbitrary_bytes(
        raw in proptest::collection::vec(any::<u8>(), 0..=1500),
    ) {
        assert_same(&raw);
    }

    /// Well-formed tails: few ACKs, all sequences usually in range.
    #[test]
    fn matches_the_reference_on_plausible_packets(
        flags in any::<u8>(),
        words in proptest::collection::vec(0u32..0x1000_0010, 0..=12),
        count in 0u8..=12,
        cut in 0usize..=6,
    ) {
        let mut raw = vec![flags];
        raw.extend(words.iter().flat_map(|w| w.to_le_bytes()));
        raw.truncate(raw.len().saturating_sub(cut).max(1));
        raw.push(count);
        assert_same(&raw);
    }

    #[test]
    fn ring_comparisons_match_the_reference(
        a in any::<u32>(),
        near in 0u32..=130,
        far in any::<u32>(),
        count_a in 1u32..=64,
        count_b in 1u32..=64,
    ) {
        for b in [a.wrapping_add(near).wrapping_sub(65), far, a ^ 0x0800_0000] {
            prop_assert_eq!(is_strictly_newer(a, b), is_strictly_newer_mod28(a, b));
            let (a_end, b_end) = (a.wrapping_add(count_a - 1), b.wrapping_add(count_b - 1));
            prop_assert_eq!(
                bundles_overlap(a, count_a, b, count_b),
                ranges_overlap_mod28(a, a_end, b, b_end)
            );
        }
    }
}
