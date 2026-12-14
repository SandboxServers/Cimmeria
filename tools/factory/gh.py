"""GitHub access for the event factory: dataclasses, the GitHub protocol and the gh CLI client."""

from __future__ import annotations

import json
import re
import subprocess
from dataclasses import dataclass
from datetime import datetime
from typing import Callable, Protocol
from urllib.parse import quote


@dataclass(frozen=True)
class Issue:
    """An issue or pull request as the factory sees it."""

    number: int
    title: str
    body: str
    state: str
    labels: tuple[str, ...]
    author: str
    is_pr: bool = False

    @classmethod
    def from_api(cls, d: dict) -> Issue:
        """Map a REST issue object."""
        return cls(
            number=d["number"],
            title=d["title"],
            body=d.get("body") or "",
            state=d["state"],
            labels=tuple(label["name"] for label in d.get("labels", [])),
            author=d["user"]["login"],
            is_pr="pull_request" in d,
        )


@dataclass(frozen=True)
class Comment:
    """An issue comment."""

    id: int
    author: str
    association: str
    body: str
    created_at: str

    @classmethod
    def from_api(cls, d: dict) -> Comment:
        """Map a REST comment object."""
        return cls(
            id=d["id"],
            author=d["user"]["login"],
            association=d["author_association"],
            body=d.get("body") or "",
            created_at=d["created_at"],
        )


@dataclass(frozen=True)
class LabelEvent:
    """A labeled or unlabeled issue event."""

    event: str
    label: str
    actor: str
    actor_type: str
    created_at: str

    @classmethod
    def from_api(cls, d: dict) -> LabelEvent:
        """Map a REST issue event; a null actor reads as ghost."""
        actor = d.get("actor")
        return cls(
            event=d["event"],
            label=d["label"]["name"],
            actor=actor["login"] if actor else "ghost",
            actor_type=actor.get("type", "User") if actor else "User",
            created_at=d["created_at"],
        )


@dataclass(frozen=True)
class Run:
    """A GitHub Actions workflow run."""

    id: int
    workflow_name: str
    display_title: str
    status: str
    conclusion: str | None
    created_at: str
    html_url: str

    @classmethod
    def from_api(cls, d: dict) -> Run:
        """Map a REST workflow run object."""
        return cls(
            id=d["id"],
            workflow_name=d["name"],
            display_title=d["display_title"],
            status=d["status"],
            conclusion=d.get("conclusion"),
            created_at=d["created_at"],
            html_url=d["html_url"],
        )


@dataclass(frozen=True)
class PullRef:
    """A pull request found by search; search results carry no head ref."""

    number: int
    body: str
    head_ref: str

    @classmethod
    def from_api(cls, d: dict) -> PullRef:
        """Map a search result item."""
        return cls(number=d["number"], body=d.get("body") or "", head_ref="")


class GhError(RuntimeError):
    """A failed gh call. status is the HTTP status gh printed, if any."""

    def __init__(self, message: str, status: int | None = None) -> None:
        super().__init__(message)
        self.status = status


def parse_time(s: str) -> datetime:
    """Parse an ISO 8601 timestamp with a Z suffix into an aware datetime."""
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


class GitHub(Protocol):
    """The GitHub operations the factory uses. FakeGitHub implements the same surface."""

    def get_issue(self, number: int) -> Issue: ...
    def list_issues(self, label: str | None = None, limit: int = 300) -> list[Issue]: ...
    def list_comments(self, number: int) -> list[Comment]: ...
    def label_events(self, number: int) -> list[LabelEvent]: ...
    def add_labels(self, number: int, labels: list[str]) -> None: ...
    def remove_label(self, number: int, label: str) -> None: ...
    def comment(self, number: int, body: str) -> None: ...
    def close_issue(self, number: int, reason: str = "completed") -> None: ...
    def dispatch_workflow(self, workflow_file: str, inputs: dict[str, str]) -> None: ...
    def list_runs_since(self, date: str) -> list[Run]: ...
    def search_open_prs_with_body(self, text: str) -> list[PullRef]: ...
    def list_labels(self) -> list[dict]: ...
    def create_label(self, name: str, color: str, description: str) -> None: ...
    def update_label(self, name: str, color: str, description: str) -> None: ...


Runner = Callable[[list[str], str | None], str]


