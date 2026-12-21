import contextlib
import io
from pathlib import Path
import tempfile
import unittest

import yaml

import hakari_patch

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/dependabot-hakari.yml"


def diff_of(*paths):
    return "".join(
        f"diff --git a/{p} b/{p}\n--- a/{p}\n+++ b/{p}\n@@ -1 +1 @@\n-x\n+y\n" for p in paths
    )


def run_script(job):
    return "\n".join(step.get("run", "") for step in job["steps"])


class HakariPatchTests(unittest.TestCase):
    def test_manifests_lock_and_workspace_hack_are_allowed(self):
        text = diff_of("Cargo.lock", "crates/workspace-hack/Cargo.toml", "crates/server/Cargo.toml")
        self.assertEqual(
            hakari_patch.patch_paths(text),
            ["Cargo.lock", "crates/workspace-hack/Cargo.toml", "crates/server/Cargo.toml"],
        )
        self.assertEqual(hakari_patch.refused(text), [])

    def test_source_file_is_refused_and_named(self):
        text = diff_of("crates/server/Cargo.toml", "crates/server/src/lib.rs")
        self.assertEqual(hakari_patch.refused(text), ["crates/server/src/lib.rs"])

    def test_workflow_file_is_refused(self):
        self.assertEqual(
            hakari_patch.refused(diff_of(".github/workflows/test.yml")),
            [".github/workflows/test.yml"],
        )

    def test_binary_patch_is_refused(self):
        text = diff_of("Cargo.lock") + "GIT binary patch\nliteral 0\n"
        self.assertIn("GIT binary patch", hakari_patch.refused(text))

    def test_rename_is_refused(self):
        text = (
            "diff --git a/Cargo.toml b/crates/x/Cargo.toml\n"
            "similarity index 100%\n"
            "rename from Cargo.toml\n"
            "rename to crates/x/Cargo.toml\n"
        )
        self.assertIn("rename from", hakari_patch.refused(text))

    def test_quoted_header_is_refused(self):
        q = chr(34)
        text = f"diff --git {q}a/crates/server/src/\\303\\251.rs{q} {q}b/crates/server/src/\\303\\251.rs{q}\n"
        self.assertEqual(hakari_patch.refused(text), ["unparseable diff header"])

    def test_empty_patch_is_allowed(self):
        self.assertEqual(hakari_patch.refused(""), [])

    def test_check_cli_exit_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "bad.patch"
            good = Path(tmp) / "good.patch"
            bad.write_text(diff_of("crates/server/src/lib.rs"), encoding="utf-8")
            good.write_text(diff_of("Cargo.lock"), encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(hakari_patch.main(["check", str(bad)]), 1)
            self.assertIn("::error::hakari patch refused: crates/server/src/lib.rs", out.getvalue())
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(hakari_patch.main(["check", str(good)]), 0)


class DependabotHakariWorkflowPolicy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = WORKFLOW.read_text(encoding="utf-8")
        cls.wf = yaml.safe_load(cls.text)
        cls.jobs = cls.wf["jobs"]

    def test_only_trigger_is_pull_request(self):
        triggers = self.wf.get("on", self.wf.get(True))
        self.assertEqual(list(triggers), ["pull_request"])

    def test_top_level_permissions_are_empty(self):
        self.assertEqual(self.wf["permissions"], {})

    def test_diff_job_is_read_only_and_does_not_persist_credentials(self):
        diff = self.jobs["diff"]
        self.assertEqual(diff["permissions"], {"contents": "read"})
        checkouts = [s for s in diff["steps"] if s.get("uses", "").startswith("actions/checkout")]
        self.assertTrue(checkouts)
        for step in checkouts:
            self.assertIs(step["with"]["persist-credentials"], False)

    def test_push_job_has_write_scopes_and_needs_diff(self):
        push = self.jobs["push"]
        self.assertEqual(push["permissions"], {"contents": "write", "actions": "write"})
        self.assertIn(push["needs"], ("diff", ["diff"]))

    def test_diff_job_selects_only_dependabot_cargo_prs(self):
        condition = self.jobs["diff"]["if"]
        self.assertIn("dependabot[bot]", condition)
        self.assertIn("dependabot/cargo/", condition)

    def test_push_checks_the_patch_before_applying_it(self):
        script = run_script(self.jobs["push"])
        self.assertIn("hakari_patch.py check", script)
        self.assertLess(script.index("hakari_patch.py check"), script.index("git apply"))

    def test_push_dispatches_test_workflow_on_the_branch(self):
        script = run_script(self.jobs["push"])
        self.assertIn('gh workflow run test.yml --ref "$HEAD_REF"', script)
        self.assertLess(script.index("git push"), script.index("gh workflow run"))

    def test_no_secrets_continue_on_error_or_pull_request_target(self):
        self.assertNotIn("secrets.", self.text)
        self.assertNotIn("continue-on-error", self.text)
        self.assertNotIn("pull_request_target", self.text)


if __name__ == "__main__":
    unittest.main()
