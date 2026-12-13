"""Tests for sync_labels.py: the dry plan, the --apply gate, and that no label is ever deleted."""

from __future__ import annotations

import io
import unittest
from argparse import Namespace
from contextlib import redirect_stdout

import config
import sync_labels
from fakes import FakeGitHub


class SyncLabelsTest(unittest.TestCase):
    """The label plan against labels.json, driven through run() with a fake GitHub."""

    def setUp(self) -> None:
        self.settings = config.load_settings({"GITHUB_REPOSITORY": "owner/repo"})
        self.wanted = config.load_labels(self.settings.config_dir)
        self.gh = FakeGitHub("owner/repo")

    def run_sync(self, apply: bool = False) -> tuple[int, list[str]]:
        """Run the sync; returns (exit code, stdout lines)."""
        out = io.StringIO()
        with redirect_stdout(out):
            code = sync_labels.run(Namespace(apply=apply), self.gh, self.settings)
        return code, out.getvalue().splitlines()

    def load_matching(self) -> None:
        """Make the fake hold every wanted label exactly as labels.json has it."""
        for label in self.wanted:
            self.gh.labels[label["name"]] = dict(label)

    def test_empty_repository_plans_36_creates_and_writes_nothing(self) -> None:
        code, lines = self.run_sync(apply=False)
        self.assertEqual(code, 0)
        creates = [line for line in lines if line.startswith("create ")]
        self.assertEqual(len(creates), 36)
        self.assertEqual(lines[-1], "status=ok create=36 update=0 applied=false")
        self.assertEqual(self.gh.calls, [])

    def test_apply_creates_every_wanted_label(self) -> None:
        code, lines = self.run_sync(apply=True)
        self.assertEqual(code, 0)
        creates = [call for call in self.gh.calls if call[0] == "create_label"]
        self.assertEqual(len(creates), 36)
        self.assertEqual(lines[-1], "status=ok create=36 update=0 applied=true")

    def test_a_wrong_colour_plans_one_update(self) -> None:
        self.load_matching()
        self.gh.labels["size:S"] = {"name": "size:S", "color": "000000", "description": self.gh.labels["size:S"]["description"]}
        code, lines = self.run_sync(apply=False)
        self.assertEqual(lines, ["update size:S", "status=ok create=0 update=1 applied=false"])
        self.assertEqual(self.gh.calls, [])

    def test_a_case_only_name_difference_updates_the_existing_label(self) -> None:
        self.load_matching()
        wanted_description = self.gh.labels["size:S"]["description"]
        del self.gh.labels["size:S"]
        self.gh.labels["Size:S"] = {"name": "Size:S", "color": "000000", "description": wanted_description}
        self.run_sync(apply=True)
        self.assertIn(("update_label", "Size:S"), self.gh.calls)
        self.assertNotIn(("update_label", "size:S"), self.gh.calls)
        self.assertNotIn("size:S", self.gh.labels)

    def test_a_matching_repository_plans_nothing(self) -> None:
        self.load_matching()
        code, lines = self.run_sync(apply=True)
        self.assertEqual(lines, ["status=ok create=0 update=0 applied=true"])
        self.assertEqual(self.gh.calls, [])

    def test_a_label_only_in_the_repository_is_never_touched(self) -> None:
        self.load_matching()
        self.gh.labels["legacy:old"] = {"name": "legacy:old", "color": "ffffff", "description": ""}
        code, lines = self.run_sync(apply=True)
        self.assertEqual(self.gh.calls, [])
        self.assertIn("legacy:old", self.gh.labels)
        self.assertFalse(any("legacy:old" in line for line in lines))


if __name__ == "__main__":
    unittest.main()
