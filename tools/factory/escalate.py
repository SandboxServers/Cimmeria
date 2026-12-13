"""Escalation: the only module that sets a factory:needs-* label, and the Dispatcher's comments."""

from __future__ import annotations

from gh import GitHub
from config import ACTIVE, PAUSED

KINDS = {"human": "factory:needs-human", "owner": "factory:needs-owner", "uat": "factory:needs-uat"}
DISPATCHER_HEADER = "### Factory: Dispatcher"
_TITLES = {"human": "needs a human", "owner": "needs the owner", "uat": "needs a UAT"}
_RESUME_STEP = {
    "human": "Fix the cause",
    "owner": "Record the owner's decision in a comment",
    "uat": "Run the UAT and post its result in a comment",
}


def _default_resume(kind: str) -> str:
    """The C5 default resume line; it names the label this kind sets."""
    return f"{_RESUME_STEP[kind]}, remove the `{KINDS[kind]}` label, then add `factory:go` again."


def render(kind: str, why: str, check: str, resume: str | None = None, run_url: str = "") -> str:
    """Return the three-part comment for an escalation. Raises ValueError on a bad kind or an empty why or check."""
    if kind not in KINDS:
        raise ValueError(f"unknown escalation kind: {kind!r}")
    why, check = why.strip(), check.strip()
    if not why or not check:
        raise ValueError("an escalation needs a non-empty why and check")
    parts = [
        f"### Factory: {_TITLES[kind]}",
        f"**Why it stopped:** {why}",
        f"**What to check:** {check}",
        f"**To resume:** {resume or _default_resume(kind)}",
    ]
    if run_url:
        parts.append(f"Run: {run_url}")
    return "\n\n".join(parts)


def escalate(
    gh: GitHub,
    number: int,
    kind: str,
    why: str,
    check: str,
    resume: str | None = None,
    run_url: str = "",
) -> None:
    """Stop an issue for `kind`: drop factory:active and factory:paused-quota, add the needs label, comment why."""
    text = render(kind, why, check, resume, run_url)
    gh.remove_label(number, ACTIVE)
    gh.remove_label(number, PAUSED)
    gh.add_labels(number, [KINDS[kind]])
    gh.comment(number, text)


def is_escalated(labels) -> bool:
    """True if any factory:needs-* label is in `labels`."""
    return bool(set(labels) & set(KINDS.values()))


def say(gh: GitHub, number: int, text: str) -> None:
    """Post a Dispatcher comment on an issue."""
    gh.comment(number, f"{DISPATCHER_HEADER}\n\n{text.strip()}")
