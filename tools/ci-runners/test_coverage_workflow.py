"""Coverage lives in coverage.yml: it runs on the nightly schedule and gates nothing."""
from pathlib import Path
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]


def workflow(name):
    return yaml.safe_load((ROOT / ".github/workflows" / name).read_text())


def commands(job):
    return "\n".join(step.get("run", "") for step in job["steps"])


def triggers(w):
    # PyYAML reads the bare `on:` key as the boolean True.
    return w.get("on", w.get(True))


COVERAGE_JOBS = ["coverage-workspace", "coverage-live-db"]


class CoverageWorkflow(unittest.TestCase):
    def test_test_yml_has_no_coverage_jobs(self):
        jobs = workflow("test.yml")["jobs"]
        for name in COVERAGE_JOBS:
            self.assertNotIn(name, jobs)
        for name, job in jobs.items():
            self.assertNotIn("llvm-cov", commands(job), name)

    def test_coverage_workflow_keeps_both_jobs_non_gating(self):
        jobs = workflow("coverage.yml")["jobs"]
        for name in COVERAGE_JOBS:
            job = jobs[name]
            self.assertIs(job["continue-on-error"], True, name)
            self.assertNotIn("needs", job, name)
            self.assertIn("github.event_name != 'pull_request'", job["if"], name)
            self.assertIn("'coverage'", job["if"], name)
        self.assertIn("cargo llvm-cov", commands(jobs["coverage-workspace"]))
        self.assertIn("test-live-db.sh --llvm-cov", commands(jobs["coverage-live-db"]))

    def test_coverage_triggers_match_the_nightly_run(self):
        coverage = workflow("coverage.yml")
        test = workflow("test.yml")
        self.assertEqual(set(triggers(coverage)), {"pull_request", "schedule", "workflow_dispatch"})
        self.assertEqual(triggers(coverage)["schedule"], triggers(test)["schedule"])

    def test_coverage_env_matches_test_yml(self):
        self.assertEqual(workflow("coverage.yml")["env"], workflow("test.yml")["env"])

    def test_coverage_caches_save_from_main_only(self):
        jobs = workflow("coverage.yml")["jobs"]
        for name in COVERAGE_JOBS:
            steps = [s for s in jobs[name]["steps"] if s.get("uses", "").startswith("Swatinem/rust-cache")]
            self.assertTrue(steps, name)
            for step in steps:
                self.assertEqual(step["with"]["save-if"], "${{ github.ref == 'refs/heads/main' }}", name)


if __name__ == "__main__":
    unittest.main()
