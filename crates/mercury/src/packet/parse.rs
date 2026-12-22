//! `parse_incoming` — find the flag-driven footer stack at the end of the raw
//! UDP datagram and surface the resulting body + parsed footer fields.
//!
//! The footer walk is the verified [`footer_layout`] (`footer_kernel.pf`): it
//! is proven never to read outside the datagram and to account for every byte
//! after the body. This file turns its result into a [`ParsedPacket`].

use bytes::Bytes;

use cimmeria_common::{CimmeriaError, Result};

use super::footer_kernel::{footer_layout, FooterError};
use super::{ParsedPacket, NULL_SEQUENCE};

/// Parse a raw UDP datagram into a [`ParsedPacket`] by stripping footers.
///
/// Footers are stripped from the END of the buffer in reverse order
/// (outermost → innermost): acks → seq_id → frag ids → first_req_offset.
///
/// The flags byte at `raw[0]` is consumed. The body is `raw[1..body_end]`.
///
/// ACKs and the packet's own sequence share the 28-bit valid range (R4 per
/// `mercury-wire-format` spec §2.4). [`NULL_SEQUENCE`] is the reserved
/// "unset" sentinel, so any value at or above it comes from a buggy or
/// hostile peer. The whole packet is dropped here rather than letting the
/// value into the channel's reliability state.
pub fn parse_incoming(raw: &[u8]) -> Result<ParsedPacket> {
    let layout = footer_layout(raw).map_err(|err| match err {
        FooterError::Short(needed, available) => {
            CimmeriaError::BufferUnderflow { needed, available }
        }
        FooterError::NoAcks => CimmeriaError::Protocol("FLAG_HAS_ACKS set but ack_count=0".into()),
        FooterError::BadAck(ack) => CimmeriaError::Channel(format!(
            "packet with ack sequence outside valid range: ack=0x{:08X} (max 0x{:08X})",
            ack,
            NULL_SEQUENCE - 1,
        )),
        FooterError::BadSeq(seq) => CimmeriaError::Channel(format!(
            "packet with sequence number outside valid range: seq=0x{:08X} (max 0x{:08X})",
            seq,
            NULL_SEQUENCE - 1,
        )),
    })?;

    // The ACK footer is the ACKs in order, then the count byte, so the count
    // byte is the remainder that `as_chunks` splits off.
    let (acks, _count) = raw[layout.acks_at..].as_chunks::<4>();

    Ok(ParsedPacket {
        flags: raw[0],
        body: Bytes::copy_from_slice(&raw[1..layout.body_end]),
        seq_id: layout.seq_id,
        first_req_offset: layout.first_req_offset,
        frag_begin: layout.frag_begin,
        frag_end: layout.frag_end,
        acks: acks.iter().map(|ack| u32::from_le_bytes(*ack)).collect(),
    })
}
