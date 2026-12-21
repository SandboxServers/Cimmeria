# Merge-queue and CI latency: measured diagnosis and options

Date: 2026-12-21. Author: architect (read-only study; no setting, ruleset, variable, label or workflow was changed).
Prompt: the owner reports that waiting for CI and the merge queue costs a lot of development time.
This note measures where the time goes and ranks the fixes. It builds on the ci-review campaign
([README.md](README.md)): waves 1-3 merged, and wave 3 (parallel `lab-chaos` and `live-db-slow` jobs) landed in #2349 on 2026-12-14.

> Local-checkout note: the untracked `docs/analysis/ci-review/README.md` and `RESUME.md` in the main checkout are older than
> origin/main and still say wave 3 has not been dispatched. Read the ledger from origin/main.

## Method and window

- **PRs.** 42 merged PRs, #2327-#2385, merged 2026-12-12 to 2026-12-21: `gh pr list` with files and labels, plus the GraphQL timeline
  (AddedToMergeQueue, RemovedFromMergeQueue with its reason, Merged, commits).
- **Runs.** 153 runs of the `ci` workflow (`test.yml`) since 2026-12-12T18:00Z: 60 merge_group (46 success, 14 failure),
  84 pull_request and 9 schedule. Jobs and steps come from every attempt.
- **Files.** Read from origin/main: `test.yml`, `tools/ci-runners/classify_changes.py` and the other workflows.
- **Rulesets and variables.** `gh api repos/{owner}/{repo}/rulesets/<id>` and `gh variable list`.
- **Cache.** The rust-cache lines of the job logs (restore hit or miss), plus `gh cache list` (188 entries).
- **Units.** Minutes. p50 and p90 are over the runs named in each table. "Code" means a group or PR that the classifier marks `code=true`.

## Ruleset and CI shape (as configured)

| Setting | Value |
|---|---|
| Ruleset | 24891672 "main: merge queue" (the other ruleset, 24891649, blocks force-push and deletion) |
| Merge method | squash |
| Group size | `max_entries_to_build` 5, `min_entries_to_merge` 1, `max_entries_to_merge` 5 |
| Wait for a minimum group | 0 min |
| Grouping | ALLGREEN (since 2026-12-12, D-CI1) |
| Check-response timeout | 90 min |
| Required checks | one: `ci gate` (Actions app); strict policy off |
| Pull-request rule | 0 approvals; squash only |
| Bypass actors | DeployKey (always) and the admin repository role (bypass mode `pull_request`), so an admin can merge a PR around the queue |
| Runners | `CI_LINUX_RUNNER=hosted` since 2026-11-27, so every job runs on `ubuntu-latest`. The 15 self-hosted runners take no `ci` jobs (D-CI2: stay hosted) |
| Minimum vs full CI | This split exists. A PR push runs `changes`, `fmt`, `clippy`, `overlay-lua`, `contracts` (when its inputs changed), `factory` (when its inputs changed) and `gate`. `build-and-test`, `lab-chaos` and `live-db-slow` run only when `full` is set: merge_group, schedule, dispatch, or the `full-ci` label. Only #2349 used `full-ci` in the window |
| Path filter | NOCODE (`*.md`, `.claude/`, docs images) skips every Rust job. A merge group is classified cumulatively against main (CI-01) |

## Where a code PR's time goes

