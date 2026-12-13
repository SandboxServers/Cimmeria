"""Tests for dispatcher_admit.py: owner-only admission, the concurrency limit, the daily cap, blockers and failures."""

from __future__ import annotations

import argparse
import contextlib
import io
import json
import tempfile
import unittest
from dataclasses import replace
from datetime import datetime, timezone
from pathlib import Path

import config
import dispatcher_admit
import escalate
from config import ACTIVE, BLOCKED, GO, PAUSED, USAGE
from fakes import FakeGitHub

NOW = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)
HUMAN = escalate.KINDS["human"]
OWNER = escalate.KINDS["owner"]
TRIAGED = "factory:triaged"
DISPATCHER_TITLE = "Factory: Dispatcher"


def _settings(**env: str) -> config.Settings:
    """Settings for an admitter `alice` in owner/repo, with FACTORY_ENABLED on, plus the overrides."""
    base = {"FACTORY_ENABLED": "true", "FACTORY_ADMITTERS": "alice", "GITHUB_REPOSITORY": "owner/repo"}
    base.update(env)
    return config.load_settings(base)


class AdmitTest(unittest.TestCase):
    def _run(self, fake, settings, event_issue=None, generation=0) -> str:
        """Run admit at NOW; returns what it printed."""
        args = argparse.Namespace(event_issue=event_issue, generation=generation)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = dispatcher_admit.run(args, fake, settings, now=NOW)
        self.assertEqual(code, 0)
        return out.getvalue()

    def _dispatches(self, fake) -> list[tuple]:
        return [call for call in fake.calls if call[0] == "dispatch"]


