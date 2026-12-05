//! CLI for the append-only package patcher.
//!
//! Usage:
//!   upk-patch roundtrip <in> <out>
//!   upk-patch audit-names <package> [--from FIRST_EXPORT_INDEX] [--strict]
//!   upk-patch set-properties <in> <out> --edits <edits.json>
//!   (clone-objects also audits its new objects, and fails on a property name
//!   the client would read as None; --strict also fails on an object whose
//!   property list the audit could not follow)
//!   upk-patch clone-objects <target_in> <source> <out> --roots A,B,C
//!             [--map SRC:DST,...] [--first-at X,Y,Z ... | --offset DX,DY,DZ | --anchor SRC:DST]
//!             [--yaw-degrees 0|90|180|270 with --first-at]
//!             [--strip-lightmaps]
//!   upk-patch verify <stock.upk> <patched.upk> [--touched 12,40] [--expect <expect.json>]
//!   (one line per check; exits 1 at the first failed check)
//!   upk-patch create-exports <in> <out> --spec <exports.json> [--edits <edits.json>]
//!   (appends the exports, applies the edits, then runs `verify` against <in> with every
//!   created and edited export touched; any error or failed check writes no output.
//!   The spec is a list of {name, class, class_package, outer, archetype?, object_flags?,
//!   body: {"CloneOf": {"export": N}} | {"Properties": [fields]}, depends?, depends_parent?};
//!   a later entry or the edits may write "@name" for an earlier entry's ref. Edits
//!   change stock exports only, e.g. ObjectArrayAppend of "@name" to a parent's Children.
//!   A CloneOf export is verified with the donor's native tail length.)
//!   upk-patch clone-subtree <target_in> <source> <out> --root N --outer N [--rename NAME] [--depends-parent N] [--map SRC:DST,...]
//!   (clones export N (1-based, with everything outered to it) from <source> under export N of
//!   <target_in>, adds the new root to --depends-parent's depends list, and verifies like create-exports.
//!   Any error or failed check writes no output; the verify lines print as for verify.)
//!   clone-subtree --map pairs are 1-based refs (unlike clone-objects --map, which is 0-based).
//!
//! `set-properties` applies a JSON list of tagged-property edits, in order:
//! `[{"export": <1-based ref or Group.Object path>, "name": "...", "array_index": 0,
//! "value": {"Int": 3}}]`; values are Int, Float, Bool, Byte {enum_name, value},
//! Name, Object, Import {package, class_package, class, name} (an object in another
//! package; its Core.Package and object imports are appended once when missing),
//! NameArray, CopyFrom {export}, Str (plain ASCII), ObjectArray (replaces the object-ref array)
//! and ObjectArrayAppend (keeps its elements,
//! appends), Struct {struct_name, base?, fields: [{name, array_index?, value}]} (tagged
//! fields then None; Vector = Float X/Y/Z and Rotator = Int Pitch/Yaw/Roll, raw, absent
//! fields 0; other atomic structs refused) and StructArrayAppend {struct_name, base?,
//! elements} (`base` = {export, name, index}, a donor element in the same package) and
//! StructArrayElement {index, fields} (element `index` of an existing struct array, edited in
//! place: fields replace or insert; an append field extends that element's own array). The
//! first error writes nothing.
//!
//! `roundtrip` rewrites a package uncompressed with no content change.
//! `clone-objects` copies each root (a 0-based export index in <source>) and
//! everything outered to it into <target_in>. `--map` redirects refs to a source
//! export onto an existing target export instead of cloning it. `--anchor` places
//! the clones relative to target actor DST as they sit relative to source actor
//! SRC, yaw included. Coordinates are UE units. <source> may be <target_in>.
//! `--first-at` may be repeated: each point gets its own copy of the whole root
//! set in one session, so the tables are written once and each copy's root
//! sequence takes its own instance number (`_Seq`, `_Seq_0`, `_Seq_1`, ...).
//! Both refuse to overwrite <in>, and both re-open the output to verify it.

use cimmeria_upk::patcher::export_create::create_verified;
use cimmeria_upk::patcher::name_audit::audit_client_names;
use cimmeria_upk::patcher::property_write::{apply_edits, parse_edits};
use cimmeria_upk::patcher::subtree_verified::{clone_subtree_verified, SubtreeRequest};
use cimmeria_upk::patcher::verify::{self as patch_check, parse_expect};
use cimmeria_upk::patcher::{
    clone_objects_with_options, CloneReport, CloneRequest, PatchSession, Placement,
};
use cimmeria_upk::{extract_actors, Package};
use std::env;
use std::path::Path;
use std::process;

