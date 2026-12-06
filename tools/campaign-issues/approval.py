#!/usr/bin/env python3
"""Decide whether a campaign packet issue is approved, bound to its body hash.

An approval is a comment whose last non-blank line is `approved-sha256: <64 lowercase hex>`,
and which carries no other such line. The hex is the SHA-256 of the issue body's UTF-8 bytes,
with CRLF read as LF. The comment counts only when its author has a repository role of write,
maintain or admin, and is neither the issue's author nor a bot. A bot is a comment whose REST
`user.type` is `Bot` or whose login ends in `[bot]`. Comments come from the REST issue comments
endpoint, paginated, with a null user skipped. Any body edit voids it, because the hash is read
again at check time. No signing: the check reads state. An issue labelled `intake:untrusted`
is refused outright.

Usage:
  python tools/campaign-issues/approval.py hash --file <path>
  python tools/campaign-issues/approval.py check --issue <n> --repo <owner/name>

`check` prints the reason and exits 0 only when the packet is approved. gh runs
through an injectable runner, so the tests never call it.
"""

import argparse
import hashlib
import json
import re
import subprocess
import sys
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path

APPROVAL = re.compile(r"approved-sha256: ([0-9a-f]{64})")
FENCE = re.compile(r"\s*(```|~~~)")
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
ROLES = ("write", "maintain", "admin")
UNTRUSTED = "intake:untrusted"


def body_hash(body: str) -> str:
    """The SHA-256 hex of a body's UTF-8 bytes, with CRLF read as LF."""
    return hashlib.sha256(body.replace("\r\n", "\n").encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class Comment:
    """One issue comment: who wrote it, its text, when, and whether a bot wrote it."""

    login: str
    body: str
    created_at: str
    is_bot: bool


def unclosed_markup(text):
    """True when a code fence or an HTML comment is still open at the end of text."""
    fence = None
    for line in text.splitlines():
        match = FENCE.match(line)
        if match is None:
            continue
        if fence is None:
            fence = match.group(1)
        elif fence == match.group(1):
            fence = None
    return fence is not None or text.count("<!--") != text.count("-->")


def approved_hash(comment):
    """The hash a comment approves, or None unless its last non-blank line is the only approval.

    The approval must also sit outside any open code fence or HTML comment, so a quoted
    or half-closed block cannot hide one.
    """
    raw = comment.body.splitlines()
    lines = [line for line in raw if line.strip()]
    if not lines or sum(line.startswith("approved-sha256:") for line in lines) != 1:
        return None
    match = APPROVAL.fullmatch(lines[-1])
    if match is None or unclosed_markup("\n".join(raw[: raw.index(lines[-1])])):
        return None
    return match.group(1)


def judge(comment, author, expected, role_of):
    """Why one approval comment is valid: "approved", or the reason it is not."""
    if comment.is_bot:
        return "bot cannot approve"
    if comment.login.casefold() == author.casefold():
        return "author cannot approve"
    if approved_hash(comment) != expected:
        return "hash mismatch"
    try:
        role = role_of(comment.login)
    except subprocess.CalledProcessError:
        role = "none"
    if role not in ROLES:
        return f"role {role} cannot approve"
    return "approved"


def check(
    body: str,
    author: str,
    comments: Sequence[Comment],
    role_of: Callable[[str], str],
    labels: Sequence[str] = (),
) -> tuple[bool, str]:
    """Return (approved, reason) for a packet; the newest valid approval wins."""
    if UNTRUSTED in labels:
        return False, f"refused: issue carries {UNTRUSTED}"
    expected = body_hash(body)
    approvals = [c for c in comments if c.login and approved_hash(c) is not None]
    approvals.sort(key=lambda c: c.created_at, reverse=True)
    newest_reason = None
    for comment in approvals:
        verdict = judge(comment, author, expected, role_of)
        if verdict == "approved":
            return True, f"approved by {comment.login}"
        if newest_reason is None:
            newest_reason = verdict
    return False, newest_reason or "no approval"


def default_runner(args):
    """Run a command and return its stdout; gh failures raise CalledProcessError."""
    return subprocess.run(args, capture_output=True, text=True, check=True).stdout


def comment_of(item):
    """One comment from REST JSON, or None when its user is null (a deleted account).

    A user without a `type` field is an error, so the check fails closed.
    """
    user = item.get("user")
    if user is None:
        return None
    if "type" not in user:
        raise ValueError("comment user has no type field")
    login = user.get("login") or ""
    return Comment(
        login=login,
        body=str(item.get("body") or ""),
        created_at=str(item.get("created_at") or ""),
        is_bot=user["type"] == "Bot" or login.endswith("[bot]"),
    )


def read_comments(issue, repo, run):
    """The comments on an issue, read through one paginated REST call with --slurp."""
    pages = json.loads(
        run(["gh", "api", "--paginate", "--slurp", f"repos/{repo}/issues/{issue}/comments"])
    )
    found = (comment_of(item) for page in pages for item in page)
    return [comment for comment in found if comment is not None]


def read_issue(issue, repo, run):
    """The body, author login and labels of an issue, read through gh issue view."""
    text = run(
        ["gh", "issue", "view", str(issue), "--repo", repo, "--json", "body,author,labels"]
    )
    data = json.loads(text)
    author = (data.get("author") or {}).get("login") or ""
    labels = [str((label or {}).get("name") or "") for label in data.get("labels") or []]
    return str(data.get("body") or ""), author, labels


def role_lookup(repo, run):
    """A function that returns a login's role in repo, read through gh api."""

    def role_of(login):
        path = f"repos/{repo}/collaborators/{login}/permission"
        return run(["gh", "api", path, "--jq", ".role_name"]).strip()

    return role_of


def repo_name(text):
    """An owner/name repository, so the check never reads a repository it was not asked for."""
    if not REPO.fullmatch(text):
        raise argparse.ArgumentTypeError(f"expected owner/name, got {text!r}")
    return text


def main(argv=None, run=default_runner):
    """Run the command line; return the exit code."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    digest = commands.add_parser("hash", help="print the body hash of a file")
    digest.add_argument("--file", type=Path, required=True, help="the file holding the body")
    verdict = commands.add_parser("check", help="check an issue's approval")
    verdict.add_argument("--issue", type=int, required=True, help="the issue number")
    verdict.add_argument("--repo", type=repo_name, required=True, help="owner/name of the repo")
    args = parser.parse_args(argv)
    if args.command == "hash":
        print(body_hash(args.file.read_bytes().decode("utf-8")))
        return 0
    try:
        body, author, labels = read_issue(args.issue, args.repo, run)
        comments = read_comments(args.issue, args.repo, run)
        approved, reason = check(
            body, author, comments, role_lookup(args.repo, run), labels=labels
        )
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"approval.py: {error}", file=sys.stderr)
        return 1
    print(reason)
    return 0 if approved else 1


if __name__ == "__main__":
    sys.exit(main())
