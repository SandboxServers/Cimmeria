"""The loop-lint command and the structural rules LG1-LG6 and LG11-LG14 (EF-38)."""

from __future__ import annotations

import json
import re
from collections import deque
from fnmatch import fnmatchcase
from pathlib import Path
from typing import Any

import guard_limits
import loop_graph as lg
import loopguard_cycles as cyc
import loopguard_runners

# LG4: the events a factory workflow may listen to (loop-safety S1).
ALLOWED_FACTORY_EVENTS = frozenset(
    {"issues", "pull_request_target", "workflow_run", "workflow_dispatch", "schedule", "push", "pull_request"}
)
# LG2 caps (loop-safety 6.4) for the named factory workflows.
TIMEOUT_CAPS = {
    "factory-dispatcher.yml": 10,
    "factory-watchdog.yml": 5,
    "factory-checks.yml": 15,
    "factory-upkeep.yml": 15,
    "factory-materialize.yml": 10,
    "regen-docs.yml": 30,
}
RESEARCH_FILE = "factory-research.yml"
RESEARCH_AGENT_CAP = 70
RESEARCH_OTHER_CAP = 10
STAGE_TAIL_JOBS = frozenset({"prepare", "apply", "factory_finish"})
STAGE_TAIL_CAP = 10
STAGE_AGENT_EXTRA = 5
# LG11: the Dispatcher and the watchdog must never be a workflow_run listener target.
GUARDED_RUN_NAMES = frozenset({"Factory: Dispatcher", "Factory: Watchdog"})
MAX_RUN_NAMES = 10
# LG12: the watchdog's only triggers, permissions and permission ceilings.
WATCHDOG_EVENTS = frozenset({"schedule", "workflow_dispatch"})
WATCHDOG_PERMISSIONS = {"actions": "write", "issues": "write", "contents": "read"}
PERMISSION_RANK = {"none": 0, "read": 1, "write": 2}
# R11 / R12: upkeep must see every push to main, so it is exempt from the main paths rule.
PUSH_MAIN_ANY_PATH = frozenset({"factory-upkeep.yml"})
MARKER_GUARD = "!contains(github.event.comment.body,'<!--factory:')"
STAGES_PATH = Path(".github") / "factory" / "stages.json"
COMMENT_EVENTS = ("issue_comment", "issues")
LABELED_EVENTS = ("pull_request", "pull_request_target")


def _finding(rule: str, file: str, job: str, message: str) -> lg.Finding:
    """Shorthand for a finding with the rule name first."""
    return lg.Finding(rule, file, job, message)


def _in_scope(wf: lg.Workflow, manifest: lg.Manifest, limits: guard_limits.Limits) -> bool:
    """True when LG2 and LG3 apply: factory, manifest entry, or a comment, issue, run or labelled listener."""
    if limits.is_factory(wf.file) or wf.file in manifest.workflows:
        return True
    return bool(_scope_events(wf))


def _scope_events(wf: lg.Workflow) -> set[str]:
    """The events that put a workflow in the LG2/LG3 scope."""
    events: set[str] = set()
    for trigger in wf.triggers:
        if trigger.event in ("issue_comment", "issues", "workflow_run"):
            events.add(trigger.event)
        elif trigger.event in LABELED_EVENTS and "labeled" in trigger.types:
            events.add(trigger.event)
    return events


def _listens(wf: lg.Workflow, event: str) -> bool:
    """True when the workflow has a trigger for event."""
    return any(trigger.event == event for trigger in wf.triggers)


def _check_names(workflows: list[lg.Workflow]) -> list[lg.Finding]:
    """LG1: two .yml workflows that share a name (gh aw .md files are not compared)."""
    seen: dict[str, str] = {}
    findings: list[lg.Finding] = []
    for wf in workflows:
        if not wf.file.endswith(".yml") or not wf.name:
            continue
        if wf.name in seen:
            findings.append(_finding("LG1", wf.file, "", f"name '{wf.name}' is also used by {seen[wf.name]}"))
        else:
            seen[wf.name] = wf.file
    return findings


def _cap(file: str, job_id: str, stage_budgets: dict[str, int]) -> int | None:
    """The LG2 timeout cap for a job, or None when the job needs presence only."""
    if file == RESEARCH_FILE:
        return RESEARCH_AGENT_CAP if job_id == "agent" else RESEARCH_OTHER_CAP
    if file in TIMEOUT_CAPS:
        return TIMEOUT_CAPS[file]
    if file in stage_budgets:
        if job_id == "agent":
            return stage_budgets[file] + STAGE_AGENT_EXTRA
        if job_id in STAGE_TAIL_JOBS:
            return STAGE_TAIL_CAP
    return None


