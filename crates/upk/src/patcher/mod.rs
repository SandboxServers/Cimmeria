//! Append-only package patcher.
//!
//! Cooked SGW packages store absolute file offsets inside export data (bulk
//! data headers), so a writer that re-lays the file out has to find and fix
//! every one of them. This patcher sidesteps that: **no existing byte moves.**
//!
//! ```text
//! [summary]            patched in place (counts, offsets, compression cleared)
//! [original body]      verbatim, at its original offsets; old tables become dead space
//! [new export data]    appended
//! [name table]         original bytes + new entries
//! [import table]       original bytes + new entries
//! [export table]       original entries (size/offset patched where data was replaced) + new
//! [depends table]      stock lists + added refs + one list per new export (verbatim when nothing is added)
//! ```
//!
//! The tables stay contiguous from `name_offset` to `total_header_size`, which
//! is the only layout assumption the UE3 linker makes (it precaches that span).
//! Output is always uncompressed.

pub mod depends;
mod host_splice;
pub mod name_audit;
mod object_clone;
mod property_remap;
pub mod property_values;
pub mod property_write;
pub mod raw_tables;
pub mod verify;

use std::collections::{BTreeMap, HashMap};
use std::ops::Range;
use std::path::Path;

use byteorder::{ByteOrder, LittleEndian};

use crate::error::{Result, UpkError};
use crate::package::Package;
use raw_tables::{RawExport, RawImport, SummaryLayout, EXPORT_SERIAL_SIZE_AT, IMPORT_ENTRY_SIZE};

pub use object_clone::{
    clone_objects, clone_objects_with_options, CloneReport, CloneRequest, ClonedObject, Placement,
};

/// `RF_LoadForClient | RF_LoadForServer | RF_LoadForEdit`, the bits of a name
/// entry's flags that decide which builds read it as a real name.
const NAME_LOAD_MASK: u64 = 0x0007_0000_0000_0000;

/// `PKG_StoreCompressed`; must be cleared when the output is uncompressed.
const PKG_STORE_COMPRESSED: u32 = 0x0200_0000;

/// A package opened for patching.
pub struct PatchSession {
    pub package: Package,
    image: Vec<u8>,
    layout: SummaryLayout,
    names_end: usize,
    all_names: Vec<String>,
    /// Flags of every name entry, original and new, in table order.
    name_flags: Vec<u64>,
    /// Lowercased name -> every table index holding it. A name can sit in the
    /// table more than once: see [`PatchSession::ensure_name_with_flags`].
    name_lookup: HashMap<String, Vec<i32>>,
    original_name_count: usize,
    /// `(owner, dep)` pairs queued by [`PatchSession::add_depends`], in call order.
    depends_added: Vec<(i32, i32)>,
    new_name_flags: u64,
    imports: Vec<RawImport>,
    original_import_count: usize,
    import_lookup: HashMap<String, i32>,
    exports: Vec<(RawExport, Range<usize>)>,
    new_exports: Vec<(RawExport, Vec<u8>)>,
    replaced: BTreeMap<usize, Vec<u8>>,
}

