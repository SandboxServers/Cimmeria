"""Tests for the campaign issue forms, the label manifest and setup_labels.py.

Forms are read line by line (no PyYAML); labels come from tomllib. Nothing here runs gh.
"""

from __future__ import annotations

import re
import subprocess
import sys
import unittest
from pathlib import Path

from setup_labels import LABELS_PATH, label_command, load_labels

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FORMS_DIR = ROOT / ".github" / "ISSUE_TEMPLATE"
SKILL_PATH = ROOT / ".claude" / "skills" / "campaign-packet" / "SKILL.md"
SETUP_PATH = HERE / "setup_labels.py"
FORM_NAMES = tuple(sorted(p.name for p in FORMS_DIR.glob("*.yml") if p.name != "config.yml"))
PACKET_FIELDS = ("packet-id", "part-of", "depends", "agent", "host", "work-kind", "files", "steps", "acceptance")
HOST_OPTIONS = ("windows", "linux", "both")
RESUME_LINES = (
    "<!-- resume -->",
    "**State:** not started",
    "**Next step:**",
    "**Hard rules:**",
    "<!-- /resume -->",
)
# UATPending marks a campaign waiting on its acceptance test; the live repo has no label for it.
UNLABELLED_WORDS = {"UATPending"}
FIELD_START = re.compile(r"^  - type: ", re.MULTILINE)
FIELD_ID = re.compile(r"^    id: (\S+)$", re.MULTILINE)


def _read_form(name: str) -> str:
    return (FORMS_DIR / name).read_text(encoding="utf-8")


def _fields(text: str) -> dict[str, str]:
    """Map each field id to its block; a block runs from one `  - type:` line to the next."""
    starts = [match.start() for match in FIELD_START.finditer(text)]
    blocks: dict[str, str] = {}
    for begin, end in zip(starts, starts[1:] + [len(text)]):
        chunk = text[begin:end]
        found = FIELD_ID.search(chunk)
        if found:
            blocks[found.group(1)] = chunk
    return blocks


def _status_words() -> list[str]:
    """Read the packet status words from the campaign-packet skill."""
    text = SKILL_PATH.read_text(encoding="utf-8")
    found = re.search(r"\*\*(Ready / BlockedDependency[^*]*)\*\*", text)
    if found is None:
        raise AssertionError(f"status word list not found in {SKILL_PATH}")
    return [word.strip() for word in found.group(1).split("/")]


def _status_label(word: str) -> str:
    """Map a status word such as BlockedDependency to its label, status:blocked-dependency."""
    return "status:" + re.sub(r"(?<=[a-z])(?=[A-Z])", "-", word).lower()


class FormsTest(unittest.TestCase):
    def test_every_form_has_name_description_body(self) -> None:
        for name in FORM_NAMES:
            with self.subTest(form=name):
                text = _read_form(name)
                self.assertRegex(text, r"(?m)^name: \S", msg=f"{name} has no name")
                self.assertRegex(text, r"(?m)^description: \S", msg=f"{name} has no description")
                self.assertRegex(text, r"(?m)^body:", msg=f"{name} has no body")

    def test_ids_unique_per_form(self) -> None:
        for name in FORM_NAMES:
            with self.subTest(form=name):
                ids = FIELD_ID.findall(_read_form(name))
                self.assertTrue(ids, f"{name} has no field ids")
                self.assertEqual(len(ids), len(set(ids)), f"duplicate ids in {name}")

    def test_packet_form_has_contract_fields(self) -> None:
        fields = _fields(_read_form("packet.yml"))
        missing = [field for field in PACKET_FIELDS if field not in fields]
        self.assertEqual(missing, [], "packet.yml lacks contract fields")
        self.assertIn("type: dropdown", fields["host"])
        for option in HOST_OPTIONS:
            self.assertIn(f'- "{option}"', fields["host"])

    def test_campaign_form_has_resume_block(self) -> None:
        fields = _fields(_read_form("campaign.yml"))
        self.assertIn("resume", fields)
        self.assertIn("type: textarea", fields["resume"])
        self.assertIn("<!-- resume -->", fields["resume"])

    def test_no_form_applies_intake_or_writing(self) -> None:
        for name in FORM_NAMES:
            with self.subTest(form=name):
                found = re.search(r"(?m)^labels: \[(.*)\]$", _read_form(name))
                if found is None:
                    continue
                self.assertNotIn("intake:untrusted", found.group(1), f"{name} applies intake")
                self.assertNotIn("status:writing", found.group(1), f"{name} applies status")

    def test_campaign_resume_default_unchanged(self) -> None:
        resume = _fields(_read_form("campaign.yml"))["resume"]
        block = "\n" + "\n".join("        " + line for line in RESUME_LINES) + "\n"
        self.assertIn(block, "\n" + resume, "campaign resume default changed")


class LabelsTest(unittest.TestCase):
    def test_labels_cover_status_words(self) -> None:
        words = _status_words()
        self.assertTrue(words, "no status words found")
        names = {label["name"] for label in load_labels(LABELS_PATH)}
        for word in words:
            if word in UNLABELLED_WORDS:
                continue
            with self.subTest(word=word):
                self.assertIn(_status_label(word), names)

    def test_setup_labels_prints_one_line_per_label(self) -> None:
        labels = load_labels(LABELS_PATH)
        result = subprocess.run(
            [sys.executable, str(SETUP_PATH), "--print"],
            capture_output=True,
            text=True,
            check=True,
        )
        lines = result.stdout.splitlines()
        self.assertEqual(len(lines), len(labels))
        for line, label in zip(lines, labels):
            self.assertEqual(line, label_command(label))


if __name__ == "__main__":
    unittest.main()
