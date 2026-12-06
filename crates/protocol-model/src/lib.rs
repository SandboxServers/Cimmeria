//! The typed protocol model: the Mercury messages and the entity classes the
//! client and the server share, with every method's index, arguments and
//! evidence. The model is read from `entities/defs/` (see [`def`]) and is
//! checked against `cimmeria_wire::names` (RS-20).
//!
//! Every list is in wire-index order. All types derive `Debug`, `Clone`,
//! `PartialEq`, `Eq` and `serde::Serialize`.

mod build;
pub mod def;
mod evidence;
pub mod render;

use std::path::Path;

pub use build::BuildError;
pub use def::{read_def, DefError, DefFile, RawMethod};
pub use evidence::{EvidenceError, EvidenceIndex};

/// Build the model from the `.def` files in `defs_dir` (`entities/defs`): the
/// messages and classes `cimmeria_wire::names` knows, with each class's
/// flattened method tables. Evidence is `Unverified` until [`apply`] sets it.
pub fn build(defs_dir: &Path) -> Result<ProtocolModel, BuildError> {
    build::assemble(defs_dir)
}

/// Read the evidence index at `path` (`crates/protocol-model/evidence.toml`).
pub fn load_evidence(path: &Path) -> Result<EvidenceIndex, EvidenceError> {
    evidence::load(path)
}

/// Write the index's evidence onto `model`: each `[[message]]` and `[[method]]`
/// row that names a model entry sets that entry's evidence. Returns the rows
/// that name nothing in the model, so a misspelt key is reported, not dropped.
pub fn apply(model: &mut ProtocolModel, idx: &EvidenceIndex) -> Vec<String> {
    evidence::apply(model, idx)
}

/// The whole model: every Mercury message and every entity class.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct ProtocolModel {
    pub messages: Vec<Message>,
    pub classes: Vec<EntityClass>,
}

/// One Mercury message id, the direction it travels and its evidence.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct Message {
    pub id: u8,
    pub direction: Direction,
    pub name: String,
    pub evidence: Evidence,
}

/// Which way a message travels. The label follows the wire: a
/// server-to-client id is named by `client_msg_name` (the ClientInterface table).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum Direction {
    ClientToServer,
    ServerToClient,
}

/// One entity class, keyed by its clientIndex (the wire typeID).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct EntityClass {
    pub client_index: u8,
    pub name: String,
    pub client_methods: Vec<Method>,
    pub cell_methods: Vec<Method>,
    pub base_methods: Vec<Method>,
    pub properties: Vec<Property>,
}

/// One method of an entity class, at its flattened wire index.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct Method {
    pub index: u16,
    pub name: String,
    pub args: Vec<Arg>,
    pub exposed: bool,
    pub evidence: Evidence,
}

/// One argument of a method: its name when the `.def` gives one, and its type
/// as written in the `.def` (`INT32`, `ARRAY <of> WSTRING </of>`).
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct Arg {
    pub name: Option<String>,
    pub ty: String,
}

/// One persistent or replicated property of an entity class.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub struct Property {
    pub name: String,
    pub ty: String,
    pub flags: String,
}

/// Where a method's or message's shape was confirmed. `Unverified` until the
/// evidence index is applied with [`apply`].
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize)]
pub enum Evidence {
    /// Seen in a recorded fixture, with the source that names the fixture.
    Fixture(String),
    /// Seen in the client binary, with the doc anchor that names the binary
    /// evidence (the `source` of the evidence row).
    Binary(String),
    Unverified,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn model_serializes_to_json() {
        let method = Method {
            index: 3,
            name: "logOff".to_string(),
            args: vec![Arg {
                name: Some("Disconnect".to_string()),
                ty: "INT8".to_string(),
            }],
            exposed: true,
            evidence: Evidence::Unverified,
        };
        let json = serde_json::to_string(&method).unwrap();
        assert_eq!(
            json,
            r#"{"index":3,"name":"logOff","args":[{"name":"Disconnect","ty":"INT8"}],"exposed":true,"evidence":"Unverified"}"#
        );
    }
}
