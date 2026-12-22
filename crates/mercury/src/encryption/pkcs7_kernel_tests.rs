//! `pkcs7_kernel` against the padding code it replaced, kept here as it was
//! written before the kernel. Refusals are compared with their messages.

use cimmeria_common::{CimmeriaError, Result};
use rand::rngs::StdRng;
use rand::{RngExt, SeedableRng};

use super::{pkcs7_pad, pkcs7_unpad, AES_BLOCK_SIZE};

fn old_pad(data: &[u8]) -> Vec<u8> {
    let pad_len = AES_BLOCK_SIZE - (data.len() % AES_BLOCK_SIZE);
    let mut padded = data.to_vec();
    padded.extend(std::iter::repeat_n(pad_len as u8, pad_len));
    padded
}

fn old_unpad(data: &[u8]) -> Result<&[u8]> {
    if data.is_empty() {
        return Err(CimmeriaError::Encryption("cannot unpad empty data".into()));
    }
    let pad_byte = *data.last().unwrap();
    let pad_len = pad_byte as usize;
    if pad_len == 0 || pad_len > AES_BLOCK_SIZE || pad_len > data.len() {
        return Err(CimmeriaError::Encryption(format!(
            "invalid PKCS7 padding byte: {pad_byte:#04x} (data len: {})",
            data.len()
        )));
    }
    let padding_start = data.len() - pad_len;
    for (i, &b) in data[padding_start..].iter().enumerate() {
        if b != pad_byte {
            return Err(CimmeriaError::Encryption(format!(
                "invalid PKCS7 padding at offset {}: expected {pad_byte:#04x}, got {b:#04x}",
                padding_start + i
            )));
        }
    }
    Ok(&data[..padding_start])
}

fn assert_same(data: &[u8]) {
    let new = pkcs7_unpad(data).map_err(|e| e.to_string());
    let old = old_unpad(data).map_err(|e| e.to_string());
    assert_eq!(new, old, "{data:?}");
}

#[test]
fn padding_comes_off_as_it_went_on() {
    for len in 0..100u8 {
        let data: Vec<u8> = (0..len).collect();
        let padded = pkcs7_pad(&data);
        assert_eq!(padded, old_pad(&data));
        assert_eq!(padded.len() % AES_BLOCK_SIZE, 0);
        assert_eq!(pkcs7_unpad(&padded).unwrap(), data);
        // One wrong byte anywhere, and every shorter buffer.
        for at in 0..padded.len() {
            let mut bad = padded.clone();
            bad[at] ^= 1;
            assert_same(&bad);
            assert_same(&padded[..at]);
        }
    }
}

#[test]
fn random_buffers_unpad_as_before() {
    let mut rng = StdRng::seed_from_u64(0x7C5);
    for _ in 0..200_000 {
        let len = rng.random_range(0..40);
        let mut data: Vec<u8> = (0..len).map(|_| rng.random_range(0..4)).collect();
        if let Some(last) = data.last_mut() {
            if rng.random_range(0..4) == 0 {
                *last = rng.random_range(0..=u8::MAX);
            }
        }
        assert_same(&data);
    }
}
