//! The verified message framing and cut guard against the hand-written code
//! they replaced.

use proptest::prelude::*;

use super::framing_kernel::{guard_cut, message_end, server_message_framing, ServerMessageFraming};
use super::{
    plan_fragments, plan_fragments_isolated_first_message, FragmentPlan, FRAGMENT_BODY_SIZE,
};

/// The message table as it was before the kernel, kept as the reference.
fn reference_framing(msg_id: u8) -> Option<ServerMessageFraming> {
    use ServerMessageFraming::{Constant, Word};
    Some(match msg_id {
        0x00 => Word,         // authenticate
        0x01 => Constant(4),  // bandwidthNotification
        0x02 => Constant(1),  // updateFrequencyNotification
        0x03 => Constant(4),  // setGameTime
        0x04 => Constant(1),  // resetEntities
        0x05 => Word,         // createBasePlayer
        0x06 => Word,         // createCellPlayer
        0x07 => Word,         // spaceData
        0x08 => Constant(13), // spaceViewportInfo
        0x09 => Word,         // createEntity
        0x0A => Word,         // updateEntity
        0x0B => Constant(5),  // entityInvisible
        0x0C => Word,         // leaveAoI
        0x0D => Constant(8),  // tickSync
        0x0E => Constant(1),  // setSpaceViewport
        0x0F => Constant(4),  // setVehicle
        // avatarUpdate family (0x10..=0x2F).
        0x10 | 0x14 | 0x18 | 0x20 | 0x24 | 0x28 => Constant(25),
        0x11 | 0x15 | 0x19 | 0x21 | 0x25 | 0x29 => Constant(24),
        0x12 | 0x16 | 0x1A | 0x22 | 0x26 | 0x2A => Constant(23),
        0x13 | 0x17 | 0x1B | 0x23 | 0x27 | 0x2B => Constant(22),
        0x1C | 0x2C => Constant(13),
        0x1D | 0x2D => Constant(12),
        0x1E | 0x2E => Constant(11),
        0x1F | 0x2F => Constant(10),
        0x30 => Constant(41), // detailedPosition
        0x31 => Constant(49), // forcedPosition
        0x32 => Constant(5),  // controlEntity
        0x33 => Word,         // voiceData
        0x34 => Word,         // restoreClient
        0x35 => Word,         // restoreBaseApp
        0x36 => Word,         // resourceFragment
        0x37 => Constant(1),  // loggedOff
        0x80..=0xFF => Word,  // entity methods, connectReply (0xFF)
        _ => return None,
    })
}

/// The framing as it was before the kernel.
fn reference_message_end(body: &[u8], pos: usize) -> Option<usize> {
    let end = match reference_framing(body[pos])? {
        ServerMessageFraming::Constant(len) => pos + 1 + len,
        ServerMessageFraming::Word => {
            let len = body.get(pos + 1..pos + 3)?;
            pos + 3 + usize::from(u16::from_le_bytes([len[0], len[1]]))
        }
    };
    (end <= body.len()).then_some(end)
}

/// The packet cuts and guarded-byte count as they were before the kernel.
fn reference_cuts(body: &[u8], isolate_first: bool) -> (Vec<usize>, usize) {
    let first_cut = (isolate_first && !body.is_empty())
        .then(|| reference_message_end(body, 0))
        .flatten()
        .filter(|&end| end < body.len() && end <= FRAGMENT_BODY_SIZE);
    if body.len() <= FRAGMENT_BODY_SIZE && first_cut.is_none() {
        return (vec![body.len()], 0);
    }
    let mut forbidden = Vec::new();
    let mut pos = 0;
    while pos < body.len() {
        let Some(end) = reference_message_end(body, pos) else {
            break;
        };
        if reference_framing(body[pos]) == Some(ServerMessageFraming::Word) {
            forbidden.extend([pos + 1, pos + 2]);
        }
        pos = end;
    }
    let (mut cuts, mut guarded, mut start) = (Vec::new(), 0, 0);
    while body.len() - start > FRAGMENT_BODY_SIZE || (start == 0 && first_cut.is_some()) {
        let mut cut = if start == 0 {
            first_cut.unwrap_or(FRAGMENT_BODY_SIZE)
        } else {
            start + FRAGMENT_BODY_SIZE
        };
        while forbidden.binary_search(&cut).is_ok() {
            cut -= 1;
            guarded += 1;
        }
        cuts.push(cut);
        start = cut;
    }
    cuts.push(body.len());
    (cuts, guarded)
}

fn plan(body: &[u8], isolate_first: bool) -> FragmentPlan {
    if isolate_first {
        plan_fragments_isolated_first_message(body)
    } else {
        plan_fragments(body)
    }
}

