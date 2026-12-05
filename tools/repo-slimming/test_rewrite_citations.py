"""Tests for rewrite_citations.py, each on a temporary git repository with a tag."""

from __future__ import annotations

import subprocess
import sys
import unittest
from pathlib import Path

from test_citations import GITHUB, make_repo

HERE = Path(__file__).resolve().parent
SCRIPT = HERE / "rewrite_citations.py"
TAG = "archive/legacy-cpp"
OLD = "docs/analysis/foo/"
PERMALINK_BLOB = f"{GITHUB}/blob/{TAG}/docs/analysis/foo/README.md"
FOLDER = {"docs/analysis/foo/README.md": "# foo\n"}


def tagged_repo(test: unittest.TestCase, files: dict[str, str]) -> Path:
    """A temporary repository holding files, with TAG on its only commit."""
    repo = make_repo(test, {**FOLDER, **files})
    subprocess.run(["git", "-C", str(repo), "tag", TAG], check=True, capture_output=True)
    return repo


def run_rewrite(repo: Path, *args: str) -> subprocess.CompletedProcess[str]:
    """Run rewrite_citations.py with repo as the working directory."""
    return subprocess.run(
        [sys.executable, str(SCRIPT), *args],
        cwd=repo,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=False,
    )


class RewriteTests(unittest.TestCase):
    """Each rewrite rule, the protected cases and the exit codes."""

    def test_markdown_link_rewritten_to_blob(self) -> None:
        repo = tagged_repo(self, {"docs/guides/a.md": "see [x](../analysis/foo/README.md#intro)\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        text = (repo / "docs/guides/a.md").read_text(encoding="utf-8")
        self.assertEqual(text, f"see [x]({PERMALINK_BLOB}#intro)\n")

    def test_folder_rewritten_to_tree(self) -> None:
        repo = tagged_repo(self, {"docs/guides/a.md": "see docs/analysis/foo/ here\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        text = (repo / "docs/guides/a.md").read_text(encoding="utf-8")
        self.assertEqual(text, f"see {GITHUB}/tree/{TAG}/docs/analysis/foo here\n")

    def test_crlf_file_stays_crlf(self) -> None:
        repo = tagged_repo(self, {"docs/guides/a.md": "see docs/analysis/foo/README.md\r\nnext\r\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        raw = (repo / "docs/guides/a.md").read_bytes()
        self.assertEqual(raw, f"see {PERMALINK_BLOB}\r\nnext\r\n".encode("utf-8"))

    def test_lf_file_stays_lf(self) -> None:
        repo = tagged_repo(self, {"docs/guides/a.md": "see docs/analysis/foo/README.md\nnext\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        raw = (repo / "docs/guides/a.md").read_bytes()
        self.assertEqual(raw, f"see {PERMALINK_BLOB}\nnext\n".encode("utf-8"))

    def test_rust_string_left_manual(self) -> None:
        source = 'let p = "docs/analysis/foo/README.md";\n'
        repo = tagged_repo(self, {"src/x.rs": source})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        self.assertIn("src/x.rs:1:MANUAL:", done.stdout)
        self.assertEqual((repo / "src/x.rs").read_text(encoding="utf-8"), source)

    def test_rust_comment_rewritten(self) -> None:
        repo = tagged_repo(self, {"src/x.rs": "// see docs/analysis/foo/README.md\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        text = (repo / "src/x.rs").read_text(encoding="utf-8")
        self.assertEqual(text, f"// see {PERMALINK_BLOB}\n")

    def test_hash_comment_rewritten(self) -> None:
        repo = tagged_repo(self, {"a.sh": "# see docs/analysis/foo/README.md\n"})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        text = (repo / "a.sh").read_text(encoding="utf-8")
        self.assertEqual(text, f"# see {PERMALINK_BLOB}\n")

    def test_cli_flag_left_manual(self) -> None:
        source = "python t.py --out docs/analysis/foo/README.md\n"
        repo = tagged_repo(self, {"ci/run.ps1": source})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        self.assertIn("MANUAL", done.stdout)
        self.assertEqual((repo / "ci/run.ps1").read_bytes(), source.encode("utf-8"))

    def test_rust_raw_string_left_manual(self) -> None:
        source = 'let a = r#"docs/analysis/foo/README.md"#;\n'
        repo = tagged_repo(self, {"src/x.rs": source})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        self.assertIn("MANUAL", done.stdout)
        self.assertEqual((repo / "src/x.rs").read_bytes(), source.encode("utf-8"))

    def test_generated_block_untouched(self) -> None:
        block = "<!-- gen:counts -->\nsee docs/analysis/foo/README.md\n<!-- /gen:counts -->\n"
        repo = tagged_repo(self, {"docs/guides/a.md": block})
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply")
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        self.assertIn("docs/guides/a.md:2:GENERATED:", done.stdout)
        self.assertEqual((repo / "docs/guides/a.md").read_text(encoding="utf-8"), block)

    def test_owned_file_untouched(self) -> None:
        source = "see docs/analysis/foo/README.md\n"
        repo = tagged_repo(self, {"docs/guides/a.md": source})
        owned = repo / "owned.tsv"
        owned.write_text("campaign\tstate\tprefix\nNPC Combat\topen\tdocs/guides/\n", encoding="utf-8")
        done = run_rewrite(repo, OLD, "--tag", TAG, "--apply", "--owned", str(owned))
        self.assertEqual(done.returncode, 1, done.stdout + done.stderr)
        self.assertIn("BLOCKED:NPC Combat", done.stdout)
        self.assertEqual((repo / "docs/guides/a.md").read_text(encoding="utf-8"), source)

    def test_dry_run_writes_nothing(self) -> None:
        source = "see docs/analysis/foo/README.md\n"
        repo = tagged_repo(self, {"docs/guides/a.md": source})
        done = run_rewrite(repo, OLD, "--tag", TAG)
        self.assertEqual(done.returncode, 0, done.stdout + done.stderr)
        self.assertIn(f"+see {PERMALINK_BLOB}", done.stdout)
        self.assertEqual((repo / "docs/guides/a.md").read_text(encoding="utf-8"), source)

    def test_missing_tag_exit_2(self) -> None:
        repo = tagged_repo(self, {"docs/guides/a.md": "see docs/analysis/foo/README.md\n"})
        done = run_rewrite(repo, OLD, "--tag", "archive/ledger/missing")
        self.assertEqual(done.returncode, 2, done.stdout + done.stderr)


if __name__ == "__main__":
    unittest.main()
