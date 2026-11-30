//! Check 7 of `verify`: the depends table. The patched table holds one list per
//! export, every stock list is a prefix of its patched list, and every added
//! ref is in range and appears once in its list. The tables are read with
//! [`DependsTable::parse`], the parser the writer uses, so the check and the
//! writer agree on the layout.

use super::depends::DependsTable;
use crate::error::{Result, UpkError};
use crate::package::Package;

/// Check 7 on raw depends spans (`depends_offset..total_header_size`). Ok = the summary line,
/// Err = the reason, the same shape as verify's other checks.
pub fn depends_lists(
    stock_span: &[u8],
    stock_exports: usize,
    patched_span: &[u8],
    patched_exports: usize,
    patched_imports: usize,
) -> std::result::Result<String, String> {
    let stock = match DependsTable::parse(stock_span, stock_exports) {
        Ok(table) => table,
        // Not list form: only a patch that left the span and the export count alone can pass.
        Err(_) if patched_span == stock_span && patched_exports == stock_exports => {
            return Ok(format!(
                "stock depends span ({} bytes) is not one list per export; patched span byte-equal",
                stock_span.len()
            ));
        }
        Err(e) => {
            return Err(format!(
                "stock depends span is not one list per export ({e}) and the patched span differs or exports were added"
            ));
        }
    };
    if patched_exports < stock_exports {
        return Err(format!(
            "patched has {patched_exports} exports, stock has {stock_exports}"
        ));
    }
    let patched = DependsTable::parse(patched_span, patched_exports)
        .map_err(|e| format!("patched depends table: {e}"))?;
    for (i, (s, p)) in stock.lists.iter().zip(&patched.lists).enumerate() {
        if !p.starts_with(s) {
            return Err(format!(
                "list {} does not start with its stock list ({} refs)",
                i + 1,
                s.len()
            ));
        }
    }
    let (imports, exports) = (patched_imports as i64, patched_exports as i64);
    let (mut extended, mut added_refs, mut new_refs) = (0, 0, 0);
    for (i, list) in patched.lists.iter().enumerate() {
        // A stock owner's added refs follow its stock prefix; a new owner's list is all added.
        let start = stock.lists.get(i).map_or(0, Vec::len);
        let owner = i + 1;
        for (at, &raw) in list.iter().enumerate().skip(start) {
            let r = i64::from(raw);
            if !(1..=exports).contains(&r) && !(-imports..=-1).contains(&r) {
                return Err(format!("list {owner} added ref {r} out of range"));
            }
            if list[..at].contains(&raw) {
                return Err(format!("list {owner} holds ref {r} twice"));
            }
        }
        let added = list.len() - start;
        if i < stock.lists.len() {
            extended += usize::from(added > 0);
            added_refs += added;
        } else {
            new_refs += added;
        }
    }
    let new_lists = patched.lists.len() - stock.lists.len();
    Ok(format!(
        "{} lists ({} stock kept, {extended} extended by {added_refs} refs; {new_lists} new with {new_refs} refs)",
        patched.lists.len(),
        stock.lists.len()
    ))
}

/// `depends_offset..total_header_size` of `package.image()`; Err when the span is not inside the image.
pub fn depends_span(package: &Package) -> Result<Vec<u8>> {
    let image = package.image()?;
    let header = &package.header;
    let (start, end) = (header.depends_offset, header.total_header_size);
    usize::try_from(start)
        .ok()
        .zip(usize::try_from(end).ok())
        .and_then(|(start, end)| image.get(start..end))
        .map(<[u8]>::to_vec)
        .ok_or_else(|| {
            UpkError::Parse(format!(
                "depends span {start}..{end} is not inside the {} byte image",
                image.len()
            ))
        })
}

/// Check 7 for `verify`: both spans through `depends_span`, then `depends_lists` with
/// `stock.exports.len()`, `patched.exports.len()`, `patched.imports.len()`.
pub(super) fn check(stock: &Package, patched: &Package) -> std::result::Result<String, String> {
    let stock_span = depends_span(stock).map_err(|e| e.to_string())?;
    let patched_span = depends_span(patched).map_err(|e| e.to_string())?;
    depends_lists(
        &stock_span,
        stock.exports.len(),
        &patched_span,
        patched.exports.len(),
        patched.imports.len(),
    )
}
