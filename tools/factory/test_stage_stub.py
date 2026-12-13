"""Tests for stage_stub.py: the dry-run files, the fail switch and the refusal when dry run is not set."""

from __future__ import annotations

import io
import json
import shutil
import tempfile
import unittest
from argparse import Namespace
from contextlib import redirect_stdout
from datetime import datetime, timezone
from pathlib import Path

import config
import stage_stub
from config import OUTCOME_SCHEMA, PROPOSALS_SCHEMA
from fakes import FakeGitHub

NOW = datetime(2026, 12, 12, 12, 0, tzinfo=timezone.utc)


class StubTest(unittest.TestCase):
    """Runs stage_stub.run with FACTORY_DRY_RUN set to each value under test."""

    def setUp(self) -> None:
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.out = self.tmp / "factory-out"
        self.gh = FakeGitHub()
        self.args = Namespace(stage="triage", out=str(self.out))

    def run_stub(self, dry_run: str | None) -> tuple[int, str]:
        """Run the stub with the given FACTORY_DRY_RUN (None means unset) and return rc and last stdout line."""
        env = {} if dry_run is None else {"FACTORY_DRY_RUN": dry_run}
        out = io.StringIO()
        with redirect_stdout(out):
            rc = stage_stub.run(self.args, self.gh, config.load_settings(env), now=NOW)
        return rc, out.getvalue().splitlines()[-1]

    def test_dry_run_true_writes_both_files(self) -> None:
        self.assertEqual(self.run_stub("true"), (0, "status=ok mode=dry-run"))
        proposals = json.loads((self.out / "proposals.json").read_text(encoding="utf-8"))
        self.assertEqual(
            proposals,
            {
                "schema": PROPOSALS_SCHEMA,
                "stage": "triage",
                "comment": "### Factory: Triage\n\nDry run: this stage ran without calling a model. Nothing was decided.",
                "labels_add": [],
                "labels_remove": [],
                "noop": True,
            },
        )
        outcome = json.loads((self.out / "outcome.json").read_text(encoding="utf-8"))
        self.assertEqual(
            outcome,
            {"schema": OUTCOME_SCHEMA, "outcome": "success", "summary": "dry run", "aic": 0},
        )
        self.assertEqual(self.gh.calls, [])

    def test_fail_returns_one_and_writes_nothing(self) -> None:
        self.assertEqual(self.run_stub("fail"), (1, "status=error reason=dry-run-fail"))
        self.assertFalse(self.out.exists())

    def test_unset_returns_two_and_writes_nothing(self) -> None:
        self.assertEqual(self.run_stub(None), (2, "status=error reason=not-dry-run"))
        self.assertFalse(self.out.exists())


if __name__ == "__main__":
    unittest.main()
