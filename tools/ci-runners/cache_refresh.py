"""Pick main's stale build and clippy rust-cache entries for the daily refresh."""

from datetime import datetime, timedelta, timezone
import json
import re
import sys

# Swatinem/rust-cache keys of the shared "build" and "clippy" caches on Linux.
PATTERN = re.compile(r"^v0-rust-(build|clippy)-Linux-")


def parse_created(text):
    # gh prints UTC timestamps such as 2026-12-21T09:40:12Z.
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def stale_ids(entries, now, min_age_hours=20.0):
    """ids of main's build/clippy entries created more than min_age_hours before now."""
    # The age floor keeps an entry that tonight's nightly has just written.
    floor = timedelta(hours=min_age_hours)
    return [
        e["id"]
        for e in entries
        if e["ref"] == "refs/heads/main"
        and PATTERN.match(e["key"])
        and now - parse_created(e["createdAt"]) > floor
    ]


def main(argv=None):
    """Run the select CLI: read gh cache list JSON on stdin, print one stale id per line."""
    args = sys.argv[1:] if argv is None else argv
    if args != ["select"]:
        print("usage: cache_refresh.py select < entries.json", file=sys.stderr)
        return 2
    entries = json.load(sys.stdin)
    for cache_id in stale_ids(entries, datetime.now(timezone.utc)):
        print(cache_id)
    return 0


if __name__ == "__main__":
    sys.exit(main())
