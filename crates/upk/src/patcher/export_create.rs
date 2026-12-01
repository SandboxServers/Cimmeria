//! New exports in a package that has no `Level`: one object built from tagged
//! properties or a copy of a stock export, and a whole subtree cloned from
//! another package (or another session of the same file).
//!
//! Nothing here touches the level's actor array: an actor cannot be created or
//! cloned by this module (the object would exist but never spawn). A new
//! export's depends list is its own, plus an entry in its parent's list when the
//! caller names one: the engine's linker reads those lists, and K16 owns the
//! table (`PatchSession::add_depends`).
//!
//! Known limits, kept honest because the K14 verifier shares them:
//! - A `Properties` body is an `Object`: NetIndex -1, then its tagged
//!   properties, then `None`. A new component or actor is refused: a component
//!   needs its TemplateOwnerClass prefix (`CloneOf` a donor component instead),
//!   and an actor needs a level.
//! - `CloneOf` and `clone_subtree` copy a class's native tail only when K11's
//!   `tail_copies_verbatim` allows it; any other tail is refused.

use std::collections::HashMap;

use byteorder::{ByteOrder, LittleEndian};
use serde::Deserialize;

use super::object_clone::{children_of, clone_plain, tail_copies_verbatim, Kind};
use super::property_remap::Remapper;
use super::property_write::{apply_edits, export_index, list_start, parse_edits, walk};
use super::raw_tables::{RawExport, RawImport};
use super::struct_write::{field_bytes, FieldEdit};
use super::verify::{verify, Expect, VerifyReport};
use super::verify_refs;
use super::{PatchSession, NAME_LOAD_MASK};
use crate::error::{Result, UpkError};
use crate::package::Package;

fn bad<T>(msg: impl Into<String>) -> Result<T> {
    Err(UpkError::Parse(msg.into()))
}

/// `RF_HasStack`: the object serializes an `FStateFrame` first (as in `layout`).
const RF_HAS_STACK: u64 = 0x0200_0000_0000_0000;

/// What the new export's serial data is.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub enum ExportBody {
    /// The bytes of stock export `export` (1-based), NetIndex set to -1.
    CloneOf { export: i32 },
    /// NetIndex -1, tagged properties, then `None`; no tail.
    Properties(Vec<FieldEdit>),
}

/// One export to append.
#[derive(Debug, Clone, Deserialize)]
pub struct NewExport {
    pub name: String,
    /// Class object name, e.g. `StaticMeshComponent`.
    pub class: String,
    /// Package the class lives in, e.g. `Engine`. Its import is appended when
    /// the package has none.
    pub class_package: String,
    /// 1-based export ref of the outer, 0 for the package.
    pub outer: i32,
    /// Archetype ref: 0, an export, or an import.
    #[serde(default)]
    pub archetype: i32,
    #[serde(default)]
    pub object_flags: u64,
    pub body: ExportBody,
    /// Refs for the new export's own depends list.
    #[serde(default)]
    pub depends: Vec<i32>,
    /// An export whose depends list gets the new export added.
    #[serde(default)]
    pub depends_parent: Option<i32>,
}

/// An import by (class package, class, parent name, name), appended when absent.
fn ensure_import(
    s: &mut PatchSession,
    class: (&str, &str),
    outer: i32,
    parent: Option<&str>,
    name: &str,
) -> i32 {
    let chain = parent.map_or(String::new(), |p| format!("{p}."));
    let key = format!("{}.{}|{chain}{name}", class.0, class.1).to_lowercase();
    if let Some(&r) = s.import_lookup.get(&key) {
        return r;
    }
    let mut n = |text: &str| (s.ensure_name_with_flags(text, NAME_LOAD_MASK), 0);
    let entry = RawImport {
        class_package: n(class.0),
        class_name: n(class.1),
        outer,
        object_name: n(name),
    };
    s.imports.push(entry);
    let r = -(s.imports.len() as i32);
    s.import_lookup.insert(key, r);
    r
}

/// The import ref of class `class` in package `package`: `Core.Package` and
/// `Core.Class` entries, each appended only when missing, so a second export of
/// the same class adds nothing.
fn class_import(s: &mut PatchSession, package: &str, class: &str) -> i32 {
    let pkg = ensure_import(s, ("Core", "Package"), 0, None, package);
    ensure_import(s, ("Core", "Class"), pkg, Some(package), class)
}

/// A ref that already exists: 0, an export, or an import.
fn ref_exists(s: &PatchSession, r: i32) -> bool {
    match r {
        0 => true,
        r if r > 0 => r as usize <= s.export_count(),
        r => r.unsigned_abs() as usize <= s.imports.len(),
    }
}

