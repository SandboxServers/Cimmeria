"""Tests for measure.py, on temporary git repositories and with no network access."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from measure import by_top, parse_ls_tree, probe_rows

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "measure.py"
BUILD_TIME_TEXT = "not measured (D-RS23)"


def _git(repo: Path, *args: str) -> None:
    subprocess.run(
        ["git", "-C", str(repo), "-c", "commit.gpgsign=false", *args],
        check=True,
        capture_output=True,
    )


def make_repo(test: unittest.TestCase, files: dict[str, str]) -> Path:
    """A temporary git repository holding files, committed once."""
    root = Path(tempfile.mkdtemp(prefix="rs-measure-test-"))
    test.addCleanup(shutil.rmtree, root, ignore_errors=True)
    _git(root, "init", "-q")
    _git(root, "config", "user.email", "test@example.invalid")
    _git(root, "config", "user.name", "test")
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(text.encode("utf-8"))
    _git(root, "add", "-A")
    _git(root, "commit", "-q", "-m", "init")
    return root


class MeasureTests(unittest.TestCase):
    """The pure helpers and the end-to-end report."""

    def test_parse_ls_tree_handles_submodule_dash(self) -> None:
        lines = [
            "100644 blob 1111111111111111111111111111111111111111      12\tcrates/a.rs",
            "160000 commit 2222222222222222222222222222222222222222    -\tvendor/sub",
        ]
        self.assertEqual(parse_ls_tree(lines), [("crates/a.rs", 12), ("vendor/sub", 0)])

    def test_by_top_sums(self) -> None:
        items = [("crates/a.rs", 3), ("crates/b.rs", 4), ("README.md", 1)]
        self.assertEqual(by_top(items), {"crates": 7, "README.md": 1})

    def test_probe_counts_on_temp_repo(self) -> None:
        repo = make_repo(
            self,
            {"a.txt": "needle", "docs/analysis/x.md": "needle here", "b.txt": "nothing"},
        )
        sizes = {"a.txt": 6, "docs/analysis/x.md": 11, "b.txt": 7}
        rows = probe_rows(repo, "HEAD", ("needle", "absent"), sizes)
        self.assertEqual(rows[2], "| `needle` | 2 | 17 | 1 |")
        self.assertEqual(rows[3], "| `absent` | 0 | 0 | 0 |")

    def test_no_clone_says_not_measured(self) -> None:
        repo = make_repo(self, {"crates/a.rs": "fn main() {}\n", "README.md": "# x\n"})
        done = subprocess.run(
            [sys.executable, str(SCRIPT)],
            cwd=repo,
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=False,
        )
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertIn("| size-pack | not measured |", done.stdout)
        self.assertIn(BUILD_TIME_TEXT, done.stdout)
        listed = subprocess.run(
            ["git", "-C", str(repo), "ls-files"], capture_output=True, text=True, check=True
        ).stdout.splitlines()
        self.assertIn(f"| **Total** | **{len(listed)}** |", done.stdout)


if __name__ == "__main__":
    unittest.main()
