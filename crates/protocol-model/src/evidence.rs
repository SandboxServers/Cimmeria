//! The evidence index (RS-21): which Mercury messages and entity methods the
//! client binary confirms. The rows live in `crates/protocol-model/evidence.toml`
//! and [`apply`](crate::apply) writes them onto a built model.
//!
//! Only entries that `docs/protocol/client-verified-wire-formats.md` names as
//! client-verified are seeded, each with its doc anchor as `source`. Every other
//! entry stays `Unverified`, and no fixture row is invented.
//!
//! Direction labels follow the wire, not the RS-20 spec. The spec said
//! `client_msg_name` is client-to-server, but `cimmeria_wire::names` (RS-20)
//! uses it for the ClientInterface table, which the server sends. So every
//! seeded `[[message]]` row is `ServerToClient`, and `build` labels the ids the
//! same way.
//!
//! # Seeded message rows
//!
//! Source of every row: `docs/protocol/client-verified-wire-formats.md#master-message-table`.
//! The doc line is the row of the Master Message Table whose Verified column
//! says `Ghidra` or `Ghidra+Pcap`.
//!
//! | msg_id | Direction      | Wire name                      | Doc line |
//! |--------|----------------|--------------------------------|----------|
//! | 0x00   | ServerToClient | `authenticate`                 | 39       |
//! | 0x01   | ServerToClient | `bandwidthNotification`        | 40       |
//! | 0x02   | ServerToClient | `updateFrequencyNotification`  | 41       |
//! | 0x03   | ServerToClient | `setGameTime`                  | 42       |
//! | 0x04   | ServerToClient | `resetEntities`                | 43       |
//! | 0x05   | ServerToClient | `createBasePlayer`             | 44       |
//! | 0x06   | ServerToClient | `createCellPlayer`             | 45       |
//! | 0x07   | ServerToClient | `spaceData`                    | 46       |
//! | 0x08   | ServerToClient | `spaceViewportInfo`            | 47       |
//! | 0x09   | ServerToClient | `createEntity`                 | 48       |
//! | 0x0B   | ServerToClient | `entityInvisible`              | 50       |
//! | 0x0C   | ServerToClient | `leaveAoI`                     | 51       |
//! | 0x0D   | ServerToClient | `tickSync`                     | 52       |
//! | 0x0E   | ServerToClient | `setSpaceViewport`             | 53       |
//! | 0x0F   | ServerToClient | `setVehicle`                   | 54       |
//! | 0x30   | ServerToClient | `detailedPosition`             | 57       |
//! | 0x31   | ServerToClient | `forcedPosition`               | 58       |
//! | 0x32   | ServerToClient | `controlEntity`                | 59       |
//! | 0x33   | ServerToClient | `voiceData`                    | 60       |
//! | 0x34   | ServerToClient | `restoreClient`                | 61       |
//! | 0x36   | ServerToClient | `resourceFragment`             | 63       |
//! | 0x37   | ServerToClient | `loggedOff`                    | 64       |
//!
//! # Left out
//!
//! - Line 49 `0x0A UPDATE_ENTITY` and line 62 `0x35 RESTORE_BASEAPP`: "Source
//!   only", so no binary evidence.
//! - Lines 55-56 (`0x10-0x2F` UPDATE_AVATAR) and line 65 (`0x38+` ENTITY_MESSAGE):
//!   Ghidra-verified ranges. Each id in them has its own wire name, and the doc
//!   does not name the single id, so no row is seeded.
//! - Line 66 `0xFF REPLY_MESSAGE`: Pcap only.
//! - The Client-to-Server table (lines 307-321) has no Verified column. Its one
//!   Ghidra citation (line 320, `0x0B`) covers a body size, not the message, so
//!   no client-to-server row is seeded.
//! - Entity methods: no line of the doc names one as binary-verified, so
//!   `evidence.toml` has no `[[method]]` row. [`apply`] still handles them.

use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use serde::Deserialize;

use crate::{Direction, Evidence, ProtocolModel};

/// Why the evidence index could not be read.
#[derive(Debug)]
pub enum EvidenceError {
    /// The index file could not be read.
    Io { path: PathBuf, source: io::Error },
    /// The index file is not TOML of the expected shape, or names an unknown
    /// evidence kind or direction.
    Parse {
        path: PathBuf,
        source: toml::de::Error,
    },
}

impl std::fmt::Display for EvidenceError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Io { path, source } => write!(f, "reading {}: {source}", path.display()),
            Self::Parse { path, source } => write!(f, "{}: {source}", path.display()),
        }
    }
}

impl std::error::Error for EvidenceError {}

/// The evidence index as `evidence.toml` spells it: `[[method]]` and
/// `[[message]]` rows.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EvidenceIndex {
    /// The `[[method]]` rows: entity methods the evidence confirms.
    pub methods: Vec<MethodEvidence>,
    /// The `[[message]]` rows: Mercury messages the evidence confirms.
    pub messages: Vec<MessageEvidence>,
}

/// One `[[method]]` row: a method of one entity class, in one section.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MethodEvidence {
    pub class: String,
    pub kind: MethodKind,
    pub name: String,
    pub evidence: EvidenceKind,
    pub source: String,
}

/// Which method section of an entity class a [`MethodEvidence`] row names.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum MethodKind {
    Client,
    Cell,
    Base,
}

/// One `[[message]]` row: a Mercury message of one direction.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct MessageEvidence {
    pub direction: Direction,
    pub name: String,
    pub evidence: EvidenceKind,
    pub source: String,
}

/// The kind of evidence a row records. `binary` is seen in the client binary.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EvidenceKind {
    Binary,
    Fixture,
}

