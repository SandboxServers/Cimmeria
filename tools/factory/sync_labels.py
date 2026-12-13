"""Compare the repository labels with labels.json, and create or update the ones that differ."""

from __future__ import annotations

from argparse import Namespace
from datetime import datetime

from config import Settings, load_labels
from gh import GitHub


def _differs(current: dict, wanted: dict) -> bool:
    """True if the repository label's colour or description is not what labels.json says."""
    same_color = (current["color"] or "").lower() == wanted["color"].lower()
    same_text = (current["description"] or "") == (wanted["description"] or "")
    return not (same_color and same_text)


def run(args: Namespace, gh: GitHub, settings: Settings, now: datetime | None = None) -> int:
    """Print the label plan; with --apply, carry it out. Labels are never deleted or renamed."""
    wanted = load_labels(settings.config_dir)
    have = {label["name"].lower(): label for label in gh.list_labels()}
    # Each entry is (action, wanted label, name the repository currently uses), so an update
    # addresses the existing label even when only its case differs from labels.json.
    plan: list[tuple[str, dict, str]] = []
    for label in wanted:
        current = have.get(label["name"].lower())
        if current is None:
            plan.append(("create", label, label["name"]))
        elif _differs(current, label):
            plan.append(("update", label, current["name"]))
    for action, label, _ in plan:
        print(f"{action} {label['name']}")
    if args.apply:
        for action, label, existing_name in plan:
            if action == "create":
                gh.create_label(label["name"], label["color"], label["description"])
            else:
                gh.update_label(existing_name, label["color"], label["description"])
    created = sum(1 for action, _, _ in plan if action == "create")
    updated = len(plan) - created
    applied = "true" if args.apply else "false"
    print(f"status=ok create={created} update={updated} applied={applied}")
    return 0
