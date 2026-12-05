"""Tests for citations.py and premove_grep.py, each on a temporary git repository."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from citations import find_citations, owner_of, owners

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "premove_grep.py"
GITHUB = "https://github.com/SandboxServers/Cimmeria"


def _git(repo: Path, *args: str) -> None:
    subprocess.run(
        ["git", "-C", str(repo), "-c", "commit.gpgsign=false", *args],
        check=True,
        capture_output=True,
    )


def make_repo(test: unittest.TestCase, files: dict[str, str]) -> Path:
    """A temporary git repository holding files, committed once."""
    root = Path(tempfile.mkdtemp(prefix="rs-citations-"))
    test.addCleanup(_remove, root)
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


def _remove(root: Path) -> None:
    """Delete a temporary repository, including the read-only git object files."""
    shutil.rmtree(root, onerror=_make_writable)


def _make_writable(func, path, _exc_info) -> None:  # type: ignore[no-untyped-def]
    """rmtree hook: clear the read-only bit git sets on object files, then retry."""
    Path(path).chmod(0o700)
    func(path)


def run_cli(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    """Run premove_grep.py with repo as the working directory."""
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        cwd=repo,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=False,
    )


class CitationFormTests(unittest.TestCase):
    """Each citation form, and the boundaries that must not match."""

    def forms(self, files: dict[str, str], old: str, exclude: tuple[str, ...] = ()) -> list[tuple[str, str, str]]:
        repo = make_repo(self, files)
        return [(c.file, c.form, c.target) for c in find_citations(repo, old, exclude)]

    def test_absolute_found(self) -> None:
        hits = self.forms({"docs/x.md": "see docs/analysis/foo/README.md\n"}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/x.md", "absolute", "docs/analysis/foo/README.md")])

    def test_longer_path_not_matched(self) -> None:
        hits = self.forms({"docs/x.md": "crates/launcher/desktop/frontend/x\n"}, "frontend/")
        self.assertEqual(hits, [])

    def test_sibling_prefix_not_matched(self) -> None:
        hits = self.forms({"docs/x.md": "foobar/x and xfoo/y\n"}, "foo/")
        self.assertEqual(hits, [])

    def test_backslash_found(self) -> None:
        hits = self.forms({"docs/x.md": "docs\\analysis\\foo\\README.md\n"}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/x.md", "backslash", "docs/analysis/foo/README.md")])

    def test_relative_link_resolved(self) -> None:
        hits = self.forms(
            {"docs/guides/a.md": "[x](../analysis/foo/README.md#top)\n"},
            "docs/analysis/foo/",
        )
        self.assertEqual(hits, [("docs/guides/a.md", "relative", "docs/analysis/foo/README.md")])

    def test_url_found(self) -> None:
        line = f"{GITHUB}/blob/main/docs/analysis/foo/README.md\n"
        hits = self.forms({"docs/x.md": line}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/x.md", "url", "docs/analysis/foo/README.md")])

    def test_tag_permalink_not_matched(self) -> None:
        line = f"{GITHUB}/blob/archive/ledger/foo/docs/analysis/foo/README.md\n"
        hits = self.forms({"docs/x.md": line}, "docs/analysis/foo/")
        self.assertEqual(hits, [])

    def test_dotdot_prefix_is_absolute(self) -> None:
        hits = self.forms({"docs/x.md": "../docs/analysis/foo/README.md\n"}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/x.md", "absolute", "docs/analysis/foo/README.md")])

    def test_excluded_path_skipped(self) -> None:
        files = {
            "docs/analysis/bar/notes.md": "docs/analysis/foo/README.md\n",
            "docs/analysis/foo/README.md": "docs/analysis/foo/README.md\n",
            "docs/x.md": "docs/analysis/foo/README.md\n",
        }
        hits = self.forms(files, "docs/analysis/foo/", ("docs/analysis/bar/",))
        self.assertEqual(hits, [("docs/x.md", "absolute", "docs/analysis/foo/README.md")])

    def test_unicode_line_separator_no_crash(self) -> None:
        hits = self.forms({"docs/x.md": "a docs/analysis/foo/README.md b\n"}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/x.md", "absolute", "docs/analysis/foo/README.md")])

    def test_non_ascii_path_found(self) -> None:
        hits = self.forms({"docs/café.md": "see docs/analysis/foo/README.md\n"}, "docs/analysis/foo/")
        self.assertEqual(hits, [("docs/café.md", "absolute", "docs/analysis/foo/README.md")])

    def test_deleted_unstaged_md_skipped(self) -> None:
        repo = make_repo(self, {"docs/a.md": "[x](analysis/foo/README.md)\n"})
        (repo / "docs/a.md").unlink()
        self.assertEqual(find_citations(repo, "docs/analysis/foo/"), [])


class OwnershipTests(unittest.TestCase):
    """The ownership register and the blocked column."""

    def write_tsv(self, repo: Path) -> Path:
        tsv = repo / "ownership.tsv"
        rows = [
            "campaign\tstate\tprefix\tevidence",
            "launcher-win-arm64\topen\tdocs/analysis/launcher-win-arm64/\tcampaigns.md",
            "old-campaign\tclosed\tdocs/guides/\tclosed",
        ]
        tsv.write_bytes(("\r\n".join(rows) + "\r\n").encode("utf-8"))
        return tsv

    def test_owned_hit_blocked(self) -> None:
        files = {
            "docs/analysis/launcher-win-arm64/notes.md": "see docs/analysis/foo/README.md\n",
            "docs/guides/a.md": "see docs/analysis/foo/README.md\n",
        }
        repo = make_repo(self, files)
        tsv = self.write_tsv(repo)
        rows = owners(tsv)
        self.assertEqual(rows, [("launcher-win-arm64", "open", "docs/analysis/launcher-win-arm64/")])
        self.assertIsNone(owner_of("docs/guides/a.md", rows))
        self.assertEqual(owner_of("docs/analysis/launcher-win-arm64/x.md", rows), "launcher-win-arm64")
        result = run_cli(repo, "docs/analysis/foo/", "--owned", str(tsv))
        self.assertEqual(result.returncode, 1, result.stderr)
        self.assertIn("docs/analysis/launcher-win-arm64/notes.md:1:absolute:BLOCKED:launcher-win-arm64:", result.stdout)
        self.assertIn("docs/guides/a.md:1:absolute:-:", result.stdout)
        self.assertIn("citations=2 files=2 blocked=1", result.stdout)


class CliTests(unittest.TestCase):
    """Exit codes and the row format of premove_grep.py."""

    def test_exit_codes(self) -> None:
        repo = make_repo(self, {"docs/guides/a.md": "docs/analysis/foo/README.md\n"})
        hit = run_cli(repo, "docs/analysis/foo/")
        self.assertEqual(hit.returncode, 1, hit.stderr)
        self.assertIn("docs/guides/a.md:1:absolute:-:docs/analysis/foo/README.md", hit.stdout)
        self.assertIn("citations=1 files=1 blocked=0", hit.stdout)
        miss = run_cli(repo, "docs/analysis/nothing/")
        self.assertEqual(miss.returncode, 0, miss.stderr)
        self.assertIn("citations=0 files=0 blocked=0", miss.stdout)
        usage = run_cli(repo)
        self.assertEqual(usage.returncode, 2)
        outside = Path(tempfile.mkdtemp(prefix="rs-outside-"))
        self.addCleanup(_remove, outside)
        not_git = run_cli(outside, "docs/analysis/foo/")
        self.assertEqual(not_git.returncode, 2, not_git.stderr)


if __name__ == "__main__":
    unittest.main()
