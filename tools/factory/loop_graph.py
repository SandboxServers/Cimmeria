"""Workflow model and edge builder for the loop lint (loop-safety section 7.1, EF-35)."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from fnmatch import fnmatchcase
from pathlib import Path
from typing import Any

MANIFEST_PATH = Path(".github") / "factory" / "loop-graph.json"
WORKFLOW_DIR = Path(".github") / "workflows"
APP_ACTION = "actions/create-github-app-token@"
DEFAULT_TYPES = {
    "pull_request": ("opened", "synchronize", "reopened"),
    "pull_request_target": ("opened", "synchronize", "reopened"),
}
GUARDS = (
    "sender.type!='Bot'",
    "comment.user.type!='Bot'",
    "sender.type=='User'",
    "!endsWith(github.actor,'[bot]')",
    "sender.login!=vars.FACTORY_BOT_LOGIN",
)
_SCOPE = re.compile(r"github\.event_name!='([^']+)'\|\|\(?$")


@dataclass(frozen=True)
class Trigger:
    """One event a workflow listens to, with its filters."""

    event: str
    types: tuple[str, ...]
    branches: tuple[str, ...]
    paths: tuple[str, ...]
    workflows: tuple[str, ...]
    inputs: tuple[str, ...]


@dataclass(frozen=True)
class Job:
    """One job, reduced to the fields the lint reads."""

    id: str
    if_expr: str
    timeout: int | None
    concurrency: str | None
    identity: str
    runs_on: str
    run_text: str
    uses: tuple[str, ...]
    permissions: dict | str | None


@dataclass(frozen=True)
class Workflow:
    """One workflow file (or a gh aw source, which has no jobs)."""

    file: str
    name: str
    triggers: tuple[Trigger, ...]
    jobs: tuple[Job, ...]
    concurrency: str | None
    run_name: str
    gh_aw_frontmatter: dict | None
    permissions: dict | str | None


@dataclass(frozen=True)
class Edge:
    """A possible trigger from one workflow run to another."""

    src: str
    dst: str
    via: str
    skipped: bool


@dataclass(frozen=True)
class Finding:
    """One lint finding; rule is "LG<n>"."""

    rule: str
    file: str
    job: str
    message: str


@dataclass(frozen=True)
class Manifest:
    """The declared effects in loop-graph.json."""

    workflows: dict[str, dict]
    cycles: list[dict]


def _yaml() -> Any:
    """Import PyYAML on first use; a missing module raises ImportError to the caller."""
    import yaml

    return yaml


def _text(value: Any) -> str:
    """A scalar as one line of text; an absent value is the empty string."""
    if value is None:
        return ""
    return " ".join(str(value).split())


def _strings(value: Any) -> tuple[str, ...]:
    """A string or a list of strings as a tuple; anything else is empty."""
    if isinstance(value, str):
        return (value,)
    if isinstance(value, list):
        return tuple(str(item) for item in value)
    return ()


def _mapping(value: Any) -> dict:
    """The value when it is a mapping, else an empty dict."""
    return value if isinstance(value, dict) else {}


def _permissions(value: Any) -> dict | str | None:
    """permissions as written: None when absent or empty, the mapping, else the scalar text (write-all, read-all)."""
    if value is None:
        return None
    if isinstance(value, dict):
        return value
    return _text(value)


def _concurrency(value: Any) -> str | None:
    """A concurrency string, or the group of a concurrency map."""
    if isinstance(value, dict):
        value = value.get("group")
    return None if value is None else str(value)


def _timeout(value: Any) -> int | None:
    """A timeout-minutes integer; an expression or anything else is None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, str) and value.strip().isdigit():
        return int(value.strip())
    return None


def _runs_on(value: Any) -> str:
    """runs-on as text; a label list is joined with commas."""
    if isinstance(value, list):
        return ",".join(str(label) for label in value)
    return _text(value)


def _identity(steps: list[dict[str, Any]]) -> str:
    """app for an App token step, deploy-key for an ssh-key checkout, else token."""
    if any(str(step.get("uses", "")).startswith(APP_ACTION) for step in steps):
        return "app"
    if any("ssh-key" in _mapping(step.get("with")) for step in steps):
        return "deploy-key"
    return "token"


def _on_value(doc: dict[str, Any]) -> Any:
    """The trigger block; PyYAML reads an unquoted on: key as True."""
    return doc["on"] if "on" in doc else doc.get(True)


def _trigger(event: str, body: Any) -> Trigger:
    """One trigger from its event name and its (possibly empty) filter map."""
    body = _mapping(body)
    inputs = body.get("inputs") if event == "workflow_dispatch" else None
    return Trigger(
        event=event,
        types=_strings(body.get("types")),
        branches=_strings(body.get("branches")),
        paths=_strings(body.get("paths")),
        workflows=_strings(body.get("workflows")),
        inputs=tuple(str(key) for key in _mapping(inputs)),
    )


