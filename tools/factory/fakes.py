"""In-memory GitHub for the factory tests: every gh.GitHub method, with no network and no gh."""

from __future__ import annotations

from dataclasses import replace

from gh import Comment, GhError, Issue, LabelEvent, PullRef, Run


class FakeGitHub:
    """Implements the gh.GitHub protocol in memory. Every write is appended to `calls`."""

    bot_login = "factory[bot]"
    now_iso = "2026-12-12T12:00:00Z"

    def __init__(self, repo: str = "owner/repo") -> None:
        self.repo = repo
        self.issues: dict[int, Issue] = {}
        self.comments: dict[int, list[Comment]] = {}
        self.events: dict[int, list[LabelEvent]] = {}
        self.runs: list[Run] = []
        self.prs: list[PullRef] = []
        self.labels: dict[str, dict] = {}
        self.calls: list[tuple] = []
        self.fail_dispatch: bool = False
        self.fail_on: str | None = None

    # Test helpers: set up state without recording a call.

    def add_issue(
        self,
        number: int,
        title: str = "t",
        body: str = "",
        labels: tuple[str, ...] | list[str] = (),
        author: str = "someone",
        state: str = "open",
    ) -> Issue:
        """Add an issue with the given labels and return it."""
        issue = Issue(number, title, body, state, tuple(labels), author)
        self.issues[number] = issue
        self.comments.setdefault(number, [])
        self.events.setdefault(number, [])
        return issue

    def add_event(
        self,
        number: int,
        label: str,
        actor: str,
        actor_type: str = "User",
        event: str = "labeled",
        at: str = "2026-12-12T11:00:00Z",
    ) -> None:
        """Append a label event to an issue's history."""
        self.events.setdefault(number, []).append(LabelEvent(event, label, actor, actor_type, at))

    def add_run(
        self,
        workflow_name: str,
        display_title: str,
        status: str = "completed",
        conclusion: str | None = "success",
        created_at: str = "2026-12-12T10:00:00Z",
    ) -> Run:
        """Add a workflow run and return it."""
        run_id = len(self.runs) + 1
        run = Run(
            run_id,
            workflow_name,
            display_title,
            status,
            conclusion,
            created_at,
            f"https://github.com/{self.repo}/actions/runs/{run_id}",
        )
        self.runs.append(run)
        return run

    def add_pr(self, number: int, body: str, head_ref: str = "factory/1-x") -> None:
        """Add an open pull request reference."""
        self.prs.append(PullRef(number, body, head_ref))

    def labels_of(self, number: int) -> set[str]:
        """The labels an issue carries now."""
        return set(self.get_issue(number).labels)

    def comments_of(self, number: int) -> list[str]:
        """The comment bodies on an issue, oldest first."""
        return [comment.body for comment in self.comments.get(number, [])]

    # gh.GitHub protocol.

    def get_issue(self, number: int) -> Issue:
        """Return the issue, or raise GhError with status 404 when it is unknown."""
        if number not in self.issues:
            raise GhError("not found", status=404)
        return self.issues[number]

    def list_issues(self, label: str | None = None, limit: int = 300) -> list[Issue]:
        """Open issues (not pull requests) carrying `label`, ascending, cut to `limit`."""
        found = [
            issue
            for issue in sorted(self.issues.values(), key=lambda issue: issue.number)
            if issue.state == "open" and not issue.is_pr and (label is None or label in issue.labels)
        ]
        return found[:limit]

    def list_comments(self, number: int) -> list[Comment]:
        """Comments on an issue, oldest first."""
        self.get_issue(number)
        return list(self.comments.get(number, []))

    def label_events(self, number: int) -> list[LabelEvent]:
        """Label events on an issue, oldest first."""
        self.get_issue(number)
        return list(self.events.get(number, []))

    def add_labels(self, number: int, labels: list[str]) -> None:
        """Add labels. Like GhCli, a non-empty list is one recorded write even when nothing is new; events only for new labels."""
        self._check_fail("add_labels")
        if not labels:
            return
        issue = self.get_issue(number)
        added: list[str] = []
        for label in labels:
            if label not in issue.labels and label not in added:
                added.append(label)
        if added:
            self.issues[number] = replace(issue, labels=issue.labels + tuple(added))
            for label in added:
                self._record_event(number, "labeled", label)
        self.calls.append(("add_labels", number, list(labels)))

    def remove_label(self, number: int, label: str) -> None:
        """Remove a label. An absent label or an unknown issue is a silent no-op, as GhCli swallows the 404; the call is always recorded."""
        self._check_fail("remove_label")
        issue = self.issues.get(number)
        if issue is not None and label in issue.labels:
            self.issues[number] = replace(
                issue, labels=tuple(name for name in issue.labels if name != label)
            )
            self._record_event(number, "unlabeled", label)
        self.calls.append(("remove_label", number, label))

    def comment(self, number: int, body: str) -> None:
        """Append a comment authored by the bot."""
        self._check_fail("comment")
        self.get_issue(number)
        thread = self.comments.setdefault(number, [])
        thread.append(Comment(len(thread) + 1, self.bot_login, "NONE", body, self.now_iso))
        self.calls.append(("comment", number, body))

    def close_issue(self, number: int, reason: str = "completed") -> None:
        """Mark the issue closed. The reason is accepted and not stored."""
        self._check_fail("close_issue")
        issue = self.get_issue(number)
        self.issues[number] = replace(issue, state="closed")
        self.calls.append(("close_issue", number))

    def dispatch_workflow(self, workflow_file: str, inputs: dict[str, str]) -> None:
        """Record a dispatch of `workflow_file`. With `fail_dispatch` set it raises 422 instead."""
        self._check_fail("dispatch_workflow")
        if self.fail_dispatch:
            raise GhError("dispatch failed", status=422)
        self.calls.append(("dispatch", workflow_file, dict(inputs)))

    def list_runs_since(self, date: str) -> list[Run]:
        """Runs created on or after `date` (YYYY-MM-DD)."""
        return [run for run in self.runs if run.created_at[:10] >= date]

    def search_open_prs_with_body(self, text: str) -> list[PullRef]:
        """Pull requests whose body contains `text`."""
        return [pr for pr in self.prs if text in pr.body]

    def list_labels(self) -> list[dict]:
        """Repository labels as {"name", "color", "description"} dicts."""
        return list(self.labels.values())

    def create_label(self, name: str, color: str, description: str) -> None:
        """Create or overwrite a repository label."""
        self._check_fail("create_label")
        self.labels[name] = {"name": name, "color": color, "description": description}
        self.calls.append(("create_label", name))

    def update_label(self, name: str, color: str, description: str) -> None:
        """Update a repository label."""
        self._check_fail("update_label")
        self.labels[name] = {"name": name, "color": color, "description": description}
        self.calls.append(("update_label", name))

    def _check_fail(self, method: str) -> None:
        """Raise the injected 500 when `fail_on` names this write method."""
        if self.fail_on == method:
            raise GhError("boom", status=500)

    def _record_event(self, number: int, event: str, label: str) -> None:
        """Append a label event by the bot, stamped with `now_iso`."""
        self.events.setdefault(number, []).append(
            LabelEvent(event, label, self.bot_login, "Bot", self.now_iso)
        )
