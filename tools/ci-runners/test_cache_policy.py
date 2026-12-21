"""Pin the cache policy: main saves the buildkit, Trivy and spec-lint caches, PRs only restore them (D-CI-U)."""
from pathlib import Path
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
MAIN = "github.ref == 'refs/heads/main'"


def workflow(name):
    return yaml.safe_load((ROOT / ".github/workflows" / name).read_text(encoding="utf-8"))


def triggers(wf):
    # PyYAML reads the `on:` key as Python True.
    return wf.get("on", wf.get(True))


def steps_of(wf, job):
    return wf["jobs"][job]["steps"]


def step_named(steps, name):
    return next(step for step in steps if step.get("name") == name)


def uses_save_capable_cache(steps):
    return [step.get("uses", "") for step in steps if step.get("uses", "").startswith("actions/cache@")]


class CachePolicy(unittest.TestCase):
    def test_pr_container_exports_buildkit_from_main_only(self):
        steps = steps_of(workflow("pr-container.yml"), "build-and-smoke")
        build = step_named(steps, "build (load locally, do not push)")
        self.assertIn(MAIN, build["with"]["cache-to"])
        self.assertNotIn(MAIN, build["with"]["cache-from"])

    def test_trivy_saves_from_main_only_and_prs_restore(self):
        steps = steps_of(workflow("pr-container.yml"), "build-and-smoke")
        trivy_index = next(i for i, step in enumerate(steps) if step.get("name") == "scan with Trivy")
        self.assertEqual(steps[trivy_index]["with"]["cache"], "${{ " + MAIN + " }}")
        restores = [
            i for i, step in enumerate(steps)
            if step.get("uses", "").startswith("actions/cache/restore@")
            and step.get("with", {}).get("key", "").startswith("cache-trivy-")
        ]
        self.assertTrue(restores and restores[0] < trivy_index)
        self.assertEqual(uses_save_capable_cache(steps), [])

    def test_spec_lint_saves_from_main_only(self):
        wf = workflow("spec-lint.yml")
        self.assertEqual(triggers(wf)["push"]["branches"], ["main"])
        steps = steps_of(wf, "lint")
        self.assertEqual(uses_save_capable_cache(steps), [])
        save_index = next(i for i, step in enumerate(steps) if step.get("uses", "").startswith("actions/cache/save@"))
        self.assertIn(MAIN, steps[save_index]["if"])
        restore_index = next(i for i, step in enumerate(steps) if step.get("uses", "").startswith("actions/cache/restore@"))
        build_index = next(i for i, step in enumerate(steps) if step.get("name") == "build spec-lint")
        self.assertLess(restore_index, build_index)
        self.assertLess(build_index, save_index)


if __name__ == "__main__":
    unittest.main()
