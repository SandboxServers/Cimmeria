"""Event factory settings, stage and label config, and small file helpers."""

from __future__ import annotations

import json
import re
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

GO, ACTIVE, BLOCKED, PAUSED = "factory:go", "factory:active", "factory:blocked", "factory:paused-quota"
RESEARCH, USAGE = "factory:research", "factory:usage"
CONTEXT_SCHEMA = "cimmeria-factory-context/1"
PROPOSALS_SCHEMA = "cimmeria-factory-proposals/1"
OUTCOME_SCHEMA = "cimmeria-factory-outcome/1"
REPO_ROOT = Path(__file__).resolve().parents[2]

STAGE_FIELDS = ("key", "name", "workflow", "marker", "model", "max_turns", "timeout_minutes", "tools", "enabled")
STAGE_KEY_RE = re.compile(r"^[a-z]+$")
MODEL_RE = re.compile(r"^[a-z0-9.-]+$")
WORKFLOW_RE = re.compile(r"^factory-[a-z]+(\.lock)?\.yml$")
COLOR_RE = re.compile(r"^[0-9a-f]{6}$")


@dataclass(frozen=True)
class Settings:
    """Factory settings read from the environment (repo variables and the workflow's GitHub context)."""

    enabled: bool  # FACTORY_ENABLED.strip().lower() == "true"
    max_concurrent: int  # FACTORY_MAX_CONCURRENT; missing or "" -> 5; not an int, or negative -> 0
    daily_runs: int  # FACTORY_DAILY_RUNS; missing or "" -> 20; not an int, or negative -> 0
    quota_5h: int  # FACTORY_QUOTA_5H; missing or "" -> 200; bad -> 0 (0 turns that window's check off)
    quota_7d: int  # FACTORY_QUOTA_7D; missing or "" -> 2000; bad -> 0 (0 = off)
    quota_pause_pct: int  # FACTORY_QUOTA_PAUSE_PCT; missing, "" or bad -> 80; clamped to 1..100
    quota_default_aic: int  # FACTORY_QUOTA_DEFAULT_AIC; missing, "" or bad -> 10 (charged for a run reporting 0)
    actor: str  # GITHUB_ACTOR stripped and lowercased, default ""
    admitters: frozenset[str]  # FACTORY_ADMITTERS split on ",", stripped, lowercased, empties dropped
    dry_run: str  # FACTORY_DRY_RUN lowercased and stripped if "true" or "fail", else ""
    bot_login: str  # FACTORY_BOT_LOGIN, default ""
    repo: str  # GITHUB_REPOSITORY, default ""
    run_url: str  # FACTORY_RUN_URL, default ""
    event_name: str  # GITHUB_EVENT_NAME, default ""
    event_path: str  # GITHUB_EVENT_PATH, default ""
    github_output: str  # GITHUB_OUTPUT, default ""
    config_dir: Path  # FACTORY_CONFIG_DIR, default REPO_ROOT / ".github" / "factory"


@dataclass(frozen=True)
class Stage:
    """One agent stage, read from stages.json."""

    key: str
    name: str
    workflow: str
    marker: str
    model: str
    max_turns: int
    timeout_minutes: int
    tools: tuple[str, ...]
    enabled: bool
    auto: bool = True  # optional key; False = admit never picks it as "the next stage" (research)
    writes: bool = False  # optional key; True = changes files, so admit applies path claims (C11)

    @property
    def workflow_name(self) -> str:
        """The name of the stage's workflow run, as GitHub shows it."""
        return "Factory: " + self.name

    def display_title(self, issue: int) -> str:
        """The run title for this stage on one issue."""
        return f"Factory: {self.name} #{issue}"


def load_settings(env: Mapping[str, str]) -> Settings:
    """Build the settings from an environment mapping; bad values fall back as C2 says."""
    admitters = frozenset(
        part.strip().lower() for part in env.get("FACTORY_ADMITTERS", "").split(",") if part.strip()
    )
    dry_run = env.get("FACTORY_DRY_RUN", "").strip().lower()
    config_override = env.get("FACTORY_CONFIG_DIR", "")
    return Settings(
        enabled=env.get("FACTORY_ENABLED", "").strip().lower() == "true",
        max_concurrent=_read_int(env, "FACTORY_MAX_CONCURRENT", 5, 0),
        daily_runs=_read_int(env, "FACTORY_DAILY_RUNS", 20, 0),
        quota_5h=_read_int(env, "FACTORY_QUOTA_5H", 200, 0),
        quota_7d=_read_int(env, "FACTORY_QUOTA_7D", 2000, 0),
        quota_pause_pct=min(100, max(1, _read_int(env, "FACTORY_QUOTA_PAUSE_PCT", 80, 80))),
        quota_default_aic=_read_int(env, "FACTORY_QUOTA_DEFAULT_AIC", 10, 10),
        actor=env.get("GITHUB_ACTOR", "").strip().lower(),
        admitters=admitters,
        dry_run=dry_run if dry_run in ("true", "fail") else "",
        bot_login=env.get("FACTORY_BOT_LOGIN", ""),
        repo=env.get("GITHUB_REPOSITORY", ""),
        run_url=env.get("FACTORY_RUN_URL", ""),
        event_name=env.get("GITHUB_EVENT_NAME", ""),
        event_path=env.get("GITHUB_EVENT_PATH", ""),
        github_output=env.get("GITHUB_OUTPUT", ""),
        config_dir=Path(config_override) if config_override else REPO_ROOT / ".github" / "factory",
    )


