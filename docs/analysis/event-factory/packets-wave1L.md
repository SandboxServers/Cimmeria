# event-factory: wave 1L (the loop lint), EF-35..EF-39 and EF-69

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-14
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [amendments](amendments.md), [guards](packets-guards.md), [loop safety](loop-safety.md), [resume card](RESUME.md)

Wave 1L puts the workflow loop lint (`loop-lint`) on `main` before any workflow that writes comments, labels or pushes ([loop-safety § 9.2](loop-safety.md#92-placement-and-merge-order)). It is loop-safety LS-01, LS-05, LS-03, LS-02 and LS-04, renumbered, plus EF-69, which the owner's D-EF39 ruling added: factory heads run CI on GitHub-hosted runners only, never on the colo runners ([amendments A15](amendments.md#a15-d-ef39-factory-heads-never-reach-the-colo-runners)). The rule table it implements is [loop-safety § 7](loop-safety.md#7-the-loop-lint-loop-lint); rulings R5-R7, R11-R16 and R20 in [amendments.md](amendments.md) settle its edge cases and are part of every spec here.

## Order and shipping

- One PR from `ef-w1l`, cut from `main` after wave 1 merged. Merge order: **35, 36, 37, 69, 38, 39**. One wave review (6 packets).
- EF-35 and EF-36 may start from `main` **now**: they import nothing from wave 1. Their branches merge into `ef-w1l` once it exists.
- EF-37 starts from `ef-w1l` with 35 merged. EF-69 starts from `ef-w1l` with 35 and 36 merged (in parallel with EF-37). EF-38 starts with 36 and 37 merged. EF-39 starts with 38 and 69 merged: its repo gate needs the routed workflows and wires LG15 into `loop-lint`.
- Wave 2G and wave G1 open when this PR has merged into `main`.

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo`. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK`. If `import yaml` fails locally, run `python -m pip install --user pyyaml==6.0.2` once.
3. Python: stdlib only, except that `loop_graph.py`, `loopguard*.py`, `storm.py` and their tests may import PyYAML, **lazily inside a function**. A missing module prints `status=error reason=pyyaml-missing` and returns 2. Start each module with a one-line docstring, then `from __future__ import annotations`. Python 3.12 and 3.13. Import flat (`import loop_graph`).
4. Command signature: `fn(args, gh, settings, now=None) -> int`; the last printed line is `status=...`. `factory.py` already registers `loop-lint` (EF-01, amendment A2). Do not edit `factory.py`, `gh.py`, `fakes.py` or `config.py`.
5. Line endings: `docs/**` CRLF; `tools/**` and `.github/**` LF (the Write tool's default). Files: soft cap 500 lines, hard cap 700; split at a seam near 500.
6. Edit only the named files. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with `git add <paths>; git commit -F <msgfile>`: the packet's subject, 1 to 3 body lines, then the attribution lines from your brief.
7. Tests are `unittest.TestCase` classes beside the code. No network, no real `gh`. Write YAML fixtures to a `tempfile.TemporaryDirectory()` unless the packet names a fixture folder. Every named test must fail when the packet's change is reverted.
8. Never write a secret, token, IP address, e-mail address or real GitHub login into any file. Use `alice`, `bob` and `factory[bot]`.
9. Workflow YAML: pinned action SHAs (checkout `3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`); top-level `permissions: {}` in new files; no `${{ }}` inside `run:`; `timeout-minutes` on every job; `persist-credentials: false`.
10. Near 90k context: commit only work that passes (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md` (CRLF) and return `blocked` with reason `context`.

## Contract excerpt LC1 (shared by EF-35..EF-39)

```python
# loop_graph.py (EF-35). All frozen dataclasses; tuples, never lists.
Trigger(event: str, types: tuple[str, ...], branches: tuple[str, ...], paths: tuple[str, ...],
        workflows: tuple[str, ...], inputs: tuple[str, ...])
Job(id: str, if_expr: str, timeout: int | None, concurrency: str | None, identity: str,   # "app" | "deploy-key" | "token"
    runs_on: str, run_text: str, uses: tuple[str, ...], permissions: dict | str | None)
Workflow(file: str, name: str, triggers: tuple[Trigger, ...], jobs: tuple[Job, ...], concurrency: str | None,
         run_name: str, gh_aw_frontmatter: dict | None, permissions: dict | str | None)   # file = basename
Edge(src: str, dst: str, via: str, skipped: bool)                                          # src, dst = basenames
Finding(rule: str, file: str, job: str, message: str)                                      # rule = "LG<n>"
Manifest(workflows: dict[str, dict], cycles: list[dict])
```

- `load_dir(root) -> tuple[list[Workflow], list[Finding]]`: the second list holds one `LG1` finding per file that does not parse or is not a mapping.
- The manifest is `<root>/.github/factory/loop-graph.json`; absent means `Manifest({}, [])`.
- `permissions` on `Job` and `Workflow` (R22): `None` when the key is absent or empty, the mapping when it is one, else the scalar as text (`"write-all"`, `"read-all"`).
- Output line format (EF-38): `LG<n> <file>[:<job>] <message>`; last line `status=ok findings=0` (exit 0) or `status=failed findings=<N>` (exit 1).

## EF-35. Workflow model and edge builder (LS-01)

- **Type:** script. **Agent:** packet-coder. **Host:** windows. **Size:** about 35k.
- **Branch / worktree:** `ef/EF-35-loop-graph` / `ef-35`, from `main` (may start now).
- **New files:** `tools/factory/loop_graph.py`, `tools/factory/test_loop_graph.py`.
- **Spec:** [loop-safety § 7.1](loop-safety.md#71-model-and-manifest), LC1, rulings R5, R7, R16.

Steps:

1. Write the LC1 dataclasses.
2. `_yaml()` imports PyYAML lazily and raises `ImportError` upward. `load_workflow(path) -> Workflow`: `on` arrives as `True` (PyYAML), the string key `"on"`, a string, a list or a map; normalise all four to `Trigger` objects. `types`, `branches`, `paths`, `workflows` read from the event's map; `inputs` = the keys of `workflow_dispatch.inputs`.
3. Per job: `if_expr` (`""` if absent, folded scalars joined), `timeout` (int or `None`), `concurrency` (a string, or the `group` of a map), `runs_on` (a list becomes a comma-joined string), `run_text` (all `run:` blocks joined with `\n`), `uses` (all `uses:` values), `permissions` (a dict; `{}` if absent). `identity`: `app` if any step `uses` starts with `actions/create-github-app-token@`; else `deploy-key` if any step has `with.ssh-key`; else `token`.
4. `load_dir(root)`: every `<root>/.github/workflows/*.yml`, sorted, plus every `*.md` there whose first line is `---` (the frontmatter up to the next `---` line becomes `gh_aw_frontmatter`, its `on` becomes the triggers, `jobs` is empty). Parse failures become `Finding("LG1", file, "", "does not parse: <first line of the error>")`.
5. `load_manifest(root)`.
6. `has_bot_guard(if_expr: str, event: str | None = None) -> bool`. Normalise: drop all whitespace, turn `"` into `'`. The guards are `sender.type!='Bot'`, `comment.user.type!='Bot'`, `sender.type=='User'`, `!endsWith(github.actor,'[bot]')` and `sender.login!=vars.FACTORY_BOT_LOGIN`. A guard occurrence immediately preceded by `github.event_name!='<X>'||` (an optional `(` before it) is **scoped** to event `X`; any other occurrence is unscoped. Return True if an unscoped guard exists, or a guard scoped to `event` exists. With `event=None`, scoped guards do not count.
7. `DEFAULT_TYPES = {"pull_request": ("opened", "synchronize", "reopened"), "pull_request_target": ("opened", "synchronize", "reopened")}`; any other event with no `types` matches every type.
8. `paths_overlap(a: tuple, b: tuple) -> bool`: True if either is empty; else True if any pair `x, y` has `x == y`, `fnmatch(x, y)`, `fnmatch(y, x)`, one of them is `**` or starts with `**/` and the other's last segment matches its last segment by `fnmatch`, or one ends with `/**` and the other starts with that prefix.
9. `build_edges(workflows, manifest) -> list[Edge]`, sorted by `(src, dst, via)`, de-duplicated:
   - `workflow_run`: for each listener trigger, an edge from every workflow whose `name` is in `trigger.workflows`, `via="workflow_run"`, never skipped.
   - For each manifest entry whose file is loaded, each emit:
     - `dispatch:X` or `rerun:X` → an edge to X if X is loaded and has a `workflow_dispatch` trigger (`rerun` needs none), from any identity, never skipped.
     - Other emits count only when the entry's `identity` (default: `app` if any job is `app`, else `deploy-key` if any job is, else `token`) is `app` or `deploy-key`.
     - `<event>.<type>`: an edge to every workflow with a trigger of that event whose types (or `DEFAULT_TYPES`) include the type. `pull_request.<type>` also reaches `pull_request_target` listeners of that type (R16).
     - `push:<glob>`: an edge to every `push` listener whose `branches` (empty = all) overlap the glob (`fnmatch` either way), and whose `paths` overlap the entry's `writes_paths`. A glob other than `main` also reaches `pull_request` listeners with type `synchronize`.
     - `skipped` is True when every job of the destination satisfies `has_bot_guard(job.if_expr, <event>)` (the emit's event; for `push` never).
   - Entries whose file is not loaded are ignored.

Tests (`test_loop_graph.py`, 10):

1. each `on` form (True key, list, string, map) gives the same trigger events;
2. identity detection: app, deploy-key, token;
3. a `pull_request` trigger without types matches `pull_request.synchronize` but not `pull_request.labeled`;
4. a `workflow_run` edge exists, and stays when the destination is bot-guarded;
5. a `dispatch:` edge from a token-identity entry;
6. no `issue_comment.created` edge from a token-identity entry;
7. a guarded listener makes the edge `skipped=True`;
8. a guard scoped `github.event_name != 'issues' || github.event.sender.type != 'Bot'` skips an `issues.labeled` edge but not a `pull_request.closed` edge to a `pull_request_target` listener of the same job;
9. a manifest entry for a missing file is ignored;
10. `push:main` with `writes_paths ["**/*.md"]` gives no edge to a listener with `paths ["crates/**"]`, and an edge to one with `paths ["docs/**/*.md"]`.

Revert proof: test 8 fails if the scoping rule is dropped; test 10 fails if paths are ignored.

- **Commit subject:** `feat(factory): loop graph model for the loop lint (EF-35)`

## EF-36. Limits and generation (LS-05)

- **Type:** script + config. **Agent:** packet-coder. **Host:** windows. **Size:** about 25k.
- **Branch / worktree:** `ef/EF-36-limits` / `ef-36`, from `main` (may start now).
- **New files:** `.github/factory/loop-limits.json`, `tools/factory/guard_limits.py`, `tools/factory/generation.py`, `tools/factory/test_guard_limits.py`, `tools/factory/test_generation.py`.
- **Spec:** [loop-safety § 6.3, § 6.8](loop-safety.md#68-limits-file).

1. `loop-limits.json`, two-space indent, trailing newline, exactly:

```json
{
  "runs_per_hour": {"factory-dispatcher.yml": 40, "factory-upkeep.yml": 20, "factory-materialize.yml": 6, "regen-docs.yml": 4, "factory-research.yml": 2, "factory-*.lock.yml": 12},
  "factory_runs_per_hour": 100,
  "issue_runs_per_hour": 6,
  "issue_runs_per_day": 20,
  "same_workflow_issue_per_hour": 3,
  "colo_runner_labels": ["cimmeria-linux", "cimmeria-linux-quick", "cimmeria-windows"],
  "max_generation": 6,
  "rate_floor": 500,
  "quota_pct_per_hour": 25,
  "watchdog": {"factory_runs_per_hour": 200, "repo_runs_per_hour": 600, "factory_run_minutes_per_day": 1500},
  "factory_workflows": ["factory-*.yml", "factory-*.lock.yml", "regen-docs.yml"],
  "watchdog_file": "factory-watchdog.yml"
}
```

2. `guard_limits.py`: `DEFAULTS` (the same dict, in code). `Limits` (frozen) with one field per key (`runs_per_hour` and `watchdog` as dicts, `factory_workflows` and `colo_runner_labels` as tuples). D-EF39: there is no colo job cap; `colo_runner_labels` names the colo runners a factory-caused job must never use (EF-41, EF-42 and LG15 read it). `load(root, env) -> Limits`: read `<root>/.github/factory/loop-limits.json` (absent → `DEFAULTS`), then apply overrides: for each top-level int key `k`, `env["FACTORY_BREAKER_" + k.upper()]`; for each watchdog key `w`, `env["FACTORY_BREAKER_WATCHDOG_" + w.upper()]`. `colo_runner_labels` is a list, so it has no override. An override must parse as an int > 0, else `ValueError(f"FACTORY_BREAKER_...: not a positive integer")`.
3. `Limits.limit_for(file) -> int | None`: the exact key, else the first glob key that `fnmatch`es, else `None`. `Limits.is_factory(file) -> bool`: any `factory_workflows` glob matches.
4. `generation.py`:
   - `parse_generation(text) -> int | None`: first the trailer `^Factory-Generation: (\d+)$` (multiline), else `\bg(\d{1,3})\b`; `None` if neither.
   - `next_generation(g, advanced) -> int`: `1` if `advanced` else `g + 1`.
   - `run_name(name, number, g) -> str`: `f"{name} #{number} g{g}"`.
   - `check(g, limits) -> tuple[bool, str]`: `(True, "")` if `g <= limits.max_generation`, else `(False, "generation")`.

Tests: `load` with no file equals `DEFAULTS`; `colo_runner_labels == ("cimmeria-linux", "cimmeria-linux-quick", "cimmeria-windows")`, and an env `FACTORY_BREAKER_COLO_RUNNER_LABELS=x` changes nothing; `DEFAULTS` has no key containing `self_hosted`; an override `FACTORY_BREAKER_MAX_GENERATION=3` gives 3; `"x"` and `"0"` raise; `limit_for("factory-triage.lock.yml") == 12`, `limit_for("test.yml") is None`; `is_factory("regen-docs.yml")`; parsing a title `Factory: Triage #4 g2` → 2, a trailer → its value, a plain title → `None`; `next_generation(5, True) == 1`, `(5, False) == 6`; `check(7, limits)` refuses and `check(6, limits)` passes with the default maximum.

- **Commit subject:** `feat(factory): loop limits and generation counter (EF-36)`

## EF-37. Cycles, dispatch scan and gh aw rules (LS-03)

- **Type:** script + fixtures. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-37-loop-cycles` / `ef-37`, from `ef-w1l` with EF-35 merged.
- **New files:** `tools/factory/loopguard_cycles.py`, `tools/factory/test_loopguard_cycles.py`, `tools/factory/fixtures/loopguard/cycle/**`, `tools/factory/fixtures/loopguard/demo-factory/**`.
- **Spec:** [loop-safety § 7.2](loop-safety.md#72-rules) rules LG7-LG10; rulings R5, R6.

1. `simple_cycles(edges) -> list[tuple[str, ...]]`: non-skipped edges only, self-loops excluded. For each start node `s` in sorted order, DFS over nodes greater than `s`; a path back to `s` is a cycle. Stop at 1,000 cycles. Each cycle starts at its smallest node.
2. `check_cycles(workflows, edges, manifest, root) -> list[Finding]`:
   - **LG7:** each non-skipped edge with `src == dst`: `Finding("LG7", src, "", f"self-edge via {via}")`.
   - **LG8:** an entry is *active* when every file in its `path` is loaded (R6). A found cycle matches an active entry when the node sets are equal. Unmatched cycle: `"undeclared cycle a -> b -> a"`. An active entry matching no cycle: `"stale cycle entry <path>"`. An active entry whose `bound` is not `generation`, `run-cap` or `state-transition`: `"bad bound"`. An active entry whose `test` (`module.Class.method`) is not found as `class Class` and `def method(` in `<root>/tools/factory/<module>.py`: `"missing test <test>"`.
   - **LG9:** a workflow with an `app` or `deploy-key` job and no manifest entry: `"writer has no manifest entry"`. A static dispatch in a job's `run_text` (`gh workflow run\s+["']?([\w.-]+\.ya?ml)`, `actions/workflows/([\w.-]+\.ya?ml)/dispatches`) whose target is not in that workflow's manifest `emits` as `dispatch:<target>`: `"undeclared dispatch <target>"`. A cross-repo dispatch (`gh workflow run` with ` -R ` or `--repo`, or `repos/<x>/<y>/` followed by `actions/workflows/` or `dispatches` where `<x>` does not start with `$`): `"cross-repo dispatch"`.
   - **LG10:** for a gh aw `.md`: a trigger other than `workflow_dispatch`; a key `reaction`, `status-comment` or `bots` anywhere in its `on` map; a `slash_command` or `label_command` trigger; a `safe-outputs` map without `staged: true`; no `max-ai-credits` key anywhere in the frontmatter (search nested dicts). For a `.lock.yml`: a job other than `factory_finish` with an `app` identity: `"App token outside factory_finish"`.
3. Fixture `cycle/`: `.github/workflows/ping.yml` and `pong.yml` and `.github/factory/loop-graph.json`:

```yaml
name: ping
on:
  workflow_dispatch:
  workflow_run:
    workflows: [pong]
    types: [completed]
concurrency: ping
permissions: {}
jobs:
  go:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - run: gh workflow run pong.yml
```

   `pong.yml` is the same with `ping` and `pong` swapped. The manifest: `{"workflows": {"ping.yml": {"identity": "token", "emits": ["dispatch:pong.yml"]}, "pong.yml": {"identity": "token", "emits": ["dispatch:ping.yml"]}}, "cycles": []}`.
4. Fixture `demo-factory/` (the [§ 2](loop-safety.md#2-worked-example-the-sample-factorys-comment-storm) topology): `factory-router.yml` (`on: issue_comment` types `[created]` and `issues` types `[labeled, closed]`; no concurrency; one job with an App token step `actions/create-github-app-token@0000000000000000000000000000000000000000` and `run: gh workflow run factory-stage.lock.yml`); `factory-stage.md` (frontmatter `on: {workflow_dispatch: {}, bots: ["factory[bot]"]}` and `safe-outputs: {add-comment: {}}`); `factory-stage.lock.yml` (`name: factory-stage`, dispatch only, job `agent` with an App token step); `factory-dispatcher.yml` (`workflow_run` of `[factory-stage]` types `[completed]`, App token, `run: gh workflow run factory-stage.lock.yml`); manifest entries for the three `.yml` files, the router emitting `["issue_comment.created", "dispatch:factory-stage.lock.yml"]`, the Dispatcher `["dispatch:factory-stage.lock.yml"]`; no cycles. Every job has `runs-on: ubuntu-latest` and `timeout-minutes: 5`.

Tests (`test_loopguard_cycles.py`), using `loop_graph.load_dir` on the fixture paths or temporary copies (`shutil.copytree`):

1. a self-edge (`chatty` written inline: App token, listens to and emits `issue_comment.created`) → LG7;
2. `cycle/` → one LG8 `undeclared cycle`; the same copy with an entry `{"path": ["ping.yml", "pong.yml"], "bound": "run-cap", "test": "test_x.T.test_y"}` and a file `tools/factory/test_x.py` holding `class T` and `def test_y(` → no LG8;
3. a stale entry → LG8 `stale`; an entry naming a missing file → no finding (R6);
4. a missing test method → LG8 `missing test`;
5. `gh workflow run x.yml -R other/repo` → LG9 `cross-repo dispatch`;
6. `demo-factory/` → findings include LG8 and LG10 (at least one each for `factory-stage.md` and `factory-stage.lock.yml`).

Revert proof: test 3's R6 half fails if inactive entries are reported stale.

- **Commit subject:** `feat(factory): loop lint cycle, dispatch and gh aw rules (EF-37)`

## EF-38. Structural rules and the `loop-lint` command (LS-02)

- **Type:** script + fixtures. **Agent:** packet-coder. **Host:** windows. **Size:** about 40k.
- **Branch / worktree:** `ef/EF-38-loop-lint` / `ef-38`, from `ef-w1l` with EF-36 and EF-37 merged (and wave 1 on `main`, so `factory.py` exists).
- **New files:** `tools/factory/loopguard.py`, `tools/factory/test_loopguard.py`, `tools/factory/fixtures/loopguard/clean/**`, `tools/factory/fixtures/loopguard/looping/**`.
- **Spec:** [loop-safety § 7.2](loop-safety.md#72-rules) LG1-LG6, LG11-LG14; § 6.4; rulings R7, R11, R12, R15, R22. (LG15 is EF-69's module; EF-39 wires it into `run`.)
- **Ruling 1 (review pass 1, R22):** the fix pass also edits `tools/factory/loop_graph.py` and `tools/factory/test_loop_graph.py` (EF-35's files, already on `ef-w1l`), and may move new rule tests to `tools/factory/test_loopguard_clauses.py` to keep `test_loopguard.py` under 500 lines.

1. **Scope helpers.** `is_factory(file)` = `limits.is_factory(file)`. A workflow is *in LG2/LG3 scope* when it is factory, has a manifest entry, or listens to `issue_comment`, `issues`, `workflow_run`, or `pull_request`/`pull_request_target` with type `labeled`.
2. `check_structure(workflows, manifest, stage_budgets, limits) -> list[Finding]`:
   - **LG1:** two `.yml` workflows with the same `name` (gh aw `.md` files are not compared).
   - **LG2:** an in-scope job without `timeout`, or over its cap: `factory-dispatcher.yml` 10, `factory-watchdog.yml` 5, `factory-checks.yml` 15, `factory-upkeep.yml` 15, `factory-materialize.yml` 10, `regen-docs.yml` 30, `factory-research.yml` job `agent` 70 and other jobs 10; a stage workflow (a `stage_budgets` key) job `agent` `budget + 5`, jobs `prepare`, `apply` and `factory_finish` 10. Other jobs: presence only.
   - **LG3:** an in-scope workflow with no workflow-level `concurrency` and a job with none.
   - **LG4:** a factory workflow with a trigger outside `{issues, pull_request_target, workflow_run, workflow_dispatch, schedule, push, pull_request}`; `issues` whose types are not exactly `("labeled",)`; `pull_request_target` whose types are not exactly `("closed",)`.
   - **LG5:** any workflow listening to `issue_comment`, `issues`, or `pull_request`/`pull_request_target` with type `labeled`: each job must satisfy `loop_graph.has_bot_guard(job.if_expr, <that event>)` for each such event.
   - **LG6:** any workflow listening to `issue_comment`: each job's normalised `if` (no whitespace, `'` quotes) must contain `!contains(github.event.comment.body,'<!--factory:')`.
   - **LG11 (R7):** a `workflow_run` trigger naming `Factory: Dispatcher` or `Factory: Watchdog`; a `workflow_run` trigger whose types are not `("completed",)`; one naming more than 10 workflows.
   - **LG12:** the file named `limits.watchdog_file`: a trigger other than `schedule` and `workflow_dispatch`; any `app` job; `gh workflow run` or `/dispatches` in any `run_text`; workflow `permissions` not exactly `{}` (absent and `write-all` fail, R22); a job `permissions` that is a scalar (`write-all`, `read-all`); a job permission key outside `{actions: write, issues: write, contents: read}` or a higher value than listed.
   - **LG13 (R15):** a factory workflow with a `workflow_dispatch` trigger, other than the watchdog file, whose dispatch `inputs` lack `generation` or whose `run_name` lacks `generation`.
   - **LG14 (R11, R12):** a factory `push` trigger with no `branches`; a factory `push` trigger on `main` with no `paths`, except `factory-upkeep.yml`; a writer `W` (manifest `writes_paths` non-empty) whose push edge reaches a factory listener `L != W` whose push `paths` are non-empty and overlap, when `L` can reach `W` over non-skipped edges and no active cycle entry contains both.
3. `run(args, gh, settings, now=None) -> int`: `root = Path(args.root) if getattr(args, "root", None) else Path(__file__).resolve().parents[2]`. Catch `ImportError` from PyYAML → `status=error reason=pyyaml-missing`, return 2. Load workflows, manifest, `limits = guard_limits.load(root, {})` and `stage_budgets = {s["workflow"]: s["timeout_minutes"] for s in json.load(<root>/.github/factory/stages.json)}` (`{}` if absent). Findings = load errors + `check_structure` + `loopguard_cycles.check_cycles`, sorted by `(int(rule[2:]), file, job, message)`. Print each, then the status line.
4. Fixtures: `clean/.github/workflows/factory-thing.yml` (dispatch with input `generation`, `run-name: "Factory: Thing #0 g${{ inputs.generation }}"`, concurrency `factory-thing`, one token job with `timeout-minutes: 5`) and `clean/.github/factory/loop-graph.json` = `{"workflows": {}, "cycles": []}`; `looping/.github/workflows/chatty.yml` (listens to `issue_comment`, App token step, `run: echo hi`, timeout 5, concurrency `chatty`) and a manifest entry `{"chatty.yml": {"identity": "app", "emits": ["issue_comment.created"]}}`.

Tests (`test_loopguard.py`): `run` on `clean` returns 0 with `status=ok findings=0`; `looping` returns 1 with LG5, LG6 and LG7; `demo-factory` reports LG4, LG5, LG8 and LG10; one minimal failing case each for LG1, LG2 (missing and over-cap), LG3, LG4, LG5, LG6, LG11, LG12, LG13 and LG14 (written to temporary roots); an unguarded comment listener named `notify.yml` (not factory) fails LG5; the watchdog file without a `generation` input does not fail LG13. Capture stdout with `contextlib.redirect_stdout`.

Revert proof: the R15 test fails if the watchdog exemption is removed; the LG5 non-factory test fails if LG5 is scoped to factory files.

- **Commit subject:** `feat(factory): loop-lint command and structural rules (EF-38)`

## EF-39. Manifest, CI job and the existing writer workflows (LS-04)

- **Type:** config + workflow YAML + test. **Agent:** packet-coder. **Host:** windows. **Size:** about 33k.
- **Branch / worktree:** `ef/EF-39-loop-gate` / `ef-39`, from `ef-w1l` with EF-38 and EF-69 merged.
- **New files:** `.github/factory/loop-graph.json`, `tools/factory/test_loopguard_repo.py`.
- **Edited:** `.github/workflows/factory-checks.yml`, `release-on-comment.yml`, `launcher-release-on-comment.yml`, `regen-docs.yml`, `senpai-review.yml`; `tools/factory/loopguard.py` (step 6 only).
- **Spec:** [loop-safety § 7.1, § 7.3](loop-safety.md#73-tests); rulings R13, R14, R16, R20, R21.

1. `loop-graph.json`, two-space indent. Entries (later packets add their own: EF-42 the watchdog, EF-59 materialize and the Dispatcher's PR emits, EF-65..67 split, upkeep and rebase-fix):

```json
{
  "workflows": {
    "factory-dispatcher.yml": {"identity": "app", "commands": ["route", "breaker-check"],
      "emits": ["issues.labeled", "issues.unlabeled", "issue_comment.created", "issue_comment.edited",
                "dispatch:factory-triage.yml", "dispatch:factory-triage.lock.yml", "dispatch:factory-research.yml"],
      "writes_paths": [], "sim_minutes": 1},
    "factory-triage.yml": {"identity": "app", "emits": ["issues.labeled", "issues.unlabeled", "issue_comment.created"], "writes_paths": [], "sim_minutes": 2},
    "factory-triage.lock.yml": {"identity": "app", "emits": ["issues.labeled", "issues.unlabeled", "issue_comment.created"], "writes_paths": [], "sim_minutes": 6},
    "factory-research.yml": {"identity": "app", "emits": ["issues.labeled", "issues.unlabeled", "issue_comment.created"], "writes_paths": [], "sim_minutes": 30},
    "regen-docs.yml": {"identity": "deploy-key", "emits": ["push:main"], "writes_paths": ["**/*.md"], "sim_minutes": 3},
    "senpai-review.yml": {"identity": "app", "emits": ["issue_comment.created", "issue_comment.edited", "pull_request.unlabeled"], "writes_paths": [], "sim_minutes": 10},
    "release-on-comment.yml": {"identity": "token", "emits": ["dispatch:release-container.yml"], "writes_paths": [], "sim_minutes": 1},
    "launcher-release-on-comment.yml": {"identity": "token", "emits": ["dispatch:launcher-release.yml"], "writes_paths": [], "sim_minutes": 1}
  },
  "cycles": [
    {"path": ["factory-dispatcher.yml", "factory-triage.yml"], "bound": "state-transition", "test": "test_storm.StormCimmeria.test_pipeline_terminates"},
    {"path": ["factory-dispatcher.yml", "factory-triage.lock.yml"], "bound": "state-transition", "test": "test_storm.StormCimmeria.test_pipeline_terminates"},
    {"path": ["factory-dispatcher.yml", "factory-research.yml"], "bound": "state-transition", "test": "test_storm.StormCimmeria.test_pipeline_terminates"}
  ]
}
```

2. `factory-checks.yml`: add a second job `loop-lint` (`runs-on: ubuntu-latest`, `timeout-minutes: 10`, `permissions: {contents: read}`, the pinned checkout with `persist-credentials: false`, a step `python3 -c "import yaml" || python3 -m pip install --user pyyaml==6.0.2`, a step `python3 tools/factory/factory.py loop-lint`). Make the `pull_request` `paths` cover `.github/**` and `tools/factory/**` (add whichever is missing).
3. `release-on-comment.yml` and `launcher-release-on-comment.yml`: append to the `dispatch` job's `if:` ` && github.event.comment.user.type != 'Bot' && !contains(github.event.comment.body, '<!-- factory:')`.
4. `regen-docs.yml` (R13): `timeout-minutes: 30` on job `regen`; a `workflow_dispatch` input `generation` (string, not required, default `"0"`, description `Loop-guard hop counter (leave 0)`); `run-name: "regen-docs #0 g${{ inputs.generation || '0' }}"` under `name:`.
5. `senpai-review.yml` (R14): prepend `github.event.sender.type != 'Bot' &&` as the first line of the `review` job's `if:`. Change nothing else in that file.
6. `loopguard.py` (R20, LG15): add `import loopguard_runners` and append `loopguard_runners.check_runners(workflows, limits)` to the findings that `run` sorts and prints. Change nothing else in that file.
7. `test_loopguard_repo.py`: (1) `loopguard.run(Namespace(root=<repo root>), None, None)` returns 0 and prints `status=ok findings=0`; (2) copy `.github/workflows` and `.github/factory` into a temporary root, strip the step-3 text from `release-on-comment.yml`, and expect an LG5 finding for that file; (3) every loaded workflow with an `app` or `deploy-key` job has a manifest entry; (4) in the same kind of copy, remove the first occurrence of `startsWith(github.head_ref || github.ref_name, 'factory/') || ` from `test.yml` and expect the line `LG15 test.yml:changes colo runner without the factory-head route`.
8. If the repo shows a finding these steps do not cover, change nothing else: write the finding lines to `worknotes/EF-39.md` and return `blocked` with reason `repo-finding`. The architect rules on it.

Checks: rule 2 → OK; `python tools/factory/factory.py loop-lint` → `status=ok findings=0`.

Revert proof: test 2 fails without the step-3 guard; test 1 fails without the manifest, and without either `/release` entry (LG9 `undeclared dispatch`, R21); test 4 fails without step 6.

- **Commit subject:** `feat(factory): loop-lint gate on the repo and guards on existing writers (EF-39)`

## EF-69. Factory heads off the colo runners, and lint rule LG15 (D-EF39)

- **Type:** workflow YAML + script + doc (tests). **Agent:** packet-coder. **Host:** windows. **Size:** about 30k.
- **Branch / worktree:** `ef/EF-69-hosted-factory-ci` / `ef-69`, from `ef-w1l` with EF-35 and EF-36 merged (in parallel with EF-37).
- **New files:** `tools/factory/loopguard_runners.py`, `tools/factory/test_loopguard_runners.py`.
- **Edited:** the 14 workflows below; `tools/ci-runners/README.md`. Do not edit `loopguard.py` (EF-39 wires the rule in).
- **Spec:** [loop-safety § 6.6 and LG15 in § 7.2](loop-safety.md#66-colo-runners-never-for-factory-heads-d-ef39), LC1, ruling R20 ([A15](amendments.md#a15-d-ef39-factory-heads-never-reach-the-colo-runners)).

**The ruling (D-EF39, owner, 2026-12-12):** CI on factory-pushed branches runs on GitHub-hosted runners only, never on the colo runners (`cimmeria-linux`, `cimmeria-linux-quick`, `cimmeria-windows`). Code reaches the colo only in the merge queue, after owner approval. A factory head is any branch under `factory/`. Today 27 colo `runs-on` expressions send fork and Dependabot PRs to hosted runners and everything else to the colo; this packet adds factory heads to the hosted side.

1. **Routing.** In every `.github/workflows/*.yml`, replace each `github.actor == 'dependabot[bot]' || ` with `github.actor == 'dependabot[bot]' || startsWith(github.head_ref || github.ref_name, 'factory/') || `. Use one PowerShell call (absolute paths, LF and no BOM kept):

   ```powershell
   Set-Location <wt>; $old = "github.actor == 'dependabot[bot]' || "; $new = $old + "startsWith(github.head_ref || github.ref_name, 'factory/') || "; Get-ChildItem "<wt>\.github\workflows\*.yml" | ForEach-Object { $t = [IO.File]::ReadAllText($_.FullName); if ($t.Contains($old)) { [IO.File]::WriteAllText($_.FullName, $t.Replace($old, $new), (New-Object Text.UTF8Encoding $false)) } }
   ```

   Expected: at least 27 replacements in at least 14 files (at 1f812eee7: 30 in 15 files, the additions being `coverage.yml` and a `launcher-desktop` job; the list below is the count when the packet was written; the rule is that every colo `runs-on` carries the term, which LG15 enforces) (`agent-skills` 1, `client-launch` 3, `client-patches-build` 1, `client-telemetry-build` 1, `figure-sources` 1, `figure-style` 1, `launcher-desktop` 3, `launcher-runtime-probe` 2, `markdownlint` 1, `pr-container` 1, `spec-lint` 1, `spec-touch` 1, `test` 9, `wireclient` 1). The two main-only reporters (`test.yml` `nightly-report`, `pr-container.yml` `report`) have no Dependabot term and stay as they are.
2. **Comments.** In the same files replace the text `fork/Dependabot PR` with `fork, Dependabot or factory-branch PR` (9 places). In `test.yml`'s header, `Fork PRs and` / `# Dependabot PRs always get GitHub-hosted` becomes `Fork PRs,` / `# Dependabot PRs and factory/* branches always get GitHub-hosted` (rewrap to keep lines near 80 characters). In `pr-container.yml` the comment `except fork PRs and` / `CI_LINUX_RUNNER=hosted` names Dependabot and factory branches too.
3. **`tools/ci-runners/README.md`** (keep its existing line endings): line 9's "Fork PRs and Dependabot PRs always get GitHub-hosted runners." adds factory branches (`factory/*`, the event factory's PR heads) and that factory code reaches these runners only in the merge queue; the `ubuntu-latest` row of the label table lists "factory branches"; after the **Dependabot PRs** bullet add a **Factory branches** bullet: routed to GitHub-hosted runners by `startsWith(github.head_ref || github.ref_name, 'factory/')`, because the factory pushes agent-written code there and the owner ruled it reaches these machines only through the merge queue; `loop-lint` rule LG15 fails a colo `runs-on` without the term; the routing example under "Routing and the kill switch" gains the term; the Windows pool's "Dependabot PRs go to GitHub-hosted runners" adds factory branches.
4. **`loopguard_runners.py`** (LG15; PyYAML not needed, it takes loaded `Workflow` objects):

   ```python
   ROUTE_TERM = "startsWith(github.head_ref||github.ref_name,'factory/')"      # normalised form
   RESEARCH = ("factory-research.yml", "agent", "self-hosted,Windows,cimmeria-lab")
   def norm(s: str) -> str: ...            # drop all whitespace, turn '"' into "'"
   def head_reachable(wf) -> bool: ...     # a factory head can trigger this workflow
   def check_runners(workflows, limits) -> list[Finding]: ...
   ```

   - `head_reachable`: a trigger with event `pull_request`, `pull_request_target` or `workflow_call`; or a `push` trigger whose `branches` is empty or holds a glob `b` with `fnmatch.fnmatchcase("factory/c1-w1", b)`.
   - For each job, with `r = norm(job.runs_on)`, `colo = any(l in r for l in limits.colo_runner_labels)`, findings `Finding("LG15", wf.file, job.id, <message>)`:
     - `(wf.file, job.id) == RESEARCH[:2]` and `r != RESEARCH[2]` → `research agent must run on self-hosted,Windows,cimmeria-lab`;
     - otherwise, in a factory workflow (`limits.is_factory(wf.file)`): `"${{" in r` → `factory job runs-on must be a literal`; else `colo` or `self-hosted` or `cimmeria-lab` in `r` → `factory job on a self-hosted runner: <job.runs_on>`;
     - otherwise, `cimmeria-lab` in `r` → `cimmeria-lab outside the research agent`;
     - otherwise, `head_reachable(wf)` and `colo` and `ROUTE_TERM not in r` and `"github.ref=='refs/heads/main'" not in norm(job.if_expr)` → `colo runner without the factory-head route`.
   - Sort by `(file, job, message)`.
5. **Tests** (`test_loopguard_runners.py`, 7; YAML in a `TemporaryDirectory`, loaded with `loop_graph.load_dir`, limits from `guard_limits.load(<tmp root>, {})`):
   1. `factory-thing.yml` job on `[self-hosted, linux]` → `factory job on a self-hosted runner`;
   2. `factory-research.yml` job `agent` on `[self-hosted, Windows, cimmeria-lab]` → none; on `[self-hosted, Windows]` → `research agent must run ...`;
   3. a factory job on `${{ vars.X }}` → `factory job runs-on must be a literal`;
   4. `ci.yml` (`on: pull_request`) job on `${{ github.actor == 'dependabot[bot]' && 'ubuntu-latest' || 'cimmeria-linux' }}` → `colo runner without the factory-head route`; with the route term added → none;
   5. the same job with `if: always() && github.ref == 'refs/heads/main'` → none; a workflow with only `push: branches: [main]` on `cimmeria-linux` → none; with `push: branches: ['factory/**']` → the finding;
   6. a non-factory job on `[self-hosted, Windows, cimmeria-lab]` → `cimmeria-lab outside the research agent`;
   7. the real repo after step 1: `workflows, _ = loop_graph.load_dir(<repo root>)`, then `check_runners(workflows, guard_limits.load(<repo root>, {}))` returns `[]`.

Revert proof: test 7 fails if step 1 is skipped (27 findings); test 5's main-only half fails if the `if:` exemption is removed.

Checks: rule 2 → OK; `(Select-String -Path <wt>\.github\workflows\*.yml -SimpleMatch "startsWith(github.head_ref || github.ref_name, 'factory/') || ").Count` prints at least 27 (30 at 1f812eee7); `(Select-String -Path <wt>\.github\workflows\*.yml -Pattern 'cimmeria-(linux|windows)' | Where-Object { $_.Line -match '^\s*runs-on:' -and $_.Line -notmatch 'startsWith\(github\.head_ref' }).Count` prints 2; `git diff --stat` lists only the 14 workflows, the README and the two new files.

- **Commit subject:** `ci: route factory heads to GitHub-hosted runners, lint rule LG15 (EF-69)`