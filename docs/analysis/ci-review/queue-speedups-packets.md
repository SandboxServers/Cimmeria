# Queue speedups: work packets (CI-23 to CI-31)

The owner approved five speedups from [queue-latency.md](queue-latency.md) on 2026-12-21. This file slices them into packets for `packet-coder` (about 40k working tokens each). It extends the ci-review campaign: packet IDs continue at CI-23 and decision IDs keep the `D-CI` prefix ([README.md](README.md) is the ledger).

## Decisions

| ID | Status | What is built | Packet |
|---|---|---|---|
| D-CI-T | Approved (owner, 2026-12-21) | Factory-only changes skip the Rust jobs; the `factory` and `contracts` jobs still run | CI-25 |
| D-CI-U | Approved (owner, 2026-12-21) | The buildkit, spec-lint and Trivy caches are saved from `main` only; a scheduled refresh lets the nightly write fresh `build` and `clippy` caches every day | CI-26, CI-27 |
| D-CI9 | Approved (owner, 2026-12-21; the build time it costs is accepted) | The launcher dry-run caches stop caching `target/`, which takes the launcher families from 3.73 GB to about 2 GB or less | CI-28 |
| D-CI4 | Approved (owner, 2026-12-21; process only, no ruleset change) | A wave's green PRs are queued at once | CI-24 |
| D-CI-V | Accepted (architect decision in queue-latency.md; the owner may veto) | Docs-only PRs are queued after the code PRs in flight have landed, batched together | CI-24 |
| D-CI8 | Approved (owner, 2026-12-21; workflow and dependabot config only) | Dependabot PRs run the full suite on the PR, and cargo bumps get a hakari regen commit before they can enter the queue | CI-29, CI-30 |
| D-CI7 | **Not approved** | The admin bypass stays on ruleset 24891672. No packet touches it | none |
| D-CI3 | **Not approved** | No larger runners. No packet changes a `runs-on` label | none |
| D-CI8a | Open, BlockedDecision only if CI-31 finds it necessary | The hakari regen commit is pushed with `GITHUB_TOKEN`, which starts no workflow. CI-30 therefore dispatches `test.yml` on the branch. If GitHub does not count that run's `ci gate` toward the PR's required check, the alternatives need a deploy key or app token (a secret), which is an owner call | CI-31 checks it |

## Contract

The packets build against these names. A packet that needs a different name returns `blocked reason=spec`.

- Classifier (`tools/ci-runners/classify_changes.py`). The outputs stay `code`, `py_only`, `contracts` and `factory`. The new rule:

  ```python
  FACTORY_ONLY = re.compile(r"^factory/|^plugins/|^package(-lock)?\.json$|^\.nvmrc$|^\.github/workflows/(factory-|cimmeria-factory)[^/]*$")
  ```

  When every changed file is docs (`NOCODE`, not `ALWAYS_CODE`), NPC registry Markdown (`PY_ONLY`) or `FACTORY_ONLY`, and at least one of them is `FACTORY_ONLY`, the classifier returns `Decision(code=False, py_only=False, reason="factory only: factory job and Python contracts", contracts=True, factory=True)`. `.gitattributes`, `test.yml` and every other workflow stay code, and so does any doubt.
- Cache keys. rust-cache: `v0-rust-build-Linux-...` and `v0-rust-clippy-Linux-...` (the `build` and `clippy` shared keys in `test.yml`). Trivy: `cache-trivy-<YYYY-MM-DD>` with the path `${{ github.workspace }}/.cache/trivy` (trivy-action v0.36.0). spec-lint: `spec-lint-<os>-<hash>`.
- New workflows: `.github/workflows/ci-cache-refresh.yml` (CI-27) and `.github/workflows/dependabot-hakari.yml` (CI-30).
- New helpers. Each starts with a one-line module docstring, which the tools catalog reads:
  - `tools/ci-runners/cache_refresh.py`: `stale_ids(entries: list[dict], now: datetime, min_age_hours: float = 20.0) -> list[int]`, plus a `select` CLI that reads `gh cache list` JSON on stdin and prints one id per line.
  - `tools/ci-runners/hakari_patch.py`: `patch_paths(text: str) -> list[str]` and `refused(text: str) -> list[str]`, plus a `check <file>` CLI that exits 0 when the patch is allowed and 1 otherwise.
- Reusable launcher workflows get a new input, `cache_targets` (boolean, default `true`), mapped to rust-cache `cache-targets`.
- ops gets one new allowed form, `ship.ps1 merge <PR> --no-wait` (with its `.sh` twin), which never combines with `--retire`.

## Common rules (R1-R10; every packet is bound by them)