def _check_timeouts(wf: lg.Workflow, stage_budgets: dict[str, int]) -> list[lg.Finding]:
    """LG2: every in-scope job has a timeout, and it does not exceed its cap."""
    findings: list[lg.Finding] = []
    for job in wf.jobs:
        if job.timeout is None:
            findings.append(_finding("LG2", wf.file, job.id, "no timeout-minutes"))
            continue
        cap = _cap(wf.file, job.id, stage_budgets)
        if cap is not None and job.timeout > cap:
            findings.append(_finding("LG2", wf.file, job.id, f"timeout-minutes {job.timeout} is over the cap {cap}"))
    return findings


def _check_concurrency(wf: lg.Workflow) -> list[lg.Finding]:
    """LG3: with no workflow-level concurrency, every job needs its own."""
    if wf.concurrency:
        return []
    return [
        _finding("LG3", wf.file, job.id, "no concurrency group at workflow or job level")
        for job in wf.jobs
        if not job.concurrency
    ]


def _check_factory_triggers(wf: lg.Workflow) -> list[lg.Finding]:
    """LG4: a factory workflow listens only to the allowed events, with the exact types for issues and PR targets."""
    findings: list[lg.Finding] = []
    for trigger in wf.triggers:
        if trigger.event not in ALLOWED_FACTORY_EVENTS:
            message = f"trigger {trigger.event} is not allowed on a factory workflow"
        elif trigger.event == "issues" and trigger.types != ("labeled",):
            message = "issues must have exactly the types labeled"
        elif trigger.event == "pull_request_target" and trigger.types != ("closed",):
            message = "pull_request_target must have exactly the types closed"
        else:
            continue
        findings.append(_finding("LG4", wf.file, "", message))
    return findings


def _check_bot_guards(wf: lg.Workflow) -> list[lg.Finding]:
    """LG5: every job of a comment, issue or labelled-PR listener has a bot guard for each such event."""
    events = sorted(_scope_events(wf) & {"issue_comment", "issues", "pull_request", "pull_request_target"})
    if not events:
        return []
    findings: list[lg.Finding] = []
    for job in wf.jobs:
        missing = [event for event in events if not lg.has_bot_guard(job.if_expr, event)]
        if missing:
            findings.append(_finding("LG5", wf.file, job.id, f"no bot guard for {', '.join(missing)}"))
    return findings


def _check_marker_guard(wf: lg.Workflow) -> list[lg.Finding]:
    """LG6: a comment-triggered job skips comments that carry the factory marker."""
    if not _listens(wf, "issue_comment"):
        return []
    return [
        _finding("LG6", wf.file, job.id, "no factory marker guard on issue_comment")
        for job in wf.jobs
        if MARKER_GUARD not in lg.normalize_expr(job.if_expr)
    ]


def _check_workflow_run(wf: lg.Workflow) -> list[lg.Finding]:
    """LG11: a workflow_run listener never names the Dispatcher or the watchdog, is completed-only and names at most 10."""
    findings: list[lg.Finding] = []
    for trigger in wf.triggers:
        if trigger.event != "workflow_run":
            continue
        guarded = sorted(set(trigger.workflows) & GUARDED_RUN_NAMES)
        if guarded:
            findings.append(_finding("LG11", wf.file, "", f"workflow_run listens to {', '.join(guarded)}"))
        if trigger.types != ("completed",):
            findings.append(_finding("LG11", wf.file, "", "workflow_run must have exactly the types completed"))
        if len(trigger.workflows) > MAX_RUN_NAMES:
            findings.append(_finding("LG11", wf.file, "", f"workflow_run names more than {MAX_RUN_NAMES} workflows"))
    return findings


