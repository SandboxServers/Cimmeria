//! Tagged property writer: the inverse of `properties::parse_tagged_properties`
//! for the property types the animation patches need.
//!
//! Works on the raw export bytes, never on `PatchSession::package`: that holds
//! the original name table only, while names this session added live in the
//! session. Tag layouts are Epic 486 (STRONGLY INFERRED from `properties.rs`
//! and `name_audit.rs`, TEST ONLY / NOT TESTED LIVE):
//!
//! ```text
//! tag   = name FName(8) type FName(8) size i32 array_index i32 [extra] value
//! Bool  = size 0, no extra, then a 4-byte value the size does not count
//! Byte  = size 1, no enum name in the tag, one raw byte
//! Struct= an 8-byte struct-name FName between the tag and the value
//! ```

use byteorder::{ByteOrder, LittleEndian};
use serde::Deserialize;

use super::struct_write::{self, DonorElement, FieldEdit};
use super::{property_values, PatchSession, NAME_LOAD_MASK};
use crate::error::{Result, UpkError};
use crate::package::Package;

/// `RF_HasStack`: the object serializes an `FStateFrame` first (same rule as
/// the name audit, which keeps its copy private).
const RF_HAS_STACK: u64 = 0x0200_0000_0000_0000;

/// The value to write. Serialized as `{"Int": 3}`, `{"NameArray": ["A"]}`,
/// `{"CopyFrom": {"export": 5}}` in an edit list.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub enum PropertyEdit {
    /// `IntProperty`, 4 bytes.
    Int(i32),
    /// `FloatProperty`, 4 bytes.
    Float(f32),
    /// `BoolProperty`: size 0 in the tag, the 4-byte value after it.
    Bool(bool),
    /// `value` is a decimal byte. `enum_name` is accepted for the edit list's
    /// sake but never written: an Epic 486 byte tag has no enum name.
    Byte { enum_name: String, value: String },
    /// `NameProperty`: the name is stored as an FName (index, number).
    Name(String),
    /// Package object reference (export > 0, import < 0).
    Object(i32),
    /// Array of names, e.g. `CachedNodeNames`.
    NameArray(Vec<String>),
    /// Raw value bytes of the same-named property on another export. Refs
    /// inside the bytes are copied as they are.
    CopyFrom { export: i32 },
    /// `StrProperty`: length-prefixed ASCII. Non-ASCII text is an error.
    Str(String),
    /// `ArrayProperty` of object refs, replaced whole.
    ObjectArray(Vec<i32>),
    /// `ArrayProperty` of object refs: the existing elements are kept and these
    /// are appended. An absent property is inserted with these elements.
    ObjectArrayAppend(Vec<i32>),
    /// `StructProperty`: tagged fields then `None`, or a raw `Vector`/`Rotator`.
    /// `base` seeds the fields from a donor element.
    Struct {
        struct_name: String,
        #[serde(default)]
        base: Option<DonorElement>,
        fields: Vec<FieldEdit>,
    },
    /// `ArrayProperty` of structs: existing elements kept, `elements` appended.
    StructArrayAppend {
        struct_name: String,
        #[serde(default)]
        base: Option<DonorElement>,
        elements: Vec<Vec<FieldEdit>>,
    },
}

/// `export` is a 1-based export ref (> 0), like the refs inside the package.
#[derive(Debug, Clone)]
pub struct PropertyTarget {
    /// 1-based export ref (> 0).
    pub export: i32,
    /// Property name, matched case-insensitively.
    pub name: String,
    /// Fixed-array element; 0 for a plain property.
    pub array_index: i32,
}

/// What `set_property` did.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Outcome {
    /// An existing tag was overwritten in place.
    Replaced,
    /// The property was absent and a new tag was added before `None`.
    Inserted,
}