class DisabledAndDispatchTest(AdmitTest):
    def test_disabled_makes_no_github_calls(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        out = self._run(fake, _settings(FACTORY_ENABLED="false"))
        self.assertEqual(fake.calls, [])
        self.assertIn("reason=disabled", out)

    def test_admitter_go_dispatches_triage_with_generation(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings(), event_issue=5, generation=1)
        self.assertIn(("dispatch", "factory-triage.yml", {"issue": "5", "generation": "1"}), fake.calls)
        self.assertEqual(fake.labels_of(5), {ACTIVE})
        last = fake.comments_of(5)[-1]
        self.assertTrue(last.startswith(f"{escalate.DISPATCHER_HEADER}"))
        self.assertIn("Started **Triage**", last)

    def test_non_admitter_go_is_removed(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "mallory")
        self._run(fake, _settings())
        self.assertEqual(self._dispatches(fake), [])
        self.assertNotIn(GO, fake.labels_of(5))
        self.assertIn("Only a factory admitter", fake.comments_of(5)[-1])

    def test_bot_go_is_refused_even_for_an_admitter(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice", actor_type="Bot")
        self._run(fake, _settings())
        self.assertEqual(self._dispatches(fake), [])
        self.assertNotIn(GO, fake.labels_of(5))

    def test_concurrency_limit_queues_the_event_issue(self):
        fake = FakeGitHub()
        fake.add_issue(4, labels=[ACTIVE])
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings(FACTORY_MAX_CONCURRENT="1"), event_issue=5)
        self.assertEqual(self._dispatches(fake), [])
        self.assertIn("Queued:", fake.comments_of(5)[-1])
        self.assertIn("all 1 concurrent run(s) are busy", fake.comments_of(5)[-1])

    def test_default_limit_admits_beside_one_active_issue(self):
        fake = FakeGitHub()
        fake.add_issue(4, labels=[ACTIVE])
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings())
        self.assertEqual(len(self._dispatches(fake)), 1)

    def test_daily_cap_queues_then_a_dispatcher_run_does_not_count(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        fake.add_run("Factory: Triage", "Factory: Triage #3")
        self._run(fake, _settings(FACTORY_DAILY_RUNS="1"), event_issue=5)
        self.assertEqual(self._dispatches(fake), [])
        self.assertIn("cap", fake.comments_of(5)[-1])

        other = FakeGitHub()
        other.add_issue(5, labels=[GO])
        other.add_event(5, GO, "alice")
        other.add_run(DISPATCHER_TITLE, DISPATCHER_TITLE)
        self._run(other, _settings(FACTORY_DAILY_RUNS="1"), event_issue=5)
        self.assertEqual(len(self._dispatches(other)), 1)


class BlockerAndStageTest(AdmitTest):
    def test_open_blocker_adds_blocked_once_then_dispatches_after_close(self):
        fake = FakeGitHub()
        fake.add_issue(2, state="open")
        fake.add_issue(5, body="Blocked by: #2", labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings())
        self.assertIn(BLOCKED, fake.labels_of(5))
        self.assertIn("Waiting for #2 to close before starting.", fake.comments_of(5)[-1])
        self.assertEqual(self._dispatches(fake), [])

        comments = len(fake.comments_of(5))
        self._run(fake, _settings())
        self.assertEqual(len(fake.comments_of(5)), comments)

        fake.close_issue(2)
        self._run(fake, _settings())
        self.assertNotIn(BLOCKED, fake.labels_of(5))
        self.assertEqual(len(self._dispatches(fake)), 1)

    def test_every_stage_already_run_removes_go(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO, TRIAGED])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings())
        self.assertEqual(self._dispatches(fake), [])
        self.assertNotIn(GO, fake.labels_of(5))
        self.assertIn("Every enabled factory stage", fake.comments_of(5)[-1])

    def test_non_auto_stage_is_never_picked(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        with tempfile.TemporaryDirectory() as tmp:
            stages = [
                {
                    "key": "triage",
                    "name": "Triage",
                    "workflow": "factory-triage.yml",
                    "marker": TRIAGED,
                    "model": "claude-haiku-5-5",
                    "max_turns": 20,
                    "timeout_minutes": 10,
                    "tools": ["Read"],
                    "enabled": True,
                    "auto": False,
                }
            ]
            Path(tmp, "stages.json").write_text(json.dumps(stages), encoding="utf-8")
            settings = replace(_settings(), config_dir=Path(tmp))
            self._run(fake, settings)
        self.assertEqual(self._dispatches(fake), [])
        self.assertNotIn(GO, fake.labels_of(5))
        self.assertIn("Every enabled factory stage", fake.comments_of(5)[-1])


class PausedAndFailureTest(AdmitTest):
    def test_paused_for_25_hours_escalates_to_a_human(self):
        fake = FakeGitHub()
        fake.add_issue(9, labels=[PAUSED])
        fake.add_event(9, PAUSED, "factory[bot]", actor_type="Bot", at="2026-12-11T11:00:00Z")
        self._run(fake, _settings())
        self.assertEqual(self._dispatches(fake), [])
        self.assertIn(HUMAN, fake.labels_of(9))
        self.assertNotIn(PAUSED, fake.labels_of(9))

    def test_paused_issue_goes_before_a_queued_one(self):
        fake = FakeGitHub()
        fake.add_issue(9, labels=[PAUSED])
        fake.add_event(9, PAUSED, "factory[bot]", actor_type="Bot", at="2026-12-12T11:00:00Z")
        fake.add_issue(3, labels=[GO])
        fake.add_event(3, GO, "alice")
        self._run(fake, _settings(FACTORY_MAX_CONCURRENT="1"), event_issue=3)
        dispatched = self._dispatches(fake)
        self.assertEqual([call[2]["issue"] for call in dispatched], ["9"])
        self.assertIn(GO, fake.labels_of(3))
        self.assertIn("all 1 concurrent run(s) are busy", fake.comments_of(3)[-1])

    def test_failed_dispatch_escalates_and_leaves_no_active_label(self):
        fake = FakeGitHub()
        fake.fail_dispatch = True
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings())
        self.assertIn(HUMAN, fake.labels_of(5))
        self.assertNotIn(ACTIVE, fake.labels_of(5))
        self.assertIn("Starting Factory: Triage failed", fake.comments_of(5)[-1])

    def test_waiting_on_a_person_names_the_kind_label(self):
        for kind_label in (HUMAN, OWNER):
            with self.subTest(label=kind_label):
                fake = FakeGitHub()
                fake.add_issue(5, labels=[GO, kind_label])
                fake.add_event(5, GO, "alice")
                self._run(fake, _settings())
                self.assertEqual(self._dispatches(fake), [])
                self.assertNotIn(GO, fake.labels_of(5))
                self.assertIn(f"`{kind_label}`", fake.comments_of(5)[-1])

    def test_paused_factory_queues_the_event_issue(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings(FACTORY_MAX_CONCURRENT="0"), event_issue=5)
        self.assertEqual(self._dispatches(fake), [])
        self.assertIn("Queued: the factory is paused", fake.comments_of(5)[-1])

    def test_usage_issue_is_never_admitted(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=[GO, USAGE])
        fake.add_event(5, GO, "alice")
        self._run(fake, _settings())
        self.assertEqual(fake.calls, [])
        self.assertEqual(fake.comments_of(5), [])


if __name__ == "__main__":
    unittest.main()
