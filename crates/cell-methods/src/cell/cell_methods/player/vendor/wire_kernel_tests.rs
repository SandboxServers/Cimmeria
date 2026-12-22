//! The vendor decoders against the array reader they used before
//! `arg_reader_kernel`, on random and truncated payloads.

use super::wire::{read_id_quantity_lines, read_item_ids, WireReject};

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

fn old_i32_array(args: &[u8], offset: &mut usize) -> Result<Vec<i32>, WireReject> {
    let Some(prefix) = args.get(*offset..*offset + 4) else {
        return Err(WireReject::TruncatedCount);
    };
    let count = u32::from_le_bytes([prefix[0], prefix[1], prefix[2], prefix[3]]) as usize;
    *offset += 4;
    let remaining = args.len() - *offset;
    if count > remaining / 4 {
        return Err(WireReject::CountExceedsPayload);
    }
    let values = args[*offset..*offset + count * 4]
        .as_chunks::<4>()
        .0
        .iter()
        .map(|c| i32::from_le_bytes(*c))
        .collect();
    *offset += count * 4;
    Ok(values)
}

fn old_item_ids(args: &[u8]) -> Result<Vec<i32>, WireReject> {
    let mut offset = 0;
    let ids = old_i32_array(args, &mut offset)?;
    if offset == args.len() {
        Ok(ids)
    } else {
        Err(WireReject::TrailingBytes)
    }
}

fn old_lines(args: &[u8]) -> Result<Vec<(i32, i32)>, WireReject> {
    let mut offset = 0;
    let ids = old_i32_array(args, &mut offset)?;
    let quantities = old_i32_array(args, &mut offset)?;
    if offset != args.len() {
        return Err(WireReject::TrailingBytes);
    }
    if ids.len() != quantities.len() {
        return Err(WireReject::LengthMismatch);
    }
    if quantities.iter().any(|&q| q <= 0) {
        return Err(WireReject::NonPositiveQuantity);
    }
    Ok(ids.into_iter().zip(quantities).collect())
}

#[test]
fn random_and_truncated_payloads_decode_as_before() {
    let mut noise = Noise(0x7E4D);
    for _ in 0..200_000 {
        let args = noise.payload(28);
        assert_eq!(read_item_ids(&args), old_item_ids(&args), "{args:?}");
        assert_eq!(read_id_quantity_lines(&args), old_lines(&args), "{args:?}");
    }
    // Every cut of a valid two-line purchase, and one byte too many.
    let words = [2i32, 7, 9, 2, 1, 5];
    let mut args: Vec<u8> = words.iter().flat_map(|word| word.to_le_bytes()).collect();
    assert_eq!(read_id_quantity_lines(&args), Ok(vec![(7, 1), (9, 5)]));
    for cut in 0..args.len() {
        assert_eq!(
            read_id_quantity_lines(&args[..cut]),
            old_lines(&args[..cut])
        );
    }
    args.push(0);
    assert_eq!(read_id_quantity_lines(&args), old_lines(&args));
}
