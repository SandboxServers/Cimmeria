"""Check that every NPC template has exactly one roster owner, a matrix row and an audit entry.

Reads the entity_templates seeds, the roster register (registry/roster-owners*.md),
the completion matrix (completion-matrix-*.md), the audit files and the defect
register (registry/roster-defects*.md) under --root, and the spawn, pet and
deployable seeds for the not-npc check. Contract C13 in
docs/analysis/npc-combat-master/work-packets.md. Writes nothing; needs no network
or database.

Finding kinds: missing-template, duplicate-owner, bad-owner, sub-disposition (a preserve-passive
row without a valid NM-E17 sub-disposition and evidence, or a sub-disposition on any other row),
matrix-missing, matrix-owner, unknown-tid, audit-missing, defect-route, not-npc-in-use (a not-npc
row that is summoned, or placed and combat-capable), register-unknown-tid (register id absent from
the seeds). An owner's audit may span `audit/<stem>*.md`.
With --completion, also the NM-Q03 completion-* kinds (completion_check.py: matrix row, dossier link or reason, disposition, follow-up).

Exit 0: no finding. Exit 1: one or more findings, one `<kind> <tid> <detail>` line
each. Exit 2: an input file is missing or unparseable.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

# `python -I` leaves the script's folder off sys.path; completion_check.py is a sibling.
_HERE = str(Path(__file__).resolve().parent)
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)
# completion_check imports this module by name; run as a script it is __main__, so alias it.
sys.modules.setdefault("coverage_check", sys.modules[__name__])

# The repository root: this file is tools/npc-roster/coverage_check.py.
REPO_ROOT = Path(__file__).resolve().parents[2]
CAMPAIGN = "docs/analysis/npc-combat-master"
SEED_GLOB = "db/resources/Entities/Seed/entity_templates*.sql"
MATRIX_GLOB = "completion-matrix-*.md"
REGISTER_GLOB = "roster-owners*.md"
DEFECT_GLOB = "roster-defects*.md"
# Files whose template_id column names a template that is put in play.
REFERENCE_GLOBS = (
    "db/resources/Worlds/Seed/spawnlist*.sql",
    "db/resources/Worlds/Seed/spawn_sets*.sql",
    "db/resources/Entities/Seed/pet_summons.sql",
    "db/resources/Entities/Seed/deployables.sql",
)
# Owner to the audit file that holds its `### <tid> <name>` headings.
OWNER_FILES = {
    "NM-E02": "audit/humanoid-ranged.md",
    "NM-E03": "audit/jaffa.md",
    "NM-E04": "audit/goauld.md",
    "NM-E05": "audit/creatures-mechanicals.md",
    "NM-E06": "audit/pets-dummies.md",
}
# Defect category to the fix packet that owns it (C13 route table).
ROUTES = {
    "appearance": "NM-E11",
    "equipment": "NM-E11",
    "animation": "NM-E12",
    "event binding": "NM-E12",
    "effect": "NM-E13",
    "sound": "NM-E13",
    "movement": "NM-E14",
    "targeting": "NM-E14",
    "lifecycle": "NM-E15",
    "ability": "NM-E08",
    "client only": "NM-K09",
}
# The NM-E17 sub-dispositions a preserve-passive row must carry (roster-owners.md rule text).
SUB_DISPOSITIONS = (
    "passive-verified-original",
    "passive-current-unknown",
    "incomplete-assignment",
    "script-controlled",
    "summoned-friendly",
    "test-only-passive",
)
# Register rows have 8 cells; roster-owners-excluded.md adds the sub-disposition pair (10).
REGISTER_CELLS = (8, 10)

_INSERT_ANY = re.compile(r"INSERT\s+INTO\s+(\w+)\s*\(([^)]*)\)\s*VALUES\s*\(", re.IGNORECASE)
_ROW_START = re.compile(r"^\|\s*(\d+)\s*\|")
_HEADING = re.compile(r"^### (\d+) ", re.MULTILINE)
_NM_OWNER = re.compile(r"NM-E0\d")


class InputError(Exception):
    """A required input is missing or does not parse; the CLI exits 2."""


@dataclass(frozen=True)
class Row:
    """One register row: a template id and its owner, disposition and evidence and, for a preserve-passive row, its NM-E17 sub-disposition."""

    tid: int
    name: str
    seed_file: str
    category: str
    owner: str
    disposition: str
    tags: str
    evidence: str
    source: str
    sub_disposition: str = "-"
    sub_evidence: str = "-"


@dataclass(frozen=True)
class Finding:
    """One problem the check reports; `kind` is one of the contract's finding kinds."""

    kind: str
    tid: int
    detail: str