/// Refuses a donor whose refs reach itself or an export under it (its outer
/// chain, recursively). `CloneOf` copies one object, so those refs would still
/// point at the donor; `clone_subtree` remaps them instead.
fn refuse_self_refs(s: &PatchSession, index: usize, data: &[u8], start: usize) -> Result<()> {
    let mut inside = vec![index];
    let mut at = 0;
    while at < inside.len() {
        for child in children_of(s, inside[at]) {
            if !inside.contains(&child) {
                inside.push(child);
            }
        }
        at += 1;
    }
    let refs = verify_refs::refs_in(data, start, &s.package.names);
    if let Some(r) = refs
        .iter()
        .find(|&&r| r > 0 && inside.contains(&(r as usize - 1)))
    {
        return bad(format!(
            "export {} refers to export {r} inside itself; CloneOf copies one object, use clone_subtree",
            index + 1
        ));
    }
    Ok(())
}

/// A stock export's bytes ready to copy: (data with NetIndex -1, end of its
/// property list). The tail after `end` is refused unless K11 allows it.
fn donor_bytes(s: &PatchSession, class: &str, export: i32) -> Result<(Vec<u8>, usize)> {
    let index = export_index(s, export)?;
    if Kind::of(s, index)? == Kind::Actor {
        return bad(format!(
            "export {export} is an actor; CloneOf needs a level for it"
        ));
    }
    let mut data = s.export_data(index)?.to_vec();
    let start = list_start(s, index)?;
    refuse_self_refs(s, index, &data, start)?;
    let (_, none_at) = walk(s, &data, start)?;
    let end = none_at + 8;
    if !tail_copies_verbatim(class, &data[end..]) {
        return bad(format!(
            "export {export} has {} bytes of post-property data the cloner does not understand",
            data.len() - end
        ));
    }
    let net_index_at = Kind::of(s, index)?.layout().1;
    if data.len() >= net_index_at + 4 {
        LittleEndian::write_i32(&mut data[net_index_at..], -1);
    }
    Ok((data, end))
}

/// Length of the native tail a `CloneOf` of `export` would carry.
pub fn donor_tail_len(s: &PatchSession, class: &str, export: i32) -> Result<u32> {
    let (data, end) = donor_bytes(s, class, export)?;
    Ok((data.len() - end) as u32)
}

fn properties_bytes(s: &mut PatchSession, fields: &[FieldEdit]) -> Result<Vec<u8>> {
    let mut seen: Vec<(String, i32)> = Vec::new();
    let mut out = (-1i32).to_le_bytes().to_vec();
    for f in fields {
        let key = (f.name.to_lowercase(), f.array_index);
        if seen.contains(&key) {
            return bad(format!("property {} is given twice", f.name));
        }
        seen.push(key);
        out.extend(field_bytes(s, f)?);
    }
    let none = s.ensure_name_with_flags("None", NAME_LOAD_MASK);
    out.extend_from_slice(&none.to_le_bytes());
    out.extend_from_slice(&0i32.to_le_bytes());
    Ok(out)
}

/// Appends one export and returns its 1-based ref. Adds the class import (and
/// its `Package` import) when the package lacks them, writes the new export's
/// depends list from `spec.depends`, and adds it to `spec.depends_parent`'s.
pub fn create_export(session: &mut PatchSession, spec: &NewExport) -> Result<i32> {
    if spec.outer < 0 || spec.outer as usize > session.export_count() {
        return bad(format!("outer {} is not an export or 0", spec.outer));
    }
    if !ref_exists(session, spec.archetype) {
        return bad(format!("archetype {} does not exist", spec.archetype));
    }
    if let Some(&d) = spec
        .depends
        .iter()
        .find(|&&d| d == 0 || !ref_exists(session, d))
    {
        return bad(format!("depends ref {d} does not exist"));
    }
    if let Some(p) = spec.depends_parent {
        if p < 1 || p as usize > session.export_count() {
            return bad(format!("depends_parent {p} is not an export"));
        }
    }
    let (data, export_flags) = match &spec.body {
        ExportBody::CloneOf { export } => {
            let donor = export_index(session, *export)?;
            let flags = session.raw_export(donor)?.export_flags;
            (donor_bytes(session, &spec.class, *export)?.0, flags)
        }
        ExportBody::Properties(fields) => {
            // The prefix a Properties body cannot write: an FStateFrame (actor)
            // or a TemplateOwnerClass (component) comes before the NetIndex.
            if spec.object_flags & RF_HAS_STACK != 0 {
                return bad("a new actor needs a level");
            }
            if spec.class.ends_with("Component") {
                return bad(
                    "a new component needs its template prefix; use CloneOf of a donor component",
                );
            }
            (properties_bytes(session, fields)?, 0)
        }
    };
    let class_index = class_import(session, &spec.class_package, &spec.class);
    let name_index = session.ensure_name_with_flags(&spec.name, NAME_LOAD_MASK);
    let number = session.free_name_number(spec.outer, name_index, 0)?;
    let generations = session
        .exports
        .first()
        .map_or(0, |(e, _)| e.gen_net_obj_count.len());
    let entry = RawExport {
        class_index,
        super_index: 0,
        outer: spec.outer,
        object_name: (name_index, number),
        archetype: spec.archetype,
        object_flags: spec.object_flags,
        serial_size: 0,
        serial_offset: 0,
        component_map: Vec::new(),
        export_flags,
        gen_net_obj_count: vec![0; generations],
        package_guid: [0; 4],
    };
    let new_ref = session.add_export(entry, data);
    for &d in &spec.depends {
        session.add_depends(new_ref, d)?;
    }
    if let Some(p) = spec.depends_parent {
        session.add_depends(p, new_ref)?;
    }
    Ok(new_ref)
}

