"""Tests for dispatcher_release.py: the release of a finished run, and the sweep of stuck issues."""

from __future__ import annotations

import argparse
import contextlib
import io
import unittest
from datetime import datetime, timezone

import config
import dispatcher_release
from config import ACTIVE
from escalate import KINDS
from fakes import FakeGitHub

NOW = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)
RUN_URL = "https://github.com/owner/repo/actions/runs/77"
HUMAN = KINDS["human"]


def _settings(**overrides: str) -> config.Settings:
    """Settings for a factory run; each override replaces one environment value."""
    env = {"FACTORY_ENABLED": "true", "FACTORY_ADMITTERS": "alice", "GITHUB_REPOSITORY": "owner/repo"}
    env.update(overrides)
    return config.load_settings(env)


def _run(func, args, gh, settings) -> str:
    """Call a dispatcher function with a fixed `now`; return its last stdout line."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = func(args, gh, settings, now=NOW)
    assert code == 0
    return out.getvalue().strip().splitlines()[-1]


class ReleaseTest(unittest.TestCase):
    def setUp(self) -> None:
        self.fake = FakeGitHub()
        self.settings = _settings()

    def _release(self, title: str, conclusion: str = "failure", settings=None) -> str:
        args = argparse.Namespace(title=title, conclusion=conclusion, run_url=RUN_URL)
        return _run(dispatcher_release.run_release, args, self.fake, settings or self.settings)

    def test_unrelated_title_is_skipped(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.assertEqual(self._release("Something else"), "status=skip reason=title")
        self.assertEqual(self.fake.calls, [])

    def test_unknown_stage_is_skipped(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.assertEqual(self._release("Factory: Nonesuch #4"), "status=skip reason=stage")
        self.assertEqual(self.fake.calls, [])

    def test_inactive_issue_gets_no_writes(self) -> None:
        self.fake.add_issue(4, labels=())
        self.assertEqual(self._release("Factory: Triage #4"), "status=ok released=- reason=not-active")
        self.assertEqual(self.fake.calls, [])

    def test_failure_escalates_and_releases(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.assertEqual(self._release("Factory: Triage #4", "failure"), "status=ok released=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})
        body = self.fake.comments_of(4)[-1]
        self.assertIn("ended with conclusion `failure`", body)
        self.assertIn(f"Run: {RUN_URL}", body)

    def test_cancelled_escalates_the_same_way(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self._release("Factory: Triage #4", "cancelled")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})
        self.assertIn("ended with conclusion `cancelled`", self.fake.comments_of(4)[-1])

    def test_generation_suffix_is_accepted(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.assertEqual(self._release("Factory: Triage #4 g2", "failure"), "status=ok released=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})

    def test_green_run_without_a_result_escalates(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.assertEqual(self._release("Factory: Triage #4", "success"), "status=ok released=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})
        body = self.fake.comments_of(4)[-1]
        self.assertIn("finished green", body)
        self.assertIn(f"Run: {RUN_URL}", body)

    def test_release_works_while_the_factory_is_stopped(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self._release("Factory: Triage #4", "failure", settings=_settings(FACTORY_ENABLED="false"))
        self.assertEqual(self.fake.labels_of(4), {HUMAN})


class SweepTest(unittest.TestCase):
    def setUp(self) -> None:
        self.fake = FakeGitHub()
        self.settings = _settings()

    def _sweep(self) -> str:
        return _run(dispatcher_release.run_sweep, argparse.Namespace(), self.fake, self.settings)

    def test_no_active_issue_means_nothing_to_sweep(self) -> None:
        self.assertEqual(self._sweep(), "status=ok swept=-")
        self.assertEqual(self.fake.calls, [])

    def test_live_run_protects_the_issue(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:20:00Z")
        self.fake.add_run("Factory: Triage", "Factory: Triage #4", status="in_progress", conclusion=None)
        self.assertEqual(self._sweep(), "status=ok swept=-")
        self.assertEqual(self.fake.calls, [])
        self.assertEqual(self.fake.labels_of(4), {ACTIVE})

    def test_live_run_with_a_generation_suffix_protects_the_issue(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:20:00Z")
        self.fake.add_run("Factory: Triage", "Factory: Triage #4 g2", status="queued", conclusion=None)
        self.assertEqual(self._sweep(), "status=ok swept=-")
        self.assertEqual(self.fake.labels_of(4), {ACTIVE})

    def test_recent_label_gets_the_grace_period(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:50:00Z")
        self.assertEqual(self._sweep(), "status=ok swept=-")
        self.assertEqual(self.fake.calls, [])
        self.assertEqual(self.fake.labels_of(4), {ACTIVE})

    def test_old_label_without_a_run_is_escalated(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:20:00Z")
        self.assertEqual(self._sweep(), "status=ok swept=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})
        self.assertIn("No factory run is in progress", self.fake.comments_of(4)[-1])

    def test_a_live_run_for_another_issue_does_not_protect_it(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:20:00Z")
        self.fake.add_run("Factory: Triage", "Factory: Triage #5", status="in_progress", conclusion=None)
        self.assertEqual(self._sweep(), "status=ok swept=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})

    def test_a_completed_run_does_not_protect_it(self) -> None:
        self.fake.add_issue(4, labels=(ACTIVE,))
        self.fake.add_event(4, ACTIVE, "alice", at="2026-12-12T11:20:00Z")
        self.fake.add_run("Factory: Triage", "Factory: Triage #4", status="completed", conclusion="success")
        self.assertEqual(self._sweep(), "status=ok swept=4")
        self.assertEqual(self.fake.labels_of(4), {HUMAN})


if __name__ == "__main__":
    unittest.main()
