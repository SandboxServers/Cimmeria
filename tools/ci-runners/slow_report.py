"""Report live-DB tests that belong on, or off, the slow list.

Usage:
    python3 tools/ci-runners/slow_report.py unlisted-slow <junit.xml>   # in build-and-test
    python3 tools/ci-runners/slow_report.py listed-fast <junit.xml>     # in live-db-slow

The report is informational: the script always exits 0, and a problem is one
`::notice::` line. The list is tools/ci-runners/slow-live-db-tests.txt unless
SLOW_LIVE_DB_TESTS names another file.
"""
import os
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_LIST = ROOT / "tools/ci-runners/slow-live-db-tests.txt"


def list_path():
    # Read at call time so a test can point the report at a temporary list.
    return Path(os.environ.get("SLOW_LIVE_DB_TESTS") or DEFAULT_LIST)


def load_list(path):
    # One `<crate> <test name>` pair per line; `#` comments and blank lines are skipped.
    entries = set()
    for raw in Path(path).read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        crate, _, name = line.partition(" ")
        entries.add((crate, name.strip()))
    return entries


def load_junit(path):
    # (classname, name, seconds) for every testcase in the nextest JUnit file.
    root = ET.parse(path).getroot()
    cases = []
    for case in root.iter("testcase"):
        seconds = float(case.get("time") or 0)
        cases.append((case.get("classname", ""), case.get("name", ""), seconds))
    return cases


def unlisted_slow(cases, listed):
    # Live-DB tests of 12 s or more that the list does not name, slowest first.
    rows = [(crate, name, secs) for crate, name, secs in cases if "live_db" in name and secs >= 12.0 and (crate, name) not in listed]
    return sorted(rows, key=lambda row: -row[2])


def listed_fast(cases, listed):
    # Listed tests under 6 s, and listed tests the JUnit does not contain (shown with no time).
    times = {(crate, name): secs for crate, name, secs in cases}
    rows = []
    for crate, name in sorted(listed):
        if (crate, name) not in times:
            rows.append((crate, name, None))
        elif times[(crate, name)] < 6.0:
            rows.append((crate, name, times[(crate, name)]))
    return sorted(rows, key=lambda row: float("inf") if row[2] is None else -row[2])


def table(rows):
    # The Markdown table; a missing test has no time, so its cell says "missing".
    lines = ["| crate | test | seconds |", "| --- | --- | --- |"]
    for crate, name, secs in rows:
        shown = "missing" if secs is None else f"{secs:.1f}"
        lines.append(f"| {crate} | {name} | {shown} |")
    return "\n".join(lines) + "\n"


def report(mode, rows):
    # Prints the table (or one line saying nothing was found), appends it to the step summary, and counts it in a notice.
    if rows:
        text = table(rows)
        print(text, end="")
    else:
        text = "No live-DB test needs a change to the slow list.\n"
        print(text, end="")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as out:
            out.write(text)
    print(f"::notice::slow-report: {mode} found {len(rows)}")


def main(argv):
    # Exit 0 on every path: a missing JUnit, a malformed file or a missing list is a notice.
    try:
        mode, junit = argv[0], argv[1]
        listed = load_list(list_path())
        cases = load_junit(junit)
        if mode == "unlisted-slow":
            rows = unlisted_slow(cases, listed)
        elif mode == "listed-fast":
            rows = listed_fast(cases, listed)
        else:
            raise ValueError(f"unknown mode {mode}")
        report(mode, rows)
    except Exception as error:  # noqa: BLE001 - the report must never fail a job
        print(f"::notice::slow-report: {error}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