/// Clones source export `root` (1-based) and every export outered to it under
/// `outer` in `target`, returning the new refs, root first, in depth-first
/// order. Refs between the cloned objects follow them; refs to imports are
/// mapped (appended when missing); a ref to anything else in `source` is an
/// error. Each clone's depends list is the source's, run through the same map.
/// The caller wires the root into its parent's lists (`add_depends`).
/// [`clone_subtree_mapped`] redirects refs to source exports outside the
/// subtree to existing target exports (1-based pairs).
pub fn clone_subtree(
    target: &mut PatchSession,
    source: &PatchSession,
    root: i32,
    outer: i32,
    rename: Option<&str>,
) -> Result<Vec<i32>> {
    clone_subtree_mapped(target, source, root, outer, rename, &[])
}

/// [`clone_subtree`] with explicit redirects for refs outside the subtree:
/// `mapped` redirects refs to source exports outside the subtree to existing
/// target exports (1-based pairs).
pub fn clone_subtree_mapped(
    target: &mut PatchSession,
    source: &PatchSession,
    root: i32,
    outer: i32,
    rename: Option<&str>,
    mapped: &[(i32, i32)],
) -> Result<Vec<i32>> {
    if root < 1
        || root as usize > source.export_count()
        || source.raw_export(root as usize - 1).is_err()
    {
        return bad(format!("source export {root} does not exist"));
    }
    if outer < 1 || outer as usize > target.export_count() {
        return bad(format!("outer {outer} is not an export of the target"));
    }
    let src_outer = source.raw_export(root as usize - 1)?.outer;
    if src_outer < 1 {
        return bad(format!("source export {root} is not outered to an export"));
    }

    // Depth-first: every parent is numbered before its children.
    let mut order = Vec::new();
    let mut stack = vec![root as usize - 1];
    while let Some(index) = stack.pop() {
        if order.contains(&index) {
            return bad(format!("source export {} is reached twice", index + 1));
        }
        order.push(index);
        stack.extend(children_of(source, index).into_iter().rev());
    }

    let first_ref = target.next_export_ref();
    let mut export_map: HashMap<i32, i32> = HashMap::new();
    export_map.insert(src_outer, outer);
    let mut seen: Vec<i32> = Vec::new();
    for &(s, t) in mapped {
        if s < 1
            || s as usize > source.export_count()
            || t < 1
            || t as usize > target.export_count()
        {
            return bad(format!("map pair {s}:{t} is out of range"));
        }
        if s == src_outer || order.contains(&(s as usize - 1)) {
            return bad(format!("source export {s} is both cloned and mapped"));
        }
        if seen.contains(&s) {
            return bad(format!("source export {s} is mapped twice"));
        }
        seen.push(s);
        export_map.insert(s, t);
    }
    for (n, &index) in order.iter().enumerate() {
        export_map.insert(index as i32 + 1, first_ref + n as i32);
    }
    // Free numbers are looked up before the clones exist, so a rename to the
    // root's own name does not collide with the clone itself.
    let renamed = rename.map(|r| {
        let idx = target.ensure_name_with_flags(r, NAME_LOAD_MASK);
        target.free_name_number(outer, idx, 0).map(|n| (idx, n))
    });
    let renamed = renamed.transpose()?;

    let mut refs = Vec::with_capacity(order.len());
    for (n, &index) in order.iter().enumerate() {
        let cloned = clone_plain(target, source, &export_map, index, n == 0)?;
        if cloned.target_ref != first_ref + n as i32 {
            return bad(format!(
                "clone of export {} landed on the wrong ref",
                index + 1
            ));
        }
        refs.push(cloned.target_ref);
    }
    if let Some(name) = renamed {
        let at = first_ref as usize - 1 - target.exports.len();
        target.new_exports[at].0.object_name = name;
    }

    // Depends last: a list may name a sibling that did not exist yet.
    for (n, &index) in order.iter().enumerate() {
        for dep in source.depends_list(index as i32 + 1)? {
            let mapped = Remapper {
                source,
                target: &mut *target,
                export_map: &export_map,
            }
            .object(dep)?;
            target.add_depends(first_ref + n as i32, mapped)?;
        }
    }
    Ok(refs)
}

