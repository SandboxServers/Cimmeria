//! Patch validation: `verify` proves that a patched package reopens, that the
//! patch only appended and replaced what it says, and that every object
//! reference a touched or new export holds points at an object of the right
//! class. Every K patch runs it before its output is zipped.
//!
//! Export refs (`touched`, [`Expect::export`]) are 1-based, as in the property
//! edits. Epic 486 array tags do not name their element type, so an
//! `ArrayProperty` is read as a list of object refs whenever its size is
//! `4 + 4 * count`, and as a struct array (each element's refs checked) when
//! its count is followed by that many `None`-closed lists (see `verify_refs`).
//! A changed or new array of other data that matches the ref-list size is
//! checked as refs too and needs checking by hand. A top-level array equal
//! byte for byte to the stock array is skipped. A touched or new export's
//! property list is read after its serialization prefix (see `layout`).

use serde::Deserialize;

use super::host_splice::read_level_actors;
use super::layout::props_start;
use super::name_audit::audit_client_names;
use super::verify_depends;
use super::verify_refs::{collect_refs, object_class};
use crate::error::{Result, UpkError};
use crate::exports::ExportEntry;
use crate::imports::ImportEntry;
use crate::package::Package;
use crate::properties::{
    parse_tagged_properties_strict, parse_tagged_properties_with_end, PropValue,
};

/// A class expectation: a reference to export `export` must resolve to an
/// object of class `class` (its object name) when one is given.
#[derive(Debug, Clone, Deserialize)]
pub struct Expect {
    /// 1-based export ref whose references are checked.
    pub export: i32,
    /// Object name of the class the referenced export must have.
    pub class: Option<String>,
    /// New export only: the exact length of its bytes after `None` (a cloned
    /// class may carry a native tail). Unset means no tail.
    #[serde(default)]
    pub tail_bytes: Option<u32>,
}

/// The outcome of [`verify`]: one line per check that ran, and whether all passed.
#[derive(Debug, Clone)]
pub struct VerifyReport {
    /// One line per check that ran, in order.
    pub lines: Vec<String>,
    /// True when every check that ran passed (the checks after the first failure do not run).
    pub ok: bool,
}

/// A check's summary when it passes, or the reason it fails.
type Outcome = std::result::Result<String, String>;

/// Parses an expectation list such as `[{"export": 40, "class": "SkeletalMesh"}]`.
pub fn parse_expect(json: &str) -> Result<Vec<Expect>> {
    serde_json::from_str(json).map_err(|e| UpkError::Parse(format!("expect list: {e}")))
}

/// Runs the seven checks in order and stops at the first failure. Checks:
///
/// 1. both packages open (every export's data reads);
/// 2. the stock name and import tables are an unchanged prefix of the patched
///    ones (appends allowed); every appended import and new export points at
///    a real entry; every stock export keeps its entry, and a touched export
///    may change only `serial_size` and `serial_offset`;
/// 3. every stock export not in `touched` has byte-identical data;
/// 4. every touched or new export reparses after its serialization prefix
///    with its `None` terminator, and its bytes after it equal the stock tail (a
///    new export carries exactly `Expect.tail_bytes` bytes, 0 when unset); a
///    touched stock `Level` may instead grow its actor list (owner and stock
///    refs unchanged, appended refs are new exports, bytes after the list
///    stock);
/// 5. every object ref in a touched or new export's properties, including
///    inside arrays and structs, is in range and matches `Expect.class`;
/// 6. `name_audit` passes on the new exports (every name loads on the client);
/// 7. the depends table holds one list per export, every stock list is a prefix of its patched list, and every added ref is in range and not repeated in its list.
///
/// Structural errors (a touched export that is not a stock export, a
/// package without a property list) are reported as failed checks, not as
/// `Err`; `Err` is reserved for an unusable expectation list.
pub fn verify(
    stock: &Package,
    patched: &Package,
    touched: &[i32],
    expect: &[Expect],
) -> Result<VerifyReport> {
    let mut report = VerifyReport {
        lines: Vec::new(),
        ok: true,
    };
    let steps: [(&str, &dyn Fn() -> Outcome); 7] = [
        ("1 open", &|| open_all(stock, patched)),
        ("2 tables", &|| tables(stock, patched, touched)),
        ("3 untouched data", &|| {
            untouched_data(stock, patched, touched)
        }),
        ("4 tails", &|| tails(stock, patched, touched, expect)),
        ("5 object refs", &|| {
            object_refs(stock, patched, touched, expect)
        }),
        ("6 names", &|| names(stock, patched)),
        ("7 depends", &|| verify_depends::check(stock, patched)),
    ];
    // Lazy on purpose: a later check does not run once an earlier one failed.
    for (step, check) in steps {
        if !record(&mut report, step, check()) {
            break;
        }
    }
    Ok(report)
}

