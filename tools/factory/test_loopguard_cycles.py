"""Tests for the loop lint cycle, dispatch and gh aw rules (EF-37)."""

from __future__ import annotations

import json
import shutil
import tempfile
import textwrap
import unittest
from pathlib import Path

import loop_graph as lg
import loopguard_cycles as cyc

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "loopguard"

CHATTY = """\
name: chatty
on:
  issue_comment:
    types: [created]
jobs:
  talk:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/create-github-app-token@0000000000000000000000000000000000000000
"""

RUNNER = """\
name: runner
on: workflow_dispatch
jobs:
  go:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - run: gh workflow run x.yml -R other/repo
"""

CYCLE_TEST_MODULE = """\
import unittest


class T(unittest.TestCase):
    def test_y(self):
        pass
"""


def _copy(name: str, dest: Path) -> Path:
    """Copy one fixture tree under dest and return its root."""
    root = dest / name
    shutil.copytree(FIXTURES / name, root)
    return root


def _write_manifest(root: Path, data: dict) -> None:
    """Replace the loop-graph.json of root with data."""
    folder = root / ".github" / "factory"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "loop-graph.json").write_text(json.dumps(data), encoding="utf-8")


def _lint(root: Path) -> list[lg.Finding]:
    """Load root as the lint does and return the findings of check_cycles only."""
    workflows, _ = lg.load_dir(root)
    manifest = lg.load_manifest(root)
    edges = lg.build_edges(workflows, manifest)
    return cyc.check_cycles(workflows, edges, manifest, root)


def _messages(findings: list[lg.Finding], rule: str) -> list[str]:
    """The messages of the findings of one rule."""
    return [finding.message for finding in findings if finding.rule == rule]


class SimpleCycleTests(unittest.TestCase):
    """The cycle search over the non-skipped edges."""

    def test_triangle_starts_at_smallest_node(self) -> None:
        edges = [lg.Edge("b", "c", "x", False), lg.Edge("c", "a", "x", False), lg.Edge("a", "b", "x", False)]
        self.assertEqual(cyc.simple_cycles(edges), [("a", "b", "c")])

    def test_self_loops_and_skipped_edges_are_excluded(self) -> None:
        edges = [
            lg.Edge("a", "a", "x", False),
            lg.Edge("a", "b", "x", False),
            lg.Edge("b", "a", "x", True),
        ]
        self.assertEqual(cyc.simple_cycles(edges), [])


class SelfEdgeTests(unittest.TestCase):
    """LG7: a workflow that listens to what it emits."""

    def test_self_edge_is_lg7(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "chatty.yml").write_text(CHATTY, encoding="utf-8")
            _write_manifest(root, {"workflows": {"chatty.yml": {"emits": ["issue_comment.created"]}}})
            self.assertTrue(_messages(_lint(root), "LG7"))


