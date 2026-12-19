# Event factory: loop safety

- **Type:** design addendum (explanation and reference) for the event-factory campaign.
- **Audience:** the architect re-slicing `work-packets.md`, the packet-coders who build the LS packets, and the owner.
- **Updated:** 2026-12-12.
- **Companions:** [design.md](design.md) (§ 4.4 stage shape, § 5.4 triggers, § 5.7 kill switch), [work-graph.md](work-graph.md) (G6, § 10 upkeep, § 11), [gh-aw-claude-swap.md](gh-aw-claude-swap.md), [work-packets.md](work-packets.md).
- **Status:** design only. Nothing here is built or tested. The worked example in § 2 is reconstructed from the sample factory's workflow files and its own measurements. The local copies hold no run logs from the 65,000-minute day (the figure comes from the owner).
- **Owner rulings (2026-12-12):** Q1 No, Q2 Yes and Q4 Yes, as the § 11 defaults. Q3 (D-EF39) **changed** the plan: PR CI on factory-pushed branches runs on GitHub-hosted runners only, never on the colo runners. Code reaches the colo runners only in the merge queue, after owner approval. § 6.6 and [amendments A15](amendments.md#a15-d-ef39-factory-heads-never-reach-the-colo-runners) carry the result: the colo job cap is replaced by routing, a lint rule (LG15) and a zero-tolerance tripwire.

> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

## 1. Summary

- The sample factory burned its minutes because of three things working together. Its triggers fired on any comment or label, with no filter on who made it. Its role gate let the factory App's own bot through. And its jobs wrote the same kind of event that started them. Every run completion fed the Dispatcher a second time.
- Cimmeria is public, so hosted minutes cost nothing. Several other resources are finite:
  - the colo self-hosted runners (`cimmeria-linux`, `cimmeria-linux-quick`, `cimmeria-windows`) that human PR CI and the merge queue use. Factory-pushed branches never run on them (D-EF39, § 6.6);
  - the workstation runner `cimmeria-lab`, which runs research;
  - the Claude subscription windows (5-hour and 7-day);
  - the API rate limits (App installation 5,000 per hour, `GITHUB_TOKEN` 1,000 per hour per repo);
  - the free plan's 20 concurrent hosted jobs. A storm starves real CI and the merge queue.
- The design already avoids comment triggers (design § 5.4). It still has four gaps:
  - EF-10's Dispatcher `if:` has no sender filter, although README F3 claims one.
  - The Dispatcher → stage → `workflow_run` → Dispatcher cycle is intended, but only label state bounds it.
  - The G6 bot dispatches and the upkeep → CI → upkeep chain need explicit caps.
  - The two existing `/release` comment workflows have no bot guard.
- The defences come in three layers:
  - structural rules that a mandatory lint enforces (`loop-lint`, wave 1);
  - in-band runtime checks: a circuit breaker, a generation counter and per-issue caps (wave 2);
  - an independent watchdog that uses only `GITHUB_TOKEN` (wave 2, live before the first real run, EF-U0).
- New packets: LS-01..LS-10. § 10 lists the amended acceptance criteria for 24 EF and WG packets.

## 2. Worked example: the sample factory's comment storm

### 2.1 What the files show

| Evidence | Where |
|---|---|
| The router `Agentic Commands` triggers on `issues: [labeled]` and `issue_comment: [created, edited]`. Its single job has **no `if:`**, holds `issues`, `pull-requests` and `actions` **write**, and runs on `ubuntu-slim` with a 15-minute timeout. Every comment and every label in the repo, from anyone (bots included), starts a billed job. | `D:\temp\gh-aw-demo-web-main\.github\workflows\agentic_commands.yml` lines 38-55 |
| Every stage lists the factory App's bot under `bots:` next to `roles: [admin, maintainer, write]`. A label or comment the App makes passes the stage's role gate. | stage `.md` frontmatter, the same folder |
| The Finisher's `/finish` trigger is decentralized: "every PR comment starts the entry". | `factory-finisher.md` |
| The Dispatcher listens to `issues: [labeled, unlabeled, closed]`, `pull_request: [closed]` and `workflow_run` on **8** stage workflows. | `factory-dispatcher.yml` lines 15-38 |
| The admit job's filter includes `factory:ready` and `factory:blocked`, and admit writes those same labels (back-off at lines 403-409, queueing at 436-443). It has no sender filter. | `D:\temp\gh-aw-factory-main\.github\workflows\dispatcher.yml` lines 108-112 |
| A cross-repo hand-off dispatches the other repos' Dispatchers with `poked: true`, which only stops the *direct* reply hand-off. | `dispatcher.yml` lines 384-389 and 447-452 |
| "Stages now post their own status comments ... with the run's GITHUB_TOKEN, so the post and the edit do not wake the slash-command stages." Verify is the exception: it writes with the App token, "so the App's comment events start the usual skipped slash-command runs there." | `D:\temp\gh-aw-factory-main\docs\factory\pipeline.md` lines 92-135 |
| "Each skipped stage run also completes, which starts a skipped Dispatcher run." Before v0.1.9 a consumer showed 386 of 600 runs skipped. Measured: 590/311/551 Dispatcher runs in three repos, 466/250/397 of them skipped; 202 of 206 cancelled stage runs had no jobs; "the floor is about 1 minute per event". | `pipeline.md`; `docs\factory\billed-minutes.md` |

### 2.2 The reconstructed loop

1. A person adds `factory:plan` (or comments `/plan`). The router bills a job and dispatches the Plan stage.
2. The stage writes labels and comments with the App token. Before the "now ... GITHUB_TOKEN" fix in `pipeline.md`, its status comments were App-made too. Verify's still are.
3. Each App comment fires `issue_comment.created`. The router (no `if:`) bills another job, and every decentralized slash-command workflow starts a run. Each status comment edited in place fires `issue_comment.edited`, which the router also hears.
4. Each App label fires `issues.labeled`, which reaches the router, the Dispatcher and every `label_command` stage. Because the App bot is in `bots:`, an App-applied stage label starts a **real agent run** (20 to 90 minutes), not a skipped one.
5. Every stage run, skipped or not, completes and fires the Dispatcher through `workflow_run`. Admit writes `factory:ready` or `factory:blocked`, both in its own filter, so it starts another admit pass.
6. Across three repos the `poked` bit stops only the direct reply. A back-off writes `factory:ready`, which starts a fresh, un-poked admit there, and that admit hands off again.

The result: every pass bills at least one minute per unfiltered listener. Wherever an App event passes a stage's role gate, it also bills a full agent run. 65,000 minutes a day is about 45 jobs running all day, or roughly 1,000 one-hour agent runs.

### 2.3 Lessons, and the rule each one became

| Ingredient | Rule here |
|---|---|
| A trigger with no sender filter, and a job with no `if:` | S1, S2; lint LG4, LG5 |
| The bot allowed through the role gate (`bots:`) | S4; LG10; EF-21 lockguard |
| A job's output is the same kind of event as its trigger | S6; LG7, LG8 |
| Every completion fans into the Dispatcher's `workflow_run` | S7; LG11; the breaker counts non-skipped runs |
| A one-bit hand-off guard, reset by any label hop | the generation counter (§ 6.3); no cross-repo dispatch (LG9) |
| Status comments edited in place (`edited` events) | S9 idempotent writes; no listener on `edited` |
| Nothing stopped the spend once it started | the breaker (§ 6.1) and the watchdog (§ 8) |

## 3. Identities, and who wakes whom

GitHub rules this design relies on:

- An event made with `GITHUB_TOKEN` starts **no** workflow, except `workflow_dispatch` and `repository_dispatch`.
- Events made with an App token, a PAT or a deploy key (a push) **do** start workflows.
- `workflow_run` fires when any listed run completes, including a skipped one. GitHub caps a pure `workflow_run` chain at 3 levels. A dispatch starts a new chain, so that cap does not bound us.
- A job skipped by its `if:` is not billed, but its run still exists and still completes.
- A concurrency group keeps only the newest pending run (F4).
- Billing is per job, rounded up to the next minute.

| Workflow (packet) | Triggers | Write identity | Events it causes | What those wake |
|---|---|---|---|---|
| `factory-dispatcher.yml` (EF-10, WG-12) | `issues.labeled`, `workflow_run` [stages], `pull_request_target.closed`, hourly schedule, dispatch | App | labels and comments on issues and PRs; dispatches of stages, research and `regen-docs.yml`; merges into `factory/c*-w*` (WG-11); issue close | itself through `issues.labeled` (skipped once guarded); stages; regen-docs; upkeep (integration push); `/release` workflows (skipped); `senpai-review.yml` if it ever writes the `senpai` label |
| gh aw stage locks: prepare and agent jobs (EF-11, EF-24) | dispatch | `GITHUB_TOKEN`, read-only | none | none |
| `factory_finish` / apply job (EF-09, EF-22) | job in the stage run | App | labels, comments; P3: branch push, PR open; G6 `Dispatcher command=schedule` dispatch | Dispatcher (dispatch); PR CI on GitHub-hosted runners (push; D-EF39); completion → Dispatcher |
| `factory-research.yml` research job (EF-33) | dispatch | `GITHUB_TOKEN` on `cimmeria-lab` | none | none |
| research apply job (EF-33) | job | App | labels, comments | Dispatcher (`workflow_run`, labels skipped) |
| `factory-materialize.yml` (WG-12) | push `main` paths `docs/analysis/*/graph.toml`; dispatch | App | issues opened, sub-issues, blocked-by, labels, index comment; Dispatcher dispatch | Dispatcher |
| `regen-docs.yml` (WG-09) | 6-hourly schedule; dispatch (debounced) | deploy key | push to `main` (`**/*.md` only) | upkeep (push `main`); `pr-container.yml` (no: paths are `crates/**`); materialize (no: path-disjoint) |
| `factory-upkeep.yml` (WG-16) | push `main` and `factory/c*-w*`; hourly; CI `workflow_run` failure; dispatch | App | force-push to PR heads; reruns of failed jobs; fmt pushes; comments, labels; `factory-rebase-fix` dispatch | PR CI on GitHub-hosted runners (D-EF39); CI completion → upkeep |
| `factory-rebase-fix`, CI Doctor, Finisher (gh aw, WG-16) | dispatch | `GITHUB_TOKEN`; App in finish | PR head push | PR CI → upkeep |
| `factory-checks.yml` (EF-01) | `pull_request` | `GITHUB_TOKEN`, read-only | none | none |
| `factory-watchdog.yml` (LS-09) | schedule; dispatch | `GITHUB_TOKEN` | workflow disable, run cancel, one issue | **nothing** |
| `release-on-comment.yml`, `launcher-release-on-comment.yml` | `issue_comment.created` | `GITHUB_TOKEN` | a `workflow_dispatch` of a release (human-gated) | the release workflow |
| `test.yml`, `spec-touch.yml`, other PR CI | `pull_request`, `merge_group` | `GITHUB_TOKEN` | the main-red issue (no trigger) | upkeep, through `workflow_run` failure (WG-16) |

The App is never a ruleset bypass actor. The deploy key stays the only writer to `main`.

## 4. Threat model

| ID | Loop | Path | Guard today | Gap | Defence |
|---|---|---|---|---|---|
| L1 | Comment echo (§ 2) | App comment → `issue_comment` → job that comments | no factory comment trigger (§ 5.4) | the `/release` workflows have no bot or marker guard; each factory PR comment creates 2 skipped runs | S1, S2, S3; LG4..LG6; LS-04 guards both workflows |
| L2 | Label echo | App label → `issues.labeled` → Dispatcher | EF-10 filters on the label name only | **no sender filter** (F3 is untrue for EF-10) | S2 on the Dispatcher; the App never writes `factory:go` (S6) |
| L3 | Issue lifecycle | App opens or closes an issue (split-apply, materialize, breaker, close) → `issues.opened` / `closed` | no listener | none today; the sample's Dispatcher listened to `closed` | LG4 forbids `issues` types other than `labeled` in factory workflows |
| L4 | Stage completion | Dispatcher → dispatch stage → `workflow_run` → Dispatcher | label state; `FACTORY_DAILY_RUNS` | intended cycle with no explicit bound; skipped stage runs still fire `workflow_run` | allowlisted cycle (LG8) with `state-transition` bound; generation (§ 6.3); breaker |
| L5 | G6 schedule dispatch | close, materialize, split-apply → dispatch `Dispatcher command=schedule` → stages → … | none | `close` runs **inside** the Dispatcher, so a dispatch there is a self-trigger | S6: in-process `schedule` in the Dispatcher; LG7 rejects a self-edge |
| L6 | Check events | App or gh aw creates a check run → `check_run` / `check_suite` / `status` | no listener | none | LG4 forbids those triggers |
| L7 | CI repair chain | upkeep, CI Doctor or Finisher push → PR CI (hosted, D-EF39) → `workflow_run` failure → rerun or repair push → CI | caps: Finisher 2, CI Doctor 2, rerun once | "once per run" is not keyed to `run_attempt` | run-cap keyed (PR, head SHA); rerun only if `run_attempt == 1`; allowlisted cycle |
| L8 | Rebase pushes | push `main` (merges, regen-docs) → upkeep → force-push PR heads → CI on hosted runners (D-EF39) | conflict-only selection (§ 10.1) | push-triggered upkeep has no workflow-level group | S8: `factory-upkeep` group, cancel false; per-PR caps; the `colo-runner` tripwire if routing ever fails (§ 6.6) |
| L9 | Integration merges | App merge into `factory/c*-w*` → upkeep (push filter) → sibling rebases → CI | none | if upkeep ever pushes to `factory/c*-w*`, that is a self-loop | S6, LG14: a writer never pushes to its own push filter |
| L10 | regen-docs | Dispatcher → regen-docs → deploy-key push `main` → upkeep, materialize | path filters | a path overlap would close a loop | `writes_paths` in the manifest; LG14 path disjointness; regen never gets a `push` trigger |
| L11 | Ledger updater | Dispatcher edits the sticky ledger → `issue_comment.edited` | no `edited` listener | none | S9: edit only on changed content |
| L12 | Sub-issue and blocked-by changes | no Actions event (G4) | none needed | a future `sub_issues` trigger | LG4 forbids unknown triggers in factory workflows |
| L13 | Scheduler dispatches | hourly schedule or sweep → claim → dispatch | slots, daily runs | no hop bound | generation; a schedule pass never dispatches the Dispatcher |
| L14 | gh aw safe outputs and activation | activation reactions, status comments, safe-output jobs with an App token | staged safe outputs; dispatch-only triggers | gh aw defaults could add `reaction` or `status-comment`, or an App on a safe-output job | LG10 and EF-21: no `reaction`, `status-comment`, `bots:`, `slash_command`, `label_command`; App tokens only in `factory_finish` |
| L15 | Split recursion | review `too-large` → split-apply creates children (App) → G6 schedule → child review `too-large` → … | WG-13 continuation counters | no depth cap | split depth at most 2 (a split child sits 3 deep); generation |
| L16 | Research tier | Dispatcher → research on `cimmeria-lab` → apply → `workflow_run` → Dispatcher | group `factory-research` | no hourly or daily cap | breaker limit 2 per hour; `FACTORY_RESEARCH_DAILY` 3 |
| L17 | Cross-repo hand-off | the sample's `poked` ping-pong | single repo | a future second repo | LG9 forbids `--repo`, `-R` and `repos/<other>/` dispatches |
| L18 | The guards themselves | breaker issue (App) → `issues.labeled` → Dispatcher; watchdog writes | none | an App-made breaker issue fires `labeled` | the Dispatcher's sender guard skips it; the watchdog uses `GITHUB_TOKEN` and never dispatches (LG12) |
| L19 | Retry storms inside scripts | `gh` retries on 403/5xx | GhCli raises `GhError` | none | no retry loop beyond 3 attempts; a rate-limit floor defers the job (§ 6.7) |

## 5. Structural defences

### 5.1 Repo-wide rules

- **S1. No factory workflow triggers on** `issue_comment`, `pull_request_review_comment`, `discussion_comment`, `pull_request_review`, `check_run`, `check_suite`, `status`, `repository_dispatch` or any `issues` type other than `labeled`. `pull_request_target` is allowed with `closed` only.
- **S2. Sender guard.** Every job of every workflow (factory or not) that listens to `issue_comment`, `issues` or `pull_request(_target)` `labeled` starts its `if:` with a bot exclusion: `github.event.sender.type != 'Bot'` (or `github.event.comment.user.type != 'Bot'` for comments). Dispatch-triggered runs pass through, so the G6 route stays open.
- **S3. Machine marker.** Every factory comment body starts with `### Factory:` or `<!-- factory:`. Every comment-triggered job also has `!contains(github.event.comment.body, '<!-- factory:')` in its `if:`.
- **S4. No bot past a role gate.** No gh aw source sets `bots:`. Agent workflows are `workflow_dispatch` only. The App reaches them only through the Dispatcher and the G6 dispatch, both of which carry a generation.
- **S5. Concurrency and timeouts everywhere.** Every factory workflow, every manifest writer and every loop-capable workflow has a concurrency group and a `timeout-minutes` on every job (caps in § 6.4).
- **S6. No job outputs its own trigger.**
  - The Dispatcher never writes `factory:go` and never dispatches itself. `close` calls `schedule` in-process.
  - Upkeep never pushes to `factory/c*-w*`.
  - Materialize never pushes.
  - regen-docs has no `push` trigger.
- **S7. No `workflow_run` listener** on `Factory: Dispatcher` or `Factory: Watchdog`. Every `workflow_run` trigger lists `types: [completed]` and names at most 10 workflows.
- **S8. Pending collapse as debounce.** A push or schedule run that scans everything uses one workflow-level group with `cancel-in-progress: false`, so a burst collapses to one running and one pending.
- **S9. Idempotent writes.** One helper per write kind:
  - A comment with a marker is edited only when its rendered body changed, and posted only when no comment with the same marker exists. The comparison ignores run IDs and timestamps.
  - A label is added only if absent and removed only if present.
  - An issue body is edited only on a change.
  - A second run over unchanged state makes **zero** write calls (FakeGitHub `calls` is asserted empty).
- **S10. Generation on every factory dispatch** (§ 6.3), and a `run-name` that carries it.
- **S11. Declared effects.** Every workflow that mints an App token or uses a deploy key has an entry in `.github/factory/loop-graph.json` (§ 7.1) listing what it emits.
- **S12. Fail closed.** If a guard check cannot read its state (an API error), the job writes nothing and dispatches nothing (`status=error`). The hourly sweep retries.

### 5.2 Per-workflow rules

| Workflow | Allowed triggers | Guard in `if:` | Concurrency (cancel) | Timeout | Filters | Never emits |
|---|---|---|---|---|---|---|
| Dispatcher | `issues.labeled`, `workflow_run` [stages, research], `pull_request_target.closed`, schedule, dispatch (`command`, `generation`) | S2 for `issues`; label name `factory:go`; kill switch | noop events `factory-noop-<run_id>`, else `factory-dispatcher` (false) | 10 | `workflow_run` names only the enabled stages | `factory:go`; a dispatch of itself |
| gh aw stage locks | dispatch (`issue`, `generation`) | kill switch, `refs/heads/main`; prepare runs `breaker-check`, apply runs `breaker-check --latch-only` | `factory-<issue>` or `factory-pr-<n>` (false) | § 4.6 budget + 5 | none | App writes outside `factory_finish` |
| `factory-research.yml` | dispatch (`issue`, `generation`) | as above | `factory-research` (false) | 70 | only `[self-hosted, Windows, cimmeria-lab]` | comments from the research job |
| `factory-materialize.yml` | push `main` paths `docs/analysis/*/graph.toml`; dispatch | kill switch | `factory-materialize` (false) | 10 | the path filter | any push |
| `regen-docs.yml` | schedule, dispatch (`generation`) | none (no comment triggers) | `regen-docs` (false) | 30 | none | changes outside `**/*.md` |
| `factory-upkeep.yml` | push `main`, `factory/c*-w*`; hourly; `workflow_run` CI completed (failure); dispatch | kill switch; head branch `factory/**` on `workflow_run` | push and schedule: `factory-upkeep` (false); CI path: `factory-pr-<n>` (false) | 15 | branches | a push to `factory/c*-w*`; a second rerun of the same run |
| `factory-checks.yml` | `pull_request` paths `.github/**`, `tools/factory/**`, `docs/analysis/*/graph.toml` | none | `factory-checks-${{ github.ref }}` (true) | 15 | paths | none (read-only) |
| `factory-watchdog.yml` | schedule, dispatch | `vars.FACTORY_WATCHDOG != 'off'`, `refs/heads/main`; **not** gated by `FACTORY_ENABLED` | `factory-watchdog` (false) | 5 | none | any dispatch; any App token |
| `/release` comment workflows | `issue_comment.created` | existing prefix check + S2 + S3 | existing per-issue groups | 10 | none | n/a |

## 6. Runtime defences

### 6.1 Circuit breaker (`breaker-check`, LS-07)

- **Where it runs:**
  - first in the Dispatcher's route step;
  - in every stage prepare step;
  - in upkeep, materialize and research before their first write;
  - as `--latch-only` (one API call) in every apply job.
- **Counting:**
  - It lists the runs created in the last 60 minutes, repo-wide (`created>=<ISO>`, at most 5 pages). A truncated listing is itself a trip.
  - It counts **non-skipped** runs (status queued or in progress, or any conclusion except `skipped`):
    - per factory workflow;
    - in total;
    - per issue or PR, parsed from `#<n>` in `display_title`, over 1 hour and 24 hours.
  - It lists the jobs of factory-caused runs in the window (at most 50 job-list calls) and counts the **colo jobs**: jobs whose `labels` include any of `colo_runner_labels` (§ 6.8). A single colo job trips (`colo-runner`, § 6.6). Jobs on `cimmeria-lab` (research) are not colo jobs.
- **State, held durably without a write race:**
  - The counts are recomputed from the runs API on every check. They are never stored as a counter, because a stored counter would itself need writes and would race.
  - The trip latch is an **open issue labelled `factory:breaker`** whose body carries `<!-- factory:breaker {json} -->` (counts, limits, reason, trip time, re-arm steps), together with the disabled workflows. Both are durable and visible. From wave 4, the usage ledger also records each trip (LS-10).
- **Trip action:**
  1. Disable every factory workflow except the watchdog (`PUT .../actions/workflows/<file>/disable`; skipped if already disabled). This is design § 5.7 Drain, made stronger.
  2. Cancel their queued and in-progress runs, which is the cancel half of Stop.
  3. Open the breaker issue, or update its body if the content changed.
  4. Print `status=tripped reason=<r>` and exit 3, so the calling job writes nothing more.
  - The App already holds Actions write. Setting `FACTORY_ENABLED=false` needs the Variables permission, which no factory identity holds (Q1). The runbook's first re-arm step is for the owner to set it by hand.
- **Re-arm (owner):**
  1. Read the issue.
  2. Fix the cause.
  3. Run `python tools/factory/factory.py breaker-check --reset-plan`, which only prints the `gh workflow enable` commands for the disabled workflows.
  4. Run those commands.
  5. Close the issue.
  6. Set `FACTORY_ENABLED=true`.

### 6.2 Per-issue and per-PR caps

These sit on top of the existing round caps (Finisher 2, CI Doctor 2, Docs 2, rebase-fix 1 per (PR, base SHA) and 2 per PR per day):

- at most 6 factory runs per issue or PR per hour, and 20 per day;
- at most 3 runs of the same (workflow, issue) in 60 minutes;
- at most 1 CI rerun per (PR, head SHA), and only when `run_attempt == 1`.

Going over a cap sends the item to needs-human (`escalate.py`, reason `run-cap`). It does not trip the breaker.

### 6.3 Generation counter

- Every factory `workflow_dispatch` carries the input `generation` (a string holding an integer, default `"0"`). Every factory workflow sets `run-name: "<name> #<n> g<generation>"`.
- Root events start the chain at 0: a person's label, the schedule, or a person's push.
- Each hop computes `next_generation(g, advanced)`:
  - it returns 1 when the hop records **progress** (the issue's stage label moved to a stage it never held, or a PR merged);
  - otherwise it returns `g + 1`.
- How each kind of hop reads its generation:
  - A `workflow_run` hop parses `g<k>` from `workflow_run.display_title`. A factory title without `g<k>` counts as the maximum (fail closed, escalated as `generation-unknown`).
  - A regen-docs commit carries `Factory-Generation: <g>`, and upkeep reads it from the head commit.
- A target refuses `g > FACTORY_MAX_GENERATION` (default 6). It prints `status=refused reason=generation` and escalates. This bounds any loop without progress to 6 hops, whatever the label state says. Fan-out per hop is bounded by the concurrency groups and § 6.2.

### 6.4 Job timeouts

| Job | Cap (minutes) |
|---|---|
| Agent jobs | the design § 4.6 budget + 5 (Triage 15, Spec and Plan 25, Implement 95, Review 25, Finisher 65, CI Doctor 25, Docs 20, Verify 50) |
| Research on `cimmeria-lab` | 70 |
| Prepare, apply, finish, Dispatcher | 10 |
| Upkeep, checks | 15 |
| regen-docs | 30 |
| Watchdog | 5 |

The lint reads the agent budgets from `.github/factory/stages.json`.

### 6.5 Runs-per-hour alert

- The watchdog (§ 8) **fails its own run** (`status=alert`, exit 1) when any metric reaches 50% of its trip threshold. GitHub then notifies the owner of the failed scheduled run. This needs no extra token and nothing writes.
- It also prints `::warning::` annotations and a step-summary table.

### 6.6 Colo runners: never for factory heads (D-EF39)

The owner ruled Q3 on 2026-12-12: CI on factory-pushed PR branches runs on GitHub-hosted runners only. Factory code reaches the colo runners only in the merge queue, after the owner approves the PR (H-final). The colo job cap of the first draft (60 jobs per hour, 120 job-minutes per hour) is gone; four layers replace it:

- **Routing (EF-69).** A factory head is any branch under the reserved `factory/` prefix: every factory PR head and every integration branch `factory/c*-w*` (EF-60's `factory_prs()` already selects PRs this way). Each colo `runs-on` expression in the existing PR CI gains the term `startsWith(github.head_ref || github.ref_name, 'factory/')` beside the fork and Dependabot terms, so a factory head picks `ubuntu-latest` or `windows-latest`. `github.head_ref` covers `pull_request` runs; `github.ref_name` covers a `push` or `workflow_dispatch` run on a factory ref. Merge-queue runs (`gh-readonly-queue/main/...`), pushes to `main` and schedules do not match and stay on the colo. A human who names a branch `factory/...` only moves their own CI to hosted runners.
- **Factory workflows never name a colo label.** Every factory job runs on `ubuntu-latest`; the one self-hosted job is `factory-research.yml`'s `agent` on `[self-hosted, Windows, cimmeria-lab]`, the workstation, not the colo (EF-33 tests 2 and 15).
- **The lint (LG15, § 7.2)** fails a factory workflow that names a colo label or another self-hosted runner, and a colo `runs-on` in a workflow a factory head can trigger that lacks the routing term.
- **A tripwire instead of a cap.** One colo job in a factory-caused run means the routing broke, so the breaker trips at once with reason `colo-runner` (§ 8), and the watchdog independently trips the same way. A job is a colo job when its `labels` (Jobs API) include one of `colo_runner_labels` (§ 6.8). Merge-queue runs are not factory-caused (head `gh-readonly-queue/...`, a human actor, a non-factory workflow), so they never count.
- **A factory PR cannot reroute itself.** The forbidden-path list (design § 5.6) and EF-64's diff scan reject factory diffs under `.github/`, so a factory branch cannot edit a workflow to reach the colo.
- **No cap for the workstation runner either.** The research runner needs none of the removed keys: it is bounded by `runs_per_hour["factory-research.yml"]` (2), `FACTORY_RESEARCH_DAILY` (3), the `factory-research` concurrency group (one probe at a time), the 70-minute LG2 cap, the watchdog's 2× per-workflow check and `watchdog.factory_run_minutes_per_day`.

### 6.7 Quota guard and rate limits

- In each job the order is fixed:
  1. kill-switch `if:`;
  2. breaker latch;
  3. generation;
  4. breaker counts;
  5. quota guard (EF-27);
  6. work.
- LS-10 adds three things:
  - The breaker trips when the 5-hour window's use grows more than `quota_pct_per_hour` (25) in one hour.
  - `breaker-check` reads `gh api rate_limit` (free). Below `rate_floor` (500 remaining) it prints `status=deferred reason=rate-limit` and exits 5. The caller skips its writes without tripping.
  - The watchdog trips when `factory:paused-quota` is set while factory runs still start.

### 6.8 Limits file

`.github/factory/loop-limits.json` (LS-05). A repo variable overrides each key as `FACTORY_BREAKER_<KEY>`, upper-cased.

| Key | Default |
|---|---|
| `runs_per_hour` | `{"factory-dispatcher.yml": 40, "factory-upkeep.yml": 20, "factory-materialize.yml": 6, "regen-docs.yml": 4, "factory-research.yml": 2, "<any gh aw stage lock>": 12}` |
| `factory_runs_per_hour` | 100 |
| `issue_runs_per_hour` / `issue_runs_per_day` | 6 / 20 |
| `same_workflow_issue_per_hour` | 3 |
| `colo_runner_labels` | `["cimmeria-linux", "cimmeria-linux-quick", "cimmeria-windows"]` (D-EF39: a factory-caused job on any of them trips at once; not overridable by variable) |
| `max_generation` | 6 |
| `rate_floor` | 500 |
| `quota_pct_per_hour` | 25 |
| `watchdog.factory_runs_per_hour` | 200 (and any factory workflow over 2× its `runs_per_hour`) |
| `watchdog.repo_runs_per_hour` | 600 (trip only if at least half are factory-caused, else alert) |
| `watchdog.factory_run_minutes_per_day` | 1,500 (run wall-clock estimate) |
| `factory_workflows` | glob list `factory-*.yml`, `factory-*.lock.yml`, `regen-docs.yml`; the watchdog file is excluded from disable |

The worst case under these limits: a storm trips at the first check after 100 factory runs in an hour. The trip then cancels whatever is in flight. That is about 100 short runs (a few hundred hosted minutes), against the sample's 65,000. The watchdog backstops within 15 minutes if the in-band check itself is broken.

## 7. The loop lint (`loop-lint`)

### 7.1 Model and manifest

- `loop_graph.py` loads every `.github/workflows/*.yml` (lock files included) and every gh aw `.md` frontmatter. PyYAML loads the `on:` key as `True`; the loader handles that and the list and string forms.
- For each job it derives:
  - the identity: `app` if a step uses `actions/create-github-app-token@`, `deploy-key` if a checkout passes `ssh-key`, `token` otherwise;
  - its `if:`, timeout, concurrency, `runs-on` and `run:` text.
- `.github/factory/loop-graph.json` declares the effects that static YAML cannot show:

```json
{
  "workflows": {
    "factory-dispatcher.yml": {"identity": "app", "commands": ["dispatcher-route", "breaker-check"],
      "emits": ["issues.labeled", "issues.unlabeled", "issues.closed", "issue_comment.created", "issue_comment.edited",
                "dispatch:factory-triage.lock.yml", "dispatch:regen-docs.yml", "push:factory/c*-w*"],
      "writes_paths": [], "sim_minutes": 1},
    "regen-docs.yml": {"identity": "deploy-key", "emits": ["push:main"], "writes_paths": ["**/*.md"], "sim_minutes": 3}
  },
  "cycles": [
    {"path": ["factory-dispatcher.yml", "factory-triage.lock.yml"], "bound": "state-transition",
     "test": "test_storm.StormCimmeria.test_pipeline_terminates"}
  ]
}
```

- Entries whose file does not exist yet are kept and ignored, so the planned graph can be declared ahead of its workflows.
- The emit vocabulary:
  - `<event>.<type>`;
  - `dispatch:<file>`;
  - `push:<branch glob>`, which implies `pull_request.synchronize` for a non-default branch;
  - `rerun:<file>`.
- Edges:
  - `dispatch:X` goes to X if X has `workflow_dispatch`, from any identity.
  - Any other emit counts only from `app` or `deploy-key` jobs. It reaches every listener whose trigger matches the event, type, branch and path overlap. Missing `types` take GitHub's defaults.
  - `workflow_run` listeners get an edge from each named workflow, always.
  - An edge whose every listener job has a recognized bot guard is marked `skipped`. It stays out of the cycle graph and is reported as skip fan-out.

### 7.2 Rules

| Rule | Fails when | Scope |
|---|---|---|
| LG1 | a file does not parse; two workflows share a `name:` | all |
| LG2 | a job has no `timeout-minutes`, or one over its § 6.4 cap | factory, manifest writers, loop-capable workflows |
| LG3 | there is no workflow-level concurrency and a job has none | same |
| LG4 | a factory workflow uses a trigger S1 forbids, or an unknown trigger | factory |
| LG5 | a job of a workflow listening to `issue_comment`, `issues` or PR `labeled` has no bot guard (S2) | all |
| LG6 | a comment-triggered job has no marker guard (S3) | all |
| LG7 | a self-edge: a workflow emits an event it listens to, dispatches itself, or pushes into its own push filter or paths. No allowlist | all |
| LG8 | a simple cycle that matches no `cycles` entry; a stale entry; an entry whose `bound` is not `generation`, `run-cap` or `state-transition`; an entry whose `test` method does not exist | all |
| LG9 | an App or deploy-key job with no manifest entry; a static dispatch target (`gh workflow run X`, `actions/workflows/X/dispatches`, `createWorkflowDispatch`) missing from `emits`; any dispatch to another repo (`--repo`, `-R`, `repos/<other>/`) | all |
| LG10 | a gh aw source with a trigger other than `workflow_dispatch`, or with `reaction`, `status-comment`, `bots`, `slash_command` or `label_command`; non-staged safe outputs; no `max-ai-credits`; an App token step in a lock outside `factory_finish` | gh aw `.md` and `.lock.yml` |
| LG11 | a `workflow_run` listener on the Dispatcher or the watchdog; a `workflow_run` without `types: [completed]` or naming more than 10 workflows | all |
| LG12 | the watchdog has a trigger other than schedule and dispatch, an App token, any dispatch, or permissions beyond `actions: write`, `issues: write`, `contents: read` | watchdog |
| LG13 | a dispatchable factory workflow has no `generation` input, or its `run-name` lacks it | factory |
| LG14 | a factory `push` trigger has no `branches`; a push to `main` has no `paths`; a writer's `writes_paths` overlaps a push listener's `paths` without a declared cycle | factory, writers |
| LG15 | (D-EF39) a factory job whose `runs-on` names a colo label, `self-hosted` or `cimmeria-lab`, except `factory-research.yml` job `agent` on exactly `self-hosted, Windows, cimmeria-lab`; a job in a workflow a factory head can trigger (`pull_request`, `pull_request_target`, or `push` whose branches match `factory/`) whose `runs-on` names a colo label without the routing term `startsWith(github.head_ref \|\| github.ref_name, 'factory/')`, unless its `if:` restricts it to `refs/heads/main` | all |

Output: one line per finding, `LG<n> <file>[:<job>] <message>`. The last line is `status=ok findings=0` (exit 0) or `status=failed findings=<N>` (exit 1). The command is `python tools/factory/factory.py loop-lint [--root <dir>]`.

### 7.3 Tests

- **Fixtures.** Each fixture is laid out as `tools/factory/fixtures/loopguard/<name>/.github/{workflows,factory}/...`. These files never sit under the real `.github/workflows`, so GitHub never runs them.
  - `clean`: passes.
  - `looping` (`chatty.yml`): it listens to `issue_comment`, mints an App token, emits `issue_comment.created` and has no guard. The lint must report LG5, LG6 and LG7.
  - `cycle`: `ping.yml` and `pong.yml` are joined by a dispatch and a `workflow_run`. LG8 fires with no allowlist entry and clears with one.
  - `demo-factory`: the § 2 topology (an unguarded router, a stage with `bots:`, a Dispatcher on `workflow_run` of all stages). The lint must report LG4, LG5, LG8 and LG10.
- **Repo gate.** `test_loopguard_repo.py` lints the real repo and expects `status=ok`. With the routing term stripped from one colo job of a copy of `test.yml`, it expects LG15 (D-EF39). The `loop-lint` job in `factory-checks.yml` runs the same command on every PR touching `.github/**` or `tools/factory/**`.
- **Storm simulator** (`storm.py`, LS-08). This is a deterministic discrete-event replay over `FakeGuard(FakeGitHub)`:
  - Events are queued with simulated times.
  - Each matching listener either runs (`add_guard_run`, ending after its `sim_minutes`, then emitting its effects) or is skipped. A skipped run still fires `workflow_run`.
  - Before each run starts, the real `breaker.evaluate()` is called on the fake's runs, along with the real generation check.
  - Assertions:
    - (a) the demo topology with the breaker off reaches at least 1,000 runs and 2,000 billed minutes in 6 simulated hours;
    - (b) with the default limits it trips inside the first simulated hour, after no more than `factory_runs_per_hour + 10` started runs;
    - (c) the Cimmeria topology from the real manifest, seeded with 5 human `factory:go` labels, finishes with no trip and no refusal;
    - (d) the Cimmeria topology with the Dispatcher's bot guard removed trips or refuses within 6 hops;
    - (e) a 2-node dispatch cycle with only the generation guard stops at `max_generation`.

## 8. Spend and quota watchdog (`factory-watchdog.yml`, LS-09)

- **Independent by construction:**
  - It uses `GITHUB_TOKEN` only, so its writes start nothing, and it still works when the App key is broken or the App itself is the runaway.
  - It imports only `gh_guard.py`, `guard_limits.py` and its own `watchdog.py`. It does not use the breaker module.
  - It is not gated by `FACTORY_ENABLED`, so it catches a loop that ignores the kill switch.
  - Its only off switch is `vars.FACTORY_WATCHDOG == 'off'`.
- **Workflow:**
  - `on: schedule "7,22,37,52 * * * *"` and `workflow_dispatch`;
  - top-level `permissions: {}`; job permissions `actions: write`, `issues: write`, `contents: read`;
  - concurrency `factory-watchdog` (false);
  - `timeout-minutes: 5` on `ubuntu-latest`;
  - a pinned checkout (`persist-credentials: false`, sparse `tools/factory` and `.github/factory`);
  - one step, `python3 tools/factory/factory.py watchdog`, with `GH_TOKEN: ${{ github.token }}` and `GH_REPO: ${{ github.repository }}` in `env:` (no `${{ }}` inside `run:`).
- **Reads, at most about 70 API calls per pass, about 280 per hour of the 1,000 budget:**
  - the runs of the last 60 minutes (at most 10 pages; a truncated listing trips);
  - the runs of the last 24 hours (at most 10 pages);
  - the jobs of factory-caused runs in the last hour (at most 60 calls), to count colo jobs (labels in `colo_runner_labels`, § 6.6). A run is factory-caused when its workflow file matches `factory_workflows`, its actor is `vars.FACTORY_APP_BOT`, or its head branch matches `factory/*`;
  - the open `factory:breaker` issue;
  - from wave 4, the `factory:usage` ledger issue (read only).
  - Minutes are **estimated**:
    - per run, as `ceil((updated_at - run_started_at) / 60)`;
    - per job, as `ceil((completed_at - started_at) / 60)`, with elapsed time counted for running jobs.
  - The billing usage endpoints need a user or admin token (not `GITHUB_TOKEN`), and the per-run timing endpoints are deprecated, so neither is used.
- **Trips** on any `watchdog.*` limit in § 6.8, and on any colo job of a factory-caused run in the last hour (reason `colo-runner`, D-EF39). It also trips when a breaker issue is open but factory runs started in the last 15 minutes (the latch is being ignored), and when the quota is paused but runs still start (LS-10).
- **The trip** does the same as § 6.1: it disables the factory workflows, cancels their runs and opens or updates the breaker issue (title `Factory breaker tripped (watchdog)`). It then exits 1 with `status=tripped`. It never re-enables anything and never dispatches.
- **The alert** is a failed run at 50% of any threshold (§ 6.5).
- **Own cost:** 96 hosted runs a day (free on a public repo), none on self-hosted runners.
- **Gate:** EF-U0 (the first live run) may start only after the watchdog has run green on `main` at least once.

## 9. Packets

### 9.1 Rules every LS packet carries (copy them into each packet brief)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK`. If `import yaml` fails locally, run `python -m pip install --user pyyaml==6.0.2` once.
3. Python: stdlib only, except that `loop_graph.py`, `loopguard*.py`, `storm.py` and their tests may import PyYAML, **lazily inside a function**. A missing module prints `status=error reason=pyyaml-missing`. Start each module with a one-line docstring, then `from __future__ import annotations`. Must run on Python 3.12 and 3.13. Import flat (`import loop_graph`).
4. Command signature: `fn(args, gh, settings, now=None) -> int`. The last printed line is `status=...`. `factory.py` already registers `loop-lint`, `breaker-check` and `watchdog` (EF-01 amendment); do not edit `factory.py`, `gh.py`, `fakes.py` or `config.py`.
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF (the Write tool's default). Files: soft cap 500 lines, hard cap 700; split at a seam near 500.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with `git add <paths>; git commit -F <msgfile>`. Use the packet's subject, 1 to 3 body lines, then the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code. No network, no real `gh`. Use `fakes.FakeGitHub`, `fakes_guard.FakeGuard` or an injected runner. Pass `now=` explicitly. Every named test must fail when the packet's change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file. Use `alice`, `bob` and `factory[bot]`. Do not name `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` anywhere.
9. Workflow YAML: pinned action SHAs (checkout `3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`); top-level `permissions: {}`; no `${{ }}` inside `run:`; `timeout-minutes` on every job; `persist-credentials: false`.
10. Near 90k context: commit only work that passes (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF) and return `blocked` with reason `context`.

### 9.2 Placement and merge order

| Wave | LS packets | Ship | Merge order into the integration branch | Review split |
|---|---|---|---|---|
| 1 | LS-01, LS-05 (from `main`, parallel with EF-01, EF-02); LS-03, LS-02, LS-04 (from `ef-w1`) | inside the `ef-w1` PR | 01, 02, 03, LS-01, LS-05, 04, 05, 06, 07, LS-03, LS-02, LS-04 | 1A: EF-01..03, LS-01, LS-05. 1B: EF-04..07, LS-03, LS-02, LS-04 |
| 2 | LS-06, LS-07 (before EF-10); LS-08, LS-09 (after EF-11) | inside the `ef-w2` PR | 08, LS-06, LS-07, 10, 11, 13, 09, LS-08, LS-09, 12 | 2A: EF-08, LS-06, LS-07, EF-10, EF-11. 2B: EF-13, EF-09, LS-08, LS-09, EF-12 |
| 4 | LS-10 | inside the `ef-w4` PR | 27, LS-10, 29, 30, 28, 31, 32 | with wave 4 |

- **Wave 1 fallback.** If the re-slice keeps wave 1 at 7 packets, LS-01..LS-05 become wave 1L: one PR from `ls-w1`, cut from `main` after the wave 1 merge. Wave 2 opens only when both have merged. Either way, the lint is on `main` before any workflow that writes comments or labels (EF-10, EF-11).
- **Branches and worktrees:** `ls/LS-<nn>-<slug>` / `ls-<nn>`.

### 9.3 Packet specs

**LS-01. Workflow model and edge builder** (wave 1; packet-coder; Host: windows)

- **Files:** new `tools/factory/loop_graph.py`, `tools/factory/test_loop_graph.py`. Subject: `factory: loop graph model for the loop lint (LS-01)`.
- **Frozen dataclasses:**
  - `Trigger(event, types, branches, paths, workflows, inputs)`;
  - `Job(id, if_expr, timeout, concurrency, identity, runs_on, run_text)`;
  - `Workflow(file, name, triggers, jobs, concurrency, run_name, gh_aw_frontmatter)`;
  - `Edge(src, dst, via, skipped)`;
  - `Finding(rule, file, job, message)`;
  - `Manifest(workflows: dict, cycles: list)`.
- **Functions:**
  - `load_workflow(path)`;
  - `load_dir(root)`: all `*.yml` plus the `*.md` frontmatter between the leading `---` lines, sorted;
  - `load_manifest(root)`;
  - `has_bot_guard(if_expr)`;
  - `build_edges(workflows, manifest)`, following the § 7.1 rules.
- **Behaviour:** `on` arrives as `True`, a list, a string or a map. Missing `types` take a `DEFAULT_TYPES` table (`pull_request`: opened, synchronize, reopened; the rest: all). Branch globs go through `fnmatch`. `has_bot_guard` accepts these, whitespace and quotes normalized: `sender.type != 'Bot'`, `comment.user.type != 'Bot'`, `sender.type == 'User'`, `!endsWith(github.actor, '[bot]')`.
- **Tests:** 10, with YAML written to a `TemporaryDirectory`:
  - each `on` form;
  - identity detection (app, deploy-key, token);
  - default types;
  - a `workflow_run` edge, including when the source is skipped;
  - a dispatch edge from a token job;
  - no comment edge from a token job;
  - a guarded edge marked skipped;
  - a manifest entry for a missing file ignored;
  - a path-disjoint push producing no edge.

**LS-05. Limits and generation** (wave 1; packet-coder; Host: windows)

- **Files:** new `.github/factory/loop-limits.json` (the § 6.8 defaults), `tools/factory/guard_limits.py`, `tools/factory/generation.py`, `tools/factory/test_guard_limits.py`, `tools/factory/test_generation.py`. Subject: `factory: loop limits and generation counter (LS-05)`.
- **`guard_limits.load(root, env)`** returns a frozen `Limits`. An env override `FACTORY_BREAKER_<KEY>` must parse as a positive int, otherwise `ValueError`. `limit_for(workflow_file)` resolves the stage-lock glob.
- **`generation.py`:**
  - `parse_generation(text) -> int | None`: `\bg(\d{1,3})\b`, and the `Factory-Generation: (\d+)` trailer;
  - `next_generation(g, advanced) -> int`;
  - `run_name(name, number, g) -> "<name> #<n> g<g>"`;
  - `check(g, limits) -> (ok, reason)`.
- **Tests:** parsing (title, trailer, missing); reset on progress; refusal at 7 when the maximum is 6; an override that is not an integer raises.

**LS-03. Cycles, dispatch scan and gh aw rules** (wave 1, after LS-01; packet-coder; Host: windows)

- **Files:** new `tools/factory/loopguard_cycles.py`, `tools/factory/test_loopguard_cycles.py`, fixtures `fixtures/loopguard/cycle/` and `fixtures/loopguard/demo-factory/`. Subject: `factory: loop lint cycle and gh aw rules (LS-03)`.
- **Functions:**
  - `simple_cycles(edges)`: DFS over non-skipped edges, canonical rotation starting at the smallest node, capped at 1,000 cycles;
  - `check_cycles(workflows, edges, manifest, root) -> list[Finding]`: LG7, LG8 (it checks a `test` reference `module.Class.method` by finding `def method` in `tools/factory/<module>.py` under `root`), LG9, LG10.
- **Tests:** the self-edge; the ping/pong cycle with and without an allowlist entry; a stale entry; a missing test method; a cross-repo `gh workflow run -R`; `demo-factory`, which must report LG8 and LG10.

**LS-02. Structural rules and the `loop-lint` command** (wave 1, after LS-03; packet-coder; Host: windows)

- **Files:** new `tools/factory/loopguard.py`, `tools/factory/test_loopguard.py`, fixtures `fixtures/loopguard/clean/` and `fixtures/loopguard/looping/`. Subject: `factory: loop-lint command and structural rules (LS-02)`.
- **Functions:**
  - `check_structure(workflows, manifest, stage_budgets)`: LG1..LG6, LG11..LG14. The budgets come from `.github/factory/stages.json` under the given root (an empty dict if absent).
  - `run(args, gh, settings, now=None)` for `loop-lint`, taking `--root`, which defaults to the repo root (`Path(__file__).resolve().parents[2]`). It calls both checkers, prints the findings sorted, then the status line.
- **Tests:**
  - `clean` returns 0;
  - `looping` returns 1 with LG5, LG6 and LG7;
  - each rule LG1..LG6 and LG11..LG14 has one minimal failing case;
  - an unguarded comment listener fails LG5 even outside the factory.

**LS-04. Manifest, CI job and the existing comment workflows** (wave 1, last; packet-coder; Host: windows)

- **Files:**
  - new `.github/factory/loop-graph.json`: entries for every present writer, plus the planned EF and WG workflows (§ 3 table), and the cycles: Dispatcher ↔ each stage and research (`state-transition`), upkeep ↔ `test.yml` (`run-cap`), stage finish ↔ `test.yml` (`run-cap`);
  - new `tools/factory/test_loopguard_repo.py`;
  - edits `.github/workflows/factory-checks.yml`: a `loop-lint` job, a pinned checkout, PyYAML check-or-install, `python3 tools/factory/factory.py loop-lint`, `timeout-minutes: 10`, and trigger paths covering `.github/**` and `tools/factory/**`;
  - edits `release-on-comment.yml` and `launcher-release-on-comment.yml`: append `&& github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- factory:')` to the job `if:`;
  - edits `regen-docs.yml`: `timeout-minutes: 30` on job `regen`.
- **Subject:** `factory: loop-lint gate on the repo (LS-04)`.
- **Tests:** the repo lints clean. A copy of the repo's workflows into a temporary root with the `/release` guard removed fails LG5. Every present App-token workflow has a manifest entry.

**LS-06. Guard client and fake** (wave 2; packet-coder; Host: windows)

- **Files:** new `tools/factory/gh_guard.py`, `tools/factory/fakes_guard.py`, `tools/factory/test_gh_guard.py`, `tools/factory/test_fakes_guard.py`. Subject: `factory: guard client and FakeGuard (LS-06)`.
- **Dataclasses:**
  - `GuardRun(id, workflow_path, workflow_name, display_title, event, actor, head_branch, status, conclusion, created_at, run_started_at, updated_at, run_attempt)`;
  - `GuardJob(id, run_id, name, runner_group_name, labels, started_at, completed_at, status)` (`labels` added for the D-EF39 tripwire).
- **`GuardGitHub` Protocol:**
  - `list_runs_after(iso, max_pages) -> (runs, truncated)`;
  - `list_run_jobs(run_id)`;
  - `workflow_state(file)`;
  - `disable_workflow(file)`;
  - `cancel_run(run_id)`;
  - `open_issues_with_label(label)`;
  - `create_issue(title, body, labels)`;
  - `edit_issue_body(n, body)`;
  - `rate_remaining()`.
- **`GhGuardCli(runner)`** maps each method to `gh api` argv: `actions/runs?created=%3E%3D<iso>&per_page=100&page=<k>`, `actions/runs/<id>/jobs`, `actions/workflows/<file>`, `-X PUT .../disable`, `-X POST actions/runs/<id>/cancel`, `rate_limit`.
- **`FakeGuard(FakeGitHub)`** adds `add_guard_run`, `add_job`, workflow states, a `cancelled` list and issue creation. It records every call in `calls`.
- **Tests:** the argv for each method; truncation at `max_pages`; the fake's filters; a disabled state that sticks.

**LS-07. Circuit breaker** (wave 2, before EF-10; packet-coder; Host: windows)

- **Files:** new `tools/factory/breaker.py`, `tools/factory/test_breaker.py`; adds `factory:breaker` usage (the label comes from the EF-01 amendment). Subject: `factory: circuit breaker (LS-07)`.
- **Pure function** `evaluate(runs, jobs_by_run, limits, now) -> Verdict(tripped, reasons, per_workflow, per_issue, colo_jobs)`, following the § 6.1 counting rules (`colo_jobs` replaced `self_hosted` under D-EF39).
- **Command** `breaker-check`, with options `--latch-only`, `--generation <g>` and `--reset-plan`. Its order, with exit codes:
  1. the latch (exit 3);
  2. generation (exit 4, `status=refused`);
  3. counts.
  - On a trip it calls `trip(gh, verdict, limits, now)`: it disables, then cancels, then opens or updates the issue idempotently (§ 6.1), and exits 3.
  - A `GhError` exits 2 with `status=error reason=api`.
- **Tests:**
  - under the limits, no trip and zero writes;
  - 41 Dispatcher runs trip;
  - skipped runs are ignored;
  - a per-issue cap;
  - truncation trips;
  - the latch short-circuits with one call;
  - a second trip with unchanged counts makes no edit;
  - the watchdog file is never disabled;
  - the generation refusal;
  - an API error is fail-closed.

**LS-08. Storm simulator** (wave 2, after EF-10 and EF-11; packet-coder; Host: windows)

- **Files:** new `tools/factory/storm.py`, `tools/factory/test_storm.py`, `tools/factory/fixtures/storm/demo.json` (the § 2 topology). Subject: `factory: event-storm simulator (LS-08)`.
- **Function:** `simulate(topology, seeds, fake, hours, limits=None, decide=None, now0) -> SimResult(runs, billed_minutes, tripped_at, refused)`. The topology comes from `loop_graph.build_edges` (the real repo) or from the JSON (the demo). The `decide(workflow, event, state)` callback lets the Cimmeria test model the stage label machine.
- **Tests:** the five § 7.3 assertions (a) to (e). The method `StormCimmeria.test_pipeline_terminates` must exist, because the manifest's cycle entries reference it.

**LS-09. Watchdog** (wave 2, last; packet-coder; Host: windows)

- **Files:** new `tools/factory/watchdog.py`, `tools/factory/test_watchdog.py`, `.github/workflows/factory-watchdog.yml` (§ 8, exactly); adds the watchdog entry to `.github/factory/loop-graph.json`. Subject: `factory: spend watchdog (LS-09)`.
- **`watchdog.run`:**
  - computes the § 8 metrics with `gh_guard` only, and has its own 30-line `trip()`;
  - exits 0 with `status=ok`, 1 with `status=alert`, 1 with `status=tripped`, or 2 with `status=error`;
  - never calls a dispatch method (a test asserts no `dispatch` in `calls`).
- **Tests:** quiet traffic returns ok; 50% returns alert; each trip condition, including the ignored latch; the factory-caused classification; the minutes estimate; `loop-lint` LG12 stays clean on the new file.

**LS-10. Quota and rate-limit integration** (wave 4, after EF-27; packet-coder; Host: windows)

- **Files:** edits `tools/factory/breaker.py`, `tools/factory/watchdog.py`, `tools/factory/guard_limits.py` and their tests. Subject: `factory: breaker reads quota and rate limit (LS-10)`.
- **Changes:**
  - The breaker defers below `rate_floor` (exit 5) and trips on `quota_pct_per_hour`, read through the EF-27 public reader; the re-slicer fills in its exact name from `packets-wave4.md`.
  - It appends a trip row through EF-27's ledger writer.
  - The watchdog trips on `factory:paused-quota` while runs are starting.
- **Tests:** the deferral makes no writes; the quota-rate trip; the watchdog's paused-quota trip.

## 10. Amended acceptance criteria in existing packets

| Packet | Add to its acceptance criteria |
|---|---|
| EF-01 | Register `loop-lint`, `breaker-check` and `watchdog` (not-implemented until LS lands). Add the label `factory:breaker` (33 entries). Give every `factory-checks.yml` job `concurrency` and `timeout-minutes`. |
| EF-06 | The label-count assertion grows by one. |
| EF-09, EF-22 | All writes go through the S9 idempotent helpers. A second apply over the same outputs makes zero calls. Never write `factory:go`. Apply starts with `breaker-check --latch-only`. |
| EF-10 | The job `if:` gains `(github.event_name != 'issues' \|\| github.event.sender.type != 'Bot')`. Add a `generation` dispatch input and `run-name`. The route runs `breaker-check` first and stops on a non-zero exit. Admit passes `generation` (§ 6.3). It never dispatches `factory-dispatcher.yml`. `timeout-minutes: 10`. Add a manifest entry. |
| EF-11, EF-24, EF-23 | Inputs `issue` and `generation`; `run-name`; prepare runs `breaker-check --generation`; no `bots:`, `reaction`, `status-comment` or comment triggers in `shared/factory-base.md`. EF-24 confirms that gh aw v1.4.8 carries `run-name` into the lock, else EF-25 patches it. |
| EF-12 | `test_workflows.py` asserts the EF-10 and EF-11 additions and that `loop-lint` exits 0. |
| EF-13, EF-34 | Runbook sections: breaker trip and re-arm, the watchdog and its off switch, reading `loop-lint` failures. Doc-update-map rows. |
| EF-21 | lockguard also rejects a compiled lock with `issue_comment` or `issues` in `on:`, a reaction or status-comment step, or an App-token step outside `factory_finish` (it overlaps LG10 on purpose). |
| EF-26 | Unchanged scope; it now relies on EF-10's sender guard and adds the `label_events` actor check for `factory:go`. |
| EF-27 | Expose the 5-hour and 7-day used-percent reader and the trip-row writer that LS-10 uses. |
| EF-30, EF-33 | Group `factory-research`; `generation` input; breaker limit 2 per hour; `FACTORY_RESEARCH_DAILY` (default 3); timeout 70; manifest entry. |
| EF-U0 | Precondition: `factory-watchdog.yml` has one green run on `main`, and `loop-lint` is green. |
| EF-36, EF-39..EF-42, EF-69 | D-EF39 ([amendments A15](amendments.md#a15-d-ef39-factory-heads-never-reach-the-colo-runners)): the limits drop both colo caps and gain `colo_runner_labels`; EF-69 routes factory heads to hosted runners; EF-39 adds LG15 and its repo test; `GuardJob` gains `labels`; breaker and watchdog trip on one colo job. |
| WG-07 | Pass generation through claim and dispatch; a schedule pass never dispatches the Dispatcher. |
| WG-09 | The debounced regen dispatch carries `generation`; the commit gets a `Factory-Generation` trailer; manifest `writes_paths: ["**/*.md"]`. |
| WG-11 | Integration-branch merges declared as `push:factory/c*-w*` in the manifest. |
| WG-12 | `close` calls `schedule` in-process (no self-dispatch). `factory-materialize.yml` gets its group, timeout, no push and a manifest entry. `test_workflows_graph.py` asserts `loop-lint` passes. |
| WG-13 | Split depth at most 2; manifest entry for `factory-split`. |
| WG-14, WG-15, WG-16 | Upkeep groups per § 5.2. Never push to `factory/c*-w*`. A rerun only on `run_attempt == 1`, once per (PR, head SHA). Read the `Factory-Generation` trailer. Manifest entries and the allowlisted upkeep ↔ CI cycle. |

## 11. Open questions for the owner

| ID | Question | Default if unanswered | State |
|---|---|---|---|
| Q1 | Grant the factory App the **Variables: write** permission, so a trip can also set `FACTORY_ENABLED=false` itself? | **No.** Disabling the workflows and cancelling their runs stops everything. The App stays minimal, and the owner sets the variable during re-arm. | Resolved (owner, 2026-12-12, D-EF37: No) |
| Q2 | Accept the § 6.8 thresholds (factory 100 runs per hour, Dispatcher 40, stage 12, generation 6; the watchdog at 2×)? | **Yes.** Revisit with real counts after EF-U1. | Resolved (owner, 2026-12-12, D-EF38: Yes) |
| Q3 | Should PR CI on factory-pushed branches keep using the colo self-hosted runners? | (Draft default: yes, capped at 60 jobs and 120 job-minutes per hour.) **Owner: No.** Factory heads run CI on GitHub-hosted runners only; code reaches the colo only in the merge queue after owner approval (§ 6.6). | Resolved (owner, 2026-12-12, D-EF39; applied in A15) |
| Q4 | Make the `loop-lint` check a **required** status check in `main`'s ruleset (an owner-only ruleset change)? | **Yes**, added when wave 1 merges. Until then, the wave reviewer treats a red `loop-lint` as blocking. | Resolved (owner, 2026-12-12, D-EF40: Yes) |
