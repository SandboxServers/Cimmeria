"""Runner routing rule LG15 for the loop lint (loop-safety section 6.6 and 7.2, D-EF39, EF-69)."""

from __future__ import annotations

import fnmatch
import re

from guard_limits import Limits
from loop_graph import Finding, Workflow

ROUTE_TERM = "startsWith(github.head_ref||github.ref_name,'factory/')"
RESEARCH = ("factory-research.yml", "agent", "self-hosted,Windows,cimmeria-lab")
_FACTORY_HEAD = "factory/c1-w1"
_REACHABLE_EVENTS = ("pull_request", "pull_request_target", "workflow_call")
_MAIN_ONLY = "github.ref=='refs/heads/main'"


def norm(s: str) -> str:
    """Drop all whitespace and turn double quotes into single quotes."""
    return re.sub(r"\s+", "", s).replace('"', "'")


def head_reachable(wf: Workflow) -> bool:
    """Return True when a factory head (a branch under `factory/`) can trigger the workflow."""
    for trigger in wf.triggers:
        if trigger.event in _REACHABLE_EVENTS:
            return True
        if trigger.event == "push" and (
            not trigger.branches
            or any(fnmatch.fnmatchcase(_FACTORY_HEAD, glob) for glob in trigger.branches)
        ):
            return True
    return False


def _job_findings(wf: Workflow, job, reachable: bool, limits: Limits) -> list[Finding]:
    """Return the LG15 findings of one job."""
    r = norm(job.runs_on)
    colo = any(label in r for label in limits.colo_runner_labels)
    if (wf.file, job.id) == RESEARCH[:2]:
        if r == RESEARCH[2]:
            return []
        message = "research agent must run on self-hosted,Windows,cimmeria-lab"
    elif limits.is_factory(wf.file):
        if "${{" in r:
            message = "factory job runs-on must be a literal"
        elif colo or "self-hosted" in r or "cimmeria-lab" in r:
            message = f"factory job on a self-hosted runner: {job.runs_on}"
        else:
            return []
    elif "cimmeria-lab" in r:
        message = "cimmeria-lab outside the research agent"
    elif reachable and colo and ROUTE_TERM not in r and _MAIN_ONLY not in norm(job.if_expr):
        message = "colo runner without the factory-head route"
    else:
        return []
    return [Finding("LG15", wf.file, job.id, message)]


def check_runners(workflows: list[Workflow], limits: Limits) -> list[Finding]:
    """Return the LG15 findings for every job, sorted by file, job and message."""
    findings: list[Finding] = []
    for wf in workflows:
        reachable = head_reachable(wf)
        for job in wf.jobs:
            findings.extend(_job_findings(wf, job, reachable, limits))
    return sorted(findings, key=lambda f: (f.file, f.job, f.message))
