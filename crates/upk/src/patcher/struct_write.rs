//! Struct and struct-array property values for the tagged property writer.
//!
//! Layouts (Epic 486, read from donor exports in the NM-K11 audit; TEST ONLY /
//! NOT TESTED LIVE, no real client file has been patched with these):
//!
//! ```text
//! non-atomic struct = tagged fields, then a `None` FName (8 bytes)
//! struct array      = i32 count, then that many non-atomic structs
//! Vector            = 3 x f32 (X, Y, Z), raw
//! Rotator           = 3 x i32 (Pitch, Yaw, Roll), raw
//! ```
//!
//! The tag's `size` covers the whole value, `None` terminators included.

use byteorder::{ByteOrder, LittleEndian};
use serde::Deserialize;

use super::property_write::{export_index, list_start, walk, PropertyEdit};
use super::{PatchSession, NAME_LOAD_MASK};
use crate::error::{Result, UpkError};

/// One field to write inside a struct element.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct FieldEdit {
    /// Field name, matched case-insensitively.
    pub name: String,
    /// Fixed-array element of the field; defaults to 0.
    #[serde(default)]
    pub array_index: i32,
    /// The field's value. `CopyFrom` is not accepted inside a struct.
    pub value: PropertyEdit,
}

/// An element of a same-named struct array on an export of the same package.
/// A donor in another package is cloned in first (NM-K13), never read by ref.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct DonorElement {
    /// 1-based export ref.
    pub export: i32,
    /// Name of the struct array property on the donor.
    pub name: String,
    /// 0-based element.
    pub index: usize,
}

/// Atomic structs the patcher does not encode (the rest of
/// `property_remap::BINARY_STRUCTS`). Refused by name, not guessed.
const UNSUPPORTED_ATOMIC: [&str; 10] = [
    "Color",
    "LinearColor",
    "Guid",
    "Box",
    "Plane",
    "Matrix",
    "Quat",
    "Vector2D",
    "IntPoint",
    "TwoVectors",
];

fn bad(msg: impl Into<String>) -> UpkError {
    UpkError::Parse(msg.into())
}

/// Type name and struct name of a field value, for its tag.
pub(super) fn type_of(edit: &PropertyEdit) -> Result<(&'static str, Option<&str>)> {
    use PropertyEdit as E;
    Ok(match edit {
        E::Int(_) => ("IntProperty", None),
        E::Float(_) => ("FloatProperty", None),
        E::Bool(_) => ("BoolProperty", None),
        E::Byte { .. } => ("ByteProperty", None),
        E::Name(_) => ("NameProperty", None),
        E::Object(_) => ("ObjectProperty", None),
        E::Import(_) => ("ObjectProperty", None),
        E::Str(_) => ("StrProperty", None),
        E::NameArray(_)
        | E::ObjectArray(_)
        | E::ObjectArrayAppend(_)
        | E::StructArrayAppend { .. }
        | E::StructArrayElement { .. } => ("ArrayProperty", None),
        E::Struct { struct_name, .. } => ("StructProperty", Some(struct_name)),
        E::CopyFrom { .. } => return Err(bad("CopyFrom is not accepted inside a struct field")),
    })
}

/// One complete tag (header, struct name when any, value) for a field. `base` is
/// the field's existing value, when the field replaces or extends one.
pub(super) fn field_bytes(
    session: &mut PatchSession,
    f: &FieldEdit,
    base: Option<&[u8]>,
) -> Result<Vec<u8>> {
    let (ty, sname) = type_of(&f.value)?;
    let value = super::property_encode::encode(session, &f.value, None, base)?;
    let size = if ty == "BoolProperty" {
        0
    } else {
        value.len() as i32
    };
    let name = session.ensure_name_with_flags(&f.name, NAME_LOAD_MASK);
    let type_idx = session.ensure_name_with_flags(ty, NAME_LOAD_MASK);
    let mut out = Vec::new();
    for v in [name, 0, type_idx, 0, size, f.array_index] {
        out.extend_from_slice(&v.to_le_bytes());
    }
    if let Some(s) = sname {
        let i = session.ensure_name_with_flags(s, NAME_LOAD_MASK);
        out.extend_from_slice(&i.to_le_bytes());
        out.extend_from_slice(&0i32.to_le_bytes());
    }
    out.extend_from_slice(&value);
    Ok(out)
}