def _read_int(env: Mapping[str, str], name: str, default: int, bad: int) -> int:
    """An int from one variable: missing or empty gives default, a non-int or a negative gives bad."""
    raw = env.get(name, "").strip()
    if raw == "":
        return default
    try:
        value = int(raw)
    except ValueError:
        return bad
    return bad if value < 0 else value


def load_stages(config_dir: Path) -> list[Stage]:
    """Read stages.json in file order; ValueError names the first bad field."""
    entries = _read_json(config_dir / "stages.json")
    if not isinstance(entries, list):
        raise ValueError("stages.json must be a JSON array")
    return [_stage_from_entry(entry) for entry in entries]


def _stage_from_entry(entry: object) -> Stage:
    """Validate one stages.json object and build the Stage."""
    fields = _object(entry, "stage")
    for field in STAGE_FIELDS:
        if field not in fields:
            raise ValueError(f"stage field missing: {field}")
    key = _text(fields, "key")
    if not STAGE_KEY_RE.fullmatch(key):
        raise ValueError(f"stage key must match ^[a-z]+$: {key!r}")
    model = _text(fields, "model")
    if not MODEL_RE.fullmatch(model):
        raise ValueError(f"stage model must match ^[a-z0-9.-]+$: {model!r}")
    marker = _text(fields, "marker")
    if not marker.startswith("factory:"):
        raise ValueError(f"stage marker must start with factory: {marker!r}")
    workflow = _text(fields, "workflow")
    if not WORKFLOW_RE.fullmatch(workflow):
        raise ValueError(f"stage workflow must match ^factory-[a-z]+(\\.lock)?\\.yml$: {workflow!r}")
    tools = fields["tools"]
    if not isinstance(tools, list) or not all(isinstance(tool, str) for tool in tools):
        raise ValueError("stage field tools must be a list of strings")
    return Stage(
        key=key,
        name=_text(fields, "name"),
        workflow=workflow,
        marker=marker,
        model=model,
        max_turns=_int_in(fields, "max_turns", 1, 200),
        timeout_minutes=_int_in(fields, "timeout_minutes", 1, 120),
        tools=tuple(tools),
        enabled=_bool(fields, "enabled", None),
        auto=_bool(fields, "auto", True),
        writes=_bool(fields, "writes", False),
    )


def find_stage(stages: list[Stage], key: str) -> Stage:
    """The stage with this key; KeyError if there is none."""
    for stage in stages:
        if stage.key == key:
            return stage
    raise KeyError(key)


def load_labels(config_dir: Path) -> list[dict]:
    """Read labels.json; ValueError on a duplicate name or a colour that is not six lowercase hex digits."""
    entries = _read_json(config_dir / "labels.json")
    if not isinstance(entries, list):
        raise ValueError("labels.json must be a JSON array")
    seen: set[str] = set()
    labels: list[dict] = []
    for entry in entries:
        fields = _object(entry, "label")
        name = _text(fields, "name")
        color = _text(fields, "color")
        if name in seen:
            raise ValueError(f"duplicate label: {name}")
        if not COLOR_RE.fullmatch(color):
            raise ValueError(f"label colour must be six lowercase hex digits: {name} {color!r}")
        seen.add(name)
        labels.append({"name": name, "color": color, "description": _text(fields, "description")})
    return labels


def load_path_list(path: Path) -> list[str]:
    """The non-blank, non-comment lines of a path list, stripped."""
    lines = path.read_text(encoding="utf-8").splitlines()
    return [line.strip() for line in lines if line.strip() and not line.strip().startswith("#")]


def write_output(settings: Settings, key: str, value: str) -> None:
    """Append key=value to the GITHUB_OUTPUT file, if the workflow set one."""
    if not settings.github_output:
        return
    with open(settings.github_output, "a", encoding="utf-8", newline="") as handle:
        handle.write(f"{key}={value}\n")


def run_id(settings: Settings) -> str:
    """The workflow run id: the last path segment of the run URL, or "local"."""
    if not settings.run_url:
        return "local"
    return settings.run_url.rstrip("/").rsplit("/", 1)[-1] or "local"


def _read_json(path: Path) -> object:
    """Parse a UTF-8 JSON file."""
    return json.loads(path.read_text(encoding="utf-8"))


def _object(value: object, what: str) -> dict:
    """Require a JSON object."""
    if not isinstance(value, dict):
        raise ValueError(f"{what} entry must be a JSON object")
    return value


def _text(fields: dict, field: str) -> str:
    """Require a string field."""
    value = fields[field]
    if not isinstance(value, str):
        raise ValueError(f"field {field} must be a string")
    return value


def _int_in(fields: dict, field: str, low: int, high: int) -> int:
    """Require an int (not a bool) within low..high."""
    value = fields[field]
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"field {field} must be an int in {low}..{high}: {value!r}")
    return value


def _bool(fields: dict, field: str, default: bool | None) -> bool:
    """Require a JSON bool; a missing field takes default (None means the field is required)."""
    if field not in fields:
        if default is None:
            raise ValueError(f"stage field missing: {field}")
        return default
    value = fields[field]
    if not isinstance(value, bool):
        raise ValueError(f"field {field} must be a JSON bool: {value!r}")
    return value
