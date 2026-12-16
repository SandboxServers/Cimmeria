"""Tests for generation: parsing, the hop counter, run titles and the refusal check."""

from __future__ import annotations

import unittest

from generation import check, next_generation, parse_generation, run_name
from guard_limits import DEFAULTS, Limits


class ParseGenerationTests(unittest.TestCase):
    def test_title_with_generation(self) -> None:
        self.assertEqual(parse_generation("Factory: Triage #4 g2"), 2)

    def test_trailer_wins(self) -> None:
        text = "docs: regenerate\n\nFactory-Generation: 5\n"
        self.assertEqual(parse_generation(text), 5)

    def test_plain_title_is_none(self) -> None:
        self.assertIsNone(parse_generation("Factory: Triage #4"))

    def test_run_name_round_trips(self) -> None:
        self.assertEqual(parse_generation(run_name("Triage", 4, 3)), 3)


class CounterTests(unittest.TestCase):
    def test_next_generation(self) -> None:
        self.assertEqual(next_generation(5, True), 1)
        self.assertEqual(next_generation(5, False), 6)

    def test_run_name(self) -> None:
        self.assertEqual(run_name("Triage", 4, 2), "Triage #4 g2")


class CheckTests(unittest.TestCase):
    def setUp(self) -> None:
        self.limits = Limits.from_mapping(DEFAULTS)

    def test_refuses_past_maximum(self) -> None:
        self.assertEqual(check(7, self.limits), (False, "generation"))

    def test_passes_at_maximum(self) -> None:
        self.assertEqual(check(6, self.limits), (True, ""))


if __name__ == "__main__":
    unittest.main()