fn framed_end(body: &[u8], pos: usize) -> Option<usize> {
    message_end(body, pos, server_message_framing(body[pos])?)
}

#[test]
fn every_message_id_frames_as_before() {
    for id in 0..=u8::MAX {
        assert_eq!(
            server_message_framing(id),
            reference_framing(id),
            "id {id:#04x}"
        );
    }
}

/// Every id, at both ends of a body of every length around its boundary, with
/// length prefixes that fit, just miss and are extreme.
#[test]
fn message_ends_match_at_every_boundary() {
    for id in 0..=u8::MAX {
        for size in 1..=60usize {
            for prefix in (0..=60).chain([255, 256, 0x7FFF, 0x8000, 0xFFFE, 0xFFFF]) {
                let mut body = vec![0u8; size];
                for pos in [0, size / 2, size - 1] {
                    body.fill(0);
                    body[pos] = id;
                    for (at, byte) in u16::to_le_bytes(prefix).into_iter().enumerate() {
                        if let Some(slot) = body.get_mut(pos + 1 + at) {
                            *slot = byte;
                        }
                    }
                    assert_eq!(framed_end(&body, pos), reference_message_end(&body, pos));
                }
            }
        }
    }
}

#[test]
fn a_longest_message_frames_and_one_byte_less_does_not() {
    let mut body = vec![0x85, 0xFF, 0xFF];
    body.resize(3 + usize::from(u16::MAX), 0);
    assert_eq!(framed_end(&body, 0), Some(body.len()));
    body.pop();
    assert_eq!(framed_end(&body, 0), None);
}

#[test]
fn positions_outside_the_body_do_not_frame() {
    for pos in [0, 1, usize::MAX - 2, usize::MAX] {
        assert_eq!(message_end(&[], pos, ServerMessageFraming::Word), None);
        assert_eq!(
            message_end(&[], pos, ServerMessageFraming::Constant(usize::MAX)),
            None
        );
    }
}

#[test]
fn only_a_cut_inside_a_three_byte_header_moves() {
    for cut in 0..12 {
        let word = guard_cut(cut, 5, ServerMessageFraming::Word);
        assert_eq!(word, if cut == 6 || cut == 7 { 5 } else { cut });
        assert_eq!(guard_cut(cut, 5, ServerMessageFraming::Constant(9)), cut);
    }
}

/// A well-formed message, or raw bytes that usually stop the walk.
fn piece() -> impl Strategy<Value = Vec<u8>> {
    let framed = (any::<u8>(), 0..400usize).prop_map(|(id, len)| match reference_framing(id) {
        Some(ServerMessageFraming::Constant(len)) => {
            let mut message = vec![id];
            message.resize(1 + len, 0x11);
            message
        }
        _ => {
            let mut message = vec![id | 0x80];
            message.extend_from_slice(&(len as u16).to_le_bytes());
            message.resize(3 + len, 0x11);
            message
        }
    });
    prop_oneof![60 => framed, 1 => prop::collection::vec(any::<u8>(), 1..40)]
}

proptest! {
    #[test]
    fn arbitrary_bytes_frame_as_before(body in prop::collection::vec(any::<u8>(), 1..300)) {
        for pos in 0..body.len() {
            prop_assert_eq!(framed_end(&body, pos), reference_message_end(&body, pos));
        }
    }

    #[test]
    fn bundles_are_cut_as_before(pieces in prop::collection::vec(piece(), 0..60), shift in 0..4usize) {
        // The shift moves headers across the cut positions.
        let mut body = if shift == 0 { Vec::new() } else { vec![0x85, shift as u8, 0] };
        body.resize(body.len() + shift, 0x11);
        body.extend(pieces.concat());
        for isolate in [false, true] {
            let plan = plan(&body, isolate);
            let cuts: Vec<usize> = plan.ranges.iter().map(|r| r.end).collect();
            prop_assert_eq!((cuts, plan.header_guarded_cuts), reference_cuts(&body, isolate));
        }
    }
}

/// Every position of a header around the first two cuts, exactly.
#[test]
fn headers_near_a_cut_are_guarded_as_before() {
    for first in FRAGMENT_BODY_SIZE - 6..=FRAGMENT_BODY_SIZE + 3 {
        for second in 1290..=1310usize {
            let mut body = Vec::new();
            for payload in [first - 3, second - 3, 700, 700] {
                body.push(0x85);
                body.extend_from_slice(&(payload as u16).to_le_bytes());
                body.resize(body.len() + payload, 0x11);
            }
            for isolate in [false, true] {
                let plan = plan(&body, isolate);
                let cuts: Vec<usize> = plan.ranges.iter().map(|r| r.end).collect();
                assert_eq!(
                    (cuts, plan.header_guarded_cuts),
                    reference_cuts(&body, isolate)
                );
            }
        }
    }
}
