"""The slow-list report (tools/ci-runners/slow_report.py) and its two steps in test.yml.

Stdlib only; the JUnit and list files are temporary, and the report always exits 0.
"""
import io
import os
from pathlib import Path
import contextlib
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/test.yml"
sys.path.insert(0, str(Path(__file__).resolve().parent))

import slow_report  # noqa: E402

CRATE = "cimmeria-services"


def junit(*cases):
    # A minimal nextest JUnit document: each case is (classname, name, seconds).
    body = "".join(f'<testcase classname="{c}" name="{n}" time="{s}"/>' for c, n, s in cases)
    return f'<?xml version="1.0" encoding="UTF-8"?><testsuites><testsuite name="s">{body}</testsuite></testsuites>'


def run_main(mode, junit_text, list_text, summary_line=None):
    # Writes the fixtures, runs main with the environment pointed at them, and returns (exit code, stdout, summary text).
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        junit_file = tmp_path / "junit.xml"
        junit_file.write_text(junit_text, encoding="utf-8")
        list_file = tmp_path / "list.txt"
        list_file.write_text(list_text, encoding="utf-8")
        summary = tmp_path / "summary.md"
        summary.write_text(summary_line or "", encoding="utf-8")
        saved = {k: os.environ.get(k) for k in ("SLOW_LIVE_DB_TESTS", "GITHUB_STEP_SUMMARY")}
        os.environ["SLOW_LIVE_DB_TESTS"] = str(list_file)
        os.environ["GITHUB_STEP_SUMMARY"] = str(summary)
        out = io.StringIO()
        try:
            with contextlib.redirect_stdout(out):
                code = slow_report.main([mode, str(junit_file)])
        finally:
            for key, value in saved.items():
                if value is None:
                    os.environ.pop(key, None)
                else:
                    os.environ[key] = value
        return code, out.getvalue(), summary.read_text(encoding="utf-8")


class UnlistedSlowTest(unittest.TestCase):
    def test_unlisted_slow_finds_only_unlisted_live_db_tests_over_12s(self):
        cases = [
            (CRATE, "x::live_db_slow", 15.0),
            (CRATE, "x::live_db_listed", 30.0),
            (CRATE, "x::live_db_quick", 3.0),
            (CRATE, "x::not_db", 40.0),
        ]
        listed = {(CRATE, "x::live_db_listed")}
        rows = slow_report.unlisted_slow(cases, listed)
        self.assertEqual(rows, [(CRATE, "x::live_db_slow", 15.0)])

    def test_listed_fast_finds_fast_and_missing_entries(self):
        cases = [(CRATE, "x::live_db_fast", 2.0), (CRATE, "x::live_db_long", 20.0)]
        listed = {(CRATE, "x::live_db_fast"), (CRATE, "x::live_db_gone"), (CRATE, "x::live_db_long")}
        rows = slow_report.listed_fast(cases, listed)
        self.assertEqual(rows, [(CRATE, "x::live_db_fast", 2.0), (CRATE, "x::live_db_gone", None)])


class MainTest(unittest.TestCase):
    def test_always_exits_zero(self):
        # A missing JUnit, a malformed JUnit and a missing list are each a notice.
        with tempfile.TemporaryDirectory() as tmp:
            saved = os.environ.get("SLOW_LIVE_DB_TESTS")
            os.environ["SLOW_LIVE_DB_TESTS"] = str(Path(tmp) / "absent.txt")
            try:
                out = io.StringIO()
                with contextlib.redirect_stdout(out):
                    self.assertEqual(slow_report.main(["unlisted-slow", str(Path(tmp) / "absent.xml")]), 0)
                self.assertIn("::notice::", out.getvalue())
            finally:
                if saved is None:
                    os.environ.pop("SLOW_LIVE_DB_TESTS", None)
                else:
                    os.environ["SLOW_LIVE_DB_TESTS"] = saved
        code, out, _ = run_main("listed-fast", "<testsuites><testsuite", "")
        self.assertEqual(code, 0)
        self.assertIn("::notice::", out)
        code, out, _ = run_main("unlisted-slow", junit(), "# no entries here\n")
        self.assertEqual(code, 0)
        self.assertIn("::notice::", out)

    def test_summary_is_appended(self):
        code, _, summary = run_main(
            "unlisted-slow",
            junit((CRATE, "x::live_db_slow", 15.0)),
            "",
            summary_line="existing line\n",
        )
        self.assertEqual(code, 0)
        self.assertTrue(summary.startswith("existing line\n"))
        self.assertIn("| crate | test | seconds |", summary)
        self.assertIn(f"| {CRATE} | x::live_db_slow | 15.0 |", summary)


class WorkflowTest(unittest.TestCase):
    def job_block(self, job):
        # The lines of one top-level job in test.yml, from its header to the next job header.
        lines = WORKFLOW.read_text(encoding="utf-8").splitlines()
        start = lines.index(f"  {job}:")
        end = start + 1
        while end < len(lines) and not (lines[end].startswith("  ") and not lines[end].startswith("   ") and lines[end].strip().endswith(":")):
            end += 1
        return lines[start:end]

    def step(self, job, step_name):
        # The lines of one named step inside a job, up to the next step.
        block = self.job_block(job)
        starts = [i for i, line in enumerate(block) if line.strip() == f"- name: {step_name}"]
        self.assertEqual(len(starts), 1, f"{job} has one step named {step_name}")
        start = starts[0]
        end = start + 1
        while end < len(block) and not block[end].lstrip().startswith("- name:"):
            end += 1
        return block[start:end]

    def check_step(self, job, step_name, command):
        lines = self.step(job, step_name)
        if_lines = [line for line in lines if line.strip().startswith("if:")]
        self.assertEqual(len(if_lines), 1)
        self.assertIn("!cancelled()", if_lines[0])
        self.assertFalse(any("continue-on-error" in line for line in lines))
        self.assertTrue(any(line.strip() == f"run: {command}" for line in lines), lines)

    def test_workflow_runs_both_reports(self):
        self.check_step(
            "build-and-test",
            "slow list report (unlisted slow tests)",
            "python3 tools/ci-runners/slow_report.py unlisted-slow target/nextest/ci-live-db/junit.xml",
        )
        self.check_step(
            "live-db-slow",
            "slow list report (listed fast tests)",
            "python3 tools/ci-runners/slow_report.py listed-fast target/nextest/ci-live-db/junit.xml",
        )


if __name__ == "__main__":
    unittest.main()