- **R1 Host and shell.** `Host: windows`. Use PowerShell only, never Bash on win32. Use absolute paths and start every call with `Set-Location <worktree>;`. Run checks in the foreground and commit at once.
- **R2 No direct cargo.** These packets need no compile. If one is ever needed, it goes through `pwsh tools/build-lane/lane.ps1 cargo ...`. Never run `cargo` or `cargo hakari` directly.
- **R3 Python tests.** PyYAML 6.0.3 must import (`python -c "import yaml"`); if it doesn't, return `blocked reason=tool`. PyYAML reads the `on:` key as Python `True`, so read the triggers as `wf.get("on", wf.get(True))`. Tests are `unittest`, and new test files are named `test_*.py` in the folder whose suite runs them.
- **R4 Green CI is mandatory.** No `continue-on-error`, no `|| true` or `|| echo` that masks a failing check, no `if: always()` added to make a job pass, and no dummy or always-green check. `ci gate` stays the one required check and stays fail-closed. Classification stays cumulative against main, and any doubt means code.
- **R5 No settings changes.** Change no ruleset, repo setting, variable, label or secret: no `gh api` writes, no `gh label`, `gh variable` or `gh secret` commands, and no new `secrets.` reference in a workflow. `gh` reads are fine.
- **R6 Line endings.** `docs/**` is CRLF. `.github/**` is LF, and so are new `.py` files. Keep an existing file's endings (`git ls-files --eol <file>` shows them). Never hand-edit a `<!-- gen:NAME -->` block.
- **R7 File caps.** Soft cap 500 lines, hard cap 700. `test.yml` must stay under 700 lines, which `test_workflow_policy.py` asserts.
- **R8 Git.** Edit only the files the packet names. No `git stash`, no `git worktree prune`, no push. Commit locally with the brief's attribution lines and stop.
- **R9 Action references.** Reuse refs the repo already uses: `actions/checkout@v7`, `actions/cache@v6` and its `actions/cache/restore@v6` and `actions/cache/save@v6`, `actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7`, `actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8`, `taiki-e/install-action@v2`, and `./.github/actions/rust-toolchain`. Put any `${{ }}` value that a `run:` script uses into `env:` first, never inline in the script.
- **R10 Return line.** `<packet> <done|blocked|failed> <sha|-> -`, then the optional `reason=`, `at=` and `not_run=` suffixes (campaign-packet skill § 3).

The CI policy suite, which every workflow packet runs last:

```powershell
Set-Location <wt>; python -m unittest discover -s tools/ci-runners -p "test_*.py"
```

## Waves and shipping

| Wave | Packets | Ships as | Merge order |
|---|---|---|---|
| 0 | CI-23 (ledger), CI-24 (wave enqueue process) | One PR per packet | CI-23 first, because every later worktree must contain this file. CI-24 can queue in the same message |
| 1 | CI-25, CI-26, CI-27, CI-28, CI-29, CI-30 | One PR per packet; they touch no common lines (see below). After the wave review returns `ship`, queue all six in one message (the CI-24 process) | CI-25, CI-29, CI-28, CI-26, CI-27, CI-30. The lowest-risk PRs go first, because under ALLGREEN a failure rebuilds the entries behind it |
| 2 | CI-31 (measure and close out) | One PR | After wave 1 has merged, at least two nightly runs have finished, and one Dependabot cargo PR has run CI-30's workflow |

Why one PR per packet: each speedup can be reverted alone, and a cache or classifier mistake should not hold up the rest. Some files are shared within wave 1, so each packet edits only the lines named here. They are never adjacent, so the PRs merge without textual conflicts:

- `docs/architecture/build-system.md` § 12: CI-27 edits bullet 2 ("Those workflows cancel superseded runs..."), CI-25 edits bullet 4 ("A `changes` job skips..."), and CI-26 appends a new bullet after the last one ("CI sets `CARGO_PROFILE_DEV_DEBUG=0`..."). CI-28 edits the "Standalone desktop launcher validation" section only.
- `docs/agents/pre-pr-checks.md` § Merge queue: CI-25 edits the bullet "A merge group is classified against `main`", and CI-29 inserts a new bullet after "Stacked PRs". CI-24 (wave 0) edits "Merge with `ship.py merge`".
- `.github/workflows/test.yml`: CI-29 edits the `changes` job's `full:` line and its comment block. CI-27 adds one line to each of the `clippy` and `build-and-test` rust-cache steps.
- `tools/ci-runners/README.md`: CI-25 edits the `classify_changes.py` table row, and CI-30 adds a section just before `## Security`.

---

## Wave 0

### CI-23: Commit the queue-latency findings and these packets to the ledger

- Host: windows. Agent: packet-coder (docs only). Branch `ci-review/ci-23-queue-ledger`, worktree `ci-23-queue-ledger`.
- Why: packet-coders read their section from their own worktree, which is cut from `origin/main`. This file and `queue-latency.md` exist only, untracked, in the main checkout.
- Steps:
  1. Copy these two files byte for byte from the main checkout into the same paths in the worktree: `C:\Users\Steve\source\projects\Cimmeria\docs\analysis\ci-review\queue-latency.md` and `C:\Users\Steve\source\projects\Cimmeria\docs\analysis\ci-review\queue-speedups-packets.md`. Use `Copy-Item -LiteralPath <src> -Destination <dst>`. **Copy no other file from that folder in the main checkout:** its `README.md`, `RESUME.md` and `work-packets.md` there are stale, untracked copies from 2026-12-13.
  2. In the worktree's tracked `docs/analysis/ci-review/README.md`, add rows in that file's own column layout (read it first):
     - in the Decisions table, the rows D-CI-T, D-CI-U, D-CI-V, D-CI4, D-CI8, D-CI9, D-CI7 and D-CI3, with the status from § Decisions above. If a row already exists, update its status cell instead of adding another;
     - in the packet table, CI-23 to CI-31, each with a one-line title from this file and the status `Ready`, except CI-31 (`BlockedDependency`: wave 1, two nightlies, one Dependabot cargo PR);
     - one line under the findings, linking to `queue-latency.md` and `queue-speedups-packets.md`.
  3. Rewrite the worktree's `docs/analysis/ci-review/RESUME.md` (40 lines at most; CRLF). It names the current wave (0), CI-23 and CI-24 in flight, the next action (dispatch wave 1 after wave 0 merges), and the open item D-CI8a.
