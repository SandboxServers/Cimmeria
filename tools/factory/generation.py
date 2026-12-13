"""Generation counter for factory hops (LS-05, loop-safety § 6.3).

Each hop carries a generation `g`. A hop that records progress resets it to 1;
any other hop adds one. `check` refuses a hop past `Limits.max_generation`.
"""

from __future__ import annotations

import re

from guard_limits import Limits

# The commit trailer a regen-docs commit carries, and the `g<k>` in a run title.
_TRAILER = re.compile(r"^Factory-Generation: (\d+)$", re.MULTILINE)
_TITLE = re.compile(r"\bg(\d{1,3})\b")


def parse_generation(text: str) -> int | None:
    """Return the generation in a commit message or run title, or None.

    The `Factory-Generation:` trailer wins over a `g<k>` token in the text.
    """
    match = _TRAILER.search(text) or _TITLE.search(text)
    return int(match.group(1)) if match else None


def next_generation(g: int, advanced: bool) -> int:
    """Return the generation of the next hop: 1 on progress, else `g + 1`."""
    return 1 if advanced else g + 1


def run_name(name: str, number: int, g: int) -> str:
    """Return the run title a factory workflow sets, e.g. `Triage #4 g2`."""
    return f"{name} #{number} g{g}"


def check(g: int, limits: Limits) -> tuple[bool, str]:
    """Return `(True, "")` when generation `g` may run, else `(False, "generation")`."""
    if g <= limits.max_generation:
        return True, ""
    return False, "generation"
