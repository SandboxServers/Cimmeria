"""Cycle, dispatch and gh aw rules of the loop lint: LG7, LG8, LG9 and LG10 (EF-37)."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Iterable

import loop_graph as lg

MAX_CYCLES = 1000
BOUNDS = ("generation", "run-cap", "state-transition")
GH_AW_FORBIDDEN_ON_KEYS = frozenset({"reaction", "status-comment", "bots"})
WRITER_IDENTITIES = ("app", "deploy-key")
FACTORY_FINISH_JOB = "factory_finish"
DISPATCH_RE = re.compile(
    r"gh workflow run\s+[\"']?([\w.-]+\.ya?ml)|actions/workflows/([\w.-]+\.ya?ml)/dispatches"
)
CROSS_REPO_FLAG_RE = re.compile(r"gh workflow run(?:\\\r?\n|[^\n])*?(?:\s-R|--repo)")
CROSS_REPO_PATH_RE = re.compile(r"repos/([^/\s\"']+)/[^/\s\"']+/(?:actions/workflows/|dispatches)")
TEST_REF_RE = re.compile(r"^(\w+)\.(\w+)\.(\w+)$")


def _walk(
    start: str,
    node: str,
    path: list[str],
    adjacency: dict[str, set[str]],
    found: list[tuple[str, ...]],
) -> None:
    """Extend path from node; a step back to start closes a cycle, and nodes below start are skipped."""
    for nxt in sorted(adjacency.get(node, ())):
        if len(found) >= MAX_CYCLES:
            return
        if nxt == start:
            found.append(tuple(path))
        elif nxt > start and nxt not in path:
            path.append(nxt)
            _walk(start, nxt, path, adjacency, found)
            path.pop()


def simple_cycles(edges: Iterable[lg.Edge]) -> list[tuple[str, ...]]:
    """Every simple cycle of the non-skipped, non-self edges; each starts at its smallest node."""
    adjacency: dict[str, set[str]] = {}
    for edge in edges:
        if not edge.skipped and edge.src != edge.dst:
            adjacency.setdefault(edge.src, set()).add(edge.dst)
    found: list[tuple[str, ...]] = []
    for start in sorted(adjacency):
        _walk(start, start, [start], adjacency, found)
    return found


def _test_exists(root: Path, ref: str) -> bool:
    """True when module.Class.method names `class Class` and `def method(` in tools/factory/module.py."""
    match = TEST_REF_RE.match(ref)
    if match is None:
        return False
    module, cls, method = match.groups()
    path = root / "tools" / "factory" / f"{module}.py"
    if not path.is_file():
        return False
    text = path.read_text(encoding="utf-8")
    has_class = re.search(rf"^class {re.escape(cls)}\b", text, re.MULTILINE)
    has_method = re.search(rf"^\s*def {re.escape(method)}\(", text, re.MULTILINE)
    return has_class is not None and has_method is not None


def _check_lg8(
    workflows: list[lg.Workflow], edges: list[lg.Edge], manifest: lg.Manifest, root: Path
) -> list[lg.Finding]:
    """LG8: undeclared cycles, stale entries, bad bounds and missing tests (R6: inactive entries are ignored)."""
    loaded = {wf.file for wf in workflows}
    active: list[tuple[list[str], dict[str, Any]]] = []
    for raw in manifest.cycles:
        entry = raw if isinstance(raw, dict) else {}
        path = [str(name) for name in (entry.get("path") or [])]
        if all(name in loaded for name in path):
            active.append((path, entry))
    findings: list[lg.Finding] = []
    matched: set[int] = set()
    for cycle in simple_cycles(edges):
        nodes = frozenset(cycle)
        hits = {index for index, (path, _) in enumerate(active) if frozenset(path) == nodes}
        if not hits:
            loop = " -> ".join((*cycle, cycle[0]))
            findings.append(lg.Finding("LG8", cycle[0], "", f"undeclared cycle {loop}"))
        matched |= hits
    for index, (path, entry) in enumerate(active):
        file = path[0] if path else ""
        if index not in matched:
            findings.append(lg.Finding("LG8", file, "", f"stale cycle entry {' -> '.join(path)}"))
        bound = entry.get("bound")
        if bound not in BOUNDS:
            findings.append(lg.Finding("LG8", file, "", f"bad bound: {bound!r}"))
        test = str(entry.get("test", ""))
        if not _test_exists(root, test):
            findings.append(lg.Finding("LG8", file, "", f"missing test {test}"))
    return findings


def _check_lg9(workflows: list[lg.Workflow], manifest: lg.Manifest) -> list[lg.Finding]:
    """LG9: writers need a manifest entry; static and cross-repo dispatches must be declared."""
    findings: list[lg.Finding] = []
    for wf in workflows:
        raw = manifest.workflows.get(wf.file)
        entry = raw if isinstance(raw, dict) else {}
        emits = {str(emit) for emit in (entry.get("emits") or [])}
        writes = any(job.identity in WRITER_IDENTITIES for job in wf.jobs)
        if writes and wf.file not in manifest.workflows:
            findings.append(lg.Finding("LG9", wf.file, "", "writer has no manifest entry"))
        for job in wf.jobs:
            targets = {first or second for first, second in DISPATCH_RE.findall(job.run_text)}
            for target in sorted(targets):
                if f"dispatch:{target}" not in emits:
                    findings.append(lg.Finding("LG9", wf.file, job.id, f"undeclared dispatch {target}"))
            if _cross_repo(job.run_text):
                findings.append(lg.Finding("LG9", wf.file, job.id, "cross-repo dispatch"))
    return findings


def _cross_repo(run_text: str) -> bool:
    """True when a run step dispatches with -R or --repo, or to a repos/<owner>/<repo>/ path not held in a shell variable."""
    if CROSS_REPO_FLAG_RE.search(run_text):
        return True
    return any(not owner.startswith("$") for owner in CROSS_REPO_PATH_RE.findall(run_text))


def _find_keys(value: Any, names: frozenset[str]) -> set[str]:
    """Every key named in names at any depth of a parsed YAML value."""
    found: set[str] = set()
    if isinstance(value, dict):
        for key, item in value.items():
            if key in names:
                found.add(str(key))
            found |= _find_keys(item, names)
    elif isinstance(value, list):
        for item in value:
            found |= _find_keys(item, names)
    return found


def _gh_aw_findings(wf: lg.Workflow, front: dict[str, Any]) -> list[lg.Finding]:
    """LG10 for one gh aw source: its triggers, its on map, its safe outputs and its credit cap."""
    findings: list[lg.Finding] = []
    for trigger in wf.triggers:
        if trigger.event != "workflow_dispatch":
            findings.append(lg.Finding("LG10", wf.file, "", f"trigger {trigger.event} is not workflow_dispatch"))
    raw_on = front.get("on", front.get(True))
    for key in sorted(_find_keys(raw_on, GH_AW_FORBIDDEN_ON_KEYS)):
        findings.append(lg.Finding("LG10", wf.file, "", f"on: map has {key}"))
    safe = front.get("safe-outputs")
    if safe is not None and not (isinstance(safe, dict) and safe.get("staged") is True):
        findings.append(lg.Finding("LG10", wf.file, "", "safe-outputs not staged: true"))
    if not _find_keys(front, frozenset({"max-ai-credits"})):
        findings.append(lg.Finding("LG10", wf.file, "", "no max-ai-credits"))
    return findings


def _check_lg10(workflows: list[lg.Workflow]) -> list[lg.Finding]:
    """LG10: gh aw sources stay dispatch-only and staged; locks keep App tokens in factory_finish."""
    findings: list[lg.Finding] = []
    for wf in workflows:
        if wf.gh_aw_frontmatter is not None:
            findings += _gh_aw_findings(wf, wf.gh_aw_frontmatter)
        elif wf.file.endswith(".lock.yml"):
            for job in wf.jobs:
                if job.identity == "app" and job.id != FACTORY_FINISH_JOB:
                    findings.append(lg.Finding("LG10", wf.file, job.id, "App token outside factory_finish"))
    return findings


def check_cycles(
    workflows: list[lg.Workflow],
    edges: list[lg.Edge],
    manifest: lg.Manifest,
    root: str | Path,
) -> list[lg.Finding]:
    """Run LG7 (self-edges), LG8 (cycle allowlist), LG9 (dispatch and writers) and LG10 (gh aw rules)."""
    findings = [
        lg.Finding("LG7", edge.src, "", f"self-edge via {edge.via}")
        for edge in edges
        if edge.src == edge.dst and not edge.skipped
    ]
    findings += _check_lg8(workflows, edges, manifest, Path(root))
    findings += _check_lg9(workflows, manifest)
    findings += _check_lg10(workflows)
    return findings
