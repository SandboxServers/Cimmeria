# CI review: PR and merge-queue time (2026-12-13)

Status: wave 1 approved by the owner on 2026-12-12 (CI-01 to CI-04, and D-CI1 = yes). CI-01 to CI-04 are merged (CI-01 #2333, CI-02 #2337, CI-03 #2332, CI-04 #2336) and D-CI1 is applied; the timing effect of CI-01 to CI-04 is **not measured yet**. The analysis below was written before those changes, so its "Summary" and tables describe the pre-wave state. Packets: [work-packets.md](work-packets.md); resume card: [RESUME.md](RESUME.md); ledger: [§ Campaign ledger](#campaign-ledger). The analysis below changed nothing: no workflow, ruleset, runner or variable was touched while writing it. Measurements come from read-only `gh` calls against `origin/main` at `f6a8972b6` (2026-12-13). Note that the local main checkout was stale (2026-10-24) at the time of writing, so every file reference below is to `origin/main`.

Update (2026-12-12, later): CI-10 merged as #2339. The owner asked whether the long-running tests can run only when a change affects them, or nightly, off the hot path. [§6](#6-hot-path-test-selection-owner-question-2026-12-12) answered from measured data and recommended parallel gating jobs.

Update (2026-12-13): CI-11 merged as #2346. The owner first ruled D-CI5 = nightly only, then **reversed it the same day after comparing the numbers** (§6.4 against §7). Rulings now:
- D-CI5: **parallel gating jobs**, §6's recommendation (option 5). The 24 listed slow live-DB tests move to a new `live-db-slow` job and the three lab-chaos steps to a new `lab-chaos` job. Both run beside `build-and-test` in every code queue run and gate the merge through `ci gate`, as `build-and-test` does. No coverage loss: every test still runs on every code merge. Target: about 9 to 10 min per code queue run, from about 14.5.
- D-CI2: stay on GitHub-hosted runners (unchanged, final).

Wave 3 is again CI-12, CI-13, CI-15, CI-14 and CI-16, shipped as one PR from `ci-review/wave3` ([§6.5](#65-what-wave-3-changes-and-what-it-does-not)). After it merges, CI-22 records per-job timings with runner types and checks the target. The nightly-only design (impact rule, suspect list; CI-18 to CI-21) is parked as later, optional ([§7](#7-later-optional-impact-selection-and-nightly-only-tiers)). One owner decision is open: D-CI4 (wave enqueue). D-CI3 stays parked until CI-22's numbers; D-CI6 is moot with the nightly-only plan.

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

Queue speedups (owner-approved 2026-12-21): [queue-latency.md](queue-latency.md) has the measured findings, and [queue-speedups-packets.md](queue-speedups-packets.md) slices them into packets CI-23 to CI-31.

## Campaign ledger

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done / Dropped / Parked. Waves 1 and 1C shipped one PR per packet; wave 3 ships as one integration PR (D-CI-M). Every PR goes through the merge queue with green CI. No packet weakens a required check.

### Packets

| Packet | Stage | Branch / worktree | Depends on | Status | Proof |
|---|---|---|---|---|---|
| CI-01 Classify merge groups against main, in `tools/ci-runners/classify_changes.py`; `test.yml` under 700 lines | 1A | `ci-review/ci-01-cumulative-classify` / `ci-01` | none | Done (merged, #2333) | unit and policy tests (revert proof); queue run logs `compare/main...` (queue-run evidence not recorded here yet) |
| CI-03 Live-DB tier runs only `live_db` tests in CI (`--db-only`) | 1A | `ci-review/ci-03-live-db-only` / `ci-03` | none | Done (merged, #2332); timing not measured | dry-run tests in CI; live tier about 10,956 to about 3,100 tests |
| CI-02 NPC registry Markdown runs only the Python contracts (`py_only`) | 1B | `ci-review/ci-02-registry-py-only` / `ci-02` | CI-01 merged | Done (merged, #2337); timing not measured | unit and policy tests; next registry-only queue run under 3 min |
| CI-04 Live-DB tier reuses the workspace build (`--workspace-build`) | 1B | `ci-review/ci-04-live-reuse-build` / `ci-04` | CI-03 merged | Done (merged, #2336); timing not measured | dry-run tests in CI; live build step 2.25 min to under 30 s |
| D-CI1 step: ruleset grouping HEADGREEN to ALLGREEN | any time, queue empty | human (repo admin) | none | Done (applied 2026-12-12) | `gh api` read shows `ALLGREEN` |
| CI-10 Docs for ALLGREEN grouping | 1B | `ci-review/ci-10-allgreen-docs` / `ci-10` | D-CI1 applied | Done (merged, #2339) | `gh api` read; docs only |
| CI-11 Roster-input PRs run `contracts` on PR pushes (`contracts` output) | 1C | `ci-review/ci-11-roster-check-on-pr` / `ci-11` | none | Done (merged, #2346) | unit and policy tests |
| CI-12 Coverage jobs move to `coverage.yml` (frees about 178 lines of `test.yml`) | 3A | `ci-review/ci-12-coverage-workflow` / `ci-12`, into `ci-review/wave3` | none | Ready | policy tests; the wave PR's `coverage`-labelled run |
| CI-13 Slow live-DB list plus `test-live-db.sh --skip-slow` and `--slow-only` (one list builds both filters) | 3A | `ci-review/ci-13-slow-list` / `ci-13`, into `ci-review/wave3` | none | Ready | list guards; dry-run tests in CI pin the complement |
| CI-15 Parallel gating job `lab-chaos`: the three lab-chaos steps leave `build-and-test` | 3B | `ci-review/ci-15-lab-chaos-job` / `ci-15`, into `ci-review/wave3` | CI-12 in `wave3` | BlockedDependency | policy tests (revert proof: drop it from `gate.needs`); the wave PR's queue run |
| CI-14 Parallel gating job `live-db-slow`; `build-and-test` passes `--skip-slow` | 3C | `ci-review/ci-14-live-db-slow-job` / `ci-14`, into `ci-review/wave3` | CI-13 and CI-15 in `wave3` | BlockedDependency | policy tests; the wave PR's queue run shows both live-DB JUnits |
| CI-16 Slow-list drift report: unlisted slow tests, listed fast tests | 3D | `ci-review/ci-16-slow-report` / `ci-16`, into `ci-review/wave3` | CI-14 in `wave3` | BlockedDependency | unit tests on JUnit fixtures |
| CI-22 Per-job timings of the merged layout, with runner types, against the target (`job_timings.py`, `wave3-timings.md`) | after the wave PR merges | `ci-review/ci-22-wave3-timings` / `ci-22`, from `origin/main`; its own PR | wave PR merged; 5 or more code queue runs after it | BlockedDependency | unit tests on a jobs fixture; the recorded table |
| CI-18 to CI-21, and a nightly flavour of CI-16 (nightly-only slow tiers) | n/a | n/a | n/a | Parked (later, optional; §7) | n/a |
| CI-17 Post-merge slow run on `main` | n/a | n/a | n/a | Dropped (every test gates every code merge again) | n/a |
| CI-05 Self-hosted return | 2 | n/a | n/a | Dropped (D-CI2 = no) | n/a |
| CI-06 Full split of `build-and-test` (nextest archive or `--partition` shards) | 2 | n/a | D-CI3 | BlockedDecision (parked; re-measure with CI-22) | see §5 wave 2 |
| CI-07 `ship merge-wave` | 2 | n/a | CI-01 merged, D-CI4 (D-CI1 done) | BlockedDecision | see §5 wave 2 |
| CI-08 Paused-clock rewrite of the investigation tests | 2 | n/a | the NPC campaign's call | BlockedDecision (optional; shortens `live-db-slow`) | see §5 wave 2 |
| CI-09 Docs close-out | last | n/a | wave 3 merged and CI-22 recorded | BlockedDependency | see §5 wave 2 |
| CI-23 Commit the queue-latency findings and the CI-23..31 packets to the ledger | 0 | `ci-review/ci-23-queue-ledger` / `ci-23` | none | Ready | docs only; markdownlint, `git diff --check`, CRLF |
| CI-24 Queue a wave at once and hold docs PRs behind code (D-CI4, D-CI-V) | 0 | `ci-review/ci-24-wave-enqueue` / `ci-24` | none | Ready | docs only; queue-process checks |
| CI-25 Factory-only changes skip the Rust jobs (D-CI-T) | 1 | `ci-review/ci-25-factory-only` / `ci-25` | CI-23 merged | Ready | classifier unit tests and policy tests |
| CI-26 Save the buildkit, Trivy and spec-lint caches from main only (D-CI-U a, b) | 1 | `ci-review/ci-26-main-only-caches` / `ci-26` | CI-23 merged | Ready | policy tests |
| CI-27 Refresh the gating caches daily before the nightly (D-CI-U d) | 1 | `ci-review/ci-27-cache-refresh` / `ci-27` | CI-23 merged | Ready | unit tests on `cache_refresh.py`; policy tests |
| CI-28 Cap the launcher dry-run caches (D-CI9) | 1 | `ci-review/ci-28-launcher-cache-cap` / `ci-28` | CI-23 merged | Ready | policy tests |
| CI-29 Dependabot PRs run the full suite on the PR (D-CI8, part 1) | 1 | `ci-review/ci-29-dependabot-full` / `ci-29` | CI-23 merged | Ready | policy tests |
| CI-30 Regenerate the workspace-hack on Dependabot cargo PRs (D-CI8, part 2) | 1 | `ci-review/ci-30-dependabot-hakari` / `ci-30` | CI-23 merged | Ready | unit tests on `hakari_patch.py`; policy tests |
| CI-31 Measure the speedups and close out | 2 | `ci-review/ci-31-queue-results` / `ci-31` | wave 1 merged, two nightlies, one Dependabot cargo PR | BlockedDependency | recorded measurements |

Merge order as it happened: CI-01 and CI-03 (same queue group), CI-04, CI-02, CI-10, then CI-11. Stage 1B worktrees are created from `origin/main` after their base merges, so no PR is stacked.

Wave 3 ships as **one PR** from the integration branch `ci-review/wave3`, cut from a fresh `origin/main` (CI-11 has merged). Packets merge into it in this order: CI-12 and CI-13 (stage 3A, in parallel), CI-15 (3B, starts once CI-12 is in), CI-14 (3C, after CI-13 and CI-15), CI-16 (3D). CI-14 waits for CI-15 because both edit the `needs:` lines of `gate` and `nightly-report` and the same doc sentences. The PR carries the `full-ci` and `coverage` labels, so its own PR run exercises `coverage.yml` and both new jobs before the queue does; its queue run is the proof of record (D-CI-M). CI-22 runs after the merge, once 5 code queue runs exist, and ships its own small PR.

### Decisions

| ID | Decision | Status | Reason |
|---|---|---|---|
| D-CI1 | Merge queue grouping HEADGREEN to ALLGREEN | **Decided: yes** (owner, 2026-12-12). Applied by an admin on 2026-12-12 (ruleset 24891672; the previous state was saved), [step D-CI1](work-packets.md#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet) | Defense in depth on top of CI-01: no PR lands on a later entry's run |
| D-CI2 | Return Linux CI to the self-hosted pool (all jobs, or only the heavy `merge_group` jobs) | **Decided: no** (owner, 2026-12-13, final). Linux CI stays on GitHub-hosted runners; CI-05 is dropped | The owner's call. Every estimate in §6.4 is for hosted runners |
| D-CI3 | Pay for GitHub larger runners (8 to 16 cores) for `build-and-test`, yes or no | **Not approved** (owner, 2026-12-21). No packet changes a `runs-on` label. CI-06 stays parked | Money against minutes. Wave 3 changes the job's shape, so measure first |
| D-CI4 | Wave enqueue as the orchestrator's standard merge practice | Approved (owner, 2026-12-21; process only, no ruleset change) | (N-1) x the queue run per wave; safe only after CI-01 and D-CI1 (both done) |
| D-CI5 | Where the 24 live-DB tests that take 12 s or more run (22 NPC-AI `debug_area_combat` tests and 2 cell-content chain replays; 736 s of test time, §6.1), and with them the lab-chaos build | **Decided: parallel gating jobs** (owner, 2026-12-13). The owner first ruled nightly only, then reversed it the same day after comparing §6.4 with §7. Packets CI-13, CI-15, CI-14 | Takes the slow tests and lab-chaos off the critical path and keeps every test in the merge path: about 5 to 6 min off every code queue run (target 9 to 10 min, from about 14.5), for about 13 more runner-minutes per code queue run on hosted runners. No window in which `main` can go red in a skipped tier |
| D-CI6 | Let a red nightly open a revert PR for its single suspect automatically (needs a new write secret) | Moot (2026-12-13): it belonged to the nightly-only plan, now parked (§7). Re-open only if §7 is revived | The architect recommended no: a new write credential in CI for a revert that is minutes faster |
| D-CI-A | Registry Markdown is `py_only` | Decided (architect) | Only `tools/npc-roster` reads it, and its `contracts` tests check the real registry |
| D-CI-B | CI-01 ships before any change that raises queue concurrency | Decided (architect) | More PRs in the queue at once make early merges likelier |
| D-CI-C | Wave 1 ships one PR per packet, in two stages (1A: CI-01, CI-03; 1B: CI-02, CI-04, CI-10) | Decided (architect) | CI-01 must land alone and early; each PR's own queue run is its proof; staging avoids stacked PRs on shared files |
| D-CI-D | A `py_only` change runs `contracts` on PR pushes too, not only with `full` | Decided (architect) | It is the only check that reads those files, and it takes about 1.7 min |
| D-CI-E | CI-04 reuses the workspace build through `--workspace $WORKSPACE_EXCLUDES` plus a nextest filterset, instead of investigating fingerprints first | Decided (architect) | The workspace nextest step already recompiles nothing with that selection; the crate list stays explicit (#615); a miss is measured in the PR's queue run and goes to a ruling |
| D-CI-F | The new `test-live-db.sh` flags are bash and CI only; `test-live-db.ps1` and the local lane are unchanged | Decided (architect) | The local default (every lib test of the live crates) stays the stronger check |
| D-CI-G | No affected-crate selection for nextest now | Decided (architect), 2026-12-12 | §6.2: it would save about 1.5 min on 27 of 46 code PRs. The build stays at about 43 of 58 crates, and the live tier barely shrinks. Meanwhile about 35 crates' tests read files outside their crate, and workspace scanners exist that a dependency graph cannot see. Revisit only if `cimmeria-cell` is split |
| D-CI-H | The live-DB tier is not gated on DB paths | Decided (architect), 2026-12-12 | §6.2: only 1 of 46 code PRs (#2263) would have skipped it. Every other code PR touched the live crates' dependency closure or failed closed |
| D-CI-I | Binding rule for any future selection (paths or crates): it fails closed to the full suite for any path it does not recognise | Decided (architect), 2026-12-12 | §6.3 lists the paths. This is the #2258 lesson in rule form |
| D-CI-J | Slow tests leave the critical path, not the merge path: parallel gating jobs (CI-14, CI-15) | **Decided** (architect, 2026-12-12); confirmed by the owner's D-CI5 (2026-12-13) | Moving them off the merge path (nightly or post-merge) saves runner-minutes, not wall-clock time, and opens a window in which `main` can go red (§6) |
| D-CI-K | The slow set is an explicit list of full test names (`tools/ci-runners/slow-live-db-tests.txt`) with a 12 s threshold measured in a hosted queue run, not a name pattern | Decided (architect), 2026-12-12: the list `live-db-slow` runs and `build-and-test` skips | An exact list cannot move a test by accident. `--skip-slow` and `--slow-only` build complementary filters from it, so every live-DB test runs in exactly one job. A renamed test stops matching and runs in `build-and-test` again, which is the safe direction, and the CI-13 guard fails `contracts` until the list is fixed. CI-16 reports drift |
| D-CI-L | Free `test.yml` lines by moving the nightly coverage jobs to `coverage.yml` (CI-12), not with a composite setup action | Decided (architect), 2026-12-12; re-counted 2026-12-13 | `test.yml` is 685 lines on `origin/main` (`0ac8910bf`; the earlier 672 skipped blank lines), the hard cap is 700, and wave 3 adds about 90 (CI-14 about 55, CI-15 about 25 net, CI-16 about 8). CI-12 removes about 178, so the file ends near 600. The coverage jobs gate nothing, and `nightly-report` does not need them; the move is mechanical |
| D-CI-M | Wave 3 ships as one integration-branch PR: five packets in four stages. CI-22 follows on its own PR | Decided (architect), 2026-12-12; amended 2026-12-13 | Four packets edit `test.yml`. One queue run proves the whole layout, instead of five 15-minute runs. CI-22 needs runs of the merged layout, so it cannot be in the wave |
| D-CI-N to D-CI-Q | The nightly-only design: the impact rule, lab-chaos under it, the suspect list, the existing nightly as the backstop | Parked (2026-12-13): later, optional (§7) | The owner chose parallel gating jobs. §7 keeps the design and its measurements |
| D-CI-R | The two new jobs restore `build-and-test`'s Rust cache (`shared-key: build`) and never save one (`save-if: false`) | Decided (architect), 2026-12-13 | No new cache entry against the 10 GB repo budget (build-system §12), and no new job can overwrite `build`. If CI-22 shows a new job on the critical path because it compiles too much, its own main-saved key is the first follow-up lever |
| D-CI-S | CI-22 measures the merged layout from the jobs API: per-job and per-step minutes, runner labels and runner group, over 5 to 10 code queue runs | Decided (architect), 2026-12-13 | Acceptance: queue-run p50 at or under 10 min (11 is the limit), the `build-and-test` live nextest step at or under 2.2 min, and neither new job longer than `build-and-test` at p50. A miss goes to an architect ruling, not a revert |
| D-CI-T | Factory-only changes skip the Rust jobs; the `factory` and `contracts` jobs still run | Approved (owner, 2026-12-21) | Packet CI-25 |
| D-CI-U | The buildkit, spec-lint and Trivy caches are saved from `main` only; a scheduled refresh lets the nightly write fresh `build` and `clippy` caches every day | Approved (owner, 2026-12-21) | Packets CI-26, CI-27 |
| D-CI-V | Docs-only PRs are queued after the code PRs in flight have landed, batched together | Accepted (architect decision in queue-latency.md; the owner may veto) | Packet CI-24 |
| D-CI7 | The admin bypass stays on ruleset 24891672. No packet touches it | **Not approved** (owner, 2026-12-21) | none |
| D-CI8 | Dependabot PRs run the full suite on the PR, and cargo bumps get a hakari regen commit before they can enter the queue | Approved (owner, 2026-12-21; workflow and dependabot config only) | Packets CI-29, CI-30 |
| D-CI9 | The launcher dry-run caches stop caching `target/`, which takes the launcher families from 3.73 GB to about 2 GB or less | Approved (owner, 2026-12-21; the build time it costs is accepted) | Packet CI-28 |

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
| lab-chaos nextest (first recorded here as "wireclient e2e"; corrected in §6.1) | 1,303 | 80 s | n/a |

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
| CI-05 Self-hosted return | Dropped: D-CI2 = no (2026-12-13) | Was: a variable change plus a runbook line in `tools/ci-runners/README.md` |
| CI-06 Further split of `build-and-test` | Only if D-CI2 keeps hosted, D-CI3, and after CI-22 | Re-sliced 2026-12-13: wave 3 moves the slow tests and lab-chaos into parallel gating jobs. What is left: a nextest archive or `--partition` shards of the workspace pass, plus a shared `.github/actions/rust-setup/action.yml` if `test.yml` nears its cap again. Re-measure with CI-22 before slicing |
| CI-07 `ship merge-wave` | CI-01 merged, D-CI1, D-CI4 | New `tools/build-lane/ship_wave.py` plus `test_ship_wave.py`. It waits for each PR's gating checks in parallel, enqueues each as it goes green, then waits until all have landed, and reports evictions. Acceptance: tests with a stubbed `gh`; a 4-PR wave lands in under 25 min |
| CI-08 Investigation-test waits | the NPC campaign's call (optional) | Paused-clock rewrite of the `sync_by_attack_class` and similar 30 s waits, by the NPC campaign (the tests pin its investigation output). A rewritten test that drops under 12 s leaves `slow-live-db-tests.txt` in the same PR and runs in `build-and-test` again, which shortens `live-db-slow`. Acceptance: no live-DB test over 30 s; sum of tests over 10 s at or under 200 s |
| CI-09 Docs close-out | Last: wave 3 merged and CI-22 recorded | `docs/agents/pre-pr-checks.md` § Merge queue, `docs/architecture/build-system.md` §13: cumulative classification, ALLGREEN, the parallel gating jobs (wave 3; the packets document their own parts), and the new baseline numbers from CI-22. Also the status-doc lines, once |

Interim mitigation until CI-01 merges, with no code change: do not enqueue a docs-only PR while a code PR is in the queue.

### Decided here

- **D-CI-A (decided):** registry Markdown is `py_only`. Only `tools/npc-roster` reads those files, and its `contracts` tests check the real registry. No Rust test reads them (checked with grep on `origin/main`).
- **D-CI-B (decided):** CI-01 ships before any change that raises queue concurrency.

### BlockedDecision (owner)

- **D-CI1:** switch ruleset 'main: merge queue' grouping from HEADGREEN to ALLGREEN, as defense in depth on top of CI-01. **Decided yes by the owner on 2026-12-12**; a human admin applies it ([step D-CI1](work-packets.md#step-d-ci1-merge-queue-grouping-allgreen-human-not-a-packet)).
- **D-CI2:** return Linux CI to the self-hosted pool. **Decided no by the owner on 2026-12-13.**
- **D-CI3:** pay for GitHub larger runners, yes or no. Parked until wave 3 is measured.
- **D-CI4:** make wave enqueue (queue all ready PRs of a wave together) the standard merge practice for the orchestrator. Still open.
- **D-CI5:** the 24 slow live-DB tests and the lab-chaos build. **Decided by the owner on 2026-12-13: parallel gating jobs** (first ruled nightly only, reversed the same day). See §6.5.
- **D-CI6:** an automatic revert PR on a red nightly. Moot: it belonged to the nightly-only plan, parked in §7.

## 6. Hot-path test selection (owner question, 2026-12-12)

> **Plan of record again (2026-12-13).** The owner first ruled D-CI5 = nightly only, then reversed it the same day in favour of this section's recommendation (option 5, parallel gating jobs). Wave 3 is CI-12 to CI-16, then CI-22 measures the result (§6.5). The nightly-only design is parked in [§7](#7-later-optional-impact-selection-and-nightly-only-tiers).

The owner asked: "Can we only run those super long running tests when we change something that impacts them, or on nightly CI, and take them out of the hot path?"

**Answer.** Yes, they can come off the hot path, but selecting by impact does not pay off in this repo, and moving them to nightly buys no speed that a parallel job does not also buy:
- Almost every code PR affects the slow tests: 45 of 46 recent code PRs touched the slow tests' dependency closure or failed closed.
- Running the slow tests in a parallel gating job takes them off the critical path while keeping them in the merge path.
- Moving them off the merge path (nightly or post-merge) saves runner-minutes, not wall-clock time, and opens a window in which `main` can go red.

Recommendation: wave 3 (CI-12 to CI-16). It takes a code PR's queue run from about 14.5 to 17 min to about 9 to 10 min on hosted runners, with no coverage loss and no new skip path in the classifier.

### 6.1 Where the queue minutes go now (measured, after CI-03 and CI-04)

Source: CI-04's own queue run 49051666020 (2026-12-13 01:32Z, `ubuntu-latest`), checked against runs 49051236809 and 49049997879. The data came from read-only `gh run view` calls and the nextest lines of the job logs (ANSI codes stripped). Nothing was built.

| Job / step | Minutes | Notes |
|---|---|---|
| `build-and-test`, whole job | 14.52 | The critical path. The brief's 16m58s p50 includes runs from before CI-04 |
| `cargo build --workspace --all-targets` | 3.07 | Workspace members rebuild every run; rust-cache holds third-party crates only |
| Workspace `cargo nextest run --profile=ci` | 2.12 | 15,346 tests, summary 126.4 s. Throughput-bound: 503 s of test time on 4 vCPUs |
| Live-DB build step (`--build-only --workspace-build`) | under 0.15 | CI-04 works (2.02 before) |
| Live-DB nextest (`--db-only --workspace-build`) | 4.45 | 3,119 tests (7,850 skipped), summary 265.0 s, 1,056 s of test time over 8 DB slots |
| lab-chaos clippy, nextest, check | 0.82 + 1.57 + 0.65 = 3.04 | Serial at the end of the job. Nextest runs 1,303 tests in 29 s; the rest is compiling with `--features lab-chaos`. Earlier docs called this tier "wireclient e2e"; it is lab-chaos |
| Generators, schema load, hakari, exports, uploads | about 1.9 | n/a |
| `clippy` / `contracts` / `fmt` / `overlay-lua` (parallel) | 2.90 / 1.65 / 0.55 / 0.47 | Off the critical path |

Test time by tier: workspace 503 s, live 1,056 s, lab-chaos 112 s. In the live tier, 25 tests of 10 s or more take 746 s, which is 71% of the tier. By crate, `cimmeria-cell` takes 721 s of the tier across 243 tests and `cimmeria-cell-content` 170 s.

The slowest tests, with their CI times. The 24 tests at 12 s or more (13 rows here) are the proposed slow list (D-CI-K):

| Test (crate `cimmeria-cell` unless noted; prefix `cell::service::tests::npc_ai::debug_area_combat::`) | s |
|---|---|
| `corrective::jaffa_melee_casts::live_db::live_db_jaffa_melee_mix_at_2m_is_staff_melee_only` | 91.5 |
| `creatures::titan_lifecycle_investigation::live_db::live_db_titan_lifecycle_rows_at_8_20_40m` | 60.2 |
| `corrective::sync_cadence::live_db::live_db_sync_cadence_s3_reaction_waits_for_the_ai_cycle` | 48.8 |
| `corrective::bull_jaffa_sends::live_db::live_db_bull_jaffa_attack_send_trace` | 30.7 |
| `corrective::sync_by_attack_class::live_db::live_db_investigation_sync_by_attack_class_*` (11 tests: 221, 559, 559_on_1395, 584, 584_on_34, 710, 710_on_34, 983_on_71, 1216_on_1396, 1433, 3510) | 30.4 each |
| `corrective::sync_cadence::live_db::live_db_sync_cadence_s1_jaffa_2m_and_15m_attack_precedes_turn` | 24.4 |
| `cimmeria-cell-content`: `cell::content::chain_replay_tests::live_db_beta_e1::cross_race::transitions::transitions_keep_login_binds_consistent` | 24.3 |
| `corrective::jaffa_melee_casts::live_db::` `_at_15m_launch_only_584`, `_at_2m_waits_for_710`, `_step_in_switches_to_710_without_stale_584` (3 tests) | 20.4 each |
| `reference::pru_melee_investigation::live_db_investigation_pru_melee_casts` | 20.3 |
| `roster::twilla_after_death::live_db_twilla_upper_half_gets_no_facing_after_death` | 14.2 |
| `cimmeria-cell-content`: `...cross_race::race_negatives::no_race_state_moves_another_race` | 13.2 |
| `corrective::sync_cadence::live_db::live_db_sync_cadence_s1_nid_8m_attack_precedes_turn_by_one_pass` | 12.2 |
| Below the threshold: `cimmeria-identity` `repo::refresh::bound_tests_live_db::live_db_issue_bound_waits_for_an_unlink_in_flight` | 10.3 |
| Workspace tier, not live: `cimmeria-identity` `link_grants_are_capped_and_the_oldest_goes_first` 32.8, `intents_are_capped` 31.4; `cimmeria-cell` `debug_area::isolation::walking_the_gallery_pulls_nothing` 19.3 | n/a |

The investigation tests are slow by construction. For example, `sync_by_attack_class` mirrors the message loop and sleeps 100 ms per pass for about 300 passes. The workspace-tier outliers are not worth a tier: that step is throughput-bound, so dropping all three saves about 20 s.

### 6.2 The four options the owner named, tested on 120 merged PRs

Method: the 120 most recent merged PRs (`gh pr view --json files`) were run through CI-01's `classify()` rules. For each code PR, every file was mapped to its workspace member with `tools/crate-graph/direction.py`'s `workspace_graph()` (64 members, 315 internal edges, 58 built in CI). Any path outside a member's `src/`, `tests/`, `benches/` or `examples/` failed closed to the full suite. Nightly test times come from the run in §6.1. Results:
- 74 PRs were docs-only or registry `py_only`; they already skip the Rust jobs.
- 19 code PRs failed closed: `db/resources` 7, `.github` 5, other `docs` 2, `db/database.sql` 2, `.gitattributes` 2, `.codex` 1.
- 27 code PRs touched only crate sources, mostly `cimmeria-cell` and `cimmeria-cell-combat`.

**Option 1: affected-crate selection for nextest** (changed crates plus their reverse dependencies, plus a set that always runs).
- Always-run set, needed because these crates scan or read other crates' sources:
  - `cimmeria-test-support`: `source_scan.rs`, `repo_path.rs`, the `live_db` group guard, `sentinel_lint.rs`, `loopback_bind_guard.rs`.
  - `cimmeria-server`: `logging::target_scan_tests::every_crate_is_classified` (the #2258 failure), the stale-target and unpaired-id scans, the parity crate rows.
  - `cimmeria-services`: `live_db_wrapper_tests.rs` reads `tools/test-live-db.sh`.
  - The cross-crate `source_scan` users: `cimmeria-cell-combat`, `cimmeria-cell-world` and `cimmeria-entity`.
- Gain: for the 27 selectable PRs, the selected tests are on average 26% of workspace test time and 79% of live test time. The live share is high because `cimmeria-cell` sits at the top of the graph and owns most live time. The build still covers about 43 of 58 crates on average, and members are rebuilt anyway. Net: about 1.5 min off the workspace nextest step, on 27 of 46 code PRs.
- Risk: about 35 crates' tests read files outside their crate through `CARGO_MANIFEST_DIR` or `../..`: seeds, `docs/protocol`, `data/` and similar. The dependency graph cannot see those reads. Fail-closed path rules catch edits to the files themselves, not a crate edit that breaks a reader elsewhere.
- Verdict: not now (D-CI-G).

**Option 2: the live-DB tier gated on `db/`, seeds, schema or the DB-touching crates.**
- The `LIVE_DB_CRATES` list (30 crates) and its dependency closure cover 42 of 64 members. Only the launcher, lab, tooling, `cimmeria-server`, `cimmeria-protocol-model`, `upk*`, `navmesh-extractor`, `patchset`, `spec-lint`, `supervisor`, `defs` and similar fall outside.
- Only 1 of 46 code PRs (#2263) would have skipped the tier. Verdict: no (D-CI-H).

**Option 3: the slowest tests move to the nightly run, with automatic bisect or a revert PR on red.**
- Gain: the same 2.5 to 3 min of critical path as the parallel job (option 5), plus about 6 to 7 runner-minutes per code queue run. Nightly-only detection is up to 24 h, though, and a day's merges (5 to 15 code PRs) would need a real bisect.
- Paired with a post-merge slow-only run on `main` (option 4, coalesced), detection drops to about 15 min and the suspects to 1 or 2 PRs. A suspect list is then enough, and the multi-step bisect is not worth its complexity.
- An automatic revert PR needs a new credential (D-CI6).
- This is D-CI5 (b), sliced as CI-17 and CI-18.

**Option 4: a post-merge full run on `main`.**
- Since CI-01 and ALLGREEN, the queue runs the full suite on exactly the tree that lands, so a full post-merge run re-tests what was just tested. Its only value is as the backstop for tests that have left the merge path, so it appears here only as option 3's slow-only post-merge run.
- Drift (toolchain, services, flakes) stays with the existing nightly run and its `main-red` issue.

**Option 5 (recommended, not on the owner's list): parallel gating jobs.**
- `build-and-test` passes `--skip-slow`, and a new job `live-db-slow` runs exactly the listed tests (`--slow-only`), with its own narrow build of `cimmeria-cell` and `cimmeria-cell-content`.
- The lab-chaos steps move to their own job, `lab-chaos`.
- Both jobs are in `gate.needs` and `nightly-report.needs`, under the same `if:` as `build-and-test`.

### 6.3 Safety argument per option

| Option | What can reach `main` red | How red is detected, and the time bound | Why a #2258-style escape cannot recur |
|---|---|---|---|
| 5. Parallel gating jobs (wave 3) | Nothing new: every test that ran in the queue before still runs in the queue | The queue run itself, before merge. Drift goes to the nightly run, which also runs `live-db-slow` and `lab-chaos`, within 24 h, as today | The classifier is untouched, so there is no new skip path. `gate` fails closed if any job fails or is cancelled. The two live filters are exact complements (`X & S` and `X & not S`), built by one script from one list; a dry-run test pins that. A wrong entry moves a test between the two gating jobs and never drops it. The list lives under `tools/`, which is a code path, so editing it runs the full suite. A new crate (the #2258 case) changes `Cargo.toml` and `Cargo.lock`, which is code, so every job runs |
| 1. Affected-crate selection | A crate edit that breaks a test outside its reverse-dependency closure, through a file read or source scan the graph cannot see | Only the nightly run, so up to 24 h, unless a post-merge full run is added (option 4) | Only by the D-CI-I fail-closed list below plus the always-run set. Even then, the cross-crate file readers stay a residual risk; this is why it is not recommended |
| 2. Live tier gated on DB paths | A non-DB-closure change that a live test reads as a file | The nightly run, up to 24 h | The D-CI-I list: every non-crate path fails closed to the full suite. The residual risk is the same as option 1, but smaller |
| 3. Slow set off the merge path (D-CI5 b) | A PR that breaks only a listed slow test | A post-merge slow-only run on `main` (CI-17), coalesced, with at most one running and one pending. The bound is about two run lengths (about 16 min hosted) after the merge lands. CI-17 opens the `main-red` issue "main is red: slow tests", which makes `ship.py` refuse code merges. CI-18 posts the 1 or 2 suspect PRs. Fixed through the queue in about 10 to 17 min, so about 30 min of red in total, against #2258's 66 | The queue still runs every other test. Unlike #2258, a slow-tier red fails no other PR's queue run, because those tests are not in the queue, so there are no requeue cascades. The classifier is untouched |
| 4. Post-merge full run | Nothing beyond today: it re-tests merged code | One full run per merge burst, coalesced | Not applicable; it adds no skip |

**D-CI-I, the binding fail-closed rule for any future selection packet.** A change runs the full suite when it touches any of these:
- `.github/**`;
- any `Cargo.toml` (root or member);
- `Cargo.lock`, `rust-toolchain.toml`, `.cargo/**` or `.config/**` (nextest, hakari);
- `clippy.toml`, `rustfmt.toml`, `deny.toml` or any `build.rs`;
- `tools/**`, `db/**`, `data/**`, `entities/**` or `docs/protocol/**`;
- any root-level file, or any path not under a workspace member's `src/`, `tests/`, `benches/` or `examples/`;
- any file in an always-run crate.

Where the file list is in doubt (no list, an empty list, the cap or an API error), today's classifier rules apply unchanged.

### 6.4 Minutes saved per PR class (queue run, hosted)

| PR class (share of 120 merged PRs) | Today | Wave 3 (recommended) | Option 1 on top | Option 2 on top | D-CI5 (b) instead of CI-14 | Option 4 |
|---|---|---|---|---|---|---|
| Docs-only or registry `py_only` (74) | about 2 / under 3 | 0 | 0 | 0 | 0 | 0 saved; adds a post-merge run |
| Code that fails closed: `db/`, seeds, `.github`, `Cargo*`, `tools/` (19) | about 14.5 to 17 | **-5 to -6, to about 9 to 10** | 0 | 0 | 0 more wall-clock; saves 6 to 7 runner-minutes | 0 saved; about 15 runner-minutes per merge burst |
| Code that touches crate sources only (27) | about 14.5 to 17 | **-5 to -6** | about -1.5 more | 0 (one PR in 46: -4.5) | as above | as above |

How the wave 3 figure is made up:
- The live nextest step drops from 4.45 to about 1.7 min, because 736 s of test time and the 91 s tail leave it (-2.7).
- lab-chaos leaves the job (-3.0). `build-and-test` lands at about 8.8 min.
- The new jobs are estimates, about 6 to 7 min each: setup about 1.5 min, plus a narrow build of about 3 to 4 min, plus 1.7 min of slow tests or 3 min of lab-chaos.
- If either new job runs longer than `build-and-test`, it becomes the critical path. That is still shorter than today, and CI-22 measures it (D-CI-S).
- The cost is about 13 more runner-minutes per code queue run.

If D-CI2 brings back the self-hosted pool, `build-and-test` falls from about 5.8 to about 3.5 min on the same layout. D-CI2 remains the largest single lever.

### 6.5 What wave 3 changes, and what it does not

Packets: [work-packets.md § Wave 3](work-packets.md#wave-3-parallel-gating-jobs).

- CI-12 moves `coverage-workspace` and `coverage-live-db` to a new `coverage.yml` with the same nightly cron, `workflow_dispatch` and `coverage` label. That frees about 178 of `test.yml`'s 685 lines, which the two new jobs need (hard cap 700).
- CI-13 adds `tools/ci-runners/slow-live-db-tests.txt` and two flags to `tools/test-live-db.sh`:
  - `--skip-slow`: the run's filter becomes `X & not (S)`;
  - `--slow-only`: only the listed crates, filter `S`, and `--no-tests=fail`, so an empty run cannot pass.
  - S is built from the one list, so the two jobs are exact complements. A guard checks that every entry names an existing `live_db` test in a `LIVE_DB_CRATES` crate.
- CI-15 adds the `lab-chaos` job. The three `--features lab-chaos` steps move out of `build-and-test` unchanged.
- CI-14 adds the `live-db-slow` job (its own postgres service, the listed tests only), and `build-and-test`'s live step passes `--skip-slow`.
- Both new jobs:
  - copy `build-and-test`'s `needs` and `if`, and its runner routing (each with its own id in `CI_HOSTED_JOBS`);
  - restore the `build` cache and never save one (D-CI-R);
  - join the `needs:` of `ci gate` and `nightly-report`;
  - have no `continue-on-error`.
- CI-16 prints a step summary in each live job: unlisted live-DB tests of 12 s or more (in `build-and-test`), and listed tests under 6 s (in `live-db-slow`), so the list stays honest. It is informational and always exits 0.
- §4 holds in full:
  - `ci gate` stays the one required check and stays fail-closed; it now needs seven jobs;
  - every test runs in the merge path, on every code merge;
  - caches are still saved only from `main`, and only by the jobs that saved them before;
  - the local default (`test-live-db.ps1`, the build lane) still runs every live-DB test;
  - `classify_changes.py` is not touched.
- Acceptance (D-CI-S), recorded by CI-22 from the jobs API after the wave PR merges, over 5 to 10 code queue runs:
  - queue-run p50 at or under 10 min (the target is 9 to 10; 11 is the limit);
  - the `build-and-test` live nextest step at or under 2.2 min;
  - neither new job longer than `build-and-test` at p50;
  - every job's runner labels and runner group recorded, so a hosted and self-hosted mix cannot skew the result.

## 7. Later, optional: impact selection and nightly-only tiers

Parked 2026-12-13. The owner ruled D-CI5 = nightly only that morning, then reversed it after comparing the numbers below with §6.4. Nothing here is planned. This section keeps the design and its measurements in case runner-minutes ever matter more than wall-clock time, or the parallel jobs miss their target. Reviving it needs a new owner call.

The parked design had three parts:
- **Impact selection (D-CI-N, D-CI-O).** In a queue run, the listed slow tests and the lab-chaos build would run only when the change impacts them, under a fail-closed rule. A tier runs on any doubt about the file list, and on any code path that is not crate source (the D-CI-I list). It also runs on source in the tier's own crates (`cell`, `cell-content` for the slow tests; `base`, `base-session`, `base-world-entry`, `lab-mcp`, `server` for lab-chaos) or in `crates/test-support`. It skips only when every code path is source of other crates.
- **The nightly as backstop (D-CI-Q).** `test.yml`'s existing schedule runs everything.
- **A suspect list (D-CI-P).** A red nightly names its suspect merges on the `main-red` issue, narrowed by the last merge that ran the failing tier in the queue.

Its packets were never dispatched, and their text was not kept: re-write them from this section if the design is revived. They were CI-19 (classifier outputs `slow` and `lab_chaos`), CI-20 (`build-and-test` skips each tier unless impacted), CI-18 (`culprits.py`), CI-21 (`nightly-report` runs it) and a nightly flavour of CI-16. D-CI6 (an automatic revert PR) went with them.

Measured on the 66 code PRs among the 200 merged from 2026-12-01 to 2026-12-13:

| Rule | Code PRs that skip | Run |
|---|---|---|
| Slow tier: own crates plus test-support | 14 (21%) | 52 |
| Same, plus `cell-combat` | 3 | 63 |
| lab-chaos tier: own crates plus test-support | 36 (55%) | 30 |
| lab-chaos tier, crates' full dependency closure | 0 | 66 |

Why the owner chose the parallel jobs:

| | Parallel gating jobs (wave 3) | Nightly-only, impact-selected (parked) |
|---|---|---|
| Saved per code queue run (hosted) | 5 to 6 min, on every code PR | about 2.2 min on average; 0 on the 44% that run both tiers |
| Runner-minutes per code queue run | about 13 more | about 2.2 fewer |
| Can a slow-tier break reach `main`? | No: every test gates every code merge | Yes, through a dependency-only change; red for up to about 25 h in the worst case |
| New moving parts | two jobs and one list | two classifier outputs, a suspect finder and a nightly artifact |

## Method

The data came from:
- `gh run list --workflow test.yml --event merge_group|pull_request`;
- `gh run view --json jobs` with per-step timings;
- `gh pr view --json mergedAt,files`;
- job logs (nextest `Summary` and `PASS` lines);
- the ruleset and repo variables read with `gh api`.

Percentiles are over successful runs unless noted. Early-merge rows compare each PR's `mergedAt` with the `updated_at` of its own `merge_group` run.