- Rules: R1, R5, R6, R8, R10. Every file is CRLF; check with `git diff --stat` and `git ls-files --eol`.
- Checks: if `node_modules` exists, run `npx --no-install markdownlint-cli2 docs/analysis/ci-review/*.md`; if not, add `markdownlint` to `not_run`. Then `git diff --check` and `git ls-files --eol docs/analysis/ci-review/` (every file `w/crlf`, like the other docs).
- Test: none. This is a docs-only ledger change with no runtime behavior.
- Docs rows: the ledger only.
- Commit: `docs(ci-review): queue-latency findings and the CI-23..31 queue speedup packets`.

### CI-24: Queue a wave at once and hold docs PRs behind code (D-CI4, D-CI-V)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-24-wave-enqueue`, worktree `ci-24-wave-enqueue`.
- Contract: `ship.py merge <PR> --no-wait` already exists. It adds the PR to the queue (GitHub queues it once its checks pass) and returns `status=queued` (exit 0). `--no-wait` together with `--retire` is refused (exit 2). A later `ship.py merge <PR> --retire <name>` on a merged PR just retires the worktree. **Do not change `tools/build-lane/ship.py`.**
- Files and edits:
  1. `.claude/skills/campaign-packet/SKILL.md`, § 4, "Then ship", step 1. Replace "ship each packet through `ops`: ... `ship.ps1 merge <PR> --retire <name>`" with a wave-enqueue rule:
     - Once every packet of the wave is `ship` and its PR is open, dispatch one `ops` per PR, **all in one message**. Each one runs `ship.ps1 merge <PR> --retire <name>`, in the wave's merge order, so up to five groups build in parallel (the queue's `max_entries_to_build` is 5) and the wave lands in about one run time, not N.
     - To free `ops` at once, it may instead run `ship.ps1 merge <PR> --no-wait` and later `ship.ps1 merge <PR> --retire <name>`.
     - Queue together only PRs whose PR-side checks are green and that stack on nothing; a stacked child queues after its base merges.
     - Under ALLGREEN, a failed entry re-runs the entries behind it, so put the lowest-risk PRs first.
     - Docs-only PRs (`kind=docs`) queue after the campaign's code PRs in flight have landed, batched in one message (D-CI-V): behind code, they run the full suite.
     - Keep the existing sentences on stacking, `main-red` and integration worktrees.
  2. `.claude/agents/ops.md`. After the `ship.ps1 merge <PR> --retire <name>` bullet, add a bullet: `pwsh tools/build-lane/ship.ps1 merge <PR> --no-wait` [bash tools/build-lane/ship.sh merge <PR> --no-wait]: it queues the PR and returns at once (`status=queued`), and never runs with `--retire` (the script refuses that combination). Retire later with the `--retire` form. Return `ops done <PR url> queued`.
  3. `.claude/skills/ship-pr/SKILL.md`, § 6 Merge. Fix the second command in the code block: `merge <PR> --retire <name> --no-wait` is refused by `ship.py`. It becomes `python tools/build-lane/ship.py merge <PR> --no-wait    # queue now; status=queued; rerun with --retire after it lands`. Add one bullet: "A campaign wave queues all its green PRs at once (campaign-packet skill § 4)."
  4. `docs/agents/pre-pr-checks.md`, § Merge queue, bullet "Merge with `ship.py merge`". Append two sentences: "A wave's green, unstacked PRs are queued together, one `ship.py merge` per PR started at the same time, so up to five groups build in parallel. Docs-only PRs wait until the code PRs in flight have landed: queued behind code, they run the full suite." The file is CRLF.
  5. Run `python tools/agent-skills/sync.py`. It rewrites `.agents/skills/campaign-packet/SKILL.md`, `.agents/skills/ship-pr/SKILL.md` and `.codex/agents/ops.toml`; commit those too. Edit skills only under `.claude/skills/`, never the mirrors.
- Rules: R1, R5, R6, R8, R10. No `--admin` anywhere. Change no ruleset (D-CI4 is process only).
- Checks, in order:
  - `python tools/agent-skills/sync.py --check` (exit 0)
  - `python -m unittest discover -s tools/agent-skills -p "test_*.py"`. `test_ops_twins.py` needs the bracketed `bash tools/build-lane/ship.sh` twin on the new bullet.
  - `python -m unittest discover -s tools/build-lane -p "test_ship*.py"` (unchanged, must stay green)
- Test: no new test. This changes process docs and an agent's allowed list, not runtime behavior. `test_ops_twins.py` guards the twin form.
- Docs rows: "CI workflow triggers or gating ... or `ship.py` merge behavior" goes to pre-pr-checks.md; the skills are already edited above.
- Commit: `docs(agents): queue a campaign wave at once and hold docs PRs behind code (D-CI4, D-CI-V)`.

---

## Wave 1