/// Adds the line for one check; returns whether it passed.
fn record(report: &mut VerifyReport, step: &str, outcome: Outcome) -> bool {
    let (passed, detail) = match outcome {
        Ok(detail) => (true, detail),
        Err(detail) => (false, detail),
    };
    let verdict = if passed { "ok" } else { "FAILED" };
    report
        .lines
        .push(format!("check {step}: {verdict}, {detail}"));
    report.ok &= passed;
    passed
}

fn open_all(stock: &Package, patched: &Package) -> Outcome {
    for (label, package) in [("stock", stock), ("patched", patched)] {
        for (i, export) in package.exports.iter().enumerate() {
            package
                .read_export_data(export)
                .map_err(|e| format!("{label} export {} unreadable: {e}", i + 1))?;
        }
    }
    Ok(format!(
        "{} stock and {} patched exports read",
        stock.exports.len(),
        patched.exports.len()
    ))
}

fn tables(stock: &Package, patched: &Package, touched: &[i32]) -> Outcome {
    if let Some(t) = touched
        .iter()
        .find(|&&t| t < 1 || t as usize > patched.exports.len())
    {
        return Err(format!(
            "touched export {t} is not an export of the patched package"
        ));
    }
    // Prefix, not equality: patches append names (a new property or export
    // name) and imports (a new class); a stock entry never moves or changes.
    let names_kept = patched.names.len() >= stock.names.len()
        && stock
            .names
            .iter()
            .zip(&patched.names)
            .all(|(a, b)| a.name == b.name && a.flags == b.flags);
    if !names_kept {
        return Err("name table does not start with the stock table".into());
    }
    let imports_kept = patched.imports.len() >= stock.imports.len()
        && stock
            .imports
            .iter()
            .zip(&patched.imports)
            .all(|(a, b)| same_import(a, b));
    if !imports_kept {
        return Err("import table does not start with the stock table".into());
    }
    let in_range = |r: i32| r == 0 || object_class(patched, r).is_some();
    let mut new_imports = patched.imports.iter().enumerate().skip(stock.imports.len());
    if let Some((i, m)) = new_imports.find(|(_, m)| !in_range(m.package_index)) {
        return Err(format!(
            "import {} outer {} out of range",
            i + 1,
            m.package_index
        ));
    }
    for (i, e) in patched.exports.iter().enumerate().skip(stock.exports.len()) {
        let fields = [
            ("class", e.class_index),
            ("super", e.super_index),
            ("outer", e.package_index),
            ("archetype", e.archetype),
        ];
        if let Some((f, r)) = fields.iter().find(|(_, r)| !in_range(*r)) {
            return Err(format!("export {} {f} {r} out of range", i + 1));
        }
    }
    if patched.exports.len() < stock.exports.len() {
        return Err(format!(
            "patched package has {} exports, stock has {}",
            patched.exports.len(),
            stock.exports.len()
        ));
    }
    for (i, (a, b)) in stock.exports.iter().zip(&patched.exports).enumerate() {
        let number = i as i32 + 1;
        let is_touched = touched.contains(&number);
        let serial_same = a.serial_size == b.serial_size && a.serial_offset == b.serial_offset;
        if !same_entry(a, b) || (!is_touched && !serial_same) {
            return Err(format!("export {number} entry changed"));
        }
    }
    Ok(format!(
        "{} names (+{}), {} imports (+{}), {} export entries kept (+{} new)",
        stock.names.len(),
        patched.names.len() - stock.names.len(),
        stock.imports.len(),
        patched.imports.len() - stock.imports.len(),
        stock.exports.len(),
        patched.exports.len() - stock.exports.len()
    ))
}

/// Every field of an export entry except its serial size and offset.
fn same_entry(a: &ExportEntry, b: &ExportEntry) -> bool {
    a.class_index == b.class_index
        && a.super_index == b.super_index
        && a.package_index == b.package_index
        && a.object_name == b.object_name
        && a.object_name_idx == b.object_name_idx
        && a.object_name_num == b.object_name_num
        && a.archetype == b.archetype
        && a.object_flags == b.object_flags
        && a.export_flags == b.export_flags
        && a.component_map == b.component_map
        && a.gen_net_obj_count == b.gen_net_obj_count
        && a.package_guid == b.package_guid
}

