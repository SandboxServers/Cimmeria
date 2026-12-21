"""The daily cache refresh (tools/ci-runners/cache_refresh.py), its workflow and the test.yml cache steps.

Stdlib plus PyYAML; the CLI runs in a subprocess with the entries on stdin.
"""
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
WORKFLOWS = ROOT / ".github/workflows"
HELPER = Path(__file__).resolve().parent / "cache_refresh.py"
sys.path.insert(0, str(Path(__file__).resolve().parent))

import cache_refresh  # noqa: E402

NOW = datetime(2026, 12, 21, 12, 0, tzinfo=timezone.utc)
OLD = "2026-12-20T09:40:12Z"  # 26 h before NOW
RECENT = "2026-12-21T10:00:00Z"  # 2 h before NOW


def entry(cache_id, key, ref="refs/heads/main", created=OLD):
    return {"id": cache_id, "key": key, "ref": ref, "createdAt": created}


FIXTURES = [
    entry(1, "v0-rust-build-Linux-x64-abc"),
    entry(2, "v0-rust-clippy-Linux-x64-def"),
    entry(3, "v0-rust-build-Linux-x64-new", created=RECENT),
    entry(4, "v0-rust-build-Linux-x64-pr", ref="refs/pull/1/merge"),
    entry(5, "v0-rust-launcher-native-x64-old"),
    entry(6, "v0-rust-build-Windows-x64-old"),
]


def load(name):
    wf = yaml.safe_load((WORKFLOWS / name).read_text())
    return wf, wf.get("on", wf.get(True))


class StaleIdsTest(unittest.TestCase):
    def test_keeps_only_old_main_build_and_clippy_entries(self):
        self.assertEqual(cache_refresh.stale_ids(FIXTURES, NOW), [1, 2])

    def test_age_floor_is_a_parameter(self):
        # Two hours old is stale only when the floor is below two hours.
        self.assertEqual(cache_refresh.stale_ids(FIXTURES, NOW, min_age_hours=1.0), [1, 2, 3])


class SelectCliTest(unittest.TestCase):
    def test_select_prints_one_id_per_line(self):
        entries = [
            entry(7, "v0-rust-build-Linux-a", created="2020-01-01T00:00:00Z"),
            entry(8, "v0-rust-clippy-Linux-b", created="2020-01-01T00:00:00Z"),
            entry(9, "v0-rust-build-Linux-c", created="2999-01-01T00:00:00Z"),
        ]
        run = subprocess.run(
            [sys.executable, str(HELPER), "select"],
            input=json.dumps(entries),
            capture_output=True,
            text=True,
            check=True,
        )
        self.assertEqual(run.stdout.split(), ["7", "8"])

    def test_other_arguments_exit_2(self):
        run = subprocess.run(
            [sys.executable, str(HELPER), "delete"],
            input="[]",
            capture_output=True,
            text=True,
        )
        self.assertEqual(run.returncode, 2)


class RefreshWorkflowTest(unittest.TestCase):
    def setUp(self):
        self.text = (WORKFLOWS / "ci-cache-refresh.yml").read_text()
        self.wf, self.triggers = load("ci-cache-refresh.yml")

    def test_triggers_are_schedule_and_dispatch_only(self):
        self.assertEqual(set(self.triggers), {"schedule", "workflow_dispatch"})

    def test_cron_runs_before_the_nightly(self):
        cron = self.triggers["schedule"][0]["cron"]
        self.assertEqual(cron, "53 8 * * *")
        _, test_triggers = load("test.yml")
        nightly = test_triggers["schedule"][0]["cron"]
        minute, hour = (int(x) for x in cron.split()[:2])
        nightly_minute, nightly_hour = (int(x) for x in nightly.split()[:2])
        self.assertLess((hour, minute), (nightly_hour, nightly_minute))

    def test_top_level_permissions_are_empty(self):
        self.assertEqual(self.wf["permissions"], {})

    def test_job_permissions_are_exactly_actions_write_and_contents_read(self):
        job = self.wf["jobs"]["refresh"]
        self.assertEqual(job["permissions"], {"actions": "write", "contents": "read"})

    def test_job_runs_only_on_main(self):
        self.assertIn("refs/heads/main", self.wf["jobs"]["refresh"]["if"])

    def test_no_secrets_reference(self):
        self.assertNotIn("secrets.", self.text)


class TestYmlCacheStepsTest(unittest.TestCase):
    def test_clippy_and_build_caches_save_on_failure_from_main(self):
        wf, _ = load("test.yml")
        expected = {"clippy": "clippy", "build-and-test": "build"}
        for job_name, shared_key in expected.items():
            steps = [
                s
                for s in wf["jobs"][job_name]["steps"]
                if str(s.get("uses", "")).startswith("Swatinem/rust-cache@")
                and s.get("with", {}).get("shared-key") == shared_key
            ]
            self.assertEqual(len(steps), 1, job_name)
            with_ = steps[0]["with"]
            self.assertIs(with_.get("cache-on-failure"), True, job_name)
            self.assertEqual(with_.get("save-if"), "${{ github.ref == 'refs/heads/main' }}", job_name)


if __name__ == "__main__":
    unittest.main()
