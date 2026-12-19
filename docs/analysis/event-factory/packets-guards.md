# event-factory: runtime guards, EF-40..EF-44 (wave 2G, wave 2, wave 4)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [wave 1L](packets-wave1L.md), [wave 2](packets-wave2.md), [amendments](amendments.md), [loop safety](loop-safety.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

These packets are loop-safety LS-06, LS-07, LS-09, LS-08 and LS-10, renumbered. They implement [loop-safety § 6 and § 8](loop-safety.md#6-runtime-defences). Rulings R8, R9, R13, R19 and R20 in [amendments.md](amendments.md) are part of every spec here. R20 (D-EF39, [A15](amendments.md#a15-d-ef39-factory-heads-never-reach-the-colo-runners)) is already written into EF-40, EF-41 and EF-42 below: factory heads never run on the colo runners, so there is no colo job cap; one colo job in a factory-caused run trips.

## Order and shipping

| Wave | Packets | Ship | Start | Merge order |
|---|---|---|---|---|
| 2G | EF-08 ([spec in packets-wave2.md](packets-wave2.md#ef-08-proposal-validation)), EF-40, EF-41, EF-42 | one PR from `ef-w2g`, cut from `main` after wave 1L merged | EF-08 and EF-40 in parallel from `ef-w2g`; EF-41 and EF-42 in parallel from `ef-w2g` with EF-40 merged | 08, 40, 41, 42 |
| 2 | EF-43 | inside the `ef-w2` PR | from `ef-w2` with EF-10 and EF-11's reviewed heads merged into its worktree | after EF-11, back to back (see packets-wave2.md) |
| 4 | EF-44 | inside the `ef-w4` PR | from `ef-w4` with EF-27 merged | right after EF-27 |

The wave 2G reviewer holds four packets. Wave 2 opens only when 2G is on `main`: the breaker and the watchdog are then live before any writer workflow exists. **Owner gate:** the watchdog must run green on `main` at least once before EF-U0 ([amendments A13](amendments.md#a13-ef-u0-p0-dry-run)).

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK`.
3. Python: stdlib only, except that `storm.py` and its test may import PyYAML lazily (through `loop_graph`). Start each module with a one-line docstring, then `from __future__ import annotations`. Python 3.12 and 3.13. Import flat.
4. Command signature: `fn(args, gh, settings, now=None) -> int`; the last printed line is `status=...`. `factory.py` already registers `breaker-check` and `watchdog` with the guard client (A2). Do not edit `factory.py`, `gh.py`, `fakes.py` or `config.py`.
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF. Files: soft cap 500 lines, hard cap 700.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths and `git commit -F <msgfile>`: the subject, 1 to 3 body lines, the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code. No network, no real `gh`: use `fakes_guard.FakeGuard` or a recording runner. Pass `now=` explicitly. Every named test must fail when the change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file. Use `alice`, `bob`, `factory[bot]`.
9. Workflow YAML: pinned SHAs (checkout `3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`); top-level `permissions: {}`; no `${{ }}` in `run:`; `timeout-minutes` on every job; `persist-credentials: false`.
10. No module except `escalate.py` may contain the text `factory:needs-` (EF-03's guard test). Escalate through `escalate.escalate(...)`.
11. Near 90k context: commit only passing work (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF), return `blocked` with reason `context`.

## Contract excerpt GC1 (`gh_guard.py`, EF-40)

```python
@dataclass(frozen=True)
class GuardRun:  id: int; path: str; workflow_name: str; display_title: str; event: str; actor: str
                 head_branch: str; status: str; conclusion: str | None; created_at: str
                 run_started_at: str; updated_at: str; run_attempt: int
                 # property file -> basename of path ("factory-dispatcher.yml")
@dataclass(frozen=True)
class GuardJob:  id: int; run_id: int; name: str; runner_group_name: str; status: str
                 started_at: str | None; completed_at: str | None
                 labels: tuple[str, ...] = ()                # runner labels from the Jobs API (D-EF39 tripwire)

class GuardGitHub(GitHub, Protocol):                       # extends C3
    def list_runs_after(self, iso: str, max_pages: int) -> tuple[list[GuardRun], bool]: ...  # newest first; bool = truncated
    def list_run_jobs(self, run_id: int) -> list[GuardJob]: ...
    def workflow_state(self, file: str) -> str: ...        # "active", "disabled_manually", ...
    def disable_workflow(self, file: str) -> None: ...
    def cancel_run(self, run_id: int) -> None: ...         # 409 (already finished) is not an error
    def open_issues_with_label(self, label: str) -> list[Issue]: ...
    def create_issue(self, title: str, body: str, labels: list[str], type_name: str | None = None) -> int: ...  # R8
    def edit_issue_body(self, number: int, body: str) -> None: ...
    def rate_remaining(self) -> int: ...
```

## EF-40. Guard client and fake (LS-06)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-40-gh-guard` / `ef-40`, from `ef-w2g`.
- **New files:** `tools/factory/gh_guard.py`, `tools/factory/fakes_guard.py`, `tools/factory/test_gh_guard.py`, `tools/factory/test_fakes_guard.py`.
- **Spec:** GC1; [loop-safety § 9.3 LS-06](loop-safety.md#93-packet-specs); C3 and C4 in work-packets.md.

1. `GuardRun.from_api(d)`: `id`, `path`, `name`, `display_title`, `event`, `actor.login` (`"ghost"` if null), `head_branch or ""`, `status`, `conclusion`, `created_at`, `run_started_at or created_at`, `updated_at`, `run_attempt or 1`. `GuardJob.from_api(d)`: `id`, `run_id`, `name`, `runner_group_name or ""`, `status`, `started_at`, `completed_at`, `labels` = `tuple(d.get("labels") or ())`.
2. `class GhGuardCli(gh.GhCli)`. Read `gh.py` first and reuse its private helpers and repo prefix (`R = repos/<repo>`). argv after `gh`:

   | Method | argv | stdin |
   |---|---|---|
   | `list_runs_after(iso, max_pages)` | for `k` in `1..max_pages`: `api R/actions/runs?created=%3E%3D<iso>&per_page=100&page=<k>`; stop on a page with fewer than 100 runs. Truncated = page `max_pages` was full and `total_count` exceeds the runs collected | none |
   | `list_run_jobs(id)` | `api R/actions/runs/<id>/jobs?per_page=100` (`jobs` list) | none |
   | `workflow_state(file)` | `api R/actions/workflows/<file>` (`state`) | none |
   | `disable_workflow(file)` | `api -X PUT R/actions/workflows/<file>/disable` | none |
   | `cancel_run(id)` | `api -X POST R/actions/runs/<id>/cancel`; swallow `GhError` with status 409 | none |
   | `open_issues_with_label(label)` | `self.list_issues(label)` | none |
   | `create_issue(...)` | `api -X POST R/issues --input -`; return `number` | `{"title", "body", "labels"}` plus `"type": type_name` when set |
   | `edit_issue_body(n, body)` | `api -X PATCH R/issues/<n> --input -` | `{"body": body}` |
   | `rate_remaining()` | `api rate_limit` → `resources.core.remaining` | none |

   The ISO time in the query keeps its colons (`2026-12-12T10:00:00Z`); only `>=` is encoded.
3. `fakes_guard.py`: `class FakeGuard(fakes.FakeGitHub)` with `guard_runs: list[GuardRun]`, `jobs: dict[int, list[GuardJob]]`, `states: dict[str, str]` (default `"active"`), `rate: int = 5000`, `next_issue: int = 900`. Helpers: `add_guard_run(file, display_title, created_at, status="completed", conclusion="success", event="workflow_dispatch", actor="factory[bot]", head_branch="main", minutes=1) -> GuardRun` (ids count up from 1; `run_started_at = created_at`; `updated_at = created_at + minutes`) and `add_job(run_id, runner_group_name="GitHub Actions", started_at=..., completed_at=..., status="completed", labels=("ubuntu-latest",))`. `list_runs_after` returns runs with `created_at >= iso`, newest first, cut to `100 * max_pages` with `truncated` set when cut. Writes append to `calls`: `("disable", file)` (and set the state to `"disabled_manually"`), `("cancel", id)`, `("create_issue", title)` (adds a real issue with the labels, number from `next_issue`), `("edit_issue_body", n)` (replaces the body). `open_issues_with_label` uses `list_issues`.

Tests: one argv test per GC1 method (recording runner); `GuardJob.from_api` keeps `labels` as a tuple and gives `()` when the key is missing or null; paging stops early on a short page; truncation at `max_pages`; `cancel_run` swallows 409 and re-raises 500; `create_issue` sends `type` only when set; the fake filters by `created_at`, newest first; a disabled state sticks; `create_issue` on the fake makes the issue visible to `open_issues_with_label`.

- **Commit subject:** `feat(factory): guard client and FakeGuard (EF-40)`

## EF-41. Circuit breaker (LS-07)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-41-breaker` / `ef-41`, from `ef-w2g` with EF-40 merged.
- **New files:** `tools/factory/breaker.py`, `tools/factory/test_breaker.py`.
- **Spec:** [loop-safety § 6.1, § 6.2, § 6.3](loop-safety.md#61-circuit-breaker-breaker-check-ls-07); rulings R13, R19.

```python
@dataclass(frozen=True)
class Verdict: tripped: bool; reasons: tuple[str, ...]; per_workflow: dict[str, int]; factory_total: int
               per_issue: dict[int, int]; colo_jobs: int; colo_runs: tuple[int, ...]
               over_caps: tuple[tuple[int, str], ...]
def evaluate(runs, jobs_by_run, limits, now, bot_login="factory[bot]", truncated=False) -> Verdict
def factory_files(root, limits) -> list[str]   # basenames under .github/workflows where limits.is_factory, minus limits.watchdog_file and factory-checks.yml (read-only CI and a required check: never disabled)
def render_body(verdict, limits, now, disabled) -> str
def trip(gh, verdict, limits, now, runs, root, title="Factory breaker tripped") -> list[str]   # returns the disabled files
def run(args, gh, settings, now=None) -> int
```

1. `evaluate`: `window = [r for r in runs if parse_time(r.created_at) >= now - 60 min and r.conclusion != "skipped"]`.
   - `per_workflow[file]` counts window runs of factory files (not the watchdog). Reason `workflow:<file>` when a count exceeds `limits.limit_for(file)`.
   - `factory_total` = the sum; reason `factory-total` when above `factory_runs_per_hour`.
   - `per_issue`: `#(\d+)` in each factory run's `display_title`; `#0` is ignored (R13). `over_caps` gets `(n, "issue-hour")` above `issue_runs_per_hour`, `(n, "issue-day")` above `issue_runs_per_day` (counted over all non-skipped runs passed in), `(n, "same-workflow")` when one `(file, n)` exceeds `same_workflow_issue_per_hour`. Caps never trip (§ 6.2).
   - `colo_jobs` (D-EF39): jobs in `jobs_by_run` with any label in `limits.colo_runner_labels`; `colo_runs` = their run ids, sorted, unique. Reason `colo-runner` when `colo_jobs >= 1`: factory heads must never reach the colo, so one job means the routing broke. A `cimmeria-lab` job (research) is not a colo job. `runner_group_name` is not used (on a user-owned repo the colo and the workstation runner can share a group).
   - `truncated=True` adds reason `truncated`.
2. `trip`: for each `factory_files(root, limits)` file whose `workflow_state` is `"active"`, `disable_workflow`. Then `cancel_run` each run in `runs` of a factory file, and each run in `verdict.colo_runs`, with `status` in `queued`, `in_progress`, `waiting`, `pending`. Then find the open `factory:breaker` issue: none → `create_issue(title, body, labels=["factory:breaker"])`; one whose `<!-- factory:breaker {...} -->` JSON has the same `reasons` and `per_workflow` → no edit; otherwise `edit_issue_body`.
3. `render_body`: line 1 `<!-- factory:breaker {"reasons": [...], "per_workflow": {...}, "factory_total": n, "colo_jobs": n, "tripped_at": "<iso>", "disabled": [...]} -->` (`json.dumps(..., sort_keys=True)`), then a short text: what tripped, the counts against the limits, and the re-arm steps of § 6.1 (set nothing yourself: read, fix, `python tools/factory/factory.py breaker-check --reset-plan`, run the printed lines, close this issue, set `FACTORY_ENABLED=true`).
4. `run`, in this order:
   1. `--reset-plan`: for each `factory_files(root, limits)` file whose state is not `"active"`, print `gh workflow enable <file>`; print `status=ok plan=<count>`; return 0. No writes.
   2. Latch: an open `factory:breaker` issue → `status=tripped reason=latch`, return 3. With `--latch-only` and no latch: `status=ok latch=clear`, return 0.
   3. Generation: `generation.check(args.generation, limits)` fails → `status=refused reason=generation`, return 4.
   4. Counts: `runs, truncated = gh.list_runs_after(<now - 24 h>, 5)`; `truncated` counts only when the oldest run fetched is newer than `now - 60 min` (R19). Jobs: for at most 50 factory-caused window runs (factory file, `actor == settings.bot_login`, or `head_branch` starting `factory/`), `list_run_jobs`. `evaluate`. Tripped → `trip(...)`, print `status=tripped reason=<first reason>`, return 3.
   5. Caps: for each `over_caps` issue that is open and not `escalate.is_escalated(labels)`: `escalate.escalate(gh, n, "human", why=f"Run cap reached ({reason}).", check="The issue's recent factory runs; a loop or a stuck stage.", run_url=settings.run_url)`.
   6. Print `status=ok factory_runs=<n> capped=<k>`, return 0.
   - `limits = guard_limits.load(config.REPO_ROOT, os.environ)`; a `ValueError` from it → `status=error reason=limits`, return 2. Any `GhError` → `status=error reason=api`, return 2 (fail closed: the step fails, so the job writes nothing).

Tests (`FakeGuard`, `now = 2026-12-12T12:00:00Z`): (1) 30 Dispatcher runs → ok, `fake.calls == []`; (2) 41 Dispatcher runs → exit 3, every factory file disabled, the issue created with `factory:breaker`; (3) 50 skipped runs → ok; (4) 7 runs titled `Factory: Triage #5 g1` in the hour → #5 escalated, no trip; (5) 600 runs in the hour (truncated) → trip `truncated`; 600 runs spread over 24 h with the hour complete → no truncation trip; (6) an open breaker issue → exit 3 after exactly one read call and no writes; (7) a second trip with an open issue and the same counts → no `edit_issue_body`; (8) `factory-watchdog.yml` and `factory-checks.yml` are never disabled (write both into a temp root `.github/workflows`); (9) `--generation 7` → exit 4, `status=refused reason=generation`; (10) `fail_on` a read → exit 2; (11) one job labelled `cimmeria-linux` on a run with `head_branch="factory/c1-w1"` → trip `colo-runner` and that run cancelled when in progress; a `("self-hosted", "Windows", "cimmeria-lab")` job on a `factory-research.yml` run → no trip; a `cimmeria-linux` job on a `test.yml` run with `head_branch="gh-readonly-queue/main/pr-7-abc"`, actor `alice` (the merge queue) is never listed, so no trip; (12) `--reset-plan` with two disabled files prints two `gh workflow enable` lines and writes nothing; (13) titles with `#0` add nothing to `per_issue`.

Revert proof: test 6 fails if the latch is read after the counts; test 8 fails without the watchdog exclusion; test 11 fails if `colo_jobs` counts the `cimmeria-lab` job.

- **Commit subject:** `feat(factory): circuit breaker (EF-41)`

## EF-42. Spend watchdog (LS-09)

- **Type:** script + workflow YAML. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-42-watchdog` / `ef-42`, from `ef-w2g` with EF-40 merged (parallel with EF-41).
- **New files:** `tools/factory/watchdog.py`, `tools/factory/test_watchdog.py`, `.github/workflows/factory-watchdog.yml`. **Edited:** `.github/factory/loop-graph.json` (one entry).
- **Spec:** [loop-safety § 8, § 6.5](loop-safety.md#8-spend-and-quota-watchdog-factory-watchdogyml-ls-09); ruling R9.

1. `watchdog.py` imports only stdlib, `gh_guard`, `guard_limits` and `gh` (for `parse_time`, `GhError`). It must **not** import `breaker`, `escalate` or `config` (a test reads the source). Settings fields it uses: `repo`, `bot_login`, `run_url`.
2. `metrics(runs, jobs_by_run, limits, now, bot_login) -> dict[str, int]`: `factory_runs_1h` (factory files except the watchdog, created in the last hour, not skipped); `max_workflow_ratio_x100` (the highest `count * 100 // limit_for(file)` over files with a limit); `repo_runs_1h` and `factory_caused_1h` (factory file, `actor == bot_login`, or `head_branch` starting `factory/`); `factory_minutes_24h` (`ceil((updated_at - run_started_at) / 60 s)` summed over factory-caused runs of the last 24 h); `colo_jobs_1h` (D-EF39: jobs of factory-caused runs of the last hour with any label in `limits.colo_runner_labels`; `cimmeria-lab` is not a colo label); `latch_ignored` (1 when an open `factory:breaker` issue exists and a factory run was created in the last 15 minutes, else 0).
3. `verdict(m, limits) -> (status, reasons)`: trip when `factory_runs_1h > limits.watchdog["factory_runs_per_hour"]`, `max_workflow_ratio_x100 > 200`, `factory_minutes_24h > limits.watchdog["factory_run_minutes_per_day"]`, `colo_jobs_1h >= 1` (reason `colo-runner`), `latch_ignored`, or `repo_runs_1h > limits.watchdog["repo_runs_per_hour"]` with `factory_caused_1h * 2 >= repo_runs_1h`. Otherwise `alert` when any metric except `colo_jobs_1h` (which has no threshold to approach) reaches 50% of its threshold (`repo_runs_1h` over its limit with mostly human runs is also an alert). Otherwise `ok`.
4. `run`: `limits = guard_limits.load(<repo root>, os.environ)`; `runs, truncated = gh.list_runs_after(<now - 24 h>, 10)` (a truncated listing whose oldest run is newer than 60 minutes ago trips, reason `truncated`); jobs for at most 60 factory-caused runs of the last hour; the open breaker issue. On trip: its own `_trip` (about 30 lines): disable each active factory file except the watchdog, cancel their in-flight runs, create or update the issue titled `Factory breaker tripped (watchdog)` with label `factory:breaker` (same JSON marker shape as EF-41, `"source": "watchdog"`). Print one `::warning::<metric> <value>/<threshold>` line per metric at or above 50%, write a Markdown table to the file named by `GITHUB_STEP_SUMMARY` when set, then the status line: `status=ok` (0), `status=alert reasons=<r>` (1), `status=tripped reason=<r>` (1), `status=error reason=api` (2).
5. `factory-watchdog.yml`, exactly:

```yaml
name: "Factory: Watchdog"

on:
  schedule:
    - cron: "7,22,37,52 * * * *"
  workflow_dispatch:

permissions: {}

concurrency:
  group: factory-watchdog
  cancel-in-progress: false

jobs:
  watch:
    if: vars.FACTORY_WATCHDOG != 'off'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      actions: write
      issues: write
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          sparse-checkout: |
            tools/factory
            .github/factory
            .github/workflows
      - name: Watch factory spend
        run: python3 tools/factory/factory.py watchdog
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
          FACTORY_BOT_LOGIN: ${{ vars.FACTORY_BOT_LOGIN }}
          FACTORY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

6. `loop-graph.json`: add `"factory-watchdog.yml": {"identity": "token", "emits": [], "writes_paths": [], "sim_minutes": 1}`.

Tests: quiet traffic → ok; 100 factory runs in the hour (50% of 200) → alert, exit 1, a `::warning::` line; 201 → tripped, the issue created, the watchdog file not disabled; each other trip condition (workflow ratio, minutes, one `cimmeria-windows` job on a factory-caused run → `colo-runner`, ignored latch, repo runs with mostly factory-caused, repo runs with mostly human → alert only); the factory-caused rule for each of its three clauses; the minutes estimate for a running run; a `cimmeria-lab` research job alone → ok; `"dispatch"` never appears in `fake.calls[i][0]`; the source has no `import breaker`; `loopguard.run(Namespace(root=<repo root>), None, None)` returns 0 with the new file.

Revert proof: the latch-ignored test fails without that clause; the import test fails if `breaker` is imported.

Checks: rule 2 → OK; `python tools/factory/factory.py loop-lint` → `status=ok findings=0`.

- **Commit subject:** `feat(factory): spend watchdog (EF-42)`

## EF-43. Storm simulator (LS-08)

- **Type:** script + fixture. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-43-storm` / `ef-43`, from `ef-w2` with EF-10 and EF-11's reviewed heads merged into its worktree.
- **New files:** `tools/factory/storm.py`, `tools/factory/test_storm.py`, `tools/factory/fixtures/storm/demo.json`.
- **Spec:** [loop-safety § 7.3](loop-safety.md#73-tests) assertions (a)-(e).

```python
@dataclass(order=True)
class SimEvent: at: float; seq: int; target: str = field(compare=False); via: str = field(compare=False)
                issue: int = field(compare=False); generation: int = field(compare=False)
@dataclass
class SimResult: runs: int; skipped: int; billed_minutes: int; tripped_at: float | None; refused: int; max_generation: int
def load_topology(path) -> tuple[list[loop_graph.Edge], dict[str, int]]          # demo.json -> edges, sim_minutes
def repo_topology(root) -> tuple[list[loop_graph.Edge], dict[str, int]]          # load_dir + load_manifest + build_edges; sim_minutes from the manifest (default 1)
def simulate(edges, sim_minutes, seeds, hours, limits=None, decide=None, max_runs=5000, fake=None,
             now0=datetime(2026, 12, 12, tzinfo=timezone.utc)) -> SimResult
```

1. A heap of `SimEvent`. Popping an event at minute `t` for workflow `w`:
   - If the edge that produced it was skipped (the event's `via` ends with `!skip`), record a skipped run (`fake.add_guard_run(..., conclusion="skipped", minutes=0)`) and queue a `workflow_run` event for every edge `w → x` with `via == "workflow_run"`.
   - Else, when `limits` is set: `breaker.evaluate(fake.guard_runs, {}, limits, now0 + t)`; tripped → set `tripped_at = t` and stop. Then `generation.check(event.generation, limits)`; refused → `refused += 1`, add a failed run of 1 minute, do not run.
   - Else run: `fake.add_guard_run(w, f"{w} #{issue} g{generation}", created_at=now0 + t, minutes=sim_minutes[w])`, `runs += 1`, `billed += sim_minutes[w]`.
   - At `t + sim_minutes[w]`: `emits = decide(w, event.via, issue, state)` if `decide` else every edge out of `w` as `(via, False)`. For each `(via, advanced)` and each edge `w → x` with that `via`: queue `SimEvent(at=end, target=x, via=via + ("!skip" if edge.skipped else ""), issue, generation=next_generation(g, advanced))`. Also queue the `workflow_run` edges out of `w` with `advanced` = any emit advanced.
   - Stop at `hours * 60` minutes, at `max_runs` runs, or when the heap is empty.
2. `demo.json`: nodes `factory-router.yml` (1 min), `factory-stage.lock.yml` (5), `factory-dispatcher.yml` (1); edges router→router `issue_comment.created`, router→stage `dispatch:factory-stage.lock.yml`, stage→router `issue_comment.created`, stage→dispatcher `workflow_run`, dispatcher→stage `dispatch:factory-stage.lock.yml`, none skipped; one seed: the router, `issue_comment.created`, issue 1, generation 0.
3. The Cimmeria `decide` (in the test file): `state[issue]` holds `"queued"`, `"active"` or `"triaged"`. The Dispatcher on `issues.labeled` (a seed) or `workflow_run` dispatches Triage (the triage edge present in the topology) for one queued issue, marking it active; otherwise emits nothing. Triage marks its issue triaged and emits `issues.labeled`, `issues.unlabeled` and `issue_comment.created` with `advanced=True`.

Tests (`test_storm.py`): class `StormDemo`: (a) no limits, 6 hours, `max_runs=5000` → `runs >= 1000` and `billed_minutes >= 2000`; (b) default limits → `tripped_at < 60` and `runs <= limits.factory_runs_per_hour + 10`. Class `StormCimmeria`: **`test_pipeline_terminates`** (c): `repo_topology(<repo root>)`, five seeds (Dispatcher, `issues.labeled`, issues 1-5, generation 0), the decide above, default limits → `tripped_at is None`, `refused == 0`, every issue triaged, `runs <= 30`; (d) the same with the Dispatcher's job `if_expr` stripped of its sender guard (rebuild the edges from `dataclasses.replace`d workflows) and a naive decide that dispatches Triage on every Dispatcher run with `advanced=False` → `tripped_at is not None or refused > 0`, and `max_generation <= limits.max_generation + 1`. Class `StormCycle`: (e) a two-node dispatch cycle written inline, limits with every breaker threshold raised to 100000 (`dataclasses.replace`) → `runs == limits.max_generation + 1` and `refused == 1`.

Revert proof: (c) fails if skipped edges are run; (e) fails without the generation check.

- **Commit subject:** `feat(factory): event-storm simulator (EF-43)`

## EF-44. Quota and rate-limit integration (LS-10)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 25k.
- **Branch / worktree:** `ef/EF-44-guard-quota` / `ef-44`, from `ef-w4` with EF-27 merged.
- **Edited:** `tools/factory/breaker.py`, `tools/factory/watchdog.py`, `tools/factory/test_breaker.py`, `tools/factory/test_watchdog.py`.
- **Spec:** [loop-safety § 6.7](loop-safety.md#67-quota-guard-and-rate-limits); [amendments A11](amendments.md#a11-ef-27-quota) (`quota.used_pct`, `quota.record_trip`).

1. `breaker.run`, between the generation check and the counts: `if gh.rate_remaining() < limits.rate_floor`: print `status=deferred reason=rate-limit`, return 5 (no writes).
2. In the counts step: `now_pct = quota.used_pct(gh, settings, now)[0]`, `prev_pct = quota.used_pct(gh, settings, now - 1 h)[0]`; `now_pct - prev_pct > limits.quota_pct_per_hour` adds reason `quota-rate` (a trip). A `quota` error other than `GhError` (no ledger issue yet) skips this check.
3. After every trip: `quota.record_trip(gh, settings, reason, now)` inside `try`; a `GhError` there is printed and ignored.
4. `watchdog.py` (still without importing `breaker` or `quota`): trip, reason `paused-quota-ignored`, when an open issue carries `factory:paused-quota` and a factory stage run whose title names that issue (`#<n>`) was created in the last 15 minutes.

Tests: `rate=400` → exit 5 and `fake.calls == []`; quota 10% an hour ago and 40% now → trip `quota-rate`; a trip appends exactly one breaker-trip line to the ledger and a second trip in the same hour adds none; the watchdog paused-quota trip, and no trip when the run names another issue.

- **Commit subject:** `feat(factory): breaker reads quota and rate limit (EF-44)`