class CycleTests(unittest.TestCase):
    """LG8: cycles against the allowlist, with R6 for inactive entries."""

    def test_undeclared_cycle_is_lg8(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            lg8 = _messages(_lint(root), "LG8")
            self.assertEqual(lg8, ["undeclared cycle ping.yml -> pong.yml -> ping.yml"])

    def test_allowlisted_cycle_clears_lg8(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            entry = {"path": ["ping.yml", "pong.yml"], "bound": "run-cap", "test": "test_x.T.test_y"}
            _write_manifest(root, {**json.loads((root / ".github/factory/loop-graph.json").read_text()), "cycles": [entry]})
            (root / "tools" / "factory").mkdir(parents=True)
            (root / "tools" / "factory" / "test_x.py").write_text(CYCLE_TEST_MODULE, encoding="utf-8")
            self.assertEqual(_messages(_lint(root), "LG8"), [])

    def test_stale_entry_is_lg8(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("demo-factory", Path(tmp))
            entry = {"path": ["factory-router.yml", "factory-dispatcher.yml"], "bound": "run-cap", "test": "t.T.x"}
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            _write_manifest(root, {**data, "cycles": [entry]})
            stale = [m for m in _messages(_lint(root), "LG8") if m.startswith("stale cycle entry")]
            self.assertEqual(stale, ["stale cycle entry factory-router.yml -> factory-dispatcher.yml"])

    def test_entry_with_missing_file_is_inactive(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            entry = {"path": ["ping.yml", "missing.yml"], "bound": "run-cap", "test": "x.T.y"}
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            _write_manifest(root, {**data, "cycles": [entry]})
            messages = _messages(_lint(root), "LG8")
            self.assertFalse([m for m in messages if m.startswith("stale")])
            self.assertFalse([m for m in messages if m.startswith("missing test")])

    def test_missing_test_method_is_lg8(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            entry = {"path": ["ping.yml", "pong.yml"], "bound": "run-cap", "test": "test_x.T.test_y"}
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            _write_manifest(root, {**data, "cycles": [entry]})
            (root / "tools" / "factory").mkdir(parents=True)
            (root / "tools" / "factory" / "test_x.py").write_text("class T:\n    pass\n", encoding="utf-8")
            self.assertEqual(_messages(_lint(root), "LG8"), ["missing test test_x.T.test_y"])

    def test_bad_bound_is_lg8(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            entry = {"path": ["ping.yml", "pong.yml"], "bound": "forever", "test": "test_x.T.test_y"}
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            _write_manifest(root, {**data, "cycles": [entry]})
            (root / "tools" / "factory").mkdir(parents=True)
            (root / "tools" / "factory" / "test_x.py").write_text(CYCLE_TEST_MODULE, encoding="utf-8")
            self.assertTrue(any("bad bound" in m for m in _messages(_lint(root), "LG8")))


class DispatchTests(unittest.TestCase):
    """LG9: writers, static dispatches and cross-repo dispatches."""

    def test_cross_repo_dispatch_is_lg9(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "runner.yml").write_text(RUNNER, encoding="utf-8")
            self.assertIn("cross-repo dispatch", _messages(_lint(root), "LG9"))

    def test_wrapped_repo_flag_is_lg9(self) -> None:
        wrapped = RUNNER.replace(
            "      - run: gh workflow run x.yml -R other/repo\n",
            "      - run: |\n          gh workflow run x.yml \\\n            --repo other/repo\n",
        )
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "runner.yml").write_text(wrapped, encoding="utf-8")
            self.assertIn("cross-repo dispatch", _messages(_lint(root), "LG9"))

    def test_attached_repo_flag_is_lg9(self) -> None:
        attached = RUNNER.replace("-R other/repo", "-Rother/repo")
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "runner.yml").write_text(attached, encoding="utf-8")
            self.assertIn("cross-repo dispatch", _messages(_lint(root), "LG9"))

    def test_cross_repo_path_is_lg9(self) -> None:
        path_run = RUNNER.replace(
            "gh workflow run x.yml -R other/repo",
            "gh api repos/other-owner/other-repo/actions/workflows/x.yml/dispatches -X POST",
        )
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "runner.yml").write_text(path_run, encoding="utf-8")
            _write_manifest(root, {"workflows": {"runner.yml": {"emits": []}}})
            self.assertIn("cross-repo dispatch", _messages(_lint(root), "LG9"))

    def test_owner_in_shell_variable_is_not_cross_repo(self) -> None:
        variable_run = RUNNER.replace(
            "gh workflow run x.yml -R other/repo",
            "gh api repos/$OWNER/repo/dispatches -X POST",
        )
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            (folder / "runner.yml").write_text(variable_run, encoding="utf-8")
            _write_manifest(root, {"workflows": {"runner.yml": {"emits": []}}})
            self.assertNotIn("cross-repo dispatch", _messages(_lint(root), "LG9"))

    def test_undeclared_dispatch_is_lg9(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("cycle", Path(tmp))
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            data["workflows"]["ping.yml"]["emits"] = []
            _write_manifest(root, data)
            self.assertIn("undeclared dispatch pong.yml", _messages(_lint(root), "LG9"))

    def test_writer_without_manifest_entry_is_lg9(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("demo-factory", Path(tmp))
            data = json.loads((root / ".github/factory/loop-graph.json").read_text())
            del data["workflows"]["factory-stage.lock.yml"]
            _write_manifest(root, data)
            self.assertIn("writer has no manifest entry", _messages(_lint(root), "LG9"))


class GhAwTests(unittest.TestCase):
    """LG10: gh aw sources and locks."""

    def test_demo_factory_reports_lg8_and_lg10(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy("demo-factory", Path(tmp))
            findings = _lint(root)
            self.assertTrue(_messages(findings, "LG8"))
            lg10_files = {finding.file for finding in findings if finding.rule == "LG10"}
            self.assertIn("factory-stage.md", lg10_files)
            self.assertIn("factory-stage.lock.yml", lg10_files)

    def test_gh_aw_source_needs_staged_safe_outputs_and_credit_cap(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            source = """\
            ---
            name: stage
            on:
              workflow_dispatch: {}
            safe-outputs:
              add-comment: {}
            ---
            Body.
            """
            (folder / "stage.md").write_text(textwrap.dedent(source), encoding="utf-8")
            messages = _messages(_lint(root), "LG10")
            self.assertIn("safe-outputs not staged: true", messages)
            self.assertIn("no max-ai-credits", messages)

    def test_gh_aw_non_dispatch_trigger_is_lg10(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            source = """\
            ---
            name: stage
            on:
              issues:
                types: [opened]
            ---
            Body.
            """
            (folder / "stage.md").write_text(textwrap.dedent(source), encoding="utf-8")
            self.assertIn("trigger issues is not workflow_dispatch", _messages(_lint(root), "LG10"))

    def test_gh_aw_on_map_forbidden_keys_is_lg10(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            folder = root / ".github" / "workflows"
            folder.mkdir(parents=True)
            source = """\
            ---
            name: stage
            on:
              workflow_dispatch: null
              reaction: eyes
            ---
            Body.
            """
            (folder / "stage.md").write_text(textwrap.dedent(source), encoding="utf-8")
            self.assertIn("on: map has reaction", _messages(_lint(root), "LG10"))


if __name__ == "__main__":
    unittest.main()