impl PatchSession {
    pub fn open<P: AsRef<Path>>(path: P) -> Result<Self> {
        let package = Package::open(path)?;
        let image = package.image()?;
        let h = &package.header;
        let layout = SummaryLayout::locate(&image, h)?;
        if layout.uncompressed_summary_end > h.name_offset as usize {
            return Err(UpkError::Parse(format!(
                "uncompressed summary ({} bytes) would overlap the body at {}",
                layout.uncompressed_summary_end, h.name_offset
            )));
        }
        let names_end =
            raw_tables::name_table_end(&image, h.name_offset as usize, h.name_count as usize)?;
        let imports =
            raw_tables::read_imports(&image, h.import_offset as usize, h.import_count as usize)?;
        let exports =
            raw_tables::read_exports(&image, h.export_offset as usize, h.export_count as usize)?;

        // The depends table must start right after the export table and end
        // inside the file at `total_header_size`: `finish` copies exactly that
        // span, so any other layout would copy the wrong bytes (or panic).
        let exports_end = exports
            .last()
            .map_or(h.export_offset as usize, |(_, range)| range.end);
        let bad_depends = || {
            UpkError::Parse(format!(
                "depends table at {} (header ends at {}, image is {} bytes) is not at the end of the export table ({exports_end})",
                h.depends_offset,
                h.total_header_size,
                image.len()
            ))
        };
        let depends_start = usize::try_from(h.depends_offset).map_err(|_| bad_depends())?;
        let header_end = usize::try_from(h.total_header_size).map_err(|_| bad_depends())?;
        if depends_start != exports_end || depends_start > header_end || header_end > image.len() {
            return Err(bad_depends());
        }

        let all_names: Vec<String> = package.names.iter().map(|n| n.name.clone()).collect();
        let name_flags: Vec<u64> = package.names.iter().map(|n| n.flags).collect();
        let mut name_lookup: HashMap<String, Vec<i32>> = HashMap::new();
        for (i, n) in all_names.iter().enumerate() {
            name_lookup
                .entry(n.to_lowercase())
                .or_default()
                .push(i as i32);
        }
        // New names take the flags most existing names carry.
        let mut flag_counts: HashMap<u64, usize> = HashMap::new();
        for n in &package.names {
            *flag_counts.entry(n.flags).or_default() += 1;
        }
        let new_name_flags = flag_counts
            .into_iter()
            .max_by_key(|&(_, c)| c)
            .map(|(f, _)| f)
            .unwrap_or(0);

        let mut session = Self {
            original_name_count: all_names.len(),
            depends_added: Vec::new(),
            original_import_count: imports.len(),
            package,
            image,
            layout,
            names_end,
            all_names,
            name_flags,
            name_lookup,
            new_name_flags,
            imports,
            import_lookup: HashMap::new(),
            exports,
            new_exports: Vec::new(),
            replaced: BTreeMap::new(),
        };
        for i in 0..session.imports.len() {
            let key = session.import_key(i)?;
            session.import_lookup.entry(key).or_insert(-(i as i32) - 1);
        }
        Ok(session)
    }

    pub fn name(&self, index: i32) -> Result<&str> {
        self.all_names
            .get(index as usize)
            .map(String::as_str)
            .ok_or_else(|| UpkError::Parse(format!("name index {index} out of range")))
    }

    /// Flags of the name table entry `index`.
    pub fn name_flags(&self, index: i32) -> Result<u64> {
        self.name_flags
            .get(index as usize)
            .copied()
            .ok_or_else(|| UpkError::Parse(format!("name index {index} out of range")))
    }

    /// Index of an entry for `name` that loads wherever an entry with `wanted`
    /// flags would, adding one when the table has none. UE3 names are
    /// case-insensitive, so the lookup is too. There is deliberately no
    /// flag-blind variant: reusing whatever entry carries the string is the
    /// bug this exists to prevent.
    ///
    /// Every name entry carries `RF_LoadFor{Client,Server,Edit}` bits, and the
    /// client's name-table loader (SGW.exe `0x4bad20`) stores an entry that
    /// does not load on the client as FName `(0, 0)`, which is `None`. A
    /// property tag named `None` ends the property list, so the rest of the
    /// object is read from the wrong offset (the 010 crash: Ihpet's `Dynamic`
    /// is editor-only there, Castle's is not, and the cloned
    /// `LightingChannels` struct names `Dynamic`). A name that exists with
    /// narrower load bits than the source's is therefore not reused: the
    /// table gets a second entry with the source's bits, and only the clones
    /// use it. The original entry, which stock data keeps reading as it
    /// always did, is not touched.
    pub fn ensure_name_with_flags(&mut self, name: &str, wanted: u64) -> i32 {
        let key = name.to_lowercase();
        let wanted = wanted & NAME_LOAD_MASK;
        if let Some(&i) = self.name_lookup.get(&key).and_then(|candidates| {
            candidates
                .iter()
                .find(|&&i| self.name_flags[i as usize] & wanted == wanted)
        }) {
            return i;
        }
        let i = self.all_names.len() as i32;
        self.all_names.push(name.to_string());
        self.name_flags.push(self.new_name_flags | wanted);
        self.name_lookup.entry(key).or_default().push(i);
        i
    }

