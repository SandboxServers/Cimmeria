//! In-place edit of one element of an existing struct array. Epic 486 layout as
//! struct_write.rs. TEST ONLY / NOT TESTED LIVE.

use byteorder::{ByteOrder, LittleEndian};

use super::property_write::{walk, Tag};
use super::struct_write::{check_struct_array, field_bytes, type_of, FieldEdit};
use super::PatchSession;
use crate::error::{Result, UpkError};

fn bad(msg: impl Into<String>) -> UpkError {
    UpkError::Parse(msg.into())
}

/// Refuses a field whose type differs from the tag it would replace. A struct
/// field must also name the same struct.
fn check_same_type(f: &FieldEdit, t: &Tag) -> Result<()> {
    let (ty, sname) = type_of(&f.value)?;
    let same_struct = match (sname, t.struct_name.as_deref()) {
        (Some(want), Some(have)) => want.eq_ignore_ascii_case(have),
        (None, None) => true,
        _ => false,
    };
    if ty == t.type_name && same_struct {
        return Ok(());
    }
    let describe = |ty: &str, s: Option<&str>| match s {
        Some(s) => format!("{ty}<{s}>"),
        None => ty.to_string(),
    };
    Err(bad(format!(
        "{}: the element has {}, the edit is {}",
        f.name,
        describe(&t.type_name, t.struct_name.as_deref()),
        describe(ty, sname)
    )))
}

/// The value of an `ArrayProperty` of structs with element `index` edited in
/// place. `existing` is the current value; the other elements are copied as they
/// are, and so is the native tail after the array.
pub(super) fn encode_struct_array_element(
    session: &mut PatchSession,
    existing: Option<&[u8]>,
    index: usize,
    fields: &[FieldEdit],
) -> Result<Vec<u8>> {
    let v = existing
        .ok_or_else(|| bad("StructArrayElement needs an existing struct array property"))?;
    check_struct_array(session, v)?;
    let count = LittleEndian::read_i32(v) as usize;
    if index >= count {
        return Err(bad(format!(
            "struct array has {count} elements, no element {index}"
        )));
    }
    let mut bounds = Vec::with_capacity(count);
    let mut pos = 4;
    for _ in 0..count {
        let (_, none) = walk(session, v, pos)?;
        bounds.push(pos..none + 8);
        pos = none + 8;
    }
    let mut elem = v[bounds[index].clone()].to_vec();
    for f in fields {
        // Earlier fields change the offsets, so the element is walked again.
        let (tags, none) = walk(session, &elem, 0)?;
        let found = tags
            .iter()
            .find(|t| t.name.eq_ignore_ascii_case(&f.name) && t.array_index == f.array_index);
        let (start, end, bytes) = match found {
            Some(t) => {
                check_same_type(f, t)?;
                let bytes = field_bytes(session, f, Some(&elem[t.value.clone()]))?;
                (t.start, t.end, bytes)
            }
            None => (none, none, field_bytes(session, f, None)?),
        };
        elem.splice(start..end, bytes);
    }
    let mut out = (count as i32).to_le_bytes().to_vec();
    for (i, range) in bounds.iter().enumerate() {
        if i == index {
            out.extend_from_slice(&elem);
        } else {
            out.extend_from_slice(&v[range.clone()]);
        }
    }
    Ok(out)
}
