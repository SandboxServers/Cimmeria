"""Tests for completion_check.py (NM-Q03): the per-NPC completion matrix checks, the CLI flag and the real tree."""

from __future__ import annotations

import pathlib
import subprocess
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import coverage_check as cc  # noqa: E402
import completion_check as qc  # noqa: E402
from test_coverage_check import CAMPAIGN, TreeTests, matrix_row, register_row  # noqa: E402

STAGES = ("1 Research complete", "2 Original asset verified", "3 Original behaviour statically verified", "4 Implementation complete", "5 Automated tests passed", "6 Offline package validation passed", "7 Client patch successfully loaded", "8 Deployed to the test environment", "9 Actual gameplay observed", "10 Manual UAT accepted")
COMPLETION_HEADER = "| Tid | Name | Family | Owner packet | Audit or dossier | " + " | ".join(STAGES) + " | Observations (addendum § 2) | Disposition | Historical | Follow-up |\n|" + "---|" * 19 + "\n"
AUDIT = "[humanoid-ranged.md](../audit/humanoid-ranged.md)"
DONE = "2026-12-01 [PR](https://example.invalid/pr/1)"
BLANK = ("",) * 10


def completion_row(tid, owner="NM-E02", dossier=AUDIT, stages=BLANK, disposition="open: 2.1", follow_up="none"):
    """Return one 19-cell completion-matrix row."""
    return "| " + " | ".join([str(tid), f"Name {tid}", "hostile humanoids", owner, dossier, *stages, "2.1", disposition, "none", follow_up]) + " |"


def deficiency(disposition):
    """Return a per-template dossier whose section 15 is a deficiency table with one row."""
    return f"# d\n\n## 15. Deficiency table\n\n| Gap | Disposition |\n|---|---|\n| no idle clip | {disposition} |\n"


