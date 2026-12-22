//! The organization reader against the one it was before `arg_reader_kernel`,
//! on random and truncated payloads.

use super::reader::{ArgReader, OrgDecodeError};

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
    buf: &'a [u8],
    off: usize,
}

impl OldReader<'_> {
    fn remaining(&self) -> usize {
        self.buf.len() - self.off
    }

    fn take<const N: usize>(&mut self, field: &'static str) -> Result<[u8; N], OrgDecodeError> {
        if self.remaining() < N {
            return Err(OrgDecodeError::Truncated {
                field,
                need: N,
                have: self.remaining(),
            });
        }
        let mut out = [0u8; N];
        out.copy_from_slice(&self.buf[self.off..self.off + N]);
        self.off += N;
        Ok(out)
    }

    fn wstring(&mut self, field: &'static str) -> Result<String, OrgDecodeError> {
        let count = u32::from_le_bytes(self.take(field)?) as usize;
        let need = count.saturating_mul(2);
        if need > self.remaining() {
            return Err(OrgDecodeError::Truncated {
                field,
                need,
                have: self.remaining(),
            });
        }
        let units: Vec<u16> = self.buf[self.off..self.off + need]
            .as_chunks::<2>()
            .0
            .iter()
            .map(|&p| u16::from_le_bytes(p))
            .collect();
        self.off += need;
        String::from_utf16(&units).map_err(|_| OrgDecodeError::LoneSurrogate { field })
    }
}

/// An id, a flag, two strings and the end: every kind of read, in a row.
type Fields = (i32, u8, String, String);

fn old_fields(buf: &[u8]) -> Result<Fields, OrgDecodeError> {
    let mut r = OldReader { buf, off: 0 };
    let id = i32::from_le_bytes(r.take("id")?);
    let flag = r.take::<1>("flag")?[0];
    let fields = (id, flag, r.wstring("name")?, r.wstring("note")?);
    match r.remaining() {
        0 => Ok(fields),
        extra => Err(OrgDecodeError::TrailingBytes { extra }),
    }
}

fn new_fields(buf: &[u8]) -> Result<Fields, OrgDecodeError> {
    let mut r = ArgReader::new(buf);
    let fields = (
        r.i32("id")?,
        r.u8("flag")?,
        r.wstring("name")?,
        r.wstring("note")?,
    );
    r.finish()?;
    Ok(fields)
}

#[test]
fn random_and_truncated_payloads_decode_as_before() {
    let mut noise = Noise(0x0476);
    let mut decoded = 0;
    for _ in 0..400_000 {
        // Half the payloads are well formed up to a random cut or extra byte.
        let mut args = noise.payload(24);
        if noise.below(2) == 0 {
            args.resize(5, 7);
            for _ in 0..2 {
                let units = noise.below(4);
                args.extend((units as u32).to_le_bytes());
                args.extend((0..units * 2).map(|_| noise.below(256) as u8));
            }
            args.resize(args.len() + 1 - noise.below(3) as usize, 0);
        }
        let old = old_fields(&args);
        decoded += u32::from(old.is_ok());
        assert_eq!(new_fields(&args), old, "{args:?}");
    }
    assert!(decoded > 20_000, "only {decoded} payloads decoded");
    // A lone surrogate, and the largest count there is.
    let mut args = vec![1, 0, 0, 0, 2, 1, 0, 0, 0, 0x00, 0xD8, 0, 0, 0, 0];
    assert_eq!(new_fields(&args), old_fields(&args));
    args[5..9].fill(0xFF);
    assert_eq!(new_fields(&args), old_fields(&args));
}
