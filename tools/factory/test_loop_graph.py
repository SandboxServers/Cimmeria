"""Tests for the loop graph model and edge builder (EF-35)."""

from __future__ import annotations

import json
import tempfile
import textwrap
import unittest
from pathlib import Path

import loop_graph as lg

APP_EMITTER = """\
name: Emitter
on: workflow_dispatch
jobs:
  mint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/create-github-app-token@0000000000000000000000000000000000000000
"""

TOKEN_RUNNER = """\
name: Runner
on: push
jobs:
  go:
    runs-on: ubuntu-latest
    steps:
      - run: gh workflow run target.yml
"""

PLAIN_JOB = """\
jobs:
  run:
    runs-on: ubuntu-latest
    steps:
      - run: echo hi
"""


def _write_root(root: Path, files: dict[str, str], manifest: dict | None) -> None:
    """Write workflow files and an optional loop-graph.json under root."""
    folder = root / ".github" / "workflows"
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in files.items():
        (folder / name).write_text(textwrap.dedent(text), encoding="utf-8")
    if manifest is not None:
        factory = root / ".github" / "factory"
        factory.mkdir(parents=True, exist_ok=True)
        (factory / "loop-graph.json").write_text(json.dumps(manifest), encoding="utf-8")


class LoadTests(unittest.TestCase):
    """Parsing of on: forms and job identity."""

    def _load(self, text: str) -> lg.Workflow:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "w.yml"
            path.write_text(textwrap.dedent(text), encoding="utf-8")
            return lg.load_workflow(path)

    def test_each_on_form_gives_the_same_events(self):
        forms = {
            "true-key-map": "on:\n  push:\n    branches: [main]\n",
            "string-key-map": '"on":\n  push:\n    branches: [main]\n',
            "list": "on: [push]\n",
            "string": "on: push\n",
        }
        for name, text in forms.items():
            with self.subTest(form=name):
                wf = self._load(text)
                self.assertEqual(tuple(t.event for t in wf.triggers), ("push",))
        self.assertEqual(self._load(forms["true-key-map"]).triggers[0].branches, ("main",))

    def test_identity_is_app_deploy_key_or_token(self):
        app = self._load(APP_EMITTER)
        deploy = self._load(
            """\
            on: push
            jobs:
              sync:
                runs-on: ubuntu-latest
                steps:
                  - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
                    with:
                      ssh-key: ${{ secrets.DEPLOY_KEY }}
            """
        )
        token = self._load(TOKEN_RUNNER)
        self.assertEqual(app.jobs[0].identity, "app")
        self.assertEqual(deploy.jobs[0].identity, "deploy-key")
        self.assertEqual(token.jobs[0].identity, "token")

    def test_permissions_forms(self):
        step = "    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n"
        files = {
            "a.yml": (
                "on: push\npermissions: write-all\njobs:\n"
                f"  plain:\n{step}"
                f"  mapped:\n    permissions:\n      contents: read\n{step}"
                f"  scalar:\n    permissions: read-all\n{step}"
            ),
            "b.yml": f"on: push\njobs:\n  go:\n{step}",
            "c.yml": f"on: push\npermissions: {{}}\njobs:\n  go:\n{step}",
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _write_root(root, files, None)
            a, b, c = lg.load_dir(root)[0]
        self.assertEqual(a.permissions, "write-all")
        self.assertEqual([job.permissions for job in a.jobs], [None, {"contents": "read"}, "read-all"])
        self.assertIsNone(b.permissions)
        self.assertEqual(c.permissions, {})


class EdgeTests(unittest.TestCase):
    """Edge building from triggers, emits and guards."""

    def _edges(self, files: dict[str, str], manifest: dict | None = None) -> list[lg.Edge]:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            _write_root(root, files, manifest)
            workflows, findings = lg.load_dir(root)
            self.assertEqual(findings, [])
            return lg.build_edges(workflows, lg.load_manifest(root))

    def test_pull_request_without_types_matches_synchronize_only(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "listener.yml": "name: Listener\non:\n  pull_request:\n" + PLAIN_JOB,
        }
        manifest = {"workflows": {"emitter.yml": {"emits": ["pull_request.synchronize", "pull_request.labeled"]}}}
        edges = self._edges(files, manifest)
        self.assertIn(lg.Edge("emitter.yml", "listener.yml", "pull_request.synchronize", False), edges)
        self.assertFalse([edge for edge in edges if edge.via == "pull_request.labeled"])

    def test_push_non_main_emit_reaches_pull_request(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "listener.yml": "name: Listener\non:\n  pull_request:\n" + PLAIN_JOB,
        }
        manifest = {
            "workflows": {"emitter.yml": {"identity": "deploy-key", "emits": ["push:factory/c1-w1"]}},
        }
        edges = self._edges(files, manifest)
        to_listener = [edge for edge in edges if edge.dst == "listener.yml"]
        self.assertEqual(to_listener, [lg.Edge("emitter.yml", "listener.yml", "push:factory/c1-w1", False)])

    def test_push_main_emit_does_not_reach_pull_request(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "listener.yml": "name: Listener\non:\n  pull_request:\n" + PLAIN_JOB,
        }
        manifest = {"workflows": {"emitter.yml": {"identity": "deploy-key", "emits": ["push:main"]}}}
        edges = self._edges(files, manifest)
        self.assertEqual([edge for edge in edges if edge.dst == "listener.yml"], [])

    def test_workflow_run_edge_stays_when_destination_is_guarded(self):
        files = {
            "source.yml": 'name: "Factory: Stage"\non: workflow_dispatch\n' + PLAIN_JOB,
            "listener.yml": textwrap.dedent(
                """\
                name: Listener
                on:
                  workflow_run:
                    workflows: ["Factory: Stage"]
                    types: [completed]
                jobs:
                  run:
                    if: github.event.sender.type != 'Bot'
                    runs-on: ubuntu-latest
                    steps:
                      - run: echo hi
                """
            ),
        }
        edges = self._edges(files)
        self.assertIn(lg.Edge("source.yml", "listener.yml", "workflow_run", False), edges)

    def test_dispatch_edge_from_token_identity(self):
        files = {
            "runner.yml": TOKEN_RUNNER,
            "target.yml": "name: Target\non:\n  workflow_dispatch:\n" + PLAIN_JOB,
        }
        manifest = {"workflows": {"runner.yml": {"identity": "token", "emits": ["dispatch:target.yml"]}}}
        edges = self._edges(files, manifest)
        self.assertIn(lg.Edge("runner.yml", "target.yml", "dispatch:target.yml", False), edges)

    def test_no_comment_edge_from_token_identity(self):
        files = {
            "runner.yml": TOKEN_RUNNER,
            "listener.yml": "name: Listener\non:\n  issue_comment:\n    types: [created]\n" + PLAIN_JOB,
        }
        manifest = {"workflows": {"runner.yml": {"identity": "token", "emits": ["issue_comment.created"]}}}
        edges = self._edges(files, manifest)
        self.assertFalse([edge for edge in edges if edge.via == "issue_comment.created"])

    def test_guarded_listener_makes_edge_skipped(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "listener.yml": textwrap.dedent(
                """\
                name: Listener
                on:
                  issues:
                    types: [labeled]
                jobs:
                  run:
                    if: github.event.sender.type != 'Bot'
                    runs-on: ubuntu-latest
                    steps:
                      - run: echo hi
                """
            ),
        }
        manifest = {"workflows": {"emitter.yml": {"emits": ["issues.labeled"]}}}
        edges = self._edges(files, manifest)
        self.assertIn(lg.Edge("emitter.yml", "listener.yml", "issues.labeled", True), edges)

    def test_scoped_guard_skips_only_its_own_event(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "dispatcher.yml": textwrap.dedent(
                """\
                name: Dispatcher
                on:
                  issues:
                    types: [labeled]
                  pull_request_target:
                    types: [closed]
                jobs:
                  route:
                    if: "github.event_name != 'issues' || github.event.sender.type != 'Bot'"
                    runs-on: ubuntu-latest
                    steps:
                      - run: echo hi
                """
            ),
        }
        manifest = {"workflows": {"emitter.yml": {"emits": ["issues.labeled", "pull_request.closed"]}}}
        edges = self._edges(files, manifest)
        self.assertIn(lg.Edge("emitter.yml", "dispatcher.yml", "issues.labeled", True), edges)
        self.assertIn(lg.Edge("emitter.yml", "dispatcher.yml", "pull_request.closed", False), edges)

    def test_edge_order_is_stable_when_skipped_differs(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "dispatcher.yml": textwrap.dedent(
                """\
                name: Dispatcher
                on:
                  pull_request:
                    types: [closed]
                  pull_request_target:
                    types: [closed]
                jobs:
                  route:
                    if: "github.event_name != 'pull_request_target' || github.event.sender.login != vars.FACTORY_BOT_LOGIN"
                    runs-on: ubuntu-latest
                    steps:
                      - run: echo hi
                """
            ),
        }
        manifest = {"workflows": {"emitter.yml": {"emits": ["pull_request.closed"]}}}
        edges = self._edges(files, manifest)
        self.assertEqual([edge.skipped for edge in edges], [False, True])

    def test_guard_scoped_to_pull_request_target_skips_pull_request_closed_edge(self):
        files = {
            "emitter.yml": APP_EMITTER,
            "dispatcher.yml": textwrap.dedent(
                """\
                name: Dispatcher
                on:
                  pull_request_target:
                    types: [closed]
                jobs:
                  route:
                    if: "github.event_name != 'pull_request_target' || github.event.sender.login != vars.FACTORY_BOT_LOGIN"
                    runs-on: ubuntu-latest
                    steps:
                      - run: echo hi
                """
            ),
        }
        manifest = {"workflows": {"emitter.yml": {"emits": ["pull_request.closed"]}}}
        edges = self._edges(files, manifest)
        self.assertIn(lg.Edge("emitter.yml", "dispatcher.yml", "pull_request.closed", True), edges)

    def test_manifest_entry_for_missing_file_is_ignored(self):
        files = {
            "listener.yml": "name: Listener\non:\n  issues:\n" + PLAIN_JOB,
        }
        manifest = {"workflows": {"ghost.yml": {"identity": "app", "emits": ["issues.labeled"]}}}
        self.assertEqual(self._edges(files, manifest), [])

    def test_push_edge_follows_branch_and_path_filters(self):
        files = {
            "writer.yml": "name: Writer\non: workflow_dispatch\n" + PLAIN_JOB,
            "crates.yml": "name: Crates\non:\n  push:\n    branches: [main]\n    paths: [\"crates/**\"]\n" + PLAIN_JOB,
            "docs.yml": "name: Docs\non:\n  push:\n    branches: [main]\n    paths: [\"docs/**/*.md\"]\n" + PLAIN_JOB,
        }
        manifest = {
            "workflows": {
                "writer.yml": {"identity": "deploy-key", "emits": ["push:main"], "writes_paths": ["**/*.md"]}
            }
        }
        edges = self._edges(files, manifest)
        self.assertFalse([edge for edge in edges if edge.dst == "crates.yml"])
        self.assertIn(lg.Edge("writer.yml", "docs.yml", "push:main", False), edges)


if __name__ == "__main__":
    unittest.main()