/// What a spec file created.
#[derive(Debug)]
pub struct SpecOutcome {
    /// (spec name, 1-based ref) in creation order.
    pub created: Vec<(String, i32)>,
    /// Created refs plus every stock export an edit changed (1-based).
    pub touched: Vec<i32>,
    /// One per created export: its class, and the donor's tail length for a `CloneOf`.
    pub expect: Vec<Expect>,
}

/// Replaces `"@name"` (a JSON string) with the ref `name` was given.
fn substitute(text: &str, names: &[(String, i32)]) -> String {
    let mut out = text.to_string();
    for (name, r) in names {
        out = out.replace(&format!("\"@{name}\""), &r.to_string());
    }
    out
}

/// Creates every export in a JSON list of [`NewExport`], applies an optional
/// edit list (`set-properties` format) and reports what `verify` must check.
/// `"@name"` in a later spec entry or in the edits stands for the ref of the
/// export an earlier entry created. Edits cannot target a new export: the
/// property writers only edit stock exports.
pub fn apply_spec(
    session: &mut PatchSession,
    spec_json: &str,
    edits_json: Option<&str>,
    mut report: impl FnMut(String),
) -> Result<SpecOutcome> {
    let items: Vec<serde_json::Value> = serde_json::from_str(spec_json)
        .map_err(|e| UpkError::Parse(format!("export spec: {e}")))?;
    let mut created: Vec<(String, i32)> = Vec::new();
    let mut expect = Vec::new();
    for (n, item) in items.iter().enumerate() {
        let text = substitute(&item.to_string(), &created);
        let spec: NewExport = serde_json::from_str(&text)
            .map_err(|e| UpkError::Parse(format!("export spec entry {n}: {e}")))?;
        if created.iter().any(|(n, _)| n == &spec.name) {
            return bad(format!(
                "export spec entry {n}: name {} is already used; \"@name\" must be unambiguous",
                spec.name
            ));
        }
        let new_ref = create_export(session, &spec)?;
        let tail_bytes = match spec.body {
            ExportBody::CloneOf { export } => Some(donor_tail_len(session, &spec.class, export)?),
            ExportBody::Properties(_) => None,
        };
        expect.push(Expect {
            export: new_ref,
            class: Some(spec.class.clone()),
            tail_bytes,
        });
        report(format!(
            "created {} ({}) as export {new_ref}",
            spec.name, spec.class
        ));
        created.push((spec.name, new_ref));
    }
    let mut touched: Vec<i32> = created.iter().map(|c| c.1).collect();
    if let Some(json) = edits_json {
        let edits = parse_edits(&substitute(json, &created))?;
        for index in apply_edits(session, &edits, &mut report)? {
            touched.push(index as i32 + 1);
        }
    }
    touched.sort_unstable();
    touched.dedup();
    Ok(SpecOutcome {
        created,
        touched,
        expect,
    })
}

/// The `create-exports` run: applies the spec to `input`, writes the result to
/// `{output}.partial`, verifies it against `input`, and renames it to `output`
/// only when every check passes. A failed check removes the scratch file, so no
/// output is left behind. `report` gets the spec and edit lines as they happen.
pub fn create_verified(
    input: &str,
    output: &str,
    spec_json: &str,
    edits_json: Option<&str>,
    report: impl FnMut(String),
) -> Result<VerifyReport> {
    let scratch = format!("{output}.partial");
    // The scratch file is written before the check, so it must never be the input.
    // Two missing paths do not count as the same file: both canonicalize to Err.
    if matches!(
        (
            std::path::Path::new(input).canonicalize(),
            std::path::Path::new(&scratch).canonicalize()
        ),
        (Ok(a), Ok(b)) if a == b
    ) {
        return bad(format!("{scratch} is the input; choose another output"));
    }
    let mut session = PatchSession::open(input)?;
    let made = apply_spec(&mut session, spec_json, edits_json, report)?;
    let bytes = session.finish()?;
    std::fs::write(&scratch, &bytes)?;
    let verdict = Package::open(input).and_then(|stock| {
        let patched = Package::open(&scratch)?;
        verify(&stock, &patched, &made.touched, &made.expect)
    });
    let report = match verdict {
        Ok(report) if report.ok => report,
        other => {
            let _ = std::fs::remove_file(&scratch);
            return other;
        }
    };
    std::fs::rename(&scratch, output)?;
    Ok(report)
}
