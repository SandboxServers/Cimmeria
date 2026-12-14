"""The slow live-DB list and tools/test-live-db.sh's --skip-slow and --slow-only flags.

The bash cases run in CI (Linux, the `contracts` job) and skip on Windows; the list checks run everywhere.
"""
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "tools/test-live-db.sh"
LIST = ROOT / "tools/ci-runners/slow-live-db-tests.txt"
BASH = None if sys.platform == "win32" else shutil.which("bash")
sys.path.insert(0, str(ROOT / "tools/crate-graph"))

from direction import workspace_graph  # noqa: E402

EX = {"WORKSPACE_EXCLUDES": "--exclude cimmeria-app"}
ENTRY = re.compile(r"^(cimmeria-[a-z0-9-]+) ([A-Za-z0-9_]+(::[A-Za-z0-9_]+)+)$")


def dry_run(*args, **extra_env):
    # The inherited environment never carries the slow-list override; a test passes it on purpose.
    env = {k: v for k, v in os.environ.items() if k not in ("DATABASE_URL", "WORKSPACE_EXCLUDES", "SLOW_LIVE_DB_TESTS")}
    env.update(extra_env)
    return subprocess.run([BASH, str(SCRIPT), "--dry-run", *args], capture_output=True, text=True, env=env, cwd=ROOT)


def live_db_crates():
    # The crate names in the script's LIVE_DB_CRATES=( ... ) block, one per line.
    lines = SCRIPT.read_text().splitlines()
    start = lines.index("LIVE_DB_CRATES=(") + 1
    end = lines.index(")", start)
    return [line.strip() for line in lines[start:end] if line.strip() and not line.strip().startswith("#")]


def entry_lines(path=LIST):
    return [line for line in path.read_text().splitlines() if line.strip() and not line.startswith("#")]


def slow_entries(path=LIST):
    # [(crate, name)] in file order.
    return [tuple(line.split(" ", 1)) for line in entry_lines(path)]


def slow_expr(path=LIST):
    return " | ".join(f"(package(={c}) & test(={n}))" for c, n in slow_entries(path))


def slow_crates(path=LIST):
    # The entries' crates, unique, in first-seen order.
    crates = []
    for crate, _ in slow_entries(path):
        if crate not in crates:
            crates.append(crate)
    return crates


class SlowListTests(unittest.TestCase):
    def test_list_is_well_formed_sorted_and_unique(self):
        lines = entry_lines()
        self.assertTrue(lines, "the slow list has no entries")
        for line in lines:
            self.assertRegex(line, ENTRY)
        self.assertEqual(lines, sorted(set(lines)))

    def test_every_entry_is_a_live_db_test_of_a_live_db_crate(self):
        crates = live_db_crates()
        for crate, name in slow_entries():
            self.assertIn("live_db", name)
            self.assertIn(crate, crates)

    def test_every_entry_names_an_existing_test_function(self):
        # Match by function name, not module path: module paths differ from directories.
        members, _ = workspace_graph(ROOT)
        sources = {}
        for crate, name in slow_entries():
            rel = Path(members[crate])
            member = rel if rel.is_absolute() else ROOT / rel
            if member not in sources:
                sources[member] = "\n".join(p.read_text(errors="replace") for p in (member / "src").rglob("*.rs"))
            func = name.rsplit("::", 1)[-1]
            found = re.search(rf"\bfn {re.escape(func)}\s*\(", sources[member])
            self.assertTrue(found, f"{crate} {name}: no `fn {func}` under {member.name}/src")


@unittest.skipUnless(BASH, "needs bash; runs in CI")
class SlowFlagTests(unittest.TestCase):
    def test_skip_slow_excludes_exactly_the_list(self):
        result = dry_run("--db-only", "--workspace-build", "--skip-slow", **EX)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("& test(~live_db) & not (" + slow_expr() + ")", result.stdout)
        plain = dry_run("--db-only", "--workspace-build", **EX)
        self.assertNotIn("not (", plain.stdout)

    def test_skip_slow_on_the_default_selection(self):
        result = dry_run("--db-only", "--skip-slow")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("test(~live_db) & not (" + slow_expr() + ")", result.stdout)

    def test_skip_slow_is_ignored_by_build_only(self):
        result = dry_run("--build-only", "--workspace-build", "--skip-slow", **EX)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("not (", result.stdout)

    def test_slow_only_runs_exactly_the_list(self):
        result = dry_run("--slow-only")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(" ".join(f"-p {c}" for c in slow_crates()) + " --lib", result.stdout)
        self.assertIn("-E " + slow_expr(), result.stdout)
        self.assertIn("--no-tests=fail", result.stdout)
        self.assertNotIn("test(~live_db)", result.stdout)
        self.assertNotIn("not (", result.stdout)
        self.assertNotIn("--workspace", result.stdout)

    def test_slow_only_build_matches_the_run(self):
        result = dry_run("--build-only", "--slow-only")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn(" ".join(f"-p {c}" for c in slow_crates()) + " --lib", result.stdout)
        self.assertIn("--no-run", result.stdout)
        self.assertNotIn(" -E ", result.stdout)

    def test_slow_and_skip_use_the_same_filter(self):
        slow = dry_run("--slow-only")
        skip = dry_run("--db-only", "--workspace-build", "--skip-slow", **EX)
        self.assertIn(slow_expr(), slow.stdout)
        self.assertIn("not (" + slow_expr() + ")", skip.stdout)

    def test_flags_refuse_bad_combinations(self):
        cases = [
            (("--skip-slow", "--wireclient"), {}),
            (("--skip-slow", "--llvm-cov"), {}),
            (("--slow-only", "--skip-slow"), {}),
            (("--slow-only", "--db-only"), {}),
            (("--slow-only", "--workspace-build"), EX),
            (("--slow-only", "--wireclient"), {}),
            (("--slow-only", "--llvm-cov"), {}),
        ]
        for args, env in cases:
            with self.subTest(args=args):
                self.assertEqual(dry_run(*args, **env).returncode, 2)

    def test_empty_missing_or_bad_list(self):
        with tempfile.TemporaryDirectory() as tmp:
            empty = Path(tmp) / "empty.txt"
            empty.write_text("# nothing here\n")
            result = dry_run("--db-only", "--skip-slow", SLOW_LIVE_DB_TESTS=str(empty))
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("not (", result.stdout)
            result = dry_run("--slow-only", SLOW_LIVE_DB_TESTS=str(empty))
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertNotIn("cargo", result.stdout)

            missing = Path(tmp) / "missing.txt"
            self.assertEqual(dry_run("--db-only", "--skip-slow", SLOW_LIVE_DB_TESTS=str(missing)).returncode, 2)
            self.assertEqual(dry_run("--slow-only", SLOW_LIVE_DB_TESTS=str(missing)).returncode, 2)

            bad = Path(tmp) / "bad.txt"
            bad.write_text("cimmeria-cell a::live_db_x extra\n")
            self.assertEqual(dry_run("--db-only", "--skip-slow", SLOW_LIVE_DB_TESTS=str(bad)).returncode, 2)
            self.assertEqual(dry_run("--slow-only", SLOW_LIVE_DB_TESTS=str(bad)).returncode, 2)


if __name__ == "__main__":
    unittest.main()