def _read(path: Path) -> str:
    """Return a file's text, or raise InputError when it cannot be read."""
    try:
        return path.read_text(encoding="utf-8", errors="replace")
    except OSError as error:
        raise InputError(f"cannot read {path}: {error}") from error


def _require(paths: list[Path], what: str) -> list[Path]:
    """Return `paths`, or raise InputError when the list is empty."""
    if not paths:
        raise InputError(f"no {what} found")
    return paths


def _cells(line: str) -> list[str]:
    """Split a markdown table line into its stripped cells."""
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def _split_values(text: str, start: int) -> tuple[list[str], int]:
    """Parse one VALUES tuple whose body starts at `start`; return (values, index just past the `)`)."""
    values: list[str] = []
    current: list[str] = []
    depth = 0
    quoted = False
    index = start
    while index < len(text):
        char = text[index]
        if quoted:
            current.append(char)
            if char == "'":
                if text[index + 1 : index + 2] == "'":
                    current.append("'")
                    index += 1
                else:
                    quoted = False
        elif char == "'":
            quoted = True
            current.append(char)
        elif char == "(":
            depth += 1
            current.append(char)
        elif char == ")" and depth == 0:
            values.append("".join(current).strip())
            return values, index + 1
        elif char == ")":
            depth -= 1
            current.append(char)
        elif char == "," and depth == 0:
            values.append("".join(current).strip())
            current = []
        else:
            current.append(char)
        index += 1
    raise InputError("unterminated VALUES tuple in a seed file")


def _tuples(text: str, start: int):
    """Yield the values of every tuple of one VALUES list; `start` is just past the first `(`."""
    while True:
        values, end = _split_values(text, start)
        yield values
        index = end
        while index < len(text) and text[index].isspace():
            index += 1
        if text[index : index + 1] != ",":
            return
        index += 1
        while index < len(text) and text[index].isspace():
            index += 1
        if text[index : index + 1] != "(":
            raise InputError("expected `(` after `,` in a VALUES list")
        start = index + 1


def _insert_tuples(text: str, table: str):
    """Yield (columns, values) for every tuple of every `INSERT INTO <table> (...) VALUES ...` in `text`."""
    for match in _INSERT_ANY.finditer(text):
        if match.group(1).lower() != table:
            continue
        columns = [column.strip() for column in match.group(2).split(",")]
        for values in _tuples(text, match.end()):
            if len(values) < len(columns):
                raise InputError(f"{table} tuple has {len(values)} values for {len(columns)} columns")
            yield columns, values


def seed_templates(root: Path) -> dict[int, dict[str, str]]:
    """Return each entity_templates id mapped to its column name -> raw SQL value, over every tuple."""
    result: dict[int, dict[str, str]] = {}
    for path in _require(sorted(Path(root).glob(SEED_GLOB)), "entity_templates seed file"):
        for columns, values in _insert_tuples(_read(path), "entity_templates"):
            if not values[0].isdigit():
                raise InputError(f"{path.name}: non-numeric template id {values[0]!r}")
            result[int(values[0])] = dict(zip(columns, values))
    return result


def seed_template_ids(root: Path) -> set[int]:
    """Return the template id of every tuple of every `INSERT INTO entity_templates` in the seeds."""
    return set(seed_templates(root))


def register_rows(root: Path) -> list[Row]:
    """Return every row of the roster register files, in file order."""
    files = _require(sorted((Path(root) / CAMPAIGN / "registry").glob(REGISTER_GLOB)), "roster register")
    rows: list[Row] = []
    for path in files:
        for number, line in enumerate(_read(path).splitlines(), 1):
            if not _ROW_START.match(line):
                continue
            cells = _cells(line)
            if len(cells) not in REGISTER_CELLS:
                wanted = " or ".join(str(count) for count in REGISTER_CELLS)
                raise InputError(f"{path.name}:{number}: {len(cells)} cells, want {wanted}")
            ten = len(cells) == 10
            rows.append(
                Row(
                    int(cells[0]),
                    *cells[1:8],
                    source=path.name,
                    sub_disposition=cells[8] if ten else "-",
                    sub_evidence=cells[9] if ten else "-",
                )
            )
    return rows


def _matrix_entries(root: Path) -> list[tuple[int, str]]:
    """Return (tid, last cell) for every matrix row, in file order; the last cell is the owner cell."""
    entries: list[tuple[int, str]] = []
    for path in _require(sorted((Path(root) / CAMPAIGN).glob(MATRIX_GLOB)), "completion matrix"):
        for number, line in enumerate(_read(path).splitlines(), 1):
            if _ROW_START.match(line):
                cells = _cells(line)
                if len(cells) < 2:
                    raise InputError(f"{path.name}:{number}: matrix row has no owner cell")
                entries.append((int(cells[0]), cells[-1]))
    return entries