fn fail(msg: &str) -> ! {
    eprintln!("ERROR: {msg}");
    process::exit(1);
}

fn usage() -> ! {
    eprintln!(
        "Usage:\n  upk-patch roundtrip <in> <out>\n  upk-patch retain-level-actors <in> <out> --classes WorldInfo,Brush\n  upk-patch audit-names <package> [--from N]\n  upk-patch set-properties <in> <out> --edits <edits.json>\n  upk-patch clone-objects <target_in> <source> <out> --roots A,B,C [--map SRC:DST,...] [--first-at X,Y,Z ... | --offset DX,DY,DZ | --anchor SRC:DST] [--yaw-degrees 0|90|180|270] [--strip-lightmaps]\n  upk-patch verify <stock.upk> <patched.upk> [--touched 12,40] [--expect <expect.json>]\n  upk-patch create-exports <in> <out> --spec <exports.json> [--edits <edits.json>]\n  upk-patch clone-subtree <target_in> <source> <out> --root N --outer N [--rename NAME] [--depends-parent N] [--map SRC:DST,...]"
    );
    process::exit(1);
}

fn flag<'a>(args: &'a [String], name: &str) -> Option<&'a str> {
    flags(args, name).into_iter().next()
}

/// Every value of a repeatable flag, in command-line order.
fn flags<'a>(args: &'a [String], name: &str) -> Vec<&'a str> {
    args.windows(2)
        .filter(|w| w[0] == name)
        .map(|w| w[1].as_str())
        .collect()
}

fn parse_vec3(s: &str) -> [f32; 3] {
    let v: Vec<f32> = s
        .split(',')
        .map(|p| p.trim().parse().unwrap_or_else(|_| fail("bad coordinate")))
        .collect();
    match v[..] {
        [x, y, z] => [x, y, z],
        _ => fail("expected three comma-separated numbers"),
    }
}

fn parse_indices(s: &str) -> Vec<usize> {
    s.split(',')
        .filter(|p| !p.trim().is_empty())
        .map(|p| {
            p.trim()
                .parse()
                .unwrap_or_else(|_| fail("bad export index"))
        })
        .collect()
}

fn parse_pairs(s: &str) -> Vec<(usize, usize)> {
    s.split(',')
        .filter(|p| !p.trim().is_empty())
        .map(|p| match parse_indices(&p.replace(':', ","))[..] {
            [a, b] => (a, b),
            _ => fail("expected SRC:DST"),
        })
        .collect()
}

/// Parse `--map SRC:DST,...` into object refs. A value that does not fit in
/// i32 is an error, not a wrapped ref.
fn map_refs(s: &str) -> Result<Vec<(i32, i32)>, String> {
    parse_pairs(s)
        .into_iter()
        .map(|(a, b)| {
            let to_ref = |v: usize| {
                i32::try_from(v).map_err(|_| format!("invalid reference {v}: does not fit in i32"))
            };
            Ok((to_ref(a)?, to_ref(b)?))
        })
        .collect()
}

fn refuse_in_place(input: &str, output: &str) {
    let same = Path::new(input).canonicalize().ok() == Path::new(output).canonicalize().ok()
        && Path::new(output).exists();
    if same {
        fail("output path is the input file; write to a new file and install it deliberately");
    }
}

