"""Per-system status for the repo-slimming S8 contract: six independent states.

Each system is a row of the Summary Completion Matrix in docs/gap-analysis.md
and has one `[[system]]` entry in systems.toml. RS-25 implements the system
list and the "defined" state; RS-26 adds "implemented" and "tested"; RS-27 adds
"released", the per-system assembly and the CLI. "deployed" and "observed" stay
`unknown` until their packets land.

A state with no mapping is `unknown`, never `no`. States never imply one another.
"""

from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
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


def missing_methods(methods: list[str], protocol: dict | None) -> list[str]:
    """Return the sorted `methods` entries that protocol.json does not define (none when no protocol)."""
    if protocol is None:
        return []
    return sorted(m for m in methods if not method_in_protocol(m, protocol))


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


def _git(repo: pathlib.Path, *args: str) -> list[str]:
    """Run git in `repo` and return its stdout lines. Exit 1 (no match) gives an empty list."""
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )
    if proc.returncode not in (0, 1):
        raise RuntimeError(f"git {' '.join(args)} failed: {proc.stderr.strip()}")
    return proc.stdout.splitlines()


def _method_name(entry: str) -> str:
    """The Rust identifier of a `methods` entry: the part after the dot, if any."""
    return entry.split(".", 1)[1] if "." in entry else entry


def _rs_files(prefix: str, repo: pathlib.Path) -> list[str]:
    """Tracked .rs files under one `paths` prefix."""
    return [p for p in _git(repo, "ls-files", "--", prefix) if p.endswith(".rs")]


def _method_files(name: str, repo: pathlib.Path) -> list[str]:
    """Tracked Rust files under crates/ that contain the whole word `name`."""
    return _git(repo, "grep", "-l", "-w", "-F", "-e", name, "--", "crates/*.rs")


def implemented_state(entry: dict, repo: pathlib.Path = ROOT) -> tuple[str, list[str]]:
    """Return the "implemented" state and its evidence (matched files) for one system.

    `unknown` when both `paths` and `methods` are empty. Otherwise `yes` when every
    path prefix has .rs files and every method name occurs in Rust source under
    crates/, and `no` when one does not.
    """
    paths = entry.get("paths", [])
    methods = entry.get("methods", [])
    if not paths and not methods:
        return UNKNOWN, []
    ok = True
    evidence: set[str] = set()
    for prefix in paths:
        files = _rs_files(prefix, repo)
        ok = ok and bool(files)
        evidence.update(files)
    for method in methods:
        files = _method_files(_method_name(method), repo)
        ok = ok and bool(files)
        evidence.update(files)
    return (YES if ok else NO), sorted(evidence)


def _is_test_fn(path: str, lineno: int, repo: pathlib.Path) -> bool:
    """Whether the `fn` on `lineno` of `path` is a test: in a tests/ folder, or under #[test]/#[tokio::test]."""
    if "tests" in pathlib.PurePosixPath(path).parts[:-1]:
        return True
    lines = (repo / path).read_text(encoding="utf-8", errors="replace").splitlines()
    idx = lineno - 2
    while idx >= 0 and lines[idx].lstrip().startswith("#["):
        attr = lines[idx].strip()
        if attr.startswith("#[test]") or attr.startswith("#[tokio::test"):
            return True
        idx -= 1
    return False


def tested_state(entry: dict, repo: pathlib.Path = ROOT) -> tuple[str, list[str]]:
    """Return the "tested" state and its evidence (matched files) for one system.

    `unknown` when `tests` is empty. Otherwise `yes` when some `fn <pattern>` for a
    `tests` entry is a test function (tests/ folder or #[test]/#[tokio::test]),
    and `no` when none is.
    """
    tests = entry.get("tests", [])
    if not tests:
        return UNKNOWN, []
    matched: set[str] = set()
    for pattern in tests:
        for line in _git(repo, "grep", "-n", "-E", "-e", "fn " + pattern, "--", "*.rs"):
            path, lineno, _text = line.split(":", 2)
            if _is_test_fn(path, int(lineno), repo):
                matched.add(path)
    return (YES if matched else NO), sorted(matched)


def released_state(entry: dict, repo: pathlib.Path = ROOT) -> tuple[str, list[str]]:
    """Return the "released" state and its evidence (the matching tags) for one system.

    The newest commit touching the system's `paths` decides: `yes` when a `v*` tag
    contains it, `no` when none does. `unknown` when `paths` is empty, no `v*` tag
    exists (CI checks out without tags) or no commit touches `paths`.
    """
    paths = entry.get("paths", [])
    if not paths:
        return UNKNOWN, []
    # CI checks out without tags: no v* tag at all means unknown, not "not released".
    if not _git(repo, "tag", "--list", "v*"):
        return UNKNOWN, []
    shas = _git(repo, "log", "-1", "--format=%H", "--", *paths)
    if not shas:
        return UNKNOWN, []
    tags = _git(repo, "tag", "--contains", shas[0], "--list", "v*")
    return (YES if tags else NO), sorted(tags)


def system_status(entry: dict, protocol: dict | None, repo: pathlib.Path = ROOT) -> dict:
    """Return one system's status object: its six states and the evidence for each.

    "deployed" and "observed" are always `unknown`, with the decision that will settle them
    as their evidence (D-RS32, D-RS33).
    """
    defined = defined_state(entry.get("methods", []), protocol)
    implemented, implemented_evidence = implemented_state(entry, repo)
    tested, tested_evidence = tested_state(entry, repo)
    released, released_evidence = released_state(entry, repo)
    return {
        "system": entry["name"],
        "states": {
            "defined": defined,
            "implemented": implemented,
            "tested": tested,
            "released": released,
            "deployed": UNKNOWN,
            "observed": UNKNOWN,
        },
        "evidence": {
            "defined": missing_methods(entry.get("methods", []), protocol),
            "implemented": implemented_evidence,
            "tested": tested_evidence,
            "released": released_evidence,
            "deployed": ["D-RS32"],
            "observed": ["D-RS33"],
        },
    }


def export_status(systems: list[dict], protocol: dict | None, repo: pathlib.Path = ROOT) -> list[dict]:
    """Return the status objects of `systems`, sorted by system name."""
    statuses = [system_status(entry, protocol, repo) for entry in systems]
    return sorted(statuses, key=lambda status: status["system"])


def render_json(statuses: list[dict]) -> bytes:
    """Serialise status objects as sorted, indented JSON with LF line endings."""
    return (json.dumps(statuses, indent=2, sort_keys=True) + "\n").encode("utf-8")


def main(argv: list[str] | None = None) -> int:
    """CLI: write one status object per system in systems.toml to `--out`, protocol from `--protocol`."""
    parser = argparse.ArgumentParser(description="Write the S8 per-system status export as JSON.")
    parser.add_argument("--protocol", required=True, type=pathlib.Path, help="protocol.json (RS-22 export)")
    parser.add_argument("--out", required=True, type=pathlib.Path, help="output JSON file")
    args = parser.parse_args(argv)
    systems = load_systems()
    names = [entry["name"] for entry in systems]
    gap_names = load_gap_systems()
    if sorted(names) != sorted(gap_names):
        missing = sorted(set(gap_names) - set(names))
        extra = sorted(set(names) - set(gap_names))
        print(
            f"status-export: systems.toml and gap-analysis.md differ; "
            f"missing from systems.toml: {missing}; not in gap-analysis.md: {extra}",
            file=sys.stderr,
        )
        return 1
    statuses = export_status(systems, load_protocol(args.protocol))
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_bytes(render_json(statuses))
    return 0


if __name__ == "__main__":
    sys.exit(main())
