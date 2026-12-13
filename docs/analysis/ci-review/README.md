# CI review: PR and merge-queue time (2026-12-13)

Status: wave 1 approved by the owner on 2026-12-12 (CI-01 to CI-04, and D-CI1 = yes). CI-01 to CI-04 are merged (CI-01 #2333, CI-02 #2337, CI-03 #2332, CI-04 #2336) and D-CI1 is applied; the timing effect of CI-01 to CI-04 is **not measured yet**. The analysis below was written before those changes, so its "Summary" and tables describe the pre-wave state. Packets: [work-packets.md](work-packets.md); resume card: [RESUME.md](RESUME.md); ledger: [§ Campaign ledger](#campaign-ledger). The analysis below changed nothing: no workflow, ruleset, runner or variable was touched while writing it. Measurements come from read-only `gh` calls against `origin/main` at `f6a8972b6` (2026-12-13). Note that the local main checkout was stale (2026-10-24) at the time of writing, so every file reference below is to `origin/main`.

Window: 2026-12-06 to 2026-12-13. That covers 81 `merge_group` runs, 87 PR runs of `.github/workflows/test.yml`, and 40 merged PRs (#2287 to #2328, 16 code and 24 docs). The comparison set is self-hosted merge runs from 2026-11-01 to 2026-11-27. All times are wall-clock minutes.

## Summary

1. **The merge queue can land code whose own suite has not passed. This is a correctness bug, and it has already turned main red.** In a merge group, the `changes` filter compares `merge_group.base_sha` with `head_sha`. Under the queue's HEADGREEN grouping, `base_sha` is the previous queue entry's temporary head, not main. A docs-only entry queued behind code entries therefore sees only its own docs diff, passes `ci gate` in about 30 s, and HEADGREEN then merges every entry ahead of it. Eight code PRs landed 2 to 19 min before their own suite finished. One of them (#2258) had a failing suite: main was red for 66 min, and three queue runs (about 17 min each) were wasted until fix PR #2263 landed.
2. **Moving Linux CI to GitHub-hosted runners on 2026-11-27 added about 12 min to every code merge.** On the self-hosted pool, `build-and-test` took p50 about 5.8 min. On `ubuntu-latest` it takes p50 17.8 min (p90 21.2). Runner wait is near zero either way, so the cost is machine speed, not queueing. Test execution alone runs about 2x slower on hosted, and compilation slower still.
3. **PRs are merged one at a time, so a wave pays the full queue run once per PR.** The ruleset allows 5 groups to build at once, yet only 175 of 997 full-run minutes overlapped. Creation of consecutive merge groups is spaced 16 to 21 min apart, because `ship.py merge` blocks until each PR lands. Six PRs take about 6 x 18 = 108 min where they could take about 20.
4. Secondary costs:
   - One docs PR in three (8 of 24) ran the full 16 to 23 min Rust suite, because the NPC registry Markdown counts as code even though only Python reads it.
   - The live-DB tier recompiles for 2.25 min.
   - The live-DB tier re-runs 7,837 tests that already passed in the workspace tier.
   - 27 live-DB tests, most of them "investigation" tests waiting about 30 s each, take 790 s of test-thread time.
5. **PR-side CI is not the bottleneck.** PR runs take p50 2.6 min, because `build-and-test` is skipped on PRs. The 20 to 27 min the owner sees is about 3 min of PR CI plus about 18 min of queue run, plus poll and requeue overhead.

## Campaign ledger

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done. Every packet ships as its own PR through the merge queue with green CI; none weakens a required check.

### Packets

| Packet | Stage | Branch / worktree | Depends on | Status | Proof |
|---|---|---|---|---|---|
| CI-01 Classify merge groups against main, in `tools/ci-runners/classify_changes.py`; `test.yml` under 700 lines | 1A | `ci-review/ci-01-cumulative-classify` / `ci-01` | none | Done (merged, #2333) | unit and policy tests (revert proof); queue run logs `compare/main...` (queue-run evidence not recorded here yet) |
| CI-03 Live-DB tier runs only `live_db` tests in CI (`--db-only`) | 1A | `ci-review/ci-03-live-db-only` / `ci-03` | none | Done (merged, #2332); timing not measured | dry-run tests in CI; live tier about 10,956 to about 3,100 tests |
| CI-02 NPC registry Markdown runs only the Python contracts (`py_only`) | 1B | `ci-review/ci-02-registry-py-only` / `ci-02` | CI-01 merged | Done (merged, #2337); timing not measured | unit and policy tests; next registry-only queue run under 3 min |
| CI-04 Live-DB tier reuses the workspace build (`--workspace-build`) | 1B | `ci-review/ci-04-live-reuse-build` / `ci-04` | CI-03 merged | Done (merged, #2336); timing not measured | dry-run tests in CI; live build step 2.25 min to under 30 s |
| D-CI1 step: ruleset grouping HEADGREEN to ALLGREEN | any time, queue empty | human (repo admin) | none | Done (applied 2026-12-12) | `gh api` read shows `ALLGREEN` |
| CI-10 Docs for ALLGREEN grouping | 1B | `ci-review/ci-10-allgreen-docs` / `ci-10` | D-CI1 applied | Review (this PR) | `gh api` read; docs only |
| CI-05 Self-hosted return | 2 | n/a | D-CI2 | BlockedDecision | see §5 wave 2 |
| CI-06 Split `build-and-test` | 2 | n/a | D-CI2 = no, D-CI3 | BlockedDecision | see §5 wave 2 |
| CI-07 `ship merge-wave` | 2 | n/a | CI-01 merged, D-CI4 (D-CI1 done) | BlockedDecision | see §5 wave 2 |
| CI-08 Investigation-test waits | 2 | n/a | D-CI5 | BlockedDecision | see §5 wave 2 |
| CI-09 Docs close-out | last | n/a | all packets | BlockedDependency | see §5 wave 2 |

Merge order as it happened: CI-01 and CI-03 (same queue group), CI-04, CI-02, then CI-10. Stage 1B worktrees are created from `origin/main` after their base merges, so no PR is stacked.

### Decisions

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-CI1 | Merge queue grouping HEADGREEN to ALLGREEN | **Decided: yes** (owner, 2026-12-12). Applied by an admin on 2026-12-12 (ruleset 24891672; the previous state was saved), [step D-CI1](work-packets.md#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet) | Defense in depth on top of CI-01: no PR lands on a later entry's run |
| D-CI2 | Return Linux CI to the self-hosted pool (all jobs, or only the heavy `merge_group` jobs) | BlockedDecision (owner) | About 12 min per code PR; first record why `CI_LINUX_RUNNER=hosted` was set on 2026-11-27 |
| D-CI3 | If D-CI2 is no: pay for larger GitHub runners, or accept the CI-06 split on standard hosted runners | BlockedDecision (owner) | Money against runner minutes |
| D-CI4 | Wave enqueue as the orchestrator's standard merge practice | BlockedDecision (owner) | (N-1) x 18 min per wave; safe only after CI-01 and D-CI1 |
| D-CI5 | NPC investigation live-DB tests: paused-clock rewrite, or move to nightly | BlockedDecision (owner) | Merge-time coverage against 1 to 2 min per run |
| D-CI-A | Registry Markdown is `py_only` | Decided (architect) | Only `tools/npc-roster` reads it, and its `contracts` tests check the real registry |
| D-CI-B | CI-01 ships before any change that raises queue concurrency | Decided (architect) | More PRs in the queue at once make early merges likelier |
| D-CI-C | Wave 1 ships one PR per packet, in two stages (1A: CI-01, CI-03; 1B: CI-02, CI-04, CI-10) | Decided (architect) | CI-01 must land alone and early; each PR's own queue run is its proof; staging avoids stacked PRs on shared files |
| D-CI-D | A `py_only` change runs `contracts` on PR pushes too, not only with `full` | Decided (architect) | It is the only check that reads those files, and it takes about 1.7 min |
| D-CI-E | CI-04 reuses the workspace build through `--workspace $WORKSPACE_EXCLUDES` plus a nextest filterset, instead of investigating fingerprints first | Decided (architect) | The workspace nextest step already recompiles nothing with that selection; the crate list stays explicit (#615); a miss is measured in the PR's queue run and goes to a ruling |
| D-CI-F | The new `test-live-db.sh` flags are bash and CI only; `test-live-db.ps1` and the local lane are unchanged | Decided (architect) | The local default (every lib test of the live crates) stays the stronger check |

## 1. Timing tables (evidence)

### 1a. Per-PR time, window 2026-12-06..12-13

| Class | n | PR CI to first green | Enqueue to merged | Created to merged | Notes |
|---|---|---|---|---|---|
| Code PRs | 16 | p50 2.6 min (max 6.1) | p50 18.4, p90 19.4, max 22.1 | p50 22.0 | Queue time is almost all one `merge_group` run |
| Docs PRs, plain | 16 | about 0.5 min (Rust jobs skipped) | p50 0.9 | n/a | e.g. #2326: run 49043038190, 0.4 min |
| Docs PRs touching the NPC registry | 8 | full suite on the PR as well, if registry files are touched | 16 to 23 min | n/a | #2297, #2314, #2315, #2316, #2318, #2321, #2322, #2327. Examples: #2327 (one registry `.md`) run 49043490262, 16.0 min; #2322 run 49040855509, 16.3 min |

Last PR check green to merged is about 17 to 25 min for code PRs. Every one of those minutes is queue time.

### 1b. `merge_group` run (n=81, all on `ubuntu-latest`)

| Job | p50 | p90 | max | Notes |
|---|---|---|---|---|
| Whole run | 17.2 | 21.4 | 22.9 | Critical path = `build-and-test` |
| `build-and-test` (n=54) | 17.8 | 21.2 | 22.5 | min 14.5 |
| `clippy` | 2.6 | n/a | n/a | Runs in parallel with `build-and-test` |
| `contracts` | 1.7 | n/a | n/a | Runs in parallel |
| `fmt` / `overlay-lua` / `changes` / `gate` | 0.5 / 0.4 / 0.1 / 0.1 | n/a | n/a | n/a |
| Runner pickup wait | 0.1 | n/a | n/a | Capacity is not the problem |

### 1c. `build-and-test` steps, hosted (n=48, p50 min)

| Step | p50 | max |
|---|---|---|
| Live-DB nextest (`tools/test-live-db.sh`) | 5.33 | 6.88 |
| `cargo build --workspace --all-targets` | 3.14 | n/a |
| Build live-DB test binaries (`test-live-db.sh --build-only`) | 2.25 | n/a |
| Workspace `cargo nextest run --profile=ci` | 2.12 | n/a |
| lab-chaos nextest | 1.53 | n/a |
| lab-chaos clippy | 0.83 | n/a |
| lab-chaos check | 0.64 | n/a |
| Generators, container init, schema load, hakari and the rest | about 1.5 combined | n/a |

The protocol-export and status-export steps are newer than most of the window. They are included in the job totals, but this table does not break them out.

Test-thread time from run 49043490262 (`build-and-test`, #2327):

| Tier | Tests | Sum of test time | Note |
|---|---|---|---|
| Workspace (`ci` profile) | 15,336 | 383 s | DB tests self-skip |
| Live-DB (`ci-live-db`) | 10,956 | 1,217 s | 3,119 are `live_db` tests (960 s). The other 7,837 (257 s) **all also ran in the workspace tier** |
| wireclient e2e | 1,303 | 80 s | n/a |

The slowest live-DB tests in that run:
- `jaffa_melee_casts::live_db_jaffa_melee_mix_at_2m_is_staff_melee_only`: 91 s.
- `titan_lifecycle_investigation`: 60 s.
- `sync_cadence_s3`: 49 s.
- 11 `sync_by_attack_class::live_db_investigation_*` tests: 30.4 s each, a fixed wait.
- `cimmeria-identity` `link_grants_are_capped...`: 29 s, plus `intents_are_capped` at 26 s. Both run in **both** tiers.

In total, 27 tests over 10 s account for 790 s of test time.

### 1d. Self-hosted vs hosted, same workflow

| Run | Date | Runner | `build-and-test` | Workspace nextest | Live nextest |
|---|---|---|---|---|---|
| 46034115600 | 11-27 16:30 | self-hosted | 7.8 min | 42.5 s | 68.9 s |
| 46051793762 | 11-27 18:45 | `ubuntu-latest` | 15.6 min | 93.6 s | 132.9 s |
| 46061889439 | 11-27 | `ubuntu-latest` | 15.3 min | n/a | n/a |
| 42569114858 | Nov | self-hosted | 6.8 min | 44.1 s | 57.0 s |
| 41875445431, 41632576854, 41626769028, 41619905446, 41614967067, 41461539659 | Nov | self-hosted | 5.8, 6.0, 6.8, 5.7, 4.6, 4.5 min | n/a | n/a |

Self-hosted merge runs from 11-01 to 11-27 had a `build-and-test` p50 of about 5.8 min (range 4.5 to 7.8, one outlier at 14.2). The median steps were build 1.4, live tier 0.9, live build 0.7 and nextest 0.7 min. Hosted runs from 11-28 to 12-04 had p50 21.1 (max 26.9), with `cargo build` at p50 7.0, which looks like a cold rust-cache. By 12-06 to 12-13, `cargo build` was down to 3.1 once the nightly run on main had saved the cache.

The switch happened when repo variable `CI_LINUX_RUNNER` was set to `hosted` on 2026-11-27 at 16:53Z. Neither the docs nor project memory record why. The self-hosted pools are online and idle.

### 1e. Early merges caused by the per-entry filter

| PR | Own `merge_group` run | Merged at (UTC) | Own run finished | Merged early by | Own result |
|---|---|---|---|---|---|
| #2258 | 47600751899 | 12-06 03:02:41 (with docs #2257) | 03:14:26 | 11.8 min | **failure** (`target_scan_tests::every_crate_is_classified`) |
| #2259 | 47606881161 | 12-06 04:12:49 (with docs #2265) | n/a | 19.1 min | success |
| #2308 | 47927007807 | 12-07 21:58:33 (with docs #2310) | n/a | 8.5 min | success |
| #2309 | 47927258335 | 12-07 21:58:33 | n/a | 6.3 min | success |
| #2321 | n/a | 12-12 23:58:45 (with docs #2326) | n/a | 2.0 min | success |
| #2323 | 49042393448 | 12-12 23:58:45 | n/a | 10.4 min | success |
| #2324 | 49042610359 | 12-12 23:58:45 | n/a | 11.1 min | success |
| #2325 | 49042782184 | 12-12 23:58:45 | n/a | 12.9 min | success |

The mechanism is verifiable from #2326's run log. The queue branch base of `pr-2326` is `pr-2325`'s group head (`9cc9b541`). The filter logged "Only docs and agent config changed; skipping the Rust jobs", and `ci gate` went green, which merged #2321, #2323, #2324 and #2325 at the same instant.

#2258 added the `protocol-model` crate without classifying it in the logging target scan. Its fallout:
- Queue runs 47601313169 (#2259) and 47602560743 and 47604391876 (#2260) failed on the same test.
- Fix #2263 ("classify protocol-model in the target scan (main-red)") landed at 04:09:18.
- Main was red for 66 min.
- About 51 runner-minutes were wasted, and #2259 and #2260 each needed a requeue.

### 1f. Queue failures in the window

There were six, all on 12-06 during the repo-slimming wave, and all `run_attempt=1`, meaning requeued rather than rerun:
- 47586913339 (#2250): `live_db_v2_backlog_matches_the_ledger`.
- 47600751899, 47601313169, 47602560743, 47604391876: `every_crate_is_classified`, the #2258 breakage above.
- 47607185494 (#2262): `logging::unpaired_id_tests::unpaired_id_fields_only_shrink`.

None of them is a demonstrated flake. Each failure costs a full 15 to 22 min run, plus a requeue.

## 2. Bottlenecks ranked by minutes saved per PR

Critical path for a code PR = PR CI (2.6) + `ship.py` poll (up to 0.5) + one `merge_group` run (17.2 to 17.8).

| # | Bottleneck | Saved per code PR | Applies to | Evidence |
|---|---|---|---|---|
| 1 | Hosted runners for `build-and-test` | **about 12 min** (17.8 to about 6) | every code PR | 1d |
| 2 | Serial enqueueing (one PR lands before the next is queued) | **(N-1) x about 18 min per wave**, e.g. 6 PRs: 108 to about 20 min | every multi-PR wave | 175/997 overlapping minutes; group spacing of 16 to 21 min |
| 3 | `build-and-test` is one serial job (only while hosted) | about 6 to 8 min (17.8 to about 10 to 11) | every code PR | 1c: build+nextest about 5.5, live build+run about 7.6, lab-chaos about 3, all in sequence |
| 4 | Registry Markdown triggers the Rust suite | about 16 min per affected PR | 1/3 of docs PRs | 1a |
| 5 | Live-DB tier waste | about 3 to 5 min, combined from three parts below | every code PR | 1c |
| 6 | Failures and requeues | 17+ min per failure, plus main-red time | sporadic (6 in the window) | 1e, 1f |
| 7 | `ship.py` 30 s polling; clippy and fmt run on both the PR and the queue | at most 0.5 min; off the critical path | n/a | `tools/build-lane/ship.py` |

The live-DB tier waste in row 5 breaks down as:
- a 2.25 min recompile;
- a re-run of 7,837 non-DB tests, about 1 min;
- fixed 30 s waits in the investigation tests, about 1 to 2 min.

The bug in Summary item 1 does not appear in this table because it is a safety defect, not a speed cost. It must be fixed before item 2, because enqueueing more PRs at once makes early merges more likely.

## 3. Options, trade-offs and risk

| Option | Gain | Trade-off / risk | Owner? |
|---|---|---|---|
| A. **Cumulative merge-group diff**: in a merge group, classify the diff `merge_group.base_ref...head_sha` (main to group head), which covers every entry ahead, not `base_sha...head_sha` | Closes the early-merge hole. Docs entries behind code entries run the full suite, which is correct | A docs entry queued behind code becomes as slow as a code entry. A cumulative diff can exceed the 300-file cap, which then falls back to the full run (fail-safe) | No (restores the documented intent: "A merge group is judged by its diff against the queue's base") |
| B. **Ruleset grouping ALLGREEN** | Defense in depth: every entry needs its own green run, so nothing merges on a later entry's say-so | A flaky failure ahead cannot be rescued by a green group behind it. Latency for code PRs is roughly the same | **Yes** (ruleset) |
| C. **Linux CI back to the self-hosted pool** (clear `CI_LINUX_RUNNER=hosted`, or route only the heavy jobs) | about 12 min per code PR | Pool upkeep (proxy, cache, disk). Self-hosted runners on a public repo: fork PRs already route to hosted, and `merge_group` runs only queued branches. The 2026-11-27 reason is unrecorded and must be known first | **Yes** |
| D. **GitHub larger runners** (paid, 8 to 16 cores) | Likely 6 to 10 min | Money. Cache behaviour stays hosted-style | **Yes** |
| E. **Split `build-and-test`** into parallel hosted jobs: build+nextest; live-DB (own build plus tier); lab-chaos. `ci gate` needs all three. A further step is a nextest archive with `--partition` shards | 6 to 8 min while hosted | More runner minutes (free on a public repo). Three cache restores. `test.yml` is already 705 lines, so this needs a composite setup action. Gains are smaller once on self-hosted | No |
| F. **Live tier runs DB tests only** (`-E 'test(~live_db)'` in CI) | about 1 min | Non-DB tests in live crates then run only under workspace feature unification, which is the same code but a different feature set. The `every_live_db_test_is_in_the_live_db_group` guard keeps DB tests named | No |
| G. **Remove the 2.25 min live-DB recompile**: unify features between `--workspace --all-targets` and `-p <crates> --lib`, or build the live binaries in the first build, or use a nextest archive | about 2 min | Needs investigation first (fingerprint logs) | No |
| H. **Shorten the 30 s investigation waits** (paused tokio clock), or move `*_investigation_*` tests to the nightly run | 1 to 2 min | Moving tests to nightly lowers merge-time coverage. These tests belong to the NPC campaign | **Yes** for moving to nightly; no for paused-clock fixes |
| I. **Registry Markdown runs `contracts` only** (the npc-roster tests in `contracts` already check the real registry against the seeds) | about 16 min per affected docs PR | The classifier grows a third class. It must stay fail-safe | No (decided below) |
| J. **Wave enqueue**: queue every ready PR of a wave, then wait once (`ship merge --no-wait` exists; add a `merge-wave` wrapper) | (N-1) x 18 min per wave | A failing entry evicts it and rebuilds everything behind it, which costs one extra run. Unsafe until A (or B) lands | **Yes** (merge practice) |
| K. Keep fmt/clippy on PRs | n/a | Cheap early feedback (2.6 min); not on the queue critical path | n/a |
| L. Heavy suite only in the queue | Already the case | n/a | n/a |
| M. Batch size / `min_entries_to_merge_wait_minutes` | Little while usage is serial | Only matters after J | Later |

## 4. What must not be weakened

- `ci gate` stays the required check. It stays fail-closed when `changes` fails, and fail-safe: any doubt about the file list (API error, empty list, cap) runs everything.
- The full Rust suite runs on the exact code being merged, which is the cumulative group head. That is what option A restores.
- The live-DB tier, wireclient e2e, the lab-chaos feature tier and the generated-doc `--check` all stay in the merge path.
- Merge needs green CI. No `--admin` merges around the queue, and no `continue-on-error`.
- The main-red issue mechanism, the nightly run and `ship.py`'s main-red block on code merges all stay.
- Caches are saved only from main, by the nightly run.
- Fork and Dependabot PRs stay on hosted runners. Release builds stay hosted.
- `cancel-in-progress` stays off for `merge_group`.

## 5. Recommended first slice

Rules for every packet below:
- `Host: windows`.
- One worktree per packet; one PR per packet.
- No cargo except through `pwsh tools/build-lane/lane.ps1`.
- PyYAML 6.0.3 for the workflow policy tests.
- `docs/**/*.md` is CRLF.
- File caps are 500 soft and 700 hard. `.github/workflows/test.yml` is already at 705 lines and `tools/build-lane/test_ship.py` at 698, so new logic and tests go in new files.

### Wave 1: safety first, then cheap wins

Merge order: CI-01, CI-03, CI-02, CI-04.

| Packet | Scope | Files | Measurable acceptance |
|---|---|---|---|
| **CI-01** Cumulative merge-group classification | Move the filter logic out of the `changes` step into `classify_changes.py`. It needs a pure `classify(files) -> {code, py_only}` and a CLI that fetches the list: PR files for `pull_request`; `compare/<base_ref>...<head_sha>` for `merge_group`. The step calls the script and logs the base used, the file count and the decision | `.github/workflows/test.yml` (changes job), new `tools/ci-runners/classify_changes.py`, new `tools/ci-runners/test_classify_changes.py`, `tools/ci-runners/test_workflow_policy.py` | (1) `python -m unittest discover -s tools/ci-runners -p "test_*.py"` passes. (2) A policy test fails if the `merge_group` path uses `base_sha` again. (3) Table tests cover today's rules: `.md`, `.claude/`, doc images, `docs/protocol/`, the weapon-audit doc, `tools/token-profile/`, the registry, plus cap and empty-list fallback to code. (4) `test.yml` is under 700 lines. (5) After merge, the next docs entry queued behind a code entry logs `code=true` |
| **CI-03** Live tier runs DB tests only in CI | Add a `--db-only` flag to `tools/test-live-db.sh` that appends `-E 'test(~live_db)'`. CI passes the flag; local default unchanged | `tools/test-live-db.sh`, `.github/workflows/test.yml` (one step), `TESTING.md` (live-DB section) | The live-tier `Starting N tests` in CI drops from about 10,956 to about 3,100. The live nextest step p50 drops by at least 45 s over 5 queue runs. The guard `every_live_db_test_is_in_the_live_db_group` still passes |
| **CI-02** Registry Markdown runs `contracts` only | `classify` returns `py_only` when every non-docs path matches `^docs/analysis/npc-combat-master/(registry/\|completion-matrix-)`. `contracts` runs on `code \|\| py_only`; fmt, clippy and `build-and-test` skip | `tools/ci-runners/classify_changes.py`, its test file, `.github/workflows/test.yml` (`contracts` `if:`) | (1) Table tests: registry-only gives `py_only`; registry plus `.rs` gives code. (2) A registry-only queue run finishes in under 3 min with the npc-roster tests run |
| **CI-04** Find and remove the live-DB recompile | Capture cargo fingerprint reasons for `test-live-db.sh --build-only` after a workspace build. Fix by feature unification (workspace-hack), or by building the live binaries in the first build. Write a worknote if no one-file fix exists | `tools/test-live-db.sh`, possibly `.github/workflows/test.yml`, `crates/workspace-hack` or `.config/hakari.toml`, plus a worknote | The "Build live-DB test binaries" step is under 30 s in CI (from 2.25 min). If not met, the worknote names the dirty units and the reason |

### Wave 2: after the owner decisions

| Packet | Depends on | Scope / acceptance |
|---|---|---|
| CI-05 Self-hosted return | D-CI2 | A variable change plus a runbook line in `tools/ci-runners/README.md`. Acceptance: `build-and-test` p50 at or under 8 min over 10 queue runs |
| CI-06 Split `build-and-test` | Only if D-CI2 keeps hosted | New `.github/actions/rust-setup/action.yml` plus three jobs; `gate` needs all of them. Acceptance: queue run p50 at or under 11 min; `ci gate` fails if any one fails (policy test) |
| CI-07 `ship merge-wave` | CI-01 merged, D-CI1, D-CI4 | New `tools/build-lane/ship_wave.py` plus `test_ship_wave.py`. It waits for each PR's gating checks in parallel, enqueues each as it goes green, then waits until all have landed, and reports evictions. Acceptance: tests with a stubbed `gh`; a 4-PR wave lands in under 25 min |
| CI-08 Investigation-test waits | D-CI5 | Paused-clock rewrite of the `sync_by_attack_class` and similar 30 s waits, or moving them to nightly. Acceptance: no live-DB test over 30 s; sum of tests over 10 s at or under 200 s |
| CI-09 Docs close-out | Last | `docs/agents/pre-pr-checks.md` § Merge queue, `docs/architecture/build-system.md` §13: cumulative classification, the new baseline numbers |

Interim mitigation until CI-01 merges, with no code change: do not enqueue a docs-only PR while a code PR is in the queue.

### Decided here

- **D-CI-A (decided):** registry Markdown is `py_only`. Only `tools/npc-roster` reads those files, and its `contracts` tests check the real registry. No Rust test reads them (checked with grep on `origin/main`).
- **D-CI-B (decided):** CI-01 ships before any change that raises queue concurrency.

### BlockedDecision (owner)

- **D-CI1:** switch ruleset 'main: merge queue' grouping from HEADGREEN to ALLGREEN, as defense in depth on top of CI-01. **Decided yes by the owner on 2026-12-12**; a human admin applies it ([step D-CI1](work-packets.md#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet)).
- **D-CI2:** return Linux CI to the self-hosted pool, all jobs or only `build-and-test`/`clippy` in `merge_group`. First record why `CI_LINUX_RUNNER=hosted` was set on 2026-11-27.
- **D-CI3:** if D-CI2 is no, pay for GitHub larger runners, or accept the CI-06 split on standard hosted runners.
- **D-CI4:** make wave enqueue (queue all ready PRs of a wave together) the standard merge practice for the orchestrator.
- **D-CI5:** for the NPC investigation live-DB tests, either rewrite them with a paused clock, keeping them at merge time, or move them to the nightly run.

## Method

The data came from:
- `gh run list --workflow test.yml --event merge_group|pull_request`;
- `gh run view --json jobs` with per-step timings;
- `gh pr view --json mergedAt,files`;
- job logs (nextest `Summary` and `PASS` lines);
- the ruleset and repo variables read with `gh api`.

Percentiles are over successful runs unless noted. Early-merge rows compare each PR's `mergedAt` with the `updated_at` of its own `merge_group` run.
