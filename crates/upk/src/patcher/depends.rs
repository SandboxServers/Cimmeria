//! The depends table: one list per export, in export order.
//!
//! Each list is an i32 count followed by that many i32 object refs (1-based
//! export, negative = import). The table sits between the export table and
//! `total_header_size`; the linker precaches it with the rest of the header, so
//! a patch that adds exports must append one list per export, never skip it.

use byteorder::{ByteOrder, LittleEndian};

use crate::error::{Result, UpkError};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DependsTable {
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

    pub fn write(&self, out: &mut Vec<u8>) {
        for list in &self.lists {
            out.extend_from_slice(&(list.len() as i32).to_le_bytes());
            for r in list {
                out.extend_from_slice(&r.to_le_bytes());
            }
        }
    }
}
