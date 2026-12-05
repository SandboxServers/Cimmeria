//! Where an export's serialized properties start.

use crate::exports::ExportEntry;
use crate::package::Package;

/// `RF_HasStack`: the object serializes an `FStateFrame` first. Set on every actor.
const RF_HAS_STACK: u64 = 0x0200_0000_0000_0000;

/// Classes whose name ends in `Component` but which serialize only `NetIndex`
/// before their tags (no `TemplateOwnerClass`). `BodyComponent`:
/// MOB_StraegisTitan00 is NetIndex then `BodyVisuals` at +4, and its sizes add
/// up to the export only from +4 (ORIGINAL CLIENT VERIFIED, NM-K04-T3).
const NET_INDEX_ONLY_COMPONENTS: [&str; 1] = ["BodyComponent"];

/// True when an export of `class_name` starts with `TemplateOwnerClass` and
/// `NetIndex` (8 bytes): a `*Component` class that is not in
/// `NET_INDEX_ONLY_COMPONENTS`. Compared without case.
pub fn has_template_prefix(class_name: &str) -> bool {
    class_name.ends_with("Component")
        && !NET_INDEX_ONLY_COMPONENTS
            .iter()
            .any(|c| c.eq_ignore_ascii_case(class_name))
}

/// Offset of the first property tag in an export's serial data: 32 with
/// RF_HasStack (FStateFrame, NetIndex), 8 when `has_template_prefix`
/// (TemplateOwnerClass, NetIndex), else 4 (NetIndex). The same rule as
/// `Kind::layout` and `property_write::list_start`.
pub(super) fn props_start(package: &Package, export: &ExportEntry) -> usize {
    if export.object_flags & RF_HAS_STACK != 0 {
        32
    } else if has_template_prefix(package.export_class_name(export)) {
        8
    } else {
        4
    }
}
