"""Tests for fakes.py: the in-memory GitHub applies label state, records writes and injects failures."""

from __future__ import annotations

import dataclasses
import unittest

from fakes import FakeGitHub
from gh import GhError


class FakeGitHubTest(unittest.TestCase):
    def test_add_then_remove_label_updates_labels_and_bot_events(self):
        fake = FakeGitHub()
        fake.add_issue(1, labels=["factory:go"])
        fake.add_labels(1, ["factory:active"])
        fake.remove_label(1, "factory:go")
        self.assertEqual(fake.labels_of(1), {"factory:active"})
        events = [(e.event, e.label, e.actor, e.actor_type) for e in fake.label_events(1)]
        self.assertEqual(
            events,
            [
                ("labeled", "factory:active", "factory[bot]", "Bot"),
                ("unlabeled", "factory:go", "factory[bot]", "Bot"),
            ],
        )

    def test_re_adding_a_label_records_the_write_but_no_event(self):
        fake = FakeGitHub()
        fake.add_issue(1, labels=["factory:go"])
        fake.add_labels(1, ["factory:go"])
        fake.remove_label(1, "factory:active")
        self.assertEqual(
            fake.calls, [("add_labels", 1, ["factory:go"]), ("remove_label", 1, "factory:active")]
        )
        self.assertEqual(fake.label_events(1), [])
        self.assertEqual(fake.labels_of(1), {"factory:go"})

    def test_add_labels_empty_list_records_nothing(self):
        fake = FakeGitHub()
        fake.add_issue(1)
        fake.add_labels(1, [])
        self.assertEqual(fake.calls, [])

    def test_writes_on_unknown_issue(self):
        fake = FakeGitHub()
        fake.remove_label(99, "factory:active")
        self.assertEqual(fake.calls, [("remove_label", 99, "factory:active")])
        for write in (
            lambda: fake.add_labels(99, ["x"]),
            lambda: fake.comment(99, "x"),
            lambda: fake.close_issue(99),
        ):
            with self.assertRaises(GhError) as ctx:
                write()
            self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(len(fake.calls), 1)

    def test_list_issues_filters_sorts_and_skips_prs_and_closed(self):
        fake = FakeGitHub()
        fake.add_issue(5, labels=["factory:go"])
        fake.add_issue(2, labels=["factory:go"])
        fake.add_issue(3)
        fake.add_issue(4, labels=["factory:go"], state="closed")
        fake.add_issue(7, labels=["factory:go"])
        fake.issues[7] = dataclasses.replace(fake.issues[7], is_pr=True)
        self.assertEqual([i.number for i in fake.list_issues("factory:go")], [2, 5])
        self.assertEqual([i.number for i in fake.list_issues()], [2, 3, 5])
        self.assertEqual([i.number for i in fake.list_issues(limit=2)], [2, 3])

    def test_fail_dispatch_raises_422(self):
        fake = FakeGitHub()
        fake.fail_dispatch = True
        with self.assertRaises(GhError) as ctx:
            fake.dispatch_workflow("factory-triage.yml", {"issue": "1"})
        self.assertEqual(ctx.exception.status, 422)

    def test_fail_on_comment_raises_on_comment_only(self):
        fake = FakeGitHub()
        fake.add_issue(1)
        fake.fail_on = "comment"
        with self.assertRaises(GhError) as ctx:
            fake.comment(1, "x")
        self.assertEqual(ctx.exception.status, 500)
        fake.add_labels(1, ["factory:go"])
        self.assertEqual(fake.labels_of(1), {"factory:go"})

    def test_list_runs_since_filters_by_date(self):
        fake = FakeGitHub()
        fake.add_run("Factory: Triage", "Factory: Triage #1", created_at="2026-12-11T23:59:00Z")
        fake.add_run("Factory: Triage", "Factory: Triage #2", created_at="2026-12-12T00:01:00Z")
        titles = [r.display_title for r in fake.list_runs_since("2026-12-12")]
        self.assertEqual(titles, ["Factory: Triage #2"])

    def test_comment_ids_count_up_and_author_is_bot(self):
        fake = FakeGitHub()
        fake.add_issue(1)
        fake.comment(1, "first")
        fake.comment(1, "second")
        comments = fake.list_comments(1)
        self.assertEqual([c.id for c in comments], [1, 2])
        self.assertEqual({c.author for c in comments}, {"factory[bot]"})
        self.assertEqual(fake.comments_of(1), ["first", "second"])

    def test_unknown_issue_raises_404(self):
        with self.assertRaises(GhError) as ctx:
            FakeGitHub().get_issue(99)
        self.assertEqual(ctx.exception.status, 404)


if __name__ == "__main__":
    unittest.main()
