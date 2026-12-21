# CI and local build performance baseline

Audit date: 2026-12-21. Window: 2026-11-21 21:03 UTC to 2026-12-21 21:03 UTC (30 days back from the newest run on GitHub).
Repository: `SandboxServers/Cimmeria` (public). All durations are minutes unless a unit is given.

## 1. Summary

| Lane | p50 | p90 | What it covers |
|---|---|---|---|
| HenType gate, `verify-kernels.py --check-only` (local) | 9.0 s | 9.1 s (max of 3) | 17 kernels, no Cargo |
| HenType gate, check + drift (local) | 17.9 s | 18.0 s (max of 2) | same, plus generated-Rust drift |
| Local build lane, scoped `fmt` + `clippy` + `nextest` + `check -p cimmeria-server` | 125 s | 140 s (max of 5) | 2 to 8 crates, warm target |
| GitHub `ci`, PR push, docs-only | 0.48 | 0.84 | change detection, Lua UAT, gate |
| GitHub `ci`, PR push, code | 3.04 | 5.63 | `fmt`, `clippy`, quick jobs. No Rust tests |
| GitHub `ci`, merge queue, code (30 days) | 18.40 | 25.88 | build, nextest, live DB, clippy |
| GitHub `ci`, merge queue, code (current config, warm cache) | 11.09 | 12.90 | same, after the 12-14 job split |

- **Volume.** 3,701 workflow runs across 41 workflows; 723 of them are `ci` (`test.yml`). 258 of the 723 (36%) are docs-only and finish in about 30 seconds.
- **Cost.** `ci` used 8,149 runner-minutes (135.8 hours) in the window. A landed code PR costs 29.9 runner-minutes at the median (p90 53.8) and waits 21.6 minutes on CI (p90 29.7): one PR run plus one merge-queue run. Standard hosted runners are free for public repositories, so this is time, not money.
- **Trend.** Merge-queue wall-clock fell 42% in three weeks (20.7 to 12.0 minutes p50), from the CI-03, CI-04 and wave 3 changes on 12-13 and 12-14. Runner-minutes per full run rose 25% over the same period (22.7 to 28.3), because three parallel jobs now each compile.
- **Largest waste.** 18.1% of full merge-queue runs fail (36 of 199). Each failed run uses 26.4 runner-minutes and fails 10 to 15 minutes in. A PR push runs no Rust tests, so the queue is the first place a test failure can show.
- **Second largest.** Missing or stale `rust-cache` entries added 5.3 minutes to 53 build runs and 2.8 minutes to 61 clippy runs (7.6 runner-hours in total).
- **HenType.** The gate is 20 times faster than the fastest code-carrying CI signal (9.0 s against 182 s) and 74 times faster than a current merge-queue run. It is the only semantic check cheap enough to run on every PR push.

### Corrections to the brief

The brief assumed an older pipeline. What the data shows:

- `ci` has no `push` runs. It triggers on `pull_request` (374 runs), `merge_group` (319), `schedule` (29) and `workflow_dispatch` (1). Nothing runs on push to `main`.
- `cargo build + nextest (workspace, no DB)` and `cargo nextest -p cimmeria-services (live DB)` no longer exist. For the whole window they are one job, `cargo build + nextest (workspace + live DB)`. Since 12-14 the slow live-DB tests and the lab-chaos checks run as two more parallel jobs.
- The two `cargo llvm-cov` jobs ran in `ci` only on nightly runs, and moved to `coverage.yml` on 12-14. No PR run in the window executed coverage inside `ci`.
- The `ci` workflow on the local checkout's `origin/main` ref is stale (2026-10-04). The numbers here use the workflow file fetched from GitHub on the audit date.

## 2. GitHub Actions, last 30 days

### 2.1 Runs and outcomes

| Workflow | Runs | Success | Failure | Cancelled | Skipped | Wall p50 | Wall p90 |
|---|---|---|---|---|---|---|---|
| `ci` (`test.yml`) | 723 | 671 (92.8%) | 43 (5.9%) | 9 (1.2%) | 0 | 3.05 | 21.05 |
| `agent-skills` | 549 | 534 | 14 | 1 | 0 | 0.42 | 0.48 |
| `release-on-comment` | 380 | 11 | 0 | 0 | 369 | 0.18 | 0.22 |
| `launcher-release-on-comment` | 380 | 0 | 0 | 0 | 380 | n/a | n/a |
| `spec-touch` | 374 | 373 | 0 | 1 | 0 | 0.15 | 0.23 |
| `markdownlint` | 339 | 337 | 0 | 2 | 0 | 1.00 | 1.22 |
| `wireclient` | 228 | 217 | 8 | 3 | 0 | 2.95 | 4.54 |
| `spec-lint` | 144 | 142 | 0 | 2 | 0 | 3.22 | 3.77 |
| `pr-container` | 122 | 109 | 1 | 12 | 0 | 12.22 | 16.75 |
| `coverage` | 66 | 9 | 0 | 0 | 57 | 13.15 | 15.45 |
| `desktop launcher` | 45 | 17 | 18 | 10 | 0 | 22.37 | 42.91 |
| `lab` | 32 | 30 | 0 | 2 | 0 | 9.82 | 14.17 |
| `release-container` | 11 | 11 | 0 | 0 | 0 | 10.60 | 12.50 |
| All 41 workflows | 3,701 | 2,697 (72.9%) | 98 (2.6%) | 55 (1.5%) | 851 (23.0%) | | |

