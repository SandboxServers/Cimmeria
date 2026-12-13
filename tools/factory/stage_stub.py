"""Dry-run stage stub: writes the proposal and outcome a stage would, with no model call and no GitHub write."""

from __future__ import annotations

import json
from argparse import Namespace
from datetime import datetime
from pathlib import Path

import config
from config import OUTCOME_SCHEMA, PROPOSALS_SCHEMA
from gh import GitHub

DRY_RUN_TEXT = "Dry run: this stage ran without calling a model. Nothing was decided."


def run(args: Namespace, gh: GitHub | None, settings: config.Settings, now: datetime | None = None) -> int:
    """Write proposals.json and outcome.json for a dry run; refuses unless FACTORY_DRY_RUN is "true"."""
    if settings.dry_run == "fail":
        print("status=error reason=dry-run-fail")
        return 1
    if settings.dry_run != "true":
        print("status=error reason=not-dry-run")
        return 2
    stage = config.find_stage(config.load_stages(settings.config_dir), args.stage)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    _write_json(
        out / "proposals.json",
        {
            "schema": PROPOSALS_SCHEMA,
            "stage": stage.key,
            "comment": f"### Factory: {stage.name}\n\n{DRY_RUN_TEXT}",
            "labels_add": [],
            "labels_remove": [],
            "noop": True,
        },
    )
    _write_json(
        out / "outcome.json",
        {"schema": OUTCOME_SCHEMA, "outcome": "success", "summary": "dry run", "aic": 0},
    )
    print("status=ok mode=dry-run")
    return 0


def _write_json(path: Path, data: object) -> None:
    """Write UTF-8 JSON with LF line endings, unescaped text, two-space indent and a trailing newline."""
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