class CompletionTests(TreeTests):
    """Fixture trees with a completion matrix, a register and optional dossiers."""

    def tree(self, tids=(151,), register=None, rows=None, dossiers=None):
        """Write a seed, register, matrix and audit tree for `tids`, with optional matrix rows and dossiers."""
        self.make_tree(seeds=tids, register=register or [register_row(t) for t in tids], matrix=[matrix_row(t) for t in tids])
        self.write(CAMPAIGN / "registry/npc-completion.md", "# m\n\n" + COMPLETION_HEADER + "\n".join(rows or [completion_row(t) for t in tids]) + "\n")
        self.write(CAMPAIGN / "audit/humanoid-ranged.md", "".join(f"### {t} Name {t}\n" for t in tids))
        for name, text in dossiers or []:
            self.write(CAMPAIGN / "npc" / name, text)

    def kinds(self):
        """Return the (kind, tid) pairs the completion check reports for self.root."""
        return [(f.kind, f.tid) for f in qc.check_completion(self.root)]

    def test_clean_matrix_has_no_findings(self):
        self.tree()
        self.assertEqual([], self.kinds())

    def test_removed_row_is_reported(self):
        self.tree(tids=(151, 152), rows=[completion_row(151)])
        self.assertEqual([("completion-missing", 152)], self.kinds())

    def test_duplicate_row_is_reported(self):
        self.tree(rows=[completion_row(151), completion_row(151)])
        self.assertEqual([("completion-duplicate", 151)], self.kinds())

    def test_extra_row_is_reported(self):
        self.tree(tids=(151, 152), register=[register_row(151), register_row(152, owner="-", disposition="not-npc", category="not an NPC")])
        self.assertEqual([("completion-extra", 152)], self.kinds())

    def test_owner_mismatch_is_reported(self):
        self.tree(register=[register_row(151, owner="NM-E03")])
        self.assertEqual([("completion-owner", 151)], self.kinds())

    def test_dossier_cell_needs_link_or_reason(self):
        self.tree(rows=[completion_row(151, dossier="none")])
        self.assertEqual([("completion-dossier", 151)], self.kinds())
        self.tree(rows=[completion_row(151, dossier="none: no audit file")])
        self.assertEqual([], self.kinds())

    def test_broken_dossier_link_is_reported(self):
        self.tree(rows=[completion_row(151, dossier="[x.md](../audit/x.md)")])
        self.assertEqual([("completion-dossier", 151)], self.kinds())

    def test_unlinked_dossier_is_reported(self):
        self.tree(dossiers=[("name-151.md", "# d\n")])
        self.assertEqual([("completion-dossier", 151)], self.kinds())
        self.tree(rows=[completion_row(151, dossier=AUDIT + " + [name-151.md](../npc/name-151.md)")], dossiers=[("name-151.md", "# d\n")])
        self.assertEqual([], self.kinds())

    def test_disposition_vocabulary(self):
        for bad in ("", "done"):
            self.tree(rows=[completion_row(151, disposition=bad)])
            self.assertEqual([("completion-disposition", 151)], self.kinds(), bad)
        for good in ("not started", "open: 2.1"):
            self.tree(rows=[completion_row(151, disposition=good)])
            self.assertEqual([], self.kinds(), good)
        self.tree(rows=[completion_row(151, disposition="complete", stages=(DONE,) * 10)])
        self.assertEqual([], self.kinds())

    def test_complete_needs_every_stage_on_combat_rows(self):
        self.tree(rows=[completion_row(151, disposition="complete", stages=(DONE,) * 9 + ("",))])
        self.assertEqual([("completion-disposition", 151)], self.kinds())
        # Support rows are exempt from the all-stages rule (Q3-R3).
        self.tree(register=[register_row(151, category="companions and pets", owner="NM-E06")], rows=[completion_row(151, owner="NM-E06", disposition="complete", stages=(DONE,) * 9 + ("",))])
        self.assertEqual([], self.kinds())

    def test_stage_cell_format(self):
        for bad in ("done", "2026-12-01"):
            self.tree(rows=[completion_row(151, stages=(bad,) + ("",) * 9)])
            self.assertEqual([("completion-stage", 151)], self.kinds(), bad)
        for good in ("n/a: no client patch", DONE):
            self.tree(rows=[completion_row(151, stages=(good,) + ("",) * 9)])
            self.assertEqual([], self.kinds(), good)

    def test_not_started_with_filled_stage_is_reported(self):
        self.tree(rows=[completion_row(151, disposition="not started", stages=(DONE,) + ("",) * 9)])
        self.assertEqual([("completion-disposition", 151)], self.kinds())

    def test_follow_up_forms(self):
        for good in ("NM-E05", "existing packet NM-A12b-5", "new packet (proposed: idle clip)", "approved reconstruction D-NM12", "excluded: seed shows none", "blocked: D-NM44", "NM-E05; excluded: x"):
            self.tree(rows=[completion_row(151, follow_up=good)])
            self.assertEqual([], self.kinds(), good)
        self.tree(rows=[completion_row(151, follow_up="fix later")])
        self.assertEqual([("completion-follow-up", 151)], self.kinds())

    def test_complete_with_open_follow_up_is_reported(self):
        self.tree(rows=[completion_row(151, disposition="complete", stages=(DONE,) * 10, follow_up="blocked: D-NM44")])
        self.assertEqual([("completion-disposition", 151)], self.kinds())

    def test_deficiency_rows_need_a_disposition(self):
        linked = AUDIT + " + [name-151.md](../npc/name-151.md)"
        self.tree(rows=[completion_row(151, dossier=linked, follow_up="NM-E05")], dossiers=[("name-151.md", deficiency("fix it"))])
        self.assertEqual([("completion-deficiency", 151)], self.kinds())
        self.tree(rows=[completion_row(151, dossier=linked, follow_up="NM-E05")], dossiers=[("name-151.md", deficiency("excluded: seed shows none"))])
        self.assertEqual([], self.kinds())

    def test_deficiency_table_needs_follow_up(self):
        linked = AUDIT + " + [name-151.md](../npc/name-151.md)"
        self.tree(rows=[completion_row(151, dossier=linked, follow_up="none")], dossiers=[("name-151.md", deficiency("excluded: seed shows none"))])
        self.assertEqual([("completion-follow-up", 151)], self.kinds())

    def test_no_matrix_is_an_input_error(self):
        self.make_tree(seeds=(151,), register=[register_row(151)], matrix=[matrix_row(151)])
        with self.assertRaises(cc.InputError):
            qc.check_completion(self.root)

    def test_cli_completion_flag_under_isolated_python(self):
        # Runs the script under `python -I`, where only the __main__ alias and the sys.path insert let it import completion_check.
        self.tree(tids=(151, 152), rows=[completion_row(151)])
        command = [sys.executable, "-I", str(pathlib.Path(cc.__file__)), "--root", str(self.root)]
        flagged = subprocess.run(command + ["--completion"], capture_output=True, text=True)
        self.assertEqual(1, flagged.returncode, flagged.stderr)
        self.assertIn("completion-missing 152", flagged.stdout)
        plain = subprocess.run(command, capture_output=True, text=True)
        self.assertEqual(0, plain.returncode, plain.stderr)


class RepoCompletionTests(unittest.TestCase):
    def test_repo_completion_is_clean(self):
        # Runs against the real tree; a finding here means a matrix row, dossier link or disposition needs fixing.
        findings = qc.check_completion(cc.REPO_ROOT)
        self.assertEqual([], [f"{f.kind} {f.tid} {f.detail}" for f in findings])


if __name__ == "__main__":
    unittest.main()