    pub fn raw_export(&self, index: usize) -> Result<&RawExport> {
        self.exports
            .get(index)
            .map(|(e, _)| e)
            .ok_or_else(|| UpkError::Parse(format!("export index {index} out of range")))
    }

    pub fn export_count(&self) -> usize {
        self.exports.len() + self.new_exports.len()
    }

    /// Current serial data of an original export (the replacement, if one was set).
    pub fn export_data(&self, index: usize) -> Result<&[u8]> {
        if let Some(data) = self.replaced.get(&index) {
            return Ok(data);
        }
        let e = self.raw_export(index)?;
        let (start, len) = (e.serial_offset as usize, e.serial_size as usize);
        self.image
            .get(start..start + len)
            .ok_or_else(|| UpkError::Parse(format!("export {index} data out of image bounds")))
    }

    /// Index of the `Level` export (`TheWorld.PersistentLevel`).
    pub fn level_export_index(&self) -> Result<usize> {
        let mut found = self
            .package
            .exports
            .iter()
            .enumerate()
            .filter(|(_, e)| self.package.export_class_name(e) == "Level");
        match (found.next(), found.next()) {
            (Some((i, _)), None) => Ok(i),
            (None, _) => Err(UpkError::Parse("package has no Level export".into())),
            _ => Err(UpkError::Parse(
                "package has more than one Level export".into(),
            )),
        }
    }

    /// Remove actor references from this package's Level except exports of
    /// the listed classes. Exports are preserved but no longer discovered as
    /// placed actors. The output must still be validated in the game client.
    pub fn retain_level_actors(&mut self, classes: &[&str]) -> Result<(i32, i32)> {
        let level = self.level_export_index()?;
        host_splice::retain_level_actors(self, level, classes)
    }

    /// `ClassPackage.ClassName|Outer.Path.Name`, lowercased: identifies an import
    /// independently of which package's tables it sits in.
    fn import_key(&self, index: usize) -> Result<String> {
        let imp = &self.imports[index];
        let mut parts = vec![self.name(imp.object_name.0)?.to_string()];
        let mut outer = imp.outer;
        let mut depth = 0;
        while outer != 0 {
            depth += 1;
            if depth > 32 {
                return Err(UpkError::Parse(format!(
                    "import {index}: outer chain loops"
                )));
            }
            if outer > 0 {
                return Err(UpkError::Parse(format!(
                    "import {index} is outered to an export; not supported"
                )));
            }
            let o = self
                .imports
                .get((-outer - 1) as usize)
                .ok_or_else(|| UpkError::Parse(format!("import {index}: outer out of range")))?;
            parts.push(self.name(o.object_name.0)?.to_string());
            outer = o.outer;
        }
        parts.reverse();
        Ok(format!(
            "{}.{}|{}",
            self.name(imp.class_package.0)?,
            self.name(imp.class_name.0)?,
            parts.join(".")
        )
        .to_lowercase())
    }

