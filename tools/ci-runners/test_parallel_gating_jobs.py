"""Parallel gating jobs in test.yml (ci-review README §6.5).

Jobs that run beside build-and-test (the lab-chaos build now, the slow live-DB
tests later) must gate the merge exactly like build-and-test does: same
conditions and runner selection, listed in ci gate's needs, and failing when
they fail or are cancelled. They must also restore the shared build cache
without ever saving it, so one job owns each cache.
"""
import contextlib
import io
import json
import os
from pathlib import Path
import re
import unittest
from unittest.mock import patch

import yaml

ROOT = Path(__file__).resolve().parents[2]


def workflow(name):
    return yaml.safe_load((ROOT / ".github/workflows" / name).read_text())


def commands(job):
    return "\n".join(step.get("run", "") for step in job["steps"])


class ParallelGatingJobs(unittest.TestCase):
    def setUp(self):
        self.jobs = workflow("test.yml")["jobs"]

    def test_lab_chaos_job_gates_like_build_and_test(self):
        jobs = self.jobs
        lab = jobs["lab-chaos"]
        build = jobs["build-and-test"]
        self.assertIn("lab-chaos", jobs["gate"]["needs"])
        self.assertIn("lab-chaos", jobs["nightly-report"]["needs"])
        self.assertEqual(lab["needs"], build["needs"])
        self.assertEqual(lab["if"], build["if"])
        self.assertEqual(lab["runs-on"], build["runs-on"].replace(",build-and-test,", ",lab-chaos,"))
        self.assertNotIn("continue-on-error", lab)
        self.assertLessEqual(lab["timeout-minutes"], 75)

    def test_lab_chaos_steps_moved_not_copied(self):
        lab = commands(self.jobs["lab-chaos"])
        self.assertRegex(lab, r"cargo clippy[^\n]*--features lab-chaos[^\n]*-D warnings")
        self.assertRegex(lab, r"cargo nextest run --profile=ci[^\n]*--features lab-chaos")
        self.assertRegex(lab, r"cargo check -p cimmeria-server --features lab-chaos")
        self.assertNotIn("--features lab-chaos", commands(self.jobs["build-and-test"]))
        clippy = re.search(r"cargo clippy[^\n]*", lab).group(0)
        for package in ["cimmeria-base-session", "cimmeria-base", "cimmeria-base-world-entry",
                        "cimmeria-lab-mcp", "cimmeria-server"]:
            self.assertIn(f"-p {package}", clippy)
        nextest = re.search(r"cargo nextest run[^\n]*", lab).group(0)
        for package in ["cimmeria-base-session", "cimmeria-base", "cimmeria-base-world-entry",
                        "cimmeria-lab-mcp"]:
            self.assertIn(f"-p {package}", nextest)

    def test_lab_chaos_cache_restores_build_and_never_saves(self):
        steps = self.jobs["lab-chaos"]["steps"]
        caches = [s for s in steps if str(s.get("uses", "")).startswith("Swatinem/rust-cache")]
        self.assertTrue(caches)
        for step in caches:
            self.assertEqual(step["with"]["shared-key"], "build")
            self.assertIn(step["with"]["save-if"], [False, "false"])
        toolchains = [s for s in steps if s.get("uses") == "./.github/actions/rust-toolchain"]
        self.assertTrue(toolchains)
        self.assertIn("clippy", toolchains[0]["with"]["components"])

    def test_gate_fails_when_lab_chaos_fails(self):
        self.assert_gate_fails_when(self.jobs, "lab-chaos")

    def test_live_db_slow_job_gates_like_build_and_test(self):
        jobs = self.jobs
        slow = jobs["live-db-slow"]
        build = jobs["build-and-test"]
        self.assertIn("live-db-slow", jobs["gate"]["needs"])
        self.assertIn("live-db-slow", jobs["nightly-report"]["needs"])
        self.assertEqual(slow["needs"], build["needs"])
        self.assertEqual(slow["if"], build["if"])
        self.assertEqual(slow["runs-on"], build["runs-on"].replace(",build-and-test,", ",live-db-slow,"))
        self.assertNotIn("continue-on-error", slow)
        self.assertLessEqual(slow["timeout-minutes"], 75)

    def test_live_tiers_split_by_one_list(self):
        build = commands(self.jobs["build-and-test"])
        live = [s for s in self.jobs["build-and-test"]["steps"] if s.get("name") == "cargo nextest run (live DB)"]
        self.assertEqual(len(live), 1)
        self.assertEqual(live[0]["run"], "bash tools/test-live-db.sh --db-only --workspace-build --skip-slow")
        slow = commands(self.jobs["live-db-slow"])
        self.assertIn("bash tools/test-live-db.sh --build-only --slow-only", slow)
        self.assertIn("bash tools/test-live-db.sh --slow-only", slow.splitlines())
        run_slow = [s for s in self.jobs["live-db-slow"]["steps"]
                    if s.get("run") == "bash tools/test-live-db.sh --slow-only"]
        self.assertEqual(len(run_slow), 1)
        self.assertEqual(run_slow[0]["env"]["DATABASE_URL"], live[0]["env"]["DATABASE_URL"])
        self.assertNotIn("--slow-only", build)

    def test_live_db_slow_service_matches_build_and_test(self):
        slow = self.jobs["live-db-slow"]
        self.assertEqual(slow["services"], self.jobs["build-and-test"]["services"])
        self.assertIn("bash tools/live-db-schema-load.sh start", commands(slow))
        self.assertIn("bash tools/live-db-schema-load.sh wait 300", commands(slow))

    def test_live_db_slow_cache_restores_build_and_never_saves(self):
        steps = self.jobs["live-db-slow"]["steps"]
        caches = [s for s in steps if str(s.get("uses", "")).startswith("Swatinem/rust-cache")]
        self.assertTrue(caches)
        for step in caches:
            self.assertEqual(step["with"]["shared-key"], "build")
            self.assertIn(step["with"]["save-if"], [False, "false"])

    def test_live_db_slow_uploads_its_junit(self):
        uploads = [s for s in self.jobs["live-db-slow"]["steps"]
                   if str(s.get("uses", "")).startswith("codecov/codecov-action")]
        self.assertEqual(len(uploads), 1)
        self.assertEqual(uploads[0]["with"]["files"], "target/nextest/ci-live-db/junit.xml")
        self.assertEqual(uploads[0]["with"]["flags"], "live-db-slow")
        self.assertIn("!cancelled()", uploads[0]["if"])

    def test_gate_fails_when_live_db_slow_fails(self):
        self.assert_gate_fails_when(self.jobs, "live-db-slow")

    def assert_gate_fails_when(self, jobs, job_name):
        gate = jobs["gate"]["steps"][0]["run"]
        code = gate.split("<<'PY'\n", 1)[1].rsplit("\nPY", 1)[0]
        for result, expected in [("failure", 1), ("cancelled", 1), ("success", 0), ("skipped", 0)]:
            needs = {job: {"result": "success"} for job in jobs["gate"]["needs"]}
            needs[job_name]["result"] = result
            with patch.dict(os.environ, NEEDS=json.dumps(needs)), contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaises(SystemExit) as exit_status:
                    exec(compile(code, "workflow-gate", "exec"), {})
            self.assertEqual(exit_status.exception.code, expected)


if __name__ == "__main__":
    unittest.main()
