//! Value bytes for a PropertyEdit, shared by property_write and the struct
//! field writer. The encoder moved here unchanged from property_write.rs,
//! plus the Import arm (see import_ref.rs). TEST ONLY / NOT TESTED LIVE.

use super::property_write::PropertyEdit;
use super::{property_values, struct_write, PatchSession, NAME_LOAD_MASK};
use crate::error::{Result, UpkError};

fn bad(msg: impl Into<String>) -> UpkError {
    UpkError::Parse(msg.into())
}
pub(super) fn name_value(session: &mut PatchSession, name: &str, out: &mut Vec<u8>) {
    // Wanted flags: every build reads the name, so a stricter existing entry
    // is not reused (see `ensure_name_with_flags`).
    let i = session.ensure_name_with_flags(name, NAME_LOAD_MASK);
    out.extend_from_slice(&i.to_le_bytes());
    out.extend_from_slice(&0i32.to_le_bytes());
}

/// The value bytes for `edit`. `donor` is the `CopyFrom` source; `base` is the
/// existing value an `ObjectArrayAppend` adds to (none when the property is absent).
pub(super) fn encode(
    session: &mut PatchSession,
    edit: &PropertyEdit,
    donor: Option<Vec<u8>>,
    base: Option<&[u8]>,
) -> Result<Vec<u8>> {
    let mut v = Vec::new();
    match edit {
        PropertyEdit::Int(x) => v.extend_from_slice(&x.to_le_bytes()),
        PropertyEdit::Float(x) => v.extend_from_slice(&x.to_le_bytes()),
        PropertyEdit::Bool(x) => v.extend_from_slice(&(*x as i32).to_le_bytes()),
        PropertyEdit::Byte { value, .. } => v.push(
            value
                .parse::<u8>()
                .map_err(|_| bad(format!("Byte value '{value}' is not a number 0..255")))?,
        ),
        PropertyEdit::Name(n) => name_value(session, n, &mut v),
        PropertyEdit::Object(r) => v.extend_from_slice(&r.to_le_bytes()),
        PropertyEdit::Import(r) => {
            v.extend_from_slice(&super::import_ref::ensure_object_import(session, r)?.to_le_bytes())
        }
        PropertyEdit::NameArray(names) => {
            v.extend_from_slice(&(names.len() as i32).to_le_bytes());
            for n in names {
                name_value(session, n, &mut v);
            }
        }
        PropertyEdit::CopyFrom { .. } => v = donor.unwrap_or_default(),
        PropertyEdit::Str(s) => v = property_values::encode_str(s)?,
        PropertyEdit::ObjectArray(refs) => v = property_values::encode_object_array(refs),
        PropertyEdit::ObjectArrayAppend(refs) => {
            v = match base {
                Some(b) => property_values::append_object_array(b, refs)?,
                None => property_values::encode_object_array(refs),
            }
        }
        PropertyEdit::Struct {
            struct_name,
            base: donor_el,
            fields,
        } => v = struct_write::encode_struct(session, struct_name, donor_el.as_ref(), fields)?,
        PropertyEdit::StructArrayAppend {
            struct_name,
            base: donor_el,
            elements,
        } => {
            v = struct_write::encode_struct_array_append(
                session,
                struct_name,
                donor_el.as_ref(),
                elements,
                base,
            )?
        }
        PropertyEdit::StructArrayElement { index, fields } => {
            v = super::struct_elem::encode_struct_array_element(session, base, *index, fields)?
        }
    }
    Ok(v)
}
