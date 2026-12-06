"""Per-system status for the repo-slimming S8 contract: six independent states.

Each system is a row of the Summary Completion Matrix in docs/gap-analysis.md
and has one `[[system]]` entry in systems.toml. RS-25 implements the system
list and the "defined" state; the other states follow in later packets.

A state with no mapping is `unknown`, never `no`. States never imply one another.
"""

from __future__ import annotations

import json
import pathlib
import sys
import tomllib

TOOL_DIR = pathlib.Path(__file__).resolve().parent
ROOT = TOOL_DIR.parents[1]
GAP_DOC = ROOT / "docs" / "gap-analysis.md"
SYSTEMS_TOML = TOOL_DIR / "systems.toml"
PROTOCOL_JSON = ROOT / "crates" / "protocol-model" / "tests" / "golden" / "protocol.json"

# The gap matrix parser is shared with the docs generator; import it, never copy it.
sys.path.insert(0, str(ROOT / "tools" / "docs-gen"))
import regen  # noqa: E402

YES = "yes"
NO = "no"
UNKNOWN = "unknown"

# Method lists of a protocol.json class, in the order they are searched.
METHOD_LISTS = ("client_methods", "cell_methods", "base_methods")


def load_gap_systems(path: pathlib.Path = GAP_DOC) -> list[str]:
    """Return the system names of the Summary Completion Matrix, in document order."""
    text = path.read_text(encoding="utf-8")
    return [row["System"] for row in regen.parse_gap_matrix(text).rows]


def load_systems(path: pathlib.Path = SYSTEMS_TOML) -> list[dict]:
    """Return the `[[system]]` entries of systems.toml with every list key present."""
    entries = tomllib.loads(path.read_text(encoding="utf-8")).get("system", [])
    for entry in entries:
        for key in ("methods", "paths", "tests"):
            entry.setdefault(key, [])
    return entries


def load_protocol(path: pathlib.Path = PROTOCOL_JSON) -> dict:
    """Read the RS-22 protocol export (`protocol.json`)."""
    return json.loads(path.read_text(encoding="utf-8"))


def _class_has_method(cls: dict, method: str) -> bool:
    return any(m.get("name") == method for key in METHOD_LISTS for m in cls.get(key, []))


def method_in_protocol(entry: str, protocol: dict) -> bool:
    """Check one `methods` entry against protocol.json.

    `Class.method` joins only to that class's client, cell or base methods.
    A bare name joins to a message name or to any class's method of that name.
    """
    classes = protocol.get("classes", [])
    if "." in entry:
        class_name, method = entry.split(".", 1)
        return any(c.get("name") == class_name and _class_has_method(c, method) for c in classes)
    if any(m.get("name") == entry for m in protocol.get("messages", [])):
        return True
    return any(_class_has_method(c, entry) for c in classes)


def defined_state(methods: list[str], protocol: dict | None) -> str:
    """Return the "defined" state of one system.

    `unknown` when the system lists no methods or no protocol was read,
    `yes` when every listed method is in protocol.json, `no` otherwise.
    """
    if not methods or protocol is None:
        return UNKNOWN
    return YES if all(method_in_protocol(m, protocol) for m in methods) else NO
