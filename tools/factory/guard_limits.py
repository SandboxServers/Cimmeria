"""Breaker limits for the event factory: defaults, the repo file and env overrides (LS-05).

The limits file is `.github/factory/loop-limits.json`. A repo variable
`FACTORY_BREAKER_<KEY>` overrides each top-level integer key, and
`FACTORY_BREAKER_WATCHDOG_<KEY>` each watchdog key. Lists and dicts have no override.
"""

from __future__ import annotations

import copy
import fnmatch
import json
from dataclasses import dataclass, fields
from pathlib import Path
from typing import Mapping

LIMITS_FILE = Path(".github", "factory", "loop-limits.json")

DEFAULTS: dict = {
    "runs_per_hour": {
        "factory-dispatcher.yml": 40,
        "factory-upkeep.yml": 20,
        "factory-materialize.yml": 6,
        "regen-docs.yml": 4,
        "factory-research.yml": 2,
        "factory-*.lock.yml": 12,
    },
    "factory_runs_per_hour": 100,
    "issue_runs_per_hour": 6,
    "issue_runs_per_day": 20,
    "same_workflow_issue_per_hour": 3,
    "colo_runner_labels": ["cimmeria-linux", "cimmeria-linux-quick", "cimmeria-windows"],
    "max_generation": 6,
    "rate_floor": 500,
    "quota_pct_per_hour": 25,
    "watchdog": {
        "factory_runs_per_hour": 200,
        "repo_runs_per_hour": 600,
        "factory_run_minutes_per_day": 1500,
    },
    "factory_workflows": ["factory-*.yml", "factory-*.lock.yml", "regen-docs.yml"],
    "watchdog_file": "factory-watchdog.yml",
}

# Top-level integer keys, each overridable by `FACTORY_BREAKER_<KEY>`.
_INT_KEYS = tuple(key for key, value in DEFAULTS.items() if isinstance(value, int))
# Watchdog keys, each overridable by `FACTORY_BREAKER_WATCHDOG_<KEY>`.
_WATCHDOG_KEYS = tuple(DEFAULTS["watchdog"])
# Keys read as tuples rather than as the raw JSON list.
_TUPLE_KEYS = ("colo_runner_labels", "factory_workflows")


@dataclass(frozen=True)
class Limits:
    """The effective breaker limits. Build one with `load`."""

    runs_per_hour: dict
    factory_runs_per_hour: int
    issue_runs_per_hour: int
    issue_runs_per_day: int
    same_workflow_issue_per_hour: int
    colo_runner_labels: tuple
    max_generation: int
    rate_floor: int
    quota_pct_per_hour: int
    watchdog: dict
    factory_workflows: tuple
    watchdog_file: str

    @classmethod
    def from_mapping(cls, data: Mapping) -> Limits:
        """Build the limits from a plain mapping shaped like `DEFAULTS`."""
        values = {}
        for field in fields(cls):
            value = copy.deepcopy(data[field.name])
            if field.name in _TUPLE_KEYS:
                value = tuple(value)
            values[field.name] = value
        return cls(**values)

    def as_dict(self) -> dict:
        """Return the limits as a plain dict, shaped like `DEFAULTS`."""
        out = {}
        for field in fields(self):
            value = getattr(self, field.name)
            out[field.name] = list(value) if field.name in _TUPLE_KEYS else copy.deepcopy(value)
        return out

    def limit_for(self, file: str) -> int | None:
        """Return the runs-per-hour limit of a workflow file, or None.

        An exact key wins; otherwise the first glob key that matches.
        """
        if file in self.runs_per_hour:
            return self.runs_per_hour[file]
        for pattern, limit in self.runs_per_hour.items():
            if fnmatch.fnmatchcase(file, pattern):
                return limit
        return None

    def is_factory(self, file: str) -> bool:
        """Return True when a workflow file matches a factory workflow glob."""
        return any(fnmatch.fnmatchcase(file, pattern) for pattern in self.factory_workflows)


def load(root: str | Path, env: Mapping[str, str]) -> Limits:
    """Read the limits file under `root`, then apply the env overrides.

    An absent file means `DEFAULTS`. Raises ValueError when an override is not a
    positive integer.
    """
    path = Path(root) / LIMITS_FILE
    data = copy.deepcopy(DEFAULTS)
    if path.is_file():
        data.update(json.loads(path.read_text(encoding="utf-8")))
    for key in _INT_KEYS:
        name = "FACTORY_BREAKER_" + key.upper()
        if name in env:
            data[key] = _positive_int(name, env[name])
    for key in _WATCHDOG_KEYS:
        name = "FACTORY_BREAKER_WATCHDOG_" + key.upper()
        if name in env:
            data["watchdog"][key] = _positive_int(name, env[name])
    return Limits.from_mapping(data)


def _positive_int(name: str, raw: str) -> int:
    """Parse an override, or raise ValueError naming the variable."""
    message = f"{name}: not a positive integer"
    try:
        value = int(raw)
    except ValueError:
        raise ValueError(message) from None
    if value <= 0:
        raise ValueError(message)
    return value