    /// Map an import ref from `source` to the equivalent ref here, adding the
    /// import (and its outer chain, and any names) when this package lacks it.
    pub fn ensure_import_from(&mut self, source: &PatchSession, source_ref: i32) -> Result<i32> {
        if source_ref >= 0 {
            return Err(UpkError::Parse(format!(
                "{source_ref} is not an import ref"
            )));
        }
        let src_index = (-source_ref - 1) as usize;
        if src_index >= source.imports.len() {
            return Err(UpkError::Parse(format!(
                "source import ref {source_ref} out of range"
            )));
        }
        let key = source.import_key(src_index)?;
        if let Some(&r) = self.import_lookup.get(&key) {
            return Ok(r);
        }
        let src = source.imports[src_index].clone();
        let outer = if src.outer == 0 {
            0
        } else {
            self.ensure_import_from(source, src.outer)?
        };
        let remap = |s: &mut Self, n: (i32, i32)| -> Result<(i32, i32)> {
            Ok((
                s.ensure_name_with_flags(source.name(n.0)?, source.name_flags(n.0)?),
                n.1,
            ))
        };
        let entry = RawImport {
            class_package: remap(self, src.class_package)?,
            class_name: remap(self, src.class_name)?,
            outer,
            object_name: remap(self, src.object_name)?,
        };
        self.imports.push(entry);
        let r = -(self.imports.len() as i32);
        self.import_lookup.insert(key, r);
        Ok(r)
    }

    /// Queue a new export. `entry.serial_size` / `serial_offset` are filled in
    /// by [`Self::finish`]. Returns the new object's 1-based ref.
    pub fn add_export(&mut self, entry: RawExport, data: Vec<u8>) -> i32 {
        self.new_exports.push((entry, data));
        self.export_count() as i32
    }

    /// The ref the next [`Self::add_export`] call will return.
    pub fn next_export_ref(&self) -> i32 {
        self.export_count() as i32 + 1
    }

    /// Outer ref of any export, original or queued.
    pub fn new_export_outer(&self, export_ref: i32) -> Result<i32> {
        let index = export_ref as usize - 1;
        match index.checked_sub(self.exports.len()) {
            None => Ok(self.exports[index].0.outer),
            Some(n) => self
                .new_exports
                .get(n)
                .map(|(e, _)| e.outer)
                .ok_or_else(|| UpkError::Parse(format!("export ref {export_ref} out of range"))),
        }
    }

    /// An FName instance number that makes `(outer, name)` unique in this package:
    /// `preferred` when it is free, otherwise one past the highest in use. Two
    /// exports with the same outer, name and number are the same object to UE3.
    pub fn free_name_number(&self, outer: i32, name_index: i32, preferred: i32) -> Result<i32> {
        let wanted = self.name(name_index)?.to_lowercase();
        let mut used = Vec::new();
        let all = self
            .exports
            .iter()
            .map(|(e, _)| e)
            .chain(self.new_exports.iter().map(|(e, _)| e));
        for e in all {
            if e.outer == outer && self.name(e.object_name.0)?.to_lowercase() == wanted {
                used.push(e.object_name.1);
            }
        }
        Ok(if used.contains(&preferred) {
            used.iter().max().map_or(preferred, |m| m + 1)
        } else {
            preferred
        })
    }

    /// Replace an original export's serial data. The new data is appended to
    /// the file; the old bytes stay where they are as dead space.
    pub fn replace_export_data(&mut self, index: usize, data: Vec<u8>) -> Result<()> {
        self.raw_export(index)?;
        self.replaced.insert(index, data);
        Ok(())
    }

    /// Where [`PatchSession::finish`] will place the replacement data of
    /// export `index` in the output file. Replacement data is appended in
    /// export order after the original image, so this is right only while no
    /// export with a lower index is replaced afterwards: call it, build the
    /// data (which may embed absolute file offsets), and replace it last.
    pub fn replacement_offset(&self, index: usize) -> usize {
        self.image.len()
            + self
                .replaced
                .range(..index)
                .map(|(_, d)| d.len())
                .sum::<usize>()
    }

    /// Number of names, imports and exports this session has added.
    pub fn additions(&self) -> (usize, usize, usize) {
        (
            self.all_names.len() - self.original_name_count,
            self.imports.len() - self.original_import_count,
            self.new_exports.len(),
        )
    }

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
    fn depends_table(&self) -> Result<depends::DependsTable> {
        let h = &self.package.header;
        let stock = &self.image[h.depends_offset as usize..h.total_header_size as usize];
        let mut table = depends::DependsTable::parse(stock, self.exports.len())?;
        table.lists.resize(self.export_count(), Vec::new());
        for &(owner, dep) in &self.depends_added {
            let list = &mut table.lists[owner as usize - 1];
            if !list.contains(&dep) {
                list.push(dep);
            }
        }
        Ok(table)
    }

