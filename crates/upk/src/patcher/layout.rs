//! Where an export's serialized properties start.

use crate::exports::ExportEntry;
use crate::package::Package;

/// `RF_HasStack`: the object serializes an `FStateFrame` first. Set on every actor.
const RF_HAS_STACK: u64 = 0x0200_0000_0000_0000;

/// Offset of the first property tag in an export's serial data: 32 with
/// RF_HasStack (FStateFrame, NetIndex), 8 for a class whose object name ends in
/// `Component` (TemplateOwnerClass, NetIndex), else 4 (NetIndex). The same rule
/// as `Kind::layout` and `property_write::list_start`.
pub(super) fn props_start(package: &Package, export: &ExportEntry) -> usize {
    if export.object_flags & RF_HAS_STACK != 0 {
        32
    } else if package.export_class_name(export).ends_with("Component") {
        8
    } else {
        4
    }
}
