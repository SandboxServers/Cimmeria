"""Dispatcher admit: start queued issues in free slots, under owner-only admission, a concurrency limit and a daily cap."""

from __future__ import annotations

import argparse
import re
from datetime import datetime, timedelta, timezone

import config
import escalate
from config import ACTIVE, BLOCKED, GO, PAUSED, USAGE, Settings
from gh import GhError, GitHub, Issue, LabelEvent, parse_time

PAUSE_LIMIT = timedelta(hours=24)
_BLOCKER_RE = re.compile(r"(?im)^\s*blocked by:\s*#(\d+)\b")


def run(args: argparse.Namespace, gh: GitHub, settings: Settings, now: datetime | None = None) -> int:
    """Admit what fits in the free slots and today's budget, then tell the event issue why it waits. Returns 0."""
    now = now or datetime.now(timezone.utc)
    if not settings.enabled:
        print("status=skip reason=disabled")
        return 0
    stages = config.load_stages(settings.config_dir)
    event_issue = getattr(args, "event_issue", None)
    generation = str(getattr(args, "generation", 0) or 0)
    today = now.date().isoformat()

    free = settings.max_concurrent - len(gh.list_issues(ACTIVE))
    names = {stage.workflow_name for stage in stages}
    used = sum(
        1
        for run_ in gh.list_runs_since(today)
        if run_.workflow_name in names and run_.created_at[:10] == today
    )
    budget = settings.daily_runs - used

    admitted: list[int] = []
    for issue in _candidates(gh):
        if free <= 0 or budget <= 0 or settings.max_concurrent <= 0:
            break
        if _consider(gh, settings, stages, issue, generation, now):
            admitted.append(issue.number)
            free -= 1
            budget -= 1

    if event_issue is not None and event_issue not in admitted and GO in gh.get_issue(event_issue).labels:
        reason = _queued_reason(settings, free, budget)
        escalate.say(
            gh,
            event_issue,
            f"Queued: {reason}. It starts by itself when a run finishes; the Dispatcher also checks hourly.",
        )
    listed = ",".join(str(number) for number in admitted) or "-"
    print(f"status=ok admitted={listed} free={free} budget={budget}")
    return 0


def _candidates(gh: GitHub) -> list[Issue]:
    """Paused issues first, then queued ones, each ascending; issues already active or marked usage are dropped."""
    paused = gh.list_issues(PAUSED)
    seen = {issue.number for issue in paused}
    queued = [issue for issue in gh.list_issues(GO) if issue.number not in seen]
    return [issue for issue in paused + queued if ACTIVE not in issue.labels and USAGE not in issue.labels]


def _consider(
    gh: GitHub,
    settings: Settings,
    stages: list[config.Stage],
    issue: Issue,
    generation: str,
    now: datetime,
) -> bool:
    """Run the admit checks on one issue. Returns True when its stage was dispatched."""
    number = issue.number
    labels = set(issue.labels)

    if GO in labels and PAUSED not in labels:
        if escalate.is_escalated(labels):
            label = next(value for value in escalate.KINDS.values() if value in labels)
            gh.remove_label(number, GO)
            escalate.say(
                gh,
                number,
                f"This issue is waiting on a person: it carries `{label}`. Remove that label first, then add `factory:go` again.",
            )
            return False
        last = _last_labeled(gh, number, GO)
        if last is None or last.actor_type == "Bot" or last.actor.lower() not in settings.admitters:
            gh.remove_label(number, GO)
            escalate.say(
                gh,
                number,
                "Only a factory admitter can start the factory on an issue, so `factory:go` was removed.",
            )
            return False

    if PAUSED in labels:
        paused_at = _last_labeled(gh, number, PAUSED)
        if paused_at is not None and now - parse_time(paused_at.created_at) > PAUSE_LIMIT:
            escalate.escalate(
                gh,
                number,
                "human",
                why="The subscription usage limit stayed reached for 24 hours.",
                check="The owner's Claude usage, FACTORY_MAX_CONCURRENT and the quota settings.",
            )
            return False

    open_blockers = [
        blocker
        for blocker in (int(text) for text in _BLOCKER_RE.findall(issue.body))
        if gh.get_issue(blocker).state == "open"
    ]
    if open_blockers:
        if BLOCKED not in labels:
            gh.add_labels(number, [BLOCKED])
            escalate.say(gh, number, f"Waiting for #{open_blockers[0]} to close before starting.")
        return False
    if BLOCKED in labels:
        gh.remove_label(number, BLOCKED)

    stage = next((s for s in stages if s.enabled and s.auto and s.marker not in labels), None)
    if stage is None:
        gh.remove_label(number, GO)
        gh.remove_label(number, PAUSED)
        escalate.say(
            gh,
            number,
            "Every enabled factory stage has already run on this issue, so there is nothing to start.",
        )
        return False

    gh.add_labels(number, [ACTIVE])
    gh.remove_label(number, GO)
    gh.remove_label(number, PAUSED)
    try:
        gh.dispatch_workflow(stage.workflow, {"issue": str(number), "generation": generation})
    except GhError as error:
        escalate.escalate(
            gh,
            number,
            "human",
            why=f"Starting {stage.workflow_name} failed: {error}"[:300],
            check="The factory App's Actions permission, and that the workflow file exists on main.",
        )
        return False
    escalate.say(
        gh,
        number,
        f"Started **{stage.name}**. Runs: https://github.com/{settings.repo}/actions/workflows/{stage.workflow}",
    )
    return True


def _last_labeled(gh: GitHub, number: int, label: str) -> LabelEvent | None:
    """The most recent "labeled" event for `label` on the issue, or None when there is none."""
    found = [event for event in gh.label_events(number) if event.event == "labeled" and event.label == label]
    return found[-1] if found else None


def _queued_reason(settings: Settings, free: int, budget: int) -> str:
    """Why an event issue that still carries factory:go is waiting; the first true reason wins."""
    if settings.max_concurrent <= 0:
        return "the factory is paused"
    if free <= 0:
        return f"all {settings.max_concurrent} concurrent run(s) are busy"
    if budget <= 0:
        return f"today's cap of {settings.daily_runs} runs is reached (it resets at 00:00 UTC)"
    return "other issues are ahead of it"
