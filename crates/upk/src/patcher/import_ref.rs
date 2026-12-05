//! Object-import refs written as property values (`PropertyEdit::Import`).
//! TEST ONLY / NOT TESTED LIVE.

use serde::Deserialize;

use super::export_create::ensure_import;
use super::PatchSession;
use crate::error::{Result, UpkError};

/// `package.name` of class `class_package.class`, e.g. Straegis-VFX.Str-TitanHeart
/// of Engine.ParticleSystem. Only a top-level object of a package (no groups).
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ImportRef {
    /// Package name, e.g. `Straegis-VFX`.
    pub package: String,
    /// Class package, e.g. `Engine`.
    pub class_package: String,
    /// Class name, e.g. `ParticleSystem`.
    pub class: String,
    /// Object name, e.g. `Str-TitanHeart`.
    pub name: String,
}

/// The import ref of `r`: `Core.Package <package>` (outer 0) and then
/// `<class_package>.<class> <name>` (outer = that package import), each
/// appended only when missing, so a second use adds nothing. Refuses an empty
/// field, and a `.` in `package` or `name` (a dotted name would need groups).
pub(super) fn ensure_object_import(session: &mut PatchSession, r: &ImportRef) -> Result<i32> {
    let fields = [
        ("package", &r.package),
        ("class_package", &r.class_package),
        ("class", &r.class),
        ("name", &r.name),
    ];
    for (field, value) in fields {
        if value.is_empty() {
            return Err(UpkError::Parse(format!("Import {field} is empty")));
        }
    }
    for (field, value) in [("package", &r.package), ("name", &r.name)] {
        if value.contains('.') {
            return Err(UpkError::Parse(format!(
                "Import {field} '{value}' has a '.' (groups are not supported)"
            )));
        }
    }
    let pkg = ensure_import(session, ("Core", "Package"), 0, None, &r.package);
    Ok(ensure_import(
        session,
        (&r.class_package, &r.class),
        pkg,
        Some(&r.package),
        &r.name,
    ))
}
