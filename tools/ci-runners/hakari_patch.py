"""Check that a hakari regen patch touches only Cargo manifests, Cargo.lock and the workspace-hack."""

import re
import sys

ALLOWED = re.compile(r"(^|/)Cargo\.(toml|lock)$|^crates/workspace-hack/")
REFUSED_MARKERS = (
    "GIT binary patch",
    "rename from ",
    "deleted file mode",
    "new file mode 120000",
    "old mode ",
    "new mode ",
)
DIFF_HEADER = re.compile(r"^diff --git a/(.*) b/(.*)$", re.MULTILINE)


def patch_paths(text):
    """Return both paths of every diff header in order, without duplicates."""
    paths = []
    for match in DIFF_HEADER.finditer(text):
        for path in match.groups():
            if path not in paths:
                paths.append(path)
    return paths


def refused(text):
    """Return every path outside the allowed set, then every refused marker found."""
    items = [path for path in patch_paths(text) if not ALLOWED.search(path)]
    headers = [line for line in text.splitlines() if line.startswith("diff --git ")]
    if len(headers) != len(DIFF_HEADER.findall(text)):
        items.append("unparseable diff header")
    lines = text.splitlines()
    for marker in REFUSED_MARKERS:
        if any(line.startswith(marker) for line in lines):
            items.append(marker.strip())
    return items


def main(argv=None):
    """Run `check <file>`: print one error per refused item and exit 1, else exit 0."""
    args = sys.argv[1:] if argv is None else list(argv)
    if len(args) != 2 or args[0] != "check":
        print("usage: hakari_patch.py check <file>", file=sys.stderr)
        return 2
    with open(args[1], encoding="utf-8", errors="replace") as handle:
        items = refused(handle.read())
    for item in items:
        print(f"::error::hakari patch refused: {item}")
    return 1 if items else 0


if __name__ == "__main__":
    sys.exit(main())
