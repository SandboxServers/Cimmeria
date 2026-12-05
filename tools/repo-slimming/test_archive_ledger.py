"""Tests for archive_ledger.py, each on a temporary git repository."""

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "archive_ledger.py"
HEADER = "campaign\tstate\tprefix\tevidence\n"


def _git(repo: Path, *args: str) -> str:
    done = subprocess.run(
        ["git", "-C", str(repo), "-c", "commit.gpgsign=false", *args],
        check=True,
        capture_output=True,
    )
    return done.stdout.decode("utf-8").strip()


def make_repo(test: unittest.TestCase, files: dict[str, str]) -> Path:
    """A temporary git repository holding files, committed once."""
    root = Path(tempfile.mkdtemp(prefix="rs-archive-"))
    test.addCleanup(shutil.rmtree, root, ignore_errors=True)
    _git(root, "init", "-q")
    _git(root, "config", "user.email", "test@example.invalid")
    _git(root, "config", "user.name", "test")
    _commit(root, files, "init")
    return root


def _commit(root: Path, files: dict[str, str], message: str) -> None:
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(text.encode("utf-8"))
    _git(root, "add", "-A")
    _git(root, "commit", "-q", "-m", message)


def write_tsv(root: Path, rows: list[str]) -> Path:
    """A register next to the repository with the given rows."""
    tsv = root / "ownership.tsv"  # untracked: written after the commits
    tsv.write_bytes((HEADER + "".join(r + "\n" for r in rows)).encode("utf-8"))
    return tsv


def run(root: Path, *args: str) -> subprocess.CompletedProcess[bytes]:
    """Run archive_ledger.py in the repository with the given arguments."""
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        cwd=root,
        capture_output=True,
        check=False,
    )


class ArchiveLedgerTests(unittest.TestCase):
    def test_refuses_open_slug(self) -> None:
        root = make_repo(self, {"docs/analysis/foo/README.md": "# foo\n"})
        out = root / "out"
        tsv = write_tsv(root, ["foo\topen\tdocs/analysis/foo/\tPR"])
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 1, done.stderr)
        self.assertFalse(out.exists(), "a refused slug writes nothing")

        # an unknown row whose prefix lies in the folder also keeps the slug open
        tsv = write_tsv(root, ["unmapped:x\tunknown\tdocs/analysis/foo/\tbranch"])
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 1, done.stderr)

        tsv = write_tsv(root, ["foo\tclosed\tdocs/analysis/foo/\tPR"])
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 0, done.stderr)

    def test_slug_with_dotdot_refused(self) -> None:
        root = make_repo(self, {"docs/analysis/foo/README.md": "# foo\n"})
        tsv = write_tsv(root, ["foo\tclosed\tdocs/analysis/foo/\tPR"])
        done = run(root, "foo..bar", "--owned", str(tsv), "--out", str(root / "out"), "--ref", "HEAD")
        self.assertEqual(done.returncode, 2, done.stderr)

    def test_tag_sha_is_last_folder_commit(self) -> None:
        root = make_repo(self, {"docs/analysis/foo/README.md": "# foo\n"})
        folder_sha = _git(root, "rev-parse", "HEAD")
        _commit(root, {"unrelated.txt": "x\n"}, "elsewhere")
        tsv = write_tsv(root, ["foo\tclosed\tdocs/analysis/foo/\tPR"])
        out = root / "out"
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 0, done.stderr)
        tag_lines = (out / "foo.tag.txt").read_text(encoding="utf-8").splitlines()
        self.assertEqual(tag_lines, ["archive/ledger/foo", folder_sha])
        title = (out / "foo.title.txt").read_text(encoding="utf-8").strip()
        self.assertEqual(title, "Archive: foo campaign ledger")

    def test_checklist_marks_done_rows(self) -> None:
        packets = (
            "| Packet | Status |\n"
            "|---|---|\n"
            "| PK-01 | Done |\n"
            "| **PK-02a** | Integrated in #12 |\n"
            "| PK-03 | Open |\n"
            "| Notes | Done |\n"
        )
        root = make_repo(self, {"docs/analysis/foo/PACKETS.md": packets, "docs/analysis/foo/sub/X-01.md": "| X-01 | Done |\n"})
        tsv = write_tsv(root, ["foo\tclosed\tdocs/analysis/foo/\tPR"])
        out = root / "out"
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 0, done.stderr)
        body = (out / "foo.issue.md").read_text(encoding="utf-8")
        self.assertIn("- [x] PK-01 Done", body)
        self.assertIn("- [x] **PK-02a** Integrated in #12", body)
        self.assertIn("- [ ] PK-03 Open", body)
        self.assertNotIn("Notes", body)
        self.assertNotIn("X-01", body, "only top-level Markdown files are read")
        self.assertIn("https://github.com/SandboxServers/Cimmeria/tree/archive/ledger/foo/docs/analysis/foo", body)

    def test_body_capped_at_65536(self) -> None:
        readme = "word " * 40000
        root = make_repo(self, {"docs/analysis/foo/README.md": readme})
        tsv = write_tsv(root, ["foo\tclosed\tdocs/analysis/foo/\tPR"])
        out = root / "out"
        done = run(root, "foo", "--owned", str(tsv), "--out", str(out), "--ref", "HEAD")
        self.assertEqual(done.returncode, 0, done.stderr)
        body = (out / "foo.issue.md").read_text(encoding="utf-8")
        self.assertLessEqual(len(body), 65536)
        last = body.rstrip("\n").splitlines()[-1]
        self.assertIn("https://github.com/SandboxServers/Cimmeria/tree/archive/ledger/foo/docs/analysis/foo", last)


if __name__ == "__main__":
    unittest.main()
