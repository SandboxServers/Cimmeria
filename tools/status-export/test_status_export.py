"""Tests for status_export.py: the system list and the "defined" state."""

from __future__ import annotations

import unittest

import status_export as se


class SystemsTest(unittest.TestCase):
    def test_systems_match_gap_rows(self):
        gap_names = se.load_gap_systems()
        system_names = [entry["name"] for entry in se.load_systems()]
        self.assertEqual(len(gap_names), len(set(gap_names)))
        self.assertEqual(len(system_names), len(set(system_names)), "duplicate [[system]] name")
        self.assertEqual(set(system_names), set(gap_names), "systems.toml and gap-analysis.md differ")


class DefinedTest(unittest.TestCase):
    def setUp(self):
        self.protocol = se.load_protocol()

    def test_defined_unknown_without_methods(self):
        self.assertEqual(se.defined_state([], self.protocol), se.UNKNOWN)

    def test_defined_no_when_method_missing(self):
        self.assertEqual(se.defined_state(["logOn", "noSuchMessage"], self.protocol), se.NO)

    def test_defined_yes(self):
        self.assertEqual(se.defined_state(["logOn", "onLogOn", "onGreet"], self.protocol), se.YES)

    def test_dotted_entry_joins_to_its_class_only(self):
        # greet is a cell method of Alpha; Beta has no greet, so the qualified form must fail there.
        self.assertEqual(se.defined_state(["Alpha.greet", "Alpha.onAlphaReady"], self.protocol), se.YES)
        self.assertEqual(se.defined_state(["Beta.greet"], self.protocol), se.NO)
        self.assertEqual(se.defined_state(["Gamma.greet"], self.protocol), se.NO)

    def test_defined_unknown_without_protocol(self):
        self.assertEqual(se.defined_state(["logOn"], None), se.UNKNOWN)


if __name__ == "__main__":
    unittest.main()
