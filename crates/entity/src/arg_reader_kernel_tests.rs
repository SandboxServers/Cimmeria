//! `arg_reader_kernel` against the readers it replaced, kept here as they were
//! written before the kernel, on random and truncated payloads.

use crate::arg_reader_kernel::{field_span, read_list, read_u32, ListRead};
use crate::trade::{TradeItem, TradeProposal};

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

/// Payloads a hostile client might send.
fn payloads() -> impl Iterator<Item = Vec<u8>> {
    let mut noise = Noise(0xA12);
    (0..60_000).map(move |_| noise.payload(48))
}

/// The old array reader shared by the vendor and crafting decoders, for any
/// element size: the count, and the place of the elements.
fn old_list(args: &[u8], offset: usize, size: usize, after: usize) -> ListRead {
    let Some(prefix) = offset.checked_add(4).and_then(|end| args.get(offset..end)) else {
        return ListRead::NoCount;
    };
    let count = u32::from_le_bytes([prefix[0], prefix[1], prefix[2], prefix[3]]);
    let start = offset + 4;
    let need = (count as usize).saturating_mul(size).saturating_add(after);
    if need > args.len() - start {
        return ListRead::TooLong(count);
    }
    ListRead::Fits(crate::arg_reader_kernel::List {
        count,
        start,
        end: start + count as usize * size,
    })
}

/// The old `TradeProposal::parse`.
fn old_trade(args: &[u8], offset: &mut usize) -> Option<(i32, Vec<TradeItem>, i32, i8)> {
    let word = |at: usize| i32::from_le_bytes([args[at], args[at + 1], args[at + 2], args[at + 3]]);
    if args.len() < *offset + 4 {
        return None;
    }
    let version = word(*offset);
    *offset += 4;
    if args.len() < *offset + 4 {
        return None;
    }
    let count = word(*offset) as u32 as usize;
    *offset += 4;
    let remaining = args.len().saturating_sub(*offset);
    if count.saturating_mul(8).saturating_add(5) > remaining {
        return None;
    }
    let mut items = Vec::with_capacity(count);
    for _ in 0..count {
        if args.len() < *offset + 8 {
            return None;
        }
        items.push(TradeItem {
            instance_id: word(*offset),
            slot_id: word(*offset + 4),
        });
        *offset += 8;
    }
    if args.len() < *offset + 4 {
        return None;
    }
    let cash = word(*offset);
    *offset += 4;
    if args.len() < *offset + 1 {
        return None;
    }
    let lock_state = args[*offset] as i8;
    *offset += 1;
    Some((version, items, cash, lock_state))
}

#[test]
fn lists_and_fields_match_the_old_readers() {
    let mut fitted = 0;
    for args in payloads() {
        for at in 0..args.len() + 3 {
            for (size, after) in [(2u8, 0u8), (4, 0), (8, 0), (8, 5)] {
                let old = old_list(&args, at, usize::from(size), usize::from(after));
                assert_eq!(read_list(&args, at, size, after), old, "{args:?} at {at}");
                if let ListRead::Fits(list) = old {
                    fitted += usize::from(list.count > 0);
                }
            }
            let old = args
                .get(at..at + 4)
                .map(|b| u32::from_le_bytes([b[0], b[1], b[2], b[3]]));
            assert_eq!(read_u32(&args, at), old);
            for size in [1, 4] {
                let old = (args.len() >= at + size).then_some((at, at + size));
                let new = field_span(args.len(), at, size).map(|span| (span.start, span.end));
                assert_eq!(new, old);
            }
        }
    }
    assert!(fitted > 10_000, "only {fitted} lists fitted");
}

/// A position or a count near the integer limits is refused, not wrapped.
#[test]
fn huge_positions_and_counts_are_refused() {
    let args = [0xFF; 16];
    assert_eq!(read_u32(&args, usize::MAX), None);
    assert_eq!(field_span(16, usize::MAX, 4), None);
    assert_eq!(field_span(16, 4, usize::MAX), None);
    assert_eq!(read_list(&args, usize::MAX - 3, 4, 0), ListRead::NoCount);
    assert_eq!(read_list(&args, 0, 255, 255), ListRead::TooLong(u32::MAX));
    // Elements of no size would let any count through.
    assert_eq!(read_list(&args, 0, 0, 0), ListRead::TooLong(u32::MAX));
}

#[test]
fn trade_proposals_match_the_old_parser() {
    let mut parsed = 0;
    for args in payloads() {
        for start in [0, 4] {
            let (mut old_offset, mut new_offset) = (start, start);
            let old = old_trade(&args, &mut old_offset);
            let new = TradeProposal::parse(&args, &mut new_offset)
                .map(|p| (p.version, p.items, p.cash, p.lock_state));
            assert_eq!(new, old, "{args:?} from {start}");
            if old.is_some() {
                assert_eq!(new_offset, old_offset);
                parsed += 1;
            }
        }
    }
    assert!(parsed > 1_000, "only {parsed} proposals parsed");
}
