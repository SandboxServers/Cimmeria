"""Rewrite the citations of a removed or moved path to a permalink at a tag (D-RS18).

Usage: rewrite_citations.py <old> --tag <tag> [--owned <tsv>] [--apply]. Every citation that
find_citations reports, in a file no open campaign owns, becomes
https://github.com/SandboxServers/Cimmeria/<blob|tree>/<tag>/<target>. Markdown and text
files are rewritten anywhere; other files only where the token follows a comment marker.
A citation inside a gen block is GENERATED and one in an owned file is BLOCKED; both stay.
The default is a dry run that prints a unified diff; --apply writes the files. Exit 0 when
every citation is rewritten (or would be), 1 when a MANUAL, GENERATED or BLOCKED one
remains, 2 on a usage error, outside a git repository or for a missing tag.
"""

from __future__ import annotations

import argparse
import difflib
import posixpath
import re
import subprocess
import sys
from pathlib import Path

from citations import MAX_TEXT, find_citations, owner_of, owners

GITHUB = "https://github.com/SandboxServers/Cimmeria"
REWRITE_SUFFIXES = (".md", ".txt")
COMMENT = re.compile(r"(?<![:\w])//|(?:^|(?<=\s))(?:#|--)(?=\s)|<!--")
GEN_OPEN = re.compile(r"<!--\s*gen:[\w.-]+\s*-->")
GEN_CLOSE = re.compile(r"<!--\s*/gen:[\w.-]+\s*-->")
URL = re.compile(r"https://github\.com/SandboxServers/Cimmeria/(?:blob|tree)/(?:main|HEAD)/\Z")
LINK = re.compile(r"\]\(([^)\s]+)\)")
SCHEME = re.compile(r"[a-z][a-z0-9+.\-]*:", re.IGNORECASE)
PATH_CHAR = re.compile(r"[\w.\-/\\]")
STEPS = re.compile(r"(?:\.{1,2}[/\\])*")
REWRITE = "rewrite"


def _toplevel() -> Path | None:
    """The root of the git repository that contains the working directory, or None."""
    done = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=False)
    if done.returncode != 0:
        return None
    return Path(done.stdout.strip())


def _tag_exists(repo: Path, tag: str) -> bool:
    """True when refs/tags/<tag> exists in repo."""
    done = subprocess.run(
        ["git", "-C", str(repo), "rev-parse", "--verify", "--quiet", f"refs/tags/{tag}"],
        capture_output=True,
        check=False,
    )
    return done.returncode == 0


def _covers(target: str, old: str) -> bool:
    """True when target is old itself or, when old is a folder (ends in /), lies under it."""
    return target == old.rstrip("/") or (old.endswith("/") and target.startswith(old))


def _whole(line: str, after: int, old: str) -> bool:
    """True when the match of old ending at after is a whole path, not the start of a longer one."""
    if old.endswith("/"):
        return True
    tail = line[after : after + 2]
    return not (re.match(r"[\w\-/\\]", tail) or re.match(r"\.\w", tail))


def _path_begin(line: str, start: int) -> int:
    """Where the run of path characters that ends at start begins."""
    begin = start
    while begin > 0 and PATH_CHAR.match(line[begin - 1]):
        begin -= 1
    return begin


def _path_end(line: str, start: int) -> int:
    """Where the path that starts at start ends, without a trailing period."""
    end = start
    while end < len(line) and PATH_CHAR.match(line[end]):
        end += 1
    return start + len(line[start:end].rstrip("."))


def _spans(line: str, old: str, rel: str) -> list[tuple[int, int, str, str]]:
    """(start, end, form, target) of each citation of old on one line, in order of start."""
    found: dict[int, tuple[int, int, str, str]] = {}
    back = old.replace("/", "\\")
    for needle in dict.fromkeys((old, back)):
        for hit in re.finditer(re.escape(needle), line):
            start, after = hit.span()
            if not _whole(line, after, old):
                continue
            url = URL.search(line[:start]) if needle == old else None
            if url:
                begin, form = url.start(), "url"
            else:
                begin = _path_begin(line, start)
                if not STEPS.fullmatch(line[begin:start]):
                    continue
                form = "backslash" if "\\" in needle else "absolute"
            end = _path_end(line, start)
            target = posixpath.normpath(line[start:end].replace("\\", "/"))
            found.setdefault(begin, (begin, end, form, target))
    if rel.endswith(".md"):
        folder = posixpath.dirname(rel)
        for link in LINK.finditer(line):
            raw = link.group(1).split("#", 1)[0]
            if not raw or raw.startswith("/") or SCHEME.match(raw):
                continue
            target = posixpath.normpath(posixpath.join(folder, raw))
            if _covers(target, old):
                begin = link.start(1)
                found.setdefault(begin, (begin, begin + len(raw), "relative", target))
    return [found[key] for key in sorted(found)]


