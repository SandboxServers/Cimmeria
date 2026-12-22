//! The crafting decoder against the reader it used before
//! `arg_reader_kernel`, on random and truncated payloads.

use super::super::constants::{ALLOYING, CRAFT, RESEARCH};
use super::{parse_verb, ArgsError, CraftVerb};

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

struct OldReader<'a> {
    args: &'a [u8],
    offset: usize,
}

impl OldReader<'_> {
    fn i32(&mut self) -> Result<i32, ArgsError> {
        let bytes = self
            .args
            .get(self.offset..self.offset + 4)
            .ok_or(ArgsError::Truncated {
                offset: self.offset,
            })?;
        self.offset += 4;
        Ok(i32::from_le_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]))
    }

    fn i32_array(&mut self) -> Result<Vec<i32>, ArgsError> {
        let start = self.offset;
        let count = self.i32()? as u32 as usize;
        if count.saturating_mul(4) > self.args.len() - self.offset {
            return Err(ArgsError::Truncated { offset: start });
        }
        (0..count).map(|_| self.i32()).collect()
    }
}

/// The old decode of the three verbs that carry an array.
fn old_verb(method_index: u16, args: &[u8]) -> Result<CraftVerb, ArgsError> {
    let mut r = OldReader { args, offset: 0 };
    let verb = match method_index {
        CRAFT => CraftVerb::Craft {
            blueprint_id: r.i32()?,
            items: r.i32_array()?,
            quantity: r.i32()?,
        },
        RESEARCH => CraftVerb::Research {
            item_id: r.i32()?,
            kickers: r.i32_array()?,
        },
        _ => CraftVerb::Alloy {
            blueprint_id: r.i32()?,
            current_tier_item_id: r.i32()?,
            lower_tier_items: r.i32_array()?,
        },
    };
    match args.len() - r.offset {
        0 => Ok(verb),
        extra => Err(ArgsError::TrailingBytes { extra }),
    }
}

#[test]
fn random_and_truncated_payloads_decode_as_before() {
    let mut noise = Noise(0xC4AF);
    let mut decoded = 0;
    for _ in 0..200_000 {
        // Half the payloads hold a list that fits, up to a random cut or
        // extra byte.
        let mut args = noise.payload(30);
        if noise.below(2) == 0 {
            let before = 4 * (1 + noise.below(2)) as usize;
            args.resize(before, 7);
            let count = noise.below(4);
            args.extend((count as u32).to_le_bytes());
            args.extend((0..count * 4).map(|_| noise.below(256) as u8));
            args.resize(args.len() + 1 - noise.below(3) as usize, 0);
        }
        for method_index in [CRAFT, RESEARCH, ALLOYING] {
            let old = old_verb(method_index, &args);
            decoded += u32::from(old.is_ok());
            assert_eq!(parse_verb(method_index, &args), old, "{args:?}");
        }
    }
    assert!(decoded > 20_000, "only {decoded} payloads decoded");
}