### CI-25: Factory-only changes skip the Rust jobs (D-CI-T)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-25-factory-only`, worktree `ci-25-factory-only`.
- Files: `tools/ci-runners/classify_changes.py`, `tools/ci-runners/test_classify_changes.py`, `docs/architecture/build-system.md` (§ 12 bullet 4 only), `docs/agents/pre-pr-checks.md` (the "A merge group is classified against `main`" bullet only), `tools/ci-runners/README.md` (the `classify_changes.py` table row only).
- Code shape (`classify`; keep the empty-list and cap branches as they are):

  ```python
  FACTORY_ONLY = re.compile(r"^factory/|^plugins/|^package(-lock)?\.json$|^\.nvmrc$|^\.github/workflows/(factory-|cimmeria-factory)[^/]*$")
  ...
      py = fac = False
      for f in files:
          if PY_ONLY.search(f):
              py = True
              continue
          if NOCODE.search(f) and not any(p.search(f) for p in ALWAYS_CODE):
              continue
          if FACTORY_ONLY.search(f):
              fac = True
              continue
          return Decision(True, False, f"code path {f}", contracts, factory)
      if py:
          return Decision(False, True, "NPC registry Markdown: Python contracts only", True, factory)
      if fac:
          return Decision(False, False, "factory only: factory job and Python contracts", True, True)
      return Decision(False, False, "docs and agent config only", contracts, factory)
  ```

  Add the rule to the module docstring's rule list: "Factory-only changes (`FACTORY_ONLY`: factory/, plugins/, the root package files, .nvmrc, factory workflows) skip the Rust jobs and run the factory job and Python contracts." `FACTORY_INPUTS` and `main()` stay unchanged; the step outputs already carry the four values. `test.yml` needs no change: `build-and-test`, `lab-chaos` and `live-db-slow` skip on `code=false`; `contracts` runs on `contracts == 'true'`; `factory` runs on `factory == 'true'`; and the gate accepts a skipped job only where the job was not required.
- Tests (unit), in `test_classify_changes.py`:
  - `test_factory_only_changes_skip_the_rust_jobs`. Each of these answers `code=False`, `py_only=False`, `factory=True` and `contracts=True`: `["factory/lib/x.mjs"]`, `["plugins/cimmeria-factory/agents/triage.md"]`, `["package.json"]`, `["package-lock.json"]`, `[".nvmrc"]`, `[".github/workflows/factory-claim.yml"]`, `[".github/workflows/cimmeria-factory.yml"]`, `["factory/x.mjs", "README.md"]`, `["factory/x.mjs", ".claude/agents/ops.md"]`.
  - `test_factory_lookalikes_stay_code`. Each of these answers `code=True`: `[".gitattributes"]`, `[".github/workflows/test.yml"]`, `[".github/workflows/pr-container.yml"]`, `["frontend/package.json"]`, `["crates/launcher/desktop/frontend/package.json"]`, `["factory/x.mjs", "crates/server/src/lib.rs"]`, `["factory/x.mjs", "docs/protocol/x.md"]`, `[".github/workflows/factory-claim.yml/x"]`.
  - `test_main_reports_factory_only_on_merge_group`. Use `fake_gh("factory/lib/x.mjs\npackage.json\n")` and the merge_group env `{"EVENT": "merge_group", "REPO": "o/r", "BASE_REF": "refs/heads/main", "HEAD": "h2"}`. The outputs contain `code=false`, `factory=true` and `contracts=true`.
  - Revert proof: without `FACTORY_ONLY`, every factory-only case answers `code=True`, so the first and third tests fail. The lookalike test fails if the regex is widened, for example to all of `.github/workflows/`.
- Docs (bullet text, short):
  - build-system.md § 12 bullet 4 gets: "Changes only under `factory/` or `plugins/`, to the root `package.json`, `package-lock.json` or `.nvmrc`, or to the factory workflows skip the Rust jobs too; the `factory` job and Python contracts still run (D-CI-T)."
  - pre-pr-checks.md gets: "A factory-only group (factory/, plugins/, root package files, `.nvmrc`, factory workflows) runs only the `factory` job and Python contracts."
  - The README row gets the word "factory-only".
- Rules: R1, R3, R4, R6, R7, R8, R10. Checks: the CI policy suite.
- Commit: `ci(classify): factory-only changes skip the Rust jobs (D-CI-T)`.

### CI-26: Save the buildkit, Trivy and spec-lint caches from main only (D-CI-U a, b)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-26-main-only-caches`, worktree `ci-26-main-only-caches`.
- Files: `.github/workflows/pr-container.yml`, `.github/workflows/spec-lint.yml`, a new `tools/ci-runners/test_cache_policy.py`, and `docs/architecture/build-system.md` (§ 12, one new last bullet).
- Edits to `pr-container.yml` (job `build-and-smoke`):
  1. Step "build (load locally, do not push)": `cache-to: ${{ runner.environment == 'github-hosted' && github.ref == 'refs/heads/main' && 'type=gha,mode=max' || '' }}`. Leave `cache-from` alone, so PR runs still read main's layers. Add a comment line: "Only main exports: a PR-ref cache is readable by that PR alone and evicts main's (D-CI-U)."
  2. Before the step "scan with Trivy", add a restore-only step:

     ```yaml
           - name: restore the Trivy DB (PRs read main's cache)
             if: github.ref != 'refs/heads/main'
             uses: actions/cache/restore@v6
             with:
               path: ${{ github.workspace }}/.cache/trivy
               key: cache-trivy-${{ steps.aptdate.outputs.date }}
               restore-keys: cache-trivy-
     ```

  3. Step "scan with Trivy": add `cache: ${{ github.ref == 'refs/heads/main' }}` under `with:`. trivy-action still sets `TRIVY_CACHE_DIR` to the same path, so it uses the restored DB.
  4. Leave `release-container.yml` alone: it already refuses non-main refs, so its export is main-only.
