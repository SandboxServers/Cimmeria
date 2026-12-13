"""Tests for factory.py: argument parsing for every command, dispatch, and the not-implemented path."""

from __future__ import annotations

import importlib
import io
import sys
import unittest
from contextlib import redirect_stdout
from unittest import mock

import config
import factory

NOT_IMPLEMENTED = "status=error reason=not-implemented"


class ParseTests(unittest.TestCase):
    def parse(self, argv: list[str]):
        return factory.build_parser().parse_args(argv)

    def test_all_fifteen_commands_parse(self):
        argvs = {
            "route": ["route"],
            "admit": ["admit", "--event-issue", "5"],
            "release": ["release", "--title", "T", "--conclusion", "success"],
            "sweep": ["sweep"],
            "close": ["close", "--pr", "9", "--pr-body-file", "b.md", "--head-ref", "ef/x",
                      "--merged", "true", "--same-repo", "false"],
            "sync-labels": ["sync-labels"],
            "prepare": ["prepare", "--stage", "triage", "--issue", "7", "--out", "d"],
            "stub": ["stub", "--stage", "triage", "--out", "d"],
            "apply": ["apply", "--stage", "triage", "--issue", "7", "--in", "d"],
            "finish": ["finish", "--stage", "triage", "--issue", "7", "--artifact", "a", "--out", "o"],
            "lockguard": ["lockguard"],
            "research": ["research", "--issue", "4", "--probe", "p", "--context", "c", "--out", "o"],
            "loop-lint": ["loop-lint"],
            "breaker-check": ["breaker-check"],
            "watchdog": ["watchdog"],
        }
        self.assertEqual(len(argvs), 15)
        self.assertEqual(set(argvs), set(factory.COMMANDS))
        for command, argv in argvs.items():
            with self.subTest(command=command):
                self.assertEqual(self.parse(argv).command, command)

    def test_admit_arguments(self):
        args = self.parse(["admit", "--event-issue", "5", "--generation", "3"])
        self.assertEqual((args.event_issue, args.generation), (5, 3))
        args = self.parse(["admit"])
        self.assertEqual((args.event_issue, args.generation), (None, 0))

    def test_close_and_apply_arguments(self):
        args = self.parse(["close", "--pr", "9", "--pr-body-file", "b.md", "--head-ref", "ef/x",
                           "--merged", "true", "--same-repo", "false"])
        self.assertEqual((args.pr, args.merged, args.same_repo), (9, "true", "false"))
        self.assertEqual(self.parse(["apply", "--stage", "triage", "--issue", "7", "--in", "d"]).in_dir, "d")

    def test_breaker_check_arguments(self):
        args = self.parse(["breaker-check", "--latch-only", "--generation", "2", "--reset-plan"])
        self.assertEqual((args.latch_only, args.generation, args.reset_plan), (True, 2, True))

    def test_lockguard_default_dir(self):
        self.assertEqual(self.parse(["lockguard"]).dir, ".github/workflows")


class DispatchTests(unittest.TestCase):
    def test_admit_passes_args_gh_and_settings_to_module(self):
        fake = mock.Mock()
        fake.run.return_value = 7
        sentinel = object()
        with mock.patch.dict(sys.modules, {"dispatcher_admit": fake}):
            rc = factory.main(["admit", "--event-issue", "5"], env={}, gh=sentinel)
        self.assertEqual(rc, 7)
        args, gh, settings = fake.run.call_args.args
        self.assertEqual(args.event_issue, 5)
        self.assertIs(gh, sentinel)
        self.assertIsInstance(settings, config.Settings)

    def test_missing_module_prints_not_implemented_and_returns_2(self):
        out = io.StringIO()
        error = ModuleNotFoundError("No module named 'stage_stub'", name="stage_stub")
        with mock.patch("importlib.import_module", side_effect=error), redirect_stdout(out):
            rc = factory.main(["stub", "--stage", "triage", "--out", "d"], env={}, gh=None)
        self.assertEqual(rc, 2)
        self.assertEqual(out.getvalue().splitlines()[-1], f"{NOT_IMPLEMENTED} command=stub")

    def test_missing_gh_module_reports_gh(self):
        out = io.StringIO()
        real_import = importlib.import_module
        fake_stage = mock.Mock()
        fake_stage.run.return_value = 0

        def fake_import(name, package=None):
            if name == "gh":
                raise ModuleNotFoundError("No module named 'gh'", name="gh")
            return fake_stage if name == "stage_prepare" else real_import(name, package)

        with mock.patch("importlib.import_module", side_effect=fake_import), redirect_stdout(out):
            rc = factory.main(["prepare", "--stage", "triage", "--issue", "7", "--out", "d"], env={}, gh=None)
        self.assertEqual(rc, 2)
        self.assertEqual(out.getvalue().splitlines()[-1], f"{NOT_IMPLEMENTED} command=gh")

    def test_breaker_check_without_gh_guard_is_not_implemented(self):
        out = io.StringIO()
        breaker = mock.Mock()
        breaker.run.return_value = 0

        def fake_import(name, package=None):
            if name == "gh_guard":
                raise ModuleNotFoundError("No module named 'gh_guard'", name="gh_guard")
            return breaker

        with mock.patch("importlib.import_module", side_effect=fake_import), redirect_stdout(out):
            rc = factory.main(["breaker-check"], env={}, gh=None)
        self.assertEqual(rc, 2)
        self.assertEqual(out.getvalue().splitlines()[-1], f"{NOT_IMPLEMENTED} command=gh_guard")


if __name__ == "__main__":
    unittest.main()
