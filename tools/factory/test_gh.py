"""Unit tests for gh.py: exact gh argv and payloads, through a recording runner."""

from __future__ import annotations

import json
import subprocess
import unittest
from datetime import timezone
from unittest import mock

from gh import (
    Comment,
    GhCli,
    GhError,
    Issue,
    LabelEvent,
    parse_time,
    subprocess_runner,
)


class FakeRunner:
    """Records (argv, stdin) and returns queued strings or raises queued GhErrors."""

    def __init__(self, responses: list | None = None) -> None:
        self.responses = list(responses or [])
        self.calls: list[tuple[list[str], str | None]] = []

    def __call__(self, argv: list[str], stdin: str | None) -> str:
        self.calls.append((argv, stdin))
        if not self.responses:
            return ""
        item = self.responses.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def issue_item(number: int, **extra) -> dict:
    """A minimal REST issue object."""
    item = {
        "number": number,
        "title": f"issue {number}",
        "body": None,
        "state": "open",
        "labels": [{"name": "factory:go"}],
        "user": {"login": "alice"},
    }
    item.update(extra)
    return item


class IssueTests(unittest.TestCase):
    def test_get_issue_argv(self) -> None:
        runner = FakeRunner([json.dumps(issue_item(3))])
        issue = GhCli("owner/repo", runner).get_issue(3)
        self.assertEqual(runner.calls[0], (["api", "repos/owner/repo/issues/3"], None))
        self.assertEqual(issue.number, 3)
        self.assertEqual(issue.body, "")
        self.assertEqual(issue.labels, ("factory:go",))
        self.assertFalse(issue.is_pr)

    def test_from_api_maps_pull_request_item(self) -> None:
        item = issue_item(4, pull_request={"url": "x"})
        self.assertTrue(Issue.from_api(item).is_pr)

    def test_list_issues_filters_label_flattens_pages_and_sorts(self) -> None:
        page_one = [issue_item(5), issue_item(2, pull_request={"url": "x"})]
        page_two = [issue_item(1), issue_item(4)]
        runner = FakeRunner([json.dumps([page_one, page_two])])
        issues = GhCli("owner/repo", runner).list_issues("factory:go")
        argv, stdin = runner.calls[0]
        self.assertEqual(
            argv,
            [
                "api",
                "--paginate",
                "--slurp",
                "repos/owner/repo/issues?state=open&per_page=100&labels=factory%3Ago",
            ],
        )
        self.assertIsNone(stdin)
        self.assertEqual([issue.number for issue in issues], [1, 4, 5])

    def test_list_issues_without_label_has_no_labels_query(self) -> None:
        runner = FakeRunner([json.dumps([[issue_item(1)]])])
        GhCli("owner/repo", runner).list_issues()
        self.assertNotIn("labels=", runner.calls[0][0][-1])
        self.assertEqual(
            runner.calls[0][0],
            ["api", "--paginate", "--slurp", "repos/owner/repo/issues?state=open&per_page=100"],
        )


class WriteTests(unittest.TestCase):
    def test_add_labels_empty_list_makes_no_call(self) -> None:
        runner = FakeRunner()
        GhCli("owner/repo", runner).add_labels(3, [])
        self.assertEqual(runner.calls, [])

    def test_add_labels_sends_payload_on_stdin(self) -> None:
        runner = FakeRunner([""])
        GhCli("owner/repo", runner).add_labels(3, ["a"])
        self.assertEqual(
            runner.calls[0],
            (
                ["api", "-X", "POST", "repos/owner/repo/issues/3/labels", "--input", "-"],
                json.dumps({"labels": ["a"]}),
            ),
        )

    def test_remove_label_swallows_404(self) -> None:
        runner = FakeRunner([GhError("gh: Not Found (HTTP 404)", 404)])
        GhCli("owner/repo", runner).remove_label(3, "factory:go")
        self.assertEqual(
            runner.calls[0][0],
            ["api", "-X", "DELETE", "repos/owner/repo/issues/3/labels/factory%3Ago"],
        )

    def test_remove_label_reraises_500(self) -> None:
        runner = FakeRunner([GhError("gh: Server Error (HTTP 500)", 500)])
        with self.assertRaises(GhError) as ctx:
            GhCli("owner/repo", runner).remove_label(3, "factory:go")
        self.assertEqual(ctx.exception.status, 500)

    def test_comment_and_close_payloads(self) -> None:
        runner = FakeRunner(["", ""])
        client = GhCli("owner/repo", runner)
        client.comment(3, "hello")
        client.close_issue(3)
        self.assertEqual(
            runner.calls[0][0],
            ["api", "-X", "POST", "repos/owner/repo/issues/3/comments", "--input", "-"],
        )
        self.assertEqual(json.loads(runner.calls[0][1]), {"body": "hello"})
        self.assertEqual(
            runner.calls[1][0],
            ["api", "-X", "PATCH", "repos/owner/repo/issues/3", "--input", "-"],
        )
        self.assertEqual(
            json.loads(runner.calls[1][1]),
            {"state": "closed", "state_reason": "completed"},
        )

    def test_dispatch_workflow_sends_ref_main_and_inputs(self) -> None:
        runner = FakeRunner([""])
        GhCli("owner/repo", runner).dispatch_workflow("factory-x.yml", {"n": "3"})
        argv, stdin = runner.calls[0]
        self.assertEqual(
            argv,
            [
                "api",
                "-X",
                "POST",
                "repos/owner/repo/actions/workflows/factory-x.yml/dispatches",
                "--input",
                "-",
            ],
        )
        self.assertEqual(json.loads(stdin), {"ref": "main", "inputs": {"n": "3"}})