- Edits to `spec-lint.yml`:
  1. Add a trigger: `push: branches: [main]` with `paths` limited to the cache-key inputs: `tools/spec-lint/**`, `Cargo.lock`, `Cargo.toml` and `.github/workflows/spec-lint.yml`.
  2. Concurrency group: `spec-lint-${{ github.event.pull_request.number || github.ref }}`, and `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`, so a main run always finishes and saves.
  3. Replace the one `actions/cache@v6` step with two steps that keep its `path`, `key` and `restore-keys` exactly: `actions/cache/restore@v6` with `id: cache` and `if: runner.environment == 'github-hosted'`, placed where the old step was; and, after "build spec-lint", `actions/cache/save@v6` with `if: runner.environment == 'github-hosted' && github.ref == 'refs/heads/main' && steps.cache.outputs.cache-hit != 'true'`, `path` the same and `key: ${{ steps.cache.outputs.cache-primary-key }}`.
  4. Update the header comment: the workflow also runs on main when the spec-lint inputs change, to save the cache PRs restore.
- Test (policy; new file `test_cache_policy.py`; load YAML as in `test_workflow_policy.py`):
  - `test_pr_container_exports_buildkit_from_main_only`: the build step's `cache-to` contains `github.ref == 'refs/heads/main'`, and its `cache-from` does not.
  - `test_trivy_saves_from_main_only_and_prs_restore`: the Trivy step's `with.cache` equals `${{ github.ref == 'refs/heads/main' }}`; a step using `actions/cache/restore@` with `key` starting `cache-trivy-` comes before it; and no step in the file uses `actions/cache@` (save-capable).
  - `test_spec_lint_saves_from_main_only`: the triggers include `push` with branches `["main"]`; no step uses `actions/cache@`; the `actions/cache/save@` step's `if` contains `refs/heads/main`; and its restore step comes before "build spec-lint".
  - Revert proof: each assertion fails on today's files (unguarded `cache-to`, no Trivy `cache` input, the combined `actions/cache@v6`, no push trigger).
- Docs: a new last bullet in build-system.md § 12: "The buildkit export (`pr-container.yml`), the Trivy DB cache and the spec-lint cache are saved from `main` only; PRs restore them (D-CI-U). spec-lint runs on `main` when its cache inputs change, so there is a main entry to restore."
- Rules: R1, R3, R4, R5, R6, R8, R9, R10. Checks: the CI policy suite.
- Commit: `ci(cache): save the buildkit, Trivy and spec-lint caches from main only (D-CI-U)`.

### CI-27: Refresh the gating caches daily before the nightly (D-CI-U d)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-27-cache-refresh`, worktree `ci-27-cache-refresh`.
- Why this shape: rust-cache keys are immutable, and a full key match skips the save, so a nightly never rewrites an existing entry. The only way to force a fresh save is to delete main's entry before the nightly restores it. `actions: write` must not reach a job that runs PR code, so the deletion lives in its own workflow, triggered only by a schedule on main.
- Files: a new `.github/workflows/ci-cache-refresh.yml`, a new `tools/ci-runners/cache_refresh.py`, a new `tools/ci-runners/test_cache_refresh.py`, `.github/workflows/test.yml` (two lines), and `docs/architecture/build-system.md` (§ 12 bullet 2 only).
- `cache_refresh.py` (module docstring: "Pick main's stale build and clippy rust-cache entries for the daily refresh."):

  ```python
  PATTERN = re.compile(r"^v0-rust-(build|clippy)-Linux-")
  def stale_ids(entries, now, min_age_hours=20.0):
      """ids of main's build/clippy entries created more than min_age_hours before now."""
      # keep: e["ref"] == "refs/heads/main" and PATTERN.match(e["key"]) and
      #       now - parse(e["createdAt"]) > timedelta(hours=min_age_hours)
  def main(argv=None): # "select": json.load(sys.stdin) -> print each id; any other argv -> exit 2
  ```

  Parse `createdAt` (`2026-12-21T09:40:12Z`) with `datetime.fromisoformat(s.replace("Z", "+00:00"))`. The age floor keeps an entry the nightly has just written, if the schedule runs late.
- `ci-cache-refresh.yml` (LF):

  ```yaml
  name: ci-cache-refresh
  # Deletes main's build and clippy rust-cache entries before the nightly test.yml
  # run, so the nightly saves fresh ones (D-CI-U; docs/architecture/build-system.md §12).
  on:
    schedule:
      - cron: '53 8 * * *'   # 30 min before test.yml's '23 9 * * *'
    workflow_dispatch:
  permissions: {}
  concurrency:
    group: ci-cache-refresh
    cancel-in-progress: false
  jobs:
    refresh:
      if: github.ref == 'refs/heads/main'
      runs-on: ubuntu-latest
      timeout-minutes: 5
      permissions:
        actions: write    # gh cache delete
        contents: read    # checkout of tools/ci-runners
      steps:
        - uses: actions/checkout@v7
          with:
            persist-credentials: false
            sparse-checkout: tools/ci-runners
        - name: delete stale build and clippy caches
          env:
            GH_TOKEN: ${{ github.token }}
            GH_REPO: ${{ github.repository }}
          run: |
            set -euo pipefail
            today=$(date -u +%F)
            ran=$(gh run list --workflow test.yml --event schedule --created ">=$today" --json databaseId --jq length)
            if [ "$ran" != "0" ]; then echo "::notice::today's nightly has started; keeping its caches"; exit 0; fi
            gh cache list --ref refs/heads/main --limit 100 --json id,key,ref,createdAt \
              | python3 tools/ci-runners/cache_refresh.py select > ids.txt
            while read -r id; do gh cache delete "$id"; echo "deleted $id"; done < ids.txt
  ```

  The early `exit 0` is not a check result: this workflow gates nothing (R4 is about gating checks).