`launcher-build.yml` did not run in the window; the launcher work shows up as `desktop launcher` and the `launcher-desktop-*` workflows. `desktop launcher` has the worst success rate of any workflow (17 of 45).

`ci` outcomes by trigger:

| Trigger | Runs | Success | Failure | Cancelled |
|---|---|---|---|---|
| `pull_request` | 374 | 361 (96.5%) | 6 (1.6%) | 7 (1.9%) |
| `merge_group` | 319 | 283 (88.7%) | 36 (11.3%) | 0 |
| `schedule` (nightly) | 29 | 27 (93.1%) | 1 | 1 |

### 2.2 End-to-end wall-clock of `ci`

Measured from run creation to the last job finishing. Cancelled runs excluded. "Docs-only" means the change classifier skipped the Rust jobs. "Quick" means `fmt` and `clippy` ran but the build job did not. "Full" means the build job ran.

| Trigger and kind | n | min | p50 | p75 | p90 | max |
|---|---|---|---|---|---|---|
| PR, docs-only | 137 | 0.35 | 0.48 | 0.60 | 0.84 | 31.53 |
| PR, quick (the normal code push) | 222 | 2.03 | 3.04 | 3.51 | 5.63 | 34.55 |
| PR, full (`full-ci` label or Dependabot) | 8 | 8.98 | 14.18 | 14.82 | 15.26 | 15.87 |
| Merge queue, docs-only | 120 | 0.20 | 0.48 | 0.57 | 0.88 | 25.72 |
| Merge queue, full | 199 | 4.85 | 18.40 | 21.38 | 25.88 | 28.30 |
| Nightly, full | 28 | 6.33 | 16.53 | 19.38 | 22.95 | 27.15 |
| All code runs | 457 | 2.03 | 9.38 | 18.33 | 21.75 | 34.55 |
| All runs | 714 | 0.20 | 3.03 | 15.62 | 21.05 | 34.55 |

The 25 to 35 minute maxima on docs-only and quick runs all come from 2026-11-27, when jobs on the self-hosted `cimmeria-linux-quick` runners stalled (section 2.6).

### 2.3 Per-job duration

Job execution time (start to finish) for successful jobs. "30 days" covers the whole window; "current" covers runs after wave 3 landed (2026-12-14 00:46 UTC).

| Job | n | 30 days p50 | 30 days p90 | Current p50 | Current p90 |
|---|---|---|---|---|---|
| `cargo build + nextest (workspace + live DB)` | 209 | 17.90 | 26.01 | 10.54 | 15.09 |
| `cargo llvm-cov (live DB)`, inside `ci` until 12-14 | 19 | 10.93 | 16.42 | n/a | n/a |
| `cargo llvm-cov (workspace, no DB)`, inside `ci` until 12-14 | 18 | 10.20 | 13.68 | n/a | n/a |
| `cargo llvm-cov (live DB)`, `coverage.yml` | 9 | 13.07 | 15.31 | 13.07 | 15.31 |
| `cargo llvm-cov (workspace, no DB)`, `coverage.yml` | 9 | 8.10 | 12.44 | 8.10 | 12.44 |
| `nextest (slow live-DB tests)`, since 12-13 | 37 | 5.67 | 7.80 | 5.67 | 7.81 |
| `cargo clippy + nextest (lab-chaos feature)`, since 12-13 | 37 | 4.75 | 7.64 | 4.88 | 7.67 |
| `cargo clippy -D warnings` | 459 | 2.68 | 4.96 | 2.80 | 6.22 |
| `Python contracts` | 236 | 1.70 | 1.92 | 1.71 | 1.91 |
| `factory tests`, since 12-19 | 45 | 0.85 | 1.08 | 0.85 | 1.09 |
| `cargo fmt --check` | 464 | 0.52 | 0.60 | 0.52 | 0.58 |
| `client UI overlay logic UAT (Lua 5.1)` | 722 | 0.42 | 0.60 | 0.40 | 0.59 |
| `detect code changes` | 723 | 0.08 | 0.13 | 0.12 | 0.16 |
| `ci gate` | 672 | 0.05 | 0.07 | 0.05 | 0.07 |

Share of `ci` runner-minutes: the build job 52.1%, `clippy` 17.4%, the Lua UAT 6.1%, Python contracts 5.6%, coverage 6.3%, `fmt` 3.4%.

### 2.4 Runner-minutes against the critical path

"Runner-minutes" is the sum of job execution times. "Rounded" rounds each job up to a whole minute, the way GitHub meters private repositories. The critical path is the wall-clock from section 2.2.

