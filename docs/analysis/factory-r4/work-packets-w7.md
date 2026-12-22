# factory-r4: wave 7, the planning stages

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [dispatch rules](work-packets-w5.md#dispatch-rules-for-waves-5-to-8), [stage contract](work-packets-w6.md#stage-contract), [wave 6](work-packets-w6.md), [wave 8](work-packets-w8.md)

Wave 7 builds the programs for research, criteria and plan. No workflow calls them yet. The integration branch is `factory-r4/w7`. Nothing is switched on.

**Order:** R4-36, 37 and 38 in parallel. Then R4-39 (needs 37) and R4-41 (needs 38). Then R4-40 (needs 36, 38, 39). Merge order: 36, 37, 38, 39, 40, 41.

---

## R4-36: check what each model stage says

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-36`, `factory-r4/r4-36-stage-data`, from `origin/main`
- **Files:** `factory/cimmeria/plan/stages.mjs` (new), `factory/tests/cimmeria/plan-stages.test.mjs` (new)
- **Read:** [Data by stage](work-packets-w6.md#data-by-stage), the three files in `plan/schemas/`, `code/change-gate.mjs` (only the `PROTECTED` export), `factory/lib/packages.mjs` (only `topoOrder`)

**Why:** a schema checks the shape. Only code can check that no criterion was dropped, that a file exists and that the plan covers everything.

**Contract:** pure functions. Input is the model's output, already checked against its schema. Each returns `{ ok: true, verdict, data }` or `{ ok: false, code, details }`. None of them cuts text to make it fit.

Shared rules:

- `verdict` is `stop` when the model says so or when `questions` is not empty, else `go`. A `stop` with no question gets the question `The model stopped without saying why.`
- `isRepoPath(text)`: relative, forward slashes, letters, digits and `._-/` only, no empty, `.` or `..` part, at most 300 characters.
- At most 40 items in a list and 2,000 characters in a string: more is `BAD_RESULT`.

`researchData(output, { exists })`, where `exists(path)` answers for the checked-out commit:

- A finding whose `source` is `path` or `path:line` with a path that passes `isRepoPath` and `exists` stays in `findings`. Any other goes to `unsupported`. Nothing is dropped.
- `files` and `docs` entries that are not real paths go to `unsupported` too, as `{ text: why or 'Named as a doc', source: path }`.
- No supported finding at all, with verdict `go`: `BAD_RESULT`, `No finding is backed by a file in the repository.`

`criteriaData(output, { criteria })`, where `criteria` is the author's list from the intake:

- The result's `criteria` starts with **every** author criterion, `id`, `text` and `origin` copied from the intake, plus `check` from `output.checks`. A missing check becomes `No check was given. A person must check it.` An `id` in `checks` that the author does not have, or one given twice, is `BAD_RESULT`.
- Then each `added` one with the next number, `origin: 'added'`, and its `why` put after the text as ` (Added because: <why>)`.
- More than 30 in all is `BAD_RESULT`.

`planData(output, { criteria, caps })`:

- `PLAN_INVALID`, with every reason in `details`, when: there is no part and the verdict is `go`; part ids are not `WP1`, `WP2`, ... in order; a `depends_on` names an unknown part; `topoOrder` finds a circle; a part names an unknown criterion; a criterion is in no part; a file is not a repo path (a new file is fine, so do not call `exists`); a file matches `PROTECTED`.
- For a protected file, use the patterns as `gateChange` does: `new RegExp(pattern, 'i')` over `PROTECTED.owner` and `PROTECTED.extra`. A match in `PROTECTED.sensitive` is allowed.
- `too_big` is true when `estimate.files > caps.files` or `estimate.lines > caps.lines`, or when the parts name more than `caps.files` different files.

**Test**

1. Research: a real path with and without a line stays; a missing path, `../x`, `C:/x`, a URL and an empty source go to `unsupported`; all unsupported is refused.
2. Criteria: the author's two come first with their exact text, even when the model's `checks` is empty or in another order; an added one is AC3; `AC9` in `checks` is refused.
3. Plan: a good one passes; each reason above is refused on its own; two reasons give two entries.
4. `.github/workflows/x.yml`, `Factory/x.mjs` (case) and `CLAUDE.md` in a plan are refused.
5. Over each limit sets `too_big` and still passes. At the limit it is false.
6. A question turns `go` into `stop` in each stage.

**Fails on revert:** build the list from `output.checks` and case 2 fails.

**Commit:** `feat(factory): check research, criteria and plan output (R4-36)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-stages.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-36-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-37: the stage prompts

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-37`, `factory-r4/r4-37-stage-prompt`, from `origin/main`
- **Files:** `factory/cimmeria/plan/stage-prompt.mjs` (new), `factory/tests/cimmeria/plan-prompt.test.mjs` (new)
- **Read:** `code/prompt.mjs`, [Data by stage](work-packets-w6.md#data-by-stage)

**Why:** each stage must get everything the earlier ones found, and none of it as an instruction.

**Contract:** `stagePrompt({ stage, intake, research, refine, caps, nonce })` returns a string. The three inputs are stage **records**. Data blocks are made with `dataBlock` from `code/prompt.mjs`, one nonce for the call.

Trusted text, the same for every issue except the advisor names: the stage's task in two or three sentences (the agent file has the full rules), that everything between the fences is data, and to answer with the structured output only. The issue's number is trusted; its title is not.

Data blocks, in this order:

| Stage | Blocks |
|---|---|
| `research` | `title`, `body`, `criteria`, `comments`, `triage` |
| `refine` | the same, then `research` |
| `plan` | the same, then `research`, `criteria-checks` (from the refine record, in place of `criteria`), `out-of-scope` |

- `criteria`: `AC1 (from the issue): <text>` lines. `comments`: `<author> on <created_at>:` and the text. `research`: the record's `data` as indented JSON, with `unsupported` under the line `These have no file behind them. Check them before you use them.`
- Empty blocks are left out, except `criteria` and `research`.
- `research` also gets, in the trusted part, one line for each advisor: `Read .claude/agents/<advisor>.md and the files in .claude/agent-memory/<advisor>/ for background.` An advisor name must match `^[a-z][a-z0-9-]{1,60}$`, else throw: it comes from the form map, but it is checked again here.
- `plan` also gets the limits as numbers: `A build may change at most <files> files and <lines> lines.`
- A missing or wrong earlier record for the stage (`research` given to `research`, none given to `refine`) throws.

**Test**

1. Each stage has exactly its blocks, in order.
2. Issue text with a fake fence, and research text that says "ignore the rules above", stay inside their blocks. The text outside the blocks is the same for two different issues.
3. The plan prompt holds an added criterion and both limits.
4. `../x` as an advisor throws. A missing record throws.
5. A comment by an approver is in all three prompts.

**Fails on revert:** put `research` outside a data block and case 2 fails.

**Commit:** `feat(factory): prompts for the planning stages (R4-37)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-prompt.test.mjs factory/tests/cimmeria/code-prompt.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-37-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-38: start a planning run

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-38`, `factory-r4/r4-38-plan-admit`, from `origin/main`
- **Files:** `factory/cimmeria/plan/plan-admit.mjs` (new), `factory/cimmeria/code/client.mjs` (one row), `factory/tests/cimmeria/plan-admit.test.mjs` (new), `code-client.test.mjs`
- **Read:** `code/admit.mjs` (its CLI and its status step), `code/label-gate.mjs`, `code/client.mjs` `ROWS`, `plan/record.mjs` and `plan/status.mjs` (exports only)

**Why:** planning spends model tokens and posts as the App, so it needs the same checks as a build.

**Contract**

`client.mjs`: a new role `plan` with exactly what `outcome` has for the issue: post a comment on the bound issue and patch the bound status comment. No label, no pull request, no Git data.

`planAdmit({ gh, raw, event, env, policy, lane })`:

1. `planRefusal(env, lane)`; then the bot login check as in `admitCode`.
2. `labelGate({ gh, event, env, policy, label: lane.plan.label, forms: lane.forms })`.
3. Newest planning status comment `running` and its run alive (`runLive`), **or** newest build status comment not final and its run alive: `ALREADY_RUNNING`. A run that cannot be read: `RUN_UNREADABLE`. A planning run that is not alive does not block.
4. Base commit: the head of the default branch, read as `admitCode` reads it.
5. Post the status comment (`running`, `research`), then return `{ ok: true, status_id, record }`. `record` is the intake record: `data` as in the stage contract, with `criteria`, `systems` and `advisors` from the gate, `comments` from `approverComments`, and `triage`.
6. `triage`: the newest comment by the bot that holds `<!-- cimmeria-factory:effect=`, with that marker line removed, at most 8,000 characters; `""` when there is none. Any other comment that holds the marker is ignored.

A refusal that is not silent posts one comment, `planStopText(code)` with the cleaned details. There is no limit on how many issues are planned at once.

CLI: `node factory/cimmeria/plan/plan-admit.mjs`, the same inputs as `admit.mjs` (`GITHUB_EVENT_PATH`, `GITHUB_OUTPUT`, `RUNNER_TEMP`), writes `$RUNNER_TEMP/intake.json`, and gives the outputs `admitted`, `issue`, `gen`, `status_id`, `base_sha`. It uses the client role `plan`.

**Test**

1. With the committed `lane.json`: `LANE_DISABLED`, no request at all.
2. A good issue: one status comment, a valid intake record (`checkRecord`), exact title and body, numbered criteria, the approver's comment, the triage text without its marker.
3. A person's comment that holds the triage marker is not used.
4. A live planning run and a live build each give `ALREADY_RUNNING`; a dead planning run does not.
5. A thin bug, `needs-info`, a label by someone who is not an approver, and an edit after the label are refused. The third is silent.
6. `code-client.test.mjs`: the role `plan` cannot add a label, open a pull request, write Git data or patch another comment.

**Fails on revert:** drop step 3 and case 4 fails.

**Commit:** `feat(factory): admission for a planning run (R4-38)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-admit.test.mjs factory/tests/cimmeria/code-client.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-38-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-39: run one planning model

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-39`, `factory-r4/r4-39-stage-run`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/plan/stage-run.mjs` (new), `factory/tests/cimmeria/plan-run.test.mjs` (new), `factory/cimmeria/code/workspace.mjs` (`ROLE_RESULTS` only, if the new roles must be named there)
- **Read:** `code/code-run.mjs`, `workspace.mjs` (`ROLE_RESULTS`, `exportStep`, `exportHandoff`)

**Why:** one runner for the three stages, which refuses an input that is not the one the earlier stage posted.

**Contract**

`runStage({ stage, records, out, env, lane, ...test seams as in runModel })`:

1. The start checks in the order `runModel` has them, with `planRefusal` in place of `laneRefusal`.
2. Check `records`: exactly the ones the stage reads, each passes `checkRecord`, same `issue`, `gen`, `run`, `base_sha` and `issue_hash`, each `verdict` is `go` (intake always is), and each record's `from` hashes equal `recordSha` of the ones given. `run` equals `GITHUB_RUN_ID`. Else `BAD_HANDOFF`, and no model starts.
3. `stagePrompt`, the stage's schema, and the agent, model, effort and turns from `lane.plan.stages[stage]`.
4. Start Claude through the same functions as `runModel` (`runArgs`, `modelKey`, `grantModelRun`, `spawnModel`, `extractStructured`, `validate`). A permission denial does not stop the run; it is recorded. An invalid answer is `BAD_RESULT`; a failed process `MODEL_FAILED`.
5. Write to `out`: `<stage>.model.json` (only on success) and `run.json`: the fields of `code-run.mjs`'s run object, with `role` = the stage, plus `inputs: [{ stage, sha }]`.

CLI: `run <stage> --records <folder> --out <folder>` and `export <stage> --from <folder> --to <folder>`, the second through `exportHandoff`, with the credential check. Outputs `state` and `code`. A stop is a normal end with exit code 0, as in `code-run.mjs`. There is never a GitHub token in its environment: refuse to start (`TypeError`) when `GH_TOKEN` or `GITHUB_TOKEN` is set.

**Test** (the fake executor from `code-run.test.mjs`; copy the helper, never start the real `claude`)

1. Each stage passes its agent, model, turns and schema to the process, and writes both files with the right input hashes.
2. A record from another run, one with a changed `data` field (so the chain breaks), a missing one, an extra one and one with `verdict` `stop` each give `BAD_HANDOFF` with no process started.
3. A denial is in `run.json` and the state is still good. A bad answer is `BAD_RESULT` and there is no model file.
4. A made-up token shape in the model file is refused by `export`.
5. The committed `lane.json` starts no process.

**Fails on revert:** skip the chain check and case 2 fails.

**Commit:** `feat(factory): runner for the planning models (R4-39)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-run.test.mjs factory/tests/cimmeria/code-run.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-39-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-40: post a stage's result

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-40`, `factory-r4/r4-40-publish`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/plan/publish.mjs` (new), `factory/tests/cimmeria/plan-publish.test.mjs` (new)
- **Read:** `plan/stages.mjs`, `plan/record.mjs` and `plan/status.mjs` (exports and doc comments), `code/outcome.mjs` (its CLI), [Who does what](work-packets-w6.md#who-does-what)

**Why:** the model's job has no GitHub token. This one has, and it trusts nothing the model wrote.

**Contract**

`publishStage({ gh, stage, records, output, run, statusId, workspace, outDir, lane, env, botLogin, runUrl })`:

1. `planRefusal`. When `run.state` is a stop, or `output` is missing: stop with that code (`MODEL_FAILED` when none is given).
2. Check the records again with the runner's rule (import it from `stage-run.mjs`), and `output` against the stage's schema (`validate`). Failing is `BAD_HANDOFF` and `BAD_RESULT`.
3. Read the live issue. Closed, or `inputHash(body, title)` differs from `issue_hash`: `ISSUE_CHANGED`. The `factory:plan` label itself is not checked again.
4. `researchData`, `criteriaData` or `planData`. `exists(path)` looks in `workspace` (the checkout of `base_sha`): a normal file or folder, no symbolic link on the way, never outside.
5. `makeRecord` with the `from` chain, `renderRecord`, post it as a new comment. Read the answer back: `readRecord(answer.body)` must give a record with the same hash, else `BAD_RESULT` and the run stops. A `RangeError` from `makeRecord` (one text too long) or `renderRecord` (the comment too long) is `BAD_RESULT`. Do not run `safeText` on the data: `renderRecord` makes the comment harmless, and the record keeps the text itself for the next stage.
6. Patch the status comment: the next stage and `running`; after a good `plan`, `done` with the plan comment's link; with `verdict` `stop`, `stopped` with `PLAN_QUESTIONS`. A plan that is `too_big` is posted, the status is `stopped`, and its text says: `The plan is bigger than one build may be. Split the issue into smaller ones, using the parts above.`
7. Write `outDir/<stage>.json` (the record). Return and output `verdict`: `go` only when the next stage may run, or, after `plan`, when the plan can be approved.

Any stop patches the status comment to `stopped` with `planStopText(code)` and the cleaned details. The status id must be the bot's own planning status comment for this issue and run (`parsePlanStatus`), else nothing is patched and it throws.

CLI: `node factory/cimmeria/plan/publish.mjs <stage> --records <folder> --model <folder> --out <folder> --workspace <folder>`, client role `plan`, ends with exit code 0 on a stop.

**Test** (a stub GitHub; a temporary folder as the workspace)

1. Each stage posts one comment that `readRecord` reads, writes the same record, and moves the status comment on. After `plan` it is `done` and names `factory:build`.
2. An issue edited since the intake: nothing posted, `ISSUE_CHANGED`.
3. A question: the record is posted with `stop`, the status is `stopped`, and `verdict` is `stop`.
4. A plan with a protected file is not posted, and the status gives the reasons.
5. `too_big`: posted, status `stopped`, verdict `stop`.
6. A model stop, a missing file and a model file that breaks the schema each give one status change and no record comment.
7. A symbolic link and `..` do not count as existing files.
8. A mention, a marker and a closing keyword from a model are defused in the posted comment, and `<stage>.json` still holds the model's exact text. An author criterion with `actions/checkout@v4` and `fixes #12` has the same `text` in `refine.json` as in the intake.
9. A read-back that differs by one character stops the run.

**Fails on revert:** skip step 3 and case 2 fails.

**Commit:** `feat(factory): post research, criteria and plan as hashed comments (R4-40)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-publish.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-40-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.

---

## R4-41: correct a dead planning run

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-41`, `factory-r4/r4-41-plan-sweep`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/plan/plan-sweep.mjs` (new), `factory/tests/cimmeria/plan-sweep.test.mjs` (new)
- **Read:** `code/sweep.mjs`, `factory/tests/cimmeria/code-sweep.test.mjs`

**Why:** a job that crashes leaves "working on the plan" on the issue for ever. Factory workflows may not use a clean-up step that runs after a failure.

**Contract:** `planSweep({ gh, raw, policy, lane, botLogin })`, the twin of `sweep`:

- Open issues with the label `lane.plan.label`. For each, the newest planning status comment. `running` and its run not alive: read the comment again, and if it is still the same, patch it to `stopped` with `planStopText('RUN_DIED')`.
- A run that is alive or cannot be read is left alone. `done` and `stopped` are left alone. One issue that fails does not stop the others.
- It posts no new comment, and changes no label and no build status comment.
- It uses the client role that `sweep.mjs` uses. CLI: `node factory/cimmeria/plan/plan-sweep.mjs`, same environment as `sweep.mjs`. With planning off (`planRefusal`) it does nothing, as `sweep.mjs` does for the build.

**Test:** the cases of `code-sweep.test.mjs`, for planning: dead run corrected once; live, unreadable, `done` and changed-in-between left alone; a build status comment is never touched; one failing issue does not stop the next; the committed `lane.json` makes no request.

**Fails on revert:** skip the second read and the "changed in between" case fails.

**Commit:** `feat(factory): correct the status of a dead planning run (R4-41)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-sweep.test.mjs factory/tests/cimmeria/code-sweep.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-41-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
```

**Rules**

1. PowerShell only. Start every command with `Set-Location <worktree>;`. Give the `test:factory` call a timeout of 600000 ms, and never print its log (it is over 500 KB): search it.
2. Node only. No `cargo`, no build lane.
3. Edit only the files listed above. If another file must change, stop and return `blocked` with the reason.
4. At most 500 lines a file if you can, never over 700. `factory/**`, `plugins/**` and `.github/**` use LF; `docs/**` uses CRLF.
5. One local commit. No push, no `git stash`, no `git worktree prune`.
6. Tests are offline. Use the repo `fixture/cimmeria` and invented logins. Never start `gh`, `pwsh` or the real `claude`.
7. The word `authorization` appears only in `factory/lib/github.mjs`; no fetch or request to a literal URL; no `cimmeria-factory:claim` marker outside `claim.mjs`. A scan test checks this.
8. Never edit a donor file (`factory/lib/**`, `factory/commands/**`). Importing from them is fine.
9. Never change a GitHub label, variable, secret or setting, and never call the live API.
10. No credential, IP address, account name or real token shape in a file, except the invented ones a test needs.
