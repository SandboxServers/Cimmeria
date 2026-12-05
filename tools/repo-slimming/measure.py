"""Re-run the size and retrieval measures behind inventory/baseline.md and print the tables as Markdown.

Usage: measure.py [--ref <ref>] [--clone <url>] [--probes <term>,...]. Reads the tree at <ref>
(default HEAD) of the repository that contains the working directory and writes nothing. With
--clone, the pack size comes from a bare clone into a temporary folder that is deleted afterwards;
without it the pack reads `not measured`. Clean build time is `not measured (D-RS23)`. Exit 0 on
success, 2 on a usage error, outside a git repository or a git call that fails.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import tempfile
from collections.abc import Iterable
from pathlib import Path

DEFAULT_PROBES = (
    "onPlayerTeleport",
    "build_forced_position",
    "items_event_sets",
    "mk-worktree.ps1",
    "clientIndex",
)
ANALYSIS = "docs/analysis/"
BUILD_TIME = "not measured (D-RS23)"


class MeasureError(Exception):
    """A git call the measurement needs failed."""


def parse_ls_tree(lines: Iterable[str]) -> list[tuple[str, int]]:
    """The (path, blob size) of each `git ls-tree -r -l` line; a submodule's `-` size counts as 0."""
    items: list[tuple[str, int]] = []
    for line in lines:
        meta, sep, path = line.rstrip("\r\n").partition("\t")
        if not sep:
            continue
        size = meta.split()[-1]
        items.append((path, 0 if size == "-" else int(size)))
    return items


def by_top(items: Iterable[tuple[str, int]]) -> dict[str, int]:
    """The sum of each value per top-level folder; a root-level file is its own key."""
    totals: dict[str, int] = {}
    for path, value in items:
        top = path.split("/", 1)[0]
        totals[top] = totals.get(top, 0) + value
    return totals


def _run(cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    """Run git in cwd and return the completed process, whatever its exit code."""
    return subprocess.run(
        ["git", "-c", "core.quotePath=off", "-C", str(cwd), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=False,
    )


def _out(cwd: Path, *args: str) -> str:
    """The stdout of a git call that must succeed; raises MeasureError otherwise."""
    done = _run(cwd, *args)
    if done.returncode != 0:
        detail = done.stderr.strip() or "no output"
        raise MeasureError(f"git {args[0]} failed: {detail}")
    return done.stdout


def pack_rows(clone: str | None) -> list[str]:
    """The pack rows of the Markdown table; a bare clone of clone is measured only when given."""
    if clone is None:
        return ["| size-pack | not measured |"]
    with tempfile.TemporaryDirectory(prefix="rs-measure-") as tmp:
        target = Path(tmp) / "measure.git"
        done = subprocess.run(
            ["git", "clone", "--bare", "--quiet", clone, str(target)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            check=False,
        )
        if done.returncode != 0:
            first = next((line.strip() for line in done.stderr.splitlines() if line.strip()), "no output")
            return [f"| size-pack | unknown (clone failed: {first}) |"]
        counts: dict[str, str] = {}
        for line in _out(target, "count-objects", "-vH").splitlines():
            key, _sep, value = line.partition(":")
            counts[key.strip()] = value.strip()
    return [
        f"| size-pack | {counts.get('size-pack', 'unknown')} |",
        f"| count (loose objects) | {counts.get('count', 'unknown')} |",
        f"| in-pack objects | {counts.get('in-pack', 'unknown')} |",
    ]


def probe_rows(repo: Path, sha: str, probes: Iterable[str], sizes: dict[str, int]) -> list[str]:
    """The retrieval-probe table: files, bytes and docs/analysis hits per term, read at sha."""
    rows = ["| Term | Files | Bytes | Hits under docs/analysis/ |", "|---|---:|---:|---:|"]
    for term in probes:
        done = _run(repo, "grep", "-l", "-F", "-e", term, sha, "--")
        if done.returncode not in (0, 1):
            raise MeasureError(f"git grep failed for {term}: {done.stderr.strip() or 'no output'}")
        hits = [line.partition(":")[2] for line in done.stdout.splitlines() if line]
        under = sum(1 for path in hits if path.startswith(ANALYSIS))
        total = sum(sizes.get(path, 0) for path in hits)
        rows.append(f"| `{term}` | {len(hits)} | {total} | {under} |")
    return rows


def measure(repo: Path, ref: str, clone: str | None, probes: tuple[str, ...]) -> str:
    """The Markdown report for one ref of repo; raises MeasureError when git cannot read it."""
    sha = _out(repo, "rev-parse", "--verify", f"{ref}^{{commit}}").strip()
    items = parse_ls_tree(_out(repo, "ls-tree", "-r", "-l", "--full-tree", sha).splitlines())
    files = by_top((path, 1) for path, _size in items)
    sizes = by_top(items)
    analysis = [line for line in _out(repo, "ls-tree", "-d", "--name-only", sha, ANALYSIS).splitlines() if line]
    out = [
        "# Size measurement",
        "",
        f"> **Measured at:** {sha}",
        "",
        "## 1. Files and bytes by top-level folder",
        "",
        "| Folder | Files | Bytes |",
        "|---|---:|---:|",
    ]
    for top in sorted(files, key=lambda name: (-files[name], name)):
        out.append(f"| `{top}` | {files[top]} | {sizes[top]} |")
    out.append(f"| **Total** | **{sum(files.values())}** | **{sum(sizes.values())}** |")
    out += ["", "## 2. docs/analysis folders", "", f"Folder count at {sha}: **{len(analysis)}**.", ""]
    out += ["## 3. Repository pack", "", "| Measure | Value |", "|---|---|", *pack_rows(clone), ""]
    out += ["## 4. Clean build time", "", BUILD_TIME, ""]
    out += ["## 5. Retrieval proxy", "", *probe_rows(repo, sha, probes, dict(items)), ""]
    return "\n".join(out)


def _toplevel() -> Path | None:
    """The root of the git repository that contains the working directory, or None."""
    done = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=False)
    if done.returncode != 0:
        return None
    return Path(done.stdout.strip())


def main(argv: list[str] | None = None) -> int:
    """Print the measurement report and return the exit code."""
    parser = argparse.ArgumentParser(description="Re-run the repo-slimming size and retrieval measures.")
    parser.add_argument("--ref", default="HEAD", help="commit to measure (default HEAD)")
    parser.add_argument("--clone", help="URL to bare-clone for the pack size; without it the pack is not measured")
    parser.add_argument("--probes", help="comma-separated retrieval terms (default: the five RS-01 terms)")
    args = parser.parse_args(argv)
    if args.probes is None:
        probes = DEFAULT_PROBES
    else:
        probes = tuple(term.strip() for term in args.probes.split(",") if term.strip())
    repo = _toplevel()
    if repo is None:
        print("measure: not inside a git repository", file=sys.stderr)
        return 2
    try:
        report = measure(repo, args.ref, args.clone, probes)
    except MeasureError as err:
        print(f"measure: {err}", file=sys.stderr)
        return 2
    sys.stdout.reconfigure(errors="replace")
    print(report)
    return 0


if __name__ == "__main__":
    sys.exit(main())