def _check_watchdog(wf: lg.Workflow) -> list[lg.Finding]:
    """LG12: the watchdog runs on schedule or dispatch, holds no App token, never dispatches, and has minimal permissions."""
    findings: list[lg.Finding] = []
    for trigger in wf.triggers:
        if trigger.event not in WATCHDOG_EVENTS:
            findings.append(_finding("LG12", wf.file, "", f"trigger {trigger.event} is not allowed on the watchdog"))
    if wf.permissions != {}:
        findings.append(_finding("LG12", wf.file, "", "workflow permissions must be {}"))
    for job in wf.jobs:
        if job.identity == "app":
            findings.append(_finding("LG12", wf.file, job.id, "the watchdog must not use an App token"))
        if re.search(r"gh\s+workflow\s+run|/dispatches", job.run_text):
            findings.append(_finding("LG12", wf.file, job.id, "the watchdog must not dispatch a workflow"))
        if isinstance(job.permissions, str):
            findings.append(_finding("LG12", wf.file, job.id, f"permissions {job.permissions} is not allowed"))
        elif isinstance(job.permissions, dict):
            for key, value in job.permissions.items():
                if key not in WATCHDOG_PERMISSIONS:
                    findings.append(_finding("LG12", wf.file, job.id, f"permission {key} is not allowed"))
                elif PERMISSION_RANK.get(str(value), 3) > PERMISSION_RANK[WATCHDOG_PERMISSIONS[key]]:
                    findings.append(_finding("LG12", wf.file, job.id, f"permission {key}: {value} is above the limit"))
    return findings


def _check_dispatch_generation(wf: lg.Workflow, limits: guard_limits.Limits) -> list[lg.Finding]:
    """LG13: a dispatchable factory workflow takes a generation input and names it in run-name (the watchdog is exempt, R15)."""
    if not limits.is_factory(wf.file) or wf.file == limits.watchdog_file:
        return []
    dispatches = [trigger for trigger in wf.triggers if trigger.event == "workflow_dispatch"]
    if not dispatches:
        return []
    inputs = set().union(*(trigger.inputs for trigger in dispatches))
    missing = []
    if "generation" not in inputs:
        missing.append("a generation input")
    if "generation" not in wf.run_name:
        missing.append("generation in run-name")
    if not missing:
        return []
    return [_finding("LG13", wf.file, "", f"dispatch lacks {' and '.join(missing)}")]


def _check_workflow(
    wf: lg.Workflow,
    manifest: lg.Manifest,
    stage_budgets: dict[str, int],
    limits: guard_limits.Limits,
) -> list[lg.Finding]:
    """The per-workflow rules: LG2, LG3, LG4, LG5, LG6, LG11, LG12 and LG13."""
    findings: list[lg.Finding] = []
    if _in_scope(wf, manifest, limits):
        findings += _check_timeouts(wf, stage_budgets)
        findings += _check_concurrency(wf)
    if limits.is_factory(wf.file):
        findings += _check_factory_triggers(wf)
    findings += _check_bot_guards(wf)
    findings += _check_marker_guard(wf)
    findings += _check_workflow_run(wf)
    if wf.file == limits.watchdog_file:
        findings += _check_watchdog(wf)
    findings += _check_dispatch_generation(wf, limits)
    return findings


def _reaches(start: str, goal: str, edges: list[lg.Edge]) -> bool:
    """True when goal is reachable from start over non-skipped edges."""
    adjacency: dict[str, list[str]] = {}
    for edge in edges:
        if not edge.skipped:
            adjacency.setdefault(edge.src, []).append(edge.dst)
    seen = {start}
    queue: deque[str] = deque([start])
    while queue:
        node = queue.popleft()
        if node == goal:
            return True
        for nxt in adjacency.get(node, ()):
            if nxt not in seen:
                seen.add(nxt)
                queue.append(nxt)
    return False


def _declared_cycle(manifest: lg.Manifest, loaded: set[str], first: str, second: str) -> bool:
    """True when an active cycles entry (all its names loaded) holds both workflows."""
    for raw in manifest.cycles:
        entry = raw if isinstance(raw, dict) else {}
        path = [str(name) for name in (entry.get("path") or [])]
        if path and all(name in loaded for name in path) and first in path and second in path:
            return True
    return False


def _check_push_paths(
    workflows: list[lg.Workflow],
    manifest: lg.Manifest,
    edges: list[lg.Edge],
    limits: guard_limits.Limits,
) -> list[lg.Finding]:
    """LG14: push triggers name a branch, pushes to main name paths (except upkeep), and writer overlaps are declared."""
    findings: list[lg.Finding] = []
    for wf in workflows:
        if not limits.is_factory(wf.file):
            continue
        for trigger in wf.triggers:
            if trigger.event != "push":
                continue
            if not trigger.branches:
                findings.append(_finding("LG14", wf.file, "", "push trigger has no branches"))
            elif wf.file not in PUSH_MAIN_ANY_PATH and not trigger.paths:
                if any(fnmatchcase("main", branch) for branch in trigger.branches):
                    findings.append(_finding("LG14", wf.file, "", "push to main has no paths"))
    findings += _check_writer_overlaps(workflows, manifest, edges, limits)
    return findings