def _triggers(raw: Any) -> tuple[Trigger, ...]:
    """Normalise the four forms of on: (map, list, string, absent) to Trigger objects."""
    if isinstance(raw, dict):
        return tuple(_trigger(str(event), body) for event, body in raw.items())
    if isinstance(raw, list):
        return tuple(_trigger(str(event), None) for event in raw)
    if isinstance(raw, str):
        return (_trigger(raw, None),)
    return ()


def _job(job_id: str, body: Any) -> Job:
    """One job from its YAML map; steps supply uses, run text and identity."""
    body = _mapping(body)
    steps = [step for step in (body.get("steps") or []) if isinstance(step, dict)]
    runs = [str(step["run"]) for step in steps if step.get("run") is not None]
    return Job(
        id=job_id,
        if_expr=_text(body.get("if")),
        timeout=_timeout(body.get("timeout-minutes")),
        concurrency=_concurrency(body.get("concurrency")),
        identity=_identity(steps),
        runs_on=_runs_on(body.get("runs-on")),
        run_text="\n".join(runs),
        uses=tuple(str(step["uses"]) for step in steps if "uses" in step),
        permissions=_permissions(body.get("permissions")),
    )


def _load_yaml_mapping(text: str) -> dict[str, Any]:
    """Parse YAML text that must be a mapping at its top level."""
    doc = _yaml().safe_load(text)
    if not isinstance(doc, dict):
        raise ValueError("top level is not a mapping")
    return doc


def load_workflow(path: Path) -> Workflow:
    """Parse one workflow YAML file; raises on bad YAML or a non-mapping top level."""
    doc = _load_yaml_mapping(Path(path).read_text(encoding="utf-8"))
    jobs = _mapping(doc.get("jobs"))
    return Workflow(
        file=Path(path).name,
        name=_text(doc.get("name")),
        triggers=_triggers(_on_value(doc)),
        jobs=tuple(_job(str(job_id), body) for job_id, body in jobs.items()),
        concurrency=_concurrency(doc.get("concurrency")),
        run_name=_text(doc.get("run-name")),
        gh_aw_frontmatter=None,
        permissions=_permissions(doc.get("permissions")),
    )


def load_frontmatter(path: Path, text: str) -> Workflow:
    """Parse a gh aw source: the YAML frontmatter between the first two --- lines."""
    lines = text.splitlines()
    end = next((i for i in range(1, len(lines)) if lines[i].rstrip() == "---"), None)
    if end is None:
        raise ValueError("frontmatter has no closing ---")
    front = _load_yaml_mapping("\n".join(lines[1:end]))
    return Workflow(
        file=Path(path).name,
        name=_text(front.get("name")),
        triggers=_triggers(_on_value(front)),
        jobs=(),
        concurrency=_concurrency(front.get("concurrency")),
        run_name="",
        gh_aw_frontmatter=front,
        permissions=_permissions(front.get("permissions")),
    )


def _lg1(file: str, exc: Exception) -> Finding:
    """The LG1 finding for a file that does not parse."""
    detail = (str(exc).splitlines() or [type(exc).__name__])[0]
    return Finding("LG1", file, "", f"does not parse: {detail}")


def load_dir(root: str | Path) -> tuple[list[Workflow], list[Finding]]:
    """Load every workflow YAML and gh aw source under root; bad files become LG1 findings."""
    yaml = _yaml()
    folder = Path(root) / WORKFLOW_DIR
    workflows: list[Workflow] = []
    findings: list[Finding] = []
    if not folder.is_dir():
        return workflows, findings
    for path in sorted(folder.glob("*.yml")):
        try:
            workflows.append(load_workflow(path))
        except (OSError, ValueError, yaml.YAMLError) as exc:
            findings.append(_lg1(path.name, exc))
    for path in sorted(folder.glob("*.md")):
        try:
            text = path.read_text(encoding="utf-8")
            if text.splitlines()[:1] != ["---"]:
                continue
            workflows.append(load_frontmatter(path, text))
        except (OSError, ValueError, yaml.YAMLError) as exc:
            findings.append(_lg1(path.name, exc))
    return workflows, findings


def load_manifest(root: str | Path) -> Manifest:
    """Read loop-graph.json under root; an absent file is an empty manifest."""
    path = Path(root) / MANIFEST_PATH
    if not path.is_file():
        return Manifest({}, [])
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError(f"{path.name} top level is not an object")
    return Manifest(
        workflows=dict(_mapping(data.get("workflows"))),
        cycles=list(data.get("cycles") or []),
    )


_GUARD_SCOPE_PREFIX = "github.event."


def normalize_expr(text: str) -> str:
    """An expression with no whitespace and single quotes (the form the LG6, LG9 and LG15 comparisons use)."""
    return re.sub(r"\s+", "", text).replace('"', "'")


def has_bot_guard(if_expr: str, event: str | None = None) -> bool:
    """True when the if: expression carries an unscoped bot guard, or one scoped to event."""
    text = normalize_expr(if_expr)
    for guard in GUARDS:
        for match in re.finditer(re.escape(guard), text):
            before = text[: match.start()]
            if before.endswith(_GUARD_SCOPE_PREFIX):
                before = before[: -len(_GUARD_SCOPE_PREFIX)]
            scope = _SCOPE.search(before)
            if scope is None or scope.group(1) == event:
                return True
    return False


