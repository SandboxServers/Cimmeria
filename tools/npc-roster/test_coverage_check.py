"""Unit tests for coverage_check.py, plus one run against the real register.

Run: python -m unittest discover -s tools/npc-roster -p "test_*.py".
"""

from __future__ import annotations

import contextlib
import io
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import coverage_check as cc  # noqa: E402

CAMPAIGN = pathlib.Path(cc.CAMPAIGN)
HEADER = "| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |\n|---|---|---|---|---|---|---|---|\n"
MATRIX_HEADER = "| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
DEFECT_HEADER = "| Tid | Family | Category | Defect | Evidence | Fix packet |\n|---|---|---|---|---|---|\n"
SPAWN_HEADER = "INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name) VALUES (1, 0, 0, 0, 0, 12, {tid}, 'x', NULL);\n"


PET_ROW = "INSERT INTO pet_summons (summon_id, template_id) VALUES (1, {tid});\n"
WORLD_OBJECT = ("'GLB_Components.WorldObject_Small'", "NULL", "1")
NOT_NPC = dict(owner="-", disposition="not-npc", category="not an NPC")


def register_row(tid, owner="NM-E02", disposition="audit", category="hostile humanoids"):
    """Return one register row in the C13 format."""
    return f"| {tid} | Name {tid} | entity_templates.sql | {category} | {owner} | {disposition} | set-1 | CURRENT CIMMERIA IMPLEMENTATION |"


def matrix_row(tid, owner_cell="NM-E02, NM-C04"):
    """Return one 14-cell completion-matrix row whose last cell is `owner_cell`."""
    return f"| {tid} | Name {tid} (t1) | human | H 10 | 1 | BS_HumanMale | WP_Pistol_1A | 1: 579 | 570 | - | - | 12:1 | NOT TESTED | {owner_cell} |"


class TreeTests(unittest.TestCase):
    """Builds a fixture tree in a temporary directory for each test."""

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = pathlib.Path(self._tmp.name)

    def write(self, rel, text):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def make_tree(self, seeds=(151,), register=(), matrix=(), defects=None, spawns=(), bodies=None, pets=(), raw_seed=None):
        """Write the seeds, the register, the matrix and the reference seeds under self.root."""
        bodies = bodies or {}
        default = ("'BS_HumanMale.BS_HumanMale'", "NULL", "10")
        inserts = ""
        for tid in seeds:
            body, ability, faction = bodies.get(tid, default)
            inserts += f"INSERT INTO entity_templates (template_id, body_set, ability_set_id, faction, name) VALUES ({tid}, {body}, {ability}, {faction}, 'x');\n"
        if raw_seed is not None:
            inserts = raw_seed
        self.write("db/resources/Entities/Seed/entity_templates.sql", inserts)
        self.write(CAMPAIGN / "registry/roster-owners.md", "# register\n\n" + HEADER + "\n".join(register) + "\n")
        self.write(CAMPAIGN / "completion-matrix-world.md", MATRIX_HEADER + "\n".join(matrix) + "\n")
        self.write("db/resources/Worlds/Seed/spawnlist.sql", "-- none\n" + "".join(SPAWN_HEADER.format(tid=t) for t in spawns))
        self.write("db/resources/Worlds/Seed/spawn_sets.sql", "-- none\n")
        self.write("db/resources/Entities/Seed/pet_summons.sql", "-- none\n" + "".join(PET_ROW.format(tid=t) for t in pets))
        self.write("db/resources/Entities/Seed/deployables.sql", "-- none\n")
        if defects is not None:
            self.write(CAMPAIGN / "registry/roster-defects.md", "# defects\n\n" + DEFECT_HEADER + defects)

    def kinds(self, require_audits=False):
        """Return the (kind, tid) pairs the check reports for self.root."""
        return [(f.kind, f.tid) for f in cc.check(self.root, require_audits)]


