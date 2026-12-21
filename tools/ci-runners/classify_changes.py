"""Decide which test.yml jobs a PR or merge group needs: the changes job's file classifier.

The rules, in the order classify() applies them:
- Markdown, files under .claude/ and images under docs/ are not code, so a docs-only
  change skips the Rust jobs.
- Some of that Markdown is code: docs/protocol/ (cimmeria-patch-wire's tests read the
  dispatch tables there); the weapon-requirement audit doc (build-and-test's --check);
  tools/token-profile/ (its contract tests read its Markdown); and the NPC registry and
  completion matrices (tools/npc-roster reads them), which run only the Python contracts
  (py_only), not the Rust jobs.
- A merge group is judged by its cumulative diff against main
  (compare/<base_ref>...<head_sha>), never by base_sha. In the queue base_sha is the
  previous entry's head, so a docs-only entry queued behind code entries would skip the
  Rust jobs and land that code untested.
- Any doubt runs everything: no file list, an empty list, a gh failure, a list that
  reaches the API's cap, or an event other than pull_request and merge_group.
- The factory output is separate from the Rust decision: factory/, the package files,
  .nvmrc, .gitattributes and the workflows set it, and any doubt does too (FR-38).
- Factory-only changes (FACTORY_ONLY: factory/, plugins/, the root package files, .nvmrc,
  the factory workflows) skip the Rust jobs and run the factory job and Python contracts (D-CI-T).
"""
import os
import re
import subprocess
import sys
from collections.abc import Mapping
from dataclasses import dataclass

NOCODE = re.compile(r"\.md$|^\.claude/|^docs/.*\.(svg|png|jpe?g|gif)$")
ALWAYS_CODE = [
    re.compile(r"^docs/protocol/"),
    re.compile(r"^docs/analysis/class-start-v6/weapon-requirement-audit\.md$"),
    re.compile(r"^tools/token-profile/"),
]
PY_ONLY = re.compile(r"^docs/analysis/npc-combat-master/(registry/|completion-matrix-)[^/]*\.md$")
# Inputs of the npc-roster coverage check (contract C13) and its tool. A PR that
# touches one runs the Python contracts even with code, so a missing roster row
# shows on the PR, not only in the merge queue (CI-11).
CONTRACT_INPUTS = re.compile(
    r"^db/resources/(Entities|Worlds)/Seed/"
    r"|^tools/npc-roster/"
    r"|^docs/analysis/npc-combat-master/(registry/|completion-matrix-)"
)
# The factory job (test.yml) runs `npm run test:factory`. Any of these changes it, and
# so does any doubt (classify() returns factory=true for those). FR-38.
FACTORY_INPUTS = re.compile(r"^factory/|^plugins/|^package(-lock)?\.json$|^\.nvmrc$|^\.gitattributes$|^\.github/workflows/")
# Factory-only changes skip the Rust jobs too (D-CI-T): the factory job and Python contracts run.
# A lookalike (.gitattributes, test.yml, frontend/package.json) stays code.
FACTORY_ONLY = re.compile(r"^factory/|^plugins/|^package(-lock)?\.json$|^\.nvmrc$|^\.github/workflows/(factory-|cimmeria-factory)[^/]*$")
PR_CAP = 3000  # the pulls/<n>/files API cap
COMPARE_CAP = 300  # the compare API's file-list cap


@dataclass(frozen=True)
class Decision:
    """What the changes job outputs: whether the Rust jobs run, and why."""

    code: bool  # fmt, clippy, build-and-test (and contracts, with full) run
    py_only: bool  # only the Python contracts run (NPC registry Markdown, CI-02)
    reason: str
    contracts: bool  # the Python contracts run on this PR even without `full` (CI-11)
    factory: bool = True  # the factory job runs `npm run test:factory` (FR-38); true on doubt