    /// Serialize the patched, uncompressed package.
    pub fn finish(mut self) -> Result<Vec<u8>> {
        let h = self.package.header.clone();
        // Built before the image is taken: it reads the stock span from it.
        let depends = if self.new_exports.is_empty() && self.depends_added.is_empty() {
            None
        } else {
            Some(self.depends_table()?)
        };
        let mut out = std::mem::take(&mut self.image);

        // Appended export data.
        let mut relocated: HashMap<usize, (i32, i32)> = HashMap::new();
        for (&index, data) in &self.replaced {
            relocated.insert(index, (data.len() as i32, out.len() as i32));
            out.extend_from_slice(data);
        }
        for (entry, data) in &mut self.new_exports {
            entry.serial_size = data.len() as i32;
            entry.serial_offset = out.len() as i32;
            out.extend_from_slice(data);
        }

        // Tables, contiguous, at the end.
        let name_offset = out.len();
        let original_names = out[h.name_offset as usize..self.names_end].to_vec();
        out.extend_from_slice(&original_names);
        for (name, flags) in self.all_names[self.original_name_count..]
            .iter()
            .zip(&self.name_flags[self.original_name_count..])
        {
            raw_tables::write_name_entry(&mut out, name, *flags);
        }

        let import_offset = out.len();
        let original_imports = out[h.import_offset as usize
            ..h.import_offset as usize + self.original_import_count * IMPORT_ENTRY_SIZE]
            .to_vec();
        out.extend_from_slice(&original_imports);
        for imp in &self.imports[self.original_import_count..] {
            imp.write(&mut out);
        }

        let export_offset = out.len();
        for (index, (_, range)) in self.exports.iter().enumerate() {
            let mut bytes = out[range.clone()].to_vec();
            if let Some(&(size, offset)) = relocated.get(&index) {
                LittleEndian::write_i32(&mut bytes[EXPORT_SERIAL_SIZE_AT..], size);
                LittleEndian::write_i32(&mut bytes[EXPORT_SERIAL_SIZE_AT + 4..], offset);
            }
            out.extend_from_slice(&bytes);
        }
        for (entry, _) in &self.new_exports {
            entry.write(&mut out);
        }

        let depends_offset = out.len();
        match depends {
            Some(table) => table.write(&mut out),
            None => out.extend_from_within(h.depends_offset as usize..h.total_header_size as usize),
        }
        let total_header_size = out.len();

        // Summary.
        let l = self.layout;
        let export_count = self.exports.len() + self.new_exports.len();
        let put = |out: &mut Vec<u8>, at: usize, v: usize| {
            LittleEndian::write_i32(&mut out[at..], v as i32);
        };
        put(&mut out, l.total_header_size_at, total_header_size);
        put(&mut out, l.name_count_at, self.all_names.len());
        put(&mut out, l.name_offset_at, name_offset);
        put(&mut out, l.export_count_at, export_count);
        put(&mut out, l.export_offset_at, export_offset);
        put(&mut out, l.import_count_at, self.imports.len());
        put(&mut out, l.import_offset_at, import_offset);
        put(&mut out, l.depends_offset_at, depends_offset);
        LittleEndian::write_u32(
            &mut out[l.package_flags_at..],
            h.package_flags & !PKG_STORE_COMPRESSED,
        );
        if let Some(last) = h.generations.len().checked_sub(1) {
            let at = l.generations_at + last * 12;
            put(&mut out, at, export_count);
            put(&mut out, at + 4, self.all_names.len());
        }
        // compression_flags = 0, chunk count = 0.
        out[l.compression_flags_at..l.compression_flags_at + 8].fill(0);

        Ok(out)
    }
}

#[cfg(test)]
pub(crate) mod tests;
