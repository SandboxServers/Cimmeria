"""Tests for status_export.py: the system list, the "defined" state, the
"implemented", "tested" and "released" states, and the CLI golden (on temp git repos)."""

from __future__ import annotations

import contextlib
import io
import json
import os
import pathlib
import shutil
import stat
import subprocess
import tempfile
import unittest
from unittest import mock

import status_export as se


def _remove_tree(path: str) -> None:
    """rmtree that clears read-only git object files first (Windows)."""

    def retry(func, target, _exc):
        os.chmod(target, stat.S_IWRITE)
        func(target)

    shutil.rmtree(path, onerror=retry)


def _make_repo(test: unittest.TestCase, files: dict[str, str]) -> pathlib.Path:
    """Create a temp git repo with `files` (relative path -> text), all tracked by `git add`."""
    root = pathlib.Path(tempfile.mkdtemp())
    test.addCleanup(_remove_tree, str(root))
    subprocess.run(["git", "-C", str(root), "init", "-q"], check=True, capture_output=True)
    for rel, text in files.items():
        path = root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    subprocess.run(["git", "-C", str(root), "add", "-A"], check=True, capture_output=True)
    return root


def _git_run(repo: pathlib.Path, *args: str) -> None:
    """Run git in `repo` with a fixed identity and no signing, so commits work anywhere."""
    cmd = ["git", "-C", str(repo), "-c", "user.name=test", "-c", "user.email=test@example.invalid",
           "-c", "commit.gpgsign=false", *args]
    subprocess.run(cmd, check=True, capture_output=True)


def _commit_all(repo: pathlib.Path, files: dict[str, str], message: str) -> None:
    """Write `files` into `repo`, stage everything and commit."""
    for rel, text in files.items():
        path = repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
    _git_run(repo, "add", "-A")
    _git_run(repo, "commit", "-q", "-m", message)


class ImplementedTest(unittest.TestCase):
    def setUp(self):
        self.repo = _make_repo(self, {
            "crates/alpha/src/lib.rs": "pub fn handle_login() {}\n",
            "tools/helper.rs": "fn handle_logout() {}\n",
            "docs/notes.md": "no code here\n",
        })

    def test_implemented_yes(self):
        entry = {"paths": ["crates/alpha"], "methods": ["Alpha.handle_login"]}
        state, evidence = se.implemented_state(entry, self.repo)
        self.assertEqual(state, se.YES)
        self.assertEqual(evidence, ["crates/alpha/src/lib.rs"])

    def test_implemented_no_when_method_missing_or_outside_crates(self):
        # handle_logout exists only under tools/, outside the crates/ search scope.
        entry = {"paths": ["crates/alpha"], "methods": ["Alpha.handle_login", "handle_logout"]}
        self.assertEqual(se.implemented_state(entry, self.repo)[0], se.NO)

    def test_implemented_no_when_path_has_no_rs_files(self):
        entry = {"paths": ["docs"], "methods": []}
        self.assertEqual(se.implemented_state(entry, self.repo)[0], se.NO)

    def test_implemented_unknown_without_paths_or_methods(self):
        self.assertEqual(se.implemented_state({"paths": [], "methods": []}, self.repo), (se.UNKNOWN, []))

    def test_implemented_matches_whole_word_only(self):
        # Only handle_login_x is in source; listing handle_login must not match it as a substring.
        repo = _make_repo(self, {"crates/alpha/src/lib.rs": "pub fn handle_login_x() {}\n"})
        entry = {"paths": ["crates/alpha"], "methods": ["Alpha.handle_login"]}
        self.assertEqual(se.implemented_state(entry, repo), (se.NO, ["crates/alpha/src/lib.rs"]))


