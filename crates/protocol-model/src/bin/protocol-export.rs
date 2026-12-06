//! `protocol-export`: writes the protocol model as `protocol.json` and the
//! Markdown pages under `pages/` (RS-22).
//!
//! `protocol-export --defs <dir> --evidence <file> --out <dir>`. The defaults
//! are the repo's `entities/defs` and the crate's `evidence.toml`.

use std::fs;
use std::path::PathBuf;
use std::process::ExitCode;

use cimmeria_protocol_model::{apply, build, load_evidence, render};

/// The repo's entity definitions, relative to this crate.
const DEFAULT_DEFS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../entities/defs");
/// The evidence index beside this crate's `Cargo.toml`.
const DEFAULT_EVIDENCE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/evidence.toml");
const USAGE: &str = "usage: protocol-export [--defs <dir>] [--evidence <file>] --out <dir>";

fn main() -> ExitCode {
    match run(std::env::args().skip(1)) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("protocol-export: {message}");
            ExitCode::FAILURE
        }
    }
}

/// Parse the flags, build the model, apply the evidence and write every page.
fn run(args: impl Iterator<Item = String>) -> Result<(), String> {
    let mut defs = PathBuf::from(DEFAULT_DEFS);
    let mut evidence = PathBuf::from(DEFAULT_EVIDENCE);
    let mut out = None;
    let mut args = args;
    while let Some(flag) = args.next() {
        let value = args
            .next()
            .ok_or_else(|| format!("{flag} needs a value; {USAGE}"))?;
        match flag.as_str() {
            "--defs" => defs = PathBuf::from(value),
            "--evidence" => evidence = PathBuf::from(value),
            "--out" => out = Some(PathBuf::from(value)),
            other => return Err(format!("unknown flag {other}; {USAGE}")),
        }
    }
    let out = out.ok_or_else(|| format!("--out is required; {USAGE}"))?;

    let mut model = build(&defs).map_err(|e| e.to_string())?;
    let index = load_evidence(&evidence).map_err(|e| e.to_string())?;
    for row in apply(&mut model, &index) {
        eprintln!("protocol-export: evidence row names nothing in the model: {row}");
    }

    let pages = render::export(&model).map_err(|e| e.to_string())?;
    for page in &pages {
        let path = out.join(&page.path);
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("{}: {e}", parent.display()))?;
        }
        fs::write(&path, &page.text).map_err(|e| format!("{}: {e}", path.display()))?;
    }
    println!(
        "protocol-export: wrote {} files to {}",
        pages.len(),
        out.display()
    );
    Ok(())
}
