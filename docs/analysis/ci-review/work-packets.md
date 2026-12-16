# CI review: work packets (waves 1 and 3)

Ledger: [README.md](README.md). Resume card: [RESUME.md](RESUME.md). Skill: `campaign-packet`.

Status (2026-12-12): CI-01 (#2333), CI-02 (#2337), CI-03 (#2332) and CI-04 (#2336) are merged, and D-CI1 is applied (ruleset 24891672 is `ALLGREEN`). Their timing effect is not measured yet. The wave 1 packet text below is the original brief.

Update (2026-12-12, later): CI-10 is merged (#2339).

Update (2026-12-13): CI-11 is merged (#2346). The owner first ruled D-CI5 = nightly only, then reversed it the same day: **parallel gating jobs** (README §6). D-CI2 = stay on hosted runners. [Wave 3](#wave-3-parallel-gating-jobs) is CI-12, CI-13, CI-15, CI-14 and CI-16, one integration PR, then CI-22 records the per-job timings after the merge. The nightly-only packets (CI-18 to CI-21) are [parked](#parked-later-optional). Wave 3 is dispatchable now; no open decision blocks it.

Owner approval (2026-12-12): wave 1 = CI-01, CI-02, CI-03, CI-04, plus D-CI1 = yes (merge queue grouping HEADGREEN to ALLGREEN, applied by a human, step [D-CI1](#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet)). CI-10 is the small docs packet that follows the ruleset change.

Base: `origin/main` at or after `0ac8910bf` (2026-12-13). The main checkout is stale (2026-10-24): read and edit files only inside your own worktree, which `mk-worktree.ps1` creates from a fresh `origin/main` (wave 3: from the tip of `ci-review/wave3`).

## Dispatch rules

- `Host: windows` for every packet. PowerShell only; never Bash, never Git Bash, never WSL.
- One worktree per packet: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\ci-0N` (CI-10: `ci-10`), made by `ops` with `pwsh tools/build-lane/mk-worktree.ps1 <branch> <name>`. No packet needs a test database.
- Report path: `<worktree>\.claude\reports\ci-review\<packet>-coder.md`. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
- Coders commit locally and stop. No push, no PR, no `git stash`, no `git worktree prune`, no `--no-verify`.
- Wave 1: one PR per packet (no integration branch): CI-01 is a correctness fix and must land on its own, and each PR's own `merge_group` run is its proof.
- Every packet keeps green CI mandatory for merge. In wave 1, no packet may weaken a required check: do not touch the `gate` or `nightly-report` jobs, add `continue-on-error`, remove a step, or loosen an `if:` other than the one the packet names. The ruleset is changed only by the human step D-CI1. Wave 3 adds two gating jobs to the `needs:` of `gate` and `nightly-report` under its own rules ([Wave 3 dispatch rules](#wave-3-dispatch-rules)).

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

## Wave 3: parallel gating jobs

Re-planned 2026-12-13. The owner first ruled D-CI5 = nightly only, then reversed it the same day: the slow work moves into **parallel jobs that gate the merge like `build-and-test`**. D-CI2 = stay on hosted runners. The 24 listed slow live-DB tests run in a new `live-db-slow` job and the three lab-chaos steps in a new `lab-chaos` job. Both start with `build-and-test`, both are in `ci gate`'s `needs:`, and every test still runs on every code merge (no coverage loss). Target: about 9 to 10 min per code queue run, from about 14.5 today (README §6.4). CI-22 measures it after the merge. Why: README §6; the parked nightly design is README §7.

### Wave 3 dispatch rules

- `Host: windows` for every packet. PowerShell only; never Bash, never Git Bash, never WSL. The bash test cases skip on Windows and run in CI's `contracts` job.
- CI-11 has merged (#2346), so the wave can start. `ops` cuts the integration branch `ci-review/wave3` from a fresh `origin/main`. Each packet's worktree is created from the tip of `ci-review/wave3` when the packet starts, with `pwsh tools/build-lane/mk-worktree.ps1 <branch> <name>`. Worktrees are named `ci-12`, `ci-13`, `ci-15`, `ci-14` and `ci-16` under `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\`. No packet needs a test database.
- Report path: `<worktree>\.claude\reports\ci-review\<packet>-coder.md`. Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
- Coders commit locally and stop. No push, no PR, no `git stash`, no `git worktree prune`, no `--no-verify`. `ops` merges each packet into `ci-review/wave3` with `merge-noff.ps1`. After the wave PR merges, `ops` retires the packet worktrees with `rm-worktree.ps1 --merged-into <PR> <name>...`.
- One PR for the wave (D-CI-M), from `ci-review/wave3`, labelled `full-ci` and `coverage`. Its PR run exercises the two new jobs and `coverage.yml`; its `merge_group` run is the proof of record. CI-22 is not in the wave: it runs from `origin/main` after the merge and ships its own PR.
- No packet may weaken a check:
  - `needs:` lists change only by adding `lab-chaos` (CI-15) and `live-db-slow` (CI-14) to `gate` and `nightly-report`;
  - no `continue-on-error` in `test.yml` (the coverage jobs keep theirs, in `coverage.yml`);
  - no test, step or crate is removed: the lab-chaos steps move unchanged, and the listed slow tests leave `build-and-test` only through `--skip-slow`, in the same PR that runs them in `live-db-slow`;
  - only `build-and-test` saves the `build` cache; the new jobs restore it with `save-if: false` (D-CI-R);
  - `classify_changes.py`, `ship.py` and the ruleset are not touched (`ci gate` stays the one required check).

| Stage | Packet | Starts when | Merge into `ci-review/wave3` |
|---|---|---|---|
| 3A | CI-12, CI-13 (parallel) | now (`ci-review/wave3` cut) | CI-12, then CI-13 |
| 3B | CI-15 | CI-12 in `wave3` | CI-15 |
| 3C | CI-14 | CI-13 and CI-15 in `wave3` | CI-14 |
| 3D | CI-16 | CI-14 in `wave3` | CI-16 |
| after the merge | CI-22 (own PR) | the wave PR merged and at least 5 code queue runs since | n/a |

Merge order into `ci-review/wave3`: **CI-12, CI-13, CI-15, CI-14, CI-16.** Each packet's review loop starts as soon as its coder returns. The wave loop is one `packet-reviewer` over all five packets, on the `wave3` diff against `origin/main`, before the PR opens.

Files touched by more than one packet:

| File | Packets | Hazard |
|---|---|---|
| `.github/workflows/test.yml` | CI-12 (removes the coverage jobs, one header line), CI-15 (new `lab-chaos` job; removes three steps and their comment from `build-and-test`; two `needs:` lists), CI-14 (new `live-db-slow` job; one `run:` line in `build-and-test`; two `needs:` lists), CI-16 (one step in each live job) | CI-12 goes first: the file is 685 lines on `origin/main` and the hard cap is 700. CI-15 adds about 25, CI-14 about 55, CI-16 about 8. Expect about 600 at the end |
| `tools/test-live-db.sh` | CI-13 only | CI-14 and CI-16 call its flags |
| `tools/ci-runners/slow-live-db-tests.txt` | CI-13 creates; CI-14 and CI-16 read it | read-only after CI-13 |
| `tools/ci-runners/test_parallel_gating_jobs.py` | CI-15 creates; CI-14 appends | merge order |
| `tools/ci-runners/test_workflow_policy.py` | CI-15 only (the lab-chaos assertions follow the steps into the new job) | none |
| `TESTING.md` | CI-12 (coverage sentence), CI-15 and CI-14 (§ CI (every PR), jobs and tiers sentences), CI-16 (§ CI gotchas bullet) | merge order |
| `docs/agents/pre-pr-checks.md` | CI-12 (coverage paragraph), CI-15 and CI-14 (CI checks row, the tiers line, § When a check fails) | merge order |
| `docs/architecture/build-system.md` | CI-12, CI-15, CI-14 (§12 cache bullet, §13 bullets) | merge order |
| `tools/ci-runners/README.md` | CI-12 (routing sentence), CI-15 and CI-14 (job ids in the runner table and the routing sentence) | merge order |

Running the Python suite is the same as in [How workflow changes are verified](#how-workflow-changes-are-verified), from the worktree root. The PyYAML gotcha: `yaml.safe_load` reads a workflow's `on:` key as the boolean `True`, so read triggers with `w.get("on", w.get(True))`.

### C3. The slow list, `--skip-slow` and `--slow-only` (CI-13 creates; CI-14 and CI-16 use)

`tools/ci-runners/slow-live-db-tests.txt` (LF):
- One test per line: `<crate> <full nextest test name>`, separated by one space.
- `#` comment lines and blank lines are allowed.
- Entries are sorted (plain string order of the whole line) and unique.
- Every name contains `live_db`, and every crate is in `tools/test-live-db.sh`'s `LIVE_DB_CRATES` block.
- Threshold: 12 s in a hosted queue run (D-CI-K).
- The environment variable `SLOW_LIVE_DB_TESTS` overrides the list's path, for tests only.

S is the slow filter, built from the list as `(package(=<crate>) & test(=<name>)) | ...`, in file order, joined with ` | `.

`tools/test-live-db.sh --skip-slow` (`build-and-test`'s live step):
- The run's filter becomes `<previous filter> & not (S)`, or `not (S)` when there was no filter.
- It is ignored with `--build-only` (the build path adds no filter).
- With an empty list it is a no-op and prints one line to stderr.

`tools/test-live-db.sh --slow-only` (the `live-db-slow` job):
- The crates become the list's crates (unique, in first-seen order), on the default selection: `--profile=ci-live-db -p <crate>... --lib`. `crates/workspace-hack` unifies third-party features, so these `-p` builds reuse the restored dependency artifacts.
- The filter is `-E "S" --no-tests=fail`, so an entry that names no test cannot make the run pass empty.
- With `--build-only` it compiles the same selection with `--no-run` and no filter, so the test run recompiles nothing.
- With an empty list it prints one line to stderr and exits 0 without running anything (every live-DB test then runs in `build-and-test`).

Both flags exit 2 when the list file is missing or a line is not exactly two words, and with `--wireclient` or `--llvm-cov`. `--slow-only` also exits 2 with `--skip-slow`, `--workspace-build` or `--db-only`.

What the pair guarantees: both jobs build S from the same file at the same commit, so `build-and-test` drops exactly the tests `live-db-slow` runs, and no test runs in neither. A renamed test stops matching S and runs in `build-and-test` again, which is the safe direction. `--no-tests=fail` fails `live-db-slow` only when no entry matches any test. The CI-13 guard test (every entry names an existing function) catches a rename before either.

### C4. The two new jobs (CI-15 and CI-14 create)

Both jobs sit in `test.yml` directly after `build-and-test`, `lab-chaos` first. Each copies these lines from `build-and-test` exactly, with only its own job id in the `CI_HOSTED_JOBS` test:

```yaml
    needs: changes
    if: needs.changes.outputs.code == 'true' && needs.changes.outputs.full == 'true'
    runs-on: ${{ (github.event.pull_request.head.repo.fork || github.actor == 'dependabot[bot]' || startsWith(github.head_ref || github.ref_name, 'factory/') || vars.CI_LINUX_RUNNER == 'hosted' || contains(format(',{0},', vars.CI_HOSTED_JOBS), ',<job-id>,')) && 'ubuntu-latest' || needs.changes.outputs.linux || 'cimmeria-linux' }}
    timeout-minutes: 45
```

The cache step in both (D-CI-R):

```yaml
      - uses: Swatinem/rust-cache@v2
        # Restores build-and-test's cache; only build-and-test saves it (D-CI-R).
        # Self-hosted runners keep a warm sccache instead (tools/ci-runners/).
        if: runner.environment == 'github-hosted'
        with:
          shared-key: build
          save-if: false
```

`lab-chaos` (name `cargo clippy + nextest (lab-chaos feature)`), no services. Steps, in order: `actions/checkout@v7`; `./.github/actions/rust-toolchain` with `components: clippy`; `install clang + mold` (the clippy job's step, copied); `install nextest` (`taiki-e/install-action@v2`, `tool: nextest`); `hydrate external/recast` (copied from `build-and-test`); the cache step; then the three lab-chaos steps, moved from `build-and-test`.

`live-db-slow` (name `nextest (slow live-DB tests)`), with `build-and-test`'s `services: postgres:` block copied byte for byte, comments included. Steps, in order: `actions/checkout@v7`; `install clang + mold + psql` (copied); `start schema + seeds load (background)` (copied, with its `DATABASE_URL`); `./.github/actions/rust-toolchain`; `install nextest`; `hydrate external/recast`; the cache step; `build slow live-DB test binaries` (`bash tools/test-live-db.sh --build-only --slow-only`); `wait for schema + seeds load` (copied); `cargo nextest run (slow live DB)` (`bash tools/test-live-db.sh --slow-only`, `DATABASE_URL: postgres://w-testing:w-testing@localhost:5432/sgw`); `upload slow live-DB test results to Codecov` (as `build-and-test`'s live-DB upload, `flags: live-db-slow`).

`build-and-test`'s `cargo nextest run (live DB)` step runs `bash tools/test-live-db.sh --db-only --workspace-build --skip-slow`. `gate` and `nightly-report` each gain both job ids in `needs:`. Their bodies do not change: the gate's Python reads `toJSON(needs)`, so a failed, cancelled or timed-out new job fails it, and a skipped one passes only as `build-and-test`'s skip does.

### CI-12: coverage jobs move to `coverage.yml`

`Host: windows` · branch `ci-review/ci-12-coverage-workflow` · worktree `ci-12` (from `ci-review/wave3`) · size about 30k

**Why.** `test.yml` is 685 lines on `origin/main` after CI-11, against a hard cap of 700, and CI-15, CI-14 and CI-16 add about 90 lines. The two coverage jobs (about 177 lines) gate nothing and are not in `gate` or `nightly-report`. They run nightly, on `workflow_dispatch` and on PRs labelled `coverage`. Moving them changes no gate (D-CI-L).

**Rules for this packet.**
- PowerShell only, from the worktree root.
- No cargo is needed. If you compile anything, use `pwsh tools/build-lane/lane.ps1 cargo ...`.
- `.github/workflows/*.yml` and `tools/**` are LF; `docs/**/*.md`, `TESTING.md` and `tools/ci-runners/README.md` are CRLF. Keep each file's endings.
- Edit only the listed files. No `git stash`, no push.
- Caps: 500 lines soft, 700 hard per file.
- Move the YAML byte for byte except the lines named below.
- Do not touch `gate`, `nightly-report`, `build-and-test` or `changes`.

**Files.** `.github/workflows/test.yml`, new `.github/workflows/coverage.yml`, new `tools/ci-runners/test_coverage_workflow.py`, `TESTING.md`, `docs/agents/pre-pr-checks.md`, `docs/architecture/build-system.md`, `tools/ci-runners/README.md`.

**1. `coverage.yml`.** Write it as follows:
- `name: coverage`.
- A header comment saying where coverage runs and why it is a separate file (it gates nothing; split from `test.yml` by CI-12 to keep that file under its cap).
- Triggers:
  ```yaml
  on:
    pull_request:
    schedule:
      - cron: '23 9 * * *'   # with test.yml's nightly run
    workflow_dispatch:
  ```
- `concurrency: { group: coverage-${{ github.ref }}, cancel-in-progress: ${{ github.event_name == 'pull_request' }} }`, in block form.
- The whole top-level `env:` block of `test.yml`, copied unchanged with its comments. A test pins the two blocks equal.
- `jobs:`: the comment block that starts `# Coverage, in two jobs that run at the same time`, then `coverage-workspace` and `coverage-live-db`, moved from `test.yml` unchanged except for these lines in each job:
  - delete `needs: changes`;
  - `if:` becomes `github.event_name != 'pull_request' || contains(github.event.pull_request.labels.*.name, 'coverage')`;
  - in `runs-on:`, delete `needs.changes.outputs.linux || `. The rest stays.
  - Keep `continue-on-error: true`, `timeout-minutes`, the postgres service, every step, and each `rust-cache` `shared-key` and `save-if`.

**2. `test.yml`.**
- Delete the moved block: the coverage comment and both jobs, through the end of the file.
- In the header comment, change "The nightly schedule runs everything on main, coverage included." to "The nightly schedule runs everything on main; coverage runs from coverage.yml on the same schedule." Re-wrap only that comment paragraph if a line passes 90 characters.
- Expect `git diff --stat` to show about 177 lines removed.

**3. Tests.** Write `test_coverage_workflow.py` (stdlib `unittest` plus PyYAML, using the `workflow()` and `commands()` helpers copied from `test_workflow_policy.py`):
- `test_test_yml_has_no_coverage_jobs`: no job in `test.yml` is named `coverage-workspace` or `coverage-live-db`, and no job's commands contain `llvm-cov`.
- `test_coverage_workflow_keeps_both_jobs_non_gating`: both jobs exist in `coverage.yml`. Each has `continue-on-error` True and no `needs`, and its `if` contains `github.event_name != 'pull_request'` and `'coverage'`. One job's commands contain `cargo llvm-cov`; the other's contain `test-live-db.sh --llvm-cov`.
- `test_coverage_triggers_match_the_nightly_run`: the triggers are exactly `pull_request`, `schedule` and `workflow_dispatch` (no `merge_group`, no `push`), and the cron equals `test.yml`'s.
- `test_coverage_env_matches_test_yml`: `coverage.yml["env"] == test.yml["env"]`.
- `test_coverage_caches_save_from_main_only`: every `rust-cache` step in `coverage.yml` has `save-if` `${{ github.ref == 'refs/heads/main' }}`.

Revert proof: paste `coverage-workspace` back into `test.yml` (locally), and `test_test_yml_has_no_coverage_jobs` fails. Restore it.

**4. Docs** (CRLF; edit in place):
- `TESTING.md` § CI (every PR): change "Coverage runs nightly on `main` (and on PRs labeled `coverage`) as two" to "Coverage runs from `.github/workflows/coverage.yml`, nightly on `main`, on `workflow_dispatch` and on PRs labeled `coverage`, as two".
- `docs/agents/pre-pr-checks.md`, the paragraph "Two coverage jobs in `test.yml`":
  - change `test.yml` to `coverage.yml`;
  - after "then a push" add "(`gh workflow run coverage.yml` runs it on `main` on demand)".
- `docs/architecture/build-system.md`:
  - §12, the coverage bullet: append "Since CI-12 they live in `coverage.yml`, so `test.yml` holds only the gating jobs and the nightly report."
  - §13, the "Nothing in `test.yml` runs on push to `main`" bullet: change "and runs coverage too" to "and `coverage.yml` runs coverage on the same schedule".
- `tools/ci-runners/README.md`:
  - change "sends that run's build jobs (clippy, build-and-test, coverage)" to "sends that run's build jobs (clippy, contracts, build-and-test); `coverage.yml`'s jobs follow only `CI_LINUX_RUNNER` and `CI_HOSTED_JOBS`";
  - change "coverage runs nightly;" to "coverage runs nightly from `coverage.yml`;".
  - Make no other change.

**Checks, in order.**
1. The `tools/ci-runners` suite passes, including the existing hard-cap and policy tests.
2. Run the revert proof above, then restore.
3. `git diff --stat` shows `test.yml` at about -177 lines. Report `(Get-Content .github/workflows/test.yml).Count`.

**Verification in CI.** On the wave PR (labelled `coverage`), `coverage.yml` runs both jobs, and the `ci` workflow shows no coverage jobs. After the merge, the next nightly shows a `coverage` workflow run. The orchestrator records both through `ops` CI reads.

**Docs rows owed.** `TESTING.md` § CI (every PR), `pre-pr-checks.md` coverage paragraph, `build-system.md` §12 and §13, `tools/ci-runners/README.md`.

**Commit subject.** `ci: move the coverage jobs to coverage.yml (CI-12)`

### CI-13: the slow live-DB list, `--skip-slow` and `--slow-only`

`Host: windows` · branch `ci-review/ci-13-slow-list` · worktree `ci-13` (from `ci-review/wave3`) · size about 35k

**Why.** 24 live-DB tests take 736 s of the tier's 1,056 s of test time; one alone takes 91 s (README §6.1). They are investigation tests that wait in real time. The owner ruled that they run in a parallel gating job (D-CI5). This packet gives CI one exact list and two flags that split the tier along it: `--skip-slow` runs everything else, `--slow-only` runs exactly the list. It changes no workflow; CI-14 wires both in.

**Rules for this packet.**
- PowerShell only, from the worktree root. Never run bash yourself; the bash cases skip on Windows and run in CI.
- Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1`.
- `tools/test-live-db.sh`, the list and the Python files are LF.
- Keep the `LIVE_DB_CRATES=(` ... `)` block's exact shape: `crates/services/src/live_db_wrapper_tests.rs` parses it.
- Do not change `tools/test-live-db.ps1`, `tools/build-lane/live-db-test.*`, `.config/nextest.toml` or any workflow (D-CI-F: the flags are CI-only; the local default still runs every live-DB test).
- Use `if` forms in bash, never `[ ... ] && ...`, so `set -e` never sees a false test as a branch's last command.
- Edit only the listed files. No `git stash`, no push. Caps 500/700.

**Contract excerpt.** C3 above, in full.

**Files.** New `tools/ci-runners/slow-live-db-tests.txt`, `tools/test-live-db.sh`, new `tools/ci-runners/test_slow_tests.py`.

**1. The list.** Create `tools/ci-runners/slow-live-db-tests.txt` with this content exactly (LF):

```text
# Live-DB tests that take 12 s or more in a hosted CI run. The merge queue runs them in
# test.yml's live-db-slow job (test-live-db.sh --slow-only), in parallel with
# build-and-test, which skips them (--skip-slow). Format: <crate> <full test name>, sorted.
# Measured in queue run 49051666020 (docs/analysis/ci-review/README.md §6.1).
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::bull_jaffa_sends::live_db::live_db_bull_jaffa_attack_send_trace
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::jaffa_melee_casts::live_db::live_db_jaffa_melee_casts_at_15m_launch_only_584
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::jaffa_melee_casts::live_db::live_db_jaffa_melee_casts_at_2m_waits_for_710
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::jaffa_melee_casts::live_db::live_db_jaffa_melee_casts_step_in_switches_to_710_without_stale_584
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::jaffa_melee_casts::live_db::live_db_jaffa_melee_mix_at_2m_is_staff_melee_only
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_1216_on_1396
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_1433
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_221
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_3510
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_559
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_559_on_1395
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_584
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_584_on_34
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_710
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_710_on_34
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_983_on_71
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_cadence::live_db::live_db_sync_cadence_s1_jaffa_2m_and_15m_attack_precedes_turn
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_cadence::live_db::live_db_sync_cadence_s1_nid_8m_attack_precedes_turn_by_one_pass
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::corrective::sync_cadence::live_db::live_db_sync_cadence_s3_reaction_waits_for_the_ai_cycle
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::creatures::titan_lifecycle_investigation::live_db::live_db_titan_lifecycle_rows_at_8_20_40m
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::reference::pru_melee_investigation::live_db_investigation_pru_melee_casts
cimmeria-cell cell::service::tests::npc_ai::debug_area_combat::roster::twilla_after_death::live_db_twilla_upper_half_gets_no_facing_after_death
cimmeria-cell-content cell::content::chain_replay_tests::live_db_beta_e1::cross_race::race_negatives::no_race_state_moves_another_race
cimmeria-cell-content cell::content::chain_replay_tests::live_db_beta_e1::cross_race::transitions::transitions_keep_login_binds_consistent
```

If your sort puts a line elsewhere, the plain string order of whole lines (Python `sorted()`) wins. The guard test checks it.

**2. `tools/test-live-db.sh`.**
- Add two usage lines after the `--workspace-build` one:
  - `#   tools/test-live-db.sh --db-only --workspace-build --skip-slow [args...]   # CI: every live-DB test except the listed slow ones`
  - `#   tools/test-live-db.sh [--build-only] --slow-only [args...]   # CI: only the listed slow tests`
- Add one "Why --skip-slow and --slow-only" paragraph to the header (at most 4 comment lines): CI runs the listed slow tests in a parallel job; one list (`tools/ci-runners/slow-live-db-tests.txt`) builds both filters, so the two runs are exact complements (`docs/analysis/ci-review/README.md` §6.5).
- In the header's caller line, change "CI (test.yml's build-and-test and coverage-live-db jobs)" to "CI (test.yml's build-and-test and live-db-slow, coverage.yml's coverage-live-db)". Re-wrap only that comment paragraph.
- Add `skip_slow=0` and `slow_only=0` with the other flag variables, and the cases `--skip-slow) skip_slow=1; shift ;;` and `--slow-only) slow_only=1; shift ;;` in the flag loop.
- Move the line `ROOT="$(cd "$(dirname "$0")/.." && pwd)"` from the clone section to just after the flag loop (keep a single definition).
- After it, add:

```bash
SLOW_LIST="${SLOW_LIVE_DB_TESTS:-$ROOT/tools/ci-runners/slow-live-db-tests.txt}"
slow_expr=""
slow_crates=()
if [ $skip_slow -eq 1 ] || [ $slow_only -eq 1 ]; then
  if [ $wireclient -eq 1 ] || [ $llvm_cov -eq 1 ]; then
    echo "test-live-db: --skip-slow and --slow-only do not apply to --wireclient or --llvm-cov" >&2
    exit 2
  fi
  if [ $slow_only -eq 1 ]; then
    if [ $skip_slow -eq 1 ] || [ $workspace_build -eq 1 ] || [ $db_only -eq 1 ]; then
      echo "test-live-db: --slow-only does not combine with --skip-slow, --workspace-build or --db-only" >&2
      exit 2
    fi
  fi
  if [ ! -f "$SLOW_LIST" ]; then
    echo "test-live-db: no slow list at $SLOW_LIST" >&2
    exit 2
  fi
  while read -r crate name rest; do
    case "$crate" in ''|'#'*) continue ;; esac
    if [ -z "$name" ] || [ -n "$rest" ]; then
      echo "test-live-db: bad line in $SLOW_LIST: $crate $name $rest" >&2
      exit 2
    fi
    slow_expr="${slow_expr:+$slow_expr | }(package(=$crate) & test(=$name))"
    case " ${slow_crates[*]-} " in *" $crate "*) ;; *) slow_crates+=("$crate") ;; esac
  done < <(tr -d '\r' < "$SLOW_LIST")
  if [ -z "$slow_expr" ]; then
    if [ $slow_only -eq 1 ]; then
      echo "test-live-db: --slow-only: the slow list is empty; nothing to run" >&2
      exit 0
    fi
    echo "test-live-db: --skip-slow: the slow list is empty; skipping nothing" >&2
  fi
fi
```

- Replace the `packages` loop (keep the `LIVE_DB_CRATES` block itself untouched) with:

```bash
packages=()
if [ $slow_only -eq 1 ]; then
  for crate in "${slow_crates[@]}"; do packages+=(-p "$crate"); done
else
  for crate in "${LIVE_DB_CRATES[@]}"; do
    packages+=(-p "$crate")
  done
fi
```

  The default selection branch (`nextest+=(--profile=ci-live-db "${packages[@]}" --lib)`) then serves `--slow-only` unchanged.
- After the selection block's closing `fi` (the one after the `--workspace-build` and default branches) and before `if [ $build_only -eq 1 ]`, add:

```bash
if [ $slow_only -eq 1 ]; then
  filter=(-E "$slow_expr" --no-tests=fail)
elif [ $skip_slow -eq 1 ] && [ -n "$slow_expr" ]; then
  if [ ${#filter[@]} -eq 0 ]; then filter=(-E "not ($slow_expr)"); else filter=(-E "${filter[1]} & not ($slow_expr)"); fi
fi
```

The `--build-only` branch stays as it is: it never uses `filter`, so neither flag changes what a build compiles beyond the crate set.

**3. Tests.** Write `test_slow_tests.py`, stdlib only. Import `workspace_graph` from `tools/crate-graph/direction.py` by inserting that directory into `sys.path`. Copy the `dry_run()` and `live_db_crates()` helpers from `test_live_db_script.py`, and make `dry_run` also drop `SLOW_LIVE_DB_TESTS` from the inherited environment unless the caller passes it. `slow_entries()` returns `[(crate, name)]` from the list, skipping blank lines and `#` lines. `slow_expr()` builds S in Python, exactly as C3 says. `slow_crates()` returns the entries' crates, unique, in first-seen order.

Run everywhere (Windows too):
- `test_list_is_well_formed_sorted_and_unique`:
  - there is at least one entry;
  - every entry line matches `^(cimmeria-[a-z0-9-]+) ([A-Za-z0-9_]+(::[A-Za-z0-9_]+)+)$`;
  - the entry lines equal `sorted(set(entry_lines))`.
- `test_every_entry_is_a_live_db_test_of_a_live_db_crate`: `"live_db" in name`, and the crate is in `live_db_crates()`.
- `test_every_entry_names_an_existing_test_function`:
  - `members, _ = workspace_graph(ROOT)`; resolve `members[crate]` against `ROOT` if it is relative.
  - Some `*.rs` under `<member>/src` must match `\bfn <last segment of name>\s*\(`.
  - Match by function name, not module path: module paths differ from directories, for example `live_db_beta_e1` lives in `beta_e1/`.

Bash cases (`skipUnless(BASH, ...)`), with `EX = {"WORKSPACE_EXCLUDES": "--exclude cimmeria-app"}`:
- `test_skip_slow_excludes_exactly_the_list`: `dry_run("--db-only", "--workspace-build", "--skip-slow", **EX)` exits 0, and its stdout contains `"& test(~live_db) & not (" + slow_expr() + ")"`. `dry_run("--db-only", "--workspace-build", **EX)` has no `not (` in its stdout.
- `test_skip_slow_on_the_default_selection`: `dry_run("--db-only", "--skip-slow")` contains `"test(~live_db) & not (" + slow_expr() + ")"`.
- `test_skip_slow_is_ignored_by_build_only`: `dry_run("--build-only", "--workspace-build", "--skip-slow", **EX)` prints no `not (`.
- `test_slow_only_runs_exactly_the_list`: `dry_run("--slow-only")` exits 0; its stdout contains `" ".join(f"-p {c}" for c in slow_crates()) + " --lib"`, `"-E " + slow_expr()` and `--no-tests=fail`, and contains neither `test(~live_db)`, `not (` nor `--workspace`.
- `test_slow_only_build_matches_the_run`: `dry_run("--build-only", "--slow-only")` exits 0; its stdout contains the same `-p ... --lib` string and `--no-run`, and no ` -E `.
- `test_slow_and_skip_use_the_same_filter`: the `S` in `--slow-only`'s output equals the `S` inside `not (...)` in `--db-only --workspace-build --skip-slow`'s output (both equal `slow_expr()`).
- `test_flags_refuse_bad_combinations`: each of these exits 2: `--skip-slow --wireclient`, `--skip-slow --llvm-cov`, `--slow-only --skip-slow`, `--slow-only --db-only`, `--slow-only --workspace-build` (with `**EX`), `--slow-only --wireclient`, `--slow-only --llvm-cov`.
- `test_empty_missing_or_bad_list`, in a `tempfile.TemporaryDirectory()`, passing the path as `SLOW_LIVE_DB_TESTS`:
  - a list with only a `#` line: `--db-only --skip-slow` exits 0 with no `not (` in its stdout, and `--slow-only` exits 0 with no `cargo` in its stdout;
  - a path that does not exist: `--db-only --skip-slow` and `--slow-only` each exit 2;
  - a list with the line `cimmeria-cell a::live_db_x extra`: `--db-only --skip-slow` and `--slow-only` each exit 2.

Revert proofs:
- (a) Locally: change one list entry's last segment to `live_db_no_such_test`, and `test_every_entry_names_an_existing_test_function` fails. Restore it.
- (b) In CI: deleting the `& not (` branch from the script fails `test_skip_slow_excludes_exactly_the_list`, and deleting `--no-tests=fail` fails `test_slow_only_runs_exactly_the_list`, in the `contracts` job. Say in the report that these are CI-only.

**Checks, in order.**
1. `Set-Location <worktree>; pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-services live_db_wrapper` passes (the `LIVE_DB_CRATES` block still parses).
2. The `tools/ci-runners` suite passes on Windows. The bash cases report as skipped.
3. Revert proof (a), then restore.
4. `git diff --stat`: `test-live-db.sh` at about +55 lines, no workflow files.

**Verification in CI.** The wave PR's `contracts` job runs the bash cases; the report names the test count. The wave PR's `live-db-slow` job (after CI-14) is the end-to-end proof: its JUnit lists 24 tests, and `build-and-test`'s live JUnit lists none of them.

**Docs rows owed.** None in this packet. CI-14 documents the split once CI uses it. The script header is the reference.

**Commit subject.** `ci: slow live-DB test list, --skip-slow and --slow-only (CI-13)`

### CI-15: the `lab-chaos` job

`Host: windows` · branch `ci-review/ci-15-lab-chaos-job` · worktree `ci-15` (from `ci-review/wave3`, after CI-12 is merged into it) · size about 35k

**Why.** The three `--features lab-chaos` steps run last in `build-and-test`, after both test passes, and take about 2.3 min of every code queue run (README §6.1). They need no database and nothing `build-and-test` builds after its cache restore. In their own job they run alongside it, and still gate the merge (D-CI5).

**Rules for this packet.**
- PowerShell only, from the worktree root. No cargo is needed; if you compile anything, use `pwsh tools/build-lane/lane.ps1 cargo ...`.
- `.github/workflows/*.yml` and `tools/**` are LF; `TESTING.md`, `docs/**/*.md` and `tools/ci-runners/README.md` are CRLF. Keep each file's endings.
- Move the three steps byte for byte: same `name:`, `if:` and `run:` lines.
- `gate` and `nightly-report`: add `lab-chaos` to `needs:` and change nothing else in them.
- No `continue-on-error`. Do not touch `changes`, `classify_changes.py`, `ship.py` or the coverage workflow.
- Edit only the listed files. No `git stash`, no push. Caps 500/700; `test.yml` must stay under 700 (the policy test checks it).

**Contract excerpt.** C4 above: the shared header lines, the cache step, and the `lab-chaos` paragraph.

**Files.** `.github/workflows/test.yml`, new `tools/ci-runners/test_parallel_gating_jobs.py`, `tools/ci-runners/test_workflow_policy.py`, `TESTING.md`, `docs/agents/pre-pr-checks.md`, `docs/architecture/build-system.md`, `tools/ci-runners/README.md`.

**1. `test.yml`.**
- Add the `lab-chaos` job directly after `build-and-test` (before `overlay-lua`), as C4 says. Above it, a comment of at most 5 lines: lab chaos (lab-chaos campaign) is compiled only with `--features lab-chaos`, which no ordinary build turns on, so its tests and the gated server code are built here or nowhere; it runs beside `build-and-test` and gates the merge through `ci gate` (README §6.5 of docs/analysis/ci-review).
- In `build-and-test`, delete the 4-line `# Lab chaos (lab-chaos campaign) ...` comment and the three lab-chaos steps. Leave the blank line before `overlay-lua`.
- `gate: needs: [changes, fmt, clippy, build-and-test, lab-chaos, contracts]`.
- `nightly-report: needs: [changes, fmt, clippy, build-and-test, lab-chaos, contracts, overlay-lua]`.
- In the `gate` comment, change "requiring fmt, clippy and build-and-test directly" to "requiring the gating jobs directly". Make no other comment change.

**2. Tests.** Write `test_parallel_gating_jobs.py` (stdlib `unittest` plus PyYAML; copy the `workflow()` and `commands()` helpers from `test_workflow_policy.py`; a module docstring that names README §6.5). These tests, each reading `test.yml`:
- `test_lab_chaos_job_gates_like_build_and_test`:
  - `lab-chaos` is in `jobs["gate"]["needs"]` and in `jobs["nightly-report"]["needs"]`;
  - its `needs` and `if` equal `build-and-test`'s;
  - its `runs-on` equals `build-and-test`'s with `,build-and-test,` replaced by `,lab-chaos,`;
  - it has no `continue-on-error` key, and `timeout-minutes` is at most 75.
- `test_lab_chaos_steps_moved_not_copied`:
  - `commands(jobs["lab-chaos"])` matches `cargo clippy[^\n]*--features lab-chaos[^\n]*-D warnings`, `cargo nextest run --profile=ci[^\n]*--features lab-chaos` and `cargo check -p cimmeria-server --features lab-chaos`;
  - `"--features lab-chaos" not in commands(jobs["build-and-test"])`;
  - the clippy command names the five packages `cimmeria-base-session`, `cimmeria-base`, `cimmeria-base-world-entry`, `cimmeria-lab-mcp`, `cimmeria-server`, and the nextest command the first four.
- `test_lab_chaos_cache_restores_build_and_never_saves`: every `Swatinem/rust-cache` step in the job has `shared-key` `build` and `save-if` `False` or `"false"`; its toolchain step passes `components` containing `clippy`.
- `test_gate_fails_when_lab_chaos_fails`: run the gate's Python body (the `run:` text between `<<'PY'` and `PY`) with `exec`, as `test_contracts_run_in_parallel_and_remain_gating` does, patching `NEEDS`: all jobs `success` exits 0; `lab-chaos` `failure` exits 1; `lab-chaos` `cancelled` exits 1; `lab-chaos` `skipped` exits 0.

In `test_workflow_policy.py`, `test_default_chaos_database_and_generator_checks_are_retained`: the closing loop asserts the three lab-chaos actions in `commands(workflow("test.yml")["jobs"]["lab-chaos"])` instead of `build`. Add `self.assertNotIn("--features lab-chaos", build)` after it. Change nothing else there.

Revert proof: remove `lab-chaos` from `gate.needs` (locally), and `test_lab_chaos_job_gates_like_build_and_test` fails. Restore it.

**3. Docs** (CRLF; edit in place, exact replacements):
- `TESTING.md` § CI (every PR):
  - "Four jobs feed the required `ci gate`: `fmt`, `clippy`, `contracts` and `build-and-test` (" becomes "Five jobs feed the required `ci gate`: `fmt`, `clippy`, `contracts`, `build-and-test` (";
  - "all on the same artifacts)." becomes "all on the same artifacts) and `lab-chaos` (clippy, nextest and a server `cargo check` with `--features lab-chaos`, alongside `build-and-test`).";
  - "`contracts` and `build-and-test` run in the merge queue" becomes "`contracts`, `build-and-test` and `lab-chaos` run in the merge queue";
  - "and all default/chaos/live-DB Rust tiers remain in `build-and-test`." becomes "and the default and live-DB Rust tiers remain in `build-and-test`; the lab-chaos feature build runs in its own `lab-chaos` job."
- `docs/agents/pre-pr-checks.md`:
  - CI checks row, first cell: "`build-and-test` (no-DB and live-DB tiers in one job, so the test binaries compile once; it ends with three `lab-chaos` feature steps, a clippy run and a nextest run over base-session, base, base-world-entry and lab-mcp and a `cargo check` of the server, because no other build turns that feature on)" becomes "`build-and-test` (no-DB and live-DB tiers in one job, so the test binaries compile once), `lab-chaos` (a clippy run and a nextest run over base-session, base, base-world-entry and lab-mcp and a `cargo check` of the server with `--features lab-chaos`, because no other build turns that feature on; it runs beside `build-and-test`)";
  - same row, last cell: "`contracts` and `build-and-test` in the merge queue" becomes "`contracts`, `build-and-test` and `lab-chaos` in the merge queue", and "All four skip" becomes "All five skip";
  - the tiers line: "and all default/chaos/live-DB Rust tiers stay in `build-and-test`." becomes "and the default and live-DB Rust tiers stay in `build-and-test`; the lab-chaos feature build is the `lab-chaos` job.";
  - § When a check fails: "**build-and-test fails in a `lab-chaos feature` step**" becomes "**The `lab-chaos` job fails**". Keep the rest of that bullet.
- `docs/architecture/build-system.md`:
  - §12, the `Swatinem/rust-cache` bullet: append "The `lab-chaos` job restores `build-and-test`'s `build` cache and never saves (`save-if: false`), so one job owns each cache."
  - §13, the merge-queue bullet: "which aggregates fmt, clippy, build-and-test and Python contracts" becomes "which aggregates fmt, clippy, build-and-test, lab-chaos and Python contracts".
  - §13: after the "Python contracts run alongside Rust compilation" bullet, add "- **The lab-chaos build runs alongside too.** Its clippy, nextest and server check moved out of `build-and-test` into a `lab-chaos` job that starts with it, needs no database, and gates the merge through `ci gate` ([ci-review](../analysis/ci-review/README.md) §6.5)."
- `tools/ci-runners/README.md`: in the `cimmeria-linux` row, "Builds: clippy, contracts, build-and-test, coverage," becomes "Builds: clippy, contracts, build-and-test, lab-chaos, coverage,"; in the routing sentence CI-12 left, "(clippy, contracts, build-and-test)" becomes "(clippy, contracts, build-and-test, lab-chaos)".

**Checks, in order.**
1. The `tools/ci-runners` suite passes, including the hard-cap and existing policy tests.
2. The revert proof above, then restore.
3. `git diff --stat`: `test.yml` at about +25 net. Report `(Get-Content .github/workflows/test.yml).Count`.

**Verification in CI.** On the wave PR (`full-ci`), the `ci` run shows a `cargo clippy + nextest (lab-chaos feature)` job that starts with `build-and-test`, passes, and is listed in `ci gate`'s needs. The orchestrator records it through `ops` CI reads.

**Docs rows owed.** `TESTING.md` § CI (every PR), `pre-pr-checks.md` CI checks row, tiers line and § When a check fails, `build-system.md` §12 and §13, `tools/ci-runners/README.md`.

**Commit subject.** `ci: run the lab-chaos build as its own gating job (CI-15)`

### CI-14: the `live-db-slow` job

`Host: windows` · branch `ci-review/ci-14-live-db-slow-job` · worktree `ci-14` (from `ci-review/wave3`, after CI-13 and CI-15 are merged into it) · size about 35k

**Why.** The 24 listed slow live-DB tests take about 4.5 of the live step's 6.7 min (README §6.1). In their own job, on their own postgres service, they run alongside `build-and-test`, which skips them, and they still gate the merge (D-CI5). CI-13 made the split exact; this packet wires it in.

**Rules for this packet.**
- PowerShell only, from the worktree root. No cargo is needed; if you compile anything, use `pwsh tools/build-lane/lane.ps1 cargo ...`.
- `.github/workflows/*.yml` and `tools/**` are LF; `TESTING.md`, `docs/**/*.md` and `tools/ci-runners/README.md` are CRLF.
- Copy the `services: postgres:` block and the copied steps byte for byte from `build-and-test`.
- `gate` and `nightly-report`: add `live-db-slow` to `needs:` and change nothing else in them.
- In `build-and-test`, change only the live nextest step's `run:` line. No `continue-on-error`. Do not touch `tools/test-live-db.sh` or the slow list.
- Edit only the listed files. No `git stash`, no push. Caps 500/700; `test.yml` must stay under 700.

**Contract excerpt.** C3 (both flags) and C4 above: the shared header lines, the cache step, and the `live-db-slow` paragraph.

**Files.** `.github/workflows/test.yml`, `tools/ci-runners/test_parallel_gating_jobs.py`, `TESTING.md`, `docs/agents/pre-pr-checks.md`, `docs/architecture/build-system.md`, `tools/ci-runners/README.md`.

**1. `test.yml`.**
- Add the `live-db-slow` job directly after `lab-chaos`, as C4 says. Above it, a comment of at most 5 lines: the live-DB tests listed in `tools/ci-runners/slow-live-db-tests.txt` (12 s or more each) run here, on their own postgres service, beside `build-and-test`, which skips exactly those (`--skip-slow`); one list builds both filters, and the job gates the merge through `ci gate`.
- In `build-and-test`, the `cargo nextest run (live DB)` step's `run:` becomes `bash tools/test-live-db.sh --db-only --workspace-build --skip-slow`. In the comment above `build live-DB test binaries`, add one line: "The listed slow live-DB tests run in live-db-slow instead (--skip-slow)."
- `gate: needs: [changes, fmt, clippy, build-and-test, lab-chaos, live-db-slow, contracts]`.
- `nightly-report: needs: [changes, fmt, clippy, build-and-test, lab-chaos, live-db-slow, contracts, overlay-lua]`.

**2. Tests.** Append to `test_parallel_gating_jobs.py`:
- `test_live_db_slow_job_gates_like_build_and_test`: as the lab-chaos test, for `live-db-slow` (needs lists, `needs`, `if`, `runs-on` with `,live-db-slow,`, no `continue-on-error`, `timeout-minutes` at most 75).
- `test_live_tiers_split_by_one_list`:
  - `build-and-test`'s step named `cargo nextest run (live DB)` has `run` exactly `bash tools/test-live-db.sh --db-only --workspace-build --skip-slow`;
  - `commands(jobs["live-db-slow"])` contains `bash tools/test-live-db.sh --build-only --slow-only` and, on its own line, `bash tools/test-live-db.sh --slow-only`;
  - the step running `--slow-only` (without `--build-only`) has `env.DATABASE_URL` equal to `build-and-test`'s live step's;
  - `"--slow-only" not in commands(jobs["build-and-test"])`.
- `test_live_db_slow_service_matches_build_and_test`: `jobs["live-db-slow"]["services"] == jobs["build-and-test"]["services"]`, and the job runs `tools/live-db-schema-load.sh start` and `tools/live-db-schema-load.sh wait 300`.
- `test_live_db_slow_cache_restores_build_and_never_saves`: as the lab-chaos cache test (no `components` check).
- `test_live_db_slow_uploads_its_junit`: a `codecov/codecov-action` step with `files` `target/nextest/ci-live-db/junit.xml`, `flags` `live-db-slow`, and `if` containing `!cancelled()`.
- `test_gate_fails_when_live_db_slow_fails`: as the lab-chaos gate test, for `live-db-slow`.

Revert proofs (locally, one at a time, then restore):
- (a) Drop `--skip-slow` from `build-and-test`'s live step: `test_live_tiers_split_by_one_list` fails.
- (b) Remove `live-db-slow` from `gate.needs`: `test_live_db_slow_job_gates_like_build_and_test` fails.

**3. Docs** (CRLF; edit in place, exact replacements, on top of CI-15's text):
- `TESTING.md` § CI (every PR):
  - "Five jobs feed the required `ci gate`" becomes "Six jobs feed the required `ci gate`";
  - "all on the same artifacts) and `lab-chaos` (" becomes "all on the same artifacts, minus the listed slow live-DB tests), `lab-chaos` (";
  - "alongside `build-and-test`)." becomes "alongside `build-and-test`) and `live-db-slow` (the live-DB tests listed in `tools/ci-runners/slow-live-db-tests.txt`, on their own postgres service, also alongside).";
  - "`contracts`, `build-and-test` and `lab-chaos` run in the merge queue" becomes "`contracts`, `build-and-test`, `lab-chaos` and `live-db-slow` run in the merge queue";
  - "from both of `build-and-test`'s passes is uploaded" becomes "from both of `build-and-test`'s passes and from `live-db-slow` is uploaded";
  - "the default and live-DB Rust tiers remain in `build-and-test`;" becomes "the default Rust tier and the live-DB tests outside the slow list remain in `build-and-test`; the listed slow live-DB tests run in `live-db-slow`;".
- `docs/agents/pre-pr-checks.md`:
  - CI checks row, first cell: "(no-DB and live-DB tiers in one job, so the test binaries compile once)" becomes "(no-DB and live-DB tiers in one job, so the test binaries compile once; it skips the slow live-DB tests listed in `tools/ci-runners/slow-live-db-tests.txt`)", and after the `lab-chaos` parenthesis add ", `live-db-slow` (exactly those listed tests, on its own postgres service, beside `build-and-test`)";
  - same row, last cell: "`contracts`, `build-and-test` and `lab-chaos` in the merge queue" becomes "`contracts`, `build-and-test`, `lab-chaos` and `live-db-slow` in the merge queue", and "All five skip" becomes "All six skip";
  - the tiers line: "the default and live-DB Rust tiers stay in `build-and-test`;" becomes "the default Rust tier and the live-DB tests outside the slow list stay in `build-and-test`; the listed slow live-DB tests are the `live-db-slow` job;";
  - § When a check fails, after the "build-and-test fails in the live-DB pass" bullet, add: "- **`live-db-slow` fails** → it runs only the live-DB tests listed in `tools/ci-runners/slow-live-db-tests.txt` (`tools/test-live-db.sh --slow-only`), on its own `postgres:17.9` service loaded the same way, and everything in the bullet above applies. Repro one locally with `pwsh tools/build-lane/live-db-test.ps1 <test name>`. A test that drops under 12 s may leave the list (it then runs in `build-and-test`); a new test of 12 s or more may join it, sorted ([ci-review](../analysis/ci-review/README.md) §6.5)."
- `docs/architecture/build-system.md`:
  - §12: in CI-15's appended sentence, "The `lab-chaos` job restores" becomes "The `lab-chaos` and `live-db-slow` jobs restore".
  - §13, the merge-queue bullet: "build-and-test, lab-chaos and Python contracts" becomes "build-and-test, lab-chaos, live-db-slow and Python contracts".
  - §13: after CI-15's lab-chaos bullet, add "- **So do the slow live-DB tests.** The live-DB tests listed in `tools/ci-runners/slow-live-db-tests.txt` run in a `live-db-slow` job with its own postgres service; `build-and-test` skips exactly those, so both tiers still gate every code merge."
- `tools/ci-runners/README.md`: "build-and-test, lab-chaos, coverage," becomes "build-and-test, lab-chaos, live-db-slow, coverage,", and "(clippy, contracts, build-and-test, lab-chaos)" becomes "(clippy, contracts, build-and-test, lab-chaos, live-db-slow)".

**Checks, in order.**
1. The `tools/ci-runners` suite passes, including `test_live_db_script.py`, the hard-cap test and CI-15's tests.
2. Revert proofs (a) and (b), then restore.
3. `git diff --stat`: `test.yml` at about +55. Report `(Get-Content .github/workflows/test.yml).Count`; it must be under 700.

**Verification in CI.** On the wave PR, `nextest (slow live-DB tests)` runs and passes, its JUnit holds the 24 listed tests, and `build-and-test`'s live JUnit holds none of them. The orchestrator records both through `ops` CI reads (the Codecov flag `live-db-slow` shows the 24).

**Docs rows owed.** `TESTING.md` § CI (every PR), `pre-pr-checks.md` CI checks row, tiers line and § When a check fails, `build-system.md` §12 and §13, `tools/ci-runners/README.md`.

**Commit subject.** `ci: run the slow live-DB tests as their own gating job (CI-14)`

### CI-16: keep the slow list honest

`Host: windows` · branch `ci-review/ci-16-slow-report` · worktree `ci-16` (from `ci-review/wave3`, after CI-14 is merged into it) · size about 25k

**Why.** The split only stays fast if the list tracks reality: a new slow test left off the list lengthens `build-and-test`, and a listed test that got fast lengthens nothing but hides in the wrong job. This packet prints both in the step summary of each queue run. It is informational: it never fails a job.

**Rules for this packet.**
- PowerShell only, from the worktree root. No cargo.
- Stdlib only; LF for `tools/**` and the workflow; `TESTING.md` CRLF.
- The script always exits 0: wrap the body in `try`/`except Exception`, print `::notice::slow-report: <error>` and exit 0. A missing JUnit file is a notice, not an error.
- The two new steps use `if: ${{ !cancelled() }}`, never `continue-on-error`.
- Edit only the listed files. No `git stash`, no push. Caps 500/700.

**Files.** New `tools/ci-runners/slow_report.py`, new `tools/ci-runners/test_slow_report.py`, `.github/workflows/test.yml`, `TESTING.md`.

**1. `slow_report.py`.** A module docstring whose first line is "Report live-DB tests that belong on, or off, the slow list." (`tools/docs-gen/regen.py` reads it). CLI:

```text
python3 tools/ci-runners/slow_report.py unlisted-slow <junit.xml>   # in build-and-test
python3 tools/ci-runners/slow_report.py listed-fast <junit.xml>     # in live-db-slow
```

- Read the list as C3 says (`SLOW_LIVE_DB_TESTS` overrides the path). Parse the nextest JUnit with `xml.etree.ElementTree`: each `testcase` has `classname` (the binary id; for `--lib` runs, the crate name) and `name` (the full test name) and `time` (seconds).
- `unlisted-slow`: testcases with `"live_db" in name`, `time >= 12.0`, and `(classname, name)` not in the list.
- `listed-fast`: list entries whose testcase has `time < 6.0`, and list entries with no testcase at all (`missing`).
- Output: a Markdown table (`| crate | test | seconds |`, sorted by seconds, descending) printed to stdout and appended to `$GITHUB_STEP_SUMMARY` when set, plus one `::notice::` line with the count. Nothing found prints one line saying so.
- Functions: `load_list(path) -> set[tuple[str, str]]`, `load_junit(path) -> list[tuple[str, str, float]]`, `unlisted_slow(cases, listed)`, `listed_fast(cases, listed)`, `main(argv) -> int`.

**2. `test.yml`.**
- In `build-and-test`, directly after `cargo nextest run (live DB)`: a step `slow list report (unlisted slow tests)`, `if: ${{ !cancelled() }}`, `run: python3 tools/ci-runners/slow_report.py unlisted-slow target/nextest/ci-live-db/junit.xml`.
- In `live-db-slow`, directly after `cargo nextest run (slow live DB)`: a step `slow list report (listed fast tests)`, same `if:`, `run: python3 tools/ci-runners/slow_report.py listed-fast target/nextest/ci-live-db/junit.xml`.

**3. Tests.** `test_slow_report.py`, stdlib only, with fixture JUnit strings written to a `tempfile.TemporaryDirectory()` and a temp list passed as `SLOW_LIVE_DB_TESTS`:
- `test_unlisted_slow_finds_only_unlisted_live_db_tests_over_12s`: cases (a, `x::live_db_slow`, 15.0) unlisted, (a, `x::live_db_listed`, 30.0) listed, (a, `x::live_db_quick`, 3.0), (a, `x::not_db`, 40.0): only the first is reported.
- `test_listed_fast_finds_fast_and_missing_entries`: a listed test at 2.0 s and a listed test absent from the JUnit are reported; a listed test at 20.0 s is not.
- `test_always_exits_zero`: `main` returns 0 for a missing JUnit file, for a malformed XML file and for a missing list, and the output contains `::notice::`.
- `test_summary_is_appended`: with `GITHUB_STEP_SUMMARY` pointing at a temp file holding one line, the file afterwards holds that line plus the table.
- `test_workflow_runs_both_reports`: `test.yml` has the two steps in the named jobs, each with `if` containing `!cancelled()` and no `continue-on-error`.

Revert proof: change `>= 12.0` to `> 99.0`, and the first test fails. Restore it.

**4. Docs.** `TESTING.md` § CI gotchas: add a bullet: "**The slow live-DB list** (`tools/ci-runners/slow-live-db-tests.txt`) decides which live-DB tests run in `live-db-slow` instead of `build-and-test`. Each queue run's step summary lists unlisted live-DB tests of 12 s or more (add them, sorted) and listed tests under 6 s or gone (remove them). The report never fails a run."

**Checks, in order.**
1. The `tools/ci-runners` suite passes.
2. The revert proof, then restore.
3. `(Get-Content .github/workflows/test.yml).Count` under 700; report it.

**Verification in CI.** The wave PR's two live jobs each show a slow-list report in their step summary. On the first queue run it should list nothing, or name a test to move.

**Docs rows owed.** `TESTING.md` § CI gotchas.

**Commit subject.** `ci: report tests that belong on or off the slow list (CI-16)`

### CI-22: record per-job timings after the merge

`Host: windows` · branch `ci-review/ci-22-wave3-timings` · worktree `ci-22` (from `origin/main`, after the wave 3 PR has merged) · size about 35k · own PR, not in `ci-review/wave3`

**Why.** Wave 3's target is about 9 to 10 min per code queue run (D-CI-S). Nothing in the repo records per-job time yet: `tools/token-profile/metrics/github.py` keeps only queue verdicts. This packet adds a small reader of the jobs API, runs it once over the code queue runs since the merge, and commits the result, with each job's runner labels and runner group, so a hosted and self-hosted mix cannot skew the verdict.

**Start condition.** At least 5 successful code queue runs of `ci` after the wave PR's merge time. Check with `gh run list --repo SandboxServers/Cimmeria --workflow test.yml --event merge_group --status success --limit 30 --json databaseId,createdAt`. If fewer than 5 are code runs (their `build-and-test` job ran), return `CI-22 blocked - <n> code queue runs since <merge time>` and change nothing.

**Rules for this packet.**
- PowerShell only, from the worktree root. No cargo.
- Stdlib only. `gh` is the only network path, through an injectable `run_gh(args) -> str`; tests never call `gh`.
- `tools/**` LF; `docs/**` CRLF. Never write a token, login, runner host name or IP into a file: the committed table keeps `runner_group_name` and `labels`, never `runner_name`.
- Edit only the listed files. No ledger edits (the orchestrator updates statuses). No `git stash`, no push. Caps 500/700.

**Files.** New `tools/ci-runners/job_timings.py`, new `tools/ci-runners/test_job_timings.py`, new `docs/analysis/ci-review/wave3-timings.md`.

**1. `job_timings.py`.** Docstring first line: "Per-job wall-clock times of the ci workflow's merge-queue runs." CLI:

```text
python tools/ci-runners/job_timings.py --repo SandboxServers/Cimmeria --since <ISO time> [--runs 10]
```

- `collect(run_gh, repo, since, limit) -> list[dict]`:
  - list `repos/{repo}/actions/runs?event=merge_group&status=success&created=>=<since>&per_page=100`; keep runs whose `name` is `ci`, newest first;
  - for each, read `repos/{repo}/actions/runs/{id}/jobs?per_page=100`;
  - keep only code runs: the job named `cargo build + nextest (workspace + live DB)` has conclusion `success`. Stop at `limit` code runs.
- Per run, one row: run id; PR number from `head_branch` (`gh-readonly-queue/main/pr-<n>-<sha>`); `wait` = earliest job `started_at` minus run `created_at`; `wall` = latest `completed_at` minus earliest `started_at`, over jobs whose conclusion is not `skipped`; each non-skipped job's minutes, `labels` and `runner_group_name`; the critical-path job (latest `completed_at`); and step minutes for `cargo build`, `cargo nextest run`, `cargo nextest run (live DB)`, `build slow live-DB test binaries`, `cargo nextest run (slow live DB)` and the three lab-chaos steps, where present.
- `summarize(rows) -> dict`: p50 and max of `wall`, `wait`, each job and each step, and the verdicts of D-CI-S:
  - `wall` p50 at or under 10.0 (`target met`), at or under 11.0 (`within limit`), else `missed`;
  - the `cargo nextest run (live DB)` step p50 at or under 2.2;
  - each of `lab-chaos` and `live-db-slow` (by job name) at or under `build-and-test`'s p50;
  - `mixed runners` when the rows' labels or runner groups differ between jobs or runs.
- `render(rows, summary) -> str`: Markdown: a verdict table, a per-job table (`job | p50 | max | runner labels | runner group`), a per-step table, and a per-run table (`run | PR | wait | wall | critical path`).
- `main(argv, run_gh=default) -> int`: prints `render(...)`; exit 1 when there are no rows.

**2. Tests.** `test_job_timings.py` with a fake `run_gh` serving fixture JSON for two runs: a code run (all jobs, including `lab-chaos` and `live-db-slow`, with labels and a runner group) and a docs-only run (`build-and-test` skipped):
- `test_only_code_runs_are_kept`: one row.
- `test_wall_spans_non_skipped_jobs_only`: a skipped job with later timestamps does not change `wall`; `wall` equals latest completed minus earliest started.
- `test_wait_is_queue_time_before_the_first_job`.
- `test_runner_labels_and_group_are_recorded_and_runner_name_is_not`: the row and `render()` output hold the labels and the group, and the fixture's `runner_name` appears nowhere in `render()`.
- `test_verdicts`: a fixture at 9.5 min wall says `target met`; one at 10.5 says `within limit`; one at 12 says `missed`.
- `test_no_rows_exits_1`.

Revert proof: compute `wall` from the run's `created_at` instead of the earliest `started_at`, and `test_wall_spans_non_skipped_jobs_only` fails. Restore it.

**3. The record.** Run `Set-Location <worktree>; python tools/ci-runners/job_timings.py --repo SandboxServers/Cimmeria --since <wave PR merge time> --runs 10`. Write `docs/analysis/ci-review/wave3-timings.md` (CRLF): a 3-line header (date, the command, the wave PR number), the rendered output, then 2 to 4 plain sentences: did the target hold, which job is the critical path, and whether the runners were all hosted. If the verdict is `missed`, say which job or step overran; do not propose a fix (the orchestrator dispatches the architect).

**Checks, in order.**
1. The `tools/ci-runners` suite passes.
2. The revert proof, then restore.
3. `wave3-timings.md` is CRLF and holds no `runner_name` value.

**Docs rows owed.** None beyond the record; CI-09 folds the numbers into `build-system.md` §13.

**Commit subject.** `ci: record wave 3 per-job queue timings (CI-22)`

## Parked (later, optional)

The nightly-only design (README §7) is parked by the owner's reversal of D-CI5 on 2026-12-13. Its packets were never dispatched, and their text is not kept here: CI-19 (classifier outputs `slow` and `lab_chaos`), CI-20 (`build-and-test` skips each tier unless impacted), CI-18 (`culprits.py`), CI-21 (`nightly-report` runs it) and a nightly flavour of CI-16, with their contracts C5 and C6. Revive them only with a new owner call, re-sliced from README §7 on top of wave 3 (the list and `--skip-slow` from CI-13 would carry over).

Dropped: CI-17 (a post-merge slow run on `main`; every test gates every code merge again) and CI-05 (D-CI2 = no). See README § Packets.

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
