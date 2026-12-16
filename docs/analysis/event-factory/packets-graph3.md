# event-factory: split stage, PR upkeep and graph docs, EF-60..EF-68 (waves G3a and G3b)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [wave 3 (gh aw triage)](packets-wave3.md), [wave G1](packets-graph1.md), [wave G2](packets-graph2.md), [work graph § 7, § 10](work-graph.md#7-the-split-too-large-flow)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

These packets are work-graph WG-13 to WG-17, renumbered and re-sliced into nine packets ([README § Mapping](README.md#mapping-from-the-design-notes)). G3 belongs with P3 (the Implement stage, D-EF44): the code is written and tested against the fakes here, but nothing in it can be proven live until factory PRs exist. Close-out (EF-20) hands any unmerged G3 packet and EF-U5 to P3.

## Order and shipping

| Wave | Packets | Ship | Opens when | Start | Merge order |
|---|---|---|---|---|---|
| G3a | EF-60, 61, 62, 63, 64 | one PR from `ef-g3a` | wave G2b is on `main` | 60, 63, 64 in parallel; 61 and 62 after 60 | 60, 63, 64, 61, 62 |
| G3b | EF-65, 66, 67, 68 | one PR from `ef-g3b` | G3a is on `main`, M6 done, `worknotes/EF-U2.md` exists | 65, then 66, then 67 (each edits `loop-graph.json`); 68 after 67 | 65, 66, 67, 68 |

- **Same-file check.** G3a: EF-63 is the only packet that edits existing modules (`aw_output.py`, `stage_apply.py`, `schedule.py`); the others create new files. G3b: EF-65, 66 and 67 all edit `.github/factory/loop-graph.json`, so they run one after another, never in parallel; EF-65 and EF-67 both edit `stages.json`, `aw-compile.ps1` and `test_aw_sources.py` in that same sequence; EF-68 edits docs only.
- **Loop safety.** G3a adds no workflow. G3b adds three writer workflows (split, upkeep, rebasefix); each lands with its manifest entry and declared cycles in the same packet, after the lint, breaker and watchdog of wave 2G.
- **Stage names.** C2 requires stage keys to match `^[a-z]+$` and workflow files `^factory-[a-z]+(\.lock)?\.yml$`, so the rebase-fix stage is `rebasefix` (`factory-rebasefix.md`) and CI Doctor (P4) is `cidoctor`.
- **Owner run after G3b:** EF-U5 (WG-U2), BlockedDependency on P3.

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root; it must print `OK`.
3. Python: stdlib only (PyYAML in `test_workflows*.py` and `test_aw_sources.py` only). A one-line docstring, then `from __future__ import annotations`. Python 3.12 and 3.13. Flat imports.
4. Command signature `fn(args, gh, settings, now=None) -> int`; the last printed line is `status=...`. Nobody edits `factory.py`, `gh.py`, `gh_graph.py`, `fakes.py`, `fakes_graph.py`, `config.py` or `escalate.py`: EF-46 registered `upkeep-rebase` and `ci-triage`, and the other entry points (`finish`, `apply`, `split-apply`, `schedule`) already exist.
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF. Files: soft cap 500 lines, hard cap 700; a gh aw `*.lock.yml` is generated and exempt (D-EF27), and only `aw-compile.ps1` writes it.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths and `git commit -F <msgfile>`: the subject, 1 to 3 body lines, the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code, using `fakes_graph.FakeGraph` or `fakes_upkeep.FakeUpkeep`; no network, no real `gh` or `git` (inject a runner); pass `now=` explicitly. Every named test must fail when the change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file (`alice`, `mallory`, `factory[bot]`, `owner/repo`). Never name the Claude credential secret; say "the Claude credential".
9. Escalate only through `escalate.escalate(...)`; no module but `escalate.py` contains the text `factory:needs-`. Never add `factory:go`.
10. Read before write, keyed by markers; a second identical run makes zero writes. Nothing in a stage or upkeep job dispatches `factory-dispatcher.yml` except through `fanout.dispatch_schedule` (A1 point 3), and nothing inside the Dispatcher dispatches the Dispatcher.
11. Workflow YAML: the C10 pins, `permissions: {}` at the top, `persist-credentials: false` unless the packet says the job pushes, `timeout-minutes` on every job, no `${{ }}` inside a `run:` block. After any workflow or manifest edit, `python tools/factory/factory.py loop-lint` must end `status=ok findings=0`.
12. Near 90k context: commit only passing work (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF), return `blocked` with reason `context`.

## EF-60. Upkeep client, fake and state comment (WG-14, part 1)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-60-upkeep-base` / `ef-60`, from `ef-g3a`.
- **New files:** `tools/factory/gh_upkeep.py`, `tools/factory/fakes_upkeep.py`, `tools/factory/upkeep_state.py`, `tools/factory/test_gh_upkeep.py`, `tools/factory/test_upkeep_state.py`.
- **Spec:** [work-graph § 10](work-graph.md#10-pr-upkeep-factory-prs-only-factory-heads-same-repo); owner ruling Q6 (one automatic rerun for infra and test failures).

1. `gh_upkeep.GhUpkeepCli(gh_graph.GhGraphCli)` adds, each one `gh api` argv built like EF-45's (same retry rules):

   | Method | Returns | Call |
   |---|---|---|
   | `pr_view(pr)` | `PrInfo(number, head, base, head_sha, base_sha, mergeable, draft, labels, body, updated_at)` | `GET R/pulls/<pr>` |
   | `factory_prs()` | `list[PrInfo]` with head starting `factory/` and the head repo equal to the base repo | `GET R/pulls?state=open&per_page=100` paginated |
   | `compare(base, head)` | `(behind_by, ahead_by)` | `GET R/compare/<base>...<head>` |
   | `run_jobs(run_id)` | `list[Job(id, name, conclusion, steps)]` | `GET R/actions/runs/<id>/jobs?per_page=100` |
   | `job_log(job_id)` | the last 400 lines as one string | `GET R/actions/jobs/<id>/logs` |
   | `run_info(run_id)` | `RunInfo(id, attempt, conclusion, head_branch, head_sha, event, created_at)` | `GET R/actions/runs/<id>` |
   | `rerun_failed(run_id)` | `None` | `POST R/actions/runs/<id>/rerun-failed-jobs` |

   `mergeable` is `"MERGEABLE"`, `"CONFLICTING"` or `"UNKNOWN"` (map REST `mergeable` true/false/null).
2. `fakes_upkeep.FakeUpkeep(fakes_graph.FakeGraph)` holds `prs: dict[int, PrInfo]`, `behind: dict[int, int]`, `jobs: dict[int, list[Job]]`, `logs: dict[int, str]`, `runs: dict[int, RunInfo]`; `rerun_failed` records `("rerun_failed", id)`.
3. `upkeep_state.py`:

   ```python
   PREFIX = "<!-- factory:upkeep "
   CAPS = {"rebasefix_per_base": 1, "rebasefix_per_day": 2, "cidoctor_per_pr": 2,
           "infra_rerun_per_run": 1, "test_rerun_per_run": 1, "fmt_per_head": 1}
   def load(gh, pr: int) -> tuple[dict, int | None]        # (state, comment id); {} and None when absent
   def save(gh, pr: int, state: dict, cid: int | None) -> None   # comment or edit_comment; no call when unchanged
   def allowed(state, kind: str, key: str, now) -> bool
   def record(state, kind: str, key: str, now) -> dict          # returns a new dict
   ```

   State shape: `{"history": [{"kind", "key", "at"}], ...}` with `at` an ISO time. `allowed` counts history entries: `rebasefix` against `rebasefix_per_base` for the same `key` (the base sha) and against `rebasefix_per_day` over the last 24 hours; `cidoctor` per PR; `infra-rerun`, `test-rerun` per `key` (the run id); `fmt` per `key` (the head sha). The comment body is `PREFIX + json.dumps(state, sort_keys=True) + " -->"` followed by a short human line listing the counts.

Tests: argv for every new method with a recording runner; the `mergeable` mapping; `factory_prs` drops a fork head and a non-`factory/` head; `job_log` keeps 400 of 1000 lines; `load` on no comment → `({}, None)`; `save` twice with the same state → one write; one test per cap at its limit (allowed, record, then refused); a `rebasefix` 25 hours old no longer counts toward the daily cap; and, by this exact name because EF-66's and EF-67's cycle entries cite it, `class UpkeepStateCaps` with `def test_caps_bound_the_loop`: 20 simulated failures on one PR within one day allow at most 1 + 2 + 2 + 1 + 1 actions per run key and stop there.

- **Commit subject:** `feat(factory): PR upkeep client, fake and capped state comment (EF-60)`

## EF-61. Rebase upkeep (WG-14, part 2)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-61-upkeep-rebase` / `ef-61`, from `ef-g3a` with EF-60 merged.
- **New files:** `tools/factory/upkeep_rebase.py`, `tools/factory/test_upkeep_rebase.py`.
- **Spec:** [work-graph § 10.1](work-graph.md#101-rebase); `tools/build-lane/rebase_pr.py --help` (read it; do not edit it).

`run(args, gh, settings, now=None, runner=subprocess.run)`; `args.pr` (optional), `args.generation`.

1. Candidates: `[gh.pr_view(args.pr)]` when `args.pr`, else `gh.factory_prs()`. Skip drafts. Select a PR when:
   - `mergeable == "CONFLICTING"`; or
   - it has `factory:ready-for-approval` (a P3 label; absent today) and `compare("main", head)` shows more than 20 behind, or `now - updated_at` is over 3 days with any behind;
   - plain "behind" alone is never selected.
2. Per selected PR: `cmd = ["python3", "tools/build-lane/rebase_pr.py", "--json", "--push", "--onto", f"origin/{base}", head]`; parse the JSON line it prints.
   - **Exit 0:** run `git range-diff <old>...<new>` through `runner` (old and new from the JSON); when every line starts with a number pair joined by `=`, post once (marker-keyed) `<!-- factory:rebased from=<old> to=<new> patch-equal=true -->` with "Rebased onto `<base>`; every commit is patch-identical, so the earlier review still applies." Otherwise post `... patch-equal=false -->` with "Rebased onto `<base>`; the commits changed, so the review runs again."
   - **Exit 1 (semantic conflict):** `state, cid = upkeep_state.load(...)`; if `allowed(state, "rebasefix", base_sha, now)`: `gh.dispatch_workflow("factory-rebasefix.lock.yml", {"pr": str(pr), "base_sha": base_sha, "generation": str(args.generation + 1)})`, `record`, `save`, `say` on the PR "Rebase hit a conflict in <files>; the rebase-fix stage is trying once." Else `escalate(gh, pr, "human", why=f"Rebase onto {base} conflicts in {files} and the automatic fix is used up."[:300], check="Resolve the conflict on the branch by hand.")`.
   - **Exit 2 or 3:** `escalate(gh, pr, "human", why=f"rebase_pr.py stopped with exit {code}: {message}"[:300], check="Run rebase_pr.py by hand on the branch and read its preview.")`.
3. Print `status=ok rebased=<list|-> fixing=<list|-> escalated=<list|->`, return 0.

Tests (`FakeUpkeep`, a fake runner returning canned exits and JSON): a CONFLICTING PR with exit 0 and a patch-equal range-diff posts the `patch-equal=true` marker once, and a second run posts nothing; a non-identical range-diff posts `patch-equal=false`; exit 1 dispatches `factory-rebasefix.lock.yml` with the inputs above and records the cap; a second exit 1 on the same base sha escalates instead; exit 3 escalates with the message; a merely behind PR with no label is skipped; a fork PR is never selected; a draft is skipped.

- **Commit subject:** `feat(factory): mechanical rebase upkeep with capped conflict fixes (EF-61)`

## EF-62. CI triage (WG-15)

- **Type:** script + fixtures. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-62-ci-triage` / `ef-62`, from `ef-g3a` with EF-60 merged.
- **New files:** `tools/factory/ci_triage.py`, `tools/factory/test_ci_triage.py`, `tools/factory/fixtures/ci-logs/{infra-shutdown,infra-nospace,fmt,clippy,nextest}.log`.
- **Spec:** [work-graph § 10.2](work-graph.md#102-ci-failure-repair); owner ruling Q6; `docs/agents/rules-and-gotchas.md` (never `continue-on-error`).

```python
INFRA = ["runner has received a shutdown signal", "lost communication with the server",
         "No space left on device", "502 Bad Gateway", "503 Service Unavailable"]
def classify(job, log: str) -> str            # "infra" | "fmt" | "deterministic" | "test"
def pr_of(gh, run) -> int | None              # factory head branch, or gh-readonly-queue/main/pr-<N>-<sha>
def run(args, gh, settings, now=None) -> int  # args.pr, args.run_id, args.generation
```

1. `classify`: `conclusion == "startup_failure"` or any `INFRA` string → `infra`; job name `fmt` → `fmt`; job name starting `build-and-test` with a line matching `^\s*FAIL \[` (nextest) → `test`; everything else → `deterministic`.
2. `pr_of`: a `factory/` head → the open PR with that head (`factory_prs`); a `gh-readonly-queue/main/pr-(\d+)-` head → that PR if its head starts `factory/`; else `None` (print `status=skip reason=not-factory`, return 0).
3. `run`: `info = gh.run_info(id)`; take the failed jobs; classify each; act on the worst class in the order `infra`, `fmt`, `test`, `deterministic`:
   - **infra:** if `allowed(state, "infra-rerun", run_id)` and `info.attempt == 1`: `rerun_failed`, record. Else `escalate(gh, pr, "human", why="CI failed twice on runner or network trouble.", check="Fix the cause (runner, proxy, disk); never add continue-on-error.")`.
   - **fmt:** if `allowed(state, "fmt", head_sha)`: `config.write_output(settings, "action", "fmt")`, record. Else escalate human "Formatting still fails after the automatic fix."
   - **test:** `info.attempt == 1` and allowed → `rerun_failed`, record, `config.write_output(settings, "action", "watch")`. `info.attempt == 2` and the run is green → **flake**: `say` on the PR "Passed on rerun: <test names> look flaky."; propose one issue, deduped by the marker `<!-- factory:flaky test=<name> -->` against `gh.list_issues_by_creator(settings.bot_login, <30 days ago>)`, title `Flaky test: <name>`, labels `["factory:proposed"]` only if that label exists in `gh.list_labels()`, else none. `attempt == 2` and red → CI Doctor (below).
   - **deterministic**, or a repeated test failure: if the raw `stages.json` has an enabled `cidoctor` stage and `allowed(state, "cidoctor", "pr")`: dispatch its workflow with `{"pr": str(pr), "run_id": str(id), "generation": str(args.generation + 1)}`, record. Otherwise `escalate(gh, pr, "human", why="CI failed in <job>; CI Doctor is not installed yet (P4).", check="The failed job's log.")`.
4. `upkeep_state.save`; print `status=ok pr=<n> class=<c> action=<a>`.

Tests: each fixture log classifies as its name says; `startup_failure` is infra; `pr_of` maps a merge-queue head to PR 42 and ignores a non-factory PR; infra on attempt 1 reruns once, a second infra escalates and never reruns again; fmt writes `action=fmt` once per head sha; a test failure reruns, a green attempt 2 posts the flake comment and one proposed issue, a second identical run creates no second issue; the issue has no labels when `factory:proposed` is missing; a deterministic failure with no `cidoctor` stage escalates with "not installed".

- **Commit subject:** `feat(factory): classify factory CI failures, rerun once and report flakes (EF-62)`

## EF-63. Blocked outcomes, continuation and the split trigger (WG-13, part 1)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-63-continuation` / `ef-63`, from `ef-g3a`.
- **New files:** `tools/factory/continuation.py`, `tools/factory/test_continuation.py`. **Edited:** `tools/factory/aw_output.py`, `tools/factory/test_aw_output.py`, `tools/factory/stage_apply.py`, `tools/factory/test_stage_apply.py`, `tools/factory/schedule.py`, `tools/factory/test_schedule.py`.
- **Spec:** [work-graph § 7.1](work-graph.md#71-triggers-and-who-decides); D-EF48 (the `blocked:` noop convention).

1. **Outcome `blocked` (D-EF48).** In `aw_output.py`: a `noop` item whose message starts `blocked: context` or `blocked: too-large` makes the outcome `{"outcome": "blocked", "reason": "context"|"too-large", "hint": <rest of the message, at most 2000 characters>}` (other keys as before). Any other `blocked:` reason → `reason: "other"`. For `--stage split`, the first ```` ```json ```` fenced block in the comment item is parsed and written as `<out>/split.json`; no block → outcome `error` with summary "The split stage returned no proposal."
2. **stage_apply.** Accept `blocked` in step 2's schema check. New step 3b, before `quota`: `blocked` → remove `ACTIVE`, then `context` → `continuation.on_context(gh, settings, n, hint, run_url)`; `too-large` → post once `<!-- factory:split-request reason=too-large run=<id> -->` followed by the hint; `other` → `escalate(gh, n, "human", why=f"The agent stopped: {hint[:200]}", check="The agent job's log.", run_url=...)`. Print `status=ok result=blocked reason=<r>`.
3. **continuation.py:** `on_context(...)`: no `factory:cont-1` → add it, post "Context stop 1 of 2; the next run continues on the same branch." Has `cont-1`, no `cont-2` → add `cont-2`, post "Context stop 2 of 2." Has `cont-2` → post the `split-request` marker with `reason=context`. Then add `factory:ready` if missing, so the scheduler picks the item up again (R10: with no graph stage nothing restarts it).
4. **schedule.py split trigger**, before the start step: items with `factory:resplit`, or with an open item whose latest comment holds a `factory:split-request` marker newer than any `<!-- factory:split-dispatched ` marker. For each, at most once per pass and only when `settings.enabled` and the raw `stages.json` has an enabled `split` stage: add `factory:active`, post `<!-- factory:split-dispatched run=<run id> -->`, remove `factory:resplit` if present, dispatch the split workflow with `{"issue": str(n), "generation": str(g)}`. Without the stage: record `would split #n` in the status line.

Tests: aw_output `blocked: too-large Split by crate` gives reason and hint; a 3000-character hint is cut to 2000; a split comment with a fenced JSON block writes `split.json`; stage_apply on `blocked`/`context` adds `cont-1`, then `cont-2`, then the split request on the third; `too-large` posts the request once on a rerun; `other` escalates; the scheduler dispatches the split stage once for a `resplit` item and removes the label, never twice for the same request, and only records with no `split` stage.

- **Commit subject:** `feat(factory): blocked outcomes, continuation counters and the split trigger (EF-63)`

## EF-64. Diff scan and patch apply (WG-16, part 1)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-64-patch-apply` / `ef-64`, from `ef-g3a`.
- **New files:** `tools/factory/diff_scan.py`, `tools/factory/patch_apply.py`, `tools/factory/test_diff_scan.py`, `tools/factory/test_patch_apply.py`.
- **Spec:** [work-graph § 10.1 inference, § 10.2 scan](work-graph.md#102-ci-failure-repair).

1. `diff_scan.scan(patch: str) -> list[str]` returns one problem per offending line, quoting the file and the line: an added line containing `#[ignore`, `continue-on-error`, `retries =` or `retries:` in a nextest file, `@unittest.skip`, `pytest.mark.skip` or `#[cfg(skip`; a removed line matching `^\s*(#\[test\]|#\[tokio::test|def test_|fn test_)` with no added line in the same file matching the same name; any change under `.github/workflows/` or `.github/factory/`.
2. `patch_apply.run(args, gh, settings, now=None, runner=subprocess.run)` (called by stage_apply for the `rebasefix` stage, EF-67): read `<in>/patch.diff` and `<in>/outcome.json`; `pr = int(args.issue)`; `info = gh.pr_view(pr)`.
   - outcome not `success` or no patch → `escalate(gh, pr, "human", why="The rebase-fix stage produced no patch.", ...)`.
   - `scan` problems → `escalate(gh, pr, "human", why="The rebase-fix patch was rejected: " + problems[0][:200], check="The patch in the run artifact.")`.
   - else through `runner`, five commands: `git fetch origin <head> <base>`, `git checkout -B <head> origin/<base>`, `git apply --index <patch>` (the patch is the whole branch rebased onto `<base>` with the conflicts resolved, per the rebasefix prompt), `git commit -m "fix(factory): resolve rebase conflict (#<pr>)"`, `git push --force-with-lease=<head>:<expected head_sha> origin HEAD:<head>`. Any non-zero exit escalates human with the command and its last line. On success `say` "Pushed a conflict fix; the review runs again." and record nothing else.
   - Print `status=ok pushed=<true|false>`.

Tests: one test per scan rule, each with a minimal patch; a renamed test (removed and added with the same name) passes; `patch_apply` with a clean patch runs the five git commands in order with the lease sha; a scan hit runs no git command and escalates; a failing push escalates naming the push.

- **Commit subject:** `feat(factory): diff scan and leased patch push for conflict fixes (EF-64)`

## EF-65. Split stage workflow (WG-13, part 2)

- **Type:** workflow (gh aw source and lock) + config + prompt. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-65-split-stage` / `ef-65`, from `ef-g3b`.
- **Needs:** `gh aw version` prints `v1.4.8` (M6), else return `blocked` reason `gh-aw-missing`.
- **New files:** `.github/workflows/factory-split.md`, `.github/workflows/factory-split.lock.yml` (compiled), `.github/factory/prompts/split.md`. **Edited:** `.github/factory/stages.json`, `.github/workflows/factory-dispatcher.yml`, `.github/factory/loop-graph.json`, `tools/factory/aw-compile.ps1`, `tools/factory/test_aw_sources.py`.
- **Spec:** [work-graph § 7.1](work-graph.md#71-triggers-and-who-decides); the `factory-triage.md` on `main` (copy its structure).

1. `stages.json`: append `{"key": "split", "name": "Split", "workflow": "factory-split.lock.yml", "marker": "factory:split", "model": "claude-opus-5-5", "max_turns": 40, "timeout_minutes": 20, "tools": ["Read", "Grep", "Glob"], "enabled": true, "auto": false, "writes": false}`.
2. `factory-split.md`: copy `factory-triage.md` from `main` and change only: `name: "Factory: Split"`; `run-name: "Factory: Split #${{ inputs.issue }} g${{ inputs.generation }}"`; inputs `issue` and `generation`; `engine.model`, `max-turns` and `timeout-minutes` from the stage above; the prepare step passes `--stage split`; `safe-outputs` keeps `staged: true`, `threat-detection: true` and `add-comment: {max: 1, target: "*"}` and drops `add-labels`; in `factory_finish`, `finish --stage split ...` as before, then the app token step, then **two** steps. The first writes `factory-out/parent.json` when the parent has an open PR (env `GH_TOKEN`, `ISSUE`; `GITHUB_REPOSITORY` is a default variable):

   ```bash
   url="Factory-Issue: https://github.com/$GITHUB_REPOSITORY/issues/$ISSUE"
   gh pr list --state open --limit 100 --json number,headRefName,body > prs.json
   python3 - "$url" <<'PY'
   import json, sys
   m = [p for p in json.load(open("prs.json")) if p["body"].split("\n", 1)[0].strip() == sys.argv[1]]
   if m:
       json.dump({"branch": m[0]["headRefName"], "pr": m[0]["number"]}, open("factory-out/parent.json", "w"))
   PY
   ```

   The second runs `python3 tools/factory/factory.py split-apply --issue "$ISSUE" --in factory-out --generation "$GENERATION"` (env `GH_TOKEN`, `ISSUE`, `GENERATION`, `FACTORY_BOT_LOGIN`). The body imports `{{#runtime-import .github/factory/prompts/split.md}}`.
3. `prompts/split.md` (LF, at most 120 lines): the architect role, read-only; inputs in `factory-context/` (packet spec, outcome or worknote or review report, diff stat, siblings with files and edges); the output is **one** comment holding one ```` ```json ```` block in exactly the [§ 7.1 schema](work-graph.md#71-triggers-and-who-decides); the rules of § 7.2 (2 to 4 children, ids, depth, sibling-only blockers, 6000-character specs, no new owner-gated paths); `cannot-split` with a reason when the work cannot be cut.
4. `aw-compile.ps1`: the default `$Workflow` list gains `factory-split`; `lockguard` must then report one more lock. Run `pwsh tools/factory/aw-compile.ps1`; a compile rejection → return `blocked` reason `compile` with the exact error.
5. `factory-dispatcher.yml`: add `"Factory: Split"` to the `workflow_run.workflows` list.
6. `loop-graph.json`: entry `"factory-split.lock.yml": {"identity": "app", "emits": ["issues.opened", "issues.labeled", "issues.unlabeled", "issues.closed", "issue_comment.created", "issue_comment.edited", "pull_request.closed", "dispatch:factory-dispatcher.yml", "dispatch:regen-docs.yml"], "writes_paths": [], "sim_minutes": 15}`; add `"dispatch:factory-split.lock.yml"` to the Dispatcher's `emits`; run loop-lint and add one `cycles` entry per reported `undeclared cycle` that contains `factory-split.lock.yml`, with `"bound": "generation"` and `"test": "test_storm.StormCimmeria.test_pipeline_terminates"`.
7. `test_aw_sources.py`: the triage tests' pattern for the split source (name, inputs `issue` and `generation`, model and turns equal to the stage, `staged`, no `add-labels`, `factory_finish` runs `split-apply`, the App key only in `factory_finish`, no `${{` in a `run:`).

Checks: `pwsh tools/factory/aw-compile.ps1` → `status=ok`; rule 2 → OK; loop-lint → `status=ok findings=0`.

- **Commit subject:** `feat(factory): split stage on gh aw with journaled split-apply (EF-65)`

## EF-66. Upkeep workflow (WG-16, part 2)

- **Type:** workflow YAML + config + test. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-66-upkeep-workflow` / `ef-66`, from `ef-g3b` with EF-65 merged.
- **New files:** `.github/workflows/factory-upkeep.yml`, `tools/factory/test_workflows_upkeep.py`. **Edited:** `.github/factory/loop-graph.json`.
- **Spec:** [work-graph § 10, § 11.1](work-graph.md#111-runner-split); R12, R18; A1 point 7 (upkeep and `test.yml` are a `run-cap` cycle); loop-safety LG2 (upkeep cap 15).

1. `factory-upkeep.yml`: `name: "Factory: Upkeep"`; `run-name: "Factory: Upkeep #${{ inputs.pr || '0' }} g${{ inputs.generation || '0' }}"`; `on`: `push` `branches: [main]` with no `paths` (R12; not `factory/c*-w*`, R18: a moved integration branch is caught by the hourly pass); `schedule: [{cron: "17 * * * *"}]`; `workflow_run: {workflows: [ci], types: [completed]}`; `workflow_dispatch` inputs `pr` (string, default `""`) and `generation` (string, default `"0"`). `permissions: {}`. Workflow `concurrency: {group: "factory-pr-${{ inputs.pr || github.event.workflow_run.head_branch || 'sweep' }}", cancel-in-progress: false}`.
2. Job `rebase` (`if: vars.FACTORY_ENABLED == 'true' && github.event_name != 'workflow_run'`, `timeout-minutes: 15`, `permissions: {contents: read}`): pinned checkout with `fetch-depth: 0` and `persist-credentials: false`; app token (`id: app`); `breaker-check --latch-only`; `git config` the bot identity from `steps.app.outputs.app-slug`; `python3 tools/factory/factory.py upkeep-rebase --generation "$FACTORY_GENERATION"` plus `--pr "$PR"` when `PR` is non-empty (shell `if`), env `GH_TOKEN` (the app token), `PR`, `FACTORY_GENERATION`, `FACTORY_BOT_LOGIN`.
3. Job `triage` (`if: vars.FACTORY_ENABLED == 'true' && github.event_name == 'workflow_run' && github.event.workflow_run.conclusion == 'failure' && startsWith(github.event.workflow_run.head_branch, 'factory/')`, `timeout-minutes: 15`, `permissions: {contents: read, actions: read}`): checkout, app token, `breaker-check --latch-only`, then step `id: t`: `python3 tools/factory/factory.py ci-triage --pr 0 --run-id "$RUN_ID"` (ci_triage finds the PR itself; env `RUN_ID: ${{ github.event.workflow_run.id }}`, `GITHUB_OUTPUT` is inherited); then, `if: steps.t.outputs.action == 'fmt'`: checkout the head branch with the app token (`persist-credentials: true`, this job pushes), the pinned rust toolchain action from `regen-docs.yml`, `cargo fmt --all`, `python3 tools/docs-gen/regen.py`, and commit plus push only when `git status --porcelain` is non-empty (`fix(factory): cargo fmt and regenerated docs`).
4. `loop-graph.json`: entry `"factory-upkeep.yml": {"identity": "app", "emits": ["issue_comment.created", "issue_comment.edited", "issues.labeled", "issues.opened", "push:factory/**", "dispatch:factory-rebasefix.lock.yml"], "writes_paths": ["**/*.rs", "**/*.md"], "sim_minutes": 10}`; run loop-lint and add a `cycles` entry with `"bound": "run-cap"` and `"test": "test_upkeep_state.UpkeepStateCaps.test_caps_bound_the_loop"` for each reported `undeclared cycle` containing `factory-upkeep.yml`. If that test does not exist under that name in `test_upkeep_state.py`, return `blocked` reason `cap-test-name` (do not edit EF-60's file).
5. `test_workflows_upkeep.py` (PyYAML): the four triggers; both jobs time out at 15; the workflow `permissions` is `{}`; no `run:` contains `${{`; the `triage` job's `if` checks `factory/`; `push` lists only `main`; `loopguard.run` on the repo returns 0.

Checks: rule 2 → OK; loop-lint → `status=ok findings=0`.

- **Commit subject:** `feat(factory): PR upkeep workflow for rebases, reruns and fmt fixes (EF-66)`

## EF-67. Rebase-fix stage (WG-16, part 3)

- **Type:** workflow (gh aw source and lock) + config + prompt + script. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-67-rebasefix` / `ef-67`, from `ef-g3b` with EF-66 merged.
- **Needs:** M6, as EF-65.
- **New files:** `.github/workflows/factory-rebasefix.md`, `.github/workflows/factory-rebasefix.lock.yml` (compiled), `.github/factory/prompts/rebasefix.md`. **Edited:** `.github/factory/stages.json`, `.github/factory/loop-graph.json`, `tools/factory/aw-compile.ps1`, `tools/factory/test_aw_sources.py`, `tools/factory/stage_apply.py`, `tools/factory/test_stage_apply.py`.

1. `stages.json`: append `{"key": "rebasefix", "name": "Rebase fix", "workflow": "factory-rebasefix.lock.yml", "marker": "factory:in-review", "model": "claude-sonnet-5-5", "max_turns": 40, "timeout_minutes": 30, "tools": ["Read", "Grep", "Glob", "Edit"], "enabled": true, "auto": false, "writes": true}`.
2. `factory-rebasefix.md`: copy `factory-split.md` and change: `name: "Factory: Rebase fix"`; inputs `pr`, `base_sha`, `generation`; run-name `"Factory: Rebase fix #${{ inputs.pr }} g${{ inputs.generation }}"`; concurrency `factory-pr-${{ inputs.pr }}`; the prepare step runs `rebase_pr.py --json --onto origin/<base> <head>` without `--push` into `factory-context/` (the conflict preview); safe outputs `create-pull-request` is **not** used: the agent writes its resolution as a unified diff in one ```` ```diff ```` block in its single comment item; `factory_finish` runs `finish --stage rebasefix`, which writes `<out>/patch.diff` from that block (add this branch to `aw_output.py`), then `apply --stage rebasefix --issue "$PR" --in factory-out` with the app token and `persist-credentials: true` on its checkout.
3. `stage_apply.py`: first thing in `run`, `if stage.key == "rebasefix": return patch_apply.run(args, gh, settings, now)`. Test: the rebasefix stage calls `patch_apply.run` (patched) and touches no labels.
4. `prompts/rebasefix.md` (at most 80 lines): the implementer role; resolve only the listed conflict hunks; keep both sides' intent; never touch tests to make them pass, `.github/`, or generated blocks; output one diff block that turns `<base>` into the branch's full change with the conflicts resolved (the push squashes the branch into one commit; packet PRs squash-merge anyway), or `blocked: other <why>`.
5. `aw-compile.ps1` gains `factory-rebasefix`; compile as EF-65.
6. `loop-graph.json`: entry `"factory-rebasefix.lock.yml": {"identity": "app", "emits": ["issue_comment.created", "push:factory/**"], "writes_paths": ["**/*"], "sim_minutes": 30}`; loop-lint; declare each reported cycle containing it as in EF-66 (bound `run-cap`, the same test).
7. `test_aw_sources.py`: the rebasefix source checks as in EF-65, plus `Edit` only in this stage's tools.

Checks: as EF-65.

- **Commit subject:** `feat(factory): rebase-fix stage on gh aw with a scanned, leased push (EF-67)`

## EF-68. Docs: runbook, campaign-packet and the architect's graph duty (WG-17)

- **Type:** docs. **Agent:** documentation-writer. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-68-graph-docs` / `ef-68`, from `ef-g3b` with EF-67 merged.
- **Edited:** `docs/guides/factory-runbook.md` (or the runbook EF-34 wrote), `.claude/skills/campaign-packet/SKILL.md`, `.claude/agents/architect.md`, `docs/agents/doc-update-map.md`, `tools/factory/README.md`; then `python tools/agent-skills/sync.py` and commit what it regenerates.

1. Runbook: sections "Factory-run campaigns" (graph.toml, materialize, `factory:go` on a wave or campaign, `factory:hold`, the sticky ledger, the generated RESUME block), "Splits" (triggers, 2 to 4 children one level deep, `factory:resplit`), "PR upkeep" (rebase, one automatic rerun, flakes, the caps), "Stopping it" (the kill switch, the breaker). State plainly that G3 is untested live until P3.
2. campaign-packet skill: a "Factory-run campaigns" section: the architect writes `graph.toml` beside `work-packets.md`; `RESUME.md` holds a `gen:factory-ledger` block that nobody hand-edits; the wave-boundary RESUME rewrite does not apply to factory-run campaigns.
3. Architect agent: one rule line, "For a factory-run campaign, also write `graph.toml` and run `python tools/factory/factory.py graph-check`."
4. doc-update-map: rows for `tools/factory/**` graph modules and `docs/analysis/*/graph.toml`.
5. `tools/factory/README.md`: one line per G2 and G3 module. Files under `docs/` are CRLF; no file over 700 lines.

- **Commit subject:** `docs(factory): runbook and skill rules for factory-run campaigns (EF-68)`

## EF-U5. Split and upkeep on real factory PRs (WG-U2, owner)

- **Who:** the owner. **Status:** BlockedDependency on P3 (the Implement stage creates factory PRs).
- **Steps, once P3 runs:** force a too-large outcome on a sandbox packet (`blocked: too-large` noop) and watch the split stage, split-apply and the scheduler; add `factory:resplit` to another; push a conflicting change to `main` under an open factory PR and watch upkeep rebase or dispatch rebase-fix; break a test with a flaky sleep and watch one rerun and the flake issue.
- **Pass:** two to four children under the parent, edges as proposed, the parent tracks and closes with them; the conflict is fixed or escalated within the caps; exactly one rerun per failed run; loop-lint and the breaker stayed green throughout.
