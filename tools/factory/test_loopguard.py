"""Tests for the loop-lint command and the structural rules LG1-LG6 and LG11-LG14 (EF-38)."""

from __future__ import annotations

import argparse
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from typing import Any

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
    step: str = "echo hi",
    uses: str | None = None,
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
    text += job_extra + f"    steps:\n      - run: {json.dumps(step)}\n"
    if uses is not None:
        text += f"      - uses: {uses}\n"
    return text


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

    def write_stages(self, stages: list) -> None:
        """Write the stage budget file under .github/factory."""
        path = self.root / ".github" / "factory" / "stages.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(stages), encoding="utf-8")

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

    def test_findings_sorted_by_rule_number(self) -> None:
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            loopguard.run(argparse.Namespace(root=str(FIXTURES / "demo-factory")), None, None)
        rules = [line.split()[0] for line in out.getvalue().splitlines() if not line.startswith("status=")]
        numbers = [int(rule[2:]) for rule in rules]
        self.assertGreater(len(numbers), 1)
        self.assertEqual(numbers, sorted(numbers))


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

    def test_lg4_issues_types_must_be_labeled(self) -> None:
        on = DISPATCH_ON + "  issues:\n    types: [labeled, opened]\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertIn("LG4 factory-thing.yml issues must have exactly the types labeled", out)

    def test_lg4_issues_labeled_only_is_allowed(self) -> None:
        on = DISPATCH_ON + "  issues:\n    types: [labeled]\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertNotIn("LG4", out)

    def test_lg4_pull_request_target_types_must_be_closed(self) -> None:
        on = DISPATCH_ON + "  pull_request_target:\n    types: [closed, labeled]\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertIn("LG4 factory-thing.yml pull_request_target must have exactly the types closed", out)

    def test_lg4_pull_request_target_closed_only_is_allowed(self) -> None:
        on = DISPATCH_ON + "  pull_request_target:\n    types: [closed]\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertNotIn("LG4", out)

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

    def test_lg11_workflow_run_on_dispatcher(self) -> None:
        on = 'on:\n  workflow_run:\n    workflows: ["Factory: Dispatcher"]\n    types: [completed]\n'
        self.write("factory-router.yml", _workflow("Factory: Router", on=on, run_name=None, group="router"))
        self.assert_finding("LG11", "factory-router.yml")

    def test_lg11_types_and_count(self) -> None:
        on = 'on:\n  workflow_run:\n    workflows: ["Factory: Plan"]\n    types: [requested]\n'
        self.write("factory-router.yml", _workflow("Factory: Router", on=on, run_name=None, group="router"))
        _, out = self.lint()
        self.assertIn("LG11 factory-router.yml workflow_run must have exactly the types completed", out)
        names = ", ".join(f'"W{index}"' for index in range(11))
        on = f"on:\n  workflow_run:\n    workflows: [{names}]\n    types: [completed]\n"
        self.write("factory-router.yml", _workflow("Factory: Router", on=on, run_name=None, group="router"))
        _, out = self.lint()
        self.assertIn("LG11 factory-router.yml workflow_run names more than 10 workflows", out)
        names = ", ".join(f'"W{index}"' for index in range(10))
        on = f"on:\n  workflow_run:\n    workflows: [{names}]\n    types: [completed]\n"
        self.write("factory-router.yml", _workflow("Factory: Router", on=on, run_name=None, group="router"))
        _, out = self.lint()
        self.assertNotIn("LG11", out)

    def test_lg12_watchdog_with_write_contents(self) -> None:
        extra = "    permissions:\n      contents: write\n"
        self.write(
            "factory-watchdog.yml",
            _workflow("Factory: Watchdog", on=WATCHDOG_ON, run_name=None, group="watchdog", timeout=5, job_extra=extra),
        )
        self.assert_finding("LG12", "factory-watchdog.yml", "go")

    def _watchdog(self, **options: Any) -> str:
        """A compliant watchdog (as in the LG13 exemption test) with some options overridden."""
        values: dict[str, Any] = {
            "on": WATCHDOG_ON,
            "run_name": None,
            "group": "watchdog",
            "timeout": 5,
            "job_extra": "    permissions:\n      actions: write\n      issues: write\n      contents: read\n",
            "top": "permissions: {}\n",
        }
        values.update(options)
        return _workflow("Factory: Watchdog", **values)

    def test_lg12_compliant_watchdog_is_clean(self) -> None:
        self.write("factory-watchdog.yml", self._watchdog())
        _, out = self.lint()
        self.assertNotIn("LG12", out)

    def test_lg12_each_clause(self) -> None:
        push_on = "on:\n  schedule:\n    - cron: '7 * * * *'\n  push:\n    branches: [main]\n    paths: ['x']\n"
        app_uses = "actions/create-github-app-token@0000000000000000000000000000000000000000"
        # Each case: the option that breaks one clause, and the job the finding names ("" = the workflow).
        cases = {
            "trigger": ({"on": push_on}, ""),
            "workflow permissions": ({"top": "permissions:\n  contents: read\n"}, ""),
            "app token": ({"uses": app_uses}, "go"),
            "gh workflow run": ({"step": "gh workflow run x.yml"}, "go"),
            "dispatches endpoint": ({"step": "gh api repos/o/r/actions/workflows/x.yml/dispatches"}, "go"),
            "job permission key": ({"job_extra": "    permissions:\n      packages: read\n"}, "go"),
        }
        for label, (options, job) in cases.items():
            with self.subTest(case=label):
                self.write("factory-watchdog.yml", self._watchdog(**options))
                self.assert_finding("LG12", "factory-watchdog.yml", job)

    def test_lg12_absent_or_scalar_permissions(self) -> None:
        """An absent or scalar workflow permissions and a scalar job permissions are findings, an empty map is not."""
        # Each case: the options, the job the finding names ("" = the workflow), and the message it must print.
        cases = {
            "absent": ({"top": ""}, "", "workflow permissions must be {}"),
            "write-all": ({"top": "permissions: write-all\n"}, "", "workflow permissions must be {}"),
            "job scalar": ({"job_extra": "    permissions: write-all\n"}, "go", "permissions write-all is not allowed"),
        }
        for label, (options, job, message) in cases.items():
            with self.subTest(case=label):
                self.write("factory-watchdog.yml", self._watchdog(**options))
                self.assert_finding("LG12", "factory-watchdog.yml", job)
                self.assertIn(message, self.lint()[1])
        with self.subTest(case="empty map, no job permissions"):
            self.write("factory-watchdog.yml", self._watchdog(job_extra=""))
            self.assertNotIn("LG12", self.lint()[1])

    def test_lg13_dispatch_without_generation_input(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=DISPATCH_PLAIN, run_name=DEFAULT_RUN_NAME))
        self.assert_finding("LG13", "factory-thing.yml")
        _, out = self.lint()
        self.assertIn("LG13 factory-thing.yml dispatch lacks a generation input", out)

    def test_lg13_dispatch_without_generation_in_run_name(self) -> None:
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=DISPATCH_ON, run_name="Factory: Thing"))
        self.assert_finding("LG13", "factory-thing.yml")
        _, out = self.lint()
        self.assertIn("LG13 factory-thing.yml dispatch lacks generation in run-name", out)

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

    def _write_writer_and_listener(self, listener_emits: list[str], cycles: list | None = None) -> None:
        """A writer that pushes to main, and a listener on docs pushes that emits listener_emits."""
        listener_on = DISPATCH_ON + '  push:\n    branches: [main]\n    paths: ["docs/**"]\n'
        self.write("factory-writer.yml", _workflow("Factory: Writer", run_name=DEFAULT_RUN_NAME, group="writer"))
        self.write("factory-listener.yml", _workflow("Factory: Listener", on=listener_on, group="listener"))
        self.write_manifest(
            {
                "factory-writer.yml": {"identity": "deploy-key", "writes_paths": ["docs/**"], "emits": ["push:main"]},
                "factory-listener.yml": {"identity": "token", "emits": listener_emits},
            },
            cycles=cycles,
        )

    def test_lg14_writer_overlap_without_declared_cycle(self) -> None:
        self._write_writer_and_listener(["dispatch:factory-writer.yml"])
        self.assert_finding("LG14", "factory-writer.yml")

    def test_lg14_one_way_push_is_allowed(self) -> None:
        self._write_writer_and_listener([])
        _, out = self.lint()
        self.assertNotIn("LG14", out)

    def test_lg14_declared_cycle_clears(self) -> None:
        cycle = {
            "path": ["factory-writer.yml", "factory-listener.yml"],
            "bound": "state-transition",
            "test": "test_x.X.test_y",
        }
        self._write_writer_and_listener(["dispatch:factory-writer.yml"], cycles=[cycle])
        _, out = self.lint()
        self.assertNotIn("LG14", out)

    def test_lg14_push_without_branches(self) -> None:
        on = DISPATCH_ON + "  push:\n    paths: ['docs/**']\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertIn("LG14 factory-thing.yml push trigger has no branches", out)

    def test_lg14_push_to_main_without_paths(self) -> None:
        on = DISPATCH_ON + "  push:\n    branches: [main]\n"
        self.write("factory-thing.yml", _workflow("Factory: Thing", on=on))
        _, out = self.lint()
        self.assertIn("LG14 factory-thing.yml push to main has no paths", out)

    def test_lg14_upkeep_may_push_to_main_without_paths(self) -> None:
        on = DISPATCH_ON + "  push:\n    branches: [main]\n"
        upkeep = _workflow(
            "Factory: Upkeep",
            on=on,
            run_name="Factory: Upkeep g${{ inputs.generation }}",
            group="factory-upkeep",
            timeout=10,
        )
        self.write("factory-upkeep.yml", upkeep)
        _, out = self.lint()
        self.assertNotIn("LG14", out)

    def test_lg2_lg3_scope_comment_listener_outside_factory(self) -> None:
        job_if = "    if: \"github.event.sender.type != 'Bot' && !contains(github.event.comment.body,'<!--factory:')\"\n"
        self.write(
            "notify.yml",
            _workflow(
                "Notify",
                on=ISSUE_COMMENT_ON,
                run_name=None,
                group="notify",
                job="ping",
                timeout=None,
                job_extra=job_if,
            ),
        )
        self.assert_finding("LG2", "notify.yml", "ping")

    def test_lg3_manifest_listed_workflow_outside_factory(self) -> None:
        self.write("thing.yml", _workflow("Thing", run_name=None, group=None, job="go"))
        self.write_manifest({"thing.yml": {"identity": "token"}})
        self.assert_finding("LG3", "thing.yml", "go")

    def test_lg2_stage_budget_caps(self) -> None:
        self.write_stages([{"workflow": "factory-stage.yml", "timeout_minutes": 20}])
        self.write("factory-stage.yml", _workflow("Factory: Stage", job="agent", timeout=26))
        self.assert_finding("LG2", "factory-stage.yml", "agent")
        _, out = self.lint()
        self.assertIn("LG2 factory-stage.yml:agent timeout-minutes 26 is over the cap 25", out)
        self.write("factory-stage.yml", _workflow("Factory: Stage", job="agent", timeout=25))
        _, out = self.lint()
        self.assertNotIn("LG2", out)
        self.write("factory-stage.yml", _workflow("Factory: Stage", job="prepare", timeout=11))
        _, out = self.lint()
        self.assertIn("LG2 factory-stage.yml:prepare timeout-minutes 11 is over the cap 10", out)

    def test_lg2_research_caps(self) -> None:
        self.write("factory-research.yml", _workflow("Factory: Research", job="agent", timeout=71))
        self.assert_finding("LG2", "factory-research.yml", "agent")
        self.write("factory-research.yml", _workflow("Factory: Research", job="agent", timeout=70))
        _, out = self.lint()
        self.assertNotIn("LG2", out)
        self.write("factory-research.yml", _workflow("Factory: Research", job="apply", timeout=11))
        _, out = self.lint()
        self.assertIn("LG2 factory-research.yml:apply timeout-minutes 11 is over the cap 10", out)

    def test_lg5_issues_listener_with_comment_guard(self) -> None:
        on = "on:\n  issues:\n    types: [opened]\n"
        job_if = "    if: \"github.event_name!='issue_comment'||github.event.comment.user.type!='Bot'\"\n"
        self.write(
            "notify.yml", _workflow("Notify", on=on, run_name=None, group="notify", job="ping", job_extra=job_if)
        )
        self.assert_finding("LG5", "notify.yml", "ping")


class LoadFailureTests(_LintCase):
    """A config file that does not parse ends in an LG1 line and the failed status, not a traceback."""

    def test_malformed_manifest_is_failed_status(self) -> None:
        path = self.root / ".github" / "factory" / "loop-graph.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("{not json", encoding="utf-8")
        code, out = self.lint()
        self.assertEqual(code, 1, out)
        self.assertIn("LG1 .github/factory/loop-graph.json does not parse", out)
        self.assertTrue(out.splitlines()[-1].startswith("status=failed findings="), out)

    def test_stage_without_timeout_is_failed_status(self) -> None:
        self.write_stages([{"workflow": "factory-stage.yml"}])
        code, out = self.lint()
        self.assertEqual(code, 1, out)
        self.assertIn("LG1 .github/factory/stages.json does not parse: 'timeout_minutes'", out)
        self.assertTrue(out.splitlines()[-1].startswith("status=failed findings="), out)


if __name__ == "__main__":
    unittest.main()
