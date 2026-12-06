"""Print the `gh label create` commands for the campaign labels in .github/labels.toml.

The owner or ops runs the printed lines (D-RS28). This script never runs gh itself.
"""

from __future__ import annotations

import argparse
import tomllib
from pathlib import Path

LABELS_PATH = Path(__file__).resolve().parents[2] / ".github" / "labels.toml"


def load_labels(path: Path = LABELS_PATH) -> list[dict[str, str]]:
    """Return the `[[label]]` tables of the manifest, in file order."""
    with path.open("rb") as handle:
        data = tomllib.load(handle)
    return list(data["label"])


def label_command(label: dict[str, str]) -> str:
    """Return the `gh label create` line for one label."""
    return f'gh label create "{label["name"]}" --color {label["color"]} --description "{label["description"]}"'


def main(argv: list[str] | None = None) -> int:
    """Print one command per label; printing is the only mode."""
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--print", action="store_true", help="print the commands (the default)")
    parser.parse_args(argv)
    for label in load_labels():
        print(label_command(label))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