class TestedTest(unittest.TestCase):
    def setUp(self):
        self.repo = _make_repo(self, {
            "crates/alpha/src/lib.rs": (
                "#[test]\nfn check_login() {}\n"
                "fn plain_helper() {}\n"
                "#[tokio::test]\nasync fn check_async() {}\n"
            ),
            "crates/alpha/tests/flow.rs": "fn check_flow() {}\n",
        })

    def test_tested_yes_for_test_attributes_and_tests_folder(self):
        state, evidence = se.tested_state({"tests": ["check_login", "check_async"]}, self.repo)
        self.assertEqual(state, se.YES)
        self.assertEqual(evidence, ["crates/alpha/src/lib.rs"])
        self.assertEqual(se.tested_state({"tests": ["check_flow"]}, self.repo)[0], se.YES)

    def test_tested_no_for_plain_fn(self):
        # plain_helper has no #[test] attribute and is not under tests/.
        self.assertEqual(se.tested_state({"tests": ["plain_helper"]}, self.repo), (se.NO, []))

    def test_tested_unknown_without_tests(self):
        self.assertEqual(se.tested_state({"tests": []}, self.repo), (se.UNKNOWN, []))


class SystemsTest(unittest.TestCase):
    def test_systems_match_gap_rows(self):
        gap_names = se.load_gap_systems()
        system_names = [entry["name"] for entry in se.load_systems()]
        self.assertEqual(len(gap_names), len(set(gap_names)))
        self.assertEqual(len(system_names), len(set(system_names)), "duplicate [[system]] name")
        self.assertEqual(set(system_names), set(gap_names), "systems.toml and gap-analysis.md differ")


class DefinedTest(unittest.TestCase):
    def setUp(self):
        self.protocol = se.load_protocol()

    def test_defined_unknown_without_methods(self):
        self.assertEqual(se.defined_state([], self.protocol), se.UNKNOWN)

    def test_defined_no_when_method_missing(self):
        self.assertEqual(se.defined_state(["logOn", "noSuchMessage"], self.protocol), se.NO)

    def test_defined_yes(self):
        self.assertEqual(se.defined_state(["logOn", "onLogOn", "onGreet"], self.protocol), se.YES)

    def test_dotted_entry_joins_to_its_class_only(self):
        # greet is a cell method of Alpha; Beta has no greet, so the qualified form must fail there.
        self.assertEqual(se.defined_state(["Alpha.greet", "Alpha.onAlphaReady"], self.protocol), se.YES)
        self.assertEqual(se.defined_state(["Beta.greet"], self.protocol), se.NO)
        self.assertEqual(se.defined_state(["Gamma.greet"], self.protocol), se.NO)

    def test_defined_unknown_without_protocol(self):
        self.assertEqual(se.defined_state(["logOn"], None), se.UNKNOWN)


class ReleasedTest(unittest.TestCase):
    def test_released_yes_when_tagged(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "v1.0")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.YES, ["v1.0"]))

    def test_released_no_after_tag(self):
        # The newest commit touching the system is HEAD, after v1.0, so it is not released.
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "v1.0")
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\npub fn handle_logout() {}\n"},
                    "alpha change")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.NO, []))

    def test_released_unknown_without_paths(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "v1.0")
        self.assertEqual(se.released_state({"paths": []}, repo), (se.UNKNOWN, []))

    def test_released_unknown_without_any_tag(self):
        # CI checks out without tags: a commit with no tag at all is unknown, not "no".
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.UNKNOWN, []))

    def test_released_unknown_with_only_non_v_tag(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "rc1")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.UNKNOWN, []))

    def test_released_ignores_non_v_tag_next_to_v_tag(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "rc1")
        _git_run(repo, "tag", "v1.0")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.YES, ["v1.0"]))

    def test_released_unknown_when_no_commit_touches_paths(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "v1.0")
        self.assertEqual(se.released_state({"paths": ["crates/beta"]}, repo), (se.UNKNOWN, []))

    def test_released_evidence_sorted_for_two_v_tags(self):
        repo = _make_repo(self, {})
        _commit_all(repo, {"crates/alpha/src/lib.rs": "pub fn handle_login() {}\n"}, "alpha")
        _git_run(repo, "tag", "v1.1")
        _git_run(repo, "tag", "v1.0")
        self.assertEqual(se.released_state({"paths": ["crates/alpha"]}, repo), (se.YES, ["v1.0", "v1.1"]))