| Stage | n | p50 | p90 | max |
|---|---|---|---|---|
| Last push to `ci gate` green (PR CI) | 42 | 2.7 | 6.2 | 9.2 |
| Green to first enqueue (human or agent gap) | 42 | 0.5 | 9.9 | - |
| Last enqueue to merged, code PRs | 23 | **16.3** | 24.6 | 57.5 |
| First enqueue to merged, code PRs (includes requeues) | 23 | 17.8 | 57.0 | 111.5 (#2379, 4 enqueues) |
| Created to merged, code PRs | 27 | 25.5 | 94.9 | - |
| Enqueue to merged, docs PRs | 15 | 9.8 | 15.1 | - |

The PR side is not the bottleneck. At 2.7 min p50, PR runners start within 0.1 min (p50) and 0.7-1.3 min (p90); the worst case was about 10 min.
The queue is. Each code entry costs one full merge_group run, and the queue ran serially: from 12-14 on, no code merge_group run overlapped another.
So N code PRs cost N full runs, back to back.

A docs PR costs 0.8-1.5 min when it is alone in the queue, but 13-17 min when it sits behind a code PR.
The cumulative classification (CI-01, a safety fix) then gives it the full suite.

### merge_group runs, code groups (all hosted)

| Period | n | Whole-run p50 | p90 | max | min |
|---|---|---|---|---|---|
| Before wave 3 (12-12 to 12-13) | 32 | 16.3 | 20.0 | - | - |
| After wave 3 (12-14 to 12-21) | 14 | **12.2** | 16.9 | 17.1 | 7.9 |
| Non-code groups | 14 | 0.7 | - | - | - |

After wave 3 (14 code runs):

| Job | p50 | p90 | On the critical path |
|---|---|---|---|
| `build-and-test` | 11.6 | 16.3 | yes, it is the critical path |
| `lab-chaos` | 7.0 | 8.8 | no |
| `live-db-slow` | 7.5 | 8.0 | no |
| `clippy` | 5.0 | 6.3 | no |
| `contracts` | 1.7 | - | no |
| `factory` | 0.9 | - | no |
| `fmt` | 0.5 | - | no |
| Runner wait (queued to started) | 0.1 | - | max 2.5 |

Inside `build-and-test`:

| Step | p50 | p90 |
|---|---|---|
| `cargo build` | 6.8 | 9.5 |
| Workspace nextest | 2.2 | - |
| Live-DB nextest | 1.6 | - |
| Setup and fixed steps | about 1-2 | - |

On the nightly run (warm cache, 9 runs), `build-and-test` takes p50 9.0, of which `cargo build` is 3.3.

### Warm vs cold cache: the biggest swing

| Step (merge_group, after wave 3) | Warm cache (12-14 to 12-20) | Cold cache (12-19 23:42, all of 12-21) |
|---|---|---|
| `cargo build` (build-and-test) | 2.7-4.2 | 6.3-9.6 |
| `cargo clippy` | 1.3-2.4 | 3.8-5.8 |
| lab-chaos clippy | 0.8-1.5 | 2.4-4.0 |
| live-db-slow build | 0.9-1.3 | 2.9-4.2 |
| Whole run | **7.9-11.2** | **12.6-17.1** |

The cache log timeline for `v0-rust-build-Linux-x64-706aba2d-f8bbe83a` (548 MB):

- Through 12-19 19:02, every queue run and every nightly got a full-key hit.
- Misses: 12-19 23:42 (#2356) and the 12-20 nightly.
- The 12-20 nightly re-saved the key, so 12-20 19:50 and 20:39 hit again.
- Every run on 12-21 found no cache: 01:02, 01:34, 07:01, 07:04, 07:21, 07:52, 08:12, 08:36 and 17:43.
- The cache list now has no `v0-rust-build` entry.
- The clippy cache dates from 12-06. Since the 12-20 Cargo.lock change it gets only a restore-key (partial) match.

**Cause: the 10 GB repository cache budget is full (10.44 GB, 188 entries).** Other workflows' saves push the gating cache out:

| Cache family | Size | Saved by |
|---|---|---|
| `v0-rust-launcher` (5 entries, main) | 3.73 GB | launcher-desktop, 12-21 02:17-02:41 |
| Docker buildkit (96 entries, main) | 2.10 GB | release-container / pr-container |
| Docker buildkit for **PR refs** #2366 and #2367 (about 40 entries each) | 0.90 GB each | `pr-container.yml` `cache-to: type=gha,mode=max` on a PR ref |
| `v0-rust-wireclient`, `-local`, `-lab` (main) | 0.42 GB each | other Rust workflows, 12-21 02:02-02:07 |
| `spec-lint-Linux` per PR ref (#2366, #2367, #2381) | 0.26 GB each | spec-lint |
| trivy | about 0.37 GB | container scans (one entry on a PR ref) |
| `v0-rust-clippy` | 0.37 GB | test.yml clippy (main) |

PR-ref caches can be read only by that PR, so they buy the queue nothing. #2366 and #2367 are dependabot PRs that are still open.
The `build` cache is the only large main cache that never gets rewritten: rust-cache logs "Cache up-to-date" and skips the save while Cargo.lock is unchanged.
Twice in this window it vanished within hours of a burst of large saves.
The rule in build-system.md § 12 (save CI caches from main only) holds in `test.yml` but not in `pr-container.yml`, and not for spec-lint.

### Factory-only PRs pay the full Rust suite

The classifier treats `factory/`, `plugins/` and `.github/workflows/factory-*.yml` as code, so a PR that touches only the Node factory runs
`build-and-test`, `lab-chaos` and `live-db-slow` in the queue. No crate reads those paths: `git grep` over `crates/` finds none.
The checks that do read workflow files (`tools/ci-runners/test_*.py`) run in the `contracts` job, and `npm run test:factory` runs in the `factory` job.

| Factory-only PR | Queue runs | Run times | Result |
|---|---|---|---|
| #2359 | 1 | 7.9 | success |
| #2361 | 1 | 9.5 | success |
| #2379 | 4 | 16.6, 13.4, 17.0, 15.6 | 2 failures on Rust nextest (main was broken by an unrelated dependency change), 1 failure on factory tests, then success |
| #2385 | 1 | 12.6 | success |
| #2358, #2378 | 0 | - | merged around the queue |

That is **7 of the 14 code queue runs since wave 3: 92.6 min of serial queue time for changes that needed about 2 min** (`contracts` 1.7 and `factory` 0.9, in parallel).
Docs PR #2380, queued behind #2379, paid a further 11.9 min and failed with it.

### Drops, failures and merges around the queue

The 14 failed merge_group runs, by cause:

| Date | PR | Failed step | Cause |
|---|---|---|---|
| 12-13 | #2329, #2331 | live-DB nextest | test failures in the PR (#2329 was also removed once for a merge conflict) |
| 12-13 | #2340 | contracts (npc-roster) | missing roster row. Docs PRs #2341-#2344 behind it failed with it (ALLGREEN), then passed in 2.1 min |
| 12-13 | #2348 | workspace nextest | PR defect |
| 12-21 | #2371 | "workspace-hack is current" and live-DB nextest | hakari drift from dependabot #2350 (45 cargo updates), which an admin merged around the queue at 12-20 23:00 with no merge_group run |
| 12-21 | #2372 | workspace nextest | the hakari regen surfaced the rcgen 0.14.12 default change that broke OIDC test signing (fixed by #2381 at 08:09) |
| 12-21 | #2379 (x3), #2380 | nextest (x2), factory tests (x1) | main stayed broken until #2381; then a real factory test failure |

Merges around the queue: **5 of 42 PRs** (#2350, #2358, #2371, #2372, #2378), each an admin merge around the queue with no merge_group run.
#2371 and #2372 were merged that way after they failed in the queue. One around-queue merge (#2350) turned into about 7.5 h of red queue on 12-21:
- 8 failed or repeated code runs of 12-17 min each;
- #2379 waited 111.5 min from first enqueue;
- two more PRs had to go around the queue to get out.

pre-pr-checks.md already says "Nothing goes around the queue with --admin". The ruleset still allows it.

### Other observations

- **PR vs queue duplication is small.** Without `full-ci` a PR runs only `fmt` (0.5) and `clippy` (p50 2.7), so the queue repeats about 3 min of work, and none of it is on the critical path.
- **Main is pushed to between groups.** The regen-docs bot pushed 7 "regenerate generated doc blocks" commits to main in the window, through the DeployKey bypass.
  A push to main while a group is building makes the queue rebuild that group. The overlap with code groups was rare here.
- **`live-db-slow` and `lab-chaos` sit off the critical path** (7.0-7.5 vs 11.6). Wave 3 did what it set out to do: the code-run p50 fell from 16.3 to 12.2.
- **CI-22 can run now.** It records per-job timings after at least 5 code queue runs since wave 3; there have been 14.

## Diagnosis

1. A code PR spends about 3 min in PR CI and about 16 min in the queue. The queue cost is one full merge_group run, and runs happen one after another.
2. One run's floor with a warm cache is about 8-11 min, set by `build-and-test` (`cargo build` about 3, nextest about 4, plus setup).
   Since 12-21 every run is cold, at 12.6-17.1 min, because the gating cache has been evicted from a full 10 GB budget.
3. Half of the recent code runs were factory-only PRs that paid the full Rust suite.
4. The worst delays were not run time but red-queue cascades: one dependency bump merged around the queue broke main for about 7.5 h.
5. Runner capacity is not the constraint: pickup wait is p50 0.1 min on hosted runners.

## Ranked options

Expected savings use the measured numbers above. None of these options weakens green CI, uses continue-on-error or adds a dummy check.

| # | Option | Expected saving | Risk | Effort | Decision |
|---|---|---|---|---|---|
| 1 | **Factory-only class.** When every changed file matches `^factory/`, `^plugins/`, `package(-lock).json`, `.nvmrc` or `^\.github/workflows/(factory-\|cimmeria-factory)`, set `code=false` and keep `factory=true` and `contracts=true`. `test.yml`, `.gitattributes` and every other workflow stay code. Add a classifier unit test for each case | About 10 min per factory-only queue entry (12.2 down to about 2). Measured: 7 of 14 code runs, 92.6 min in 8 days. It also keeps factory PRs out of Rust red-queue cascades | Low. A factory workflow cannot change a cargo build. Python checks that read workflows still run in `contracts` | S (classify_changes.py and its tests) | Architect: D-CI-T (accepted below). Owner may veto |
| 2 | **Keep the gating cache resident.** (a) `pr-container.yml`: export the buildkit cache only on main; PR refs read it. (b) spec-lint and trivy: save only on main. (c) Cap the launcher Rust caches: one shared key per OS, saved by the nightly or release path, not every main push. (d) Make the nightly rewrite the `build` and `clippy` keys every day, for example a date-suffixed prefix that `build-and-test` restores by prefix, so the gating cache is always the newest entry | About 5 min per code queue run (cold 12.6-17.1 vs warm 7.9-11.2), plus about 2-3 min of PR clippy. Every code PR benefits | Low. A cache only changes speed, never results | S-M (three workflows; the launcher part touches the launcher workflow) | Architect: D-CI-U for (a), (b) and (d). (c) is **D-CI9**, BlockedDecision for the launcher owner, unless the launcher build time it costs is accepted |
| 3 | **No merges around the queue.** Remove the admin repository role from the bypass list of ruleset 24891672; keep the DeployKey for the regen bot. Dependabot then lands through the queue like any PR. Add `full-ci` to dependabot PRs, so hakari drift and test breaks show on the PR, not in the queue | It prevents cascades like 12-21's (about 7.5 h of red queue; #2379 took 111.5 min). In this window, 5 of 42 merges went around the queue | Low-medium. Emergencies then need a ruleset edit (a minute for an admin) | S (ruleset edit; dependabot label config) | **D-CI7**, BlockedDecision (owner: drop the admin bypass, or keep it under a written emergency rule). **D-CI8**, BlockedDecision (owner: dependabot PRs get `full-ci` and a hakari regen commit before they enter the queue) |
| 4 | **Wave enqueue** (D-CI4, still open). Enqueue every ready packet of a wave at once. With `max_entries_to_build` 5 and ALLGREEN, up to 5 groups build in parallel, so 5 PRs merge in about one run time, not five | For a wave of N code PRs: about (N-1) x 12 min. A 6-packet wave goes from about 72 to about 15-25 min | Medium. One failure re-runs the entries behind it, so it pays off only when the PRs are green on the PR side | S (ship.py and orchestrator practice) | **D-CI4**, BlockedDecision (already open) |
| 5 | **Enqueue docs PRs when no code is in the queue**, or batch them together. Do not queue them behind code | 12-15 min per docs PR caught behind code (measured: 0.8-1.5 alone vs 13-17 behind code) | None | XS (ship.py check or orchestrator practice) | Architect: D-CI-V (process) |
| 6 | **Larger hosted runners for `build-and-test` only** (D-CI3, parked until CI-22). `cargo build` is CPU-bound | Estimated 2-4 min off a warm run (not measured; CI-22 should measure it) | Low; billed per minute | XS (one `runs-on` label) | **D-CI3**, BlockedDecision (cost). Re-ask after options 1 and 2 land and CI-22 has recorded the warm floor |
| 7 | **Run the regen-docs bot only when the queue is empty**, or less often | Rare group rebuilds (low measured impact) | None | XS | Architect: low priority |

Options considered and not recommended:
- **Make only part of CI required and run the rest after merge.** This violates "the merge queue requires green CI". It would let a red main ship, and 12-21 shows what that costs.
- **Let docs-only PRs bypass the queue.** A merge around the queue rebuilds every group in flight (pre-pr-checks.md). Option 5 gets the same saving inside the rules.
- **Skip the queue's repeat of PR-side checks.** The repeated work is about 3 min and off the critical path; skipping it would also lose the merged-state check.
- **Self-hosted runners or sccache for `ci`.** D-CI2 (stay hosted) is final. Measured wait on hosted runners is 0.1 min, so capacity is not the problem.
- **Minimum group size or wait time.** The queue runs serially, so waiting only adds latency. Batching comes from option 4.

## Decisions

Architect decisions (accepted here, to be built as packets):
- **D-CI-T.** Add the factory-only class (option 1).
- **D-CI-U.** Make caches main-only and have the nightly rewrite them (option 2, parts a, b and d).
- **D-CI-V.** Docs PRs enqueue only when the queue holds no code (option 5).

Owner decisions (BlockedDecision):
- **D-CI7.** Remove the admin bypass from the merge-queue ruleset, or keep it only under a written emergency rule.
- **D-CI8.** Dependabot PRs get `full-ci` and a hakari regen before they enter the queue.
- **D-CI9.** Cap or narrow the launcher Rust caches (3.73 GB of the 10 GB budget).
- **D-CI4** (still open). Wave enqueue.
- **D-CI3** (parked). Larger runners for `build-and-test`, after CI-22.

Expected result if options 1, 2 and 5 land: a code queue run of about 8-11 min (the warm floor), down from 12.6-17.1 today.
Factory-only and docs PRs would take about 1-2 min each. The 12-21 failure mode (main red for hours) goes away only with D-CI7 and D-CI8.

## What must not change

- Green CI stays mandatory in the queue, with `ci gate` the one required, fail-closed check. No continue-on-error, and no dummy or always-green check.
- Classification stays cumulative against main (CI-01). The factory-only class is one more rule inside it, and any doubt still means code.
- Only main saves the gating caches (build-system.md § 12).
