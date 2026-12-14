"""Dispatcher release and sweep: a finished stage run releases its issue, and a stuck issue is escalated."""

from __future__ import annotations

import argparse
import re
from datetime import datetime, timedelta, timezone

import config
from config import ACTIVE, Settings
from escalate import escalate
from gh import GitHub, LabelEvent, parse_time

# The title of a stage run, with the optional " g<k>" generation suffix (A4).
_TITLE_RE = re.compile(r"Factory: ([A-Za-z][A-Za-z ]*) #(\d+)(?: g\d{1,3})?")
_GENERATION_RE = re.compile(r" g\d{1,3}$")
_LIVE = {"queued", "in_progress", "waiting", "requested", "pending"}
_GRACE = timedelta(minutes=30)


def run_release(
    args: argparse.Namespace, gh: GitHub, settings: Settings, now: datetime | None = None
) -> int:
    """Release the issue of a finished stage run. Works during a Stop, so `settings.enabled` is not read."""
    m = _TITLE_RE.fullmatch(args.title.strip())
    if m is None:
        print("status=skip reason=title")
        return 0
    stage = next((s for s in config.load_stages(settings.config_dir) if s.name == m.group(1)), None)
    if stage is None:
        print("status=skip reason=stage")
        return 0
    n = int(m.group(2))
    if ACTIVE not in gh.get_issue(n).labels:
        print("status=ok released=- reason=not-active")
        return 0
    run_url = getattr(args, "run_url", "") or ""
    if args.conclusion == "success":
        escalate(
            gh,
            n,
            "human",
            why=f"{stage.workflow_name} finished green but did not record a result on this issue.",
            check="The apply job's log in the run.",
            run_url=run_url,
        )
    else:
        escalate(
            gh,
            n,
            "human",
            why=f"{stage.workflow_name} ended with conclusion `{args.conclusion}`.",
            check=(
                "The failed job in the run log. For a timeout, the stage's turn and minute budget "
                "in .github/factory/stages.json."
            ),
            run_url=run_url,
        )
    print(f"status=ok released={n}")
    return 0


def run_sweep(args: argparse.Namespace, gh: GitHub, settings: Settings, now: datetime | None = None) -> int:
    """Escalate each active issue that holds `factory:active` with no live run and no recent label."""
    now = now or datetime.now(timezone.utc)
    active = gh.list_issues(ACTIVE)
    if not active:
        print("status=ok swept=-")
        return 0
    runs = gh.list_runs_since((now - timedelta(days=1)).date().isoformat())
    live = {_GENERATION_RE.sub("", r.display_title) for r in runs if r.status in _LIVE}
    stages = config.load_stages(settings.config_dir)
    swept = []
    for issue in active:
        n = issue.number
        t = _last_active_label(gh.label_events(n))
        if t is not None and now - parse_time(t.created_at) < _GRACE:
            continue
        if any(s.display_title(n) in live for s in stages):
            continue
        escalate(
            gh,
            n,
            "human",
            why="No factory run is in progress for this issue, but it still holds a run (`factory:active`).",
            check="The issue's latest Factory run in the Actions tab.",
        )
        swept.append(str(n))
    print(f"status=ok swept={','.join(swept) or '-'}")
    return 0


def _last_active_label(events: list[LabelEvent]) -> LabelEvent | None:
    """The last `labeled` event for `factory:active`, or None."""
    labeled = [e for e in events if e.event == "labeled" and e.label == ACTIVE]
    return labeled[-1] if labeled else None