def matrix_rows(root: Path) -> dict[int, str]:
    """Return each matrix template id mapped to its owner cell (the first row wins on a repeat)."""
    result: dict[int, str] = {}
    for tid, owner_cell in _matrix_entries(root):
        result.setdefault(tid, owner_cell)
    return result


def _defect_rows(root: Path) -> list[tuple[int, str, str, str]]:
    """Return (tid, category, fix packet cell, file name) for each defect row; empty when no file exists."""
    rows: list[tuple[int, str, str, str]] = []
    for path in sorted((Path(root) / CAMPAIGN / "registry").glob(DEFECT_GLOB)):
        columns: tuple[int, int] | None = None
        for number, line in enumerate(_read(path).splitlines(), 1):
            if columns is None:
                if line.startswith("|") and "Category" in _cells(line) and "Fix packet" in _cells(line):
                    header = _cells(line)
                    columns = (header.index("Category"), header.index("Fix packet"))
                continue
            if not _ROW_START.match(line):
                continue
            cells = _cells(line)
            if max(columns) >= len(cells):
                raise InputError(f"{path.name}:{number}: defect row has no Category or Fix packet cell")
            rows.append((int(cells[0]), cells[columns[0]].lower(), cells[columns[1]], path.name))
        if columns is None:
            raise InputError(f"{path.name}: no header with Category and Fix packet cells")
    return rows


def _reference_ids(root: Path) -> tuple[dict[int, str], dict[int, str]]:
    """Return (placed, summoned): template_id -> seed file name for spawn seeds and pet/deployable seeds."""
    placed: dict[int, str] = {}
    summoned: dict[int, str] = {}
    for pattern in REFERENCE_GLOBS:
        target = summoned if pattern.endswith(("pet_summons.sql", "deployables.sql")) else placed
        for path in _require(sorted(Path(root).glob(pattern)), f"seed file matching {pattern}"):
            text = _read(path)
            for match in _INSERT_ANY.finditer(text):
                columns = [column.strip() for column in match.group(2).split(",")]
                if "template_id" not in columns:
                    continue
                index = columns.index("template_id")
                for values in _tuples(text, match.end()):
                    if index >= len(values):
                        raise InputError(f"{path.name}: INSERT has fewer values than columns")
                    if values[index].isdigit():
                        target.setdefault(int(values[index]), path.name)
    return placed, summoned


def _combat_capable(cols: dict[str, str]) -> str:
    """Return why a template row can fight (empty string when it is a prop): non-world-object body, ability set or faction 10."""
    body = cols.get("body_set", "").strip("'")
    if not body.startswith("GLB_Components.WorldObject"):
        return f"body_set {body or 'missing'}"
    if cols.get("ability_set_id", "NULL").upper() != "NULL":
        return f"ability_set_id {cols['ability_set_id']}"
    if cols.get("faction") == "10":
        return "faction 10"
    return ""


def _audit_headings(root: Path, owner: str) -> set[int]:
    """Return the template ids with a `### <tid> ` heading in the owner's audit files `<stem>*.md` (empty if none)."""
    path = Path(OWNER_FILES[owner])
    found: set[int] = set()
    for audit in sorted((Path(root) / CAMPAIGN / path.parent).glob(f"{path.stem}*.md")):
        found |= {int(m.group(1)) for m in _HEADING.finditer(_read(audit))}
    return found


def _sub_disposition_findings(row: Row) -> list[Finding]:
    """Return the sub-disposition findings for one row: a preserve-passive row needs a valid value and evidence."""
    value = row.sub_disposition
    if row.disposition == "preserve-passive":
        if value in ("-", ""):
            return [Finding("sub-disposition", row.tid, "preserve-passive needs one of the six NM-E17 sub-dispositions")]
        if value not in SUB_DISPOSITIONS:
            return [Finding("sub-disposition", row.tid, f"unknown sub-disposition '{value}'")]
        if row.sub_evidence in ("-", ""):
            return [Finding("sub-disposition", row.tid, f"sub-disposition '{value}' has no evidence")]
        return []
    if value != "-":
        return [Finding("sub-disposition", row.tid, f"{row.disposition} takes no sub-disposition, has '{value}'")]
    return []


