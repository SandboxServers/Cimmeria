"""Dependency-direction guard for the workspace crate graph.

Rules (repo-split study):
- a server crate must not depend on a launcher crate;
- a launcher crate may depend only on launcher crates and on the crates
  listed under [launcher] may_depend_on in repos.toml.

Violations are "from -> to" lines. direction-baseline.txt holds the ones
that exist today. --check fails only on a violation missing from the
baseline; a baseline line that no longer occurs is a warning on stderr
and does not change the exit code.
"""

from __future__ import annotations

import argparse
import glob
import sys
import tomllib
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DEP_TABLES = ("dependencies", "dev-dependencies", "build-dependencies")
SKIPPED = ("cimmeria-workspace-hack",)


def _load(path: Path) -> dict:
    """Parse a TOML file."""
    with open(path, "rb") as f:
        return tomllib.load(f)


def load_repos(path: Path) -> tuple[dict[str, str], set[str]]:
    """Return (path prefix -> repo, launcher allowlist) from repos.toml."""
    data = _load(path)
    return dict(data["prefixes"]), set(data.get("launcher", {}).get("may_depend_on", []))


def crate_repo(rel: str, prefixes: dict[str, str]) -> str:
    """Repo of a member dir: the longest matching prefix wins."""
    best = max((p for p in prefixes if rel.startswith(p)), key=len)
    return prefixes[best]


def _dep_specs(manifest: dict):
    """Yield (key, spec) for every dependency, target tables included."""
    tables = [manifest, *manifest.get("target", {}).values()]
    for table in tables:
        for kind in DEP_TABLES:
            yield from table.get(kind, {}).items()


def workspace_graph(root: Path) -> tuple[dict[str, str], set[tuple[str, str]]]:
    """Return ({package name: member dir}, {(from, to)} between members)."""
    root = root.resolve()
    root_manifest = _load(root / "Cargo.toml")
    ws_deps = root_manifest.get("workspace", {}).get("dependencies", {})
    crates: dict[str, str] = {}
    for pattern in root_manifest["workspace"]["members"]:
        for hit in sorted(glob.glob(str(root / pattern))):
            if (Path(hit) / "Cargo.toml").is_file():
                rel = Path(hit).resolve().relative_to(root).as_posix()
                crates[_load(Path(hit) / "Cargo.toml")["package"]["name"]] = rel
    by_dir = {(root / rel).resolve(): name for name, rel in crates.items()}
    edges: set[tuple[str, str]] = set()
    for name, rel in crates.items():
        for key, spec in _dep_specs(_load(root / rel / "Cargo.toml")):
            base = root / rel
            if isinstance(spec, dict) and spec.get("workspace") is True:
                # A workspace dependency takes its path from the root manifest.
                spec, base = ws_deps.get(key, {}), root
            if not isinstance(spec, dict) or "path" not in spec:
                continue
            target = by_dir.get((base / spec["path"]).resolve())
            if target is None or target in SKIPPED:
                continue
            edges.add((name, target))
    return crates, edges


def find_violations(root: Path, prefixes: dict[str, str], allowlist: set[str]) -> set[str]:
    """Return the "from -> to" lines that break the direction rules."""
    crates, edges = workspace_graph(root)
    repo = {name: crate_repo(rel, prefixes) for name, rel in crates.items()}
    out: set[str] = set()
    for src, dst in edges:
        if repo[src] == "server" and repo[dst] == "launcher":
            out.add(f"{src} -> {dst}")
        elif repo[src] == "launcher" and repo[dst] != "launcher" and dst not in allowlist:
            out.add(f"{src} -> {dst}")
    return out


def read_baseline(path: Path) -> set[str]:
    """Return the baseline lines; a missing file is an empty baseline."""
    if not path.is_file():
        return set()
    return {line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()}


def write_baseline(path: Path, violations: set[str]) -> None:
    """Rewrite the baseline with the current violations, sorted."""
    text = "".join(f"{line}\n" for line in sorted(violations))
    path.write_text(text, encoding="utf-8", newline="\n")


def run_check(violations: set[str], baseline: set[str]) -> int:
    """Report new violations (exit 1) and stale baseline lines (warning only)."""
    for line in sorted(baseline - violations):
        print(f"warning: stale baseline: remove it from the baseline: {line}", file=sys.stderr)
    new = sorted(violations - baseline)
    for line in new:
        print(f"new dependency-direction violation: {line}", file=sys.stderr)
    return 1 if new else 0


def main(argv: list[str] | None = None) -> int:
    """Command-line entry point; returns the exit code."""
    parser = argparse.ArgumentParser(description="Check the crate dependency direction.")
    parser.add_argument("--check", action="store_true", help="exit 1 on a violation not in the baseline")
    parser.add_argument("--write-baseline", action="store_true", help="rewrite the baseline")
    parser.add_argument("--root", type=Path, default=ROOT, help="workspace root")
    parser.add_argument("--repos", type=Path, default=HERE / "repos.toml")
    parser.add_argument("--baseline", type=Path, default=HERE / "direction-baseline.txt")
    args = parser.parse_args(argv)
    prefixes, allowlist = load_repos(args.repos)
    violations = find_violations(args.root, prefixes, allowlist)
    if args.write_baseline:
        write_baseline(args.baseline, violations)
        return 0
    if args.check:
        return run_check(violations, read_baseline(args.baseline))
    for line in sorted(violations):
        print(line)
    return 0


if __name__ == "__main__":
    sys.exit(main())
