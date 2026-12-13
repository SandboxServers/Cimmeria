# CI review: work packets (wave 1)

Ledger: [README.md](README.md). Resume card: [RESUME.md](RESUME.md). Skill: `campaign-packet`.

Status (2026-12-12): CI-01 (#2333), CI-02 (#2337), CI-03 (#2332) and CI-04 (#2336) are merged, and D-CI1 is applied (ruleset 24891672 is `ALLGREEN`). Their timing effect is not measured yet. The packet text below is the original brief.

Owner approval (2026-12-12): wave 1 = CI-01, CI-02, CI-03, CI-04, plus D-CI1 = yes (merge queue grouping HEADGREEN to ALLGREEN, applied by a human, step [D-CI1](#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet)). CI-10 is the small docs packet that follows the ruleset change.

Base: `origin/main` at or after `175dc5f33` (2026-12-13). The main checkout is stale (2026-10-24): read and edit files only inside your own worktree, which `mk-worktree.ps1` creates from a fresh `origin/main`.

## Dispatch rules

- `Host: windows` for every packet. PowerShell only; never Bash, never Git Bash, never WSL.
- One worktree per packet: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ci-0N` (CI-10: `ci-10`), made by `ops` with `pwsh tools/build-lane/mk-worktree.ps1 <branch> <name>`. No packet needs a test database.
- Report path: `<worktree>\.claude\reports\ci-review\<packet>-coder.md`. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
- Coders commit locally and stop. No push, no PR, no `git stash`, no `git worktree prune`, no `--no-verify`.
- One PR per packet (no integration branch): CI-01 is a correctness fix and must land on its own, and each PR's own `merge_group` run is its proof.
- Every packet keeps green CI mandatory for merge. No packet may weaken a required check: do not touch the `gate` or `nightly-report` jobs, add `continue-on-error`, remove a step, or loosen an `if:` other than the one the packet names. The ruleset is changed only by the human step D-CI1.

### Waves, dependencies and merge order

| Stage | Packets (parallel) | Starts when | Wave review | Ship order |
|---|---|---|---|---|
| 1A | CI-01, CI-03 | now | one wave loop over both | CI-01, then CI-03 |
| 1B | CI-02, CI-04, CI-10 | CI-02: CI-01 merged. CI-04: CI-03 merged. CI-10: D-CI1 applied and confirmed | one wave loop over all three | CI-02, CI-04, CI-10 |

Merge order across the wave: **CI-01, CI-03, CI-02, CI-04, CI-10** (D-CI-B: CI-01 lands before anything that raises queue concurrency). Merge one at a time with `ship.ps1 merge <PR> --retire <name>` (no wave enqueue: D-CI4 is open). Stage 1B worktrees are created from `origin/main` after their base has merged, so nothing is stacked.

Files touched by more than one packet:

| File | Packets | Hazard |
|---|---|---|
| `.github/workflows/test.yml` | CI-01 (`changes` job, comments), CI-03 (live nextest `run:` line), CI-02 (`contracts` `if:`), CI-04 (two live-DB step lines, one comment) | CI-01 and CI-03 run in parallel on different lines; git merges them. CI-01 makes the file shorter; CI-02, CI-03 and CI-04 must not add lines (hard cap 700) |
| `tools/ci-runners/classify_changes.py`, `test_classify_changes.py` | CI-01 creates, CI-02 edits | CI-02 starts after CI-01 merged |
| `tools/ci-runners/test_workflow_policy.py` | CI-01 (two new tests), CI-02 (contracts `if` assertion) | sequential |
| `tools/test-live-db.sh`, `tools/ci-runners/test_live_db_script.py` | CI-03 creates the flags and test, CI-04 extends | CI-04 starts after CI-03 merged |
| `docs/agents/pre-pr-checks.md` | CI-01 (§ Merge queue bullet), CI-02 (CI checks row), CI-03 and CI-04 (live-DB failure note), CI-10 (§ Merge queue first bullet) | different paragraphs except CI-03/CI-04, which are sequential |
| `docs/architecture/build-system.md` | CI-01 and CI-02 (§12 `changes` bullet), CI-10 (§13 first bullet) | sequential |
| `TESTING.md` | CI-02 (CI section), CI-03 (live-DB section) | different paragraphs |

### How workflow changes are verified

cargo cannot test a workflow. Each packet proves itself in three layers, and says which in its report:
1. Python unit and policy tests in `tools/ci-runners/` (stdlib `unittest`; the policy tests need PyYAML 6.0.3). The `contracts` job runs every `tools/ci-runners/test_*.py` in CI, so a new test file runs there with no workflow change.
2. YAML loads: the policy tests `yaml.safe_load` `test.yml`. `actionlint` is not installed and not used in this repo; do not install it.
3. CI on the PR, then its own `merge_group` run, is the proof of record. Workflow edits run in the queue from the PR's own commit, so the queue run of each PR exercises its change. The orchestrator records the numbers through `ops` CI reads.

Running the Python suite on Windows, from the worktree root:

```powershell
Set-Location <worktree>; python -c "import yaml" 2>$null; if (-not $?) { python -m venv "$env:TEMP\ci-policy"; & "$env:TEMP\ci-policy\Scripts\python.exe" -m pip install --disable-pip-version-check PyYAML==6.0.3 }
Set-Location <worktree>; python -m unittest discover -s tools/ci-runners -p "test_*.py"   # or $env:TEMP\ci-policy\Scripts\python.exe
```

## Contract

### C1. `tools/ci-runners/classify_changes.py` (CI-01 creates, CI-02 extends)

Stdlib only (no PyYAML). Python 3.10+. LF line endings.

```python
NOCODE: re.Pattern          # r"\.md$|^\.claude/|^docs/.*\.(svg|png|jpe?g|gif)$"
ALWAYS_CODE: list[re.Pattern]
PR_CAP = 3000               # the pulls/<n>/files API cap
COMPARE_CAP = 300           # the compare API's file-list cap

@dataclass(frozen=True)
class Decision:
    code: bool              # fmt, clippy, build-and-test (and contracts, with full) run
    py_only: bool           # only the Python contracts run (CI-02); always False in CI-01
    reason: str

def classify(files: list[str] | None, cap: int) -> Decision
def compare_path(repo: str, base_ref: str, head_sha: str) -> str
    # "repos/<repo>/compare/<branch>...<head_sha>", branch = base_ref without "refs/heads/"
def changed_files(env: Mapping[str, str], run=subprocess.run) -> tuple[list[str] | None, int, str]
    # (files or None on any doubt, cap, base label for the log)
def main(env: Mapping[str, str] | None = None, run=subprocess.run) -> int   # always 0
```

Environment the workflow passes: `EVENT`, `REPO`, `PR`, `BASE_REF` (= `github.event.merge_group.base_ref`), `HEAD` (= `github.event.merge_group.head_sha`), `GH_TOKEN`, and the runner's `GITHUB_OUTPUT`.

Outputs appended to `$GITHUB_OUTPUT`: `code=true|false` and `py_only=true|false`. One log line: `classify: event=<e> base=<label> files=<n> cap=<c> code=<b> py_only=<b> reason=<r>`. When `code` is false it also prints `::notice::Only docs and agent config changed; skipping the Rust jobs.`

Fail-safe rules (must not change): no list, an empty list, a `gh` failure, or a list at or over the cap gives `code=true`. Any event other than `pull_request` and `merge_group` gives `code=true` without calling `gh`. An exception in the script fails the step, which fails `changes`, which fails `ci gate` (fail-closed).

`changes` job outputs after CI-01: `code`, `py_only`, `full`, `linux`.

### C2. `tools/test-live-db.sh` flags (CI-03 adds, CI-04 adds)

Flags, any order, before nextest args: existing `--llvm-cov`, `--build-only`, `--wireclient`; new:
- `--dry-run` (CI-03): print the nextest command that would run (one line, words joined by spaces) and exit 0, before the `DATABASE_URL` check and before any cloning. Used only by tests.
- `--db-only` (CI-03): the run adds `-E 'test(~live_db)'`. It is ignored with `--build-only` (a filter does not change the build, and in the `--llvm-cov --build-only` path a second `-E` would union with `none()` and run tests). It exits 2 with `--wireclient`.
- `--workspace-build` (CI-04): selects `--workspace $WORKSPACE_EXCLUDES` instead of `-p <crate>... --lib`, and filters with one expression `kind(lib) & (package(=<c1>) | package(=<c2>) ...)`, plus `& test(~live_db)` with `--db-only`. It exits 2 with `--wireclient`, with `--llvm-cov`, or when `WORKSPACE_EXCLUDES` is unset or empty. With `--build-only` it adds no `-E`.

The `LIVE_DB_CRATES=(` ... `)` block keeps its exact shape: `crates/services/src/live_db_wrapper_tests.rs` parses it. `tools/test-live-db.ps1` is not changed; the new flags are CI-only.

## Stage 1A

### CI-01: classify merge groups against main, in a tested script

`Host: windows` · branch `ci-review/ci-01-cumulative-classify` · worktree `ci-01` · size about 40k

**Why.** In a merge group the `changes` filter diffs `merge_group.base_sha...head_sha`. Under the queue, `base_sha` is the previous entry's temporary head, so a docs-only entry behind code entries sees only its own docs, skips the Rust jobs, goes green in 30 s, and lands every code entry ahead of it untested (README Summary 1 and §1e: #2258 turned main red for 66 min). The fix diffs `main...head_sha`, which covers every entry in the group.

**Rules for this packet.**
- PowerShell only, from the worktree root (`Set-Location <worktree>;` in every call). No cargo at all: this packet touches no Rust.
- Edit only the files listed below. No `git stash`, no push.
- Python and `.github/workflows/*.yml` are LF. `docs/**/*.md` and `tools/ci-runners/README.md` are CRLF in the working tree; keep CRLF when editing them (Edit keeps it; never rewrite a whole doc file with LF).
- Files: soft cap 500, hard cap 700 lines. `test.yml` is 705 lines on `origin/main`; after this packet it must be **at most 690** (check with `(Get-Content .github/workflows/test.yml).Count`).
- Do not touch the `gate` or `nightly-report` jobs, any job's `if:` or `runs-on:`, the `route` step, or the ruleset.
- Tests are stdlib `unittest` unit tests (TESTING.md: pure logic gets a unit test). Each must fail when the fix is reverted.

**Files.**
1. New `tools/ci-runners/classify_changes.py` (contract C1).
2. New `tools/ci-runners/test_classify_changes.py`.
3. `.github/workflows/test.yml`: the `changes` job.
4. `tools/ci-runners/test_workflow_policy.py`: two new test methods.
5. Docs: `tools/ci-runners/README.md`, `docs/architecture/build-system.md` §12, `docs/agents/pre-pr-checks.md` § Merge queue.

**1. `classify_changes.py`.** First line of the module docstring is the tools-catalog summary: `"""Decide which test.yml jobs a PR or merge group needs: the changes job's file classifier.`. The rest of the docstring carries the rules that today sit in the YAML comment (test.yml lines 60-70): Markdown, `.claude/` and images under `docs/` are not code; `docs/protocol/` is code (cimmeria-patch-wire's tests read the dispatch tables); the weapon-requirement audit doc is code (build-and-test's `--check`); `tools/token-profile/` is code (its contract tests read its Markdown); the NPC registry and completion matrices are code (`tools/npc-roster` reads them); a merge group is judged by its cumulative diff against main (`compare/<base_ref>...<head_sha>`), never by `base_sha`, which in the queue is the previous entry's head; any doubt runs everything. Code shape:

```python
NOCODE = re.compile(r"\.md$|^\.claude/|^docs/.*\.(svg|png|jpe?g|gif)$")
ALWAYS_CODE = [
    re.compile(r"^docs/protocol/"),
    re.compile(r"^docs/analysis/class-start-v6/weapon-requirement-audit\.md$"),
    re.compile(r"^tools/token-profile/"),
    re.compile(r"^docs/analysis/npc-combat-master/(registry/|completion-matrix-)"),
]

def classify(files, cap):
    if not files:
        return Decision(True, False, "no file list")
    if len(files) >= cap:
        return Decision(True, False, f"file list reached the {cap}-file cap")
    for f in files:
        if not NOCODE.search(f) or any(p.search(f) for p in ALWAYS_CODE):
            return Decision(True, False, f"code path {f}")
    return Decision(False, False, "docs and agent config only")

def compare_path(repo, base_ref, head_sha):
    return f"repos/{repo}/compare/{base_ref.removeprefix('refs/heads/')}...{head_sha}"

def _gh_lines(args, run):
    try:
        r = run(["gh", "api", *args], capture_output=True, text=True, check=False)
    except OSError:
        return None
    if r.returncode != 0:
        return None
    return [line for line in r.stdout.splitlines() if line.strip()]

def changed_files(env, run=subprocess.run):
    event, repo = env.get("EVENT", ""), env.get("REPO", "")
    if event == "pull_request":
        pr = env.get("PR", "")
        return _gh_lines(["--paginate", f"repos/{repo}/pulls/{pr}/files", "--jq", ".[].filename"], run), PR_CAP, f"pull/{pr}"
    if event == "merge_group":
        base_ref, head = env.get("BASE_REF", ""), env.get("HEAD", "")
        if not base_ref or not head:
            return None, COMPARE_CAP, "merge_group without base_ref or head_sha"
        path = compare_path(repo, base_ref, head)
        return _gh_lines([path, "--jq", ".files[].filename"], run), COMPARE_CAP, path
    return None, 0, f"event {event or 'unknown'} runs everything"
```

`main()` builds the decision, prints the log line (C1), appends both outputs to `env["GITHUB_OUTPUT"]` when set (open with `"a"`, UTF-8), prints the `::notice::` line when `code` is false, and returns 0. End with `if __name__ == "__main__": sys.exit(main())`. About 110 lines with the docstring.

**2. `test_classify_changes.py`** (about 150 lines; import the module with `sys.path.insert(0, str(Path(__file__).parent))`). Tests:
- `ClassifyTable`: one `subTest` per row, asserting `(code, py_only)` with cap 300:
  `["README.md"]` (False, False); `[".claude/agents/x.md", ".claude/settings.json"]` (False, False); `["docs/a/b.png", "docs/c.svg"]` (False, False); `["img.png"]` (True); `["docs/protocol/cell-dispatch-table.md"]` (True); `["docs/analysis/class-start-v6/weapon-requirement-audit.md"]` (True); `["tools/token-profile/README.md"]` (True); `["docs/analysis/npc-combat-master/registry/roster-owners.md"]` (True); `["docs/analysis/npc-combat-master/completion-matrix-a.md"]` (True); `["docs/analysis/npc-combat-master/npc/x.md"]` (False); `["README.md", "tools/x.py"]` (True); `[".github/workflows/test.yml"]` (True); `["crates/a/src/lib.rs"]` (True).
- `test_empty_and_missing_lists_run_everything`: `[]` and `None` give `code=True`.
- `test_cap_runs_everything`: 300 `docs/x{i}.md` files with cap 300 give `code=True`; 299 give `code=False`.
- `test_compare_path_uses_the_branch_not_the_ref`: `compare_path("o/r", "refs/heads/main", "abc")` is `"repos/o/r/compare/main...abc"`.
- `test_merge_group_diffs_against_main` (**the revert proof**): a fake `run` that records its argv and returns stdout `"crates/a/src/lib.rs\n"` when the path contains `compare/main...` and `"docs/x.md\n"` for anything else (the previous entry's head). Call `main(env={"EVENT": "merge_group", "REPO": "o/r", "BASE_REF": "refs/heads/main", "HEAD": "h2", "GITHUB_OUTPUT": <temp file>}, run=fake)`; assert the output file holds `code=true` and the recorded path is `repos/o/r/compare/main...h2`. It fails if the script diffs against anything but main.
- `test_pull_request_uses_the_paginated_files_api`: docs-only stdout; output file holds `code=false` and `py_only=false`; argv has `--paginate` and `repos/o/r/pulls/7/files`.
- `test_gh_failure_runs_everything`: fake returns `returncode=1`; output `code=true`.
- `test_schedule_runs_everything_without_gh`: `EVENT=schedule`; output `code=true`; fake never called.
- `test_merge_group_without_base_ref_runs_everything`.
Use `types.SimpleNamespace(returncode=0, stdout=..., stderr="")` for the fake result and `tempfile.TemporaryDirectory()` for `GITHUB_OUTPUT`; capture stdout with `contextlib.redirect_stdout`.

**3. `test.yml`, `changes` job.**
- Replace the comment block above `changes:` (lines 60-83) with a shorter one: keep the runner-routing paragraph (lines 76-83) word for word; replace lines 60-74 with about five lines: the job decides whether the Rust jobs run; the file rules live in `tools/ci-runners/classify_changes.py`; a merge group is judged by its cumulative diff against main (`base_ref`), never `base_sha`; nightly and manual runs run everything; any doubt runs everything; output `full` is unchanged (keep its one-sentence meaning).
- Add to `outputs:` `py_only: ${{ steps.filter.outputs.py_only }}`.
- Before the `filter` step add:
  ```yaml
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
          sparse-checkout: tools/ci-runners
  ```
- Replace the `filter` step's env and script with: env `GH_TOKEN: ${{ github.token }}`, `EVENT: ${{ github.event_name }}`, `PR: ${{ github.event.pull_request.number }}`, `BASE_REF: ${{ github.event.merge_group.base_ref }}`, `HEAD: ${{ github.event.merge_group.head_sha }}`, `REPO: ${{ github.repository }}`; `run: python3 tools/ci-runners/classify_changes.py`. The string `merge_group.base_sha` must not appear anywhere in the file afterwards.

**4. `test_workflow_policy.py`**, add to `WorkflowPolicy`:

```python
    def test_changes_job_classifies_merge_groups_against_main(self):
        text = (ROOT / ".github/workflows/test.yml").read_text()
        self.assertNotIn("merge_group.base_sha", text)
        changes = workflow("test.yml")["jobs"]["changes"]
        step = next(s for s in changes["steps"] if s.get("id") == "filter")
        self.assertEqual(step["env"]["BASE_REF"], "${{ github.event.merge_group.base_ref }}")
        self.assertIn("tools/ci-runners/classify_changes.py", step["run"])
        self.assertEqual(changes["outputs"]["py_only"], "${{ steps.filter.outputs.py_only }}")

    def test_ci_workflow_stays_under_the_hard_cap(self):
        self.assertLess(len((ROOT / ".github/workflows/test.yml").read_text().splitlines()), 700)
```

Revert proof: put `BASE: ${{ github.event.merge_group.base_sha }}` back and the first test fails; restore the old inline script and the file is 705 lines, so the second fails.

**5. Docs** (CRLF, edit in place):
- `tools/ci-runners/README.md`: add a row to the file table, `` | `classify_changes.py`, `test_classify_changes.py` | The `changes` job's file classifier: which `test.yml` jobs a PR or merge group needs; a merge group is diffed against main | ``. Do not hand-edit `tools/README.md` (its catalog is generated).
- `docs/architecture/build-system.md` §12, the bullet that starts "A `changes` job skips": append "The rules live in `tools/ci-runners/classify_changes.py`. A merge group is classified by its cumulative diff against `main` (`compare/<base_ref>...<head_sha>`), not against `base_sha`, which in the queue is the previous entry's head: before 2026-12, a docs-only entry queued behind code entries skipped the Rust jobs and landed them untested ([ci-review](../analysis/ci-review/README.md))."
- `docs/agents/pre-pr-checks.md` § Merge queue, after the "One required check" bullet, add a bullet: "**A merge group is classified against `main`.** The `changes` job diffs `main...` the group head, so a docs-only PR queued behind code PRs runs the full suite, as their code is in its group ([classify_changes.py](../../tools/ci-runners/classify_changes.py))."

**Checks, in order.** (1) `python -m py_compile tools/ci-runners/classify_changes.py`. (2) The `tools/ci-runners` suite (see § How workflow changes are verified): every test passes, including the two new policy tests. (3) Revert proof, then undo it: in `classify_changes.py` change `compare_path(repo, base_ref, head)` to `compare_path(repo, "prev", head)`, run the suite, see `test_merge_group_diffs_against_main` fail, restore; record both runs in the report. (4) `(Get-Content .github/workflows/test.yml).Count` is at most 690. (5) `pwsh tools/lint-md.ps1` on the three docs, if it accepts paths; otherwise skip and say so.

**Verification in CI.** The PR run (`pull_request` path) must log `classify: event=pull_request ... code=true` (the PR touches `.py` and `.yml`). Its own `merge_group` run must log `base=repos/SandboxServers/Cimmeria/compare/main...<sha>`. Post-merge (the orchestrator, through `ops` CI reads): the next docs-only entry queued behind a code entry logs `code=true`.

**Docs rows owed** (doc-update-map, "CI workflow triggers or gating"): `pre-pr-checks.md` § Merge queue, `build-system.md` §12, `tools/ci-runners/README.md`. TESTING.md's CI paragraph stays accurate and is not changed.

**Commit subject.** `fix(ci): classify merge groups against main, not the previous queue entry (CI-01)`

### CI-03: the live-DB tier runs only live_db tests in CI

`Host: windows` · branch `ci-review/ci-03-live-db-only` · worktree `ci-03` · size about 30k

**Why.** The live tier re-runs 7,837 non-DB tests that already passed in the workspace tier (README §1c: 10,956 tests in the live tier, 3,119 of them `live_db`). The guard `every_live_db_test_is_in_the_live_db_group` already forces every DB test to carry `live_db` in its name, so filtering on it loses no DB coverage.

**Rules for this packet.**
- PowerShell only, from the worktree root (`Set-Location <worktree>;` in every call). Never run bash yourself; the bash-driven tests skip on Windows and run in CI.
- Every compiling cargo call goes through the lane: `pwsh tools/build-lane/lane.ps1 cargo ...`. Never call cargo directly.
- `tools/test-live-db.sh` and `.github/workflows/*.yml` are LF (`.gitattributes`); `TESTING.md` and `docs/**/*.md` are CRLF in the working tree; keep each file's endings.
- Do not add lines to `test.yml` (hard cap 700; CI-01 is shrinking it in parallel). Change only the one `run:` line named below.
- Do not change the `LIVE_DB_CRATES=(` block's shape, `tools/test-live-db.ps1`, or `tools/build-lane/live-db-test.*`; the local default stays every lib test.
- Edit only the files listed. No `git stash`, no push. Files: soft cap 500, hard cap 700.

**Files.** `tools/test-live-db.sh`; `.github/workflows/test.yml` (one line); new `tools/ci-runners/test_live_db_script.py`; `TESTING.md`; `docs/agents/pre-pr-checks.md`.

**1. `tools/test-live-db.sh`** (contract C2, `--dry-run` and `--db-only`).
- Usage header: add `#   tools/test-live-db.sh --db-only [args...]   # only the live_db tests (CI: the rest ran in the workspace pass)` and `#   tools/test-live-db.sh --dry-run [flags...]   # print the nextest command and exit (tests)`.
- Flag loop: add `--db-only) db_only=1; shift ;;` and `--dry-run) dry_run=1; shift ;;`, with `db_only=0` and `dry_run=0` beside the other defaults.
- After the `if [ $wireclient -eq 1 ] ... fi` block that finishes `nextest`:
  ```bash
  filter=()
  if [ $db_only -eq 1 ]; then
    if [ $wireclient -eq 1 ]; then
      echo "test-live-db: --db-only does not apply to --wireclient" >&2
      exit 2
    fi
    filter=(-E 'test(~live_db)')
  fi
  ```
- In the `--build-only` branch, before each `exec`, print and exit when dry-running: `if [ $dry_run -eq 1 ]; then echo "${nextest[*]} --no-run $*"; exit 0; fi` (for the `--llvm-cov` sub-branch print its `-E 'none()' --no-tests=pass` form). The build never gets `filter`.
- Just before the `DATABASE_URL` check: `if [ $dry_run -eq 1 ]; then echo "${nextest[*]} ${filter[*]-} $*"; exit 0; fi`.
- Final line: `exec "${nextest[@]}" ${filter[@]+"${filter[@]}"} "$@"` (the `+` form is safe under `set -u` with an empty array).

**2. `test.yml`.** In `build-and-test`, the step `cargo nextest run (live DB)`: `run: bash tools/test-live-db.sh` becomes `run: bash tools/test-live-db.sh --db-only`. Nothing else in the file changes; `coverage-live-db` keeps every lib test.

**3. New `tools/ci-runners/test_live_db_script.py`** (stdlib only, about 70 lines). Docstring first line: `"""Dry-run checks for tools/test-live-db.sh's CI flags; the bash cases run in CI (Linux) and skip on Windows.`

```python
ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "tools/test-live-db.sh"
BASH = None if sys.platform == "win32" else shutil.which("bash")

def dry_run(*args, **extra_env):
    env = {k: v for k, v in os.environ.items() if k not in ("DATABASE_URL", "WORKSPACE_EXCLUDES")}
    env.update(extra_env)
    return subprocess.run([BASH, str(SCRIPT), "--dry-run", *args], capture_output=True, text=True, env=env, cwd=ROOT)
```

Tests in `class LiveDbScript(unittest.TestCase)`:
- `test_ci_live_step_passes_db_only` (no bash needed, runs everywhere): `"bash tools/test-live-db.sh --db-only"` is in `test.yml`'s text. Revert the workflow line and it fails, on Windows too.
- `@unittest.skipUnless(BASH, "needs bash; runs in CI")` on the rest:
  - `test_db_only_adds_the_live_db_filter`: exit 0; stdout has `--profile=ci-live-db`, `--lib` and `-E test(~live_db)`.
  - `test_default_run_has_no_filter`: no `test(~live_db)` in stdout.
  - `test_build_only_ignores_db_only`: `--db-only --build-only` prints `--no-run` and no `test(~live_db)`.
  - `test_db_only_refuses_wireclient`: `--db-only --wireclient` exits 2.

Revert proof: removing the `--db-only` branch from the script fails `test_db_only_adds_the_live_db_filter` in the CI `contracts` job; locally, reverting the workflow line fails the first test.

**4. Docs** (CRLF):
- `TESTING.md`, the paragraph that starts "Without `--wireclient`, the script runs": add after its first sentence "CI adds `--db-only`, which passes `-E 'test(~live_db)'`, so the CI live tier runs only the live-DB tests; the other tests of those crates already passed in the workspace pass. Run without it, the script still runs every lib test of those crates."
- `docs/agents/pre-pr-checks.md`, the "build-and-test fails in the live-DB pass" note: after "`cargo nextest run --profile=ci-live-db --lib` over every crate in its list" insert ", in CI with `--db-only`, so only the tests whose name contains `live_db`".

**Checks, in order.** (1) `Set-Location <worktree>; pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-services live_db_wrapper` passes (the crate-list parser still reads the script). (2) The `tools/ci-runners` suite passes (the bash cases report skipped on Windows; say so in the report). (3) Revert proof: change the workflow line back, run the suite, see `test_ci_live_step_passes_db_only` fail, restore. (4) `git diff --stat` shows `test.yml` with 1 insertion and 1 deletion.

**Verification in CI and measurement.** Baseline (README §1c, hosted): live nextest step p50 5.33 min, `Starting 10956 tests`. In the PR's own `merge_group` run, the live step's nextest line must say about 3,100 tests (`Starting N tests across M binaries (K tests skipped)`, with K about 7,800), the `contracts` job must show the four bash cases passing, and the run must be green. The orchestrator records the live step time over the next 5 queue runs; acceptance is a p50 drop of at least 45 s.

**Docs rows owed.** TESTING.md live-DB section; `pre-pr-checks.md` CI-failure note. The build-system ADR is unchanged.

**Commit subject.** `perf(ci): live-DB tier runs only live_db tests in CI (CI-03)`

## Stage 1B

### CI-02: NPC registry Markdown runs only the Python contracts

`Host: windows` · branch `ci-review/ci-02-registry-py-only` · worktree `ci-02` (create after CI-01 has merged) · size about 25k

**Why.** One docs PR in three ran the full 16 to 23 min Rust suite because the NPC registry Markdown counts as code, yet only `tools/npc-roster` reads it, and its tests in the `contracts` job check the real registry (`test_repo_completion_is_clean`). D-CI-A decided this class is `py_only`.

**Rules for this packet.** PowerShell only, from the worktree root. No cargo (no Rust touched). Edit only the listed files; no `git stash`, no push. Python and YAML are LF; `docs/**/*.md` and `TESTING.md` are CRLF. Do not add lines to `test.yml` (it must stay under 700). Only the `contracts` job's `if:` changes; fmt, clippy, build-and-test, gate and nightly-report stay as they are. Unit tests must fail on revert.

**Contract excerpt (C1).** `classify(files, cap) -> Decision(code, py_only, reason)`; `py_only` true means only `contracts` runs. Fail-safe rules unchanged: no list, empty list or cap gives `code=true`.

**Files.** `tools/ci-runners/classify_changes.py`, `tools/ci-runners/test_classify_changes.py`, `tools/ci-runners/test_workflow_policy.py`, `.github/workflows/test.yml`, `TESTING.md`, `docs/agents/pre-pr-checks.md`, `docs/architecture/build-system.md`.

**1. `classify_changes.py`.** Remove the registry pattern from `ALWAYS_CODE`. Add `PY_ONLY = re.compile(r"^docs/analysis/npc-combat-master/(registry/|completion-matrix-)[^/]*\.md$")`. In `classify`, after the empty and cap checks:

```python
    py = False
    for f in files:
        if PY_ONLY.search(f):
            py = True
            continue
        if not NOCODE.search(f) or any(p.search(f) for p in ALWAYS_CODE):
            return Decision(True, False, f"code path {f}")
    if py:
        return Decision(False, True, "NPC registry Markdown: Python contracts only")
    return Decision(False, False, "docs and agent config only")
```

In `main`, when `py_only` is true print `::notice::Only NPC registry Markdown and docs changed; running the Python contracts only.` instead of the docs notice. Update the docstring's registry sentence.

**2. Tests.** In `ClassifyTable` change the two registry rows to `(False, True)` and add: registry `.md` plus `crates/a/src/lib.rs` (True, False); registry `.md` plus `README.md` (False, True); `docs/analysis/npc-combat-master/registry/data.csv` (True, False); `docs/analysis/npc-combat-master/registry/sub/x.md` (False, False, as `npc-roster` reads only direct children). Add `test_registry_only_pull_request_writes_py_only` through `main` with a fake `run`: the output file holds `code=false` and `py_only=true`.

In `test_workflow_policy.py`, `test_contracts_run_in_parallel_and_remain_gating`, replace `self.assertEqual(contracts["if"], jobs["build-and-test"]["if"])` with:

```python
        self.assertEqual(contracts["if"], "needs.changes.outputs.py_only == 'true' || ("
                         + jobs["build-and-test"]["if"] + ")")
        for job in ["fmt", "clippy", "build-and-test"]:
            self.assertNotIn("py_only", jobs[job]["if"])
```

**3. `test.yml`.** `contracts`' `if:` becomes `needs.changes.outputs.py_only == 'true' || (needs.changes.outputs.code == 'true' && needs.changes.outputs.full == 'true')`. Edit the comment above `contracts` in place (same line count): it also runs alone, on PR pushes as well, when only NPC registry Markdown changed. A skipped `contracts` still passes the gate, and a failed one still fails it.

**4. Docs** (CRLF), replacing the sentence that calls the registry code:
- `TESTING.md` CI paragraph: "the NPC roster register and completion matrices under `docs/analysis/npc-combat-master/` run only the `contracts` job (its `tools/npc-roster` tests read them), on PR pushes and in the queue".
- `docs/agents/pre-pr-checks.md` CI checks table, first row's last cell: the same change.
- `docs/architecture/build-system.md` §12 `changes` bullet: the same change.

**Checks.** (1) The `tools/ci-runners` suite passes. (2) Revert proof: put the registry pattern back in `ALWAYS_CODE`, run the suite, see the registry rows fail, restore. (3) `(Get-Content .github/workflows/test.yml).Count` is under 700.

**Verification in CI.** The PR touches `.py` and `.yml`, so its runs are `code=true`. After merge, the next registry-only PR must log `py_only=true`, run `Python contracts` with `npc-roster coverage check tests` passing, skip the Rust jobs, and finish its queue run in under 3 min (baseline 16 to 23 min, README §1a). The orchestrator records it.

**Docs rows owed.** TESTING.md CI section, `pre-pr-checks.md` CI checks table, `build-system.md` §12.

**Commit subject.** `perf(ci): NPC registry Markdown runs only the Python contracts (CI-02)`

### CI-04: the live-DB tier reuses the workspace build

`Host: windows` · branch `ci-review/ci-04-live-reuse-build` · worktree `ci-04` (create after CI-03 has merged) · size about 35k

**Why.** "Build live-DB test binaries" takes 2.25 min on hosted runners after the workspace build (README §1c). The tier builds with `-p <30 crates> --lib`, and cargo resolves features over only those packages, so units whose feature set differs from the `--workspace` build compile again. The workspace nextest step, which uses `--workspace $WORKSPACE_EXCLUDES`, recompiles nothing. Running the tier with that same selection, and selecting the crates with a nextest filterset, makes the feature set identical. The crate list stays explicit (#615).

**Rules for this packet.** PowerShell only, from the worktree root; never run bash yourself. Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1`. `tools/test-live-db.sh` and `test.yml` are LF; docs are CRLF. Do not add lines to `test.yml`. Do not change the `LIVE_DB_CRATES=(` block's shape, `tools/test-live-db.ps1`, `tools/build-lane/live-db-test.*` or the `coverage-live-db` job. Edit only the listed files; no `git stash`, no push. Caps 500/700.

**Contract excerpt (C2).** `--workspace-build` selects `--workspace $WORKSPACE_EXCLUDES` and one filter `kind(lib) & (package(=c1) | ...)`, plus `& test(~live_db)` with `--db-only`. It exits 2 with `--wireclient`, with `--llvm-cov`, or without `WORKSPACE_EXCLUDES`. With `--build-only` it adds no `-E`. `--dry-run` prints the command.

**Files.** `tools/test-live-db.sh`, `.github/workflows/test.yml` (two `run:` lines and one comment line), `tools/ci-runners/test_live_db_script.py`, `docs/agents/pre-pr-checks.md`, `docs/architecture/build-system.md`.

**1. `tools/test-live-db.sh`.** Add `workspace_build=0` and `--workspace-build) workspace_build=1; shift ;;`, plus a usage line. Replace the `nextest+=` selection and the CI-03 `filter` block with:

```bash
filter=()
if [ $wireclient -eq 1 ]; then
  if [ $db_only -eq 1 ] || [ $workspace_build -eq 1 ]; then
    echo "test-live-db: --db-only and --workspace-build do not apply to --wireclient" >&2
    exit 2
  fi
  nextest+=(--profile=wireclient-e2e -p cimmeria-wireclient --test it)
elif [ $workspace_build -eq 1 ]; then
  if [ $llvm_cov -eq 1 ] || [ -z "${WORKSPACE_EXCLUDES:-}" ]; then
    echo "test-live-db: --workspace-build needs WORKSPACE_EXCLUDES (test.yml's env) and no --llvm-cov" >&2
    exit 2
  fi
  sel=""
  for crate in "${LIVE_DB_CRATES[@]}"; do sel="${sel:+$sel | }package(=$crate)"; done
  expr="kind(lib) & ($sel)"
  if [ $db_only -eq 1 ]; then expr="$expr & test(~live_db)"; fi
  # WORKSPACE_EXCLUDES is a word list ("--exclude a --exclude b"), split as test.yml splits it.
  # shellcheck disable=SC2206
  nextest+=(--profile=ci-live-db --workspace $WORKSPACE_EXCLUDES)
  filter=(-E "$expr")
else
  nextest+=(--profile=ci-live-db "${packages[@]}" --lib)
  if [ $db_only -eq 1 ]; then filter=(-E 'test(~live_db)'); fi
fi
```

Use `if` forms, not `[ ... ] && ...`, so `set -e` never sees a failing list as a branch's last command.

Keep the `--build-only` branch adding no `filter`. Add one header comment line: why `--workspace-build` exists (same feature resolution as the workspace build, so CI recompiles nothing; the filterset keeps the explicit crate list).

**2. `test.yml`.** `run: bash tools/test-live-db.sh --build-only` becomes `run: bash tools/test-live-db.sh --build-only --workspace-build`, and `run: bash tools/test-live-db.sh --db-only` becomes `run: bash tools/test-live-db.sh --db-only --workspace-build` (flag order matters: the policy tests look for `test-live-db.sh --build-only` and `test-live-db.sh --db-only`). Reword the comment line "(the build-only pass only compiles what `-p` feature resolution changes, if anything)" in place to "(`--workspace-build` uses the workspace build's package selection, so nothing recompiles)".

**3. Tests**, add to `test_live_db_script.py`:
- `test_ci_live_steps_reuse_the_workspace_build` (runs everywhere): `test.yml`'s text has `test-live-db.sh --build-only --workspace-build` and `test-live-db.sh --db-only --workspace-build`.
- bash-only (`skipUnless(BASH, ...)`):
  - `test_workspace_build_selects_every_live_crate_by_filter`: `dry_run("--db-only", "--workspace-build", WORKSPACE_EXCLUDES="--exclude cimmeria-app")` exits 0; stdout has `--workspace --exclude cimmeria-app`, `kind(lib) & (` and `& test(~live_db)`, has no ` -p cimmeria-` and no `--lib`, and has `package(=<name>)` for every name in the script's `LIVE_DB_CRATES` block (parse the lines between `LIVE_DB_CRATES=(` and the next `)`, skipping `#` lines).
  - `test_workspace_build_needs_the_excludes`: without `WORKSPACE_EXCLUDES` it exits 2.
  - `test_workspace_build_refuses_wireclient_and_llvm_cov`: each exits 2.
  - `test_workspace_build_only_adds_no_filter`: `--build-only --workspace-build` (with the excludes) prints `--no-run` and `--workspace`, and no `-E`.

Revert proof: reverting the workflow lines fails the first test locally; reverting the script's branch fails the bash cases in CI's `contracts` job.

**4. Docs** (CRLF):
- `docs/agents/pre-pr-checks.md`, live-DB failure note: after "`tools/test-live-db.sh --build-only`" add "; CI passes `--workspace-build`, which selects the live-DB crates with a nextest filterset over the workspace build, so that step compiles nothing new".
- `docs/architecture/build-system.md` §12, the bullet "Since 2026-10-11 `build-and-test` also runs the live-DB tier": append "Since CI-04 it selects the crates with `--workspace` plus a nextest filterset, not `-p ... --lib`, so feature resolution matches the workspace build and the tier recompiles nothing (2.25 min saved per run on hosted runners)."

**Checks.** (1) `Set-Location <worktree>; pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-services live_db_wrapper` passes. (2) The `tools/ci-runners` suite passes, including the existing `test_default_chaos_database_and_generator_checks_are_retained`. (3) Revert proof as above (workflow line), then restore. (4) `git diff --stat` shows `test.yml` changed by exactly 3 lines in, 3 out.

**Verification in CI and measurement.** In the PR's own `merge_group` run: "build live-DB test binaries" under 30 s (baseline 2.25 min); the live nextest line runs the same test count as CI-03's runs (about 3,100, give or take new tests); the run is green. If the step is still 30 s or more, the orchestrator records the miss in `worknotes/CI-04.md` with the step's `Compiling` lines from the job log, and asks the architect for a ruling (the change is still correct and stays merged).

**Docs rows owed.** `pre-pr-checks.md` CI-failure note, `build-system.md` §12.

**Commit subject.** `perf(ci): live-DB tier reuses the workspace build (CI-04)`

### CI-10: docs for ALLGREEN queue grouping

`Host: windows` · branch `ci-review/ci-10-allgreen-docs` · worktree `ci-10` · size about 8k · starts only after step D-CI1 is applied and confirmed

**Rules.** PowerShell only. Docs only, no cargo. `docs/**/*.md` is CRLF; edit in place. Edit only the two files. No `git stash`, no push.

**Change.**
- `docs/agents/pre-pr-checks.md` § Merge queue, first bullet: replace "Only the head of a group has to pass: its run builds the merged result of every PR in the group." with "Every PR must pass its own run (grouping `ALLGREEN`, since <date D-CI1 was applied>): a PR's run builds the merged result of it and every PR ahead of it, and no PR lands on a later PR's run ([ci-review](../analysis/ci-review/README.md), D-CI1)."
- `docs/architecture/build-system.md` §13, first bullet: replace "only the head of a group must pass" with "every PR must pass its own run (`ALLGREEN`)".

**Checks.** `gh api repos/SandboxServers/Cimmeria/rulesets/24891672 --jq '.rules[] | select(.type=="merge_queue") | .parameters.grouping_strategy'` prints `ALLGREEN` (if not, return `blocked`). `pwsh tools/lint-md.ps1` if it accepts paths. No test: docs only, describing a setting outside the repo.

**Docs rows owed.** `pre-pr-checks.md` § Merge queue, `build-system.md` §13.

**Commit subject.** `docs(ci): the merge queue requires every PR to pass its own run (CI-10)`

## Step D-CI1: merge queue grouping ALLGREEN (human, not a packet)

Decided yes by the owner on 2026-12-12. It is defense in depth on top of CI-01: with `ALLGREEN`, every queued PR needs its own green `ci gate`, so nothing lands on a later entry's run. It needs repository admin rights. `ops` cannot apply it (ruleset writes are not on its command list), and no agent applies it. It is independent of every packet, and the earlier it is applied the sooner the early-merge hole closes. Apply it when the queue is empty.

Current state (read 2026-12-12): ruleset `24891672` "main: merge queue", `merge_queue.parameters.grouping_strategy = "HEADGREEN"`, `max_entries_to_build 5`, `max_entries_to_merge 5`, `min_entries_to_merge 1`, `check_response_timeout_minutes 90`, required check `ci gate`.

PowerShell, as a repository admin with `gh` authenticated:

```powershell
$repo = 'SandboxServers/Cimmeria'; $id = 24891672
# 1. The queue must be empty (expect 0).
gh api graphql -f query='{repository(owner:"SandboxServers",name:"Cimmeria"){mergeQueue(branch:"main"){entries(first:1){totalCount}}}}' --jq '.data.repository.mergeQueue.entries.totalCount'
# 2. Write the ruleset's rules with only grouping_strategy changed.
$body = Join-Path $env:TEMP 'ruleset-allgreen.json'
gh api "repos/$repo/rulesets/$id" --jq '{rules: [.rules[] | if .type == "merge_queue" then .parameters.grouping_strategy = "ALLGREEN" else . end]}' | Set-Content -Encoding utf8NoBOM $body
gh api -X PUT "repos/$repo/rulesets/$id" --input $body --jq '.rules[] | select(.type == "merge_queue") | .parameters'
# 3. Verify (expect ALLGREEN) and check that nothing else moved.
gh api "repos/$repo/rulesets/$id" --jq '[.enforcement, (.rules[] | .type), (.rules[] | select(.type == "merge_queue") | .parameters.grouping_strategy), (.rules[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context)]'
```

Expected from step 3: `active`, the three rule types `pull_request`, `required_status_checks`, `merge_queue`, then `ALLGREEN` and `ci gate`. Rollback: rerun step 2 with `"HEADGREEN"`.

In the web UI: Settings, Rules, Rulesets, "main: merge queue", "Require merge queue", tick "Only merge non-failing pull requests", Save.

Applied 2026-12-12 by an admin; the previous state was saved. Then tell the orchestrator the date applied. It moves CI-10 to Ready, and moves the D-CI1 row to Done in the ledger.