| Run type | Jobs | Runner-min p50 | Runner-min p90 | Rounded p50 | Wall p50 | Parallel gain |
|---|---|---|---|---|---|---|
| PR, docs-only | 3 | 0.57 | 0.81 | 3 | 0.48 | 1.2x |
| PR, quick | 5 | 3.83 | 6.11 | 7 | 3.04 | 1.3x |
| PR, full | 8 | 22.00 | 28.50 | 26.5 | 14.18 | 1.6x |
| Merge queue, full (30 days) | 7 | 24.50 | 32.63 | 29 | 18.40 | 1.3x |
| Merge queue, full (current, warm) | 9 | 25.89 | 28.69 | n/a | 11.09 | 2.3x |
| Nightly, full | 10 | 40.10 | 58.46 | 46 | 16.53 | 2.4x |

Totals: 8,149 runner-minutes, 10,636 rounded. By run type: merge queue full 62.4%, nightly 15.7%, PR quick 12.4%, PR full 2.6%, docs-only 4.5%. Failed runs used 1,073 runner-minutes (13.2%) and cancelled runs 445 (5.5%).

Per landed PR (PR runs plus merge-queue runs, joined by PR number):

| | PRs | Runner-min p50 | Runner-min p90 | CI wait p50 | CI wait p90 | PR runs | Queue runs |
|---|---|---|---|---|---|---|---|
| Code PR | 166 | 29.9 | 53.8 | 21.6 | 29.7 | 1.3 mean | 1.2 mean |
| Docs-only PR | 115 | 1.2 | 1.8 | 1.0 | 1.6 | 1.1 mean | 1.0 mean |

"CI wait" is the last green PR run plus the green merge-queue run. It excludes time sitting in the queue behind other PRs.

### 2.5 Weekly trend

Seven-day buckets counted back from the end of the window. The two days before 11-23 hold three runs and are left out.

| Week | `ci` runs | Queue full p50 | Queue full p90 | PR quick p50 | PR quick p90 | Build job p50 | `clippy` p50 | Runner-min per full run | Queue failure rate |
|---|---|---|---|---|---|---|---|---|---|
| W1, 11-23 to 11-30 | 92 | 17.88 | 27.10 | 4.79 | 8.13 | 17.02 | 2.77 | 23.2 | 16.7% (3 of 18) |
| W2, 11-30 to 12-07 | 407 | 20.73 | 26.70 | 2.92 | 3.62 | 20.48 | 2.67 | 26.0 | 16.4% (19 of 116) |
| W3, 12-07 to 12-14 | 134 | 16.87 | 21.05 | 2.93 | 3.25 | 16.71 | 2.62 | 22.7 | 18.6% (8 of 43) |
| W4, 12-14 to 12-21 | 87 | 12.03 | 16.93 | 4.29 | 12.79 | 10.58 | 2.80 | 28.3 | 27.3% (6 of 22) |

Verdict: the merge queue is getting faster, the PR tier is flat apart from one bad day, and the failure rate is not improving.

What moved the numbers:

