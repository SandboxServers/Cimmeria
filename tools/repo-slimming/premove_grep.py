"""List every citation of a repo-relative path before it moves, and which campaign owns each citer.

Usage: premove_grep.py <old> [--exclude <p>]... [--owned <tsv>] [--json]. Prints one
file:line:form:owner:text row per citation and a citations=/files=/blocked= summary.
Exit 0 with no citations, 1 with citations, 2 on a usage error or outside a git repo.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from dataclasses import asdict
from pathlib import Path

from citations import find_citations, owner_of, owners


def _toplevel() -> Path | None:
    """The root of the git repository that contains the working directory, or None."""
    done = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=False)
    if done.returncode != 0:
        return None
    return Path(done.stdout.strip())


def main(argv: list[str] | None = None) -> int:
    """Run the pre-move grep and return the exit code."""
    parser = argparse.ArgumentParser(description="Pre-move grep for citations of a repo-relative path.")
    parser.add_argument("old", help="repo-relative path; a folder ends in /")
    parser.add_argument("--exclude", action="append", default=[], help="citing path to skip (repeatable)")
    parser.add_argument("--owned", type=Path, help="ownership.tsv; citers it owns are BLOCKED")
    parser.add_argument("--json", action="store_true", help="print one JSON object instead of rows")
    args = parser.parse_args(argv)
    if not args.old.strip():
        parser.error("old must not be empty")
    if args.owned is not None and not args.owned.is_file():
        parser.error(f"no ownership file at {args.owned}")
    repo = _toplevel()
    if repo is None:
        print("premove_grep: not inside a git repository", file=sys.stderr)
        return 2
    sys.stdout.reconfigure(errors="replace")
    rows = owners(args.owned) if args.owned is not None else []
    found = find_citations(repo, args.old, tuple(args.exclude))
    listed = []
    for hit in found:
        campaign = owner_of(hit.file, rows)
        listed.append((hit, f"BLOCKED:{campaign}" if campaign else "-"))
    blocked = sum(1 for _hit, owner in listed if owner != "-")
    files = len({hit.file for hit in found})
    if args.json:
        payload = {
            "citations": [{**asdict(hit), "owner": owner} for hit, owner in listed],
            "summary": {"citations": len(found), "files": files, "blocked": blocked},
        }
        print(json.dumps(payload, indent=2))
    else:
        for hit, owner in listed:
            print(f"{hit.file}:{hit.line}:{hit.form}:{owner}:{hit.text}")
        print(f"citations={len(found)} files={files} blocked={blocked}")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
