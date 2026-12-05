//! The repository root, for tests that read a tracked file.
//!
//! A test used to build its path from `CARGO_MANIFEST_DIR` and a fixed number
//! of `..` steps, so a crate that moved one level deeper read the wrong
//! folder. This module finds the root by its marker instead: the first
//! ancestor of the crate that holds `rust-toolchain.toml`. `CIMMERIA_REPO_ROOT`
//! overrides the walk, for a checkout that a test binary runs outside of.

use std::ffi::OsString;
use std::path::{Path, PathBuf};

/// The file whose folder is the repository root.
const MARKER: &str = "rust-toolchain.toml";

/// The environment variable that names the repository root.
const ENV_VAR: &str = "CIMMERIA_REPO_ROOT";

/// The repository root: `CIMMERIA_REPO_ROOT` when set and non-empty, else the first
/// ancestor of this crate's manifest folder that holds `rust-toolchain.toml`.
///
/// Panics when neither gives a root.
pub fn repo_root() -> PathBuf {
    repo_root_from(
        std::env::var_os(ENV_VAR),
        Path::new(env!("CARGO_MANIFEST_DIR")),
    )
}

/// `repo_root().join(rel)`; `rel` uses `/` separators.
pub fn repo_file(rel: &str) -> PathBuf {
    repo_root().join(rel)
}

/// The pure part of [`repo_root`]: the environment value wins when it is
/// non-empty, else the walk up from `manifest_dir`.
fn repo_root_from(env: Option<OsString>, manifest_dir: &Path) -> PathBuf {
    if let Some(root) = env.filter(|value| !value.is_empty()) {
        return PathBuf::from(root);
    }
    manifest_dir
        .ancestors()
        .find(|dir| dir.join(MARKER).is_file())
        .map(Path::to_path_buf)
        .unwrap_or_else(|| {
            panic!(
                "no {MARKER} found in {} or its ancestors; set {ENV_VAR} to the repository root",
                manifest_dir.display()
            )
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn env_override_wins() {
        let manifest = Path::new(env!("CARGO_MANIFEST_DIR"));
        let root = repo_root_from(Some(OsString::from("/elsewhere/cimmeria")), manifest);
        assert_eq!(root, PathBuf::from("/elsewhere/cimmeria"));
    }

    #[test]
    fn empty_env_is_ignored() {
        let manifest = Path::new(env!("CARGO_MANIFEST_DIR"));
        let walked = repo_root_from(None, manifest);
        assert_eq!(repo_root_from(Some(OsString::new()), manifest), walked);
        assert!(walked.join(MARKER).is_file());
    }

    #[test]
    fn walks_up_to_the_marker() {
        let base = std::env::temp_dir().join(format!(
            "cimmeria-repo-path-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|elapsed| elapsed.as_nanos())
                .unwrap_or_default()
        ));
        let root = base.join("repo");
        let deep = root.join("crates").join("nested").join("src");
        std::fs::create_dir_all(&deep).expect("create the temp tree");
        std::fs::write(root.join(MARKER), "[toolchain]\n").expect("write the marker");

        let found = repo_root_from(None, &deep);
        let _ = std::fs::remove_dir_all(&base);
        assert_eq!(found, root);
    }

    #[test]
    fn repo_file_finds_rust_toolchain() {
        assert!(repo_file(MARKER).is_file());
    }
}
