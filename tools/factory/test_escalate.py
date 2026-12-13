"""Tests for escalate.py: the exact comment text, the write order, and the guard on needs-* labels."""

from __future__ import annotations

import unittest
from pathlib import Path

import escalate
from fakes import FakeGitHub

REPO_ROOT = Path(__file__).resolve().parents[2]

HUMAN_TEXT = (
    "### Factory: needs a human\n\n"
    "**Why it stopped:** w\n\n"
    "**What to check:** c\n\n"
    "**To resume:** Fix the cause, remove the `factory:needs-human` label, "
    "then add `factory:go` again."
)
OWNER_TEXT = (
    "### Factory: needs the owner\n\n"
    "**Why it stopped:** w\n\n"
    "**What to check:** c\n\n"
    "**To resume:** Record the owner's decision in a comment, remove the `factory:needs-owner` label, "
    "then add `factory:go` again."
)
UAT_TEXT = (
    "### Factory: needs a UAT\n\n"
    "**Why it stopped:** w\n\n"
    "**What to check:** c\n\n"
    "**To resume:** Run the UAT and post its result in a comment, remove the `factory:needs-uat` label, "
    "then add `factory:go` again."
)


class RenderTest(unittest.TestCase):
    def test_default_resume_names_the_kinds_label(self):
        self.assertEqual(escalate.render("owner", "w", "c"), OWNER_TEXT)
        self.assertEqual(escalate.render("uat", "w", "c"), UAT_TEXT)

    def test_every_kind_has_a_title_and_a_resume_step(self):
        self.assertEqual(set(escalate._TITLES), set(escalate.KINDS))
        self.assertEqual(set(escalate._RESUME_STEP), set(escalate.KINDS))

    def test_explicit_resume_wins(self):
        self.assertTrue(escalate.render("owner", "w", "c", resume="Do X.").endswith("**To resume:** Do X."))

    def test_default_resume_and_no_run_line(self):
        self.assertEqual(escalate.render("human", "w", "c"), HUMAN_TEXT)

    def test_run_url_adds_run_line_at_the_end(self):
        text = escalate.render("human", "w", "c", run_url="https://x/1")
        self.assertEqual(text, HUMAN_TEXT + "\n\nRun: https://x/1")

    def test_title_words_per_kind(self):
        self.assertTrue(escalate.render("owner", "w", "c").startswith("### Factory: needs the owner"))
        self.assertTrue(escalate.render("uat", "w", "c").startswith("### Factory: needs a UAT"))

    def test_why_and_check_are_stripped(self):
        text = escalate.render("human", "  w  ", " c\n")
        self.assertIn("**Why it stopped:** w\n\n", text)
        self.assertIn("**What to check:** c\n\n", text)

    def test_bad_input_raises_value_error(self):
        with self.assertRaises(ValueError):
            escalate.render("boss", "w", "c")
        with self.assertRaises(ValueError):
            escalate.render("human", "   ", "c")
        with self.assertRaises(ValueError):
            escalate.render("human", "w", "")


class EscalateTest(unittest.TestCase):
    def test_escalate_leaves_only_the_needs_label_and_writes_in_order(self):
        fake = FakeGitHub()
        fake.add_issue(1, labels=["factory:active", "factory:paused-quota"])
        escalate.escalate(fake, 1, "human", why="w", check="c")
        self.assertEqual(fake.labels_of(1), {"factory:needs-human"})
        self.assertEqual(
            fake.calls,
            [
                ("remove_label", 1, "factory:active"),
                ("remove_label", 1, "factory:paused-quota"),
                ("add_labels", 1, ["factory:needs-human"]),
                ("comment", 1, HUMAN_TEXT),
            ],
        )

    def test_escalate_owner_sets_its_label_and_text(self):
        fake = FakeGitHub()
        fake.add_issue(1, labels=["factory:active"])
        escalate.escalate(fake, 1, "owner", why="w", check="c")
        self.assertEqual(fake.labels_of(1), {"factory:needs-owner"})
        self.assertEqual(fake.comments_of(1), [OWNER_TEXT])

    def test_bad_input_makes_no_calls(self):
        fake = FakeGitHub()
        fake.add_issue(1, labels=["factory:active"])
        for kind, why, check in [("boss", "w", "c"), ("human", "", "c"), ("human", "w", "")]:
            with self.assertRaises(ValueError):
                escalate.escalate(fake, 1, kind, why=why, check=check)
        self.assertEqual(fake.calls, [])
        self.assertEqual(fake.labels_of(1), {"factory:active"})

    def test_is_escalated(self):
        self.assertTrue(escalate.is_escalated({"factory:needs-uat"}))
        self.assertTrue(escalate.is_escalated(("factory:go", "factory:needs-owner")))
        self.assertFalse(escalate.is_escalated({"factory:go"}))

    def test_say_posts_dispatcher_header(self):
        fake = FakeGitHub()
        fake.add_issue(1)
        escalate.say(fake, 1, "  hello  ")
        body = fake.comments_of(1)[0]
        self.assertTrue(body.startswith("### Factory: Dispatcher\n\n"))
        self.assertEqual(body, "### Factory: Dispatcher\n\nhello")

    def test_only_escalate_writes_needs_labels(self):
        """Fails if any factory module or workflow other than escalate.py writes a needs label."""
        factory_dir = REPO_ROOT / "tools" / "factory"
        files = [
            path
            for path in sorted(factory_dir.glob("*.py"))
            if path.name != "escalate.py" and not path.name.startswith("test_")
        ]
        files += sorted((REPO_ROOT / ".github" / "workflows").glob("factory-*.yml"))
        self.assertTrue(files)
        for path in files:
            with self.subTest(file=path.name):
                text = path.read_text(encoding="utf-8")
                self.assertNotIn("factory:needs-", text)


if __name__ == "__main__":
    unittest.main()
