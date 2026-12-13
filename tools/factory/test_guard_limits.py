"""Tests for guard_limits: the defaults, the repo file, overrides and glob lookups."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from guard_limits import DEFAULTS, LIMITS_FILE, Limits, load

REPO_ROOT = Path(__file__).resolve().parents[2]


class LoadTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_absent_file_gives_defaults(self) -> None:
        self.assertEqual(load(self.root, {}).as_dict(), DEFAULTS)

    def test_shipped_file_matches_defaults(self) -> None:
        self.assertEqual(load(REPO_ROOT, {}).as_dict(), DEFAULTS)
        shipped = json.loads((REPO_ROOT / LIMITS_FILE).read_text(encoding="utf-8"))
        self.assertEqual(shipped, DEFAULTS)

    def test_file_values_replace_defaults(self) -> None:
        path = self.root / LIMITS_FILE
        path.parent.mkdir(parents=True)
        path.write_text(json.dumps({"max_generation": 9}), encoding="utf-8")
        self.assertEqual(load(self.root, {}).max_generation, 9)

    def test_colo_labels_are_a_tuple_with_no_override(self) -> None:
        limits = load(self.root, {"FACTORY_BREAKER_COLO_RUNNER_LABELS": "x"})
        self.assertEqual(
            limits.colo_runner_labels,
            ("cimmeria-linux", "cimmeria-linux-quick", "cimmeria-windows"),
        )

    def test_no_self_hosted_key(self) -> None:
        self.assertFalse(any("self_hosted" in key for key in DEFAULTS))
        self.assertFalse(any("self_hosted" in key for key in DEFAULTS["watchdog"]))

    def test_max_generation_override(self) -> None:
        self.assertEqual(load(self.root, {"FACTORY_BREAKER_MAX_GENERATION": "3"}).max_generation, 3)

    def test_watchdog_override(self) -> None:
        limits = load(self.root, {"FACTORY_BREAKER_WATCHDOG_FACTORY_RUNS_PER_HOUR": "50"})
        self.assertEqual(limits.watchdog["factory_runs_per_hour"], 50)
        self.assertEqual(limits.watchdog["repo_runs_per_hour"], 600)

    def test_bad_overrides_raise(self) -> None:
        for raw in ("x", "0", "-2"):
            with self.subTest(raw=raw):
                with self.assertRaises(ValueError) as ctx:
                    load(self.root, {"FACTORY_BREAKER_MAX_GENERATION": raw})
                self.assertIn("FACTORY_BREAKER_MAX_GENERATION: not a positive integer", str(ctx.exception))

    def test_bad_watchdog_override_raises(self) -> None:
        with self.assertRaises(ValueError):
            load(self.root, {"FACTORY_BREAKER_WATCHDOG_REPO_RUNS_PER_HOUR": "0"})


class LookupTests(unittest.TestCase):
    def setUp(self) -> None:
        self.limits = Limits.from_mapping(DEFAULTS)

    def test_limit_for_glob_and_exact(self) -> None:
        self.assertEqual(self.limits.limit_for("factory-triage.lock.yml"), 12)
        self.assertEqual(self.limits.limit_for("factory-dispatcher.yml"), 40)

    def test_limit_for_unknown_file_is_none(self) -> None:
        self.assertIsNone(self.limits.limit_for("test.yml"))

    def test_is_factory(self) -> None:
        self.assertTrue(self.limits.is_factory("regen-docs.yml"))
        self.assertTrue(self.limits.is_factory("factory-triage.lock.yml"))
        self.assertFalse(self.limits.is_factory("test.yml"))


if __name__ == "__main__":
    unittest.main()