fn same_import(a: &ImportEntry, b: &ImportEntry) -> bool {
    a.class_package == b.class_package
        && a.class_name == b.class_name
        && a.package_index == b.package_index
        && a.object_name == b.object_name
        && a.class_package_idx == b.class_package_idx
        && a.class_name_idx == b.class_name_idx
        && a.object_name_idx == b.object_name_idx
}

fn untouched_data(stock: &Package, patched: &Package, touched: &[i32]) -> Outcome {
    let mut identical = 0;
    for (i, (a, b)) in stock.exports.iter().zip(&patched.exports).enumerate() {
        let number = i as i32 + 1;
        if touched.contains(&number) {
            continue;
        }
        let old = stock.read_export_data(a).map_err(|e| e.to_string())?;
        let new = patched.read_export_data(b).map_err(|e| e.to_string())?;
        if old != new {
            return Err(format!("export {number} data changed but is not touched"));
        }
        identical += 1;
    }
    Ok(format!("{identical} untouched exports byte-identical"))
}

fn tails(stock: &Package, patched: &Package, touched: &[i32], expect: &[Expect]) -> Outcome {
    let mut checked = 0;
    let mut level_notes = Vec::new();
    for (index, export) in patched.exports.iter().enumerate() {
        let number = index as i32 + 1;
        let is_new = index >= stock.exports.len();
        if !is_new && !touched.contains(&number) {
            continue;
        }
        let data = patched
            .read_export_data(export)
            .map_err(|e| e.to_string())?;
        let start = list_offset(patched, export, number as usize, &data)?;
        let Some((_, end)) = parse_tagged_properties_strict(&data, start, &patched.names) else {
            return Err(format!(
                "export {number} does not reparse: no None terminator"
            ));
        };
        let tail = &data[end..];
        if is_new {
            let wanted = expect
                .iter()
                .filter(|e| e.export == number)
                .find_map(|e| e.tail_bytes)
                .unwrap_or(0);
            if tail.len() != wanted as usize {
                return Err(format!(
                    "new export {number} native tail is {} bytes, expected {wanted}",
                    tail.len()
                ));
            }
            checked += 1;
            continue;
        }
        if stock.export_class_name(&stock.exports[index]) == "Level" {
            level_notes.push(level_splice(stock, patched, index, &data, end)?);
            checked += 1;
            continue;
        }
        let expected = stock_tail(stock, index)?;
        if tail != expected.as_slice() {
            return Err(format!(
                "export {number} native tail is {} bytes, stock has {}, or the bytes differ",
                tail.len(),
                expected.len()
            ));
        }
        checked += 1;
    }
    let mut summary = format!("{checked} touched or new exports reparse with their stock tails");
    for note in level_notes {
        summary.push_str("; ");
        summary.push_str(&note);
    }
    Ok(summary)
}

/// A touched stock Level may grow its actor list: the owner stays, the stock
/// list is a prefix, every appended ref is a new export, and the bytes after
/// the list are the stock bytes. Anything else is the usual tail failure.
fn level_splice(
    stock: &Package,
    patched: &Package,
    index: usize,
    data: &[u8],
    end: usize,
) -> std::result::Result<String, String> {
    let number = index + 1;
    let stock_data = stock
        .read_export_data(&stock.exports[index])
        .map_err(|e| e.to_string())?;
    let start = list_offset(stock, &stock.exports[index], number, &stock_data)?;
    let Some((_, stock_end)) = parse_tagged_properties_strict(&stock_data, start, &stock.names)
    else {
        return Err(format!("stock export {number} has no None terminator"));
    };
    let (owner, refs, list_end) =
        read_level_actors(data, end).map_err(|e| format!("export {number}: {e}"))?;
    let (stock_owner, stock_refs, stock_list_end) = read_level_actors(&stock_data, stock_end)
        .map_err(|e| format!("stock export {number}: {e}"))?;
    let stock_count = stock.exports.len() as i32;
    if owner != stock_owner
        || !refs.starts_with(&stock_refs)
        || refs[stock_refs.len()..]
            .iter()
            .any(|&r| r <= stock_count || r as usize > patched.exports.len())
        || data[list_end..] != stock_data[stock_list_end..]
    {
        return Err(format!(
            "export {number} Level actor list is not the stock list plus new exports, or the bytes after it differ"
        ));
    }
    Ok(format!(
        "Level {number} actor list {} -> {}",
        stock_refs.len(),
        refs.len()
    ))
}