/// One entry of an `edits.json` list.
#[derive(Debug, Clone, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EditSpec {
    /// Export ref or `Group.Object` path.
    pub export: ExportSpec,
    /// Property name.
    pub name: String,
    /// Fixed-array element; defaults to 0.
    #[serde(default)]
    pub array_index: i32,
    /// The value to write.
    pub value: PropertyEdit,
}

/// A 1-based export ref, or a `Group.Object` path resolved through the table.
#[derive(Debug, Clone, Deserialize)]
#[serde(untagged)]
pub enum ExportSpec {
    /// 1-based export ref.
    Index(i32),
    /// `Group.Object`, with or without the package segment.
    Path(String),
}

pub(super) struct Tag {
    pub(super) start: usize,
    pub(super) end: usize,
    pub(super) name: String,
    pub(super) array_index: i32,
    pub(super) type_name: String,
    pub(super) struct_name: Option<String>,
    pub(super) value: std::ops::Range<usize>,
}

fn bad(msg: impl Into<String>) -> UpkError {
    UpkError::Parse(msg.into())
}

/// Offset of the first tag in export `index`'s data.
pub(super) fn list_start(session: &PatchSession, index: usize) -> Result<usize> {
    let raw = session.raw_export(index)?;
    Ok(if raw.object_flags & RF_HAS_STACK != 0 {
        32
    } else if session
        .package
        .exports
        .get(index)
        .map(|e| session.package.export_class_name(e).ends_with("Component"))
        .unwrap_or(false)
    {
        8
    } else {
        4
    })
}

/// Walk one tagged list. Returns the tags and the offset of the `None` terminator.
pub(super) fn walk(session: &PatchSession, data: &[u8], start: usize) -> Result<(Vec<Tag>, usize)> {
    let mut tags = Vec::new();
    let mut pos = start;
    loop {
        if pos + 8 > data.len() {
            return Err(bad("tagged list has no None terminator"));
        }
        let name = session.name(LittleEndian::read_i32(&data[pos..]))?;
        if name == "None" {
            return Ok((tags, pos));
        }
        if pos + 24 > data.len() {
            return Err(bad("truncated property tag"));
        }
        let type_name = session.name(LittleEndian::read_i32(&data[pos + 8..]))?;
        let size = LittleEndian::read_i32(&data[pos + 16..]).max(0) as usize;
        let array_index = LittleEndian::read_i32(&data[pos + 20..]);
        let mut at = pos + 24;
        let mut struct_name = None;
        if type_name == "StructProperty" {
            if at + 8 > data.len() {
                return Err(bad("truncated struct tag"));
            }
            struct_name = Some(
                session
                    .name(LittleEndian::read_i32(&data[at..]))?
                    .to_string(),
            );
            at += 8;
        }
        let len = if type_name == "BoolProperty" { 4 } else { size };
        if at + len > data.len() {
            return Err(bad(format!("property {name} runs past the export data")));
        }
        tags.push(Tag {
            start: pos,
            end: at + len,
            name: name.to_string(),
            array_index,
            type_name: type_name.to_string(),
            struct_name,
            value: at..at + len,
        });
        pos = at + len;
    }
}

fn find<'a>(tags: &'a [Tag], target: &PropertyTarget) -> Option<&'a Tag> {
    tags.iter()
        .find(|t| t.name.eq_ignore_ascii_case(&target.name) && t.array_index == target.array_index)
}

pub(super) fn export_index(session: &PatchSession, export: i32) -> Result<usize> {
    if export <= 0 || export as usize > session.package.exports.len() {
        return Err(bad(format!("unknown export {export} (refs are 1-based)")));
    }
    Ok(export as usize - 1)
}

