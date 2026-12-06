"""Tests for resume.py: the resume block is cached from an issue body, never from gh."""

import io
import json
import subprocess
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path

import resume

REPO = "owner/name"


class FakeRunner:
    """Stands in for gh and git: answers git with a worktree listing, gh with the issue body."""

    def __init__(self, body, listed):
        self.body = body
        self.listed = listed
        self.calls = []

    def __call__(self, args):
        self.calls.append(list(args))
        if args[0] == "git":
            return "".join(f"worktree {path}\n\n" for path in self.listed)
        return json.dumps({"body": self.body})


def issue_with_block(lines):
    """An issue body holding the resume markers around the given lines."""
    inner = "\n".join(lines)
    return f"Intro text.\n\n<!-- resume -->\n{inner}\n<!-- /resume -->\n\nFooter.\n"


class ResumeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.cached = self.root / ".claude" / "state" / "campaign-issue-42.md"

    def tearDown(self):
        self.tmp.cleanup()

    def runner_for(self, body, listed=None):
        """A fake runner whose worktree list holds the test root unless told otherwise."""
        return FakeRunner(body, [str(self.root)] if listed is None else listed)

    def run_main(self, runner, *args):
        """Run the command line against a fake gh; return (exit code, stderr text)."""
        err = io.StringIO()
        command = ["fetch", "--issue", "42", "--repo", REPO, "--root", str(self.root), *args]
        with redirect_stderr(err):
            code = resume.main(command, run=runner)
        return code, err.getvalue()

    def test_block_extracted(self):
        runner = self.runner_for(issue_with_block(["Phase: RS-15", "Next: test the hook"]))
        code, _ = self.run_main(runner)
        self.assertEqual(code, 0)
        self.assertEqual(self.cached.read_text(encoding="utf-8"), "Phase: RS-15\nNext: test the hook\n")
        self.assertIn(["gh", "issue", "view", "42", "--repo", REPO, "--json", "body"], runner.calls)

    def test_missing_block_exit_1(self):
        code, err = self.run_main(self.runner_for("No markers in this body.\n"))
        self.assertEqual(code, 1)
        self.assertIn("no <!-- resume --> block", err)
        self.assertFalse(self.cached.exists())

    def test_41_lines_refused(self):
        runner = self.runner_for(issue_with_block([f"line {i:02d}" for i in range(1, 42)]))
        code, err = self.run_main(runner)
        self.assertEqual(code, 1)
        self.assertIn("41 lines", err)
        self.assertFalse(self.cached.exists())

    def test_40_lines_accepted(self):
        runner = self.runner_for(issue_with_block([f"line {i:02d}" for i in range(1, 41)]))
        self.assertEqual(self.run_main(runner)[0], 0)

    def test_gh_failure_exit_1(self):
        def failing(args):
            raise subprocess.CalledProcessError(1, args)

        self.assertEqual(self.run_main(failing)[0], 1)

    def test_unlisted_root_refused(self):
        runner = self.runner_for(issue_with_block(["Phase: RS-15"]), listed=["/elsewhere"])
        code, err = self.run_main(runner)
        self.assertEqual(code, 1)
        self.assertIn("not a worktree listed by git worktree list", err)
        self.assertFalse(self.cached.exists())

    def test_body_starting_with_slash_refused(self):
        runner = self.runner_for("/clear\n" + issue_with_block(["Phase: RS-15"]))
        code, err = self.run_main(runner)
        self.assertEqual(code, 1)
        self.assertIn("starts with '/'", err)
        self.assertFalse(self.cached.exists())

    def test_repo_must_be_owner_name(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            resume.main(["fetch", "--issue", "42", "--repo", "no-slash"], run=self.runner_for(""))


if __name__ == "__main__":
    unittest.main()
