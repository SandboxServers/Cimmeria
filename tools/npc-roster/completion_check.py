"""Check the per-NPC completion matrix (NM-Q03): every combat-capable template has a matrix row, a dossier link or reason, and a disposition.

Reads registry/roster-owners*.md, registry/npc-completion*.md and npc/*.md under --root. It runs
through `coverage_check.py --completion`, which adds its findings to the C13 run. Writes nothing;
needs no network or database.

Finding kinds: completion-missing (an audit template with no matrix row), completion-duplicate,
completion-extra (a matrix row with no audit or preserve-passive register row), completion-owner,
completion-dossier (no link or reason, a broken link, or an unlinked npc/<name>-<tid>.md),
completion-stage (a stage cell that is neither a date with a link nor n/a with a reason),
completion-disposition (not complete, not started or open: <issue>; a combat row marked complete
with a blank stage; not started with a filled stage; complete with an open follow-up),
completion-follow-up (a follow-up entry that is neither a packet id nor an NM-D34 disposition),
completion-deficiency (a dossier deficiency row with no packet id or NM-D34 disposition).
"""

from __future__ import annotations

import re
from pathlib import Path

from coverage_check import CAMPAIGN, Finding, InputError, Row, _cells, _read, _ROW_START, register_rows

COMPLETION_GLOB = "npc-completion*.md"
TID, OWNER, DOSSIER, DISPOSITION, FOLLOW_UP = "Tid", "Owner packet", "Audit or dossier", "Disposition", "Follow-up"
REQUIRED_COLUMNS = (TID, OWNER, DOSSIER, DISPOSITION, FOLLOW_UP)
SUPPORT_CATEGORIES = ("companions and pets", "turrets and deployables")
_STAGE_HEADER = re.compile(r"^(10|[1-9]) ")
_LINK = re.compile(r"\]\(([^)#\s]+)(?:#[^)]*)?\)")
_DOSSIER_FILE = re.compile(r"-(\d+)\.md$")
_DATE = re.compile(r"\b\d{4}-\d{2}-\d{2}\b")
_NOT_APPLICABLE = re.compile(r"^n/a\W+\S")
_REASON = re.compile(r"^none: \S")
_DISPOSITION = re.compile(r"^(complete|not started|open: \S.*)$")
_PACKET = r"NM-[A-Z]+\d+[a-z]*(?:-\d+)?"
# The NM-D34 dispositions, plus a bare packet id.
FOLLOW_UP_FORMS = tuple(re.compile(p) for p in (
    rf"^{_PACKET}$",
    rf"^existing packet {_PACKET}$",
    r"^new packet \(proposed: .+\)$",
    r"^approved reconstruction D-NM\d+$",
    r"^excluded: \S.*$",
    r"^blocked: \S.*$",
))
OPEN_FOLLOW_UP = ("new packet (proposed:", "blocked:")
_DEFICIENCY_HEADING = re.compile(r"^#+ .*deficienc", re.IGNORECASE)
_SEPARATOR = re.compile(r"^\|[\s:|-]+\|?\s*$")


def _is_header(cells: list[str]) -> bool:
    """Return True when a table line names every required column and exactly ten stage columns."""
    stages = [cell for cell in cells if _STAGE_HEADER.match(cell)]
    return all(name in cells for name in REQUIRED_COLUMNS) and len(stages) == 10


def completion_entries(root: Path) -> list[tuple[Path, int, dict[str, str]]]:
    """Return (file, line number, cells by header name) for every row of every completion matrix file."""
    files = sorted((Path(root) / CAMPAIGN / "registry").glob(COMPLETION_GLOB))
    if not files:
        raise InputError("no registry/npc-completion*.md found")
    entries: list[tuple[Path, int, dict[str, str]]] = []
    for path in files:
        lines = _read(path).splitlines()
        start = next((index + 1 for index, line in enumerate(lines) if line.startswith("|") and _is_header(_cells(line))), None)
        if start is None:
            raise InputError(f"{path.name}: no header with {', '.join(REQUIRED_COLUMNS)} and ten stage columns")
        header = _cells(lines[start - 1])
        for number, line in enumerate(lines[start:], start + 1):
            if not _ROW_START.match(line):
                continue
            cells = _cells(line)
            if len(cells) != len(header):
                raise InputError(f"{path.name}:{number}: {len(cells)} cells, want {len(header)}")
            entries.append((path, number, dict(zip(header, cells))))
    return entries


def stage_columns(entry: dict[str, str]) -> list[str]:
    """Return the stage column names of one matrix row, in order."""
    return [key for key in entry if _STAGE_HEADER.match(key)]


def _dossiers(root: Path) -> dict[int, list[Path]]:
    """Return each per-template dossier npc/<name>-<tid>.md mapped from its tid; a missing npc/ folder gives {}."""
    result: dict[int, list[Path]] = {}
    for path in sorted((Path(root) / CAMPAIGN / "npc").glob("*.md")):
        match = _DOSSIER_FILE.search(path.name)
        if match:
            result.setdefault(int(match.group(1)), []).append(path)
    return result


def _deficiency_rows(path: Path) -> list[tuple[int, list[str]]]:
    """Return (line number, cells) of every table row, below the header and separator, in a deficiency section."""
    rows: list[tuple[int, list[str]]] = []
    in_section = False
    in_table = False
    for number, line in enumerate(_read(path).splitlines(), 1):
        if line.startswith("#"):
            in_section = bool(_DEFICIENCY_HEADING.match(line))
            in_table = False
        elif not line.startswith("|"):
            in_table = False
        elif not in_table:
            in_table = True
        elif in_section and not _SEPARATOR.match(line):
            rows.append((number, _cells(line)))
    return rows