- `test.yml`: add `cache-on-failure: true` to the `with:` of the `clippy` rust-cache step (`shared-key: clippy`) and of the `build-and-test` one (`shared-key: build`), so a red nightly still saves its dependency cache. Leave `save-if` and the `lab-chaos` and `live-db-slow` steps alone. Do not touch test.yml's `schedule`: `test_coverage_workflow.py` asserts coverage.yml uses the same one.
- Tests (unit and policy, `test_cache_refresh.py`):
  - `stale_ids` keeps only main's old build and clippy entries. Fixtures: an old `v0-rust-build-Linux-x64-...` main entry (kept); an old `v0-rust-clippy-Linux-...` main entry (kept); an entry 2 h old (dropped); an old entry on `refs/pull/1/merge` (dropped); an old `v0-rust-launcher-native-...` entry (dropped); an old `v0-rust-build-Windows-...` entry (dropped).
  - The `select` CLI, run through `subprocess.run([sys.executable, path, "select"], input=json, ...)`, prints the kept ids.
  - Workflow policy: triggers are exactly `schedule` and `workflow_dispatch`; the cron's hour and minute come before `test.yml`'s; top-level `permissions == {}`; the job's permissions are exactly `{"actions": "write", "contents": "read"}`; the job `if` names `refs/heads/main`; and the text has no `secrets.`.
  - `test.yml`: the `clippy` and `build-and-test` rust-cache steps have `cache-on-failure` true and `save-if` `${{ github.ref == 'refs/heads/main' }}`.
  - Revert proof: without the new workflow, the age floor or the ref filter, these tests fail. Removing `cache-on-failure` fails the last test.
- Docs: build-system.md § 12 bullet 2. After "its caches are saved by the nightly run", add: "`ci-cache-refresh.yml` deletes main's `build` and `clippy` entries 30 minutes before the nightly (unless the nightly has started, or an entry is under 20 hours old), so the nightly writes a fresh pair every day; `cache-on-failure` saves them even from a red nightly (D-CI-U). Queue runs in that half hour build cold."
- Rules: R1, R3, R4, R5, R6, R7, R8, R9, R10. Checks: the CI policy suite.
- Commit: `ci(cache): refresh main's build and clippy caches before each nightly (D-CI-U)`.

### CI-28: Cap the launcher dry-run caches (D-CI9)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-28-launcher-cache-cap`, worktree `ci-28-launcher-cache-cap`.
- Files: `.github/workflows/launcher-desktop.yml`, `.github/workflows/launcher-desktop-linux.yml`, `.github/workflows/launcher-desktop-macos.yml`, `.github/workflows/launcher-desktop-windows-arm64.yml`, `tools/launcher-release/test_workflow_policy.py` (208 lines; add one test), and `docs/architecture/build-system.md` ("Standalone desktop launcher validation" section only).
- Edits:
  1. In each of the three reusable workflows, add a new input after `save_cache`:

     ```yaml
           cache_targets:
             description: Cache target/ too; the PR dry runs pass false to keep the cache budget (D-CI9)
             type: boolean
             default: true
     ```

     Then add `cache-targets: ${{ inputs.cache_targets }}` to its `Swatinem/rust-cache` step, after `save-if`.
  2. `launcher-desktop.yml`:
     - Job `release-dry-run`: add `cache-targets: false` to its rust-cache step (shared key `launcher-release-desktop-dry-run`).
     - Jobs `release-dry-run-arm64`, `release-dry-run-macos`, `release-dry-run-linux` and `release-dry-run-linux-real-key`: add `cache_targets: false` under `with:`.
     - Leave `native-engine` (`launcher-native`), `release-dry-run-feed` and `release-dry-run-mac-pieces` alone.
  3. Do not touch `launcher-release.yml`: real releases keep the default (`true`).
- Test (policy; `test_dry_run_caches_skip_target_dirs`):
  - The `release-dry-run` rust-cache `with["cache-targets"] is False`.
  - Each of the four dry-run caller jobs has `with["cache_targets"] is False`.
  - Each reusable workflow declares `cache_targets` with `type == "boolean"` and `default is True`, and its rust-cache step has `with["cache-targets"] == "${{ inputs.cache_targets }}"`.
  - `native-engine`'s rust-cache has no `cache-targets` key.
  - Revert proof: each assertion fails on today's files.
- Docs: in "Standalone desktop launcher validation", after "with cache writes restricted to main, following §12", add: "The PR dry-run jobs cache only the cargo registry (`cache-targets: false`, D-CI9), which keeps the launcher cache families near 2 GB of the 10 GB budget; they rebuild `target/` each run. `native-engine` and real releases keep their target caches."
- Rules: R1, R3, R4, R5, R6, R8, R9, R10. Leave every `runs-on` alone (D-CI3 is not approved).
- Checks: `python -m unittest discover -s tools/launcher-release -p "test_*.py"`, then the CI policy suite.
- Commit: `ci(launcher): dry-run caches skip target/ to fit the cache budget (D-CI9)`.

