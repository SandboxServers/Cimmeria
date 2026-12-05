"""Tests for the dependency-direction guard (direction.py)."""

from __future__ import annotations

import contextlib
import io
import tempfile
import unittest
from pathlib import Path

import direction

PREFIXES = {"": "server", "crates/launcher": "launcher", "tools/": "tools"}
SERVER_TO_LAUNCHER = "cimmeria-server -> cimmeria-launcher-core"


def _crate(name: str, extra: str = "") -> str:
    """A minimal package manifest with extra table text appended."""
    return f'[package]\nname = "{name}"\nversion = "0.1.0"\n\n{extra}'


def _workspace(root: Path, members: dict[str, str], root_extra: str = "") -> None:
    """Write the root manifest and one Cargo.toml per member dir."""
    listed = ", ".join(f'"{m}"' for m in members)
    (root / "Cargo.toml").write_text(f"[workspace]\nmembers = [{listed}]\n{root_extra}", encoding="utf-8")
    for rel, body in members.items():
        (root / rel).mkdir(parents=True, exist_ok=True)
        (root / rel / "Cargo.toml").write_text(body, encoding="utf-8")


def _repos(root: Path, allow: list[str]) -> Path:
    """Write a repos.toml with the test prefixes and allowlist."""
    lines = ["[prefixes]"]
    lines += [f'"{k}" = "{v}"' for k, v in PREFIXES.items()]
    lines += ["[launcher]", "may_depend_on = [" + ", ".join(f'"{a}"' for a in allow) + "]"]
    path = root / "repos.toml"
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def _server_depends_on_launcher(root: Path) -> None:
    """Server crate depending on a launcher crate, by path."""
    _workspace(
        root,
        {
            "crates/server": _crate("cimmeria-server", '[dependencies]\ncimmeria-launcher-core = { path = "../launcher-core" }\n'),
            "crates/launcher-core": _crate("cimmeria-launcher-core"),
        },
    )


class DirectionTests(unittest.TestCase):
    def test_server_to_launcher_flagged(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _server_depends_on_launcher(root)
            found = direction.find_violations(root, PREFIXES, set())
            self.assertEqual(found, {SERVER_TO_LAUNCHER})

    def test_allowlisted_edge_ok(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _workspace(
                root,
                {
                    "crates/launcher-core": _crate(
                        "cimmeria-launcher-core", '[dependencies]\ncimmeria-shared-lib = { path = "../shared-lib" }\n'
                    ),
                    "crates/shared-lib": _crate("cimmeria-shared-lib"),
                },
            )
            self.assertEqual(
                direction.find_violations(root, PREFIXES, {"cimmeria-shared-lib"}),
                set(),
            )
            self.assertEqual(
                direction.find_violations(root, PREFIXES, set()),
                {"cimmeria-launcher-core -> cimmeria-shared-lib"},
            )

    def test_baseline_suppresses(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _server_depends_on_launcher(root)
            repos = _repos(root, [])
            baseline = root / "baseline.txt"
            argv = ["--check", "--root", str(root), "--repos", str(repos), "--baseline", str(baseline)]
            with contextlib.redirect_stderr(io.StringIO()):
                self.assertEqual(direction.main(argv), 1)
                direction.write_baseline(baseline, {SERVER_TO_LAUNCHER})
                self.assertEqual(direction.main(argv), 0)
                baseline.write_text("", encoding="utf-8")
                self.assertEqual(direction.main(argv), 1)

    def test_stale_baseline_line_warns(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _workspace(root, {"crates/server": _crate("cimmeria-server")})
            repos = _repos(root, [])
            baseline = root / "baseline.txt"
            baseline.write_text("cimmeria-gone -> cimmeria-old\n", encoding="utf-8")
            argv = ["--check", "--root", str(root), "--repos", str(repos), "--baseline", str(baseline)]
            err = io.StringIO()
            with contextlib.redirect_stderr(err):
                self.assertEqual(direction.main(argv), 0)
            self.assertIn("stale baseline: remove it from the baseline", err.getvalue())

    def test_workspace_true_path_resolved(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _workspace(
                root,
                {
                    "crates/server": _crate("cimmeria-server", "[dependencies]\ncimmeria-launcher-core = { workspace = true }\n"),
                    "crates/launcher-core": _crate("cimmeria-launcher-core"),
                },
                root_extra='\n[workspace.dependencies]\ncimmeria-launcher-core = { path = "crates/launcher-core" }\n',
            )
            _, edges = direction.workspace_graph(root)
            self.assertEqual(edges, {("cimmeria-server", "cimmeria-launcher-core")})
            self.assertEqual(
                direction.find_violations(root, PREFIXES, set()),
                {SERVER_TO_LAUNCHER},
            )


if __name__ == "__main__":
    unittest.main()
