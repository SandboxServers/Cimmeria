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
        gate = self.jobs["gate"]["steps"][0]["run"]
        code = gate.split("<<'PY'\n", 1)[1].rsplit("\nPY", 1)[0]
        for result, expected in [("failure", 1), ("cancelled", 1), ("success", 0), ("skipped", 0)]:
            needs = {job: {"result": "success"} for job in self.jobs["gate"]["needs"]}
            needs["lab-chaos"]["result"] = result
            with patch.dict(os.environ, NEEDS=json.dumps(needs)), contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaises(SystemExit) as exit_status:
                    exec(compile(code, "workflow-gate", "exec"), {})
            self.assertEqual(exit_status.exception.code, expected)


if __name__ == "__main__":
    unittest.main()
