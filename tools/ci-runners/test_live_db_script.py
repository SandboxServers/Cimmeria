"""Dry-run checks for tools/test-live-db.sh's CI flags; the bash cases run in CI (Linux) and skip on Windows."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "tools/test-live-db.sh"
BASH = None if sys.platform == "win32" else shutil.which("bash")


def dry_run(*args, **extra_env):
    env = {k: v for k, v in os.environ.items() if k not in ("DATABASE_URL", "WORKSPACE_EXCLUDES")}
    env.update(extra_env)
    return subprocess.run([BASH, str(SCRIPT), "--dry-run", *args], capture_output=True, text=True, env=env, cwd=ROOT)


class LiveDbScript(unittest.TestCase):
    def test_ci_live_step_passes_db_only(self):
        # Runs everywhere (no bash needed): the CI live step must pass --db-only.
        workflow = (ROOT / ".github/workflows/test.yml").read_text()
        self.assertIn("bash tools/test-live-db.sh --db-only", workflow)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_db_only_adds_the_live_db_filter(self):
        result = dry_run("--db-only")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--profile=ci-live-db", result.stdout)
        self.assertIn("--lib", result.stdout)
        self.assertIn("-E test(~live_db)", result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_default_run_has_no_filter(self):
        result = dry_run()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("test(~live_db)", result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_build_only_ignores_db_only(self):
        result = dry_run("--db-only", "--build-only")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--no-run", result.stdout)
        self.assertNotIn("test(~live_db)", result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_db_only_refuses_wireclient(self):
        result = dry_run("--db-only", "--wireclient")
        self.assertEqual(result.returncode, 2)


if __name__ == "__main__":
    unittest.main()