def _generated(lines: list[str]) -> set[int]:
    """The 0-based indexes of the lines inside a gen block, its markers included."""
    inside = False
    found: set[int] = set()
    for index, line in enumerate(lines):
        if GEN_OPEN.search(line):
            inside = True
        if inside:
            found.add(index)
        if GEN_CLOSE.search(line):
            inside = False
    return found


def _permalink(repo: Path, tag: str, target: str, kinds: dict[str, str]) -> str:
    """The permalink of target at tag; a blob when git says so, else a tree."""
    if target not in kinds:
        done = subprocess.run(
            ["git", "-C", str(repo), "cat-file", "-t", f"{tag}:{target}"],
            capture_output=True,
            text=True,
            check=False,
        )
        kinds[target] = "blob" if done.returncode == 0 and done.stdout.strip() == "blob" else "tree"
    return f"{GITHUB}/{kinds[target]}/{tag}/{target}"


def _rewrite_file(
    repo: Path,
    rel: str,
    old: str,
    tag: str,
    hit_lines: set[int],
    owner: str | None,
    notes: list[tuple[str, str, int, str]],
    kinds: dict[str, str],
) -> str:
    """The text of rel with its citations rewritten; notes gets (status, file, line, text) per citation.

    The bytes outside the replaced tokens stay as they are: the text is split on LF only, so
    each line keeps its own CR and the BOM, and the final newline is kept as a last empty part.
    """
    text = (repo / rel).read_bytes().decode("utf-8", "surrogateescape")
    lines = text.split("\n")
    generated = _generated(lines)
    for number in sorted(hit_lines):
        index = number - 1
        line = lines[index]
        edits: list[tuple[int, int, str]] = []
        for start, end, _form, target in _spans(line, old, rel):
            if owner is not None:
                status = f"BLOCKED:{owner}"
            elif index in generated:
                status = "GENERATED"
            elif rel.endswith(REWRITE_SUFFIXES) or COMMENT.search(line, 0, start):
                status = REWRITE
            else:
                status = "MANUAL"
            notes.append((status, rel, number, line.strip()[:MAX_TEXT]))
            if status == REWRITE:
                edits.append((start, end, _permalink(repo, tag, target, kinds)))
        for start, end, permalink in reversed(edits):
            line = line[:start] + permalink + line[end:]
        lines[index] = line
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    """Rewrite or report the citations of old and return the exit code."""
    parser = argparse.ArgumentParser(description="Rewrite the citations of a removed path to a permalink at a tag.")
    parser.add_argument("old", help="repo-relative path; a folder ends in /")
    parser.add_argument("--tag", required=True, help="tag that the permalinks point at")
    parser.add_argument("--owned", type=Path, help="ownership.tsv; citations in files it owns are BLOCKED")
    parser.add_argument("--apply", action="store_true", help="write the files instead of printing a diff")
    args = parser.parse_args(argv)
    if not args.old.strip():
        parser.error("old must not be empty")
    if args.owned is not None and not args.owned.is_file():
        parser.error(f"no ownership file at {args.owned}")
    repo = _toplevel()
    if repo is None:
        print("rewrite_citations: not inside a git repository", file=sys.stderr)
        return 2
    if not _tag_exists(repo, args.tag):
        print(f"rewrite_citations: no tag {args.tag}", file=sys.stderr)
        return 2
    sys.stdout.reconfigure(errors="replace")
    rows = owners(args.owned) if args.owned is not None else []
    by_file: dict[str, set[int]] = {}
    for hit in find_citations(repo, args.old):
        by_file.setdefault(hit.file, set()).add(hit.line)
    notes: list[tuple[str, str, int, str]] = []
    kinds: dict[str, str] = {}
    changed = 0
    for rel in sorted(by_file):
        old_text = (repo / rel).read_bytes().decode("utf-8", "surrogateescape")
        new_text = _rewrite_file(repo, rel, args.old, args.tag, by_file[rel], owner_of(rel, rows), notes, kinds)
        if new_text == old_text:
            continue
        changed += 1
        if args.apply:
            (repo / rel).write_bytes(new_text.encode("utf-8", "surrogateescape"))
        else:
            diff = difflib.unified_diff(
                old_text.split("\n"), new_text.split("\n"), f"a/{rel}", f"b/{rel}", lineterm=""
            )
            print("\n".join(diff))
    for status, rel, number, text in notes:
        if status != REWRITE:
            print(f"{rel}:{number}:{status}:{text}")
    rewritten = sum(1 for status, *_ in notes if status == REWRITE)
    manual = sum(1 for status, *_ in notes if status == "MANUAL")
    generated = sum(1 for status, *_ in notes if status == "GENERATED")
    blocked = sum(1 for status, *_ in notes if status.startswith("BLOCKED"))
    mode = "applied" if args.apply else "dry-run"
    print(f"{mode}: rewritten={rewritten} manual={manual} generated={generated} blocked={blocked} files={changed}")
    return 1 if manual or generated or blocked else 0


if __name__ == "__main__":
    sys.exit(main())
