"""Tests for config.py: settings parsing, stage and label loading, path lists and output helpers."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

import config

REAL_DIR = config.REPO_ROOT / ".github" / "factory"

REQUIRED_LABELS = [
    "factory:go", "factory:active", "factory:triaged", "factory:research", "factory:researched",
    "factory:usage", "factory:blocked", "factory:paused-quota", "factory:needs-human",
    "factory:needs-owner", "factory:needs-uat", "factory:breaker",
]

VALID_STAGE = {
    "key": "triage",
    "name": "Triage",
    "workflow": "factory-triage.yml",
    "marker": "factory:triaged",
    "model": "claude-haiku-5-5",
    "max_turns": 20,
    "timeout_minutes": 10,
    "tools": ["Read", "Grep", "Glob"],
    "enabled": True,
}


def _stages_dir(tmp: str, entries: list) -> Path:
    """Write stages.json into a temp directory and return the directory."""
    (Path(tmp) / "stages.json").write_text(json.dumps(entries), encoding="utf-8")
    return Path(tmp)


def _stage_with(**changes) -> dict:
    """A copy of the valid stage entry with some fields changed."""
    entry = dict(VALID_STAGE)
    entry.update(changes)
    return entry


class SettingsTests(unittest.TestCase):
    def test_enabled(self):
        cases = {"true": True, " TRUE ": True, "yes": False, "": False}
        for raw, expected in cases.items():
            with self.subTest(raw=raw):
                self.assertEqual(config.load_settings({"FACTORY_ENABLED": raw}).enabled, expected)
        self.assertFalse(config.load_settings({}).enabled)

    def test_max_concurrent(self):
        self.assertEqual(config.load_settings({}).max_concurrent, 5)
        self.assertEqual(config.load_settings({"FACTORY_MAX_CONCURRENT": ""}).max_concurrent, 5)
        self.assertEqual(config.load_settings({"FACTORY_MAX_CONCURRENT": "2"}).max_concurrent, 2)
        self.assertEqual(config.load_settings({"FACTORY_MAX_CONCURRENT": "abc"}).max_concurrent, 0)
        self.assertEqual(config.load_settings({"FACTORY_MAX_CONCURRENT": "-1"}).max_concurrent, 0)

    def test_daily_runs(self):
        self.assertEqual(config.load_settings({}).daily_runs, 20)
        self.assertEqual(config.load_settings({"FACTORY_DAILY_RUNS": "x"}).daily_runs, 0)

    def test_quota_defaults(self):
        settings = config.load_settings({})
        self.assertEqual(settings.quota_5h, 200)
        self.assertEqual(settings.quota_7d, 2000)
        self.assertEqual(settings.quota_pause_pct, 80)
        self.assertEqual(settings.quota_default_aic, 10)

    def test_quota_bad_values(self):
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_5H": "bad"}).quota_5h, 0)
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_7D": "bad"}).quota_7d, 0)
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_PAUSE_PCT": "150"}).quota_pause_pct, 100)
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_PAUSE_PCT": "0"}).quota_pause_pct, 1)
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_PAUSE_PCT": "bad"}).quota_pause_pct, 80)
        self.assertEqual(config.load_settings({"FACTORY_QUOTA_DEFAULT_AIC": ""}).quota_default_aic, 10)

    def test_actor_and_admitters(self):
        self.assertEqual(config.load_settings({"GITHUB_ACTOR": " Alice "}).actor, "alice")
        settings = config.load_settings({"FACTORY_ADMITTERS": " Alice, ,BOB "})
        self.assertEqual(settings.admitters, frozenset({"alice", "bob"}))

    def test_dry_run(self):
        self.assertEqual(config.load_settings({"FACTORY_DRY_RUN": "TRUE"}).dry_run, "true")
        self.assertEqual(config.load_settings({"FACTORY_DRY_RUN": "fail"}).dry_run, "fail")
        self.assertEqual(config.load_settings({"FACTORY_DRY_RUN": "no"}).dry_run, "")

    def test_defaults_for_strings_and_paths(self):
        settings = config.load_settings({})
        self.assertEqual((settings.repo, settings.run_url, settings.bot_login), ("", "", ""))
        self.assertEqual(settings.config_dir, config.REPO_ROOT / ".github" / "factory")


class StageTests(unittest.TestCase):
    def test_real_file_has_one_triage_stage(self):
        stages = config.load_stages(REAL_DIR)
        self.assertEqual(len(stages), 1)
        triage = config.find_stage(stages, "triage")
        self.assertEqual(triage.workflow_name, "Factory: Triage")
        self.assertEqual(triage.display_title(7), "Factory: Triage #7")
        self.assertEqual(triage.tools, ("Read", "Grep", "Glob"))

    def test_real_file_optional_flags_take_defaults(self):
        triage = config.find_stage(config.load_stages(REAL_DIR), "triage")
        self.assertIs(triage.auto, True)
        self.assertIs(triage.writes, False)

    def test_find_stage_missing_raises_key_error(self):
        with self.assertRaises(KeyError):
            config.find_stage(config.load_stages(REAL_DIR), "nope")

    def test_bad_entries_raise_value_error(self):
        bad = {
            "model": _stage_with(model="Haiku 5"),
            "max_turns": _stage_with(max_turns=0),
            "auto": _stage_with(auto="no"),
            "key": _stage_with(key="Triage2"),
            "marker": _stage_with(marker="triaged"),
            "workflow": _stage_with(workflow="triage.yml"),
        }
        for field, entry in bad.items():
            with self.subTest(field=field), tempfile.TemporaryDirectory() as tmp:
                with self.assertRaises(ValueError):
                    config.load_stages(_stages_dir(tmp, [entry]))

    def test_missing_key_raises_value_error(self):
        entry = dict(VALID_STAGE)
        del entry["tools"]
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(ValueError):
            config.load_stages(_stages_dir(tmp, [entry]))

    def test_trailing_newline_is_rejected(self):
        newline_cases = {
            "key": "triage\n",
            "model": "claude-haiku-5-5\n",
            "workflow": "factory-triage.yml\n",
        }
        for field, value in newline_cases.items():
            with self.subTest(field=field), tempfile.TemporaryDirectory() as tmp:
                with self.assertRaises(ValueError):
                    config.load_stages(_stages_dir(tmp, [_stage_with(**{field: value})]))

    def test_lock_workflow_loads(self):
        with tempfile.TemporaryDirectory() as tmp:
            stages = config.load_stages(_stages_dir(tmp, [_stage_with(workflow="factory-triage.lock.yml")]))
        self.assertEqual(stages[0].workflow, "factory-triage.lock.yml")


class LabelTests(unittest.TestCase):
    def test_real_file_has_36_unique_labels_with_required_names(self):
        labels = config.load_labels(REAL_DIR)
        names = [label["name"] for label in labels]
        self.assertEqual(len(names), len(set(names)))
        self.assertEqual(len(labels), 36)
        self.assertTrue(set(REQUIRED_LABELS) <= set(names))
        self.assertEqual(sum(name.startswith("size:") for name in names), 4)
        self.assertEqual(sum(name.startswith("risk:") for name in names), 4)
        self.assertEqual(sum(name.startswith("affects:") for name in names), 16)

    def test_duplicate_and_bad_colour_raise(self):
        label = {"name": "factory:go", "color": "0e8a16", "description": "x"}
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "labels.json").write_text(json.dumps([label, label]), encoding="utf-8")
            with self.assertRaises(ValueError):
                config.load_labels(Path(tmp))
            (Path(tmp) / "labels.json").write_text(
                json.dumps([dict(label, color="0E8A16")]), encoding="utf-8"
            )
            with self.assertRaises(ValueError):
                config.load_labels(Path(tmp))
            (Path(tmp) / "labels.json").write_text(
                json.dumps([dict(label, color="0e8a16\n")]), encoding="utf-8"
            )
            with self.assertRaises(ValueError):
                config.load_labels(Path(tmp))


class PathListAndOutputTests(unittest.TestCase):
    def test_real_path_lists_keep_entries_and_drop_comments(self):
        wire_paths = config.load_path_list(REAL_DIR / "owner-gated-paths.txt")
        forbidden = config.load_path_list(REAL_DIR / "forbidden-paths.txt")
        self.assertIn("crates/wire/", wire_paths)
        self.assertIn("db/scripts/", forbidden)
        self.assertFalse([line for line in wire_paths + forbidden if line.startswith("#") or not line])

    def test_blank_and_comment_lines_are_dropped(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "paths.txt"
            path.write_text("# header\n\n  crates/wire/  \n# note\ndb/scripts/\n", encoding="utf-8")
            self.assertEqual(config.load_path_list(path), ["crates/wire/", "db/scripts/"])

    def test_write_output_appends_when_set(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "github-output"
            settings = config.load_settings({"GITHUB_OUTPUT": str(out)})
            config.write_output(settings, "proceed", "true")
            self.assertEqual(out.read_text(encoding="utf-8"), "proceed=true\n")

    def test_write_output_does_nothing_when_unset(self):
        with tempfile.TemporaryDirectory() as tmp:
            before = sorted(Path(tmp).iterdir())
            config.write_output(config.load_settings({}), "proceed", "true")
            self.assertEqual(sorted(Path(tmp).iterdir()), before)

    def test_run_id(self):
        self.assertEqual(config.run_id(config.load_settings({})), "local")
        settings = config.load_settings({"FACTORY_RUN_URL": "https://example.test/owner/repo/actions/runs/123"})
        self.assertEqual(config.run_id(settings), "123")


if __name__ == "__main__":
    unittest.main()
