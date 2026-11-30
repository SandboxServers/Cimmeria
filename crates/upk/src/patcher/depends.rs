//! The depends table: one list per export, in export order.
//!
//! Each list is an i32 count followed by that many i32 object refs (1-based
//! export, negative = import). The table sits between the export table and
//! `total_header_size`; the linker precaches it with the rest of the header, so
//! a patch that adds exports must append one list per export, never skip it.

use byteorder::{ByteOrder, LittleEndian};

use crate::error::{Result, UpkError};

/// The depends table: one list of object refs per export, in export order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DependsTable {
    /// The refs of export i + 1 (1-based export, negative = import).
    pub lists: Vec<Vec<i32>>,
}

impl DependsTable {
    /// One list per export: an i32 count, then that many i32 refs. Refuses a
    /// negative count, a list that runs past the end, and bytes left over after
    /// `export_count` lists.
    pub fn parse(bytes: &[u8], export_count: usize) -> Result<Self> {
        let bad = |why: String| UpkError::Parse(format!("depends table: {why}"));
        let read = |at: usize| -> Result<i32> {
            bytes
                .get(at..at + 4)
                .map(LittleEndian::read_i32)
                .ok_or_else(|| {
                    bad(format!(
                        "read at {at} runs past the {} byte table",
                        bytes.len()
                    ))
                })
        };
        let mut at = 0;
        let mut lists = Vec::with_capacity(export_count);
        for i in 0..export_count {
            let count = read(at)?;
            at += 4;
            let count = usize::try_from(count)
                .map_err(|_| bad(format!("list {i} has a negative count {count}")))?;
            let mut list = Vec::with_capacity(count.min(bytes.len() / 4));
            for _ in 0..count {
                list.push(read(at)?);
                at += 4;
            }
            lists.push(list);
        }
        if at != bytes.len() {
            return Err(bad(format!(
                "{} bytes left over after {export_count} lists",
                bytes.len() - at
            )));
        }
        Ok(Self { lists })
    }

    /// Appends the table to out: per list an i32 count, then its i32 refs.
    pub fn write(&self, out: &mut Vec<u8>) {
        for list in &self.lists {
            out.extend_from_slice(&(list.len() as i32).to_le_bytes());
            for r in list {
                out.extend_from_slice(&r.to_le_bytes());
            }
        }
    }
}

impl super::PatchSession {
    /// Adds `dep` to the list of export `owner` (1-based, stock or new;
    /// 1..=export_count()). `dep` must exist at call time: 1..=export_count()
    /// or -1..=-(import count). A ref the list already holds is a no-op.
    /// Applied in `finish`, in call order.
    pub fn add_depends(&mut self, owner: i32, dep: i32) -> Result<()> {
        let bad =
            |what: &str, v: i32| UpkError::Parse(format!("add_depends: {what} {v} out of range"));
        if owner < 1 || owner as usize > self.export_count() {
            return Err(bad("owner", owner));
        }
        let in_range = if dep > 0 {
            dep as usize <= self.export_count()
        } else {
            dep < 0 && dep.unsigned_abs() as usize <= self.imports.len()
        };
        if !in_range {
            return Err(bad("dep", dep));
        }
        if !self.depends_list(owner)?.contains(&dep) {
            self.depends_added.push((owner, dep));
        }
        Ok(())
    }

    /// The list `finish` writes for `owner`: its stock list (empty for a new
    /// export) plus added refs.
    pub fn depends_list(&self, owner: i32) -> Result<Vec<i32>> {
        if owner < 1 || owner as usize > self.export_count() {
            return Err(UpkError::Parse(format!(
                "depends_list: owner {owner} out of range"
            )));
        }
        Ok(self.depends_table()?.lists.swap_remove(owner as usize - 1))
    }

    /// Stock lists, one empty list per new export, then the queued additions.
    pub(super) fn depends_table(&self) -> Result<DependsTable> {
        let h = &self.package.header;
        let stock = &self.image[h.depends_offset as usize..h.total_header_size as usize];
        let mut table = DependsTable::parse(stock, self.exports.len())?;
        table.lists.resize(self.export_count(), Vec::new());
        for &(owner, dep) in &self.depends_added {
            let list = &mut table.lists[owner as usize - 1];
            if !list.contains(&dep) {
                list.push(dep);
            }
        }
        Ok(table)
    }
}