def subprocess_runner(argv: list[str], stdin: str | None) -> str:
    """Run gh with the given arguments and return stdout; raise GhError on a non-zero exit."""
    proc = subprocess.run(
        ["gh", *argv],
        input=stdin,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    if proc.returncode != 0:
        stderr = proc.stderr.strip()
        match = re.search(r"HTTP (\d{3})", stderr)
        status = int(match.group(1)) if match else None
        raise GhError(stderr, status)
    return proc.stdout


class GhCli:
    """GitHub client that shells out to the gh CLI through an injected runner."""

    def __init__(self, repo: str, runner: Runner = subprocess_runner) -> None:
        self.repo = repo
        self.R = f"repos/{repo}"
        self._runner = runner

    def _json(self, argv: list[str], stdin: str | None = None) -> object:
        """Run gh and parse its JSON output; empty output gives None."""
        out = self._runner(argv, stdin)
        if not out.strip():
            return None
        return json.loads(out)

    def _pages(self, path: str) -> list:
        """Fetch every page of a list endpoint, slurped into one list of pages."""
        return self._json(["api", "--paginate", "--slurp", path]) or []

    def get_issue(self, number: int) -> Issue:
        """Fetch one issue or pull request."""
        return Issue.from_api(self._json(["api", f"{self.R}/issues/{number}"]))

    def list_issues(self, label: str | None = None, limit: int = 300) -> list[Issue]:
        """List open issues, optionally with a label, ascending, pull requests excluded."""
        path = f"{self.R}/issues?state=open&per_page=100"
        if label is not None:
            path += "&labels=" + quote(label, safe="")
        items = [item for page in self._pages(path) for item in page]
        issues = [Issue.from_api(item) for item in items if "pull_request" not in item]
        issues.sort(key=lambda issue: issue.number)
        return issues[:limit]

    def list_comments(self, number: int) -> list[Comment]:
        """List the comments on an issue, oldest first."""
        pages = self._pages(f"{self.R}/issues/{number}/comments?per_page=100")
        return [Comment.from_api(item) for page in pages for item in page]

    def label_events(self, number: int) -> list[LabelEvent]:
        """List the labeled and unlabeled events on an issue, oldest first."""
        pages = self._pages(f"{self.R}/issues/{number}/events?per_page=100")
        return [
            LabelEvent.from_api(item)
            for page in pages
            for item in page
            if item.get("event") in ("labeled", "unlabeled")
        ]

    def add_labels(self, number: int, labels: list[str]) -> None:
        """Add labels to an issue; an empty list makes no call."""
        if not labels:
            return
        self._runner(
            ["api", "-X", "POST", f"{self.R}/issues/{number}/labels", "--input", "-"],
            json.dumps({"labels": labels}),
        )

    def remove_label(self, number: int, label: str) -> None:
        """Remove a label from an issue; a label that is already absent (404) is not an error."""
        try:
            self._runner(
                ["api", "-X", "DELETE", f"{self.R}/issues/{number}/labels/{quote(label, safe='')}"],
                None,
            )
        except GhError as err:
            if err.status != 404:
                raise

    def comment(self, number: int, body: str) -> None:
        """Post a comment on an issue."""
        self._runner(
            ["api", "-X", "POST", f"{self.R}/issues/{number}/comments", "--input", "-"],
            json.dumps({"body": body}),
        )

    def close_issue(self, number: int, reason: str = "completed") -> None:
        """Close an issue with a state reason."""
        self._runner(
            ["api", "-X", "PATCH", f"{self.R}/issues/{number}", "--input", "-"],
            json.dumps({"state": "closed", "state_reason": reason}),
        )

    def dispatch_workflow(self, workflow_file: str, inputs: dict[str, str]) -> None:
        """Dispatch a workflow on ref main."""
        self._runner(
            [
                "api",
                "-X",
                "POST",
                f"{self.R}/actions/workflows/{workflow_file}/dispatches",
                "--input",
                "-",
            ],
            json.dumps({"ref": "main", "inputs": inputs}),
        )

    def list_runs_since(self, date: str) -> list[Run]:
        """List workflow runs created on or after a YYYY-MM-DD date."""
        path = f"{self.R}/actions/runs?per_page=100&created=%3E%3D" + date
        pages = self._pages(path)
        return [Run.from_api(run) for page in pages for run in page["workflow_runs"]]

    def search_open_prs_with_body(self, text: str) -> list[PullRef]:
        """Search open pull requests whose body contains a phrase."""
        query = f'repo:{self.repo} is:pr is:open in:body "{text}"'
        data = self._json(["api", "-X", "GET", "search/issues", "-f", f"q={query}"])
        return [PullRef.from_api(item) for item in data["items"]]

    def list_labels(self) -> list[dict]:
        """List the repository labels as name, color and description."""
        pages = self._pages(f"{self.R}/labels?per_page=100")
        return [
            {
                "name": item["name"],
                "color": item["color"],
                "description": item.get("description") or "",
            }
            for page in pages
            for item in page
        ]

    def create_label(self, name: str, color: str, description: str) -> None:
        """Create a repository label."""
        self._runner(
            ["api", "-X", "POST", f"{self.R}/labels", "--input", "-"],
            json.dumps({"name": name, "color": color, "description": description}),
        )

    def update_label(self, name: str, color: str, description: str) -> None:
        """Update a repository label's colour and description, keeping its name."""
        self._runner(
            ["api", "-X", "PATCH", f"{self.R}/labels/{quote(name, safe='')}", "--input", "-"],
            json.dumps({"new_name": name, "color": color, "description": description}),
        )
