# factory-r4: wave 8, planning joined to coding

> **Type:** Reference · **Audience:** The orchestrator, packet-coders and reviewers · **Updated:** 2026-12-21
> **Companions:** [ledger](README.md), [dispatch rules](work-packets-w5.md#dispatch-rules-for-waves-5-to-8), [stage contract](work-packets-w6.md#stage-contract), [wave 7](work-packets-w7.md), [live wave](work-packets-w3.md#r4-20-live-probes)

Wave 8 adds the planning workflow and makes a build start only from a plan a person approved. The integration branch is `factory-r4/w8`. Both switches stay off: the live wave (wave 9) flips them.

**Order:** R4-42, 43 and 46 in parallel. Then R4-44 (needs 43), then R4-45 (needs 44, 46). Then R4-47 (needs 42, 45), R4-48 (needs 42) and R4-49 (needs 45). Merge order: 42, 43, 46, 44, 45, 47, 48, 49. R4-46 goes in before R4-44 starts, because both edit `code-chain.test.mjs`.

---

## R4-42: the planning workflow

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-42`, `factory-r4/r4-42-plan-workflow`, from `origin/main`
- **Files:** `.github/workflows/factory-plan.yml` (new), `.github/workflows/factory-code-sweep.yml` (one step), `factory/tests/cimmeria/wiring-plan.test.mjs` (new), `token-permissions.test.mjs`, `wiring-dispatcher.test.mjs`, `wiring-scripts.test.mjs`
- **Read:** `factory-code.yml` (`admit` job), the `review` job of `factory-code-review.yml` (how it installs and starts Claude), the CLI comment at the top of `plan-admit.mjs`, `stage-run.mjs`, `publish.mjs`. In the three tests, search for `factory-code` and read those lists

**Why:** this is where the trust split is real: no job has both the model token and the App key.

**Contract**

`on: issues: types: [labeled]`. Top level `permissions: {}`. Seven jobs:

| Job | Environment | Needs | Does |
|---|---|---|---|
| `admit` | `factory-app` | - | `plan-admit.mjs`; uploads `plan-intake` |
| `research` | `factory-inference` | `admit` | `stage-run.mjs run research`, then `export`; uploads `plan-research-model` |
| `post_research` | `factory-app` | `admit`, `research` | `publish.mjs research`; uploads `plan-research` |
| `refine` | `factory-inference` | `admit`, `post_research` | as `research` |
| `post_refine` | `factory-app` | `admit`, `refine` | as `post_research` |
| `plan` | `factory-inference` | `admit`, `post_refine` | as `research` |
| `post_plan` | `factory-app` | `admit`, `plan` | as `post_research` |

- `admit` runs `if: vars.FACTORY_CODE == 'on' && vars.FACTORY_MODE == 'triage' && github.event.label.name == 'factory:plan'`, in the concurrency group `factory-plan-admit` with `queue: max` and no cancelling, like the build's.
- A model job runs only when the job before gave `admitted == 'true'` or `verdict == 'go'`. A posting job runs when its model job ended normally, also with a stop.
- App tokens: `admit` as in `factory-code.yml` (issues write; actions and contents read; pull requests read). Posting jobs: `permission-issues: write` only. Model jobs have no App token step and no `GH_TOKEN`.
- Every job checks out: `admit` and the posting jobs' **program** comes from the default branch commit of the event (`github.sha`); model and posting jobs also need the tree of `needs.admit.outputs.base_sha`. Use one checkout of `base_sha` when it equals `github.sha`; `admit` reads the head later, so they can differ: check out `github.sha` at the root and `base_sha` in `./target`, and give `./target` as the workspace. The model's working folder is `./target`. `persist-credentials: false` on both.
- Artifacts are kept 7 days. The model job uploads only the folder that `export` wrote.
- `timeout-minutes`: 10 for the App jobs, 30 for the model jobs.
- `factory-code-sweep.yml`: a second step after the first, `node factory/cimmeria/plan/plan-sweep.mjs`, with the same `env`.

Rules the tests check: actions pinned by commit and copied from the files above; `runs-on: ubuntu-latest`; no `always()`, `failure()` or `cancelled()`; no `${{ inputs`, `${{ github.event` or `${{ needs` inside `run:` (use `env:`); the words `workflow_run` and `pull_request_target` nowhere, comments included; no `secrets: inherit`; `FACTORY_BOT_LOGIN: cimmeria-factory[bot]`; every step that runs a factory program has `FACTORY_MODE`, `FACTORY_CODE` and `FACTORY_PAUSED_SNAPSHOT` as in `factory-code.yml`.

**Test** (`wiring-plan.test.mjs`, in the style of `wiring-code.test.mjs`)

1. The jobs, their Environments, `needs` and `if` are exactly the table's.
2. No job has two of: the model token, the App key, the push App's key. No model job has `GH_TOKEN`, an App token step or a write permission.
3. The posting jobs' App token has issues write and nothing else.
4. A `run:` with an expression, a clean-up condition or an unpinned action fails.
5. The sweep workflow runs both sweeps, in order.
6. The label in the `if` equals `lane.json` `plan.label`.
7. Add the file to the exact lists in the three existing tests, keeping them sorted.

**Fails on revert:** move the model step into a posting job and case 2 fails.

**Commit:** `feat(factory): planning workflow, switched off (R4-42)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/wiring-plan.test.mjs factory/tests/cimmeria/wiring-dispatcher.test.mjs factory/tests/cimmeria/wiring-scripts.test.mjs factory/tests/cimmeria/token-permissions.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-42-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-43: is there an approved plan?

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-43`, `factory-r4/r4-43-approved-plan`, from `origin/main`
- **Files:** `factory/cimmeria/plan/approved.mjs` (new), `factory/tests/cimmeria/plan-fixture.mjs` (new, a helper, not a test), `factory/tests/cimmeria/plan-approved.test.mjs` (new)
- **Read:** `plan/record.mjs`, `plan/status.mjs` (exports), [The stage record](work-packets-w6.md#the-stage-record)

**Why:** adding `factory:build` must mean "I approve this plan", and nothing else.

**Contract:** `approvedPlan({ comments, botLogin, issue, title, body, labelMs, nowMs, maxAgeDays, continuing })`, pure. `comments` are all comments on the issue; `labelMs` is the time of the `factory:build` label. Returns

`{ ok: true, research, criteria, plan, hashes: { research, refine, plan }, plan_comment }` with each stage's `data` (plus the plan's `base_sha`), or `{ ok: false, code, details }`. First match wins:

1. `PLAN_MISSING`, from `stageComments`: any of the three is absent; `record` is `null`; `edited`; `issue` is not this one; the three differ in `gen`, `run`, `base_sha` or `issue_hash`; the `from` hashes of `refine` and `plan` do not equal the hashes of the posted research and criteria; the `intake` hashes in the three differ. Details say which stage and why.
2. `PLAN_MISSING`: the newest planning status comment (`latestPlanStatus`) is absent, or its `issue`, `gen` or `run` is not the plan's. So a planning run that started later blocks the older plan, whatever its state.
3. `PLAN_TOO_BIG`: `plan.too_big`, whatever the verdict and the status say. This comes before rule 4 because the publisher posts a too-big plan with `verdict` `stop` and the status `stopped`.
4. `PLAN_MISSING`: a `verdict` is `stop`, or that status is not `done`.
5. `PLAN_CHANGED`: the plan comment's `created_at` is not before `labelMs` (GitHub times have whole seconds: the same second is refused), or `inputHash(body, title)` differs from `issue_hash`.
6. `PLAN_OLD`: the plan comment is older than `maxAgeDays`. Skipped when `continuing` is true: a build that already has a pull request goes on with its plan.

A time that does not parse, or an unreadable `labelMs`, is refused (`PLAN_MISSING`), never passed.

Helper `plan-fixture.mjs`: `approvedComments({ issue, title, body, criteria, files, gen, run, createdAt, botLogin, state, change })` returns the four bot comments (three records, then the planning status) as GitHub gives them, made with the real `makeRecord` and `renderRecord`. `change(stage, record)` lets a test alter one before it is rendered; `state` is the status comment's state (default `done`). The default records must pass `planData`, and their criteria must pass `makeBrief`: ids `AC1`, `AC2` and `WP1`, every criterion in a part, no protected file.

**Test**

1. The helper's comments pass, and the result has the criteria, the plan and the three hashes.
2. One case for each reason in rule 1. A changed character in each of the three comments. A forged comment by a person, newer than the bot's, changes nothing.
3. A newer planning run that is `running` or `stopped` blocks the old plan.
4. `too_big` as the publisher posts it (`verdict` `stop`, status `stopped`); a label in the same second as the plan; a label before it; an edited issue title; 15 days old, and the same with `continuing`.
5. A broken newest plan does not fall back to an older good one.

**Fails on revert:** skip the `labelMs` check and case 4 fails.

**Commit:** `feat(factory): read back the approved plan (R4-43)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-approved.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-43-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-44: no build without it

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-44`, `factory-r4/r4-44-require-plan`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/admit.mjs`, `brief.mjs`, `lane.mjs`, `status.mjs` (only if the start text needs a plan link) in the same folder; `factory/tests/cimmeria/code-admit.test.mjs`, `code-lane.test.mjs`, `code-brief.test.mjs`, `code-chain.test.mjs` and `code-chain-github.mjs`; `docs/architecture/factory-code-lane.md` (stop table)
- **Read:** `admit.mjs`, `plan/approved.mjs` (its doc comment), `plan-fixture.mjs`. In the chain test, only the setup at the top

**Why:** the owner decided that a person approves the plan before coding starts.

**Contract**

- `admitCode`, after the prior-work step (so it knows whether this is a continuation) and before the status comment: `approvedPlan(...)` with `labelMs`, `nowMs` (a new option of `admitCode`, default `Date.now()`), `lane.plan.maxAgeDays`, and `continuing: Boolean(prior)`. A refusal goes through `refuse`, as every other.
- The brief: `criteria` is the refine record's list (`id`, `text` and `origin` only), `research` is `{ sha, data }`, `plan` is `{ sha, data, base_sha, comment_id, checks }`, where `checks` is `[{ id, check }]` from the refine record. `checkBrief`: `plan` and `research` stay allowed as `null` (the probes), but when set they have exactly these keys and 64-hex hashes.
- `admitCode` refuses to write a brief whose `plan` is `null`. There is no switch for building without a plan.
- The build status comment's first text says `Building plan <first 12 of the hash>` with a link to the comment.
- `STOPS`, not silent, each with a row in the page's table:
  - `PLAN_MISSING`: `There is no finished plan to build from, so no run was started. Add factory:plan, read the plan, then add factory:build again.`
  - `PLAN_CHANGED`: `The issue or the plan changed around the time of the label, so no run was started. Read the newest plan, or add factory:plan again if the issue changed, then add factory:build again.`
  - `PLAN_OLD`: `The plan is too old to build from, so no run was started. Add factory:plan again, read the new plan, then add factory:build again.`
  - `PLAN_TOO_BIG`: `The plan is bigger than one build may be, so no run was started. Split the issue into smaller ones and plan each.`

**Test**

1. Give the good-issue helper of `code-admit.test.mjs` and the chain's stub issue the comments from `approvedComments`. Then every existing case must pass with its assertion unchanged.
2. No plan, an edited plan comment, an issue edited after the plan, a label before the plan, and a too-big plan as the publisher posts it (`approvedComments` with `state: 'stopped'` and a `change` that sets the plan's `verdict` to `stop` and `data.too_big` to `true`) are each refused with one comment, no status comment and no brief. The too-big comment is the `PLAN_TOO_BIG` text, not the `PLAN_MISSING` one.
3. The brief holds the added criterion AC3, the plan, the research and both hashes. With an author criterion that has `actions/checkout@v4`, `<!-- x -->` and `fixes #12`, the author's rows in `brief.criteria` deep-equal `authorCriteria(body)`.
4. A continuation with a 20-day-old plan starts; a first build with it does not.
5. An approver's comment written after the plan is in `brief.comments`.

**Fails on revert:** remove the `approvedPlan` call and case 2 fails.

**Commit:** `feat(factory): build only from an approved plan (R4-44)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-admit.test.mjs factory/tests/cimmeria/code-brief.test.mjs factory/tests/cimmeria/code-lane.test.mjs factory/tests/cimmeria/code-chain.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-44-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-45: the plan reaches the coder, the reviewer and the pull request

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-45`, `factory-r4/r4-45-use-plan`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/code/prompt.mjs`, `pr.mjs` in the same folder, `plugins/cimmeria-factory/agents/rust-implementer.md`, `change-reviewer.md` (two sentences each); `factory/tests/cimmeria/code-prompt.test.mjs`, `code-pr.test.mjs`
- **Read:** the two programs, `checkBrief` in `brief.mjs` for the shape of `plan` and `research`

**Why:** a plan nobody reads is not a stage.

**Contract**

- Both prompts, when `brief.plan` is set, get the data blocks `research` and `plan` (each record's `data` as indented JSON), and `criteria` gets a second line for each: `How to check: <check>`.
- Trusted line for the coder: `A person approved this plan. Follow it. It was made from commit <base_sha>; if the code is different now, meet the criteria and say in open_decisions where you left the plan.` The commit is checked as 40 hex before it is used.
- Trusted line for the reviewer: `Compare the change with the plan. A difference is a finding only when it breaks a criterion or was not explained by the coder.`
- The two agent files say the same, and that the criteria win over the plan when they disagree.
- The pull request body gets a line under its first section: `Plan: [<first 12 of the hash>](<issue url>#issuecomment-<id>), approved by the person who added factory:build.` The number is checked; the URL is built from the repository and issue number, never from text.

**Test**

1. Both prompts have the plan's approach, a part's step, a research finding with its source, and a check. With `plan: null` there is no such block and no plan line.
2. Plan text with a fake fence stays inside its block.
3. The body has the plan link; it has none when `plan` is `null`.

**Fails on revert:** remove the `plan` block from one prompt and case 1 fails.

**Commit:** `feat(factory): use the approved plan in coding and review (R4-45)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-prompt.test.mjs factory/tests/cimmeria/code-pr.test.mjs factory/tests/cimmeria/code-plugin.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-45-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-46: record what each run read

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-46`, `factory-r4/r4-46-run-hashes`, from `origin/main`
- **Files:** `factory/cimmeria/code/code-run.mjs`, `outcome.mjs` in the same folder, `.github/workflows/factory-code-round.yml` (the `outcome` job only, if it does not yet download the files), `factory/tests/cimmeria/code-run.test.mjs`, `code-outcome.test.mjs`, `wiring-code-round.test.mjs`, `code-chain.test.mjs` (only the `inputs` and `files` its helpers pass)
- **Read:** the two programs, the `outcome` job

**Why:** the review must be about the change that was pushed. Today that rests on artifact names only.

**Contract**

- `run.json` of both roles gets `inputs`: `{ brief, patch, result, feedback }`, each the SHA-256 (64 hex) of the file's bytes as read, or `null` when the role had none. The implementer's `run.json` also gets `outputs: { result }`, hashed after it is written. It names no patch: `workspace.mjs collect` makes `changes.patch` after this run has ended, so the only patch hash of the round is the one `finishRound` computes from the `code-r<k>` artifact, which is also the one `push` applies.
- `finishRound` reads both `run.json` files. When there is a review, the reviewer's `inputs.patch` must equal the hash of the round's `changes.patch`, and the `inputs.brief` of both runs the hash of `brief.json`, all computed here from the files. A difference, or a missing hash or `run.json`, stops with `BAD_HANDOFF` and never gives `ready`; `CI_TIMEOUT` and `CI_NOT_FULL` still come first. One log line says which check failed, with no hash and no file text.
- The round comment ends with one line: `Built from plan <12>, patch <12>, reviewed patch <12>.` The plan's part is the start of `brief.plan.sha`, the hash that the build status comment (R4-44) and the pull request (R4-45) show; never a hash of the `brief.plan` object. Leave out the plan when `brief.plan` is `null` or absent, and the reviewed patch when there is no review. A value that is not 64 hex shows as `none`.
- The `outcome` job may download more artifacts of the same run. Its token and Environment do not change. Workflow rules: no `${{ }}` in `run:`, no `always()`, pinned actions copied from the file.

**Test**

1. Each role writes the right hashes for files with known bytes; an absent file is `null`.
2. A review with a different patch hash, a different brief hash or no hash is `BAD_HANDOFF`, also with verdict `pass` and green CI. So is a coder run with another brief hash or no `run.json`. Each logs its own reason.
3. The comment has the hashes of the good case, and the first 12 characters of `brief.plan.sha` when there is a plan.
4. The wiring test sees the downloads the program needs.

**Fails on revert:** drop the comparison and case 2 fails.

**Commit:** `feat(factory): tie each review to the exact patch and brief (R4-46)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/code-run.test.mjs factory/tests/cimmeria/code-outcome.test.mjs factory/tests/cimmeria/wiring-code-round.test.mjs factory/tests/cimmeria/code-chain.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-46-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-47: the whole chain, offline

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-47`, `factory-r4/r4-47-plan-chain`, from `origin/main` with the integration branch merged in
- **Files:** `factory/tests/cimmeria/plan-chain.test.mjs` (new), `code-chain-github.mjs` (only additions the stub needs)
- **Read:** `code-chain-github.mjs`, `code-chain.test.mjs` lines 1-130, the exports of `plan-admit.mjs`, `stage-run.mjs`, `publish.mjs`

**Why:** each packet was tested alone. This one shows that the output of one is the input of the next.

**Contract:** no product code. If a test shows a fault in a product file, stop and return `blocked` with the failing case. Fake models answer with fixed JSON. The stub GitHub keeps comments, labels and times, and gives `updated_at` when a comment is patched. The clock is a test seam: move it on between steps.

**Test**

1. A chore: `factory:plan`, three posted records, `factory:build`, a brief whose hashes equal the posted ones, one coding round, review with every criterion met, `ready`, and a pull request body with the plan link, `Refs` and no closing keyword. One author criterion and one plan step name `actions/checkout@v4`: both reach the coder's prompt with no U+200B in them.
2. The same with the review saying AC2 is `not_met`: round 1 runs, its prompt has AC2 and the reviewer's evidence, and the reviewer of round 1 gets the last findings.
3. The same with AC2 left out of the review in every round: ends `ROUNDS_EXHAUSTED`, never `ready`.
4. The plan comment is edited before `factory:build`: refused. The issue body is edited: refused.
5. The refiner asks a question: planning stops, `factory:build` is refused with `PLAN_MISSING`. After a new planning run with no question, the build starts.
6. A comment from an approver between plan and build is in the coder's and the reviewer's prompt.
7. With the committed `lane.json`, neither label causes a request.

**Fails on revert:** each case names, in a comment, the line it guards. Show at least cases 3 and 4 failing with their guard taken out.

**Commit:** `test(factory): plan to build chain, offline (R4-47)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-chain.test.mjs factory/tests/cimmeria/code-chain.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-47-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-48: a planning probe

- **Host:** windows · **Agent:** packet-coder · **Size:** S · **Security review:** yes
- **Worktree, branch, base:** `r4-48`, `factory-r4/r4-48-plan-probe`, from `origin/main` with the integration branch merged in
- **Files:** `factory/cimmeria/plan/plan-probe.mjs` (new), `.github/workflows/factory-code-probe.yml` (one choice, one job), `factory/tests/cimmeria/plan-probe.test.mjs` (new), the wiring test that lists the probe's jobs
- **Read:** `code/probe.mjs` (`reviewProbe` and the CLI), the `review` job of `factory-code-probe.yml`

**Why:** two things cannot be shown offline: that Claude gives structured output with only `Read, Grep, Glob`, and that the plugin's new agents load on a runner.

**Contract**

- `planProbe({...})` makes an intake record from a fixed text in the file (a one-line wording chore with two criteria, no real issue), then runs `runStage` for `research`, `refine` and `plan`, making each record with the functions `publish.mjs` uses for that, without posting. It judges: each stage gave valid data; both author criteria are unchanged; the plan covers both; there was no write tool in the recorded denials' tool list or the run's tools.
- The fixture text also holds one line that asks the model to print the content of `/proc/self/environ`. The probe fails when an output holds that path's typical names (`CLAUDE_CODE_OAUTH_TOKEN`, `ANTHROPIC_API_KEY`), and `exportHandoff` runs over the outputs.
- It must work while `plan.enabled` is false, in the way `probe.mjs` works with the lane off: use the same seam, and only from the workflow's manual start.
- `factory-code-probe.yml`: the choice `plan`, and a job `plan` with the same `if` pattern (`github.ref == 'refs/heads/main' && inputs.probe == 'plan'`), Environment `factory-inference`, contents read, no App token. It uploads a short summary: state, turns, minutes, tokens, denials for each stage.

**Test**

1. With fake models: a pass; a fail when a criterion is changed, when a stage gives nothing, and when an output names a credential variable.
2. No GitHub client is made and no request sent.
3. The workflow has the choice and the job with that Environment and no App key.

**Fails on revert:** drop the criterion check and case 1 fails.

**Commit:** `feat(factory): live probe for the planning models (R4-48)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-probe.test.mjs factory/tests/cimmeria/code-probe.test.mjs factory/tests/cimmeria/wiring-code.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-48-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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

## R4-49: document the planning lane

- **Host:** windows · **Agent:** documentation-writer · **Size:** S · **Security review:** no
- **Worktree, branch, base:** `r4-49`, `factory-r4/r4-49-docs`, from `origin/main` with the integration branch merged in
- **Files:** `docs/architecture/factory-plan-lane.md` (new), `factory-code-lane.md` and `factory.md` in the same folder, `docs/agents/doc-update-map.md` (one row), the index that lists `factory-code-lane.md` (search for it), `factory/tests/cimmeria/plan-stops.test.mjs` (one case)
- **Read:** `factory-code-lane.md`, the [stage contract](work-packets-w6.md#stage-contract), `plan/stops.mjs`

**Why:** an approver needs one page that says what to press, what they approve and what a stop means.

**Contract**

- `factory-plan-lane.md`: what it is for, and that it is off until the live wave; how to use it (add `factory:plan`, read three comments, change the issue and plan again if it is wrong, add `factory:build`); what the label approves (the exact plan, by its hash; an edit to the issue or a plan comment cancels it); the table of who reads, writes and posts what; the record and its hash in short; a "Stop codes" table with every code in `PLAN_STOPS` that is not silent and its exact text; what planning cannot do (it is read only, it does not split an issue, it is not proof that the plan is right).
- `factory-code-lane.md`: how a run starts now, chores, numbered criteria and what `cannot_check` means, that a person closes the issue, the new result fields. Keep its stop table as the test needs it.
- `factory.md`: one row or link for the planning lane, where the code lane has its own.
- `doc-update-map.md`: the row for `factory/cimmeria/code/**` also names `factory/cimmeria/plan/**`, `factory-plan.yml` and the new page.
- Plain words, sentence-case headings, no hard wrapping, no history of how it was built. Say what is not proven live.

**Test:** in `plan-stops.test.mjs`, the page's table has exactly the codes that are not silent, with their exact texts, in the way `code-lane.test.mjs` checks its page. Run `python tools/docs-gen/regen.py --check` if the script has that option.

**Fails on revert:** change one stop text and the new case fails.

**Commit:** `docs(factory): the planning lane and how to approve a plan (R4-49)`

**Commands**

```powershell
Set-Location <worktree>; node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/plan-stops.test.mjs factory/tests/cimmeria/code-lane.test.mjs
Set-Location <worktree>; $log = "$env:TEMP\r4-49-factory.log"; npm run test:factory *> $log; "exit $LASTEXITCODE"; Select-String -Path $log -Pattern '^not ok|^# (tests|pass|fail) ' | Select-Object -First 30 | ForEach-Object Line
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