def classify(files: list[str] | None, cap: int) -> Decision:
    """Classify a file list; any doubt (no list, a list at the cap) runs everything."""
    if not files:
        return Decision(True, False, "no file list", True, True)
    if len(files) >= cap:
        return Decision(True, False, f"file list reached the {cap}-file cap", True, True)
    # Scanned before the loop: the loop returns at the first code path.
    contracts = any(CONTRACT_INPUTS.search(f) for f in files)
    factory = any(FACTORY_INPUTS.search(f) for f in files)
    py = fac = False
    for f in files:
        if PY_ONLY.search(f):
            py = True
            continue
        # Before the NOCODE skip, so a factory Markdown file (plugins/.../agents/x.md) counts too.
        if FACTORY_ONLY.search(f):
            fac = True
            continue
        if not NOCODE.search(f) or any(p.search(f) for p in ALWAYS_CODE):
            return Decision(True, False, f"code path {f}", contracts, factory)
    if py:
        return Decision(False, True, "NPC registry Markdown: Python contracts only", True, factory)
    if fac:
        return Decision(False, False, "factory only: factory job and Python contracts", True, True)
    return Decision(False, False, "docs and agent config only", contracts, factory)


def compare_path(repo: str, base_ref: str, head_sha: str) -> str:
    """The compare API path from the base branch to the group head."""
    return f"repos/{repo}/compare/{base_ref.removeprefix('refs/heads/')}...{head_sha}"


def _gh_lines(args: list[str], run) -> list[str] | None:
    """Non-empty stdout lines of `gh api`, or None when the call fails."""
    try:
        r = run(["gh", "api", *args], capture_output=True, text=True, check=False)
    except OSError:
        return None
    if r.returncode != 0:
        return None
    return [line for line in r.stdout.splitlines() if line.strip()]


def changed_files(env: Mapping[str, str], run=subprocess.run) -> tuple[list[str] | None, int, str]:
    """The changed files for this event: (files or None on any doubt, cap, base label)."""
    event, repo = env.get("EVENT", ""), env.get("REPO", "")
    if event == "pull_request":
        pr = env.get("PR", "")
        # FR-38.2: a rename also names its previous path, so a move out of factory/ is classified.
        files = _gh_lines(["--paginate", f"repos/{repo}/pulls/{pr}/files", "--jq", ".[] | .filename, (.previous_filename // empty)"], run)
        return files, PR_CAP, f"pull/{pr}"
    if event == "merge_group":
        base_ref, head = env.get("BASE_REF", ""), env.get("HEAD", "")
        if not base_ref or not head:
            return None, COMPARE_CAP, "merge_group without base_ref or head_sha"
        path = compare_path(repo, base_ref, head)
        return _gh_lines([path, "--jq", ".files[] | .filename, (.previous_filename // empty)"], run), COMPARE_CAP, path
    return None, 0, f"event {event or 'unknown'} runs everything"


def main(env: Mapping[str, str] | None = None, run=subprocess.run) -> int:
    """Log the decision, write the step outputs, and return 0 (the step never fails on a decision)."""
    env = os.environ if env is None else env
    files, cap, label = changed_files(env, run)
    decision = classify(files, cap)
    print(f"classify: event={env.get('EVENT', '')} base={label} files={len(files or [])} cap={cap} "
          f"code={str(decision.code).lower()} py_only={str(decision.py_only).lower()} "
          f"contracts={str(decision.contracts).lower()} factory={str(decision.factory).lower()} "
          f"reason={decision.reason}")
    output = env.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as fh:
            fh.write(f"code={str(decision.code).lower()}\n")
            fh.write(f"py_only={str(decision.py_only).lower()}\n")
            fh.write(f"contracts={str(decision.contracts).lower()}\n")
            fh.write(f"factory={str(decision.factory).lower()}\n")
    if decision.py_only:
        print("::notice::Only NPC registry Markdown and docs changed; running the Python contracts only.")
    elif not decision.code:
        print("::notice::Only docs and agent config changed; skipping the Rust jobs.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