/// The donor element's tags as (lowercase name, array index, raw tag bytes).
fn donor_fields(session: &PatchSession, d: &DonorElement) -> Result<Vec<(String, i32, Vec<u8>)>> {
    let idx = export_index(session, d.export)?;
    let data = session.export_data(idx)?;
    let (tags, _) = walk(session, data, list_start(session, idx)?)?;
    let arr = tags
        .iter()
        .find(|t| t.name.eq_ignore_ascii_case(&d.name) && t.array_index == 0)
        .ok_or_else(|| {
            bad(format!(
                "donor export {} has no property {}",
                d.export, d.name
            ))
        })?;
    let count = array_count(data, &arr.value)?;
    let mut pos = arr.value.start + 4;
    for i in 0..count {
        let (fields, none) = walk(session, data, pos)?;
        let end = none + 8;
        if end > arr.value.end {
            return Err(bad(format!("donor {} is not a struct array", d.name)));
        }
        if i == d.index {
            return Ok(fields
                .iter()
                .map(|t| {
                    (
                        t.name.to_lowercase(),
                        t.array_index,
                        data[t.start..t.end].to_vec(),
                    )
                })
                .collect());
        }
        pos = end;
    }
    Err(bad(format!(
        "donor {} has {count} elements, no element {}",
        d.name, d.index
    )))
}

fn array_count(data: &[u8], value: &std::ops::Range<usize>) -> Result<usize> {
    let v = &data[value.clone()];
    let n = v.get(..4).map_or(-1, LittleEndian::read_i32);
    usize::try_from(n).map_err(|_| bad("array value has no count"))
}

/// One element: the donor's tags with `fields` replacing or appending, then `None`.
fn element_bytes(
    session: &mut PatchSession,
    base: Option<&DonorElement>,
    fields: &[FieldEdit],
) -> Result<Vec<u8>> {
    let donor = match base {
        Some(d) => donor_fields(session, d)?,
        None => Vec::new(),
    };
    let mut tags = donor.clone();
    for f in fields {
        let key = f.name.to_lowercase();
        // An append encodes with no existing value, so it would replace the
        // donor's items with the new ones only. Refused, not merged.
        let appends = matches!(
            f.value,
            PropertyEdit::ObjectArrayAppend(_) | PropertyEdit::StructArrayAppend { .. }
        );
        if appends
            && donor
                .iter()
                .any(|(n, i, _)| *n == key && *i == f.array_index)
        {
            return Err(bad(format!(
                "{}: an append inside a donor element would drop the donor's items; not supported",
                f.name
            )));
        }
        let bytes = field_bytes(session, f, None)?;
        match tags
            .iter_mut()
            .find(|(n, i, _)| *n == key && *i == f.array_index)
        {
            Some(slot) => slot.2 = bytes,
            None => tags.push((key, f.array_index, bytes)),
        }
    }
    let mut out: Vec<u8> = tags.into_iter().flat_map(|t| t.2).collect();
    let none = session.ensure_name_with_flags("None", NAME_LOAD_MASK);
    out.extend_from_slice(&none.to_le_bytes());
    out.extend_from_slice(&0i32.to_le_bytes());
    Ok(out)
}

/// Raw `Vector` (f32 x3) or `Rotator` (i32 x3) from named fields; absent ones are 0.
fn atomic_bytes(struct_name: &str, fields: &[FieldEdit]) -> Result<Vec<u8>> {
    let names: [&str; 3] = match struct_name {
        "Vector" => ["X", "Y", "Z"],
        "Rotator" => ["Pitch", "Yaw", "Roll"],
        other => {
            return Err(bad(format!(
                "atomic struct {other} is not supported (only Vector and Rotator)"
            )))
        }
    };
    let mut out = Vec::with_capacity(12);
    for n in names {
        let f = fields.iter().find(|f| f.name.eq_ignore_ascii_case(n));
        match (struct_name, f.map(|f| &f.value)) {
            ("Vector", None) => out.extend_from_slice(&0f32.to_le_bytes()),
            ("Vector", Some(PropertyEdit::Float(x))) => out.extend_from_slice(&x.to_le_bytes()),
            ("Rotator", None) => out.extend_from_slice(&0i32.to_le_bytes()),
            ("Rotator", Some(PropertyEdit::Int(x))) => out.extend_from_slice(&x.to_le_bytes()),
            _ => {
                return Err(bad(format!(
                    "{struct_name}.{n} needs a Float (Vector) or Int (Rotator)"
                )))
            }
        }
    }
    if let Some(f) = fields
        .iter()
        .find(|f| !names.iter().any(|n| f.name.eq_ignore_ascii_case(n)))
    {
        return Err(bad(format!("{struct_name} has no field {}", f.name)));
    }
    Ok(out)
}