class CoverageCheckTests(TreeTests):
    def test_clean_tree_has_no_findings(self):
        self.make_tree(register=[register_row(151)], matrix=[matrix_row(151)])
        self.assertEqual(cc.check(self.root, False), [])

    def test_missing_template_is_reported(self):
        self.make_tree(seeds=(151, 152), register=[register_row(151)], matrix=[matrix_row(151)])
        self.assertEqual(self.kinds(), [("missing-template", 152)])

    def test_duplicate_owner_is_reported(self):
        # E10-1: template 151 owned twice; the CLI exits 1 and prints the line.
        self.make_tree(register=[register_row(151), register_row(151, owner="NM-E03")], matrix=[matrix_row(151)])
        self.assertIn(("duplicate-owner", 151), self.kinds())
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = cc.main(["--root", str(self.root)])
        self.assertEqual(code, 1)
        self.assertIn("duplicate-owner 151", out.getvalue())

    def test_bad_owner_is_reported(self):
        self.make_tree(
            seeds=(151, 152),
            register=[register_row(151, owner="-"), register_row(152, owner="NM-E02", disposition="not-npc", category="not an NPC")],
            matrix=[matrix_row(151, "NM-C04")],
        )
        self.assertEqual(self.kinds(), [("bad-owner", 151), ("bad-owner", 152)])

    def test_matrix_missing_is_reported(self):
        self.make_tree(register=[register_row(151)], matrix=[])
        self.assertEqual(self.kinds(), [("matrix-missing", 151)])

    def test_matrix_owner_is_reported(self):
        self.make_tree(register=[register_row(151)], matrix=[matrix_row(151, "NM-E03, NM-C04")])
        self.assertEqual(self.kinds(), [("matrix-owner", 151)])

    def test_unknown_tid_is_reported(self):
        self.make_tree(register=[register_row(151)], matrix=[matrix_row(151), matrix_row(999)])
        self.assertEqual(self.kinds(), [("unknown-tid", 999)])

    def test_audit_missing_is_reported(self):
        self.make_tree(register=[register_row(151)], matrix=[matrix_row(151)])
        self.write(CAMPAIGN / "audit/humanoid-ranged.md", "### 152 Other\n")
        self.assertEqual(self.kinds(require_audits=False), [])
        self.assertEqual(self.kinds(require_audits=True), [("audit-missing", 151)])
        self.write(CAMPAIGN / "audit/humanoid-ranged.md", "### 151 Name 151\n")
        self.assertEqual(self.kinds(require_audits=True), [])

    def test_defect_route_is_reported(self):
        defects = "| 151 | fam | appearance | wrong head | E | NM-E12 |\n| 151 | fam | sound | wrong cue | E | NM-E13 |\n"
        self.make_tree(register=[register_row(151)], matrix=[matrix_row(151)], defects=defects)
        self.assertEqual(self.kinds(), [("defect-route", 151)])

    def test_not_npc_in_use_is_reported(self):
        self.make_tree(
            register=[register_row(151, owner="-", disposition="not-npc", category="not an NPC")],
            spawns=(151,),
        )
        self.assertEqual(self.kinds(), [("not-npc-in-use", 151)])

    def test_not_npc_world_object_placed_is_clean(self):
        self.make_tree(seeds=(13,), register=[register_row(13, **NOT_NPC)], spawns=(13,), bodies={13: WORLD_OBJECT})
        self.assertEqual(self.kinds(), [])

    def test_not_npc_world_object_with_ability_set_is_reported(self):
        body = ("'GLB_Components.WorldObject_Small'", "4", "1")
        self.make_tree(seeds=(13,), register=[register_row(13, **NOT_NPC)], spawns=(13,), bodies={13: body})
        self.assertEqual(self.kinds(), [("not-npc-in-use", 13)])

    def test_not_npc_world_object_hostile_faction_is_reported(self):
        body = ("'GLB_Components.WorldObject_Small'", "NULL", "10")
        self.make_tree(seeds=(13,), register=[register_row(13, **NOT_NPC)], spawns=(13,), bodies={13: body})
        self.assertEqual(self.kinds(), [("not-npc-in-use", 13)])

    def test_not_npc_summoned_is_reported(self):
        self.make_tree(seeds=(13,), register=[register_row(13, **NOT_NPC)], pets=(13,), bodies={13: WORLD_OBJECT})
        self.assertEqual(self.kinds(), [("not-npc-in-use", 13)])

    def test_multi_row_insert_reads_every_tuple(self):
        seed = "INSERT INTO entity_templates (template_id, body_set, ability_set_id, faction, name) VALUES\n(420, 'a', NULL, 10, 'x'),\n(421, 'b', NULL, 10, 'y');\n"
        self.make_tree(seeds=(420,), register=[register_row(420)], matrix=[matrix_row(420)], raw_seed=seed)
        self.assertEqual(self.kinds(), [("missing-template", 421)])

    def test_register_unknown_tid_is_reported(self):
        self.make_tree(register=[register_row(151), register_row(999, **NOT_NPC)], matrix=[matrix_row(151)])
        self.assertEqual(self.kinds(), [("register-unknown-tid", 999)])
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = cc.main(["--root", str(self.root)])
        self.assertEqual(code, 1)
        self.assertIn("register-unknown-tid 999", out.getvalue())

    def test_not_npc_without_spawn_is_clean(self):
        self.make_tree(register=[register_row(151, owner="-", disposition="not-npc", category="not an NPC")])
        self.assertEqual(self.kinds(), [])

    def test_missing_seeds_exit_2(self):
        err = io.StringIO()
        with contextlib.redirect_stderr(err):
            code = cc.main(["--root", str(self.root)])
        self.assertEqual(code, 2)


class RepoRegisterTests(unittest.TestCase):
    def test_repo_register_is_complete(self):
        # Runs against the real tree; a finding here means the register needs NM-E09 fixes.
        findings = cc.check(cc.REPO_ROOT, require_audits=False)
        self.assertEqual([], [f"{f.kind} {f.tid} {f.detail}" for f in findings])


if __name__ == "__main__":
    unittest.main()