def _segment(path: str) -> str:
    """The last path segment of a glob."""
    return path.rsplit("/", 1)[-1]


def _double_star(pattern: str) -> bool:
    """True for a glob that starts with ** and so matches any directory."""
    return pattern == "**" or pattern.startswith("**/")


def _glob_overlap(x: str, y: str) -> bool:
    """True when two path globs can match a common path (a conservative test)."""
    if x == y or fnmatchcase(x, y) or fnmatchcase(y, x):
        return True
    if _double_star(x) and fnmatchcase(_segment(y), _segment(x)):
        return True
    if _double_star(y) and fnmatchcase(_segment(x), _segment(y)):
        return True
    if x.endswith("/**") and y.startswith(x[:-2]):
        return True
    return y.endswith("/**") and x.startswith(y[:-2])


def paths_overlap(a: tuple[str, ...], b: tuple[str, ...]) -> bool:
    """True when either list is empty, or any pair of globs overlaps."""
    if not a or not b:
        return True
    return any(_glob_overlap(x, y) for x in a for y in b)


def _has_dispatch(wf: Workflow) -> bool:
    """True when the workflow can be started by workflow_dispatch."""
    return any(trigger.event == "workflow_dispatch" for trigger in wf.triggers)


def _skipped(wf: Workflow, event: str) -> bool:
    """True when every job of the destination is bot-guarded for event (a job-less file is not)."""
    return bool(wf.jobs) and all(has_bot_guard(job.if_expr, event) for job in wf.jobs)


def _default_identity(wf: Workflow) -> str:
    """The identity a manifest entry gets when it names none: the strongest job identity."""
    identities = {job.identity for job in wf.jobs}
    for name in ("app", "deploy-key"):
        if name in identities:
            return name
    return "token"


def _branch_overlap(branches: tuple[str, ...], glob: str) -> bool:
    """True when a listener's branch filter (empty = all) overlaps a branch glob."""
    return not branches or any(
        branch == glob or fnmatchcase(glob, branch) or fnmatchcase(branch, glob)
        for branch in branches
    )


def _event_edges(
    src: str, event: str, typ: str, workflows: list[Workflow], via: str
) -> list[Edge]:
    """Edges from src to every listener of event and type; pull_request also reaches pull_request_target."""
    edges: list[Edge] = []
    for wf in workflows:
        for trigger in wf.triggers:
            reached = trigger.event == event or (
                event == "pull_request" and trigger.event == "pull_request_target"
            )
            if not reached:
                continue
            allowed = trigger.types or DEFAULT_TYPES.get(trigger.event, ())
            if allowed and typ not in allowed:
                continue
            edges.append(Edge(src, wf.file, via, _skipped(wf, trigger.event)))
    return edges


def _push_edges(
    src: str, glob: str, writes: tuple[str, ...], workflows: list[Workflow], via: str
) -> list[Edge]:
    """Edges from src to every push listener whose branch and path filters overlap the push."""
    return [
        Edge(src, wf.file, via, False)
        for wf in workflows
        for trigger in wf.triggers
        if trigger.event == "push"
        and _branch_overlap(trigger.branches, glob)
        and paths_overlap(trigger.paths, writes)
    ]


def _emit_edges(
    src: str, identity: str, writes: tuple[str, ...], emit: str, workflows: list[Workflow]
) -> list[Edge]:
    """The edges one manifest emit produces (see loop-safety 7.1 for the rules)."""
    by_file = {wf.file: wf for wf in workflows}
    kind, _, arg = emit.partition(":")
    if kind in ("dispatch", "rerun"):
        target = by_file.get(arg)
        if target is None or (kind == "dispatch" and not _has_dispatch(target)):
            return []
        return [Edge(src, target.file, emit, False)]
    if identity not in ("app", "deploy-key"):
        return []
    if kind == "push":
        edges = _push_edges(src, arg, writes, workflows, emit)
        if arg != "main":
            edges += _event_edges(src, "pull_request", "synchronize", workflows, emit)
        return edges
    event, _, typ = emit.partition(".")
    return _event_edges(src, event, typ, workflows, emit)


def build_edges(workflows: list[Workflow], manifest: Manifest) -> list[Edge]:
    """All trigger edges between loaded workflows, sorted by (src, dst, via) and de-duplicated."""
    edges: set[Edge] = set()
    for listener in workflows:
        for trigger in listener.triggers:
            if trigger.event != "workflow_run":
                continue
            for source in workflows:
                if source.name and source.name in trigger.workflows:
                    edges.add(Edge(source.file, listener.file, "workflow_run", False))
    for file, raw in manifest.workflows.items():
        source = next((wf for wf in workflows if wf.file == file), None)
        if source is None:
            continue
        entry = _mapping(raw)
        identity = entry.get("identity") or _default_identity(source)
        writes = _strings(entry.get("writes_paths"))
        for emit in _strings(entry.get("emits")):
            edges.update(_emit_edges(source.file, identity, writes, emit, workflows))
    return sorted(edges, key=lambda edge: (edge.src, edge.dst, edge.via, edge.skipped))