/// Type name, struct name and (for `CopyFrom`) the donor's value bytes. Pure
/// reads: a failure here leaves the session untouched.
fn resolve(
    session: &PatchSession,
    target: &PropertyTarget,
    edit: &PropertyEdit,
) -> Result<(String, Option<String>, Option<Vec<u8>>)> {
    let plain = |t: &str| Ok((t.to_string(), None, None));
    match edit {
        PropertyEdit::Int(_) => plain("IntProperty"),
        PropertyEdit::Float(_) => plain("FloatProperty"),
        PropertyEdit::Bool(_) => plain("BoolProperty"),
        PropertyEdit::Byte { .. } => plain("ByteProperty"),
        PropertyEdit::Name(_) => plain("NameProperty"),
        PropertyEdit::Object(_) => plain("ObjectProperty"),
        PropertyEdit::NameArray(_) => plain("ArrayProperty"),
        PropertyEdit::Str(_) => plain("StrProperty"),
        PropertyEdit::ObjectArray(_) | PropertyEdit::ObjectArrayAppend(_) => plain("ArrayProperty"),
        PropertyEdit::StructArrayAppend { .. } => plain("ArrayProperty"),
        PropertyEdit::Struct { struct_name, .. } => {
            Ok(("StructProperty".into(), Some(struct_name.clone()), None))
        }
        PropertyEdit::CopyFrom { export } => {
            let donor = export_index(session, *export)?;
            let data = session.export_data(donor)?;
            let (tags, _) = walk(session, data, list_start(session, donor)?)?;
            let tag = find(&tags, target).ok_or_else(|| {
                bad(format!(
                    "donor export {export} has no property {}[{}]",
                    target.name, target.array_index
                ))
            })?;
            Ok((
                tag.type_name.clone(),
                tag.struct_name.clone(),
                Some(data[tag.value.clone()].to_vec()),
            ))
        }
    }
}

fn name_value(session: &mut PatchSession, name: &str, out: &mut Vec<u8>) {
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
    }
    Ok(v)
}

/// Replaces the property (name + array_index) on the export, or inserts it
/// before the terminating `None` when it is absent. New names go through
/// `PatchSession::ensure_name_with_flags`; the export is written back with
/// `replace_export_data`. Errors, with the session left unchanged: unknown
/// export, a type that differs from the existing property's, a `CopyFrom`
/// donor without the property.
pub fn set_property(
    session: &mut PatchSession,
    target: &PropertyTarget,
    edit: &PropertyEdit,
) -> Result<()> {
    set_property_reporting(session, target, edit).map(|_| ())
}