/// Re-open `output` and check every original export still reads back
/// byte-identical, apart from `changed` (0-based export indices).
fn verify(original: &str, output: &str, changed: &[usize]) {
    let before = Package::open(original).unwrap_or_else(|e| fail(&format!("reopen input: {e}")));
    let after = Package::open(output).unwrap_or_else(|e| fail(&format!("reopen output: {e}")));
    if after.header.is_compressed() {
        fail("output still claims to be compressed");
    }
    for (i, n) in before.names.iter().enumerate() {
        if after.names.get(i).map(|a| &a.name) != Some(&n.name) {
            fail(&format!("name {i} changed"));
        }
    }
    for (i, imp) in before.imports.iter().enumerate() {
        let a = &after.imports[i];
        if a.object_name != imp.object_name || a.package_index != imp.package_index {
            fail(&format!("import {i} changed"));
        }
    }
    let mut identical = 0usize;
    for (i, exp) in before.exports.iter().enumerate() {
        let a = &after.exports[i];
        if a.object_name != exp.object_name || a.class_index != exp.class_index {
            fail(&format!("export {i} entry changed"));
        }
        if changed.contains(&i) {
            continue;
        }
        let old = before.read_export_data(exp).unwrap_or_default();
        let new = after.read_export_data(a).unwrap_or_default();
        if old != new {
            fail(&format!("export {i} data changed"));
        }
        identical += 1;
    }
    println!(
        "verify: {} names (+{}), {} imports (+{}), {} exports (+{}); {identical} original exports byte-identical, {} intentionally changed",
        after.names.len(),
        after.names.len() - before.names.len(),
        after.imports.len(),
        after.imports.len() - before.imports.len(),
        after.exports.len(),
        after.exports.len() - before.exports.len(),
        changed.len()
    );
    println!(
        "verify: actors parsed from output: {} (input had {})",
        extract_actors(&after).len(),
        extract_actors(&before).len()
    );
    // The client's name-table loader stores an entry that does not load on the
    // client as `None`; a property tag named by one ends its list early and the
    // rest of the object is misread. A structural parse cannot see that, so
    // audit the names of the new objects.
    let new_exports = before.exports.len()..after.exports.len();
    let audit = audit_client_names(&after, new_exports)
        .unwrap_or_else(|e| fail(&format!("name audit: {e}")));
    for b in audit.unloadable.iter().take(10) {
        eprintln!(
            "  export {} names '{}' (name table entry {}), which the client reads as None",
            b.export, b.name, b.name_index
        );
    }
    if !audit.unloadable.is_empty() {
        fail(&format!(
            "{} property name(s) in new objects would read as None on the client",
            audit.unloadable.len()
        ));
    }
    if !audit.not_audited.is_empty() {
        fail(&format!(
            "{} new object(s) have a property list the name audit cannot follow (exports {:?})",
            audit.not_audited.len(),
            &audit.not_audited[..audit.not_audited.len().min(10)]
        ));
    }
    println!(
        "verify: every property name in the {} new client-loaded objects loads on the client",
        audit.audited
    );
}

/// One placement's clone summary.
fn print_report(report: &CloneReport) {
    for o in report.objects.iter().filter(|o| o.is_root) {
        match o.location {
            Some(l) => println!(
                "cloned source export {} ({}) -> ref {} '{}' at UE ({:.1}, {:.1}, {:.1}) = game ({:.3}, {:.3}, {:.3})",
                o.source_index,
                o.class,
                o.target_ref,
                o.name,
                l[0],
                l[1],
                l[2],
                l[1] / 100.0,
                l[2] / 100.0,
                l[0] / 100.0
            ),
            None => println!(
                "cloned source export {} ({}) -> ref {} '{}'",
                o.source_index, o.class, o.target_ref, o.name
            ),
        }
    }
    println!(
        "added {} name(s), {} import(s), {} export(s) from {} root(s)",
        report.names_added,
        report.imports_added,
        report.exports_added,
        report.objects.iter().filter(|o| o.is_root).count()
    );
    if let Some((from, to)) = report.level_actor_count {
        println!("level actors {from} -> {to}");
    }
    for (parent, seq) in &report.sequences_attached {
        println!(
            "object ref {seq} attached to SequenceObjects of ref {}",
            parent + 1
        );
    }
}

