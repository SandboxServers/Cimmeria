"""Tests for the loop-lint command and the structural rules LG1-LG6 and LG11-LG14 (EF-38)."""

from __future__ import annotations

import argparse
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

import loopguard

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "loopguard"
DISPATCH_PLAIN = "on:\n  workflow_dispatch:\n"
DISPATCH_ON = "on:\n  workflow_dispatch:\n    inputs:\n      generation:\n        required: true\n        type: string\n"
DEFAULT_RUN_NAME = "Factory: Thing #0 g${{ inputs.generation }}"
ISSUE_COMMENT_ON = "on:\n  issue_comment:\n    types: [created]\n"
WATCHDOG_ON = 'on:\n  schedule:\n    - cron: "*/15 * * * *"\n  workflow_dispatch:\n'


def _workflow(
    name: str,
    on: str = DISPATCH_ON,
    run_name: str | None = DEFAULT_RUN_NAME,
    group: str | None = "factory-thing",
    timeout: int | None = 5,
    job: str = "go",
    job_extra: str = "",
    top: str = "",
) -> str:
    """A minimal one-job workflow with the given defects switched on or off."""
    text = f'name: "{name}"\n'
    if run_name is not None:
        text += f'run-name: "{run_name}"\n'
    text += on + top
    if group is not None:
        text += f"concurrency: {group}\n"
    text += f"jobs:\n  {job}:\n    runs-on: ubuntu-latest\n"
    if timeout is not None:
        text += f"    timeout-minutes: {timeout}\n"
    return text + job_extra + "    steps:\n      - run: echo hi\n"


class _LintCase(unittest.TestCase):
    """Writes workflow files into a temporary root and runs the lint on it."""

    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def write(self, name: str, text: str) -> None:
        """Write one workflow file under .github/workflows."""
        path = self.root / ".github" / "workflows" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def write_manifest(self, workflows: dict, cycles: list | None = None) -> None:
        """Write the loop graph manifest under .github/factory."""
        path = self.root / ".github" / "factory" / "loop-graph.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"workflows": workflows, "cycles": cycles or []}), encoding="utf-8")

    def lint(self, root: Path | None = None) -> tuple[int, str]:
        """Run loop-lint on a root and return the exit code and the printed output."""
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = loopguard.run(argparse.Namespace(root=str(root or self.root)), None, None)
        return code, out.getvalue()

    def assert_finding(self, rule: str, file: str, job: str = "") -> None:
        """Assert the lint fails with a finding for rule on file (and job when given)."""
        code, out = self.lint()
        target = f"{file}:{job}" if job else file
        self.assertEqual(code, 1, out)
        self.assertTrue(any(line.startswith(f"{rule} {target} ") for line in out.splitlines()), out)

    def assert_clean(self) -> None:
        """Assert the lint passes with no findings."""
        code, out = self.lint()
        self.assertEqual(code, 0, out)
        self.assertEqual(out.strip().splitlines()[-1], "status=ok findings=0")


class FixtureTests(unittest.TestCase):
    """The committed clean, looping and demo fixtures."""

    def test_clean_fixture_is_ok(self) -> None:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = loopguard.run(argparse.Namespace(root=str(FIXTURES / "clean")), None, None)
        self.assertEqual(code, 0)
        self.assertEqual(out.getvalue().strip(), "status=ok findings=0")

    def test_looping_fixture_fails_guard_and_self_edge_rules(self) -> None:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = loopguard.run(argparse.Namespace(root=str(FIXTURES / "looping")), None, None)
        text = out.getvalue()
        self.assertEqual(code, 1)
        for rule in ("LG5", "LG6", "LG7"):
            self.assertIn(f"{rule} chatty.yml", text)

    def test_demo_factory_fixture_reports_its_rules(self) -> None:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = loopguard.run(argparse.Namespace(root=str(FIXTURES / "demo-factory")), None, None)
        text = out.getvalue()
        self.assertEqual(code, 1)
        for rule in ("LG4", "LG5", "LG8", "LG10"):
            self.assertIn(rule + " ", text)


