# event-factory: amendments to existing packets (merge pass, 2026-12-12)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-14
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [wave 1L](packets-wave1L.md), [guards](packets-guards.md), [wave 2](packets-wave2.md), [wave 3](packets-wave3.md), [waves 4 and 5](packets-wave4.md), [loop safety](loop-safety.md), [work graph](work-graph.md)

The merge pass folded [loop-safety.md](loop-safety.md) (LS) and [work-graph.md](work-graph.md) (WG) into the EF plan. This file holds every change to a packet written before the merge. Each amended packet carries a one-line pointer here, and **the amendment is part of its spec and its review**. Where this file and an older packet disagree, this file wins. Small in-place edits (EF-05, EF-06, EF-09, EF-10, EF-11, EF-12 and the wave 4/5 order) are already made in the packet text.

## A0. Rulings that settle conflicts between the notes

| # | Conflict | Ruling |
|---|---|---|
| R1 | work-graph § 6.5 wants Dispatcher runs on a person's issue close, reopen and unlabel; loop-safety S1 allows only `issues.labeled` | **S1 wins.** `issues.labeled` with `factory:go`, `factory:hold`, `factory:ready`, `factory:draft` or `factory:resplit` (person only, S2) routes to `schedule`. A person's close, reopen or unlabel is picked up by the hourly sweep, which runs `schedule`. For an instant pass the owner runs `gh workflow run "Factory: Dispatcher" -f command=schedule`. |
| R2 | loop-safety § 10 says split depth at most 2; the owner's Q3 ruling says one level | **One level** (`split_depth` 1). EF-52 (split-apply) and EF-65 (split stage) enforce depth ≤ 1. |
| R3 | work-graph says `FACTORY_SLOTS` | The variable is `FACTORY_MAX_CONCURRENT` everywhere (C2). `graph.toml` `max_concurrent` may not exceed it. |
| R4 | label counts: loop-safety says 33, work-graph says 32 to 42; EF-01 already has 35 | EF-01 ships **36** (`factory:breaker` added). EF-46 adds the ten graph labels: **46**. |
| R5 | LG7 and the Dispatcher's own `issues.labeled` writes | LG7 counts only **non-skipped** edges. A bot-guarded listener (S2) makes the edge skipped, so the Dispatcher's label writes are no self-edge. |
| R6 | LG8 against cycles whose workflows do not exist yet | A `cycles` entry is **active** only when every file in its `path` exists. Inactive entries are ignored: not stale, and their `test` is not checked. |
| R7 | LG11 wording | LG11 fails on a workflow that listens to `workflow_run` **of** `Factory: Dispatcher` or `Factory: Watchdog`. The Dispatcher itself may listen to `workflow_run` of stages (§ 5.2). |
| R8 | `create_issue` in both `GhGuardCli` (LS-06) and `GhGraphCli` (WG-01) | One signature in both: `create_issue(self, title: str, body: str, labels: list[str], type_name: str \| None = None) -> int`. Callers pass keywords. Both clients subclass `gh.GhCli` with its constructor `(repo, runner=subprocess_runner)`. |
| R9 | the watchdog's `vars.FACTORY_APP_BOT` | Use the existing `vars.FACTORY_BOT_LOGIN` (M1). No new variable. |
| R10 | what "the implement stage" is before P3 | The scheduler starts the first enabled stage in `stages.json` with `"graph": true`. None exists until P3, so a pass only claims nothing and records "would start #n" in the ledger. EF-U4 checks those lines. |
| R11 | LG14 clause 3 (a writer's `writes_paths` overlap a push listener's `paths`) also fires on harmless one-way pushes | It fires only when the listener can reach the writer over non-skipped edges **and** no active cycle entry holds both. |
| R12 | LG14 clause 2 ("a push to `main` has no `paths`") against upkeep, which must see every push to `main` | `factory-upkeep.yml` is exempt (`PUSH_MAIN_ANY_PATH` in `loopguard.py`). Upkeep is bounded by its `run-cap` cycle entry. |
| R13 | `regen-docs.yml` matches the factory glob but has no `generation` input (LG13) | EF-39 adds the input (string, default `"0"`) and `run-name: "regen-docs #0 g${{ inputs.generation \|\| '0' }}"`. The breaker ignores `#0` for per-issue counts. EF-57 adds the `Factory-Generation` trailer. |
| R14 | `senpai-review.yml` mints an App token on `pull_request` `labeled` with no bot guard (LG5) | EF-39 prepends `github.event.sender.type != 'Bot' &&` to the `review` job's `if:` and adds its manifest entry (`app`; emits `issue_comment.created`, `issue_comment.edited`, `pull_request.unlabeled`). D-EF45. |
| R15 | LG13 against the watchdog, which takes no generation | `factory-watchdog.yml` is exempt from LG13. It never dispatches (LG12). |
| R16 | the Dispatcher listens to `pull_request_target` `closed`, which its own merges cause | `has_bot_guard(if_expr, event)` is event-aware: a guard written `github.event_name != 'X' \|\| <guard>` applies only to event X, and `sender.login != vars.FACTORY_BOT_LOGIN` counts as a guard. `pull_request.<type>` emits also reach `pull_request_target` listeners. EF-58 adds `(github.event_name != 'pull_request_target' \|\| github.event.sender.login != vars.FACTORY_BOT_LOGIN)` to the Dispatcher's job `if:`; EF-59 adds the emits `pull_request.closed` and `push:factory/c*-w*` to its manifest entry. A bot merge (EF-54 `waves.merge_packet`) closes the packet issue in-process instead; its caller is the review stage's apply (P3, D-EF47). |
| R17 | LG2 caps for jobs § 6.4 does not list | `factory-research.yml` job `agent` 70; a stage workflow's job `agent` = its `stages.json` `timeout_minutes` + 5; `prepare`, `apply` and `factory_finish` 10; any other job in a factory or loop-capable workflow needs a `timeout-minutes`, any value. If gh aw omits a timeout in a lock, EF-25 patches it in. |
| R18 | work-graph § 10.1 has upkeep listen to pushes on `factory/c*-w*`, which its own rebase pushes would re-trigger | `factory-upkeep.yml` listens to `push` on `main` only, plus its hourly schedule. An integration branch that moved is caught by the hourly pass. Upkeep never pushes `main`, so it has no self-edge. |
| R19 | the breaker's 24-hour per-issue count against its 5-page listing | `breaker-check` lists runs created in the last 24 hours, at most 5 pages. The listing trips as truncated only when its oldest run is newer than 60 minutes ago (the hour itself is incomplete). Per-issue 24-hour counts use what was fetched. |
| R20 | loop-safety Q3 defaulted to factory-branch CI on the colo runners with a cap (60 jobs and 120 job-minutes per hour); the owner ruled the opposite (D-EF39, 2026-12-12) | **Factory heads never reach the colo.** CI on `factory/*` branches runs on GitHub-hosted runners only; factory code reaches the colo only in the merge queue after owner approval. Both colo caps are removed, and nothing else needs them (the workstation research runner has its own bounds). Routing, lint rule LG15 and a zero-tolerance `colo-runner` tripwire replace them: [A15](#a15-d-ef39-factory-heads-never-reach-the-colo-runners). |
| R21 | EF-38 review: LG9 reports the `gh workflow run` dispatches in `release-on-comment.yml` (`release-container.yml`) and `launcher-release-on-comment.yml` (`launcher-release.yml`), and EF-39's manifest had no entries for them | **Declare them; LG9 stays identity-blind.** A `GITHUB_TOKEN` dispatch does start a run, so the edge is real. EF-39 step 1 adds both as `token` entries whose only emit is the dispatch (their `gh pr comment` writes use `GITHUB_TOKEN` and start nothing). EF-39 step 3's bot and marker guards make every factory comment a skipped edge, so only a person with write access cuts a release, never the factory. No cycle: neither release workflow has an entry or listens to anything the factory emits. |
| R22 | EF-38 review: LG12 cannot tell an absent or `write-all` `permissions` from `{}`, because EF-35 turns any non-mapping into `{}` | LC1 widens `Job.permissions` and `Workflow.permissions` to `dict \| str \| None`: `None` when absent or empty, the mapping, or the scalar text. LG12 requires the watchdog's workflow `permissions` to equal `{}` and rejects a scalar job `permissions`; a job with none inherits the workflow's `{}`. The EF-38 fix pass makes the change in `loop_graph.py`, `loopguard.py` and their tests in one commit. No other module reads `permissions`. |

## A1. G6 fan-out and the generation counter (D-EF41)

Work-graph G6: a bot's close never fans out on its own, so every bot job that closes or unblocks issues must end with a scheduler pass. Loop-safety: every factory dispatch carries a generation and nothing dispatches itself. Both hold under these rules:

1. **In-process inside the Dispatcher.** `close`, the tracking-close and `sweep` run inside the Dispatcher job, so they call `schedule.run(...)` **in-process**, passing their own generation. The Dispatcher never dispatches `factory-dispatcher.yml` (S6, LG7).
2. **A schedule pass dispatches only stages.** It never dispatches the Dispatcher, materialize, split-apply or itself. It passes `generation=str(hop_g)` to each stage it starts. Wave and campaign closes ask for one regen through `fanout.request_regen`.
3. **Outside the Dispatcher, one G6 dispatch, only after a write.** materialize, split-apply and any stage apply that closes an issue end with `fanout.dispatch_schedule(gh, settings, generation=g, advanced=<bool>, wrote=<bool>)`. It dispatches `factory-dispatcher.yml` with `{"command": "schedule", "generation": str(next_generation(g, advanced))}` **only when `wrote` is true**. A run that changed nothing dispatches nothing (S9), and that alone stops a no-progress loop.
4. **What counts as progress.** `advanced` is true when the job closed an issue as completed, created or linked children, or merged a PR. Otherwise false, so the next hop gets `g + 1`.
5. **Hop generation in the router (EF-10).** A person's `issues` event or the hourly schedule gives `hop_g = 1`. A `workflow_dispatch` gives `next_generation(int(inputs.generation or 0), False)`. A `workflow_run` parses `g` from the stage run's `display_title` (no `g<k>` on a factory title counts as `max_generation + 1`), then `hop_g = next_generation(g, conclusion == "success")`. Admit and schedule receive `hop_g`.
6. **Refusal.** The Dispatcher's breaker step runs `breaker-check --generation <inputs.generation or 0>`. The route refuses a `workflow_run` hop with `hop_g > max_generation` (`status=refused reason=generation`, the issue escalated as `generation-unknown` or `generation`, exit 4).
7. **Manifest bounds** (`.github/factory/loop-graph.json`): Dispatcher ↔ each stage lock and research is `state-transition`. Split lock → Dispatcher → split lock is `generation`. Upkeep ↔ `test.yml` is `run-cap`. materialize → Dispatcher has no back edge (the Dispatcher never dispatches materialize and never pushes to `main`), so it is no cycle.
8. **Debounce.** The Dispatcher's `factory-dispatcher` concurrency group keeps one running and one pending, so a burst of G6 dispatches collapses to one pass (S8).
9. **Kill switch.** A dispatched `schedule` runs during a stop (manual commands must work), but it starts nothing when `settings.enabled` is false. It still writes mirrors and closes finished trackers.

## A2. EF-01 (config, CLI and config files)

1. `labels.json` gains `{"name": "factory:breaker", "color": "b60205", "description": "The factory circuit breaker tripped; this open issue is the latch."}` after `factory:usage`. The `load_labels` test asserts it and **36 in total**.
2. C1 gains three rows. `COMMANDS` holds 15 commands, and the parser test covers all 15:

   | Command | Module, function | Arguments | Client |
   |---|---|---|---|
   | `loop-lint` | `loopguard.run` | `[--root DIR]` | none |
   | `breaker-check` | `breaker.run` | `[--latch-only] [--generation N] [--reset-plan]` (`N` int, default 0) | guard |
   | `watchdog` | `watchdog.run` | none | guard |

3. `admit` gains `[--generation N]` (int, default 0).
4. `factory.py` gains `CLIENTS: dict[str, tuple[str, str]] = {"breaker-check": ("gh_guard", "GhGuardCli"), "watchdog": ("gh_guard", "GhGuardCli")}`. In `main`, when `gh is None` and the command is in `CLIENTS`: import that module (a missing module gives the C1 not-implemented line with `command=<module>`, return 2), then `gh = cls(settings.repo)`. `NEEDS_GH` is unchanged. One more CLI test: `breaker-check` with `gh_guard` missing returns 2 with the not-implemented line.
5. `factory-checks.yml`: under `permissions:`, add the one line `concurrency: {group: "factory-checks-${{ github.ref }}", cancel-in-progress: true}`. The job keeps `timeout-minutes: 10`.

## A3. EF-04 (admit)

- Admit dispatches with `{"issue": str(n), "generation": str(args.generation)}`. Test 1 asserts the generation input.
- Test 7 (`Blocked by: #2` body lines) stays for P0 and P1. **EF-56 replaces the body-line check** with the native `blockedBy` query, and factory items never carry body-line blockers (work-graph § 5.2). C6's `factory:blocked` row now says so.

## A4. EF-05 and EF-06

- EF-05: the release title pattern accepts an optional ` g<k>` suffix, and the sweep compares titles with that suffix stripped. Already edited in work-packets.md.
- EF-06: the sync test expects **36** `create` lines and 36 `create_label` calls. Already edited.

## A5. EF-09 and EF-22 (apply and finish writers)

- Every write goes through an S9 helper: add a label only if absent, remove only if present, post a marker comment only if no comment with the same marker exists. A second apply over the same `factory-out/` makes **zero** calls (assert `fake.calls == []` after the second run).
- Never write `factory:go`.
- The workflow runs `breaker-check --latch-only` before apply (EF-11, EF-24).

## A6. EF-10, EF-11 and EF-12

Already edited in packets-wave2.md: the sender guard, the `generation` input and `run-name`, the breaker step, the router's hop generation (A1.5), the manifest check, and the structural assertions.

## A7. EF-13 and EF-34 (runbook)

Add these runbook sections: **Circuit breaker** (what trips it, the open `factory:breaker` issue, and re-arm per loop-safety § 6.1: read, fix, `breaker-check --reset-plan`, run the printed `gh workflow enable` lines, close the issue, set `FACTORY_ENABLED=true`); **Watchdog** (its 15-minute schedule, a red run means alert, and the off switch `gh variable set FACTORY_WATCHDOG --body off`); **Reading `loop-lint`** (one line per finding, `LG<n> <file>:<job>`, and the rule table link). Add a doc-update-map row: "`.github/factory/loop-graph.json` or a new factory workflow → the manifest entry and `loop-lint`". EF-34 adds the quota trip row (EF-44).

## A8. EF-21 (lockguard)

lockguard also rejects a compiled lock with `issue_comment` or `issues` in `on:`, a reaction or status-comment step, or an App-token step outside the `factory_finish` job. Three more tests, one per rejection. This overlaps LG10 on purpose.

## A9. EF-23, EF-24 and EF-25 (gh aw sources and lock)

- The Triage source takes the inputs `issue` and `generation`. `run-name: "Factory: Triage #${{ inputs.issue }} g${{ inputs.generation }}"`.
- prepare runs `breaker-check --generation "$FACTORY_GENERATION"` first; apply runs `breaker-check --latch-only` first.
- `shared/factory-base.md` has no `bots:`, `reaction`, `status-comment` or comment triggers.
- EF-24 confirms that gh aw v1.4.8 carries `run-name` into the lock. If it does not, EF-25 patches it in. `loop-lint` must exit 0 on the compiled lock.

## A10. EF-26 (owner-actor check)

Unchanged scope. It relies on EF-10's sender guard and adds the `label_events` actor check for `factory:go`.

## A11. EF-27 (quota)

Add two public functions, which EF-44 uses:

```python
def used_pct(gh, settings, now) -> tuple[int, int]     # (5-hour %, 7-day %) of FACTORY_QUOTA_5H / _7D, from the same rows state() sums; only rows at or before now count
def record_trip(gh, settings, reason: str, now) -> bool # appends "<!-- factory:breaker-trip at=<iso> reason=<r> -->" to the ledger body; False if already present for this hour
```

Two more tests: `used_pct` on a ledger with 100 of 200 → `(50, ...)`; a second `record_trip` in the same hour makes no edit.

## A12. EF-30, EF-32 and EF-33 (research)

- `factory-research.yml`: inputs `issue` and `generation`; `run-name: "Factory: Research #${{ inputs.issue }} g${{ inputs.generation }}"`; concurrency group `factory-research` (false); agent job `timeout-minutes: 70`; prepare runs `breaker-check --generation`; apply runs `breaker-check --latch-only`; a `loop-graph.json` entry (`identity: app`, `emits: ["issue_comment.created", "issues.labeled", "issues.unlabeled"]`).
- `FACTORY_RESEARCH_DAILY` (default 3): EF-32's admit refuses a fourth research start in 24 hours (`status=skip reason=research-daily`). The breaker's `runs_per_hour["factory-research.yml"]` is 2 (EF-36 default).
- EF-32 now ships in wave 5 (merge order 32, 33, 34), so wave 4 stays at six packets.

## A13. EF-U0 (P0 dry run)

New preconditions: `factory-watchdog.yml` has at least one green scheduled run on `main`, the `loop-lint` job is green on `main`, and owner step M9 is done. A new row: during the run, `breaker-check` prints `status=ok` in every Dispatcher log.

## A14. EF-20 (close-out)

Close-out waits for EF-U1 and EF-U4. If wave G3 has not merged by then, EF-20 hands G3 and EF-U5 over to the P3 campaign in its PR body, and the ledger marks them `BlockedDependency` (P3).

## A15. D-EF39: factory heads never reach the colo runners

The owner's ruling (2026-12-12): PR CI on factory-pushed branches runs on GitHub-hosted runners only, never on the colo self-hosted runners (`cimmeria-linux`, `cimmeria-linux-quick`, `cimmeria-windows`). Code reaches the colo only in the merge queue, after owner approval. The first draft (loop-safety Q3 default) kept factory CI on the colo under a cap; this section replaces it. Design § 4.5 already asked for this routing, but no packet implemented it until now.

**How a factory head is told apart.** By its branch name: every factory PR head and integration branch is under the reserved prefix `factory/` (EF-60's `factory_prs()` and EF-62's `pr_of` already select on it). The existing CI routing expressions decide per job, so each gains the term `startsWith(github.head_ref || github.ref_name, 'factory/')`. `github.head_ref` is the PR head on `pull_request` runs; `github.ref_name` is the ref of a `push` or `workflow_dispatch` run. The merge queue (`gh-readonly-queue/main/...`), pushes to `main` and schedules do not match and stay on the colo. A factory PR cannot remove the term: design § 5.6's forbidden paths and EF-64's diff scan reject factory diffs under `.github/`.

| Packet | Change (already written into its spec) |
|---|---|
| EF-36 | `loop-limits.json` drops `self_hosted_jobs_per_hour` and `watchdog.self_hosted_job_minutes_per_hour`, and gains `colo_runner_labels` (a list, no env override). |
| EF-69 (new, wave 1L) | Adds the routing term to the 27 colo `runs-on` expressions in 14 workflows, updates their comments and `tools/ci-runners/README.md`, and writes `loopguard_runners.py`, rule **LG15**: a factory job may not name a colo label, `self-hosted`, `cimmeria-lab` or a `${{ }}` expression, except the research agent on exactly `self-hosted, Windows, cimmeria-lab`; no other job may use `cimmeria-lab`; a colo job in a workflow a factory head can trigger must carry the routing term unless its `if:` limits it to `refs/heads/main`. |
| EF-39 | Starts after EF-69. Wires `check_runners` into `loopguard.run`; repo test 4 strips the term from `test.yml` and expects LG15. |
| EF-40 | `GuardJob` gains `labels: tuple[str, ...]` from the Jobs API; `FakeGuard.add_job` gains `labels=`. |
| EF-41 | `Verdict.self_hosted` becomes `colo_jobs` and `colo_runs`. One factory-caused job with a colo label trips `colo-runner`, and `trip` also cancels those runs. Test 11 is rewritten: a colo job trips; `cimmeria-lab` and merge-queue jobs do not count. |
| EF-42 | Metric `self_hosted_minutes_1h` becomes `colo_jobs_1h`; it trips at 1 and takes no part in the 50% alert. |
| EF-33 | Test 15 stands; LG15 repeats it in `loop-lint`. |

**Why no cap is kept for the workstation runner.** `factory-research.yml`'s `agent` job on `cimmeria-lab` is the only self-hosted factory job, and it is already bounded: `runs_per_hour["factory-research.yml"]` 2, `FACTORY_RESEARCH_DAILY` 3, the `factory-research` concurrency group (one at a time), the 70-minute LG2 cap, the watchdog's 2× per-workflow check and `watchdog.factory_run_minutes_per_day`. A separate job or job-minute cap would add nothing.

Wave 1L grows to six packets (merge order 35, 36, 37, 69, 38, 39).

## A16. EF-03 ruling 1: resume line and fake fidelity

The EF-03 pass-1 review ended on `decision` (2026-12-12). Rulings, already written into the packet text:

1. **C5 default resume line is per kind.** The old single line told the reader to remove `factory:needs-human` even when `owner` or `uat` had set `factory:needs-owner` or `factory:needs-uat`. The default now names `KINDS[kind]` with a kind-specific first step (C5 table). The `human` text is byte-identical. Callers that rely on the default for `owner` (EF-50 materialize, EF-52 split-apply) need no change.
2. **`FakeGitHub` records a write exactly when `GhCli` sends one.** A non-empty `add_labels` always records one call, even when nothing is new, so the A5 "second run makes zero calls" assertions catch a writer that re-adds a label without reading first. `remove_label` on an unknown issue records and returns, as `GhCli` swallows the 404. `add_labels`, `comment` and `close_issue` on an unknown issue still raise 404, as GitHub does.
3. **EF-04's waiting-on-a-person comment** names the label from `escalate.KINDS` instead of typing `factory:needs-*`, which EF-03's guard test would reject in `dispatcher_admit.py`.
