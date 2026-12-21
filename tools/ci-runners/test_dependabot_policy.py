"""Check that Dependabot PRs carry full-ci and get the full suite on the PR (D-CI8)."""
from pathlib import Path
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
FULL_CONDITION = "github.event.pull_request.user.login == 'dependabot[bot]'"


class DependabotPolicy(unittest.TestCase):
    def test_every_update_entry_carries_full_ci(self):
        config = yaml.safe_load((ROOT / ".github/dependabot.yml").read_text())
        self.assertTrue(config["updates"])
        for entry in config["updates"]:
            self.assertIn("full-ci", entry["labels"], entry["package-ecosystem"])

    def test_dependabot_prs_get_the_full_suite(self):
        workflow = yaml.safe_load((ROOT / ".github/workflows/test.yml").read_text())
        full = workflow["jobs"]["changes"]["outputs"]["full"]
        self.assertIn(FULL_CONDITION, full)
        self.assertIn("'full-ci'", full)


if __name__ == "__main__":
    unittest.main()
