"""Prepare the archive of one campaign ledger: the tag's commit, the issue title and the issue body.

Refuses a campaign that the ownership register (ownership.tsv, D-RS16) still holds open or unknown.
Reads git and the folder's files at the tagged commit; writes three files under --out and nothing else.
tag-archive.ps1 creates the tag from the SHA written here.

    python tools/repo-slimming/archive_ledger.py <slug> --owned <tsv> --out <dir> [--ref origin/main]

Exit codes: 0 written, 1 refused (an open or unknown row) or git failed, 2 on a usage error.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

REPO_URL = "https://github.com/SandboxServers/Cimmeria"
BODY_CAP = 65536  # the issue body never exceeds this many characters
ROW = re.compile(r"^\|\s*\**([A-Z]{2,4}-\d{2,3}[a-z]?)")
DONE = ("Done", "Integrated", "Merged")
SLUG = re.compile(r"[a-z0-9][a-z0-9.-]{0,62}")


def _git(repo: str, *args: str) -> bytes:
    """Run git in repo (its top-level folder) and return its stdout; a failure raises."""
    done = subprocess.run(["git", "-C", repo, *args], capture_output=True, check=False)
    if done.returncode != 0:
        detail = done.stderr.decode("utf-8", "replace").strip()
        raise RuntimeError(f"git {' '.join(args)} failed: {detail}")
    return done.stdout


def open_rows(tsv: Path, slug: str) -> list[str]:
    """The non-closed rows of the register that belong to slug: its campaign or its own folder."""
    folder = f"docs/analysis/{slug}/"
    rows = []
    for line in tsv.read_bytes().decode("utf-8").split("\n")[1:]:
        fields = line.rstrip("\r").split("\t")
        if len(fields) < 3 or fields[1] == "closed":
            continue
        if fields[0] == slug or fields[2].startswith(folder) or fields[2] == folder.rstrip("/"):
            rows.append(line.rstrip("\r"))
    return rows


def checklist(repo: str, sha: str, folder: str) -> str:
    """One checkbox per packet row in the folder's top-level Markdown files, as they stand at sha."""
    items = []
    listing = _git(repo, "ls-tree", "--name-only", sha, "--", folder + "/").decode("utf-8")
    for path in listing.splitlines():
        if not path.endswith(".md") or "/" in path[len(folder) + 1 :]:
            continue
        text = _git(repo, "show", f"{sha}:{path}").decode("utf-8", "replace")
        for line in text.splitlines():
            match = ROW.match(line)
            if not match:
                continue
            mark = "x" if any(word in line for word in DONE) else " "
            cells = " ".join(c.strip() for c in line.strip().strip("|").split("|") if c.strip())
            items.append(f"- [{mark}] {cells}")
    return "\n".join(items) + ("\n" if items else "")


def readme(repo: str, sha: str, folder: str) -> str:
    """The folder's README.md at sha, or an empty string when it has none."""
    listing = _git(repo, "ls-tree", "--name-only", sha, "--", f"{folder}/README.md").decode("utf-8")
    if not listing.strip():
        return ""
    return _git(repo, "show", f"{sha}:{folder}/README.md").decode("utf-8", "replace")


def build_body(head: str, text: str, tree: str) -> str:
    """The issue body: head, then the README, cut so the whole never exceeds BODY_CAP characters."""
    if len(head) + len(text) <= BODY_CAP:
        return head + text
    notice = f"\n\n[The README is cut to fit. Full text: {tree}]\n"
    room = BODY_CAP - len(head) - len(notice)
    if room < 0:
        return head[: BODY_CAP - len(notice)] + notice
    return head + text[:room] + notice


def main(argv: list[str] | None = None) -> int:
    """Write the tag, title and issue files for one closed campaign; return the exit code."""
    parser = argparse.ArgumentParser(description="Prepare a campaign ledger's archive files.")
    parser.add_argument("slug", type=str)
    parser.add_argument("--owned", type=Path, required=True, help="ownership.tsv (D-RS16)")
    parser.add_argument("--out", type=Path, required=True, help="directory for the three files")
    parser.add_argument("--ref", default="origin/main", help="commit the folder is read at")
    args = parser.parse_args(argv)
    if not SLUG.fullmatch(args.slug) or ".." in args.slug or args.slug.endswith((".", ".lock")):
        parser.error(f"not a campaign slug: {args.slug!r}")
    if args.ref.startswith("-"):
        parser.error(f"--ref must not start with '-': {args.ref!r}")

    try:
        repo = _git(".", "rev-parse", "--show-toplevel").decode("utf-8").strip()
        rows = open_rows(args.owned, args.slug)
        if rows:
            print(f"archive_ledger: refused: {args.slug} is not closed:", file=sys.stderr)
            for row in rows:
                print(f"  {row}", file=sys.stderr)
            return 1
        folder = f"docs/analysis/{args.slug}"
        sha = _git(repo, "log", "-1", "--format=%H", args.ref, "--", folder).decode("utf-8").strip()
        if not re.fullmatch(r"[0-9a-f]{40}", sha):
            print(f"archive_ledger: no commit of {args.ref} touches {folder}", file=sys.stderr)
            return 1

        tag = f"archive/ledger/{args.slug}"
        tree = f"{REPO_URL}/tree/{tag}/{folder}"
        head = (
            f"# Archive: {args.slug} campaign ledger\n\n"
            f"Tag `{tag}` at `{sha}`. Tree: {tree}\n\n"
            f"## Packets\n\n{checklist(repo, sha, folder)}\n## README\n\n"
        )
        body = build_body(head, readme(repo, sha, folder), tree)

        args.out.mkdir(parents=True, exist_ok=True)
        (args.out / f"{args.slug}.tag.txt").write_bytes(f"{tag}\n{sha}\n".encode("utf-8"))
        (args.out / f"{args.slug}.title.txt").write_bytes(f"Archive: {args.slug} campaign ledger\n".encode("utf-8"))
        (args.out / f"{args.slug}.issue.md").write_bytes(body.encode("utf-8"))
    except (OSError, RuntimeError) as err:
        print(f"archive_ledger: failed: {err}", file=sys.stderr)
        return 1
    print(f"archive_ledger: status=ok slug={args.slug} sha={sha}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
