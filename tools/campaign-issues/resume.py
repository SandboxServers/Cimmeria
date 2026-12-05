#!/usr/bin/env python3
"""Cache the resume block of a campaign issue for the SessionStart card.

A campaign issue carries its resume state in its body, between `<!-- resume -->`
and `<!-- /resume -->`. `fetch` reads that block with `gh issue view` and writes
it to `<root>/.claude/state/campaign-issue-<n>.md` (git-ignored). The hook
`.claude/hooks/resume_card.py` reads that file after a compaction.

Usage:
  python tools/campaign-issues/resume.py fetch --issue <n> [--root <repo>]

Exit 0 when the cache is written. Exit 1 when the block is missing, longer than
40 lines, or when gh fails; nothing is written then.
"""

import argparse
import json
import subprocess
import sys
from pathlib import Path

START = "<!-- resume -->"
END = "<!-- /resume -->"
MAX_LINES = 40
REPO = Path(__file__).resolve().parents[2]


class ResumeError(Exception):
    """The block cannot be cached; the message says why."""


def default_runner(args):
    """Run a command and return its stdout; gh failures raise CalledProcessError."""
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def issue_body(issue, run):
    """The body of an issue, read through gh with the injectable runner run."""
    out = run(["gh", "issue", "view", str(issue), "--json", "body"])
    return str(json.loads(out).get("body") or "")


def extract_block(body):
    """The text between the resume markers, with surrounding blank lines removed."""
    start = body.find(START)
    end = body.find(END, start + len(START)) if start >= 0 else -1
    if start < 0 or end < 0:
        raise ResumeError(f"no {START} block in the issue body")
    lines = body[start + len(START):end].strip("\r\n").splitlines()
    if len(lines) > MAX_LINES:
        raise ResumeError(f"resume block is {len(lines)} lines; the limit is {MAX_LINES}")
    return "\n".join(line.rstrip() for line in lines) + "\n"


def cache_path(root, issue):
    """The git-ignored cache file for one issue."""
    return root / ".claude" / "state" / f"campaign-issue-{issue}.md"


def fetch(issue, root, run):
    """Write the issue's resume block to its cache file and return the path."""
    block = extract_block(issue_body(issue, run))
    path = cache_path(root, issue)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(block, encoding="utf-8")
    return path


def main(argv=None, run=default_runner):
    """Run the command line; return the exit code."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    get = commands.add_parser("fetch", help="cache an issue's resume block")
    get.add_argument("--issue", type=int, required=True, help="the issue number")
    get.add_argument("--root", type=Path, default=REPO, help="the repository root")
    args = parser.parse_args(argv)
    try:
        path = fetch(args.issue, args.root, run)
    except (ResumeError, subprocess.CalledProcessError) as error:
        print(f"resume.py: {error}", file=sys.stderr)
        return 1
    print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