def check(root: Path, require_audits: bool) -> list[Finding]:
    """Run every finding kind against the tree under `root`; with `require_audits`, also the audit headings."""
    root = Path(root)
    seeds = seed_template_ids(root)
    rows = register_rows(root)
    matrix_owner: dict[int, str] = {}
    for tid, owner_cell in _matrix_entries(root):
        matrix_owner.setdefault(tid, owner_cell)
    by_tid: dict[int, list[Row]] = {}
    for row in rows:
        by_tid.setdefault(row.tid, []).append(row)
    findings: list[Finding] = []

    for tid in sorted(seeds - set(by_tid)):
        findings.append(Finding("missing-template", tid, "no register row"))

    for tid in sorted(by_tid):
        if len(by_tid[tid]) > 1:
            sources = ", ".join(row.source for row in by_tid[tid])
            findings.append(Finding("duplicate-owner", tid, f"{len(by_tid[tid])} register rows in {sources}"))

    for tid in sorted(by_tid):
        for row in by_tid[tid]:
            if row.disposition in ("audit", "preserve-passive") and row.owner not in OWNER_FILES:
                findings.append(Finding("bad-owner", tid, f"{row.disposition} needs an NM-E02..E06 owner, has {row.owner}"))
            elif row.disposition == "not-npc" and row.owner != "-":
                findings.append(Finding("bad-owner", tid, f"not-npc takes no owner, has {row.owner}"))

    for tid in sorted(by_tid):
        for row in by_tid[tid]:
            findings.extend(_sub_disposition_findings(row))

    for tid in sorted(by_tid):
        if tid not in matrix_owner and any(row.disposition == "audit" for row in by_tid[tid]):
            findings.append(Finding("matrix-missing", tid, "audit row has no completion-matrix row"))

    for tid in sorted(by_tid):
        if tid not in matrix_owner:
            continue
        owner = by_tid[tid][0].owner
        named = _NM_OWNER.search(matrix_owner[tid])
        named_owner = named.group(0) if named else None
        if (owner == "-" and named_owner is not None) or (owner != "-" and named_owner != owner):
            findings.append(
                Finding("matrix-owner", tid, f"matrix names {named_owner or 'no owner'}, register says {owner}")
            )

    for tid in sorted({tid for tid, _ in _matrix_entries(root)} - seeds):
        findings.append(Finding("unknown-tid", tid, "matrix row, id not in the entity_templates seeds"))

    if require_audits:
        for tid in sorted(by_tid):
            row = by_tid[tid][0]
            if row.disposition in ("audit", "preserve-passive") and row.owner in OWNER_FILES:
                if tid not in _audit_headings(root, row.owner):
                    findings.append(
                        Finding("audit-missing", tid, f"no '### {tid} ' heading in audit/{Path(OWNER_FILES[row.owner]).stem}*.md")
                    )

    for tid, category, fix_cell, source in _defect_rows(root):
        expected = ROUTES.get(category)
        if expected is None:
            findings.append(Finding("defect-route", tid, f"unknown category '{category}' in {source}"))
        elif expected not in fix_cell:
            findings.append(
                Finding("defect-route", tid, f"{category} routes to {expected}, fix packet is '{fix_cell}'")
            )

    placed, summoned = _reference_ids(root)
    templates = seed_templates(root)
    for tid in sorted(by_tid):
        if not any(row.disposition == "not-npc" for row in by_tid[tid]):
            continue
        if tid in summoned:
            findings.append(Finding("not-npc-in-use", tid, f"summoned by {summoned[tid]}"))
        elif tid in placed and tid in templates and _combat_capable(templates[tid]):
            findings.append(
                Finding("not-npc-in-use", tid, f"placed by {placed[tid]}, combat-capable ({_combat_capable(templates[tid])})")
            )

    for tid in sorted(set(by_tid) - seeds):
        findings.append(Finding("register-unknown-tid", tid, f"register row in {by_tid[tid][0].source}, id not in the entity_templates seeds"))

    return findings


def main(argv: list[str] | None = None) -> int:
    """Run the check from the command line and return the exit code."""
    parser = argparse.ArgumentParser(description="NPC roster coverage check (contract C13).")
    parser.add_argument("--root", type=Path, default=REPO_ROOT, help="repository root (default: this checkout)")
    parser.add_argument("--require-audits", action="store_true", help="also check audit headings")
    parser.add_argument("--json", action="store_true", help="print the findings as a JSON list")
    parser.add_argument("--completion", action="store_true", help="also check the per-NPC completion matrix (NM-Q03, completion_check.py)")
    args = parser.parse_args(argv)
    try:
        findings = check(args.root, args.require_audits)
        if args.completion:
            import completion_check

            findings = findings + completion_check.check_completion(args.root)
    except InputError as error:
        print(f"coverage_check: {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps([asdict(finding) for finding in findings], indent=2))
    else:
        for finding in findings:
            print(f"{finding.kind} {finding.tid} {finding.detail}")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