/// The bytes after the `None` terminator of stock export `index` (0-based).
fn stock_tail(stock: &Package, index: usize) -> std::result::Result<Vec<u8>, String> {
    let export = &stock.exports[index];
    let data = stock.read_export_data(export).map_err(|e| e.to_string())?;
    let start = list_offset(stock, export, index + 1, &data)?;
    let Some((_, end)) = parse_tagged_properties_strict(&data, start, &stock.names) else {
        return Err(format!("stock export {} has no None terminator", index + 1));
    };
    Ok(data[end..].to_vec())
}

/// Where export `number`'s property list starts in `data`. Fails when the data
/// is too short to hold its serialization prefix and one tag's worth of bytes.
fn list_offset(
    package: &Package,
    export: &ExportEntry,
    number: usize,
    data: &[u8],
) -> std::result::Result<usize, String> {
    let start = props_start(package, export);
    if data.len() < start + 8 {
        return Err(format!(
            "export {number} is shorter than its serialization prefix"
        ));
    }
    Ok(start)
}

fn object_refs(stock: &Package, patched: &Package, touched: &[i32], expect: &[Expect]) -> Outcome {
    for e in expect {
        if e.export < 1 || e.export as usize > patched.exports.len() {
            return Err(format!(
                "expect names export {}, which is not an export of the patched package",
                e.export
            ));
        }
        if e.tail_bytes.is_some() && e.export as usize <= stock.exports.len() {
            return Err(format!(
                "expect gives tail_bytes for stock export {}; a stock export keeps its stock tail",
                e.export
            ));
        }
    }
    let mut seen = 0;
    for (index, export) in patched.exports.iter().enumerate() {
        let number = index as i32 + 1;
        if index < stock.exports.len() && !touched.contains(&number) {
            continue;
        }
        let data = patched
            .read_export_data(export)
            .map_err(|e| e.to_string())?;
        let start = list_offset(patched, export, number as usize, &data)?;
        let (mut props, _) = parse_tagged_properties_with_end(&data, start, &patched.names);
        if index < stock.exports.len() {
            // A stock array the patch left alone is not ours to judge: a float
            // or int array of size 4 + 4n would read as bogus object refs.
            let stock_export = &stock.exports[index];
            let old = stock
                .read_export_data(stock_export)
                .map_err(|e| e.to_string())?;
            let old_start = list_offset(stock, stock_export, index + 1, &old)?;
            let (stock_props, _) = parse_tagged_properties_with_end(&old, old_start, &stock.names);
            props.retain(|p| {
                !matches!(&p.value, PropValue::Array(b) if stock_props.iter().any(|s| {
                    s.name == p.name
                        && s.array_index == p.array_index
                        && matches!(&s.value, PropValue::Array(sb) if sb == b)
                }))
            });
        }
        let mut refs = Vec::new();
        collect_refs(&props, &patched.names, &mut refs);
        for r in refs {
            seen += 1;
            if r == 0 {
                continue;
            }
            let class = object_class(patched, r).ok_or_else(|| {
                format!("export {number} holds object ref {r}, which is out of range")
            })?;
            for want in expect.iter().filter(|e| e.export == r) {
                if let Some(wanted) = &want.class {
                    if *wanted != class {
                        return Err(format!(
                            "export {number} refers to {r}, a {class}, expected {wanted}"
                        ));
                    }
                }
            }
        }
    }
    Ok(format!(
        "{seen} object refs in touched and new exports resolve"
    ))
}

fn names(stock: &Package, patched: &Package) -> Outcome {
    let audit = audit_client_names(patched, stock.exports.len()..patched.exports.len())
        .map_err(|e| e.to_string())?;
    if !audit.unloadable.is_empty() {
        return Err(format!(
            "{} property name(s) in new exports read as None on the client",
            audit.unloadable.len()
        ));
    }
    if !audit.not_audited.is_empty() {
        return Err(format!(
            "{} new export(s) have a property list the name audit cannot follow",
            audit.not_audited.len()
        ));
    }
    Ok(format!(
        "{} new export(s) audited, every name loads on the client",
        audit.audited
    ))
}
