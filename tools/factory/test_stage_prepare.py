"""Tests for stage_prepare.py: the skip path, the four context files, the comment filter and the size cuts."""

from __future__ import annotations

import io
import json
import shutil
import tempfile
import unittest
from argparse import Namespace
from contextlib import redirect_stdout
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path

import config
import stage_prepare
from config import ACTIVE, CONTEXT_SCHEMA
from fakes import FakeGitHub
from gh import Comment

NOW = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)
CUT = "\n\n[truncated by the factory]"


class PrepareTest(unittest.TestCase):
    """Runs stage_prepare.run against a FakeGitHub and a temporary GITHUB_OUTPUT file."""

    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.output = self.tmp / "github_output"
        self.out = self.tmp / "factory-context"
        self.gh = FakeGitHub()
        self.settings = config.load_settings(
            {
                "GITHUB_OUTPUT": str(self.output),
                "GITHUB_REPOSITORY": "owner/repo",
                "FACTORY_BOT_LOGIN": "factory[bot]",
                "FACTORY_RUN_URL": "https://github.com/owner/repo/actions/runs/42",
            }
        )
        self.args = Namespace(stage="triage", issue=7, out=str(self.out))

    def run_prepare(self) -> tuple[int, str]:
        """Run the stage and return its exit code and last stdout line."""
        out = io.StringIO()
        with redirect_stdout(out):
            rc = stage_prepare.run(self.args, self.gh, self.settings, now=NOW)
        return rc, out.getvalue().splitlines()[-1]

    def read(self, name: str):
        """Parse one written context file."""
        return json.loads((self.out / name).read_text(encoding="utf-8"))

    def comment(self, author: str, association: str, body: str, number: int = 7) -> None:
        """Append a comment to an issue, numbered in order."""
        thread = self.gh.comments.setdefault(number, [])
        thread.append(Comment(len(thread) + 1, author, association, body, "2026-12-12T11:00:00Z"))

    def test_inactive_issue_skips_without_files(self) -> None:
        self.gh.add_issue(7, labels=("factory:go",))
        self.assertEqual(self.run_prepare(), (0, "status=skip reason=not-active"))
        self.assertEqual(self.output.read_text(encoding="utf-8"), "proceed=false\n")
        self.assertFalse(self.out.exists())

    def test_closed_issue_and_pull_request_skip(self) -> None:
        self.gh.add_issue(7, labels=(ACTIVE,), state="closed")
        self.assertEqual(self.run_prepare(), (0, "status=skip reason=not-active"))
        self.gh.issues[7] = replace(self.gh.issues[7], state="open", is_pr=True)
        self.assertEqual(self.run_prepare(), (0, "status=skip reason=not-active"))
        self.assertEqual(self.output.read_text(encoding="utf-8"), "proceed=false\nproceed=false\n")
        self.assertFalse(self.out.exists())

    def test_active_issue_writes_four_files(self) -> None:
        self.gh.add_issue(7, title="Fix é", body="Body text", labels=(ACTIVE, "size:S"), author="alice")
        self.gh.add_issue(8, title="Other")
        self.assertEqual(self.run_prepare(), (0, "status=ok proceed=true files=4"))
        self.assertEqual(self.output.read_text(encoding="utf-8"), "proceed=true\n")
        self.assertEqual(
            sorted(path.name for path in self.out.iterdir()),
            ["comments.json", "issue.json", "meta.json", "open-issues.json"],
        )
        self.assertIn("Fix é", (self.out / "issue.json").read_text(encoding="utf-8"))
        self.assertEqual(
            self.read("issue.json"),
            {
                "number": 7,
                "title": "Fix é",
                "body": "Body text",
                "labels": [ACTIVE, "size:S"],
                "author": "alice",
            },
        )
        self.assertEqual(
            self.read("meta.json"),
            {
                "schema": CONTEXT_SCHEMA,
                "stage": "triage",
                "issue": 7,
                "repo": "owner/repo",
                "run_url": "https://github.com/owner/repo/actions/runs/42",
                "truncated": False,
                "prepared_at": "2026-12-12T12:00:00Z",
            },
        )
        self.assertEqual(self.read("comments.json"), [])

    def test_comment_filter_drops_strangers_and_dispatcher(self) -> None:
        self.gh.add_issue(7, labels=(ACTIVE,))
        self.comment("alice", "NONE", "from a stranger")
        self.comment("bob", "MEMBER", "from a member")
        self.comment("factory[bot]", "NONE", "### Factory: Triage\n\nan earlier stage")
        self.comment("bob", "MEMBER", "### Factory: Dispatcher\n\nstopped")
        self.comment("carol", "COLLABORATOR", "from a collaborator")
        self.run_prepare()
        comments = self.read("comments.json")
        self.assertEqual([c["author"] for c in comments], ["bob", "factory[bot]", "carol"])
        self.assertEqual(comments[0]["association"], "MEMBER")
        self.assertNotIn("from a stranger", (self.out / "comments.json").read_text(encoding="utf-8"))
        self.assertFalse(self.read("meta.json")["truncated"])

    def test_long_body_is_cut_and_marked(self) -> None:
        self.gh.add_issue(7, body="x" * 40000, labels=(ACTIVE,))
        self.run_prepare()
        self.assertEqual(self.read("issue.json")["body"], "x" * 30000 + CUT)
        self.assertTrue(self.read("meta.json")["truncated"])

    def test_comment_budget_keeps_newest_thirty_oldest_first(self) -> None:
        self.gh.add_issue(7, labels=(ACTIVE,))
        for i in range(40):
            self.comment("bob", "MEMBER", f"c{i:02d}".ljust(1000, "."))
        self.run_prepare()
        bodies = [c["body"] for c in self.read("comments.json")]
        self.assertEqual(len(bodies), 30)
        self.assertEqual([body[:3] for body in bodies], [f"c{i:02d}" for i in range(10, 40)])
        self.assertTrue(self.read("meta.json")["truncated"])

    def test_open_issues_omit_the_issue_itself(self) -> None:
        self.gh.add_issue(7, labels=(ACTIVE,))
        self.gh.add_issue(8, title="eight")
        self.gh.add_issue(9, title="nine")
        self.run_prepare()
        self.assertEqual(
            self.read("open-issues.json"),
            [{"number": 8, "title": "eight"}, {"number": 9, "title": "nine"}],
        )


if __name__ == "__main__":
    unittest.main()
