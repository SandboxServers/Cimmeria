//! Golden tests for the export (RS-22). A two-class fixture (`tests/golden/defs`,
//! with one interface) is read with `read_def`, rendered by `render::export`
//! and compared byte for byte with the files under `tests/golden/`.
//!
//! After a deliberate change to the rendering, run the tests with
//! `PROTOCOL_EXPORT_BLESS=1` once to rewrite the golden files, then review
//! the diff.

use std::env;
use std::fs;
use std::path::{Path, PathBuf};

use cimmeria_protocol_model::def::{read_def, DefFile, RawMethod};
use cimmeria_protocol_model::{
    render, Direction, EntityClass, Evidence, Message, Method, ProtocolModel,
};

fn golden_dir() -> PathBuf {
    PathBuf::from(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/golden"))
}

/// Which method section of a def to flatten.
#[derive(Clone, Copy)]
enum Section {
    Client,
    Cell,
    Base,
}

fn load(path: &Path) -> DefFile {
    let text = fs::read_to_string(path).unwrap_or_else(|e| panic!("{}: {e}", path.display()));
    read_def(&text).unwrap_or_else(|e| panic!("{}: {e}", path.display()))
}

fn raw(def: &DefFile, section: Section) -> &[RawMethod] {
    match section {
        Section::Client => &def.client,
        Section::Cell => &def.cell,
        Section::Base => &def.base,
    }
}

/// The flattened table of `section` over `levels` (interfaces first, then the
/// class), with cell and base methods limited to `<Exposed/>` ones, as the
/// builder does for the full wire.
fn table(levels: &[&DefFile], section: Section) -> Vec<Method> {
    let exposed_only = !matches!(section, Section::Client);
    levels
        .iter()
        .flat_map(|def| raw(def, section).iter())
        .filter(|method| !exposed_only || method.exposed)
        .enumerate()
        .map(|(index, method)| Method {
            index: u16::try_from(index).unwrap(),
            name: method.name.clone(),
            args: method.args.clone(),
            exposed: method.exposed,
            evidence: Evidence::Unverified,
        })
        .collect()
}

/// The fixture: `Alpha` implements `Greeter`, `Beta` stands alone.
fn fixture_model() -> ProtocolModel {
    let defs = golden_dir().join("defs");
    let greeter = load(&defs.join("interfaces").join("Greeter.def"));
    let alpha = load(&defs.join("Alpha.def"));
    let beta = load(&defs.join("Beta.def"));
    let alpha_levels = [&greeter, &alpha];

    let mut alpha_client = table(&alpha_levels, Section::Client);
    alpha_client[1].evidence = Evidence::Fixture("tests/golden/defs/Alpha.def".to_string());
    ProtocolModel {
        messages: vec![
            Message {
                id: 1,
                direction: Direction::ClientToServer,
                name: "logOn".to_string(),
                evidence: Evidence::Binary(
                    "docs/protocol/client-verified-wire-formats.md#master-message-table"
                        .to_string(),
                ),
            },
            Message {
                id: 1,
                direction: Direction::ServerToClient,
                name: "onLogOn".to_string(),
                evidence: Evidence::Unverified,
            },
        ],
        classes: vec![
            EntityClass {
                client_index: 1,
                name: "Alpha".to_string(),
                client_methods: alpha_client,
                cell_methods: table(&alpha_levels, Section::Cell),
                base_methods: table(&alpha_levels, Section::Base),
                properties: alpha.properties.clone(),
            },
            EntityClass {
                client_index: 2,
                name: "Beta".to_string(),
                client_methods: table(&[&beta], Section::Client),
                cell_methods: table(&[&beta], Section::Cell),
                base_methods: table(&[&beta], Section::Base),
                properties: beta.properties.clone(),
            },
        ],
    }
}

#[test]
fn golden_export_matches() {
    let pages = render::export(&fixture_model()).unwrap();
    let golden = golden_dir();
    if env::var_os("PROTOCOL_EXPORT_BLESS").is_some() {
        for page in &pages {
            let path = golden.join(&page.path);
            fs::create_dir_all(path.parent().unwrap()).unwrap();
            fs::write(&path, &page.text).unwrap();
        }
    }
    for page in &pages {
        let expected = fs::read(golden.join(&page.path))
            .unwrap_or_else(|e| panic!("golden {}: {e}", page.path));
        assert_eq!(
            page.text.as_bytes(),
            expected.as_slice(),
            "{} differs from its golden file",
            page.path
        );
    }
    // protocol.json sits beside pages/; every other golden file must be a page.
    let pages_on_disk = fs::read_dir(golden.join("pages")).unwrap().count();
    assert_eq!(
        pages_on_disk + 1,
        pages.len(),
        "the golden directory holds a file the export does not write"
    );
}

#[test]
fn rendering_is_deterministic() {
    let first = render::export(&fixture_model()).unwrap();
    let second = render::export(&fixture_model()).unwrap();
    assert_eq!(first, second);
    for page in &first {
        assert!(!page.text.contains('\r'), "{} has a CR", page.path);
    }
}