| When (UTC) | Event | Effect |
|---|---|---|
| 11-26 to 11-27 | Jobs on the self-hosted pool stalled; every job has run on `ubuntu-latest` since | 12 runs took 10 to 35 minutes, most of them for work that takes under 1; two more were cancelled at 69 minutes |
| 12-01 to 12-03 | The `build` rust-cache was absent ("No cache found" in the job log) | 41 of 48 build runs compiled from nothing: `cargo build` 518 s against 198 s. This is the W2 bump |
| 12-13 01:00 to 01:32 | CI-03 (#2332) and CI-04 (#2336) | `build live-DB test binaries` 135 s to 1 s; live-DB nextest 324 s to 267 s. Build job 17.9 to 14.8 |
| 12-14 00:46 | Wave 3 (#2349): lab-chaos and slow live-DB tests become parallel jobs; coverage moves to `coverage.yml` | Build job 14.8 to 8.8; live-DB nextest 267 s to 93 s. Runner-minutes per full run up 25% |
| 12-20 23:00 | Dependabot bump of 45 crates (`d35d78318`) | Caches matched only by fallback key for 20 hours: `clippy` step 104 s to 275 s on 25 of 43 runs, `cargo build` up to 572 s |
| 12-21 19:21 to 19:26 | Nightly run on `main` saved fresh caches; #2395 (D-CI-U) now deletes stale ones before each nightly | Back to 94 to 103 s for `clippy` |

### 2.6 Self-hosted runners

22 runs used the self-hosted pool, all before 2026-11-28. On the four healthy nightlies it was about twice as fast as hosted runners on the same job definitions:

| Job | Self-hosted (4 healthy nightlies) | Hosted nightlies, whole window |
|---|---|---|
| Build + nextest + live DB | 6.0 to 9.1 | 17.5 p50 |
| `cargo llvm-cov` (workspace) | 3.2 to 7.2 | 10.4 p50 |
| `cargo llvm-cov` (live DB) | 4.5 to 7.7 | 11.4 p50 |
| `cargo clippy` | 0.9 to 2.6 | 2.7 p50 |

On 11-26 and 11-27 jobs on it hung: identical durations repeat across unrelated jobs (10.1, 21.5, 8.6, 12.9, 15.8 and 47.3 minutes), and queue waits reached 727 seconds. The cause is not visible from the API.

### 2.7 Queueing on hosted runners

Job queue wait is 3 seconds at the median and 17 seconds at p90. It is not flat: on 12-19 the per-run worst wait was 54 s p50 and 104 s p90, and on 12-21 it was 21 s p50, 193 s p90 and 625 s max. `ci` and `coverage` alone peaked at 18 concurrent hosted jobs. GitHub's documented limit for standard hosted runners is 20 concurrent jobs on the Free plan and 60 on Team ([Actions limits](https://docs.github.com/en/actions/reference/limits)); which plan the organisation is on was not checked.

## 3. Where the time goes

Median seconds per step, hosted runners, successful jobs. "Warm" is 12-14 to 12-20; "stale" is 12-21, mostly before the caches were refreshed.

### 3.1 `cargo build + nextest (workspace + live DB)`, the critical path

| Step | Before the split (12-05 to 12-12) | Warm | Stale |
|---|---|---|---|
| Job total (minutes, p50 / p90) | 17.9 / 21.3 | 8.8 / 11.1 | 12.1 / 15.7 |
| `cargo build` | 190 | 193 | 288 (p90 560) |
| `cargo nextest run` (no DB) | 127 | 127 | 157 |
| `cargo nextest run (live DB)` | 324 | 93 | 114 |
| `build live-DB test binaries` | 135 | 2 | 1 |
| lab-chaos clippy + nextest + check (moved out 12-14) | 182 | n/a | n/a |
| `ability-mechanics generators` | 16 | 16 | 17 |
| Initialize containers (Postgres) | 14 | 15 | 16 |
| Checkout | 11 | 9 | 11 |
| Rust toolchain | 10 | 9 | 11 |
| `rust-cache` restore | 10 | 9 | 8 |
| `generated doc blocks (informational)` | 8 | 8 | 8 |
| `install clang + mold + psql` | 9 | 8 | 8 |
| `workspace-hack is current` | 7 | 6 | 8 |
| Codecov uploads (two) | 6 | 7 | 6 |

Warm, three steps are 78% of the job: compile (193 s), tests (127 s) and live-DB tests (93 s). Everything else is about 115 seconds of setup. The recast hydrate step is under 3 seconds and the Postgres schema load runs in the background during the compile, so neither is a bottleneck.

### 3.2 The other compile jobs

| Job and step | Warm | Stale |
|---|---|---|
| **`cargo clippy -D warnings`**, job total (minutes) | 2.6 / 3.0 | 4.9 / 6.5 |
| `cargo clippy` | 106 | 237 |
| Setup (checkout, toolchain, `apt`, cache restore) | 36 | 36 |
| **`nextest (slow live-DB tests)`**, job total | 5.6 / 7.0 | 6.5 / 8.0 |
| `cargo nextest run (slow live DB)` | 198 | 198 |
| `build slow live-DB test binaries` | 68 | 136 |
| **`cargo clippy + nextest (lab-chaos feature)`**, job total | 4.2 / 6.0 | 5.7 / 8.6 |
| `cargo nextest run (lab-chaos feature)` | 102 | 144 |
| `cargo clippy (lab-chaos feature)` | 62 | 122 |
| `cargo check (server, lab-chaos feature)` | 38 | 36 |
| **`Python contracts`**, job total | 1.7 / 1.9 | 1.7 / 1.9 |
| `build-lane job log tests` | 74 | 75 |

The slow live-DB test step took 197 to 199 seconds in all 37 runs. A step that constant is waiting on a fixed timer, not on the CPU.

### 3.3 Coverage (`coverage.yml`, nightly)

| Step | Workspace, no DB | Live DB |
|---|---|---|
| Job total (minutes, p50 / p90) | 8.1 / 11.6 | 13.1 / 14.9 |
| Instrumented build | part of the pass | 185 |
| Test pass | 312 | 410 |
| `render reports` | 124 | 117 |

Rendering the HTML, Cobertura and summary reports costs two minutes per job, a quarter of the workspace job.

### 3.4 Three recent runs

| Step | Warm cache: run 50527193503, queue, 12-19 | Stale cache: run 50761645500, queue, 12-21 08:36 | After refresh: run 50884600897, queue, 12-21 19:49 |
|---|---|---|---|
| Run wall-clock / runner-minutes | 10.7 / 23.7 | 15.6 / 38.8 | 12.1 / 27.9 |
| Build job | 8.7 | 15.1 | 11.5 |
| `cargo build` | 189 s | 548 s | 265 s |
| `cargo nextest run` | 132 s | 132 s | 182 s |
| `cargo nextest run (live DB)` | 96 s | 100 s | 129 s |
| `clippy` job / `cargo clippy` step | 1.9 / not sampled | 5.1 / 248 s | 2.6 / 94 s |
| Slow live-DB job / its build step | 5.7 / 71 s | 7.7 / 207 s | 5.7 / 69 s |
| Lab-chaos job | 4.5 | 7.2 | 4.3 |
| `install clang + mold` (lab-chaos job) | 9 s | 30 s | 26 s |
| Longest job queue wait | 149 s | 19 s | 22 s |

### 3.5 Cache state

- The repository holds 10.59 GB in 147 caches. GitHub's default limit is 10 GB per repository; past it, caches are deleted oldest-access first, and any cache unread for 7 days is removed ([dependency caching reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)).
- The largest entries are the launcher caches (876, 864, 645, 572, 550, 201, 153 and 140 MB, about 4.0 GB together), then `coverage-workspace` 510, `build` 505, `coverage-live-db` 467, `wireclient-e2e` 401 and `clippy` 364 MB, and Docker BuildKit layers, some scoped to a single PR ref.
- `rust-cache` stores dependencies only, never the workspace's own crates, and its key includes a hash of `Cargo.lock` ([Swatinem/rust-cache README](https://github.com/Swatinem/rust-cache)). Only runs on `refs/heads/main` save (`save-if`), and nothing in `ci` runs on push to `main`, so after a lockfile change the next save is the next nightly.
- No-cache `build` runs: 53 of 201, at 518 s against 198 s for `cargo build`. Slow `clippy` runs: 61 of 449, at 275 s against 104 s.

### 3.6 Merge-queue failures

36 of 199 full merge-queue runs failed, using 949 runner-minutes (26.4 each).

| Failing step | Failures (all triggers) | Minutes into the job when it failed |
|---|---|---|
| `cargo nextest run` (no DB) | 18 | 9.9 |
| `cargo nextest run (live DB)` | 15 | 14.6 |
| `npc-roster coverage check tests` | 10 | 1.6 |
| `npm run test:factory` | 5 | 0.9 |
| `workspace-hack is current` | 3 | 1.4 |
| `build live-DB test binaries` | 3 | 4.3 |
| `cargo clippy` | 2 | 4.2 |

29 PRs hit at least one queue failure. 16 of them (55%) needed a new push before they could land, so the PR itself was wrong and no earlier CI step could have said so. 8 passed when re-queued unchanged (a flaky test or an ordering effect), and 5 had no later activity in the window. The `npc-roster` failures have run on PRs since CI-11 (#2346, 12-13).

## 4. Local hardware and build lane

### 4.1 Machine

| | Local (`derek-pc`) | GitHub-hosted `ubuntu-latest` |
|---|---|---|
| CPU | AMD Ryzen 9 5900X, 12 cores / 24 threads, 3.7 GHz base, 64 MB L3 | 4 vCPU |
| Memory | 64 GB DDR4-3600 (2 x 32 GB) | 16 GB |
| Storage | Samsung 990 PRO 2 TB NVMe (`C:`, 368 GB free); 970 EVO Plus 1 TB NVMe; 240 GB SATA SSD | 14 GB SSD |
| OS | Windows 11 Pro, build 26200 | Ubuntu |
| Toolchain | `rustc` 1.98.1, `cargo` 1.98.1, `cargo-nextest` 0.9.149, Python 3.13.15 | pinned by `rust-toolchain` |
| Build settings | incremental on, `-j 12`, 2 lane slots, no `sccache`, no Dev Drive, MSVC linker | `CARGO_INCREMENTAL=0`, no debug info, `mold` |

Hosted runner sizes are from GitHub's [hosted runners reference](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). The local machine has six times the threads and four times the memory.

### 4.2 Build-lane timings

Source: `%LOCALAPPDATA%\cimmeria-build\metrics\jobs.jsonl` (409 commands since 2026-10-04) and the 24 logs under `logs\Cimmeria\`. Only 27 commands fall inside the 30-day window, all on 2026-12-21 on `feat/hentype-verified-kernels`, with a warm `target`. The lane was never contended (wait 0.13 to 0.22 s).

| Command (today, warm target) | n | min | p50 | max |
|---|---|---|---|---|
| `cargo fmt -p ... -- --check` (2 to 8 crates) | 5 | 1.0 s | 1.7 s | 2.4 s |
| `cargo clippy -p ... --all-targets -- -D warnings` (2 to 8 crates) | 7 | 20.3 s | 33.4 s | 40.9 s |
| `cargo nextest run --profile=ci -p ...`, 2 crates | 4 | 27.1 s | 33.5 s | 35.7 s |
| `cargo nextest run --profile=ci -p ...`, 5 to 8 crates | 3 | 59.4 s | 65.1 s | 68.9 s |
| `cargo check -p cimmeria-server --all-targets` | 6 | 15.6 s | 31.5 s | 46.6 s |
| `cargo test -p ... --lib` | 2 | 42.8 s | n/a | 78.5 s |

The four-command gate, run five times today:

| Time | Crates | `fmt` | `clippy` | `nextest` | `check` | Total |
|---|---|---|---|---|---|---|
| 13:51 | 2 | 1.4 | 21.7 | 27.2 | 15.6 | 65.9 s |
| 14:12 | 2 | 1.0 | 20.3 | 31.8 | 30.0 | 83.1 s |
| 14:49 | 5 | 1.7 | 38.4 | 65.1 | 32.8 | 138.0 s |
| 15:09 | 6 | 1.9 | 33.4 | 59.4 | 30.8 | 125.5 s |
| 15:19 | 8 | 2.4 | 36.7 | 68.9 | 32.3 | 140.3 s |

Older records (October, other worktrees): `cargo check --workspace --all-targets` with CI's excludes took 81.5 s and 76.5 s after real changes, and 2.4 s and 14.0 s when warm.

**Not measured:** a local full-workspace `cargo build`, `clippy` or `nextest`. The lane has no record of one, and this audit did not run `cargo`. The local and CI rows below therefore compare different scopes.

### 4.3 HenType gate

Timed on this machine during the audit, with 17 kernels, all passing:

| Mode | Runs | Result | Reference figure in the brief |
|---|---|---|---|
| `python tools/verify-kernels.py --check-only` | 3 | 8.13, 9.04, 9.12 s process time (the tool's own figure on a fourth run: 8.31 s) | about 6.5 s |
| `python tools/verify-kernels.py` (check + drift) | 2 | 17.71, 18.01 s | about 14.9 s |

These are 20 to 40% above the reference figures. Other processes were editing and building kernels in the same tree while the timings ran, and the kernel count may have grown since the reference was taken. Per kernel the check takes 0.3 to 0.7 seconds.

### 4.4 Side by side

| Lane | Scope | Time | Against the HenType gate |
|---|---|---|---|
| HenType `--check-only` | 17 kernels, contracts proved | 9.0 s | 1x |
| HenType check + drift | plus generated Rust is current | 17.9 s | 2x |
| Local scoped gate | `fmt`, `clippy`, `nextest`, `check`; 2 to 8 crates | 66 to 140 s (125 s p50) | 14x |
| CI, PR push | `fmt` and `clippy`, whole workspace, no tests | 182 s p50, 338 s p90 | 20x |
| CI, merge queue, current warm | whole workspace, all tests, live DB | 665 s p50, 774 s p90 | 74x |
| CI, merge queue, 30 days | same | 1,104 s p50, 1,553 s p90 | 123x |

## 5. Recommendations

Ranked by time returned to a code PR. The baseline is 21.6 minutes of CI wait and 29.9 runner-minutes per landed code PR. Savings marked "estimate" are extrapolated, not measured.

| # | Change | Kind | Saves per code PR | Confidence |
|---|---|---|---|---|
| 1 | Give PR pushes a test signal before the queue | CI and HenType | 11 to 18 min for the 1 in 7 PRs that fail in the queue; 26 runner-min per avoided failure | High on the size of the problem, medium on the catch rate |
| 2 | Save caches as soon as `Cargo.lock` or the toolchain changes | CI | 5.3 min in the queue and 2.8 min on the PR, on affected runs; 1.8 min averaged over all code PRs | High |
| 3 | Get under the 10 GB cache limit | CI | Prevents repeats of 12-01 to 12-03 (5.3 min on 41 runs) | Medium: eviction fits the evidence but is not proven |
| 4 | Route the build job to the self-hosted pool once it is stable | CI | 4 to 5 min in the queue (estimate) | Low: four samples, older job layout |
| 5 | Move non-Rust steps off the critical path | CI | 0.6 min in the queue | High |
| 6 | Find the fixed 198 s in the slow live-DB job | Rust tests | 0 today; up to 2 min once item 4 or 5 lands | Medium |
| 7 | Share one build between the three parallel jobs | CI | 0 wall-clock; 1 to 3.5 runner-min per full run | Medium |

### 5.1 Give PR pushes a test signal (CI and HenType)

A code push to a PR runs `fmt`, `clippy` and the quick non-Rust jobs. Rust tests first run in the merge queue, 18.1% of full queue runs fail there, and 16 of the 29 affected PRs needed a code fix. Each failure costs 26.4 runner-minutes, shows up 9.9 to 14.6 minutes into the job, and sends the PR through the queue a second time.

Two ways to close the gap, which work together:

- **HenType gate on every PR push.** It needs Python and the `hentype` binary, no Rust toolchain, no cache and no Postgres. At 9 to 18 seconds of work it fits in a job the size of `factory tests` (0.85 minutes), and runs in parallel with `clippy`, so it adds nothing to the 3.04-minute PR wall-clock. It only covers the 17 verified kernels, so its catch rate grows with kernel coverage. How many of the 33 test-step failures were in kernel-covered code was not measured.
- **Scoped `nextest` on PR pushes for the crates a PR touches.** Locally this is 27 to 69 seconds for 2 to 8 crates. On a 4-vCPU hosted runner with a warm cache, expect 4 to 8 minutes (estimate). That would roughly double runner use on the PR tier (226 quick runs in the window), so it trades free runner time for fewer queue ejections. The `full-ci` label already does the whole-workspace version of this; only 10 PR runs used it.

Installing `hentype` and its solver on a runner was not timed.

### 5.2 Save caches when the lockfile or toolchain changes (CI)

Caches are saved only by runs on `main`, and `ci` only runs there nightly. After the 45-crate bump on 12-20 every run for 20 hours restored a cache that matched by fallback key only. #2395 fixes cache staleness at the nightly; it does not close the gap between a lockfile change and the next nightly.

Add a small workflow on `push` to `main` with `paths: [Cargo.lock, rust-toolchain.toml]` that runs the `build` and `clippy` compile steps with `save-if: true`. Cost: about 15 runner-minutes per dependency change. Return: 320 seconds per build run and 170 seconds per `clippy` run until the next nightly. In this window that was 53 build runs and 61 `clippy` runs, 456 runner-minutes.

### 5.3 Get under the cache limit (CI)

At 10.59 GB the repository is over the default 10 GB, so GitHub is deleting least-recently-read caches. The `build` cache was missing for three days in early December, which is what eviction looks like, though the logs only show "No cache found".

- Delete PR-scoped BuildKit and `spec-lint` caches when the PR closes (one `refs/pull/2366/merge` set alone is about 675 MB).
- Fold the six launcher dry-run caches (about 2.3 GB) into fewer keys, or stop saving them from dry runs.
- Or raise the limit; GitHub charges for storage above 10 GB.

### 5.4 Self-hosted pool for the build job only (CI)

The pool ran the build job in 6.0 to 9.1 minutes when hosted runners took 17.5. The workflow already supports routing single jobs (`CI_HOSTED_JOBS`). Keeping the seconds-long jobs on hosted runners avoids the failure seen on 11-27, where quick jobs queued for up to 12 minutes behind stalled runners. This needs the cause of the 11-26 stall found first, and the estimate rests on four nightly runs of an older job layout.

### 5.5 Move non-Rust steps off the critical path (CI)

The build job is the critical path, and these steps in it do not need the build:

- `ability-mechanics generators` (16 s) and `generated doc blocks (informational)` (8 s): move to `Python contracts`, which finishes in 1.7 minutes.
- `workspace-hack is current` (6 s): move to the `clippy` job or its own quick job.
- `install clang + mold`: 8 s at the median but 17 to 30 s at p90 across four Rust jobs. The step always installs, because the hosted image has no `mold`. Fetching the `mold` release binary avoids `apt-get update`.

Together about 35 to 40 seconds off every full run.

### 5.6 The fixed 198 seconds (Rust tests)

`cargo nextest run (slow live DB)` takes 197 to 199 seconds every time. Check `tools/ci-runners/slow-live-db-tests.txt` for one test with a three-minute timer or sleep. The job is 5.7 minutes against the build job's 8.8, so this matters only after the build job gets faster. `build-lane job log tests` (75 s of the 102-second contracts job) is the same kind of item.

### 5.7 One build for three jobs (CI)

Since 12-14 the slow live-DB and lab-chaos jobs each restore the dependency cache and compile the workspace crates again (68 s and about 100 s warm, 136 to 254 s stale). `cargo nextest archive` in the build job would remove that, but those jobs would then wait for the build, so wall-clock does not improve. On free hosted runners this is not worth doing. Revisit if the jobs move to the self-hosted pool.

### 5.8 What not to change

- Docs-only detection works: 258 runs at 0.48 minutes.
- `fmt` (0.52 minutes) and the recast hydrate step (under 3 seconds) are not bottlenecks.
- The background schema load already hides Postgres setup behind the compile.
- Coverage is nightly-only and gates nothing; its 21 runner-minutes a night are not on any PR's path.

## 6. Method and limits

- **Sources.** `gh api` against `repos/SandboxServers/Cimmeria/actions/runs` (3,701 runs, fetched in daily slices to stay under the 1,000-result cap), `.../runs/{id}/jobs` with steps for all 723 `ci` and 66 `coverage` runs, job logs for nine jobs to read cache hit lines, the cache list and usage endpoints, and the commit list for `test.yml`. Read-only throughout.
- **Durations.** Run wall-clock is run creation to last job completion; it matches `updated_at` within one second at p99. Job time is start to completion. Per-job tables use successful jobs only. All 723 `ci` runs are first attempts.
- **Percentiles** use linear interpolation. Small samples are labelled with n.
- **Cache state** is inferred from the restore step's duration (under 4 seconds means nothing was downloaded) and confirmed against job logs for the sampled runs.
- **Local numbers** come from the build lane's own metrics. `cargo` was not run for this audit, so there is no local full-workspace build or test time.
- **Not done:** per-job data for workflows other than `ci` and `coverage`; the cause of the 11-26 runner stall; the cause of the early-December cache loss; which queue failures were in kernel-covered code; the organisation's Actions plan.

## 7. Machine-readable summary

```json
{
  "window": {"start": "2026-11-21T21:03:02Z", "end": "2026-12-21T21:03:02Z"},
  "runs": {"all_workflows": 3701, "ci": 723, "ci_success": 671, "ci_failure": 43, "ci_cancelled": 9},
  "ci_wall_min": {
    "pr_docs_only": {"n": 137, "p50": 0.48, "p90": 0.84},
    "pr_quick": {"n": 222, "p50": 3.04, "p90": 5.63},
    "pr_full": {"n": 8, "p50": 14.18, "p90": 15.26},
    "merge_queue_full_30d": {"n": 199, "p50": 18.40, "p90": 25.88},
    "merge_queue_full_current_warm": {"n": 14, "p50": 11.09, "p90": 12.90},
    "nightly_full": {"n": 28, "p50": 16.53, "p90": 22.95}
  },
  "runner_min_per_run": {
    "pr_quick": {"p50": 3.83, "p90": 6.11},
    "merge_queue_full_30d": {"p50": 24.50, "p90": 32.63},
    "merge_queue_full_current_warm": {"p50": 25.89, "p90": 28.69},
    "nightly_full": {"p50": 40.10, "p90": 58.46},
    "total_ci": 8149
  },
  "per_landed_code_pr": {"n": 166, "runner_min_p50": 29.9, "runner_min_p90": 53.8, "ci_wait_min_p50": 21.6, "ci_wait_min_p90": 29.7},
  "jobs_min": {
    "build_and_test": {"p50_30d": 17.90, "p90_30d": 26.01, "p50_current": 10.54, "p90_current": 15.09},
    "llvm_cov_live_db_in_ci": {"p50_30d": 10.93, "p90_30d": 16.42},
    "llvm_cov_workspace_in_ci": {"p50_30d": 10.20, "p90_30d": 13.68},
    "llvm_cov_live_db_coverage_yml": {"p50": 13.07, "p90": 15.31},
    "llvm_cov_workspace_coverage_yml": {"p50": 8.10, "p90": 12.44},
    "live_db_slow": {"p50_30d": 5.67, "p90_30d": 7.80},
    "lab_chaos": {"p50_30d": 4.75, "p90_30d": 7.64},
    "clippy": {"p50_30d": 2.68, "p90_30d": 4.96, "p50_current": 2.80, "p90_current": 6.22},
    "python_contracts": {"p50_30d": 1.70, "p90_30d": 1.92},
    "factory_tests": {"p50_30d": 0.85, "p90_30d": 1.08},
    "fmt": {"p50_30d": 0.52, "p90_30d": 0.60},
    "overlay_lua": {"p50_30d": 0.42, "p90_30d": 0.60}
  },
  "weekly": [
    {"week": "11-23..11-30", "ci_runs": 92, "mq_full_p50": 17.88, "mq_full_p90": 27.10, "pr_quick_p50": 4.79, "pr_quick_p90": 8.13, "build_job_p50": 17.02, "clippy_p50": 2.77, "runner_min_per_full_run": 23.2, "mq_fail_rate": 0.167},
    {"week": "11-30..12-07", "ci_runs": 407, "mq_full_p50": 20.73, "mq_full_p90": 26.70, "pr_quick_p50": 2.92, "pr_quick_p90": 3.62, "build_job_p50": 20.48, "clippy_p50": 2.67, "runner_min_per_full_run": 26.0, "mq_fail_rate": 0.164},
    {"week": "12-07..12-14", "ci_runs": 134, "mq_full_p50": 16.87, "mq_full_p90": 21.05, "pr_quick_p50": 2.93, "pr_quick_p90": 3.25, "build_job_p50": 16.71, "clippy_p50": 2.62, "runner_min_per_full_run": 22.7, "mq_fail_rate": 0.186},
    {"week": "12-14..12-21", "ci_runs": 87, "mq_full_p50": 12.03, "mq_full_p90": 16.93, "pr_quick_p50": 4.29, "pr_quick_p90": 12.79, "build_job_p50": 10.58, "clippy_p50": 2.80, "runner_min_per_full_run": 28.3, "mq_fail_rate": 0.273}
  ],
  "cache": {"repo_bytes": 10593748056, "build_no_cache_runs": 53, "build_no_cache_runs_dec_01_to_03": 41, "build_runs": 201, "cargo_build_s_cold": 518, "cargo_build_s_warm": 198, "clippy_slow_runs": 61, "clippy_runs": 449, "clippy_s_stale": 275, "clippy_s_warm": 104},
  "merge_queue_failures": {"full_runs": 199, "failed": 36, "rate": 0.181, "runner_min_per_failure": 26.4, "prs_affected": 29, "prs_needing_a_fix": 16},
  "local": {
    "cpu": "AMD Ryzen 9 5900X 12c/24t", "ram_gb": 64, "disk": "Samsung 990 PRO 2TB NVMe",
    "hosted_runner": {"vcpu": 4, "ram_gb": 16},
    "hentype_check_only_s": {"p50": 9.04, "min": 8.13, "max": 9.12, "runs": 3, "kernels": 17},
    "hentype_check_plus_drift_s": {"p50": 17.86, "min": 17.71, "max": 18.01, "runs": 2},
    "scoped_gate_s": {"p50": 125.5, "min": 65.9, "max": 140.3, "runs": 5},
    "fmt_s_p50": 1.7, "clippy_scoped_s_p50": 33.4, "nextest_2_crates_s_p50": 33.5, "nextest_5_to_8_crates_s_p50": 65.1, "check_server_s_p50": 31.5
  },
  "comparison_s": {"hentype_check_only": 9.0, "hentype_check_plus_drift": 17.9, "local_scoped_gate": 125.5, "ci_pr_quick_p50": 182, "ci_pr_quick_p90": 338, "ci_merge_queue_current_warm_p50": 665, "ci_merge_queue_current_warm_p90": 774, "ci_merge_queue_30d_p50": 1104, "ci_merge_queue_30d_p90": 1553}
}
```
