# event-factory: work packets, wave 2 (P0 apply, workflows, runbook)

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and packet-reviewers of this campaign · **Updated:** 2026-12-12
> **Companions:** [Ledger](README.md), [wave 1 and the contract](work-packets.md), [amendments](amendments.md), [guards and storm](packets-guards.md), [wave 3: gh aw core](packets-wave3.md), [wave 4](packets-wave4.md), [resume card](RESUME.md)
>
> **Historical (2026-12-16):** the Python event factory was retired by [factory-replacement](../factory-replacement/README.md). Kept as a record; nothing is dispatched from here.

The dispatch rules and the contract (C1-C11) are in [work-packets.md](work-packets.md). Read the contract sections each packet names there. Wave 2 is engine-agnostic: its plain-Actions Triage workflow (EF-11) runs only the dry-run stub, and wave 3 (EF-24) replaces it with the gh aw source and lock.

## Packet rules (every packet in this file)

1. `Host: windows`. Use the PowerShell tool only, never Bash. Start every PowerShell call with `Set-Location <worktree>;`. File tools take absolute paths inside the worktree.
2. No `cargo` of any kind. The check is `python -m unittest discover -s tools/factory -p "test_*.py" -v`, run in the foreground from the worktree root. It must print `OK` with zero failures and zero errors.
3. Python: stdlib only (PyYAML is allowed in `test_workflows.py` only). Start each module with a one-line docstring, then `from __future__ import annotations`. Must run on Python 3.12 and 3.13. Modules import each other flat (`import config`).
4. Line endings: files under `docs/` are CRLF. `tools/factory/**` and `.github/**` are LF (the Write tool's default). To write a CRLF doc, write it, then convert it in PowerShell with an **absolute path**: `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace '(?<!\r)\n',"`r`n"; [IO.File]::WriteAllText($p,$t,(New-Object Text.UTF8Encoding $false))`.
5. Files: soft cap 500 lines, hard cap 700.
6. Edit only the files the packet names. No `git stash`, no push, no `git worktree prune`, no `git add -A` or `git add .`. Commit with explicit paths.
7. Commit message: the subject the packet gives, a blank line, one to three body lines, then the attribution lines from your brief.
8. Tests are `unittest.TestCase` classes in `tools/factory/test_<module>.py`, with no network and no real `gh` (`fakes.FakeGitHub`). Pass `now=` explicitly. Each named test must fail when the change is reverted.
9. Never write a secret, token, IP address, e-mail address or real GitHub login into any file.
10. Workflow YAML: pins, permissions, runner and env rules are C10. **No `${{ }}` inside a `run:` block.** Never add a step that prints a secret or the event payload.
11. Near 90k context: commit only passing work (subject suffix `(part N)`), write `docs/analysis/event-factory/worknotes/<packet>.md`, and return `blocked` with the reason `context`.

## Order inside wave 2 (merge pass, 2026-12-12)

- **EF-08 ships in wave 2G** ([packets-guards.md](packets-guards.md)) with the guard client, the breaker and the watchdog. Its spec stays below. Wave 2 opens when wave 2G has merged into `main`, so the loop lint, the breaker and the watchdog are on `main` before any workflow that writes ([loop-safety § 9.2](loop-safety.md#92-placement-and-merge-order)).
- Wave 2 is EF-10, EF-11, EF-13, EF-09, EF-43 (storm simulator, in packets-guards.md) and EF-12. One PR from `ef-w2`, cut from `main` after wave 2G merged.
- EF-10, EF-11, EF-13 and EF-09 run in parallel from `ef-w2` at its start. They share no file.
- EF-43 starts from `ef-w2` with EF-10 **and** EF-11's reviewed heads merged into its worktree (by `ops`, not into `ef-w2`).
- EF-12 starts from `ef-w2` once 10, 11 and 43 are merged.
- **Merge order into `ef-w2`:** 10, 13, 09, then **11 and 43 back to back** (no check between them: once both workflows exist, `test_loopguard_repo` needs `test_storm.StormCimmeria.test_pipeline_terminates`, which EF-43 adds), then 12.
- Amendments: [amendments.md](amendments.md) A1 (generation), A5 (EF-09) and A6 (EF-10..12) are already written into the packets below. EF-13 also takes A7.

## EF-08. Proposal validation

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-08-proposals` / `ef-08`, from `main`.
- **Contract:** C2, C6, C8, C9.
- **New files:** `tools/factory/proposals.py`, `tools/factory/test_proposals.py`.

```python
class ProposalError(ValueError): ...
MAX_COMMENT = 20000
def load(path: Path) -> dict                 # ProposalError: missing file, invalid JSON, or not an object
def validate(stage: config.Stage, p: dict, known_labels: set[str]) -> list[str]   # [] means valid
def neutralise_mentions(text: str) -> str    # re.sub(r"(?<![\w.`])@(?=[A-Za-z0-9-])", "@​", text)
def valid_path(s: object) -> bool            # rule 5a for one entry; EF-22 and EF-29 reuse it
```

`validate` collects every error (one short sentence each) rather than stopping at the first:

1. The keys are exactly `schema`, `stage`, `comment`, `labels_add`, `labels_remove`, `noop`, plus the optional `paths`. Name each missing or extra key.
2. `schema == config.PROPOSALS_SCHEMA`; `stage == stage.key`; `noop` is a bool.
3. `comment` is a str of 1..`MAX_COMMENT` characters, starts with `f"### Factory: {stage.name}"`, and doesn't contain `<!-- factory:`.
4. `labels_add` and `labels_remove` are lists of str. Each label is in `known_labels`, and none starts with `factory:`. No label is in both lists.
5. If `noop` is true, both lists are empty.
5a. `paths`, when present: a list of 0 to 10 str, each 1 to 200 characters, not starting with `/`, containing no `..`, no whitespace and no comma.
6. Per-stage label rules, as `RULES: dict[str, Callable[[dict], list[str]]]`. For `"triage"` when `noop` is false: `labels_add` has exactly one `size:` label, exactly one `risk:` label and 1 to 3 `affects:` labels, and nothing else; `labels_remove` holds only `size:`, `risk:` or `affects:` labels. A stage with no `RULES` entry and a non-empty `labels_add` gets the error `no label rules for stage <key>`.

Tests (`test_proposals.py`; the stage from the real `stages.json`, `known_labels` from `config.load_labels`):

- a valid triage proposal → `[]`; a valid noop proposal → `[]`; a valid proposal with `"paths": ["tools/factory/", "docs/x.md"]` → `[]`; `paths` with `"../etc"`, with `"/abs"`, with `"a b"` and with 11 entries → one error each;
- one test per rule: an extra key `steer`; a wrong schema; `stage` `"spec"`; a 20001-character comment; a comment starting `### Factory: Spec`; a comment containing `<!-- factory:marker`; an unknown label `size:XXL`; the label `factory:go` in `labels_add`; two `size:` labels; zero `affects:` labels; four `affects:` labels; `noop` true with a label;
- `load` of a missing file, of `not json`, and of `[]` each raise `ProposalError`;
- `neutralise_mentions("ping @alice and a@b.com and `@x`")` changes only `@alice`.

Revert proof: each rule's test asserts that a specific error appears, so deleting the rule fails it.

Checks: rule 2 → OK.

- **Commit subject:** `feat(factory): validate stage proposals against the label allowlist (EF-08)`

## EF-09. Apply

- **Type:** script. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-09-apply` / `ef-09`, from `ef-w2` (EF-08 is on `main` from wave 2G).
- **Contract:** C2, C4, C5, C8, C9.
- **New files:** `tools/factory/stage_apply.py`, `tools/factory/test_stage_apply.py`.

`run(args, gh, settings, now=None) -> int`. Validate everything before the first write, so a rejected result changes nothing except the escalation (design § 5.2).

1. `stage = config.find_stage(...)`; `issue = gh.get_issue(args.issue)`. If `ACTIVE not in issue.labels`: print `status=skip reason=not-active`, return 0.
2. Read `<in_dir>/outcome.json`. If it's missing, isn't JSON, has the wrong `schema`, or has an `outcome` outside `success|quota|error`: `escalate(gh, n, "human", why="The agent job left no readable outcome.", check="The agent job's log and its factory-out artifact.", run_url=settings.run_url)`, print `status=ok result=escalated`, return 0.
3. `quota`: remove `ACTIVE`, add `PAUSED`, `escalate.say` "Paused: the Claude subscription's usage limit was reached. The factory retries this issue by itself, for up to 24 hours.", print `status=ok result=paused`, return 0.
4. `error`: `escalate(gh, n, "human", why=f"The agent reported an error: {summary[:300]}", check="The agent job's log.", run_url=settings.run_url)`, return 0.
5. `success`: `p = proposals.load(<in_dir>/proposals.json)` (on `ProposalError`, escalate "The agent produced no readable proposal."), then `errors = proposals.validate(stage, p, {l["name"] for l in config.load_labels(settings.config_dir)})`. If there are errors: `escalate(gh, n, "human", why="The agent's proposal was rejected: " + "; ".join(errors[:5]), check="The proposals.json in the run's factory-out artifact.", run_url=settings.run_url)`, return 0.
6. Build the body per C8: `proposals.neutralise_mentions(p["comment"]).rstrip()`, a blank line, `<!-- factory:marker stage={stage.key} run={config.run_id(settings)} -->`, a newline, then the footer. The footer takes `aic` from the outcome (`int(outcome.get("aic") or 0)`; a non-int counts as 0), and the link is `settings.run_url`. If `p.get("paths")` is non-empty, append a newline and `<!-- factory:paths {",".join(p["paths"])} -->` after the marker line, before the footer.
7. Writes, in this order, inside one `try`, each through an S9 idempotent helper (A5): `post_once(n, body)` posts only if no existing comment contains the same `<!-- factory:marker stage=<key> run=<id> -->` line; `add_missing(n, labels)` adds only the labels the issue lacks (no call when none); `remove_present(n, l)` removes only a label the issue has. Order: the comment; `add_missing(n, ([] if p["noop"] else p["labels_add"]) + [stage.marker])`; `remove_present` for each `labels_remove` (none when noop); `remove_present(n, ACTIVE)`. Never add `factory:go` (a `factory:` label in `labels_add` is already rejected by EF-08). On `GhError as e`: `escalate(gh, n, "human", why=f"Applying the result failed part-way: {e}"[:300], check="The issue's labels and comments against the run's factory-out artifact.", run_url=settings.run_url)`, print `status=error reason=apply-failed`, return 1.
8. Print `status=ok result=applied noop=<true|false>`, return 0.

Tests (`test_stage_apply.py`; write `outcome.json`/`proposals.json` into a temp dir; settings with `FACTORY_RUN_URL=https://github.com/owner/repo/actions/runs/42`):

1. success (outcome `aic` 12, proposal `paths` `["docs/"]`) → the comment contains the agent text, `<!-- factory:marker stage=triage run=42 -->`, `<!-- factory:paths docs/ -->` and `12 AI credits`; the labels gain `size:S`, `risk:R0`, `affects:docs` and `factory:triaged`, and lose `factory:active`;
2. noop → only `factory:triaged` is added, and `factory:active` is removed;
3. quota → `factory:paused-quota`, no `factory:active`, the "Paused:" comment, and no `factory:triaged`;
4. error outcome → `factory:needs-human`;
5. missing `outcome.json` → `factory:needs-human`;
6. an invalid proposal (two `size:` labels) → `factory:needs-human`, and **no** `size:` label was added (assert on `fake.calls`);
7. an issue without `factory:active` → `fake.calls == []`;
8. a comment containing `@alice` is posted with `@​alice`;
9. `fail_on="add_labels"` → returns 1, `factory:needs-human` is set, and `factory:active` is gone;
10. **idempotence (S9):** run test 1's success twice over the same files, re-adding `factory:active` to the issue between runs with `fake.issues[n] = dataclasses.replace(...)` (not through `add_labels`), then clear `fake.calls`; the second run's only call is `("remove_label", n, "factory:active")`: no second comment and no label add.

Revert proof: test 6 fails if validation runs after the first write; test 8 fails without neutralising; test 10 fails with plain `comment`/`add_labels` calls.

Checks: rule 2 → OK.

- **Commit subject:** `feat(factory): apply validated stage results to the issue (EF-09)`

## EF-10. Dispatcher router and workflow

- **Type:** script (`dispatcher_route.py`) + workflow YAML (`factory-dispatcher.yml`). **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-10-dispatcher` / `ef-10`, from `main`.
- **Contract:** C1, C2, C5, C10.
- **New files:** `tools/factory/dispatcher_route.py`, `tools/factory/test_dispatcher_route.py`, `.github/workflows/factory-dispatcher.yml`.
- **Loop safety (A1, A6):** the job `if:` starts with the sender guard; a `generation` input and a `run-name`; a breaker step before the route; the route computes the hop generation and passes it to admit; the workflow never dispatches itself. The manifest entry for this file already exists (EF-39); `loop-lint` must stay green.

**Hop generation** (`import generation`, `guard_limits`): `limits = guard_limits.load(config.REPO_ROOT, os.environ)`. `issues` and `schedule` events → `hop_g = 1`. `workflow_dispatch` → `hop_g = generation.next_generation(int(inputs.get("generation") or 0), False)`. `workflow_run` → `g = generation.parse_generation(workflow_run.display_title)`; `None` → `limits.max_generation + 1`; then `hop_g = generation.next_generation(g, conclusion == "success")`. If `hop_g > limits.max_generation` on a `workflow_run`: still call `release` (it frees the slot), skip `admit`, print `status=refused reason=generation`, and return 4. Every `admit` call gets `generation=hop_g`.

`dispatcher_route.run(args, gh, settings, now=None) -> int` reads `settings.event_name` and the JSON at `settings.event_path` (`{}` if unset), builds `argparse.Namespace` objects and calls the wave 1 functions directly: `dispatcher_admit.run`, `dispatcher_release.run_release`, `dispatcher_release.run_sweep`, `dispatcher_close.run`, `sync_labels.run`. It passes `gh`, `settings` and `now` through and returns the largest exit code it saw.

| `event_name` | Condition | Calls, in order |
|---|---|---|
| `issues` | `action == "labeled"` and `label.name == "factory:go"` | `admit(event_issue=issue.number)` |
| `issues` | anything else | none; `status=skip reason=event` |
| `workflow_run` | always | `release(title=workflow_run.display_title, conclusion=workflow_run.conclusion or "unknown", run_url=workflow_run.html_url)`, then `admit(event_issue=None)` only if `settings.enabled` |
| `pull_request_target` | `action == "closed"` | write `pull_request.body or ""` to a `tempfile.NamedTemporaryFile(delete=False, suffix=".md")`, then `close(pr=number, pr_body_file=<tmp>, head_ref=head.ref, merged="true" if merged else "false", same_repo="true" if head.repo and head.repo.full_name == repository.full_name else "false")`; delete the temp file afterwards |
| `schedule` | always | `sweep()`, then `admit(event_issue=None)` |
| `workflow_dispatch` | `inputs.command` in `admit`, `sweep`, `sync-labels` | that one call; `sync-labels` gets `apply = str(inputs.get("apply")).lower() == "true"` |
| anything else | | none; `status=skip reason=event` |

Print `status=ok routed=<event_name>` last (after the called functions' own lines), or the skip line.

`factory-dispatcher.yml` (LF), exactly this structure:

```yaml
name: "Factory: Dispatcher"
run-name: "Factory: Dispatcher #${{ github.event.issue.number || github.event.pull_request.number || '0' }} g${{ inputs.generation || '0' }}"

on:
  issues:
    types: [labeled]
  workflow_run:
    workflows: ["Factory: Triage"]
    types: [completed]
  pull_request_target:
    types: [closed]
  schedule:
    - cron: "17 * * * *"
  workflow_dispatch:
    inputs:
      command:
        description: What to run
        required: true
        type: choice
        options: [admit, sweep, sync-labels]
      apply:
        description: "sync-labels only: write the changes (otherwise print the plan)"
        required: false
        type: boolean
        default: false
      generation:
        description: Loop-guard hop counter (the factory fills this in; leave 0)
        required: false
        type: string
        default: "0"

permissions: {}

# One Dispatcher at a time. Label events for other labels, and closed PRs that
# are not factory PRs, get a throwaway group so they never replace a pending
# real run (GitHub keeps only the newest pending run per group).
concurrency:
  group: ${{ ((github.event_name == 'issues' && github.event.label.name != 'factory:go') || (github.event_name == 'pull_request_target' && !startsWith(github.event.pull_request.head.ref, 'factory/'))) && format('factory-noop-{0}', github.run_id) || 'factory-dispatcher' }}
  cancel-in-progress: false

jobs:
  dispatch:
    name: dispatch
    # Kill switch: nothing runs unless FACTORY_ENABLED is true, except
    # releasing a finished run and manual commands, which must work during a stop.
    if: >-
      (github.event_name != 'issues' || github.event.sender.type != 'Bot') &&
      (github.event_name != 'issues' || github.event.label.name == 'factory:go') &&
      (github.event_name != 'pull_request_target' ||
       (github.event.pull_request.merged &&
        startsWith(github.event.pull_request.head.ref, 'factory/') &&
        github.event.pull_request.head.repo.full_name == github.repository)) &&
      (vars.FACTORY_ENABLED == 'true' || github.event_name == 'workflow_run' || github.event_name == 'workflow_dispatch')
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          ref: main
          persist-credentials: false
      - id: app
        uses: actions/create-github-app-token@64ab729a6294000f5aa4a4bc0b73d1f32bc45510 # v3.3.0
        with:
          client-id: ${{ vars.FACTORY_APP_CLIENT_ID }}
          private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
      - name: Circuit breaker
        run: python3 tools/factory/factory.py breaker-check --generation "$FACTORY_GENERATION"
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          GH_REPO: ${{ github.repository }}
          FACTORY_GENERATION: ${{ inputs.generation || '0' }}
      - name: Route the event
        run: python3 tools/factory/factory.py route
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          FACTORY_ENABLED: ${{ vars.FACTORY_ENABLED }}
          FACTORY_MAX_CONCURRENT: ${{ vars.FACTORY_MAX_CONCURRENT }}
          FACTORY_DAILY_RUNS: ${{ vars.FACTORY_DAILY_RUNS }}
          FACTORY_ADMITTERS: ${{ vars.FACTORY_ADMITTERS }}
          FACTORY_BOT_LOGIN: ${{ steps.app.outputs.app-slug }}[bot]
          FACTORY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

The `pull_request_target` trigger never checks out PR code: the checkout is `ref: main`, and the PR body reaches Python only through the event file. Keep it that way.

Tests (`test_dispatcher_route.py`): write a small event JSON into a temp file; build settings with `GITHUB_EVENT_NAME` and `GITHUB_EVENT_PATH`; patch the five target functions with `unittest.mock.patch.object(<module>, "<function>", return_value=0)`; assert which were called and with which Namespace fields:

1. `issues` labeled `factory:go` on #5 → `admit` with `event_issue == 5`;
2. `issues` labeled `bug` → nothing called, skip line;
3. `workflow_run` with `FACTORY_ENABLED=true` → `release` (title, conclusion, url), then `admit`; with it unset → `release` only; a null `conclusion` → `"unknown"`;
4. `pull_request_target` closed and merged from the same repo → `close` with `merged="true"`, `same_repo="true"`, and a body file holding the body (read it inside the mock's `side_effect`); the temp file is gone afterwards;
5. `schedule` → `sweep`, then `admit`;
6. `workflow_dispatch` with `command: sync-labels` and `apply: true` → `sync_labels` with `apply=True`;
7. the return value is the largest code (release returns 1, admit returns 0 → 1);
8. hop generation: `issues` → admit gets `generation == 1`; `workflow_dispatch` with `generation: "3"` and `command: admit` → `4`; `workflow_run` titled `Factory: Triage #5 g2` with `success` → `1`, with `failure` → `3`;
9. `workflow_run` titled `Factory: Triage #5 g6` with `failure` → `release` called, `admit` **not** called, last line `status=refused reason=generation`, return 4; a title with no `g<k>` behaves the same.

Checks, in order:

1. rule 2 → OK;
2. `python -c "import yaml,sys;d=yaml.safe_load(open(sys.argv[1],encoding='utf-8'));print(sorted(d[True]))" .github/workflows/factory-dispatcher.yml` prints `['issues', 'pull_request_target', 'schedule', 'workflow_dispatch', 'workflow_run']` (PyYAML loads the key `on:` as `True`);
3. `python tools/factory/factory.py loop-lint` → last line `status=ok findings=0`.

- **Doc rows:** none here (EF-13 writes the runbook and the CI rows).
- **Commit subject:** `feat(factory): add the Dispatcher workflow and its event router (EF-10)`

## EF-11. Triage workflow skeleton (P0 stub agent)

- **Type:** workflow YAML. **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-11-triage-workflow` / `ef-11`, from `main`.
- **Contract:** C1, C7, C9, C10.
- **New file:** `.github/workflows/factory-triage.yml` (LF).

This file serves P0 only (the dry-run stub). EF-24 deletes it in wave 3 and replaces it with the gh aw source `factory-triage.md` and its compiled lock; the workflow name, run-name, input and concurrency group stay the same.

```yaml
name: "Factory: Triage"
run-name: "Factory: Triage #${{ inputs.issue }} g${{ inputs.generation }}"

on:
  workflow_dispatch:
    inputs:
      issue:
        description: Issue number (the Dispatcher fills this in)
        required: true
        type: string
      generation:
        description: Loop-guard hop counter (the Dispatcher fills this in)
        required: false
        type: string
        default: "0"

permissions: {}

concurrency:
  group: factory-${{ inputs.issue }}
  cancel-in-progress: false

env:
  FACTORY_STAGE: triage

jobs:
  # Reads the issue with the App token. Writes nothing to GitHub.
  prepare:
    name: prepare
    if: vars.FACTORY_ENABLED == 'true' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      contents: read
    outputs:
      proceed: ${{ steps.prepare.outputs.proceed }}
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - id: app
        uses: actions/create-github-app-token@64ab729a6294000f5aa4a4bc0b73d1f32bc45510 # v3.3.0
        with:
          client-id: ${{ vars.FACTORY_APP_CLIENT_ID }}
          private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
      - name: Circuit breaker
        run: python3 tools/factory/factory.py breaker-check --generation "$FACTORY_GENERATION"
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          GH_REPO: ${{ github.repository }}
          FACTORY_GENERATION: ${{ inputs.generation }}
      - id: prepare
        name: Prepare the issue context
        run: python3 tools/factory/factory.py prepare --stage "$FACTORY_STAGE" --issue "$ISSUE" --out factory-context
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          ISSUE: ${{ inputs.issue }}
          FACTORY_BOT_LOGIN: ${{ steps.app.outputs.app-slug }}[bot]
          FACTORY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
      - if: steps.prepare.outputs.proceed == 'true'
        uses: actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7
        with:
          name: factory-context
          path: factory-context/
          retention-days: 3

  # No App token and no write permission, ever. P0: the dry-run stub.
  agent:
    name: agent
    needs: prepare
    if: needs.prepare.outputs.proceed == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - name: Agent (dry-run stub)
        run: python3 tools/factory/factory.py stub --stage "$FACTORY_STAGE" --out factory-out
        env:
          FACTORY_DRY_RUN: ${{ vars.FACTORY_DRY_RUN }}
      - uses: actions/upload-artifact@043fb46d1a93c77aae656e7c1c64a875d1fc6a0a # v7
        with:
          name: factory-out
          path: factory-out/
          retention-days: 7

  # Validates the agent's result and writes it with the App token.
  apply:
    name: apply
    needs: [prepare, agent]
    if: needs.prepare.outputs.proceed == 'true' && needs.agent.result == 'success'
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8
        with:
          name: factory-out
          path: factory-out
      - id: app
        uses: actions/create-github-app-token@64ab729a6294000f5aa4a4bc0b73d1f32bc45510 # v3.3.0
        with:
          client-id: ${{ vars.FACTORY_APP_CLIENT_ID }}
          private-key: ${{ secrets.FACTORY_APP_PRIVATE_KEY }}
      - name: Circuit breaker latch
        run: python3 tools/factory/factory.py breaker-check --latch-only
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          GH_REPO: ${{ github.repository }}
      - name: Apply the result
        run: python3 tools/factory/factory.py apply --stage "$FACTORY_STAGE" --issue "$ISSUE" --in factory-out
        env:
          GH_TOKEN: ${{ steps.app.outputs.token }}
          ISSUE: ${{ inputs.issue }}
          FACTORY_BOT_LOGIN: ${{ steps.app.outputs.app-slug }}[bot]
          FACTORY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
```

A failed or skipped agent job makes the run's conclusion non-green, so the Dispatcher's release escalates the issue (EF-05).

Tests: none in this packet; EF-12 tests the file's structure.

Checks:

1. `python -c "import yaml,sys;d=yaml.safe_load(open(sys.argv[1],encoding='utf-8'));print(d['name'], sorted(d['jobs']))" .github/workflows/factory-triage.yml` prints `Factory: Triage ['agent', 'apply', 'prepare']`;
2. rule 2 → OK (nothing else broke);
3. `python tools/factory/factory.py loop-lint` → `status=ok findings=0` (in this worktree the Dispatcher does not exist yet, so the declared cycle is inactive, ruling R6).

- **Commit subject:** `feat(factory): add the Triage workflow with the dry-run agent (EF-11)`

## EF-12. Workflow structure tests

- **Type:** script (tests). **Agent:** packet-coder. **Host:** windows.
- **Branch / worktree:** `ef/EF-12-workflow-tests` / `ef-12`, starts from `ef-w2` with EF-10, EF-11 and EF-43 merged.
- **Contract:** C7, C10.
- **New file:** `tools/factory/test_workflows.py`.

`import yaml` inside `try`; the class is `@unittest.skipUnless(yaml, "PyYAML not installed")`. CI installs PyYAML (EF-01), and it is installed locally. Load every `.github/workflows/factory-*.yml` except `*.lock.yml` (gh aw output, which EF-21's lock guard checks instead); call that list "the factory workflows". The trigger block is `doc.get("on", doc.get(True))`. Helpers: `jobs(doc)`, `steps(job)`, `dump(obj) -> str` (`json.dumps`). One test method each:

1. Every factory workflow parses, has a `name`, and has top-level `permissions == {}`, except `factory-checks.yml` (`{"contents": "read"}`).
2. Every job has `runs-on == "ubuntu-latest"` and an integer `timeout-minutes` of 30 or less.
3. Every `uses:` value either starts with `./` or matches `^[\w.-]+/[\w./-]+@[0-9a-f]{40}$`.
4. No step's `run` contains `${{`.
5. Every `actions/checkout` step has `with.persist-credentials` set to `False`.
6. Each job's `permissions` contains no value `write`, except the `watchdog` job of `factory-watchdog.yml` (EF-42), whose permissions must equal exactly `{"actions": "write", "issues": "write", "contents": "read"}`.
7. Stages: for each stage in `config.load_stages(...)`, `.github/workflows/<stage.workflow>` exists. For a stage whose workflow doesn't end `.lock.yml`: its `name == stage.workflow_name`, its `run-name == f"{stage.workflow_name} #${{{{ inputs.issue }}}} g${{{{ inputs.generation }}}}"`, `workflow_dispatch.inputs` has `issue` and `generation`, and its jobs are exactly `prepare`, `agent` and `apply`.
8. The Dispatcher's `workflow_run.workflows` equals the sorted `workflow_name`s of the enabled stages.
9. **Agent isolation:** in every stage workflow's `agent` job, no step uses `actions/create-github-app-token`, and `dump(job)` contains neither `FACTORY_APP_PRIVATE_KEY` nor `steps.app`.
10. Only jobs named `dispatch`, `prepare` or `apply` mention `FACTORY_APP_PRIVATE_KEY`.
11. No file matching `.github/workflows/factory-*` (`.yml`, `.lock.yml` or `.md`) contains `CLAUDE_CODE_OAUTH_TOKEN`, and none of the factory workflows (non-lock) contains `ANTHROPIC_API_KEY`.
12. **Kill switch:** the Dispatcher's `dispatch` job `if` contains `vars.FACTORY_ENABLED`, and every stage workflow's `prepare` job `if` contains both `vars.FACTORY_ENABLED` and `refs/heads/main`.
13. The Dispatcher's checkout has `with.ref == "main"`, and no factory workflow checks out `github.event.pull_request.head`.
14. **Loop safety (A6):** the Dispatcher's `dispatch` job `if` contains `github.event.sender.type != 'Bot'`; the Dispatcher's `workflow_dispatch.inputs` has `generation` and its `run-name` contains `inputs.generation`; in the Dispatcher the step running `breaker-check` comes before the step running `route`; every stage workflow's `prepare` job runs `breaker-check --generation` before `prepare`, and its `apply` job runs `breaker-check --latch-only` before `apply`; no factory workflow's `run` text contains `factory-dispatcher.yml`.
15. `loopguard.run(argparse.Namespace(root=str(config.REPO_ROOT)), None, settings)` returns 0 (import `loopguard`; capture stdout).

In tests 7, 9 and 12, "stage workflow" means a file named by `stages.json` that doesn't end `.lock.yml`; gh aw stages are covered by EF-21's lock guard and EF-24's source checks.

Revert proof: add an App-token step to the agent job, or remove `persist-credentials`, and tests 9 or 5 fail. Name the one you tried in the report.

Checks: rule 2 → OK, with every test in `test_workflows.py` run, not skipped (the `-v` output shows `ok` for each).

- **Commit subject:** `test(factory): guard the factory workflows' structure and credentials (EF-12)`

## EF-13. Runbook and doc rows

- **Type:** docs. **Agent:** documentation-writer. **Host:** windows.
- **Branch / worktree:** `ef/EF-13-runbook` / `ef-13`, from `main`.
- **Inputs:** [design.md](design.md) (§ 2-5, § 6.1), this file, [work-packets.md](work-packets.md) C1-C10, [README § Owner prerequisites](README.md#owner-prerequisites-manual), and [amendments A7](amendments.md#a7-ef-13-and-ef-34-runbook) (breaker, watchdog and `loop-lint` sections: part of this spec; [loop-safety.md](loop-safety.md) § 6.1, § 7.2, § 8).
- **New file:** `docs/operations/event-factory.md` (CRLF).
- **Edited files:** `tools/factory/README.md` (LF: add the runbook link); `docs/agents/pre-pr-checks.md` (CI checks table: a `factory checks` row, workflow `factory-checks.yml`, required "No", paths as in EF-01); `TESTING.md` (CI section: one line on `factory checks`); `tools/ci-runners/README.md` (job routing: the factory workflows run on hosted `ubuntu-latest` only, never on colo runners, and why: design § 4.5); `docs/agents/doc-update-map.md` (a new row: "The event factory (`tools/factory/`, `.github/factory/`, `factory-*.yml`)" → the runbook, `tools/factory/README.md`, and the design note's decision table); plus the operations index if `docs/readme.md` or `docs/operations/README.md` lists operations docs.

The runbook (a how-to; at most about 250 lines), with these sections:

1. **What it is**: one paragraph and the state machine (C6) as a short list.
2. **First-time setup**: the owner steps M1, M3, M4 and M5 from the README (P0 needs no inference secret), with the exact `gh` commands in PowerShell (`gh variable set FACTORY_MAX_CONCURRENT --body 5`, `gh workflow run "Factory: Dispatcher" -f command=sync-labels -f apply=true`). Placeholders for the login and the App client id; never real values.
3. **Admitting an issue**: only the owner's `factory:go` starts a run; others may file issues, and nothing runs until the owner labels one. Read the body first (design § 5.4), then add `factory:go`. What each Dispatcher comment means (Started, Queued and why, refused).
4. **When it stops**: the three-part comment and how to resume (D-EF16): do what the **To resume** line says, remove the label that kind set (`factory:needs-human`, `factory:needs-owner` or `factory:needs-uat`, from C5's default-line table), then add `factory:go`. `factory:paused-quota` and its 24-hour expiry.
5. **Kill switch**: Pause (`FACTORY_MAX_CONCURRENT=0`), Drain (`gh workflow disable "Factory: Dispatcher"`), Stop (`FACTORY_ENABLED=false`, then cancel the `Factory:` runs; the release job still runs during a stop and moves stuck issues to needs-human). Note that a disabled factory posts no "queued" comment.
6. **Dry run (P0 only)**: `FACTORY_DRY_RUN=true` runs the stub (a noop comment and the marker label); `fail` proves the escalation path. From wave 3 the Triage stage always calls the model, so the dry run ends for Triage when wave 3 merges; EF-34 rewrites this section.
7. **Gotchas**: workflow files run from `main` only; GitHub keeps only the newest pending run per concurrency group, so a lost release is caught by the hourly sweep (30-minute grace); the App's own label writes trigger the Dispatcher, which skips them at job level.
8. **Related**: the design note, `tools/factory/README.md`, `.github/factory/`.

Checks: `pwsh tools/lint-md.ps1 docs/operations/event-factory.md` (warn-only; fix what it reports), then confirm CRLF with `$t=[IO.File]::ReadAllText('<abs path>'); ([regex]::Matches($t,"(?<!`r)`n")).Count` → 0 for each `docs/` file you touched.

- **Doc rows:** this packet is the doc rows for waves 1 and 2. List them in the report.
- **Commit subject:** `docs(factory): add the event factory runbook and CI rows (EF-13)`
