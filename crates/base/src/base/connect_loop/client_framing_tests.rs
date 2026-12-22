//! `client_framing_kernel` against the readers it replaced, kept here as they
//! were written before the kernel, on random and truncated bundles.

use super::client_framing_kernel::{
    cell_method, client_message_framing, payload_span, read_cell_call, ClientFraming,
};
use super::read_payload;

fn old_constant<'a>(body: &'a [u8], offset: &mut usize, size: usize) -> Option<&'a [u8]> {
    if *offset + size > body.len() {
        return None;
    }
    let payload = &body[*offset..*offset + size];
    *offset += size;
    Some(payload)
}

fn old_word<'a>(body: &'a [u8], offset: &mut usize) -> Option<&'a [u8]> {
    if *offset + 2 > body.len() {
        return None;
    }
    let word_len = u16::from_le_bytes([body[*offset], body[*offset + 1]]) as usize;
    *offset += 2;
    if *offset + word_len > body.len() {
        return None;
    }
    let payload = &body[*offset..*offset + word_len];
    *offset += word_len;
    Some(payload)
}

fn old_payload<'a>(msg_id: u8, body: &'a [u8], offset: &mut usize) -> Option<&'a [u8]> {
    match msg_id {
        0x02 | 0x04 => old_constant(body, offset, 36),
        0x03 | 0x05 => old_constant(body, offset, 40),
        0x06 => old_constant(body, offset, 0),
        0x08..=0x0A => old_constant(body, offset, 8),
        0x0B => old_constant(body, offset, 4),
        0x0C => old_constant(body, offset, 1),
        _ => old_word(body, offset),
    }
}

/// A small fixed generator (xorshift), so a failure repeats.
struct Noise(u64);

impl Noise {
    fn below(&mut self, limit: u64) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 16) % limit
    }

    /// A random payload shorter than `max_len`, with small bytes often enough
    /// that many claimed counts fit.
    fn payload(&mut self, max_len: u64) -> Vec<u8> {
        let len = self.below(max_len);
        (0..len)
            .map(|_| match self.below(3) {
                0 => self.below(256) as u8,
                _ => (self.below(4) * self.below(2)) as u8,
            })
            .collect()
    }
}

fn bundles(max_len: u64) -> impl Iterator<Item = Vec<u8>> {
    let mut noise = Noise(0xC11E);
    (0..4_000).map(move |_| noise.payload(max_len))
}

#[test]
fn every_message_id_ends_where_it_used_to() {
    let mut read = 0;
    for body in bundles(80) {
        for msg_id in 0..=u8::MAX {
            let start = usize::from(msg_id) % (body.len() + 3);
            let (mut old_offset, mut new_offset) = (start, start);
            let old = old_payload(msg_id, &body, &mut old_offset);
            let new = read_payload(&body, &mut new_offset, client_message_framing(msg_id));
            assert_eq!(new, old, "id {msg_id:#04x} at {start} of {body:?}");
            if old.is_some() {
                assert_eq!(new_offset, old_offset);
                read += 1;
            }
        }
    }
    assert!(read > 100_000, "only {read} payloads were read");
    assert_eq!(payload_span(&[], usize::MAX, ClientFraming::Word), None);
    assert_eq!(
        payload_span(&[1], 1, ClientFraming::Constant(usize::MAX)),
        None
    );
}

/// The old two-branch decode of a `0x80..=0xBF` message.
#[test]
fn cell_calls_name_the_same_method_and_arguments() {
    for payload in bundles(12) {
        for msg_id in 0x80..=0xBF_u8 {
            let old = if payload.len() < 4 {
                None
            } else if msg_id == 0xBD {
                let rest = &payload[4..];
                (!rest.is_empty()).then(|| (u16::from(rest[0]) + 61, rest[1..].to_vec()))
            } else {
                Some((u16::from(msg_id - 0x80), payload[4..].to_vec()))
            };
            let new = read_cell_call(msg_id, &payload)
                .map(|call| (call.method, payload[call.args..].to_vec()));
            assert_eq!(new, old, "id {msg_id:#04x}, {payload:?}");
        }
    }
    for msg_id in (0..0x80).chain(0xC0..=u8::MAX) {
        assert_eq!(cell_method(msg_id, Some(1)), None);
    }
}
