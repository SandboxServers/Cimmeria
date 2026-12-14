"""Tests for the loop lint runner routing rule LG15 (D-EF39, EF-69)."""

from __future__ import annotations

import tempfile
import textwrap
import unittest
from pathlib import Path

import guard_limits as gl
import loop_graph as lg
import loopguard_runners as rl

REPO = Path(__file__).resolve().parents[2]
ROUTE = "startsWith(github.head_ref || github.ref_name, 'factory/')"


def _lint(files: dict[str, str]) -> list[str]:
    """Write workflow files to a temp repo, run LG15 and return the messages."""
    with tempfile.TemporaryDirectory() as tmp:
        wf_dir = Path(tmp) / ".github" / "workflows"
        wf_dir.mkdir(parents=True)
        for name, text in files.items():
            (wf_dir / name).write_text(textwrap.dedent(text), encoding="utf-8")
        workflows, _ = lg.load_dir(tmp)
        findings = rl.check_runners(workflows, gl.load(tmp, {}))
        return [f"{f.file}:{f.job} {f.message}" for f in findings]


CI_TEMPLATE = """\
    name: ci
    on: pull_request
    jobs:
      build:
        runs-on: "${{ %s github.actor == 'dependabot[bot]' && 'ubuntu-latest' || 'cimmeria-linux' }}"
        timeout-minutes: 5
        steps:
          - run: echo hi
    """


class TestRunnerRouting(unittest.TestCase):
    """LG15 on synthetic workflows and on the real repo."""

    def test_factory_job_on_self_hosted_runner_is_flagged(self) -> None:
        msgs = _lint({"factory-thing.yml": """\
            name: factory-thing
            on: workflow_dispatch
            jobs:
              build:
                runs-on: [self-hosted, linux]
                timeout-minutes: 5
                steps:
                  - run: echo hi
            """})
        self.assertEqual(
            msgs,
            ["factory-thing.yml:build factory job on a self-hosted runner: self-hosted,linux"],
        )

    def test_research_agent_must_use_the_workstation_label(self) -> None:
        good = """\
            name: factory-research
            on: workflow_dispatch
            jobs:
              agent:
                runs-on: [self-hosted, Windows, cimmeria-lab]
                timeout-minutes: 70
                steps:
                  - run: echo hi
            """
        bad = good.replace("[self-hosted, Windows, cimmeria-lab]", "[self-hosted, Windows]")
        self.assertEqual(_lint({"factory-research.yml": good}), [])
        self.assertEqual(
            _lint({"factory-research.yml": bad}),
            ["factory-research.yml:agent research agent must run on self-hosted,Windows,cimmeria-lab"],
        )

    def test_factory_job_runs_on_expression_is_flagged(self) -> None:
        msgs = _lint({"factory-thing.yml": """\
            name: factory-thing
            on: workflow_dispatch
            jobs:
              build:
                runs-on: ${{ vars.X }}
                timeout-minutes: 5
                steps:
                  - run: echo hi
            """})
        self.assertEqual(msgs, ["factory-thing.yml:build factory job runs-on must be a literal"])

    def test_colo_runner_needs_the_route_on_a_factory_reachable_workflow(self) -> None:
        self.assertEqual(
            _lint({"ci.yml": CI_TEMPLATE % ""}),
            ["ci.yml:build colo runner without the factory-head route"],
        )
        self.assertEqual(_lint({"ci.yml": CI_TEMPLATE % (ROUTE + " || ")}), [])

    def test_main_only_guard_and_push_triggers_decide_reachability(self) -> None:
        plain = CI_TEMPLATE % ""
        guarded = plain.replace(
            "        timeout-minutes: 5",
            "        if: always() && github.ref == 'refs/heads/main'\n        timeout-minutes: 5",
        )
        self.assertEqual(_lint({"ci.yml": guarded}), [])
        main_push = plain.replace("    on: pull_request", "    on:\n      push:\n        branches: [main]")
        self.assertEqual(_lint({"ci.yml": main_push}), [])
        factory_push = plain.replace(
            "    on: pull_request", "    on:\n      push:\n        branches: ['factory/**']"
        )
        self.assertEqual(
            _lint({"ci.yml": factory_push}),
            ["ci.yml:build colo runner without the factory-head route"],
        )

    def test_cimmeria_lab_is_reserved_for_the_research_agent(self) -> None:
        msgs = _lint({"lab.yml": """\
            name: lab
            on: workflow_dispatch
            jobs:
              check:
                runs-on: [self-hosted, Windows, cimmeria-lab]
                timeout-minutes: 5
                steps:
                  - run: echo hi
            """})
        self.assertEqual(msgs, ["lab.yml:check cimmeria-lab outside the research agent"])

    def test_real_repo_passes_after_routing(self) -> None:
        workflows, _ = lg.load_dir(REPO)
        self.assertEqual(rl.check_runners(workflows, gl.load(REPO, {})), [])


if __name__ == "__main__":
    unittest.main()