/// Refuses `vector` or `rotator` spelled in another case: the name table
/// dedupes case-insensitively, so such a tag would be stored under the
/// existing `Vector`/`Rotator` name with the tagged layout.
fn check_atomic_case(struct_name: &str) -> Result<()> {
    let wrong_case = (struct_name.eq_ignore_ascii_case("Vector") && struct_name != "Vector")
        || (struct_name.eq_ignore_ascii_case("Rotator") && struct_name != "Rotator");
    if wrong_case {
        return Err(bad(format!(
            "write the struct name as Vector or Rotator, not {struct_name}"
        )));
    }
    Ok(())
}

/// Value bytes of a struct property.
pub(super) fn encode_struct(
    session: &mut PatchSession,
    struct_name: &str,
    base: Option<&DonorElement>,
    fields: &[FieldEdit],
) -> Result<Vec<u8>> {
    check_atomic_case(struct_name)?;
    if struct_name == "Vector" || struct_name == "Rotator" {
        if base.is_some() {
            return Err(bad(format!(
                "{struct_name} is atomic and takes no donor element"
            )));
        }
        return atomic_bytes(struct_name, fields);
    }
    if let Some(n) = UNSUPPORTED_ATOMIC
        .iter()
        .find(|n| n.eq_ignore_ascii_case(struct_name))
    {
        return Err(bad(format!(
            "atomic struct {n} is not supported (only Vector and Rotator)"
        )));
    }
    element_bytes(session, base, fields)
}

/// Value bytes of a struct array: `existing` (the current value, if the
/// property is present) kept whole, with the new elements after it.
pub(super) fn encode_struct_array_append(
    session: &mut PatchSession,
    struct_name: &str,
    base: Option<&DonorElement>,
    elements: &[Vec<FieldEdit>],
    existing: Option<&[u8]>,
) -> Result<Vec<u8>> {
    check_atomic_case(struct_name)?;
    if matches!(struct_name, "Vector" | "Rotator")
        || UNSUPPORTED_ATOMIC
            .iter()
            .any(|n| n.eq_ignore_ascii_case(struct_name))
    {
        return Err(bad(format!(
            "{struct_name} is atomic: a struct array of it is not supported"
        )));
    }
    let (count, kept): (usize, &[u8]) = match existing {
        Some(v) => {
            check_struct_array(session, v)?;
            (LittleEndian::read_i32(v) as usize, &v[4..])
        }
        None => (0, &[]),
    };
    let mut body = kept.to_vec();
    for fields in elements {
        body.extend_from_slice(&element_bytes(session, base, fields)?);
    }
    let mut out = ((count + elements.len()) as i32).to_le_bytes().to_vec();
    out.extend_from_slice(&body);
    Ok(out)
}

/// `value` must be a count and exactly that many tagged-list elements.
pub(super) fn check_struct_array(session: &PatchSession, value: &[u8]) -> Result<()> {
    let not = || bad("existing property is an array but not a struct array");
    let count = value.get(..4).map_or(-1, LittleEndian::read_i32);
    if count < 0 {
        return Err(not());
    }
    let mut pos = 4;
    for _ in 0..count {
        // A scalar array's bytes are not a valid tagged list; walk errors.
        let (_, none) = walk(session, value, pos).map_err(|_| not())?;
        pos = none + 8;
    }
    if pos != value.len() {
        return Err(not());
    }
    Ok(())
}