fn main() {
    let args: Vec<String> = env::args().collect();
    match args.get(1).map(String::as_str) {
        Some("roundtrip") if args.len() >= 4 => {
            let (input, output) = (&args[2], &args[3]);
            refuse_in_place(input, output);
            let session = PatchSession::open(input).unwrap_or_else(|e| fail(&e.to_string()));
            let bytes = session.finish().unwrap_or_else(|e| fail(&e.to_string()));
            std::fs::write(output, &bytes).unwrap_or_else(|e| fail(&e.to_string()));
            println!("wrote {output} ({} bytes, uncompressed)", bytes.len());
            verify(input, output, &[]);
        }
        Some("audit-names") if args.len() >= 3 => {
            // Property names, in client-loaded exports FROM.., that the client
            // reads as None. An unmodified package audits clean.
            let package = Package::open(&args[2]).unwrap_or_else(|e| fail(&e.to_string()));
            let from: usize = flag(&args, "--from")
                .map_or(0, |v| v.parse().unwrap_or_else(|_| fail("bad --from")));
            let audit = audit_client_names(&package, from..package.exports.len())
                .unwrap_or_else(|e| fail(&e.to_string()));
            for b in &audit.unloadable {
                println!(
                    "export {} names '{}' (name table entry {})",
                    b.export, b.name, b.name_index
                );
            }
            println!(
                "{} unloadable property name(s); {} client-loaded export(s) audited, {} not audited",
                audit.unloadable.len(),
                audit.audited,
                audit.not_audited.len()
            );
            if !audit.unloadable.is_empty() {
                process::exit(2);
            }
            if !audit.not_audited.is_empty() && args.iter().any(|a| a == "--strict") {
                eprintln!("not audited: exports {:?}", audit.not_audited);
                process::exit(3);
            }
        }
        Some("retain-level-actors") if args.len() >= 5 => {
            let (input, output) = (&args[2], &args[3]);
            refuse_in_place(input, output);
            let classes: Vec<&str> = flag(&args, "--classes")
                .unwrap_or_else(|| usage())
                .split(',')
                .filter(|name| !name.is_empty())
                .collect();
            if classes.is_empty() {
                fail("at least one retained actor class is required");
            }
            let mut session = PatchSession::open(input).unwrap_or_else(|e| fail(&e.to_string()));
            let level_index = session
                .level_export_index()
                .unwrap_or_else(|e| fail(&e.to_string()));
            let (before, after) = session
                .retain_level_actors(&classes)
                .unwrap_or_else(|e| fail(&e.to_string()));
            let bytes = session.finish().unwrap_or_else(|e| fail(&e.to_string()));
            std::fs::write(output, bytes).unwrap_or_else(|e| fail(&e.to_string()));
            println!(
                "level actor refs: {before} -> {after}; retained classes: {}",
                classes.join(",")
            );
            verify(input, output, &[level_index]);
        }
        Some("clone-objects") if args.len() >= 5 => {
            let (input, source, output) = (&args[2], &args[3], &args[4]);
            refuse_in_place(input, output);
            let roots = parse_indices(flag(&args, "--roots").unwrap_or_else(|| usage()));
            let mapped = parse_pairs(flag(&args, "--map").unwrap_or(""));
            let first_at = flags(&args, "--first-at");
            let yaw = flag(&args, "--yaw-degrees").map(|raw| match raw {
                "0" => 0,
                "90" => 16384,
                "180" => 32768,
                "270" => 49152,
                _ => fail("--yaw-degrees must be 0, 90, 180 or 270"),
            });
            let placements: Vec<Placement> = match (
                first_at.is_empty(),
                flag(&args, "--offset"),
                flag(&args, "--anchor"),
            ) {
                (false, None, None) => first_at
                    .iter()
                    .map(|p| match yaw {
                        Some(yaw) => Placement::FirstActorAtYaw {
                            position: parse_vec3(p),
                            yaw,
                        },
                        None => Placement::FirstActorAt(parse_vec3(p)),
                    })
                    .collect(),
                (true, Some(d), None) => vec![Placement::Offset(parse_vec3(d))],
                (true, None, Some(a)) => match parse_pairs(a)[..] {
                    [(source, target)] => vec![Placement::Anchor { source, target }],
                    _ => fail("--anchor takes one SRC:DST pair"),
                },
                (true, None, None) => vec![Placement::Offset([0.0; 3])],
                _ => usage(),
            };
            if yaw.is_some() && first_at.is_empty() {
                fail("--yaw-degrees requires --first-at");
            }

            let src = PatchSession::open(source).unwrap_or_else(|e| fail(&e.to_string()));
            let mut dst = PatchSession::open(input).unwrap_or_else(|e| fail(&e.to_string()));
            // One session for every copy: the tables are written once, and each
            // copy's root sequence takes the next free instance number.
            let mut changed = Vec::new();
            for placement in placements {
                let request = CloneRequest {
                    roots: &roots,
                    mapped: &mapped,
                    placement,
                };
                let report = clone_objects_with_options(
                    &mut dst,
                    &src,
                    &request,
                    args.iter().any(|arg| arg == "--strip-lightmaps"),
                )
                .unwrap_or_else(|e| fail(&e.to_string()));
                print_report(&report);
                if report.level_actor_count.is_some() {
                    changed.push(
                        dst.level_export_index()
                            .unwrap_or_else(|e| fail(&e.to_string())),
                    );
                }
                changed.extend(report.sequences_attached.iter().map(|(parent, _)| *parent));
            }
            changed.sort_unstable();
            changed.dedup();
            let bytes = dst.finish().unwrap_or_else(|e| fail(&e.to_string()));
            std::fs::write(output, &bytes).unwrap_or_else(|e| fail(&e.to_string()));
            println!("wrote {output} ({} bytes, uncompressed)", bytes.len());
            verify(input, output, &changed);
        }
        Some("set-properties") if args.len() >= 4 => {
            let (input, output) = (&args[2], &args[3]);
            refuse_in_place(input, output);
            let path = flag(&args, "--edits").unwrap_or_else(|| usage());
            let json = std::fs::read_to_string(path).unwrap_or_else(|e| fail(&e.to_string()));
            let edits = parse_edits(&json).unwrap_or_else(|e| fail(&e.to_string()));
            let mut session = PatchSession::open(input).unwrap_or_else(|e| fail(&e.to_string()));
            let changed = apply_edits(&mut session, &edits, |line| println!("{line}"))
                .unwrap_or_else(|e| fail(&e.to_string()));
            let bytes = session.finish().unwrap_or_else(|e| fail(&e.to_string()));
            std::fs::write(output, &bytes).unwrap_or_else(|e| fail(&e.to_string()));
            println!("wrote {output} ({} bytes, uncompressed)", bytes.len());
            verify(input, output, &changed);
        }
        Some("create-exports") if args.len() >= 4 => {
            let (input, output) = (&args[2], &args[3]);
            refuse_in_place(input, output);
            let read =
                |p: &str| std::fs::read_to_string(p).unwrap_or_else(|e| fail(&e.to_string()));
            let spec = read(flag(&args, "--spec").unwrap_or_else(|| usage()));
            let edits = flag(&args, "--edits").map(read);
            // create_verified installs the output only when every check passes.
            let report =
                create_verified(input, output, &spec, edits.as_deref(), |l| println!("{l}"))
                    .unwrap_or_else(|e| fail(&e.to_string()));
            for line in &report.lines {
                println!("{line}");
            }
            if !report.ok {
                process::exit(1);
            }
            let size = std::fs::metadata(output).map_or(0, |m| m.len());
            println!("wrote {output} ({size} bytes, uncompressed)");
        }
        Some("clone-subtree") if args.len() >= 5 => {
            let (input, source, output) = (&args[2], &args[3], &args[4]);
            refuse_in_place(input, output);
            let number = |name: &str| -> i32 {
                flag(&args, name)
                    .and_then(|v| v.parse().ok())
                    .unwrap_or_else(|| usage())
            };
            // 1-based refs, unlike clone-objects --map (0-based).
            let pairs = map_refs(flag(&args, "--map").unwrap_or("")).unwrap_or_else(|e| fail(&e));
            let req = SubtreeRequest {
                root: number("--root"),
                outer: number("--outer"),
                rename: flag(&args, "--rename"),
                depends_parent: flag(&args, "--depends-parent")
                    .map(|v| v.parse().unwrap_or_else(|_| fail("bad --depends-parent"))),
                map: &pairs,
            };
            // clone_subtree_verified installs the output only when every check passes.
            let (_, report) =
                clone_subtree_verified(input, source, output, &req, |l| println!("{l}"))
                    .unwrap_or_else(|e| fail(&e.to_string()));
            for line in &report.lines {
                println!("{line}");
            }
            if !report.ok {
                process::exit(1);
            }
            let size = std::fs::metadata(output).map_or(0, |m| m.len());
            println!("wrote {output} ({size} bytes, uncompressed)");
        }
        Some("verify") if args.len() >= 4 => {
            // The checks run in order and stop at the first failure, so the last
            // line printed names the failed check.
            let stock = Package::open(&args[2]).unwrap_or_else(|e| fail(&e.to_string()));
            let patched = Package::open(&args[3]).unwrap_or_else(|e| fail(&e.to_string()));
            let touched: Vec<i32> = flag(&args, "--touched")
                .unwrap_or("")
                .split(',')
                .filter(|p| !p.trim().is_empty())
                .map(|p| {
                    p.trim()
                        .parse()
                        .unwrap_or_else(|_| fail("bad --touched export"))
                })
                .collect();
            let expect = match flag(&args, "--expect") {
                Some(path) => {
                    let json =
                        std::fs::read_to_string(path).unwrap_or_else(|e| fail(&e.to_string()));
                    parse_expect(&json).unwrap_or_else(|e| fail(&e.to_string()))
                }
                None => Vec::new(),
            };
            let report = patch_check::verify(&stock, &patched, &touched, &expect)
                .unwrap_or_else(|e| fail(&e.to_string()));
            for line in &report.lines {
                println!("{line}");
            }
            if !report.ok {
                process::exit(1);
            }
        }
        _ => usage(),
    }
}

#[cfg(test)]
mod tests {
    use super::map_refs;

    #[test]
    fn map_refs_rejects_a_value_outside_i32() {
        assert_eq!(map_refs("1:2,30:40").unwrap(), vec![(1, 2), (30, 40)]);
        // 2^32 + 1 truncates to 1 under `as i32`; the checked conversion rejects it.
        assert!(map_refs("4294967297:2").is_err());
        assert!(map_refs("2:2147483648").is_err());
    }
}
