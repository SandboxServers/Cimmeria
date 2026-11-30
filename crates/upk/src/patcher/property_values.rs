//! Value encoders for the string and object-array edits of the tagged
//! property writer, and the read-modify-write of an object-ref array.
//!
//! Layouts (Epic 486, STRONGLY INFERRED from `properties.rs`, TEST ONLY / NOT
//! TESTED LIVE):
//!
//! ```text
//! StrProperty   = i32 length (NUL included), ASCII bytes, NUL
//! ArrayProperty = i32 count, then count 4-byte object refs
//! ```

use byteorder::{ByteOrder, LittleEndian};

use crate::error::{Result, UpkError};

/// Encodes a `StrProperty` value. Only plain ASCII is accepted: the length
/// prefix counts bytes, and a NUL inside the text would end it early.
pub fn encode_str(value: &str) -> Result<Vec<u8>> {
    if !value.is_ascii() || value.contains('\0') {
        return Err(UpkError::Parse(format!(
            "string {value:?} is not plain ASCII"
        )));
    }
    let mut out = ((value.len() + 1) as i32).to_le_bytes().to_vec();
    out.extend_from_slice(value.as_bytes());
    out.push(0);
    Ok(out)
}

/// Encodes an `ArrayProperty` of object refs: the count, then the refs.
pub fn encode_object_array(refs: &[i32]) -> Vec<u8> {
    let mut out = (refs.len() as i32).to_le_bytes().to_vec();
    for r in refs {
        out.extend_from_slice(&r.to_le_bytes());
    }
    out
}

/// Reads the refs of an `ArrayProperty` value. The value must be a count and
/// exactly that many 4-byte elements; a name array, a struct array or a
/// truncated value is an error.
pub fn object_array_refs(value: &[u8]) -> Result<Vec<i32>> {
    let count = value.get(..4).map_or(-1, LittleEndian::read_i32);
    if count < 0 || value.len() != 4 + 4 * count as usize {
        return Err(UpkError::Parse(format!(
            "array of {} bytes is not an object-ref array",
            value.len()
        )));
    }
    Ok((0..count as usize)
        .map(|i| LittleEndian::read_i32(&value[4 + 4 * i..]))
        .collect())
}

/// The value of an object-ref array with `refs` added after its existing
/// elements. Those elements are kept in order and unchanged.
pub fn append_object_array(existing: &[u8], refs: &[i32]) -> Result<Vec<u8>> {
    let mut all = object_array_refs(existing)?;
    all.extend_from_slice(refs);
    Ok(encode_object_array(&all))
}
