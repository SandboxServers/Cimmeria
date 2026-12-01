//! The `clone-subtree` run: clones one export subtree of a package (the same
//! one or another) under a stock export of the target, wires the parent's
//! depends list, and verifies the result against the input. The command-line
//! form of [`export_create::clone_subtree`] and
//! [`export_create::clone_subtree_mapped`], which leave the parent wiring and
//! the tail lengths to its caller.
//!
//! Nothing is installed unless every check passes. The result is checked on
//! synthetic packages only (unit tests); it is not proof that a client loads it.

use super::export_create::clone_subtree_mapped;
use super::object_clone::children_of;
use super::property_write::{export_index, list_start, walk};
use super::verify::{verify, Expect, VerifyReport};
use super::PatchSession;
use crate::error::{Result, UpkError};
use crate::package::Package;

fn bad<T>(msg: impl Into<String>) -> Result<T> {
    Err(UpkError::Parse(msg.into()))
}

/// What to clone and where to put it. Every ref is 1-based.
pub struct SubtreeRequest<'a> {
    /// The export in `source` whose subtree is cloned.
    pub root: i32,
    /// The export of the target the root's clone is outered to.
    pub outer: i32,
    /// A name for the new root in place of the source's name.
    pub rename: Option<&'a str>,
    /// A stock export of the target whose depends list gets the new root.
    pub depends_parent: Option<i32>,
    /// Source export -> target export redirects for refs outside the subtree (1-based).
    pub map: &'a [(i32, i32)],
}

/// Clones `req.root`'s subtree from `source` into `target_in` and writes `output`.
/// Returns the new refs (root first) and the verify report. The output is
/// installed only when the report is ok; otherwise the scratch file is removed.
pub fn clone_subtree_verified(
    target_in: &str,
    source: &str,
    output: &str,
    req: &SubtreeRequest<'_>,
    mut report: impl FnMut(String),
) -> Result<(Vec<i32>, VerifyReport)> {
    let scratch = format!("{output}.partial");
    // The scratch file is written before the check, so it must never be the input.
    if matches!(
        (
            std::path::Path::new(target_in).canonicalize(),
            std::path::Path::new(&scratch).canonicalize()
        ),
        (Ok(a), Ok(b)) if a == b
    ) {
        return bad(format!("{scratch} is the input; choose another output"));
    }
    let mut target = PatchSession::open(target_in)?;
    let src = PatchSession::open(source)?;
    if let Some(parent) = req.depends_parent {
        if parent < 1 || parent as usize > target.export_count() {
            return bad(format!("depends parent {parent} is not a stock export"));
        }
    }
    let order = subtree_order(&src, req.root)?;
    let refs = clone_subtree_mapped(&mut target, &src, req.root, req.outer, req.rename, req.map)?;
    if refs.len() != order.len() {
        return bad("subtree order mismatch");
    }
    report(format!(
        "cloned {} exports: {}..{}",
        refs.len(),
        refs[0],
        refs[refs.len() - 1]
    ));
    if let Some(parent) = req.depends_parent {
        target.add_depends(parent, refs[0])?;
    }
    let mut expect = Vec::with_capacity(refs.len());
    for (&new, &old) in refs.iter().zip(&order) {
        expect.push(Expect {
            export: new,
            class: None,
            tail_bytes: Some(tail_len(&src, old)?),
        });
    }
    let bytes = target.finish()?;
    std::fs::write(&scratch, &bytes)?;
    let verdict = Package::open(target_in).and_then(|stock| {
        let patched = Package::open(&scratch)?;
        verify(&stock, &patched, &[], &expect)
    });
    let verified = match verdict {
        Ok(v) if v.ok => v,
        other => {
            let _ = std::fs::remove_file(&scratch);
            return other.map(|v| (refs, v));
        }
    };
    std::fs::rename(&scratch, output)?;
    Ok((refs, verified))
}

/// The source refs `clone_subtree` will clone, in its order (root first, then
/// depth-first through `children_of`, children reversed onto a stack); 1-based.
pub fn subtree_order(source: &PatchSession, root: i32) -> Result<Vec<i32>> {
    if root < 1 || root as usize > source.export_count() {
        return bad(format!("source export {root} does not exist"));
    }
    let mut order: Vec<usize> = Vec::new();
    let mut stack = vec![root as usize - 1];
    while let Some(index) = stack.pop() {
        if order.contains(&index) {
            return bad(format!("source export {} is reached twice", index + 1));
        }
        order.push(index);
        stack.extend(children_of(source, index).into_iter().rev());
    }
    Ok(order.iter().map(|&i| i as i32 + 1).collect())
}

/// Bytes after the `None` tag that ends export `r`'s property list (1-based),
/// the native tail a clone carries. Unlike `CloneOf`, no tail is refused here.
pub fn tail_len(source: &PatchSession, r: i32) -> Result<u32> {
    let index = export_index(source, r)?;
    let data = source.export_data(index)?;
    let start = list_start(source, index)?;
    let (_, none_at) = walk(source, data, start)?;
    match data.len().checked_sub(none_at + 8) {
        Some(len) => Ok(len as u32),
        None => bad(format!("export {r} ends inside its property list")),
    }
}
