//! Builds the [`ProtocolModel`] from `entities/defs/` (RS-20). The flattening
//! rule is the one `cimmeria_wire` replays
//! (`crates/wire/src/mercury/def_conformance/flatten.rs`): walk the `<Parent>`
//! chain from root to leaf; at each level first flatten that level's
//! `<Implements>` interfaces, recursively and in document order, then append
//! the level's own methods. ClientMethods count every method; CellMethods and
//! BaseMethods count only `<Exposed/>` ones.
//!
//! Two lookups keep the rule honest: a `<Parent>` resolves only against
//! `defs/<Name>.def` (a missing file is the chain root, as `GamePawn` is an
//! engine class), and an `<Interface>` resolves only against
//! `defs/interfaces/<Name>.def`. `SGWBeing` exists as both.
//!
//! The tests check every index of the result against `cimmeria_wire::names`,
//! so this builder and the wire's tables cannot drift apart unnoticed.

use std::fmt;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use cimmeria_wire::names;

use crate::def::{read_def, DefError, DefFile, RawMethod};
use crate::{Direction, EntityClass, Evidence, Message, Method, Property, ProtocolModel};

/// Why the model could not be built from the `.def` files.
#[derive(Debug)]
pub enum BuildError {
    /// A `.def` file the model needs could not be read, or is missing.
    Io { path: PathBuf, source: io::Error },
    /// A `.def` file is not a well-formed `<root>` document.
    Def { path: PathBuf, source: DefError },
    /// An `<Interface>` has no `defs/interfaces/<Name>.def`.
    MissingInterface { path: PathBuf },
}

impl fmt::Display for BuildError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Io { path, source } => write!(f, "reading {}: {source}", path.display()),
            Self::Def { path, source } => write!(f, "{}: {source}", path.display()),
            Self::MissingInterface { path } => {
                write!(f, "interface def {} is missing", path.display())
            }
        }
    }
}

impl std::error::Error for BuildError {}

/// Which method section to flatten.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Section {
    Client,
    Cell,
    Base,
}

impl Section {
    /// This section's methods as one `.def` level lists them.
    fn raw(self, def: &DefFile) -> &[RawMethod] {
        match self {
            Section::Client => &def.client,
            Section::Cell => &def.cell,
            Section::Base => &def.base,
        }
    }

    /// Only `<Exposed/>` cell and base methods have a wire index.
    fn exposed_only(self) -> bool {
        !matches!(self, Section::Client)
    }
}

/// Build the model: every message the wire names, and every entity class with
/// its flattened method tables. Called by [`crate::build`].
pub(crate) fn assemble(defs_dir: &Path) -> Result<ProtocolModel, BuildError> {
    let mut classes = Vec::new();
    for client_index in 0..=u8::MAX {
        let Some(name) = names::class_name(client_index) else {
            continue;
        };
        let def = load_entity(defs_dir, name)?;
        classes.push(EntityClass {
            client_index,
            name: name.to_string(),
            client_methods: class_methods(defs_dir, &def, Section::Client)?,
            cell_methods: class_methods(defs_dir, &def, Section::Cell)?,
            base_methods: class_methods(defs_dir, &def, Section::Base)?,
            properties: own_properties(&def),
        });
    }
    Ok(ProtocolModel {
        messages: messages(),
        classes,
    })
}

/// Every message id the wire names, in id order. A client-to-server id is
/// named by `server_msg_name` (the ServerInterface table) and a server-to-client
/// id by `client_msg_name` (the ClientInterface table).
fn messages() -> Vec<Message> {
    let mut out = Vec::new();
    for id in 0..=u8::MAX {
        if let Some(name) = names::server_msg_name(id) {
            out.push(Message {
                id,
                direction: Direction::ClientToServer,
                name: name.to_string(),
                evidence: Evidence::Unverified,
            });
        }
        if let Some(name) = names::client_msg_name(id) {
            out.push(Message {
                id,
                direction: Direction::ServerToClient,
                name: name.to_string(),
                evidence: Evidence::Unverified,
            });
        }
    }
    out
}

/// The flattened method table of one section, indexed by position, with
/// evidence not yet known.
fn class_methods(
    defs_dir: &Path,
    def: &DefFile,
    section: Section,
) -> Result<Vec<Method>, BuildError> {
    let raw = flatten_level(defs_dir, def, section)?;
    Ok(raw
        .into_iter()
        .enumerate()
        .map(|(index, method)| Method {
            index: u16::try_from(index).expect("fewer than 65536 methods in one table"),
            name: method.name,
            args: method.args,
            exposed: method.exposed,
            evidence: Evidence::Unverified,
        })
        .collect())
}

/// The properties the class's own `.def` declares. Properties are not
/// flattened through the parent chain: only the method tables have wire
/// indices.
fn own_properties(def: &DefFile) -> Vec<Property> {
    def.properties.clone()
}

