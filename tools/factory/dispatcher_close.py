"""Close an issue once every factory pull request for it has merged (the close half of the Dispatcher)."""

from __future__ import annotations

import re
from argparse import Namespace
from datetime import datetime
from pathlib import Path

from config import Settings
from escalate import say
from gh import GitHub

FACTORY_PREFIX = "factory/"


def _first_line(body: str) -> str:
    """The first line of a pull request body, after leading whitespace, stripped."""
    return body.lstrip().split("\n", 1)[0].strip()


def run(args: Namespace, gh: GitHub, settings: Settings, now: datetime | None = None) -> int:
    """Close the linked issue when the merged pull request was the last open factory PR for it."""
    if args.merged != "true":
        print("status=skip reason=not-merged")
        return 0
    if args.same_repo != "true":
        print("status=skip reason=fork")
        return 0
    if not args.head_ref.startswith(FACTORY_PREFIX):
        print("status=skip reason=not-factory")
        return 0
    try:
        body = Path(args.pr_body_file).read_text(encoding="utf-8")
    except FileNotFoundError:
        print("status=skip reason=no-body")
        return 0
    first = _first_line(body)
    match = re.fullmatch(rf"Factory-Issue: https://github\.com/{re.escape(settings.repo)}/issues/(\d+)", first)
    if match is None:
        print("status=skip reason=no-line")
        return 0
    number = int(match.group(1))
    issue = gh.get_issue(number)
    if issue.state == "closed":
        print("status=skip reason=closed")
        return 0
    others = [
        pr
        for pr in gh.search_open_prs_with_body(first)
        if pr.number != args.pr and _first_line(pr.body) == first
    ]
    if others:
        listed = ", ".join(f"#{pr.number}" for pr in others)
        say(gh, number, f"PR #{args.pr} merged. Still open: {listed}.")
        print("status=ok closed=-")
        return 0
    say(gh, number, f"Closed: every factory PR for this issue has merged (the last was #{args.pr}).")
    gh.close_issue(number)
    print(f"status=ok closed={number}")
    return 0
