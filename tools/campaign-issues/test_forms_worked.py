"""Tests for the worked issue forms: bug, research, docs, chore and decision, plus config.yml.

Forms are read line by line (no PyYAML), so these tests copy the small `_fields` helper from
test_forms.py instead of importing it. Nothing here runs gh.
"""

from __future__ import annotations

import re
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FORMS_DIR = ROOT / ".github" / "ISSUE_TEMPLATE"
FIELD_START = re.compile(r"^  - type: ", re.MULTILINE)
FIELD_ID = re.compile(r"^    id: (\S+)$", re.MULTILINE)
EXIT_OPTIONS = (
    "A guard test fails when the fix is reverted",
    "The doc-update-map rows touched are listed in the PR",
    "An independent review returned ship",
    "CI is green and the PR merged through the merge queue",
)
# The exact labels: line per worked form, and the first field id and its label (the form signature).
WORKED_LABELS = {
    "bug.yml": 'labels: ["kind:bug"]',
    "research.yml": 'labels: ["question"]',
    "docs.yml": 'labels: ["kind:chore", "documentation"]',
    "chore.yml": 'labels: ["kind:chore"]',
    "decision.yml": 'labels: ["ready-for-human"]',
}
FIRST_FIELD = {
    "bug.yml": ("description", "What happened"),
    "research.yml": ("description", "Question"),
    "docs.yml": ("docs", "Docs to change"),
    "chore.yml": ("chore", "Chore"),
    "decision.yml": ("description", "Decision needed"),
}
NO_TYPE_FORMS = ("research.yml", "docs.yml", "chore.yml", "decision.yml")
EXIT_FORMS = ("bug.yml", "docs.yml", "chore.yml")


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


class WorkedFormsTest(unittest.TestCase):
    def test_config_disables_blank_issues(self) -> None:
        lines = (FORMS_DIR / "config.yml").read_text(encoding="utf-8").splitlines()
        self.assertIn("blank_issues_enabled: false", lines)

    def test_bug_only_what_happened_required(self) -> None:
        text = _read_form("bug.yml")
        required = re.findall(r"(?m)^      required: true$", text)
        self.assertEqual(len(required), 1, "bug.yml must require exactly one field")
        self.assertRegex(_fields(text)["description"], r"(?m)^      required: true$")

    def test_bug_has_issue_type_and_label(self) -> None:
        lines = _read_form("bug.yml").splitlines()
        self.assertIn("type: Bug", lines)
        self.assertIn('labels: ["kind:bug"]', lines)

    def test_other_worked_forms_have_no_type(self) -> None:
        for name in NO_TYPE_FORMS:
            with self.subTest(form=name):
                lines = _read_form(name).splitlines()
                self.assertFalse(any(line.startswith("type:") for line in lines), f"{name} has a type")

    def test_worked_labels(self) -> None:
        for name, expected in WORKED_LABELS.items():
            with self.subTest(form=name):
                self.assertIn(expected, _read_form(name).splitlines(), f"{name} labels differ")

    def test_first_field_is_signature(self) -> None:
        for name, (field_id, label) in FIRST_FIELD.items():
            with self.subTest(form=name):
                text = _read_form(name)
                self.assertEqual(next(iter(_fields(text))), field_id, f"{name} first field id")
                found = re.search(r'(?m)^      label: "(.*)"$', _fields(text)[field_id])
                self.assertIsNotNone(found, f"{name} first field has no label")
                self.assertEqual(found.group(1), label, f"{name} first field label")

    def test_exit_options(self) -> None:
        for name in EXIT_FORMS:
            with self.subTest(form=name):
                block = _fields(_read_form(name))["exit"]
                self.assertIn("type: checkboxes", block)
                options = re.findall(r'(?m)^        - label: "(.*)"$', block)
                self.assertEqual(tuple(options), EXIT_OPTIONS, f"{name} exit options")


if __name__ == "__main__":
    unittest.main()