class StructureRuleTests(_LintCase):
    """One minimal failing workflow tree per structural rule."""

    def test_lg1_duplicate_workflow_names(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing"))
        self.write("factory-other.yml", _workflow("Factory: Thing"))
        code, out = self.lint()
        self.assertEqual(code, 1, out)
        self.assertIn("LG1 factory-thing.yml", out)

    def test_lg2_missing_timeout(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing", timeout=None))
        self.assert_finding("LG2", "factory-thing.yml", "go")

    def test_lg2_over_cap(self) -> None:
        self.write("factory-dispatcher.yml", _workflow("Factory: Dispatcher", run_name=None, timeout=11))
        self.assert_finding("LG2", "factory-dispatcher.yml", "go")

    def test_lg3_no_concurrency(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing", group=None))
        self.assert_finding("LG3", "factory-thing.yml", "go")

    def test_lg4_forbidden_trigger(self) -> None:
        on = "on:\n  release:\n    types: [published]\n" + DISPATCH_ON[len("on:\n") :]
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        self.assert_finding("LG4", "factory-thing.yml")

    def test_lg5_unguarded_comment_listener_outside_factory(self) -> None:
        self.write("notify.yml", _workflow("Notify", on=ISSUE_COMMENT_ON, run_name=None, group="notify", job="ping"))
        self.assert_finding("LG5", "notify.yml", "ping")

    def test_lg5_factory_labelled_listener_without_guard(self) -> None:
        on = "on:\n  pull_request:\n    types: [labeled]\n"
        self.write("factory-label.yml", _workflow("Factory: Label", on=on, run_name=None, group="label"))
        self.assert_finding("LG5", "factory-label.yml", "go")

    def test_lg6_comment_job_without_marker_guard(self) -> None:
        job_if = "    if: \"github.event.sender.type != 'Bot'\"\n"
        self.write(
            "notify.yml",
            _workflow("Notify", on=ISSUE_COMMENT_ON, run_name=None, group="notify", job="ping", job_extra=job_if),
        )
        code, out = self.lint()
        self.assertEqual(code, 1, out)
        self.assertIn("LG6 notify.yml:ping", out)
        self.assertNotIn("LG5 notify.yml", out)

    def test_lg11_workflow_run_on_watchdog(self) -> None:
        on = 'on:\n  workflow_run:\n    workflows: ["Factory: Watchdog"]\n    types: [completed]\n'
        self.write("factory-router.yml", _workflow("Factory: Router", on=on, run_name=None, group="router"))
        self.assert_finding("LG11", "factory-router.yml")

    def test_lg12_watchdog_with_write_contents(self) -> None:
        extra = "    permissions:\n      contents: write\n"
        self.write(
            "factory-watchdog.yml",
            _workflow("Factory: Watchdog", on=WATCHDOG_ON, run_name=None, group="watchdog", timeout=5, job_extra=extra),
        )
        self.assert_finding("LG12", "factory-watchdog.yml", "go")

    def test_lg13_dispatch_without_generation(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=DISPATCH_PLAIN, run_name="Factory: Thing"))
        self.assert_finding("LG13", "factory-thing.yml")

    def test_lg13_watchdog_without_generation_is_exempt(self) -> None:
        top = "permissions: {}\n"
        extra = "    permissions:\n      actions: write\n      issues: write\n      contents: read\n"
        self.write(
            "factory-watchdog.yml",
            _workflow(
                "Factory: Watchdog",
                on=WATCHDOG_ON,
                run_name=None,
                group="watchdog",
                timeout=5,
                job_extra=extra,
                top=top,
            ),
        )
        self.assert_clean()

    def test_lg14_writer_overlap_without_declared_cycle(self) -> None:
        listener_on = DISPATCH_ON + '  push:\n    branches: [main]\n    paths: ["docs/**"]\n'
        self.write("factory-writer.yml", _workflow("Factory: Writer", run_name=DEFAULT_RUN_NAME, group="writer"))
        self.write("factory-listener.yml", _workflow("Factory: Listener", on=listener_on, group="listener"))
        self.write_manifest(
            {
                "factory-writer.yml": {"identity": "deploy-key", "writes_paths": ["docs/**"], "emits": ["push:main"]},
                "factory-listener.yml": {"identity": "token", "emits": ["dispatch:factory-writer.yml"]},
            }
        )
        self.assert_finding("LG14", "factory-writer.yml")


if __name__ == "__main__":
    unittest.main()
