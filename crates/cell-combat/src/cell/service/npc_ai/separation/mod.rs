//! NPC separation (NM-B12, D-NM31; RECONSTRUCTED): several NPCs on one
//! target do not stand inside each other or the target. `policy` is the
//! pure geometry; the glue that reads the `SpaceManager` comes with NM-B12b.

// NM-B12b and NM-B12c call these; NM-B12c removes this attribute.
#[cfg_attr(not(test), allow(dead_code))]
mod policy;
#[cfg(test)]
mod tests;
