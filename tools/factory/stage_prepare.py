"""Stage prepare: write the context folder a stage reads, and say whether the issue is active."""

from __future__ import annotations

import json
from argparse import Namespace
from datetime import datetime, timezone
from pathlib import Path

import config
from config import ACTIVE, CONTEXT_SCHEMA
from escalate import DISPATCHER_HEADER
from gh import Comment, GitHub

BODY_LIMIT = 30000
COMMENT_BUDGET = 30000
OPEN_ISSUES_LIMIT = 300
TRUNCATED_NOTE = "\n\n[truncated by the factory]"
TRUSTED_ASSOCIATIONS = frozenset({"OWNER", "MEMBER", "COLLABORATOR"})


def run(args: Namespace, gh: GitHub, settings: config.Settings, now: datetime | None = None) -> int:
    """Write factory-context/ for one issue, or write nothing when the issue is not an open, active issue."""
    stage = config.find_stage(config.load_stages(settings.config_dir), args.stage)
    issue = gh.get_issue(args.issue)
    proceed = ACTIVE in issue.labels and issue.state == "open" and not issue.is_pr
    config.write_output(settings, "proceed", "true" if proceed else "false")
    if not proceed:
        print("status=skip reason=not-active")
        return 0
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    body, body_cut = _cut_body(issue.body)
    comments, comments_cut = _kept_comments(gh.list_comments(issue.number), settings.bot_login)
    others = [
        {"number": other.number, "title": other.title}
        for other in gh.list_issues(None, limit=OPEN_ISSUES_LIMIT)
        if other.number != issue.number
    ]
    stamp = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    _write_json(
        out / "issue.json",
        {
            "number": issue.number,
            "title": issue.title,
            "body": body,
            "labels": list(issue.labels),
            "author": issue.author,
        },
    )
    _write_json(out / "comments.json", comments)
    _write_json(out / "open-issues.json", others)
    _write_json(
        out / "meta.json",
        {
            "schema": CONTEXT_SCHEMA,
            "stage": stage.key,
            "issue": issue.number,
            "repo": settings.repo,
            "run_url": settings.run_url,
            "truncated": body_cut or comments_cut,
            "prepared_at": stamp.strftime("%Y-%m-%dT%H:%M:%SZ"),
        },
    )
    print("status=ok proceed=true files=4")
    return 0


def _cut_body(body: str) -> tuple[str, bool]:
    """The issue body, cut to BODY_LIMIT characters with a note; and whether it was cut."""
    if len(body) <= BODY_LIMIT:
        return body, False
    return body[:BODY_LIMIT] + TRUNCATED_NOTE, True


def _kept_comments(comments: list[Comment], bot_login: str) -> tuple[list[dict], bool]:
    """The comments an agent may read, oldest first, within the budget; and whether an eligible one was cut."""
    eligible = [
        comment
        for comment in comments
        if (comment.author == bot_login or comment.association in TRUSTED_ASSOCIATIONS)
        and not comment.body.startswith(DISPATCHER_HEADER)
    ]
    kept: list[Comment] = []
    total = 0
    for comment in reversed(eligible):
        if total + len(comment.body) > COMMENT_BUDGET:
            break
        total += len(comment.body)
        kept.append(comment)
    kept.reverse()
    records = [
        {"author": c.author, "association": c.association, "created_at": c.created_at, "body": c.body}
        for c in kept
    ]
    return records, len(kept) < len(eligible)


def _write_json(path: Path, data: object) -> None:
    """Write UTF-8 JSON with LF line endings, unescaped text, two-space indent and a trailing newline."""
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
