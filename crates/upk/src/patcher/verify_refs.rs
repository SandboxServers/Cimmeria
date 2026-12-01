//! Object refs inside a tagged property list, for `verify` check 5. Structs
//! and arrays are walked: an array is a ref list or a struct array, by its
//! size and count (see [`collect_refs`]).

use byteorder::{ByteOrder, LittleEndian};

use super::property_remap::SCALAR_ARRAYS;
use crate::names::NameEntry;
use crate::package::Package;
use crate::properties::{
    parse_tagged_properties_strict, parse_tagged_properties_with_end, PropValue, TaggedProperty,
};

/// Object refs in the tagged list at `start`, recursing into structs,
/// ref-list arrays and struct arrays.
pub(super) fn refs_in(data: &[u8], start: usize, names: &[NameEntry]) -> Vec<i32> {
    let (props, _) = parse_tagged_properties_with_end(data, start, names);
    let mut refs = Vec::new();
    collect_refs(&props, names, &mut refs);
    refs
}

/// Object refs in `props`, recursing into structs and into arrays. An array
/// named in `SCALAR_ARRAYS` (a float array such as TargetWeight) is skipped first,
/// because 1.0f has the bytes of a one-element ref list. An array of
/// `4 + 4 * count` bytes is a ref list. Otherwise it is a struct array when its
/// count is followed by that many tagged lists, each closed by its own `None`,
/// filling the bytes exactly; each element is walked in turn. Any other array
/// is skipped. The two array rules never both match for a count above 0: a
/// struct array is at least `4 + 8 * count` bytes (one `None` FName per
/// element), and a ref list is exactly `4 + 4 * count`.
pub(super) fn collect_refs(props: &[TaggedProperty], names: &[NameEntry], refs: &mut Vec<i32>) {
    for prop in props {
        match &prop.value {
            PropValue::Object(r) => refs.push(*r),
            PropValue::Struct { data, .. } => refs.extend(refs_in(data, 0, names)),
            // A float array is 4 + 4 * count bytes like a ref list, so its
            // name decides: its elements are not refs (TargetWeight 1.0f reads as
            // 1065353216). Same list the remapper copies through.
            PropValue::Array(_) if SCALAR_ARRAYS.iter().any(|(n, _)| *n == prop.name) => {}
            PropValue::Array(bytes) => {
                if let Some(list) = ref_list(bytes) {
                    refs.extend(list);
                } else if let Some(elements) = struct_array(bytes, names) {
                    for element in &elements {
                        collect_refs(element, names, refs);
                    }
                }
            }
            _ => {}
        }
    }
}

/// The elements of an array read as object refs, when its size is `4 + 4 * count`.
fn ref_list(bytes: &[u8]) -> Option<Vec<i32>> {
    if bytes.len() < 4 {
        return None;
    }
    let count = LittleEndian::read_i32(bytes);
    if count < 0 || 4 + 4 * count as usize != bytes.len() {
        return None;
    }
    Some(
        (4..bytes.len())
            .step_by(4)
            .map(|at| LittleEndian::read_i32(&bytes[at..]))
            .collect(),
    )
}

/// The property lists of an array read as a struct array: a count, then that
/// many tagged lists, each closed by its own `None`, ending at the last byte.
fn struct_array(bytes: &[u8], names: &[NameEntry]) -> Option<Vec<Vec<TaggedProperty>>> {
    if bytes.len() < 4 {
        return None;
    }
    let count = usize::try_from(LittleEndian::read_i32(bytes)).ok()?;
    let mut pos = 4;
    let mut elements = Vec::new();
    for _ in 0..count {
        // Each closed element is at least 8 bytes, so a bad count ends here.
        let (props, end) = parse_tagged_properties_strict(bytes, pos, names)?;
        elements.push(props);
        pos = end;
    }
    (pos == bytes.len()).then_some(elements)
}

/// The class of the object a ref resolves to: an export's class name, or an
/// import's class name. `None` when the ref is out of range.
pub(super) fn object_class(package: &Package, r: i32) -> Option<String> {
    if r > 0 {
        package
            .exports
            .get(r as usize - 1)
            .map(|e| package.export_class_name(e).to_string())
    } else {
        let index = usize::try_from(-(r as i64) - 1).ok()?;
        package.imports.get(index).map(|i| i.class_name.clone())
    }
}