GOLDEN = pathlib.Path(__file__).resolve().parent / "testdata" / "golden.json"


def _golden_fixture(test: unittest.TestCase) -> tuple[pathlib.Path, list[dict]]:
    """A temp repo with one system released at v1.0 and one changed after it, and their systems rows."""
    repo = _make_repo(test, {})
    _commit_all(repo, {
        "crates/alpha/src/lib.rs": "pub fn handle_login() {}\n",
        "crates/beta/src/lib.rs": "pub fn beta() {}\n",
    }, "initial")
    _git_run(repo, "tag", "v1.0")
    _commit_all(repo, {"crates/beta/src/lib.rs": "pub fn beta() {}\npub fn gamma() {}\n"}, "beta change")
    systems = [
        {"name": "Beta System", "methods": ["logOn"], "paths": ["crates/beta"], "tests": []},
        {"name": "Alpha System", "methods": ["Alpha.greet"], "paths": ["crates/alpha"], "tests": ["handle_login"]},
        {"name": "Gamma System", "methods": [], "paths": [], "tests": []},
    ]
    return repo, systems


class GoldenTest(unittest.TestCase):
    def test_golden_output(self):
        repo, systems = _golden_fixture(self)
        statuses = se.export_status(systems, se.load_protocol(), repo)
        self.assertEqual(se.render_json(statuses), GOLDEN.read_bytes())


class MainTest(unittest.TestCase):
    """The CLI stops with exit 1 when systems.toml and the gap matrix differ, and fills defined evidence."""

    def _run_main(self, systems: list[dict], gap_names: list[str]) -> tuple[int, str, pathlib.Path]:
        out_dir = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(_remove_tree, str(out_dir))
        target = out_dir / "status.json"
        err = io.StringIO()
        with mock.patch.object(se, "load_systems", return_value=systems), \
                mock.patch.object(se, "load_gap_systems", return_value=gap_names), \
                contextlib.redirect_stderr(err):
            code = se.main(["--protocol", str(se.PROTOCOL_JSON), "--out", str(target)])
        return code, err.getvalue(), target

    def test_fake_system_fails_with_warning_and_writes_nothing(self):
        fake = [{"name": "Fake System", "methods": [], "paths": [], "tests": []}]
        code, err, target = self._run_main(fake, ["Real System"])
        self.assertEqual(code, 1)
        self.assertIn("Fake System", err)
        self.assertIn("Real System", err)
        self.assertFalse(target.exists())

    def test_matching_names_write_defined_evidence(self):
        system = [{"name": "Fake System", "methods": ["logOn", "noSuchMessage"], "paths": [], "tests": []}]
        code, err, target = self._run_main(system, ["Fake System"])
        self.assertEqual(code, 0)
        self.assertEqual(err, "")
        status = json.loads(target.read_text(encoding="utf-8"))[0]
        self.assertEqual(status["states"]["defined"], se.NO)
        self.assertEqual(status["evidence"]["defined"], ["noSuchMessage"])


WORKFLOW = se.ROOT / ".github" / "workflows" / "test.yml"


class WorkflowWiringTest(unittest.TestCase):
    """CI runs this suite (discover step) and the export after the protocol export.

    Text checks, not a YAML parse: the contracts job's python3 has no PyYAML.
    Removing either step from test.yml fails here."""

    def setUp(self):
        self.text = WORKFLOW.read_text(encoding="utf-8")

    def test_discover_step_runs_this_suite(self):
        self.assertIn('discover -s tools/status-export -p "test_*.py"', self.text)

    def test_export_step_follows_protocol_export_and_uploads(self):
        export = "status_export.py --protocol target/protocol-export/protocol.json --out target/status.json"
        protocol = "--bin protocol-export -- --out target/protocol-export"
        self.assertIn(export, self.text)
        self.assertIn("uses: actions/upload-artifact@v7\n        with:\n          name: status-export\n", self.text)
        self.assertLess(self.text.index(protocol), self.text.index(export))
        self.assertLess(self.text.index(export), self.text.index("path: target/status.json"))


if __name__ == "__main__":
    unittest.main()
