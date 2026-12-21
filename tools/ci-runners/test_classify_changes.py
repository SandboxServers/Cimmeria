"""Unit tests for classify_changes.py: the changes job's file classifier and its merge-group diff base."""
import contextlib
import io
from pathlib import Path
import sys
import tempfile
import types
import unittest

sys.path.insert(0, str(Path(__file__).parent))

import classify_changes  # noqa: E402

CLASSIFY_CAP = 300


def fake_gh(stdout, returncode=0):
    """A stand-in for subprocess.run that records each gh argv and returns one fixed result."""
    calls = []

    def run(argv, **kwargs):
        calls.append(argv)
        return types.SimpleNamespace(returncode=returncode, stdout=stdout, stderr="")

    return run, calls


def run_main(env, run):
    """Run main() against a temporary GITHUB_OUTPUT; return (status, outputs, log)."""
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "github-output.txt"
        env = {**env, "GITHUB_OUTPUT": str(out)}
        with contextlib.redirect_stdout(io.StringIO()) as log:
            status = classify_changes.main(env=env, run=run)
        return status, out.read_text(encoding="utf-8"), log.getvalue()


class ClassifyTable(unittest.TestCase):
    def test_rows(self):
        rows = [
            (["README.md"], False, False),
            ([".claude/agents/x.md", ".claude/settings.json"], False, False),
            (["docs/a/b.png", "docs/c.svg"], False, False),
            (["img.png"], True, False),
            (["docs/protocol/cell-dispatch-table.md"], True, False),
            (["docs/analysis/class-start-v6/weapon-requirement-audit.md"], True, False),
            (["tools/token-profile/README.md"], True, False),
            (["docs/analysis/npc-combat-master/registry/roster-owners.md"], False, True),
            (["docs/analysis/npc-combat-master/completion-matrix-a.md"], False, True),
            (["docs/analysis/npc-combat-master/npc/x.md"], False, False),
            (["README.md", "tools/x.py"], True, False),
            ([".github/workflows/test.yml"], True, False),
            (["crates/a/src/lib.rs"], True, False),
            (["docs/analysis/npc-combat-master/registry/roster-owners.md", "crates/a/src/lib.rs"], True, False),
            (["docs/analysis/npc-combat-master/registry/roster-owners.md", "README.md"], False, True),
            (["docs/analysis/npc-combat-master/registry/data.csv"], True, False),
            (["docs/analysis/npc-combat-master/registry/sub/x.md"], False, False),
        ]
        for files, code, py_only in rows:
            with self.subTest(files=files):
                decision = classify_changes.classify(files, CLASSIFY_CAP)
                self.assertEqual((decision.code, decision.py_only), (code, py_only))

    def test_empty_and_missing_lists_run_everything(self):
        for files in [[], None]:
            with self.subTest(files=files):
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).code)
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).contracts)

    def test_cap_runs_everything(self):
        at_cap = [f"docs/x{i}.md" for i in range(300)]
        below_cap = at_cap[:299]
        self.assertTrue(classify_changes.classify(at_cap, 300).code)
        self.assertTrue(classify_changes.classify(at_cap, 300).contracts)
        self.assertFalse(classify_changes.classify(below_cap, 300).code)

    def test_registry_markdown_is_not_always_code(self):
        # Revert proof: the registry pattern back in ALWAYS_CODE fails here, even though
        # PY_ONLY would still answer the registry rows above.
        registry = "docs/analysis/npc-combat-master/registry/roster-owners.md"
        self.assertFalse(any(p.search(registry) for p in classify_changes.ALWAYS_CODE))

    def test_roster_inputs_run_the_contracts(self):
        # Revert proof (CI-11): without CONTRACT_INPUTS, a seed-only PR answers contracts=false,
        # and the PR run never reaches the npc-roster check (the workflow runs it only with full-ci).
        inputs = [
            ["db/resources/Entities/Seed/entity_templates.sql"],
            ["db/resources/Worlds/Seed/spawnlist.sql"],
            ["tools/npc-roster/coverage_check.py"],
            ["docs/analysis/npc-combat-master/registry/roster-owners.md"],
            ["db/resources/Entities/Seed/entity_templates.sql", "README.md"],
            ["docs/analysis/npc-combat-master/registry/roster-owners.md", "crates/a/src/lib.rs"],
        ]
        for files in inputs:
            with self.subTest(files=files):
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).contracts)

    def test_docs_and_unrelated_code_do_not_run_the_contracts(self):
        for files in [
            ["README.md"],
            ["crates/a/src/lib.rs"],
            ["docs/analysis/npc-combat-master/x/y.md"],
            ["docs/analysis/npc-combat-master/audit/jaffa.md"],
            ["docs/analysis/npc-combat-master/npc/x.md"],
            ["db/resources/Entities/Other/a.sql"],
            ["README.md", "crates/a/src/lib.rs"],
        ]:
            with self.subTest(files=files):
                self.assertFalse(classify_changes.classify(files, CLASSIFY_CAP).contracts)

    def test_factory_inputs_run_the_factory_job(self):
        # Revert proof (FR-38): without FACTORY_INPUTS, a factory-only change answers
        # factory=false and the factory job in test.yml never runs.
        for files in [
            ["factory/lib/x.mjs"],
            ["plugins/cimmeria-factory/agents/triage.md"],
            ["package.json"],
            ["package-lock.json"],
            [".nvmrc"],
            [".gitattributes"],
            [".github/workflows/test.yml"],
            ["README.md", "factory/cimmeria/lifecycle.mjs"],
        ]:
            with self.subTest(files=files):
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).factory)

    def test_other_changes_do_not_run_the_factory_job(self):
        for files in [["docs/a.md"], ["crates/a/src/lib.rs"], ["README.md", ".claude/x.md"]]:
            with self.subTest(files=files):
                self.assertFalse(classify_changes.classify(files, CLASSIFY_CAP).factory)

    def test_doubt_runs_the_factory_job(self):
        at_cap = [f"docs/x{i}.md" for i in range(300)]
        for files in [None, [], at_cap]:
            with self.subTest(files=files):
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).factory)

    def test_factory_only_changes_skip_the_rust_jobs(self):
        # Revert proof (D-CI-T): without FACTORY_ONLY, every case below answers code=true.
        for files in [
            ["factory/lib/x.mjs"],
            ["plugins/cimmeria-factory/agents/triage.md"],
            ["package.json"],
            ["package-lock.json"],
            [".nvmrc"],
            [".github/workflows/factory-claim.yml"],
            [".github/workflows/cimmeria-factory.yml"],
            ["factory/x.mjs", "README.md"],
            ["factory/x.mjs", ".claude/agents/ops.md"],
        ]:
            with self.subTest(files=files):
                decision = classify_changes.classify(files, CLASSIFY_CAP)
                self.assertEqual((decision.code, decision.py_only), (False, False))
                self.assertEqual((decision.factory, decision.contracts), (True, True))

    def test_factory_lookalikes_stay_code(self):
        # Revert proof (D-CI-T): widening FACTORY_ONLY, for example to all of .github/workflows/,
        # makes test.yml and the other lookalikes answer code=false, and this test fails.
        for files in [
            [".gitattributes"],
            [".github/workflows/test.yml"],
            [".github/workflows/pr-container.yml"],
            ["frontend/package.json"],
            ["crates/launcher/desktop/frontend/package.json"],
            ["factory/x.mjs", "crates/server/src/lib.rs"],
            ["factory/x.mjs", "docs/protocol/x.md"],
            [".github/workflows/factory-claim.yml/x"],
        ]:
            with self.subTest(files=files):
                self.assertTrue(classify_changes.classify(files, CLASSIFY_CAP).code)

    def test_compare_path_uses_the_branch_not_the_ref(self):
        self.assertEqual(
            classify_changes.compare_path("o/r", "refs/heads/main", "abc"),
            "repos/o/r/compare/main...abc",
        )


