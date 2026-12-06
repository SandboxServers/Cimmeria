#!/usr/bin/env python3
"""Cache the resume block of a campaign issue for the SessionStart card.

A campaign issue carries its resume state in its body, between `<!-- resume -->`
and `<!-- /resume -->`. `fetch` reads that block with `gh issue view` and writes
it to `<root>/.claude/state/campaign-issue-<n>.md` (git-ignored). The hook
`.claude/hooks/resume_card.py` reads that file after a compaction. The cache is data:
the hook shows it as text and never runs it.

The root must be a worktree that `git worktree list` reports, and a body whose first
non-blank character is `/` is refused, so a stray slash command never reaches the card.

Usage:
  python tools/campaign-issues/resume.py fetch --issue <n> --repo <owner/name> [--root <wt>]

Exit 0 when the cache is written. Exit 1 when the block is missing, longer than
40 lines, the root is not a listed worktree, the body starts with `/`, or gh or git fails;
nothing is written then.
"""

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

START = "<!-- resume -->"
END = "<!-- /resume -->"
MAX_LINES = 40
REPO_ROOT = Path(__file__).resolve().parents[2]
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")


class ResumeError(Exception):
    """The block cannot be cached; the message says why."""


def default_runner(args):
    """Run a command and return its stdout; gh failures raise CalledProcessError."""
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def repo_name(text):
    """An owner/name repository, so the fetch never reads a repository it was not asked for."""
    if not REPO.fullmatch(text):
        raise argparse.ArgumentTypeError(f"expected owner/name, got {text!r}")
    return text


def check_root(root, run):
    """Refuse a root that git worktree list does not report for this repository."""
    listed = run(["git", "worktree", "list", "--porcelain"]).splitlines()
    paths = {
        Path(line[len("worktree "):]).resolve() for line in listed if line.startswith("worktree ")
    }
    if root.resolve() not in paths:
        raise ResumeError(f"{root} is not a worktree listed by git worktree list")


def issue_body(issue, repo, run):
    """The body of an issue, read through gh with the injectable runner run."""
    out = run(["gh", "issue", "view", str(issue), "--repo", repo, "--json", "body"])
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


def fetch(issue, repo, root, run):
    """Write the issue's resume block to its cache file and return the path."""
    check_root(root, run)
    body = issue_body(issue, repo, run)
    if body.lstrip()[:1] == "/":
        raise ResumeError("the issue body starts with '/'; a slash command is refused")
    block = extract_block(body)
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
    get.add_argument("--repo", type=repo_name, required=True, help="owner/name of the repo")
    get.add_argument("--root", type=Path, default=REPO_ROOT, help="the worktree root")
    args = parser.parse_args(argv)
    try:
        path = fetch(args.issue, args.repo, args.root, run)
    except (ResumeError, subprocess.CalledProcessError) as error:
        print(f"resume.py: {error}", file=sys.stderr)
        return 1
    print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