### CI-29: Dependabot PRs run the full suite on the PR (D-CI8, part 1)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-29-dependabot-full`, worktree `ci-29-dependabot-full`.
- Why two edits: a label that Dependabot applies may be missing from the `opened` event payload, so `test.yml` also keys on the PR author. The `full-ci` label already exists in the repo; create no label (R5).
- Files: `.github/dependabot.yml`, `.github/workflows/test.yml` (the `changes` job's `full:` line and the comment above the job), a new `tools/ci-runners/test_dependabot_policy.py`, and `docs/agents/pre-pr-checks.md` (one new bullet after "Stacked PRs").
- Edits:
  1. `dependabot.yml`: add `- full-ci` to the `labels:` of all three `updates` entries (docker, github-actions, cargo). Extend the header comment by one line: "Every Dependabot PR carries `full-ci`, so hakari drift and test breaks show on the PR, not in the merge queue (D-CI8)."
  2. `test.yml`, `changes.outputs.full`: `${{ github.event_name != 'pull_request' || contains(github.event.pull_request.labels.*.name, 'full-ci') || github.event.pull_request.user.login == 'dependabot[bot]' }}`. In the comment block ("Output `full` says..."), add "and on every Dependabot PR".
- Test (policy; `test_dependabot_policy.py`):
  - Every `updates` entry in `dependabot.yml` lists `full-ci` in `labels`.
  - `test.yml`'s `jobs.changes.outputs.full` contains `github.event.pull_request.user.login == 'dependabot[bot]'`, and still contains `'full-ci'`.
  - Revert proof: both fail on today's files.
- Docs: the new pre-pr-checks.md bullet: "**Dependabot PRs** run the full build + nextest + live-DB job on the PR (`full-ci`, and `test.yml` keys on the author), so a hakari or test break is fixed before the PR enters the queue (D-CI8)."
- Rules: R1, R3, R4, R5, R6, R7, R8, R10.
- Checks: the CI policy suite. It includes `test_workflow_policy.py`, whose exact `contracts` `if` string must still match. This edit does not touch that string.
- Commit: `ci(deps): Dependabot PRs run the full suite on the PR (D-CI8)`.

### CI-30: Regenerate the workspace-hack on Dependabot cargo PRs (D-CI8, part 2)

- Host: windows. Agent: packet-coder. Branch `ci-review/ci-30-dependabot-hakari`, worktree `ci-30-dependabot-hakari`.
- Design. Two jobs, so the job that runs cargo has no write token, and the job with the write token runs no dependency code:
  - `diff` (read-only) runs `cargo hakari generate` and `cargo hakari manage-deps --yes` (these call `cargo metadata`, which runs no build script) and uploads the patch.
  - `push` (`contents: write`, `actions: write`) checks the patch's paths, applies it, commits and pushes with `GITHUB_TOKEN`, then dispatches `test.yml` on the branch. A `GITHUB_TOKEN` push starts no workflow, but `workflow_dispatch` is exempt from that rule. The dispatched run is a full run, because the classifier runs everything on non-PR events and `full` is true there.
  - Add no secret (R5). D-CI8a records the one unverified assumption.
- Files: a new `.github/workflows/dependabot-hakari.yml`, a new `tools/ci-runners/hakari_patch.py`, a new `tools/ci-runners/test_hakari_patch.py`, and `tools/ci-runners/README.md` (a new section `## Dependabot PRs`, inserted just before `## Security`).
- `hakari_patch.py` (docstring: "Check that a hakari regen patch touches only Cargo manifests, Cargo.lock and the workspace-hack."):

  ```python
  ALLOWED = re.compile(r"(^|/)Cargo\.(toml|lock)$|^crates/workspace-hack/")
  REFUSED_MARKERS = ("GIT binary patch", "rename from ", "deleted file mode", "new file mode 120000", "old mode ", "new mode ")
  def patch_paths(text):  # both paths of every "diff --git a/X b/Y" line, in order, without duplicates
  def refused(text):      # every path ALLOWED does not match, then every REFUSED_MARKERS line found
  def main(argv=None):    # "check <file>": print "::error::hakari patch refused: <item>" per item, exit 1; else exit 0 (an empty file is allowed)
  ```

- `dependabot-hakari.yml` (LF):

  ```yaml
  name: dependabot-hakari
  # Dependabot cargo bumps don't regenerate crates/workspace-hack, so test.yml's
  # "workspace-hack is current" step fails them. This commits the regen to the PR (D-CI8).
  on:
    pull_request:
      types: [opened, synchronize, reopened]
      paths: ['Cargo.lock', '**/Cargo.toml']
  permissions: {}
  concurrency:
    group: dependabot-hakari-${{ github.event.pull_request.number }}
    cancel-in-progress: true
  jobs:
    diff:
      if: github.actor == 'dependabot[bot]' && github.event.pull_request.user.login == 'dependabot[bot]' && startsWith(github.head_ref, 'dependabot/cargo/') && !github.event.pull_request.head.repo.fork
      runs-on: ubuntu-latest
      timeout-minutes: 15
      permissions:
        contents: read
      outputs:
        changed: ${{ steps.regen.outputs.changed }}
      steps:
        - uses: actions/checkout@v7
          with:
            persist-credentials: false
        - uses: ./.github/actions/rust-toolchain
        - uses: taiki-e/install-action@v2
          with:
            tool: cargo-hakari
        - id: regen
          run: |
            set -euo pipefail
            cargo hakari generate
            cargo hakari manage-deps --yes
            git diff > hakari.patch
            python3 tools/ci-runners/hakari_patch.py check hakari.patch
            if [ -s hakari.patch ]; then echo changed=true >> "$GITHUB_OUTPUT"; else echo changed=false >> "$GITHUB_OUTPUT"; fi
        - if: steps.regen.outputs.changed == 'true'
          uses: actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7
          with:
            name: hakari-patch
            path: hakari.patch
            retention-days: 1
    push:
      needs: diff
      if: needs.diff.outputs.changed == 'true'
      runs-on: ubuntu-latest
      timeout-minutes: 5
      permissions:
        contents: write   # push the regen commit to the Dependabot branch
        actions: write    # dispatch test.yml: a GITHUB_TOKEN push starts no workflow
      env:
        HEAD_REF: ${{ github.head_ref }}
        PR_HEAD_SHA: ${{ github.event.pull_request.head.sha }}
        GH_TOKEN: ${{ github.token }}
      steps:
        - uses: actions/checkout@v7
          with:
            ref: ${{ github.head_ref }}
        - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8
          with:
            name: hakari-patch
        - run: |
            set -euo pipefail
            if [ "$(git rev-parse HEAD)" != "$PR_HEAD_SHA" ]; then
              echo "::notice::the branch moved since this run started; the newer run regenerates"; exit 0
            fi
            python3 tools/ci-runners/hakari_patch.py check hakari.patch
            git apply --index hakari.patch
            git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
              commit -m "chore(deps): regenerate workspace-hack"
            git push origin "HEAD:refs/heads/$HEAD_REF"
            gh workflow run test.yml --ref "$HEAD_REF"
  ```

- Tests (`test_hakari_patch.py`):
  - Unit:
    - A patch touching `Cargo.lock`, `crates/workspace-hack/Cargo.toml` and `crates/server/Cargo.toml` is allowed.
    - A patch also touching `crates/server/src/lib.rs` is refused and names that path.
    - `.github/workflows/test.yml` is refused.
    - A `GIT binary patch` is refused.
    - A rename is refused.
    - An empty patch is allowed.
    - The `check` CLI exits 1 on a refused patch and 0 on an allowed one.
  - Workflow policy:
    - The only trigger is `pull_request`.
    - Top-level `permissions == {}`.
    - `diff` has exactly `{"contents": "read"}`, and its checkout sets `persist-credentials: false`.
    - `push` has exactly `{"contents": "write", "actions": "write"}` and `needs: diff`.
    - The `diff` `if` contains `dependabot[bot]` and `dependabot/cargo/`.
    - In the `push` run script, `hakari_patch.py check` comes before `git apply`.
    - The text has no `secrets.`, no `continue-on-error` and no `pull_request_target`.
  - Revert proof: a widened `ALLOWED`, a dropped check, or elevated `diff` permissions fail these tests.
- Docs: `tools/ci-runners/README.md` `## Dependabot PRs`, three to five sentences:
  - What the workflow does and why it has two jobs.
  - That a `GITHUB_TOKEN` push starts no CI, hence the `test.yml` dispatch.
  - That the dispatched run uses the same `runs-on` rule as any non-PR run: hosted today (`CI_LINUX_RUNNER=hosted`, D-CI2). If that variable ever changes, the dispatched run would need the hosted rule.
  - That after this commit Dependabot stops rebasing the PR, and `ship.py` rebases it instead.
- Rules: R1, R3, R4, R5, R6, R7, R8, R9, R10. Never `pull_request_target`.
- Checks: the CI policy suite.
- Commit: `ci(deps): regenerate the workspace-hack on Dependabot cargo PRs (D-CI8)`.

---

## Wave 2

### CI-31: Measure the speedups and close out

- Host: windows. Agent: packet-coder (docs and `gh` reads only). Branch `ci-review/ci-31-queue-results`, worktree `ci-31-queue-results`.
- Dependency: wave 1 merged, then at least two nightly `test.yml` runs, and one Dependabot cargo PR that ran `dependabot-hakari.yml`.
- Reads (read-only; R5):
  - `gh cache list --limit 100 --json key,ref,sizeInBytes,createdAt`: the total; the launcher families (`v0-rust-launcher-*`) against the 2 GB target; whether there are buildkit (`index-buildkit*`/`buildkit-*`), `spec-lint-*` or `cache-trivy-*` entries on PR refs (there should be none); whether `v0-rust-build-Linux-*` exists on main and was created today.
  - `gh run list --workflow test.yml --event merge_group --limit 20 --json databaseId,createdAt,updatedAt,conclusion,headBranch`: queue run times. Separate the factory-only groups (the `changes` job notice says `factory only`; `gh run view <id> --log` and `Select-String 'classify:'`) from the code groups.
  - The Dependabot PR's checks (`gh pr checks <n>`): whether the dispatched `test.yml` run's `ci gate` shows on the PR and satisfies the required check. **This settles D-CI8a.** If it does not, write D-CI8a as `BlockedDecision` (the fix needs a deploy key or app token, a secret: an owner call).
- Files (all CRLF):
  - `docs/analysis/ci-review/queue-latency.md`: add `## Results (CI-31)` with the measured numbers and what was not measured.
  - `docs/analysis/ci-review/README.md`: decision statuses, packet rows CI-23 to CI-31 set to `Done` (or `BlockedDecision` for D-CI8a).
  - `docs/analysis/ci-review/RESUME.md`: closed, or the open D-CI8a.
  - `docs/agents/pre-pr-checks.md`: replace "The timing effect of the queue changes from that review (CI-01 to CI-04, on `main`) is not measured yet." with the measured warm queue time, but only if CI-31 measured it.
- Rules: R1, R5, R6, R8, R10. Say plainly which numbers were measured and which were not.
- Checks: the same as CI-23 (markdownlint if `node_modules` exists, otherwise `not_run`; `git diff --check`; CRLF via `git ls-files --eol`).
- Test: none (docs only).
- Commit: `docs(ci-review): queue speedup results and close-out (CI-31)`.
