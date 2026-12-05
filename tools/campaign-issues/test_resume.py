"""Tests for resume.py: the resume block is cached from an issue body, never from gh."""

import io
import json
import subprocess
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path

import resume


class FakeRunner:
    """Stands in for gh: records each call and answers with a fixed issue body."""

    def __init__(self, body):
        self.body = body
        self.calls = []

    def __call__(self, args):
        self.calls.append(list(args))
        return json.dumps({"body": self.body})


def issue_with_block(lines):
    """An issue body holding the resume markers around the given lines."""
    inner = "\n".join(lines)
    return f"Intro text.\n\n<!-- resume -->\n{inner}\n<!-- /resume -->\n\nFooter.\n"


class ResumeTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def run_main(self, runner, *args):
        """Run the command line against a fake gh; return (exit code, stderr text)."""
        err = io.StringIO()
        with redirect_stderr(err):
            code = resume.main(["fetch", "--issue", "42", "--root", str(self.root), *args], run=runner)
        return code, err.getvalue()

    def test_block_extracted(self):
        runner = FakeRunner(issue_with_block(["Phase: RS-15", "Next: test the hook"]))
        code, _ = self.run_main(runner)
        self.assertEqual(code, 0)
        cached = self.root / ".claude" / "state" / "campaign-issue-42.md"
        self.assertEqual(cached.read_text(encoding="utf-8"), "Phase: RS-15\nNext: test the hook\n")
        self.assertEqual(runner.calls, [["gh", "issue", "view", "42", "--json", "body"]])

    def test_missing_block_exit_1(self):
        runner = FakeRunner("No markers in this body.\n")
        code, err = self.run_main(runner)
        self.assertEqual(code, 1)
        self.assertIn("no <!-- resume --> block", err)
        self.assertFalse((self.root / ".claude" / "state" / "campaign-issue-42.md").exists())

    def test_41_lines_refused(self):
        runner = FakeRunner(issue_with_block([f"line {i:02d}" for i in range(1, 42)]))
        code, err = self.run_main(runner)
        self.assertEqual(code, 1)
        self.assertIn("41 lines", err)
        self.assertFalse((self.root / ".claude" / "state" / "campaign-issue-42.md").exists())

    def test_40_lines_accepted(self):
        runner = FakeRunner(issue_with_block([f"line {i:02d}" for i in range(1, 41)]))
        self.assertEqual(self.run_main(runner)[0], 0)

    def test_gh_failure_exit_1(self):
        def failing(args):
            raise subprocess.CalledProcessError(1, args)

        self.assertEqual(self.run_main(failing)[0], 1)


if __name__ == "__main__":
    unittest.main()