class ChangesJobMain(unittest.TestCase):
    def test_merge_group_diffs_against_main(self):
        # Revert proof: a script that diffs against the previous entry's head (base_sha)
        # answers "docs/x.md" here and this test fails.
        calls = []

        def run(argv, **kwargs):
            calls.append(argv)
            stdout = "crates/a/src/lib.rs\n" if "compare/main..." in argv[2] else "docs/x.md\n"
            return types.SimpleNamespace(returncode=0, stdout=stdout, stderr="")

        env = {"EVENT": "merge_group", "REPO": "o/r", "BASE_REF": "refs/heads/main", "HEAD": "h2"}
        status, outputs, _ = run_main(env, run)
        self.assertEqual(status, 0)
        self.assertIn("code=true", outputs.splitlines())
        self.assertEqual(calls[0][2], "repos/o/r/compare/main...h2")

    def test_main_writes_the_factory_output(self):
        # Revert proof (FR-38): without the factory= line, the changes job never exposes the
        # output that gates the factory job.
        run, _ = fake_gh("factory/lib/x.mjs\n")
        status, outputs, _ = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertEqual(status, 0)
        self.assertIn("factory=true", outputs.splitlines())
        run, _ = fake_gh("docs/x.md\n")
        _, outputs, _ = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertIn("factory=false", outputs.splitlines())

    def test_pull_request_uses_the_paginated_files_api(self):
        run, calls = fake_gh("docs/x.md\n")
        status, outputs, _ = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertEqual(status, 0)
        self.assertIn("code=false", outputs.splitlines())
        self.assertIn("py_only=false", outputs.splitlines())
        self.assertIn("--paginate", calls[0])
        self.assertIn("repos/o/r/pulls/7/files", calls[0])

    def test_rename_out_of_factory_requires_factory_tests(self):
        # Revert proof (FR-38.2): with --jq ".[].filename" a PR whose only entry is a rename
        # from factory/x.mjs to docs/x.mjs answers factory=false, and this test fails: the
        # new filter prints the previous name too, so the fake gh stands in for that output.
        run, calls = fake_gh("docs/x.mjs\nfactory/x.mjs\n")
        status, outputs, _ = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertEqual(status, 0)
        self.assertIn("factory=true", outputs.splitlines())
        self.assertIn(".[] | .filename, (.previous_filename // empty)", calls[0])

    def test_rename_out_of_factory_requires_factory_tests_on_merge_group(self):
        # Revert proof (FR-38.2): the merge-group compare filter must name both files too.
        run, calls = fake_gh("docs/x.mjs\nfactory/x.mjs\n")
        env = {"EVENT": "merge_group", "REPO": "o/r", "BASE_REF": "refs/heads/main", "HEAD": "h2"}
        status, outputs, _ = run_main(env, run)
        self.assertEqual(status, 0)
        self.assertIn("factory=true", outputs.splitlines())
        self.assertIn(".files[] | .filename, (.previous_filename // empty)", calls[0])

    def test_main_reports_factory_only_on_merge_group(self):
        # Revert proof (D-CI-T): without FACTORY_ONLY the merge group answers code=true here.
        run, _ = fake_gh("factory/lib/x.mjs\npackage.json\n")
        env = {"EVENT": "merge_group", "REPO": "o/r", "BASE_REF": "refs/heads/main", "HEAD": "h2"}
        status, outputs, _ = run_main(env, run)
        self.assertEqual(status, 0)
        self.assertIn("code=false", outputs.splitlines())
        self.assertIn("factory=true", outputs.splitlines())
        self.assertIn("contracts=true", outputs.splitlines())

    def test_registry_only_pull_request_writes_py_only(self):
        # Revert proof: the pre-CI-02 classifier (registry in ALWAYS_CODE, no PY_ONLY) answers code=true here.
        run, _ = fake_gh("docs/analysis/npc-combat-master/registry/roster-owners.md\n")
        status, outputs, log = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertEqual(status, 0)
        self.assertIn("code=false", outputs.splitlines())
        self.assertIn("py_only=true", outputs.splitlines())
        self.assertIn("py_only=true", log)

    def test_roster_seed_pull_request_writes_contracts(self):
        # Revert proof (CI-11): the pre-CI-11 output set has no contracts line, so the job never runs.
        run, _ = fake_gh("db/resources/Entities/Seed/entity_templates.sql\n")
        status, outputs, log = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertEqual(status, 0)
        self.assertIn("code=true", outputs.splitlines())
        self.assertIn("contracts=true", outputs.splitlines())
        self.assertIn("contracts=true", log)

    def test_gh_failure_runs_everything(self):
        run, _ = fake_gh("docs/x.md\n", returncode=1)
        _, outputs, _ = run_main({"EVENT": "pull_request", "REPO": "o/r", "PR": "7"}, run)
        self.assertIn("code=true", outputs.splitlines())
        self.assertIn("contracts=true", outputs.splitlines())

    def test_schedule_runs_everything_without_gh(self):
        run, calls = fake_gh("docs/x.md\n")
        _, outputs, log = run_main({"EVENT": "schedule", "REPO": "o/r"}, run)
        self.assertIn("code=true", outputs.splitlines())
        self.assertIn("contracts=true", outputs.splitlines())
        self.assertEqual(calls, [])
        self.assertIn("event=schedule", log)

    def test_merge_group_without_base_ref_runs_everything(self):
        run, calls = fake_gh("docs/x.md\n")
        _, outputs, _ = run_main({"EVENT": "merge_group", "REPO": "o/r", "HEAD": "h2"}, run)
        self.assertIn("code=true", outputs.splitlines())
        self.assertIn("contracts=true", outputs.splitlines())
        self.assertEqual(calls, [])


if __name__ == "__main__":
    unittest.main()