def _check_writer_overlaps(
    workflows: list[lg.Workflow],
    manifest: lg.Manifest,
    edges: list[lg.Edge],
    limits: guard_limits.Limits,
) -> list[lg.Finding]:
    """LG14 clause 3 (R11): a writer's writes_paths overlap a factory push listener that reaches it, undeclared."""
    by_file = {wf.file: wf for wf in workflows}
    loaded = set(by_file)
    findings: list[lg.Finding] = []
    for writer, raw in manifest.workflows.items():
        entry = raw if isinstance(raw, dict) else {}
        writes = tuple(str(path) for path in (entry.get("writes_paths") or []))
        if not writes:
            continue
        for edge in edges:
            if edge.src != writer or edge.dst == writer or not edge.via.startswith("push:"):
                continue
            listener = by_file.get(edge.dst)
            if listener is None or not limits.is_factory(listener.file):
                continue
            overlaps = any(
                trigger.event == "push" and trigger.paths and lg.paths_overlap(trigger.paths, writes)
                for trigger in listener.triggers
            )
            if not overlaps or not _reaches(listener.file, writer, edges):
                continue
            if _declared_cycle(manifest, loaded, writer, listener.file):
                continue
            message = f"writes_paths overlap the push paths of {listener.file}, which reaches {writer}"
            findings.append(_finding("LG14", writer, "", message))
    return findings


def check_structure(
    workflows: list[lg.Workflow],
    manifest: lg.Manifest,
    stage_budgets: dict[str, int],
    limits: guard_limits.Limits,
) -> list[lg.Finding]:
    """The structural rules LG1-LG6 and LG11-LG14 over the loaded workflows and manifest."""
    findings = _check_names(workflows)
    for wf in workflows:
        findings += _check_workflow(wf, manifest, stage_budgets, limits)
    edges = lg.build_edges(workflows, manifest)
    findings += _check_push_paths(workflows, manifest, edges, limits)
    return findings


def _stage_budgets(root: Path) -> dict[str, int]:
    """The agent budget of each stage workflow, from .github/factory/stages.json ({} when absent)."""
    path = root / STAGES_PATH
    if not path.is_file():
        return {}
    stages: list[dict[str, Any]] = json.loads(path.read_text(encoding="utf-8"))
    return {str(stage["workflow"]): int(stage["timeout_minutes"]) for stage in stages}


def _sort_key(finding: lg.Finding) -> tuple[int, str, str, str]:
    """Findings sort by rule number, file, job and message."""
    return (int(finding.rule[2:]), finding.file, finding.job, finding.message)


def _render(finding: lg.Finding) -> str:
    """One output line: LG<n> <file>[:<job>] <message>."""
    target = f"{finding.file}:{finding.job}" if finding.job else finding.file
    return f"{finding.rule} {target} {finding.message}"


def _unparsed(findings: list[lg.Finding], file: str, exc: Exception) -> int:
    """Print the findings and the failed status for a config file that does not parse (LG1); returns 1."""
    text = str(exc)
    detail = text.splitlines()[0] if text else type(exc).__name__
    findings.append(_finding("LG1", file, "", f"does not parse: {detail}"))
    findings.sort(key=_sort_key)
    for finding in findings:
        print(_render(finding))
    print(f"status=failed findings={len(findings)}")
    return 1


def run(args: Any, gh: Any, settings: Any, now: Any = None) -> int:
    """The loop-lint command: print every finding, then the status line; 0 when clean, 1 with findings, 2 without PyYAML."""
    root = Path(args.root) if getattr(args, "root", None) else Path(__file__).resolve().parents[2]
    try:
        workflows, findings = lg.load_dir(root)
    except ImportError:
        print("status=error reason=pyyaml-missing")
        return 2
    try:
        manifest = lg.load_manifest(root)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        return _unparsed(findings, lg.MANIFEST_PATH.as_posix(), exc)
    try:
        stage_budgets = _stage_budgets(root)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        return _unparsed(findings, STAGES_PATH.as_posix(), exc)
    limits = guard_limits.load(root, {})
    findings += check_structure(workflows, manifest, stage_budgets, limits)
    findings += cyc.check_cycles(workflows, lg.build_edges(workflows, manifest), manifest, root)
    findings += loopguard_runners.check_runners(workflows, limits)
    findings.sort(key=_sort_key)
    for finding in findings:
        print(_render(finding))
    if findings:
        print(f"status=failed findings={len(findings)}")
        return 1
    print("status=ok findings=0")
    return 0