/// Top-level shape of the TOML file: the two row arrays. Any other table is an
/// error, so a misspelt `[[metod]]` cannot be silently dropped.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct RawIndex {
    #[serde(default, rename = "method")]
    methods: Vec<MethodEvidence>,
    #[serde(default, rename = "message")]
    messages: Vec<MessageEvidence>,
}

impl EvidenceIndex {
    /// Parse the TOML text of an evidence index.
    pub fn parse(text: &str) -> Result<Self, toml::de::Error> {
        let raw: RawIndex = toml::from_str(text)?;
        Ok(Self {
            methods: raw.methods,
            messages: raw.messages,
        })
    }
}

/// Read and parse the evidence index at `path`.
pub(crate) fn load(path: &Path) -> Result<EvidenceIndex, EvidenceError> {
    let text = fs::read_to_string(path).map_err(|source| EvidenceError::Io {
        path: path.to_path_buf(),
        source,
    })?;
    EvidenceIndex::parse(&text).map_err(|source| EvidenceError::Parse {
        path: path.to_path_buf(),
        source,
    })
}

/// Write each row's evidence onto the model entry it names. Returns the rows
/// that name no model entry, as text, so the caller can report them.
pub(crate) fn apply(model: &mut ProtocolModel, idx: &EvidenceIndex) -> Vec<String> {
    let mut unknown = Vec::new();
    for row in &idx.messages {
        let found = model
            .messages
            .iter_mut()
            .find(|m| m.direction == row.direction && m.name == row.name);
        match found {
            Some(message) => message.evidence = evidence_of(row.evidence, &row.source),
            None => unknown.push(format!("message {:?} {}", row.direction, row.name)),
        }
    }
    for row in &idx.methods {
        let class = model.classes.iter_mut().find(|c| c.name == row.class);
        let methods = class.map(|c| match row.kind {
            MethodKind::Client => &mut c.client_methods,
            MethodKind::Cell => &mut c.cell_methods,
            MethodKind::Base => &mut c.base_methods,
        });
        let found = methods.and_then(|m| m.iter_mut().find(|m| m.name == row.name));
        match found {
            Some(method) => method.evidence = evidence_of(row.evidence, &row.source),
            None => unknown.push(format!("method {} {:?} {}", row.class, row.kind, row.name)),
        }
    }
    unknown
}

/// The model's [`Evidence`] for a row: `source` is the doc anchor that names it.
fn evidence_of(kind: EvidenceKind, source: &str) -> Evidence {
    match kind {
        EvidenceKind::Binary => Evidence::Binary(source.to_string()),
        EvidenceKind::Fixture => Evidence::Fixture(source.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::Message;

    /// A model with one message, `tickSync` from the server, and no classes.
    fn model_with_tick_sync() -> ProtocolModel {
        ProtocolModel {
            messages: vec![Message {
                id: 0x0D,
                direction: Direction::ServerToClient,
                name: "tickSync".to_string(),
                evidence: Evidence::Unverified,
            }],
            classes: Vec::new(),
        }
    }

    #[test]
    fn unknown_key_reported() {
        let idx = EvidenceIndex::parse(
            r#"
[[message]]
direction = "ServerToClient"
name = "tickSnyc"
evidence = "binary"
source = "doc.md#x"
"#,
        )
        .unwrap();
        let mut model = model_with_tick_sync();
        let unknown = apply(&mut model, &idx);
        assert_eq!(unknown, vec!["message ServerToClient tickSnyc".to_string()]);
        assert_eq!(model.messages[0].evidence, Evidence::Unverified);
    }

    #[test]
    fn binary_entry_applied() {
        let idx = EvidenceIndex::parse(
            r#"
[[message]]
direction = "ServerToClient"
name = "tickSync"
evidence = "binary"
source = "doc.md#master-message-table"
"#,
        )
        .unwrap();
        let mut model = model_with_tick_sync();
        assert!(apply(&mut model, &idx).is_empty());
        assert_eq!(
            model.messages[0].evidence,
            Evidence::Binary("doc.md#master-message-table".to_string())
        );
    }

    #[test]
    fn method_entry_applied() {
        let idx = EvidenceIndex::parse(
            r#"
[[method]]
class = "SGWPlayer"
kind = "client"
name = "onEntityMove"
evidence = "binary"
source = "doc.md#x"
"#,
        )
        .unwrap();
        let mut model = ProtocolModel {
            messages: Vec::new(),
            classes: vec![crate::EntityClass {
                client_index: 2,
                name: "SGWPlayer".to_string(),
                client_methods: vec![crate::Method {
                    index: 0,
                    name: "onEntityMove".to_string(),
                    args: Vec::new(),
                    exposed: false,
                    evidence: Evidence::Unverified,
                }],
                cell_methods: Vec::new(),
                base_methods: Vec::new(),
                properties: Vec::new(),
            }],
        };
        assert!(apply(&mut model, &idx).is_empty());
        assert_eq!(
            model.classes[0].client_methods[0].evidence,
            Evidence::Binary("doc.md#x".to_string())
        );
    }

    #[test]
    fn misspelt_field_rejected() {
        assert!(EvidenceIndex::parse(
            "[[message]]\ndirection = \"ServerToClient\"\nnmae = \"x\"\nevidence = \"binary\"\nsource = \"s\"\n",
        )
        .is_err());
    }

    /// The seed file names only messages the model has, so every row applies.
    #[test]
    fn seed_file_has_no_unknown_keys() {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR"));
        let mut model = crate::build(&dir.join("../../entities/defs")).unwrap();
        let idx = crate::load_evidence(&dir.join("evidence.toml")).unwrap();
        assert_eq!(apply(&mut model, &idx), Vec::<String>::new());
    }
}
