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


def live_db_crates():
    # The crate names in the script's LIVE_DB_CRATES=( ... ) block, one per line.
    lines = SCRIPT.read_text().splitlines()
    start = lines.index("LIVE_DB_CRATES=(") + 1
    end = lines.index(")", start)
    return [line.strip() for line in lines[start:end] if line.strip() and not line.strip().startswith("#")]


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

    def test_ci_live_steps_reuse_the_workspace_build(self):
        # Runs everywhere (no bash needed): both CI live steps select the workspace build's set.
        workflow = (ROOT / ".github/workflows/test.yml").read_text()
        self.assertIn("test-live-db.sh --build-only --workspace-build", workflow)
        self.assertIn("test-live-db.sh --db-only --workspace-build", workflow)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_workspace_build_selects_every_live_crate_by_filter(self):
        result = dry_run("--db-only", "--workspace-build", WORKSPACE_EXCLUDES="--exclude cimmeria-app")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--workspace --exclude cimmeria-app", result.stdout)
        self.assertIn("kind(lib) & (", result.stdout)
        self.assertIn("& test(~live_db)", result.stdout)
        self.assertNotIn(" -p cimmeria-", result.stdout)
        self.assertNotIn("--lib", result.stdout)
        for crate in live_db_crates():
            self.assertIn(f"package(={crate})", result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_workspace_build_needs_the_excludes(self):
        result = dry_run("--db-only", "--workspace-build")
        self.assertEqual(result.returncode, 2)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_workspace_build_refuses_wireclient_and_llvm_cov(self):
        excludes = {"WORKSPACE_EXCLUDES": "--exclude cimmeria-app"}
        self.assertEqual(dry_run("--workspace-build", "--wireclient", **excludes).returncode, 2)
        self.assertEqual(dry_run("--workspace-build", "--llvm-cov", **excludes).returncode, 2)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_workspace_build_only_adds_no_filter(self):
        result = dry_run("--build-only", "--workspace-build", WORKSPACE_EXCLUDES="--exclude cimmeria-app")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("--no-run", result.stdout)
        self.assertIn("--workspace", result.stdout)
        self.assertNotIn(" -E ", result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_crate_builds_only_the_named_crates(self):
        result = dry_run("--db-only", "--skip-slow", "--crate", "cimmeria-names", "--crate", "cimmeria-auth", "some_test")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("-p cimmeria-names -p cimmeria-auth --lib", result.stdout)
        self.assertEqual(result.stdout.count(" -p "), 2)
        self.assertIn("test(~live_db)", result.stdout)
        self.assertTrue(result.stdout.rstrip().endswith("some_test"), result.stdout)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_crate_refuses_a_name_outside_the_list(self):
        self.assertEqual(dry_run("--crate", "cimmeria-defs").returncode, 2)
        self.assertEqual(dry_run("--crate").returncode, 2)

    @unittest.skipUnless(BASH, "needs bash; runs in CI")
    def test_crate_refuses_the_flags_that_pick_other_tests(self):
        for flag in ("--wireclient", "--workspace-build", "--slow-only"):
            result = dry_run(flag, "--crate", "cimmeria-names", WORKSPACE_EXCLUDES="--exclude cimmeria-app")
            self.assertEqual(result.returncode, 2, flag)


if __name__ == "__main__":
    unittest.main()
