"""Tests for dispatcher_close.py: the close only after the last open factory PR for the issue has merged."""

from __future__ import annotations

import io
import tempfile
import unittest
from argparse import Namespace
from contextlib import redirect_stdout
from pathlib import Path

import config
import dispatcher_close
from fakes import FakeGitHub

LINK = "Factory-Issue: https://github.com/owner/repo/issues/3"


class DispatcherCloseTest(unittest.TestCase):
    """The close rule, driven through run() with a fake GitHub and a PR body file."""

    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.settings = config.load_settings({"GITHUB_REPOSITORY": "owner/repo"})
        self.gh = FakeGitHub("owner/repo")
        self.gh.add_issue(3, title="Three", state="open")

    def run_close(self, body: str | None, **overrides: str | int) -> tuple[int, str]:
        """Run the close with a PR body written to a file; returns (exit code, stdout)."""
        path = Path(self.tmp.name) / "body.md"
        if body is not None:
            path.write_text(body, encoding="utf-8")
        values: dict[str, str | int] = {
            "pr": 10,
            "pr_body_file": str(path),
            "head_ref": "factory/3-x",
            "merged": "true",
            "same_repo": "true",
        }
        values.update(overrides)
        args = Namespace(**values)
        out = io.StringIO()
        with redirect_stdout(out):
            code = dispatcher_close.run(args, self.gh, self.settings)
        return code, out.getvalue()

    def test_last_merged_pr_closes_the_issue(self) -> None:
        self.gh.add_pr(10, f"{LINK}\n\nbody")
        code, out = self.run_close(f"{LINK}\n\nbody")
        self.assertEqual(code, 0)
        self.assertIn("status=ok closed=3", out)
        self.assertIn(("close_issue", 3), self.gh.calls)
        self.assertIn("Closed: every factory PR for this issue has merged (the last was #10).", self.gh.comments_of(3)[-1])

    def test_another_open_pr_keeps_the_issue_open(self) -> None:
        self.gh.add_pr(10, f"{LINK}\n\nbody")
        self.gh.add_pr(11, f"{LINK}\n\nother", head_ref="factory/3-y")
        code, out = self.run_close(f"{LINK}\n\nbody")
        self.assertEqual(code, 0)
        self.assertIn("status=ok closed=-", out)
        self.assertFalse([c for c in self.gh.calls if c[0] == "close_issue"])
        self.assertIn("Still open: #11.", self.gh.comments_of(3)[-1])

    def test_a_pr_for_a_longer_issue_number_does_not_count(self) -> None:
        self.gh.add_pr(10, f"{LINK}\n\nbody")
        self.gh.add_pr(12, "Factory-Issue: https://github.com/owner/repo/issues/31\n\nother", head_ref="factory/31-x")
        code, out = self.run_close(f"{LINK}\n\nbody")
        self.assertIn("status=ok closed=3", out)
        self.assertIn(("close_issue", 3), self.gh.calls)

    def test_skips_when_not_merged(self) -> None:
        code, out = self.run_close(f"{LINK}\n", merged="false")
        self.assertEqual(code, 0)
        self.assertIn("status=skip reason=not-merged", out)
        self.assertEqual(self.gh.calls, [])
        self.assertEqual(self.gh.comments_of(3), [])

    def test_skips_a_fork_pr(self) -> None:
        code, out = self.run_close(f"{LINK}\n", same_repo="false")
        self.assertIn("status=skip reason=fork", out)
        self.assertEqual(self.gh.calls, [])

    def test_skips_a_head_that_is_not_factory(self) -> None:
        code, out = self.run_close(f"{LINK}\n", head_ref="feature/x")
        self.assertIn("status=skip reason=not-factory", out)
        self.assertEqual(self.gh.calls, [])

    def test_skips_a_first_line_from_another_repo(self) -> None:
        code, out = self.run_close("Factory-Issue: https://github.com/other/repo/issues/3\n")
        self.assertIn("status=skip reason=no-line", out)
        self.assertEqual(self.gh.calls, [])

    def test_skips_a_missing_body_file(self) -> None:
        code, out = self.run_close(None)
        self.assertIn("status=skip reason=no-body", out)
        self.assertEqual(self.gh.calls, [])

    def test_skips_an_issue_that_is_already_closed(self) -> None:
        self.gh.add_issue(3, title="Three", state="closed")
        code, out = self.run_close(f"{LINK}\n")
        self.assertIn("status=skip reason=closed", out)
        self.assertEqual(self.gh.calls, [])


if __name__ == "__main__":
    unittest.main()