def _is_support(row: Row) -> bool:
    """Return True for a passive, companion, pet, turret, deployable or summoned template."""
    return row.disposition == "preserve-passive" or row.category in SUPPORT_CATEGORIES or "summoned-by" in row.tags


def _follow_up_entries(cell: str) -> list[str]:
    """Return the `; `-separated entries of a Follow-up cell; `none` gives no entries."""
    return [] if cell == "none" else [part.strip() for part in cell.split(";")]


def _valid_follow_up(entry: str) -> bool:
    """Return True when an entry is a packet id or one of the NM-D34 dispositions."""
    return any(form.match(entry) for form in FOLLOW_UP_FORMS)


def check_completion(root: Path) -> list[Finding]:
    """Return the NM-Q03 completion findings for the matrix, the register and the dossiers under `root`."""
    register = register_rows(root)
    by_tid: dict[int, Row] = {}
    for row in register:
        by_tid.setdefault(row.tid, row)
    audit_tids = {row.tid for row in register if row.disposition == "audit"}
    matrix: dict[int, list[tuple[Path, int, dict[str, str]]]] = {}
    for path, number, entry in completion_entries(root):
        matrix.setdefault(int(entry[TID]), []).append((path, number, entry))
    dossiers = _dossiers(root)
    findings: list[Finding] = []

    for tid in sorted(audit_tids - matrix.keys()):
        findings.append(Finding("completion-missing", tid, "audit row has no registry/npc-completion row"))
    for tid in sorted(tid for tid, rows in matrix.items() if len(rows) > 1):
        findings.append(Finding("completion-duplicate", tid, f"{len(matrix[tid])} matrix rows"))
    extra = set()
    for tid in sorted(matrix):
        row = by_tid.get(tid)
        if row is None or row.disposition not in ("audit", "preserve-passive"):
            extra.add(tid)
            disposition = row.disposition if row else ""
            findings.append(Finding("completion-extra", tid, f"matrix row, register disposition is {disposition or 'absent'}"))
    for tid in sorted(matrix.keys() - extra):
        for _, _, entry in matrix[tid]:
            if by_tid[tid].owner not in re.findall(_PACKET, entry[OWNER]):
                findings.append(Finding("completion-owner", tid, f"matrix names '{entry[OWNER]}', register says {by_tid[tid].owner}"))

    for tid in sorted(matrix):
        for path, _, entry in matrix[tid]:
            cell = entry[DOSSIER]
            links = _LINK.findall(cell)
            if not links and not _REASON.match(cell):
                findings.append(Finding("completion-dossier", tid, f"no dossier link or reason: '{cell}'"))
            for target in links:
                if not (path.parent / target).resolve().is_file():
                    findings.append(Finding("completion-dossier", tid, f"broken link {target}"))
            for dossier in dossiers.get(tid, []):
                if not any(Path(target).name == dossier.name for target in links):
                    findings.append(Finding("completion-dossier", tid, f"dossier npc/{dossier.name} is not linked"))

    for tid in sorted(matrix):
        for _, _, entry in matrix[tid]:
            for stage in stage_columns(entry):
                cell = entry[stage]
                if cell and not (_DATE.search(cell) and _LINK.search(cell)) and not _NOT_APPLICABLE.match(cell):
                    findings.append(Finding("completion-stage", tid, f"stage '{stage}' holds '{cell}', want a date and a link, or n/a with a reason"))

    for tid in sorted(matrix):
        for _, _, entry in matrix[tid]:
            cell = entry[DISPOSITION]
            stages = stage_columns(entry)
            support = tid in by_tid and _is_support(by_tid[tid])
            if not _DISPOSITION.match(cell):
                findings.append(Finding("completion-disposition", tid, f"disposition '{cell}' is not complete, not started or open: <issue>"))
            if cell == "complete" and not support:
                blank = [stage for stage in stages if not entry[stage]]
                if blank:
                    findings.append(Finding("completion-disposition", tid, f"complete with blank stage '{blank[0]}'"))
            if cell == "not started":
                filled = [stage for stage in stages if _DATE.search(entry[stage])]
                if filled:
                    findings.append(Finding("completion-disposition", tid, f"not started but stage '{filled[0]}' is filled"))
            if cell == "complete":
                for item in _follow_up_entries(entry[FOLLOW_UP]):
                    if item.startswith(OPEN_FOLLOW_UP):
                        findings.append(Finding("completion-disposition", tid, f"complete with open follow-up '{item}'"))

    for tid in sorted(matrix):
        for _, _, entry in matrix[tid]:
            for item in _follow_up_entries(entry[FOLLOW_UP]):
                if not _valid_follow_up(item):
                    findings.append(Finding("completion-follow-up", tid, f"follow-up '{item}' is not a packet id or one of the five NM-D34 dispositions"))
            if entry[FOLLOW_UP] == "none":
                for dossier in dossiers.get(tid, []):
                    if _deficiency_rows(dossier):
                        findings.append(Finding("completion-follow-up", tid, f"dossier npc/{dossier.name} has a deficiency table, follow-up is none"))
                        break

    for tid in sorted(dossiers):
        for dossier in dossiers[tid]:
            for number, cells in _deficiency_rows(dossier):
                if not any(_valid_follow_up(cell) for cell in cells):
                    findings.append(Finding("completion-deficiency", tid, f"npc/{dossier.name}:{number}: deficiency row has no packet id or NM-D34 disposition"))
    return findings