/// [`set_property`], also saying whether the property was replaced or inserted.
pub fn set_property_reporting(
    session: &mut PatchSession,
    target: &PropertyTarget,
    edit: &PropertyEdit,
) -> Result<Outcome> {
    let index = export_index(session, target.export)?;
    let (type_name, struct_name, donor) = resolve(session, target, edit)?;
    let data = session.export_data(index)?.to_vec();
    let (tags, none_pos) = walk(session, &data, list_start(session, index)?)?;
    let existing = find(&tags, target);
    if let Some(t) = existing {
        let same = t.type_name == type_name
            && t.struct_name.as_deref().map(str::to_lowercase)
                == struct_name.as_deref().map(str::to_lowercase);
        if !same {
            return Err(bad(format!(
                "property {} is {}{}, not {}{}",
                t.name,
                t.type_name,
                t.struct_name
                    .as_deref()
                    .map_or(String::new(), |s| format!("({s})")),
                type_name,
                struct_name
                    .as_deref()
                    .map_or(String::new(), |s| format!("({s})")),
            )));
        }
    }
    // An ArrayProperty is only a name array if its bytes are a count and
    // that many 8-byte FNames; anything else is refused, not overwritten.
    if let (Some(t), PropertyEdit::NameArray(_)) = (existing, edit) {
        let v = &data[t.value.clone()];
        let n = if v.len() >= 4 {
            LittleEndian::read_i32(v)
        } else {
            -1
        };
        if n < 0 || v.len() != 4 + 8 * n as usize {
            return Err(bad(format!(
                "property {} is an ArrayProperty that is not a name array",
                t.name
            )));
        }
    }
    // An object-ref edit needs an existing array of 4-byte refs, or none.
    if let (Some(t), PropertyEdit::ObjectArray(_) | PropertyEdit::ObjectArrayAppend(_)) =
        (existing, edit)
    {
        property_values::object_array_refs(&data[t.value.clone()]).map_err(|_| {
            bad(format!(
                "property {} is an ArrayProperty that is not an object-ref array",
                t.name
            ))
        })?;
    }
    let base = existing.map(|t| &data[t.value.clone()]);
    let value = encode(session, edit, donor, base)?;

    let size = if type_name == "BoolProperty" {
        0
    } else {
        value.len() as i32
    };
    let mut tag = Vec::new();
    match existing {
        // The type was checked to match, so the old name and type FNames
        // (numbers included) are kept as they are.
        Some(t) => {
            tag.extend_from_slice(&data[t.start..t.start + 16]);
            tag.extend_from_slice(&size.to_le_bytes());
            tag.extend_from_slice(&target.array_index.to_le_bytes());
        }
        None => {
            let name_idx = session.ensure_name_with_flags(&target.name, NAME_LOAD_MASK);
            let type_idx = session.ensure_name_with_flags(&type_name, NAME_LOAD_MASK);
            for v in [name_idx, 0, type_idx, 0, size, target.array_index] {
                tag.extend_from_slice(&v.to_le_bytes());
            }
        }
    }
    if let Some(s) = &struct_name {
        name_value(session, s, &mut tag);
    }
    tag.extend_from_slice(&value);

    let (range, outcome) = match existing {
        Some(t) => (t.start..t.end, Outcome::Replaced),
        None => (none_pos..none_pos, Outcome::Inserted),
    };
    let mut out = data;
    out.splice(range, tag);
    session.replace_export_data(index, out)?;
    Ok(outcome)
}

/// Resolve `Group.Object` (with or without the leading package segment) to a
/// 1-based export ref. Ambiguous or unknown paths are errors.
pub fn resolve_export_path(package: &Package, path: &str) -> Result<i32> {
    let mut hits = Vec::new();
    for (i, e) in package.exports.iter().enumerate() {
        let full = package.export_full_path(e);
        let tail = full.split_once('.').map(|(_, t)| t);
        if full.eq_ignore_ascii_case(path) || tail.is_some_and(|t| t.eq_ignore_ascii_case(path)) {
            hits.push(i as i32 + 1);
        }
    }
    match hits[..] {
        [one] => Ok(one),
        [] => Err(bad(format!("no export at path '{path}'"))),
        _ => Err(bad(format!("path '{path}' matches exports {hits:?}"))),
    }
}

/// Parse an `edits.json` list; an unknown key or value type is an error.
pub fn parse_edits(json: &str) -> Result<Vec<EditSpec>> {
    serde_json::from_str(json).map_err(|e| bad(format!("edit list: {e}")))
}

/// Apply an edit list in order; stops at the first error. `report` gets one
/// line per applied edit. Returns the 0-based indices of the exports changed.
pub fn apply_edits(
    session: &mut PatchSession,
    edits: &[EditSpec],
    mut report: impl FnMut(String),
) -> Result<Vec<usize>> {
    let mut changed = Vec::new();
    for (n, e) in edits.iter().enumerate() {
        let export = match &e.export {
            ExportSpec::Index(i) => *i,
            ExportSpec::Path(p) => resolve_export_path(&session.package, p)?,
        };
        let target = PropertyTarget {
            export,
            name: e.name.clone(),
            array_index: e.array_index,
        };
        let outcome = set_property_reporting(session, &target, &e.value)
            .map_err(|err| bad(format!("edit {n} ({}): {err}", e.name)))?;
        report(format!(
            "edit {n}: export {export} {}[{}] {outcome:?}",
            e.name, e.array_index
        ));
        changed.push(export as usize - 1);
    }
    changed.sort_unstable();
    changed.dedup();
    Ok(changed)
}
