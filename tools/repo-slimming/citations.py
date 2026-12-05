"""Find the citations of a repo-relative path so a move can rewrite or block them.

Matches the four citation forms of D-RS15 (absolute, backslash, relative and url),
anchored on path boundaries, over the tracked files that git reports. The ownership
register (ownership.tsv, D-RS16) says which open campaign owns each citing file.
Reads only; writes nothing.
"""

from __future__ import annotations

import posixpath
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

MAX_TEXT = 200
PATH_CHAR = re.compile(r"[\w.\-/\\]")
STEPS = re.compile(r"(?:\.{1,2}[/\\])*")
URL_PREFIX = re.compile(r"https://github\.com/SandboxServers/Cimmeria/(?:blob|tree)/(?:main|HEAD)/\Z")
LINK = re.compile(r"\]\(([^)\s]+)\)")
SCHEME = re.compile(r"[a-z][a-z0-9+.\-]*:", re.IGNORECASE)


@dataclass(frozen=True)
class Citation:
    """One citing line: the file and line, the citation form, the line text and the cited path."""

    file: str  # repo-relative POSIX path of the citing file
    line: int  # 1-based
    form: str  # "absolute" | "backslash" | "relative" | "url"
    text: str  # the line, stripped, at most 200 chars
    target: str  # the cited repo-relative path, normalised to POSIX


def _git(repo: Path, *args: str, ok: tuple[int, ...] = (0,)) -> bytes:
    """Run git in repo and return its stdout; a return code outside ok raises."""
    done = subprocess.run(
        ["git", "-c", "core.quotePath=off", "-C", str(repo), *args], capture_output=True, check=False
    )
    if done.returncode not in ok:
        detail = done.stderr.decode("utf-8", "replace").strip()
        raise RuntimeError(f"git {' '.join(args)} failed: {detail}")
    return done.stdout


def _in_scope(path: str, old: str) -> bool:
    """True when path is old itself or, when old is a folder (ends in /), lies under it."""
    if old.endswith("/"):
        return path == old.rstrip("/") or path.startswith(old)
    return path == old


def _skipped(path: str, skip: Sequence[str]) -> bool:
    """True when path is one of the skipped paths or lies under a skipped folder."""
    return any(_in_scope(path, prefix) for prefix in skip)


def _run(line: str, start: int, step: int) -> str:
    """The run of path characters from start going left (step -1) or right (step +1)."""
    if step > 0:
        end = start
        while end < len(line) and PATH_CHAR.match(line[end]):
            end += 1
        return line[start:end]
    begin = start
    while begin > 0 and PATH_CHAR.match(line[begin - 1]):
        begin -= 1
    return line[begin:start]


def _ends_path(line: str, end: int, old: str) -> bool:
    """True when the match ending at end is a whole path, not the start of a longer one."""
    if old.endswith("/"):
        return True
    tail = line[end : end + 2]
    return not (re.match(r"[\w\-/\\]", tail) or re.match(r"\.\w", tail))


def _target(line: str, start: int) -> str:
    """The repo-relative path that starts at start, normalised to POSIX."""
    return posixpath.normpath(_run(line, start, 1).rstrip(".").replace("\\", "/"))


def _text(line: str) -> str:
    """The line as shown in a citation: stripped and cut to MAX_TEXT characters."""
    return line.strip()[:MAX_TEXT]


def _scan_line(line: str, old: str) -> list[tuple[str, str]]:
    """Each (form, target) citation of old on one line of text."""
    back = old.replace("/", "\\")
    found: list[tuple[str, str]] = []
    for needle in dict.fromkeys((old, back)):
        for hit in re.finditer(re.escape(needle), line):
            start, end = hit.span()
            if not _ends_path(line, end, old):
                continue
            if needle == old and URL_PREFIX.search(line[:start]):
                form = "url"
            elif STEPS.fullmatch(_run(line, start, -1)):
                form = "backslash" if "\\" in needle else "absolute"
            else:
                continue
            found.append((form, _target(line, start)))
    return found


def _relative_hits(repo: Path, old: str, skip: Sequence[str]) -> list[Citation]:
    """Markdown links in every tracked *.md file that resolve into old."""
    hits: list[Citation] = []
    listed = _git(repo, "ls-files", "-z", "--", "*.md").decode("utf-8", "replace")
    for rel in listed.split("\0"):
        if not rel or _skipped(rel, skip):
            continue
        if not (repo / rel).is_file():
            continue
        folder = posixpath.dirname(rel)
        lines = (repo / rel).read_bytes().decode("utf-8", "replace").split("\n")
        for number, line in enumerate(lines, 1):
            for link in LINK.finditer(line):
                raw = link.group(1).split("#", 1)[0]
                if not raw or raw.startswith("/") or SCHEME.match(raw):
                    continue
                target = posixpath.normpath(posixpath.join(folder, raw))
                if _in_scope(target, old):
                    hits.append(Citation(rel, number, "relative", _text(line), target))
    return hits


def find_citations(repo: Path, old: str, exclude: Sequence[str] = ()) -> list[Citation]:
    """Every citation of old in the tracked files of repo, sorted by file and line.

    old is repo-relative; a folder ends in /. The old path itself is always skipped,
    and so is every citing file under an entry of exclude.
    """
    skip = (old, *exclude)
    back = old.replace("/", "\\")
    patterns = ["-e", old] + (["-e", back] if back != old else [])
    listing = _git(repo, "grep", "-n", "-I", "-F", *patterns, ok=(0, 1))
    found: dict[tuple[str, int, str], Citation] = {}
    for row in listing.decode("utf-8", "replace").split("\n"):
        if not row:
            continue
        file, number, line = row.split(":", 2)
        line = line.rstrip("\r")
        if _skipped(file, skip):
            continue
        for form, target in _scan_line(line, old):
            key = (file, int(number), form)
            found.setdefault(key, Citation(file, int(number), form, _text(line), target))
    for hit in _relative_hits(repo, old, skip):
        found.setdefault((hit.file, hit.line, hit.form), hit)
    return sorted(found.values(), key=lambda c: (c.file, c.line, c.form))


def owners(tsv: Path) -> list[tuple[str, str, str]]:
    """The (campaign, state, prefix) rows of ownership.tsv that are not closed."""
    rows: list[tuple[str, str, str]] = []
    for raw in tsv.read_text(encoding="utf-8").splitlines()[1:]:
        fields = raw.split("\t")
        if len(fields) < 3 or fields[1] == "closed":
            continue
        rows.append((fields[0], fields[1], fields[2]))
    return rows


def owner_of(path: str, rows: Sequence[tuple[str, str, str]]) -> str | None:
    """The campaign of the row with the longest prefix that covers path, or None."""
    best: tuple[str, str] | None = None
    for campaign, _state, prefix in rows:
        if _in_scope(path, prefix) and (best is None or len(prefix) > len(best[1])):
            best = (campaign, prefix)
    return best[0] if best else None
