"""The loop lint on the real repository: a clean tree, the EF-39 guards and the manifest coverage."""

from __future__ import annotations

import argparse
import contextlib
import io
import shutil
import tempfile
import unittest
from pathlib import Path

import loop_graph as lg
import loopguard

REPO = Path(__file__).resolve().parents[2]
STEP3_GUARD = " && github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- factory:')"
ROUTE_TERM = "startsWith(github.head_ref || github.ref_name, 'factory/') || "


def _copy_repo_gate(dest: Path) -> Path:
    """Copy .github/workflows and .github/factory under dest and return dest."""
    shutil.copytree(REPO / ".github" / "workflows", dest / ".github" / "workflows")
    shutil.copytree(REPO / ".github" / "factory", dest / ".github" / "factory")
    return dest


def _lint(root: Path) -> tuple[int, list[str]]:
    """Run the loop lint on root and return its exit code and output lines."""
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = loopguard.run(argparse.Namespace(root=str(root)), None, None)
    return code, out.getvalue().splitlines()


class RepoGateTests(unittest.TestCase):
    def test_real_repo_is_clean(self) -> None:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = loopguard.run(argparse.Namespace(root=str(REPO)), None, None)
        self.assertEqual(code, 0, out.getvalue())
        self.assertIn("status=ok findings=0", out.getvalue().splitlines())

    def test_step3_guard_is_load_bearing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy_repo_gate(Path(tmp))
            path = root / ".github" / "workflows" / "release-on-comment.yml"
            text = path.read_text(encoding="utf-8")
            self.assertEqual(text.count(STEP3_GUARD), 1)
            path.write_text(text.replace(STEP3_GUARD, ""), encoding="utf-8")
            code, lines = _lint(root)
            self.assertEqual(code, 1)
            self.assertTrue(
                any(line.startswith("LG5 release-on-comment.yml:dispatch") for line in lines),
                lines,
            )

    def test_every_app_or_deploy_key_workflow_has_a_manifest_entry(self) -> None:
        workflows, _ = lg.load_dir(REPO)
        manifest = lg.load_manifest(REPO)
        missing = [
            wf.file
            for wf in workflows
            if any(job.identity in ("app", "deploy-key") for job in wf.jobs)
            and wf.file not in manifest.workflows
        ]
        self.assertEqual(missing, [])

    def test_factory_head_route_is_load_bearing(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = _copy_repo_gate(Path(tmp))
            path = root / ".github" / "workflows" / "test.yml"
            text = path.read_text(encoding="utf-8")
            self.assertIn(ROUTE_TERM, text)
            path.write_text(text.replace(ROUTE_TERM, "", 1), encoding="utf-8")
            code, lines = _lint(root)
            self.assertEqual(code, 1)
            self.assertIn("LG15 test.yml:changes colo runner without the factory-head route", lines)


if __name__ == "__main__":
    unittest.main()