class ReadTests(unittest.TestCase):
    def test_list_runs_since_flattens_pages(self) -> None:
        run = {
            "id": 9,
            "name": "Factory: Dispatcher",
            "display_title": "go",
            "status": "completed",
            "conclusion": "success",
            "created_at": "2026-12-12T10:00:00Z",
            "html_url": "https://example.invalid/runs/9",
        }
        pages = [{"workflow_runs": [run]}, {"workflow_runs": [dict(run, id=10)]}]
        runner = FakeRunner([json.dumps(pages)])
        runs = GhCli("owner/repo", runner).list_runs_since("2026-12-12")
        self.assertTrue(runner.calls[0][0][-1].endswith("created=%3E%3D2026-12-12"))
        self.assertEqual([r.id for r in runs], [9, 10])
        self.assertEqual(runs[0].workflow_name, "Factory: Dispatcher")

    def test_list_comments_argv_and_mapping(self) -> None:
        item = {
            "id": 5,
            "user": {"login": "bob"},
            "author_association": "OWNER",
            "body": None,
            "created_at": "t0",
        }
        runner = FakeRunner([json.dumps([[item], [dict(item, id=6)]])])
        comments = GhCli("owner/repo", runner).list_comments(3)
        self.assertEqual(
            runner.calls[0][0],
            ["api", "--paginate", "--slurp", "repos/owner/repo/issues/3/comments?per_page=100"],
        )
        self.assertEqual(comments[0], Comment(5, "bob", "OWNER", "", "t0"))
        self.assertEqual([c.id for c in comments], [5, 6])

    def test_label_events_drops_other_events_and_maps_ghost(self) -> None:
        events = [
            {"event": "commented", "label": None, "actor": {"login": "bob"}, "created_at": "t0"},
            {
                "event": "labeled",
                "label": {"name": "factory:go"},
                "actor": None,
                "created_at": "t1",
            },
        ]
        runner = FakeRunner([json.dumps([events])])
        result = GhCli("owner/repo", runner).label_events(3)
        self.assertEqual(
            runner.calls[0][0],
            ["api", "--paginate", "--slurp", "repos/owner/repo/issues/3/events?per_page=100"],
        )
        self.assertEqual(
            result,
            [LabelEvent("labeled", "factory:go", "ghost", "User", "t1")],
        )

    def test_search_open_prs_uses_get_and_quoted_phrase(self) -> None:
        body = {"items": [{"number": 7, "body": None}]}
        runner = FakeRunner([json.dumps(body)])
        refs = GhCli("owner/repo", runner).search_open_prs_with_body("depends on")
        argv, _ = runner.calls[0]
        self.assertEqual(argv[:4], ["api", "-X", "GET", "search/issues"])
        self.assertEqual(argv[4], "-f")
        self.assertIn('"depends on"', argv[5])
        self.assertEqual([r.number for r in refs], [7])
        self.assertEqual(refs[0].head_ref, "")

    def test_list_labels_maps_description_default(self) -> None:
        runner = FakeRunner([json.dumps([[{"name": "a", "color": "ffffff"}]])])
        labels = GhCli("owner/repo", runner).list_labels()
        self.assertEqual(
            runner.calls[0][0],
            ["api", "--paginate", "--slurp", "repos/owner/repo/labels?per_page=100"],
        )
        self.assertEqual(labels,[{"name": "a", "color": "ffffff", "description": ""}])


class LabelWriteTests(unittest.TestCase):
    def test_create_label_payload(self) -> None:
        runner = FakeRunner([""])
        GhCli("owner/repo", runner).create_label("a", "ffffff", "d")
        self.assertEqual(
            runner.calls[0][0],
            ["api", "-X", "POST", "repos/owner/repo/labels", "--input", "-"],
        )
        self.assertEqual(
            json.loads(runner.calls[0][1]),
            {"name": "a", "color": "ffffff", "description": "d"},
        )

    def test_update_label_keeps_name_in_payload(self) -> None:
        runner = FakeRunner([""])
        GhCli("owner/repo", runner).update_label("a b", "000000", "e")
        argv, stdin = runner.calls[0]
        self.assertEqual(
            argv,
            ["api", "-X", "PATCH", "repos/owner/repo/labels/a%20b", "--input", "-"],
        )
        self.assertEqual(
            json.loads(stdin),
            {"new_name": "a b", "color": "000000", "description": "e"},
        )


class RunnerTests(unittest.TestCase):
    def test_subprocess_runner_parses_http_status(self) -> None:
        proc = subprocess.CompletedProcess(
            args=["gh"], returncode=1, stdout="", stderr="gh: Not Found (HTTP 404)\n"
        )
        with mock.patch("subprocess.run", return_value=proc):
            with self.assertRaises(GhError) as ctx:
                subprocess_runner(["api", "x"], None)
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(str(ctx.exception), "gh: Not Found (HTTP 404)")

    def test_subprocess_runner_returns_stdout(self) -> None:
        proc = subprocess.CompletedProcess(args=["gh"], returncode=0, stdout="[]", stderr="")
        with mock.patch("subprocess.run", return_value=proc) as run:
            self.assertEqual(subprocess_runner(["api", "x"], "{}"), "[]")
        self.assertEqual(run.call_args.args[0], ["gh", "api", "x"])

    def test_parse_time_is_utc(self) -> None:
        parsed = parse_time("2026-12-12T10:00:00Z")
        self.assertEqual(parsed.tzinfo, timezone.utc)


if __name__ == "__main__":
    unittest.main()