/// Flatten `def`'s chain: the parent's table first, then this level's.
fn flatten_level(
    defs_dir: &Path,
    def: &DefFile,
    section: Section,
) -> Result<Vec<RawMethod>, BuildError> {
    let mut out = match &def.parent {
        // A parent with no entity def is the chain root (`GamePawn`).
        Some(parent) => match read_def_file(&entity_path(defs_dir, parent))? {
            Some(parent_def) => flatten_level(defs_dir, &parent_def, section)?,
            None => Vec::new(),
        },
        None => Vec::new(),
    };
    push_level(defs_dir, def, section, &mut out)?;
    Ok(out)
}

/// Append one def level: its interfaces first, then its own methods.
fn push_level(
    defs_dir: &Path,
    def: &DefFile,
    section: Section,
    out: &mut Vec<RawMethod>,
) -> Result<(), BuildError> {
    for interface in &def.implements {
        let path = defs_dir.join("interfaces").join(format!("{interface}.def"));
        let iface = read_def_file(&path)?.ok_or(BuildError::MissingInterface { path })?;
        push_level(defs_dir, &iface, section, out)?;
    }
    out.extend(
        section
            .raw(def)
            .iter()
            .filter(|method| !section.exposed_only() || method.exposed)
            .cloned(),
    );
    Ok(())
}

fn entity_path(defs_dir: &Path, name: &str) -> PathBuf {
    defs_dir.join(format!("{name}.def"))
}

/// The entity def `name`. A class the wire names must have one.
fn load_entity(defs_dir: &Path, name: &str) -> Result<DefFile, BuildError> {
    let path = entity_path(defs_dir, name);
    read_def_file(&path)?.ok_or(BuildError::Io {
        path,
        source: io::Error::from(io::ErrorKind::NotFound),
    })
}

/// The `.def` file at `path`, or `None` when there is no such file.
fn read_def_file(path: &Path) -> Result<Option<DefFile>, BuildError> {
    let text = match fs::read_to_string(path) {
        Ok(text) => text,
        Err(source) if source.kind() == io::ErrorKind::NotFound => return Ok(None),
        Err(source) => {
            return Err(BuildError::Io {
                path: path.to_path_buf(),
                source,
            })
        }
    };
    match read_def(&text) {
        Ok(def) => Ok(Some(def)),
        Err(source) => Err(BuildError::Def {
            path: path.to_path_buf(),
            source,
        }),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn defs_dir() -> PathBuf {
        PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/../../entities/defs"))
    }

    fn model() -> ProtocolModel {
        crate::build(&defs_dir()).unwrap()
    }

    /// Compare one method table with the wire's: every index names the same
    /// method, and the wire has no entry past the model's last.
    fn assert_table_matches(
        class_id: u8,
        kind: &str,
        methods: &[Method],
        wire: fn(u8, u16) -> Option<&'static str>,
    ) {
        for method in methods {
            assert_eq!(
                wire(class_id, method.index),
                Some(method.name.as_str()),
                "{kind} index {} of class {class_id:#04x}",
                method.index
            );
        }
        let past_end = u16::try_from(methods.len()).unwrap();
        assert_eq!(
            wire(class_id, past_end),
            None,
            "the wire's {kind} table of class {class_id:#04x} is longer than the model's"
        );
    }

    #[test]
    fn flattened_indices_match_wire_names() {
        let model = model();
        assert!(!model.classes.is_empty());
        for class in &model.classes {
            let id = class.client_index;
            assert_table_matches(id, "client", &class.client_methods, names::client_method);
            assert_table_matches(id, "cell", &class.cell_methods, names::cell_method);
            assert_table_matches(id, "base", &class.base_methods, names::base_method);
        }
    }

    #[test]
    fn account_is_client_index_7() {
        let model = model();
        let account = model
            .classes
            .iter()
            .find(|class| class.name == "Account")
            .unwrap();
        assert_eq!(account.client_index, names::ACCOUNT_CLASS_ID);
        assert_eq!(account.client_index, 7);
        assert_eq!(account.client_methods[2].name, "onCharacterList");
    }

    /// `SGWPlayer`'s `<Parent>` is the `SGWBeing` entity, so the entity's
    /// chain (with `SGWSpawnableEntity` under it) opens the player's table.
    /// The `SGWBeing` interface is a different file and must not stand in
    /// for the parent.
    #[test]
    fn sgwbeing_interface_not_parent() {
        let dir = defs_dir();
        let model = model();
        let player = model
            .classes
            .iter()
            .find(|class| class.name == "SGWPlayer")
            .unwrap();
        let being = read_def_file(&entity_path(&dir, "SGWBeing"))
            .unwrap()
            .unwrap();
        let being = flatten_level(&dir, &being, Section::Client).unwrap();
        let iface = read_def_file(&dir.join("interfaces").join("SGWBeing.def"))
            .unwrap()
            .unwrap();
        assert!(being.len() > iface.client.len());
        let opening: Vec<&str> = player.client_methods[..being.len()]
            .iter()
            .map(|method| method.name.as_str())
            .collect();
        let expected: Vec<&str> = being.iter().map(|method| method.name.as_str()).collect();
        assert_eq!(opening, expected);
    }
}
