# Node factory: architecture

> **Type:** Explanation · **Audience:** engineers and agent operators who run, change or review the factory · **Updated:** 2026-12-21

## What it is

The factory is a port of the Skid Patrol factory, kept inside this repository under `factory/`. It is the tooling that will later drive Cimmeria's automated work queue. It is a Node program (ES modules, `node:test`) that reads GitHub issues and events, decides whether an issue may be worked, runs a model under a fixed agent prompt, and publishes the result as label changes and one triage comment.

The donor is pinned. `factory/upstream/manifest.json` records the donor commit `7979a4e6c2a24cd5428da8cf5432efb86d8fa724` (the Skid Patrol checkout used as the source). Donor-derived files change only through the sync tool; see [Upstream sync](#upstream-sync).

The factory is merged. The R1.5 live run on 2026-12-20 exercised it with the fake model, and the R2 UAT on 2026-12-21 ran live Haiku triage with zero writes (see [Workflows](#workflows)). Nothing in the repository sets its mode. Activation is owner-only (see [Activation](#activation)).

A second path, the code lane, can turn a labelled issue into a reviewed pull request. It has two keys: its switch in `lane.json` is on, and it stays off until `FACTORY_CODE` is `on`. It has built no issue; see [factory-code-lane.md](factory-code-lane.md). Before it, the planning lane posts research, acceptance criteria and a plan for a person to approve. It has its own switch, also on, needs the same `FACTORY_CODE`, and has planned no issue; see [factory-plan-lane.md](factory-plan-lane.md).

## Modes and the default

`FACTORY_MODE` selects one of four modes: `off`, `shadow`, `triage` and `pilot`. An unset or empty value means `off`. Inside `loadPolicy` an unknown value also maps to `off`, but the CLI start-up check refuses a set, non-empty value that is not a mode (see [The start-up check](#the-start-up-check)). Pilot is data-gated (`policy.json` `pilot.enabled` is false), so the reachable modes are `off`, `shadow` and `triage`.

- `off` is the hard stop. `ghClient()` throws `MODE_OFF` before any transport or token is read, so nothing reaches GitHub.
- A missing bot login forces `off`. `FACTORY_BOT_LOGIN` must name the bot account. Without it `loadPolicy` returns `off` with the reason `FACTORY_BOT_LOGIN is not set`. A missing login enables nothing.
- `shadow` runs the model and records what would be published; its triage path writes nothing (its claim write is synthetic, id 0). The `rollup` job is separate and writes in `shadow` when `FACTORY_ROLLUP` is `1`.
- `triage` publishes. The claim job posts the execution claim comment; effects post the triage comment by completing that claim; label changes are held until `FACTORY_TRIAGE_LABELS=1` (D-FW49). Separately, the command workflow (`/factory pause` and `/factory resume`, D-FW46) writes `FACTORY_PAUSED` and one reply on the commenting issue in `triage`, and logs a dry run in `shadow`.

## Layout

| Path | Role |
|---|---|
| `factory/cli.mjs` | Entry point, commands and the entry guard |
| `factory/commands/` | The command modules (`route`, `run`, `apply`, `trace`, and the rest) and their shared helpers (`shared.mjs`, `route-context.mjs`) |
| `factory/schemas/` | The result schema for each agent |
| `factory/lib/` | Donor libraries (checkpoints, labels, prompts, reconcile and similar) |
| `factory/cimmeria/` | Cimmeria-owned policy, guard and workflow checks (below) |
| `factory/upstream/` | Manifest, batches, skip registry and the sync tool |
| `factory/tests/` | `node:test` suites, `setup.mjs`, traces, goldens, lifecycle and publish fixtures |

The Cimmeria-owned modules in `factory/cimmeria/`:

| Module | What it owns |
|---|---|
| `policy.mjs`, `policy.json` | Mode, the 22 rejection codes, command classes, vocabulary, capabilities |
| `guard.mjs` | The GitHub choke point for publication writes; the `command`, `notice` and `rollup` jobs write through their own allowlists (`command-client.mjs`, `notice-run.mjs`, `rollup-run.mjs`) |
| `meter.mjs` | The request meter (reads and writes per process) |
| `pause.mjs` | The pause verdict, read before admission, before the model and before each write |
| `run-gate.mjs` | The checks a run makes before the model, and the grant (C41, FR-69) |
| `executor.mjs` | The only code that spawns the agent binary; refuses without a grant (C39, FR-67) |
| `push-gate.mjs` | The push decision: pilot only, unpaused, push not denied (C40, FR-68) |
| `lifecycle.mjs` | Approval generations and the approval state of an issue (C9) |
| `approval.mjs` | The approval record: `inputHash`, `policyVersion` and the approved scope (C19) |
| `claim.mjs` | The execution claim marker, its states and its TTL (C20) |
| `pipeline.mjs` | Publication: live checks, the gate verdict, the terminal check and the write order (C10, C28) |
| `converge.mjs` | Effect keys per generation and the plan's effects (C13) |
| `origin.mjs` | The trusted origin of GitHub API calls (C11) |
| `paths.mjs`, `paths.json` | Path policy and readiness evidence (C15) |
| `agent-env.mjs` | The model process environment: an allowlist of names (`MODEL_ENV_ALLOW`) plus `CIM_FACTORY_*`, so no GitHub token or other secret reaches it (FR-42, D-FW1) |
| `entry.mjs`, `start-gate.mjs`, `trace.mjs`, `workflow-guards.mjs`, `reference-scan.mjs` | Entry checks, the start gate, offline traces, CI workflow guards and the reference scan |
| `transient.mjs` | Transient classes, the deterministic retry and hold decisions, and the write gate (C30, D-FR45) |
| `stop-report.mjs` | The stop report built from a stop: its fields, the resume action and `success` (C31, D-FR46) |
| `reassess.mjs` | The reassessment table: what should happen next and whether it spends a model call (C32) |
| `hold.mjs` | Hold records and their release rules (C34) |
| `remedies.mjs` | Remedy text that says how to resume, for a later writer (FR-65) |
| `status-render.mjs` | The status block text, pure and unwired (FR-66) |
| `status-steering.mjs`, `status-v2.mjs` | The v2 status renderer: closed-set sections, stage table, remedy block and steering line; pure, used only by the preview (SC-01, D-SC6) |
| `status-preview.mjs` | The run-summary preview of the status comment: reads one run's `out/` or the admission event, writes only the job summary and the log, never fails its job (SC-02, D-SC6, D-SC8) |
| `sections.mjs`, `form-check.mjs`, `issue-forms.json` | The issue-form section parser, validator and field map; admission refuses an incomplete strict form |
| `notice.mjs`, `notice-run.mjs` | The needs-info comment (text, marker, upsert plan) and the `notice` job's runner, which writes through its own allowlist (`guardGh`), not through `guard.mjs` |
| `triage-context.mjs` | The triage prompt's comments: those by approvers and by the factory bot, plus the deterministic form facts line (never posted) |
| `form-overlay.mjs` | Applies the issue form to the triage result: a strict form's kind overrides the model's, and a form gap forces `needs_spec` (L16, D-IT17); see [factory-issue-forms.md](factory-issue-forms.md#what-the-form-changes-in-triage) |
| `form-skeleton.mjs` | Prints an empty issue body for one form |
| `rollup.mjs`, `rollup-run.mjs` | The wave and campaign parent rollup: pure logic, and the `rollup` job's runner, which writes through its own allowlist (`guardGh`), not through `guard.mjs` |
| `next-steps.mjs` | The next-step text of the triage comment and the stop notice in `shadow` and `triage`, which offers no agent or label those modes refuse (D-FW66) |
| `outage.mjs` | What counts as a GitHub outage, and the bounded retry of reads (D-FW67) |
| `rate-limit.mjs` | What counts as a GitHub rate limit, how long to wait, and the one path a write is sent through (D-R4-36, D-R4-37) |
| `stop-note.mjs` | The note on the run's claim comment after a failed publication (D-FW68) |
| `fake-github.mjs` | The fake GitHub transport for the offline suite (request counts, rate limits, an unreadable pause) |
| `reference-allowlist.json` | The allowlist that the reference scan reads |

Files stay under the repository's size limits; the large orchestration modules (`cimmeria/pipeline.mjs`, `cimmeria/converge.mjs`, `cimmeria/policy.mjs`, `commands/route.mjs`) stay under 500 lines, and new logic goes into a new module.

## The pipeline

A GitHub event becomes a publication in these steps:

1. **Entry.** `enforceEntry` checks the command class against the mode (C12). A denied command gives `UNSUPPORTED_COMMAND`; `off` gives `MODE_OFF`; a paused factory gives `PAUSED`. The rejection is typed: stderr `factory rejected <CODE>: <reason>`, output `rejected=<CODE>`, exit 0.
2. **Admit.** The event is checked against the live issue (labels, body, title, state) before any wake. Admission reads the pause (see below), then the approval state (C9, C19). It gives `DUPLICATE_EVENT` for a completed claim or an unexpired claimed or recovering one, and admits an interrupted generation as a recovery.
3. **Route.** Route makes no side effect before the gate outside pilot. It posts the execution claim after the route gate and stamps `subject.claim` on the wake.
4. **Gate.** The gate checks the model result's kind, the vocabulary (labels that may be added or removed), the operations and the paths. `gateEffects` is all or nothing: one rejection withholds every effect (`kept: []`, `withheld: true`).
5. **Plan.** `converge` turns the gated result into effects. An effect that already converged is `dropped`, not rejected.
6. **Publish.** The pause is read again before every write. The approval (issue state, generation, body, policy and approver) is read once for the operation and shared with `converge`; `terminalCheck` reads it again, fresh, before the completing PATCH (3 more reads), after a local check that the run's own claim has not expired, and again after those reads, and once more in the live hook immediately before the completing PATCH (D-FR42). Only fencing closes the window left between that check and the write landing (E-R3-2). Labels go first; the completion marker goes last. A refusal at completion does not undo the writes already sent: the claim stays uncompleted until its TTL, and `run.json` records `publication { sent, stoppedAt, reason }`. No sequence of writes is atomic (see [Execution claim and publication](#execution-claim-and-publication)).

## Pause

The pause is the quick stop, not the owner's hold: only a repository admin can undo it with /factory resume (D-FW61), and the owner's hold is FACTORY_MODE (see Rollback below). It has three sources:

- the repository variable `FACTORY_PAUSED` (`/repos/{repo}/actions/variables/FACTORY_PAUSED`), read from GitHub; a value of `0` is the only unpaused value;
- the environment variable `FACTORY_PAUSED=1`, a second source for local runs and tests.
- the `paused` flag in `policy.json` (`true` pauses). Together with the environment variable it forms `policy.paused`, which is the only pause the executor and the push gate read.

Only a repository variable of `0` lets the factory run (`pauseVerdict` in `cimmeria/pause.mjs`, D-FR37, built in FR-70). A missing variable (404) is `PAUSED` with the reason `pause variable missing`; a malformed value is `PAUSED` with `pause variable malformed`; any other read error is `PAUSED` with `pause state unreadable`. The factory fails closed. The environment variable `FACTORY_PAUSED=1` can add a pause to a `0` but never removes one. Offline tests cover these values with fake GitHub responses; no live variable has been read.

The pause is checked at three points:

1. **Admission**, after the payload-only checks (so a payload refusal costs no request) and before the approval read. A paused variable at route means no wake.
2. **Before the model runs.** The run gate (`cimmeria/run-gate.mjs`, called by `run`) makes the pre-model check in each live mode (shadow, triage and pilot), and grants one model spawn only when it passes. A paused, closed, edited or demoted approval stops here with 0 model calls, and each stop records `deferred:` with the reason. The gate refuses first, with no read, a commit or pull-request subject, a non-triage role (in shadow and triage), an unknown mode, an offline run in a live mode, a wake with no approval generation or no approval receipt, and a run with no GitHub client. Pilot is unreachable while `pilot.enabled` is false; its branch would admit a role that the capability table names and `unsupportedAgents` does not list. In triage the gate also needs a claim and an ownership verdict, and it reads the claim before the model.

   The model is spawned only through `cimmeria/executor.mjs`, the only code in `factory/` that starts the `claude` binary. It refuses any spawn in mode `off`, in an unknown mode, when `policy.paused` is set (the environment variable or the `paused` flag in `policy.json`), and without a grant; a grant is used once. The executor does not read GitHub, so the repository-variable pause is enforced by the run gate's grant and not by the executor. `setModelExecutor` swaps the spawn for a test double only when `FACTORY_TEST_EXECUTOR=1`, and that double skips the refusals. A variable set to `1` after the run gate has read it does not stop a spawn that was already granted; only `policy.paused` is checked again at spawn time, from the environment variable now and the `policy.json` flag as loaded when the process started.
3. **Before every write**, including replays and recovery runs. A paused publication writes nothing. Writes already sent before a pause began stay sent; the pause check does not undo them. The `notice` and `rollup` jobs use the run's own value for a first check, then read the pause live before each write. One writer is outside this check: the `command` job writes its reply while the factory is paused, by design, because `/factory resume` must run then (`cimmeria/command-client.mjs`).

`FACTORY_MODE=off` remains the hard stop for every write for runs that start after it is set. To stop triage that is already running, use the pause. A pause does not release a claim: under a pause no claim release is written, because the release write is refused by the same pause (W5c ruling 1).

## Workflows

Eight workflow files wire the factory to GitHub. The first four are merged; wave 4 adds `factory-claim.yml` and `factory-command.yml`, which shipped dark; the issue-template campaign adds `factory-notice.yml` and `factory-rollup.yml`, and the rollup has never written to GitHub. The R1.5 live run (fake model) and the R2 UAT (live Haiku triage, zero writes, 2026-12-21) exercised the first four. The [R3 UAT](../analysis/factory-wiring/worknotes/r3-results.md) (2026-12-21) ran the wave 4 claim, triage comment, label, `/factory pause` and `/factory resume` paths live.

| File | Trigger | Jobs | Environment |
|---|---|---|---|
| `cimmeria-factory.yml` (`name: factory`) | `issues`: `opened`, `labeled`, `reopened`, `edited`; no pull-request, `workflow_dispatch`, push or schedule trigger | `admission`, `notice`, `inference`, `claim`, `inference-triage`, `effects` (callers of the files below) and `record` | none |
| `factory-admission.yml` | `workflow_call` only | `admit` | `factory-app` |
| `factory-inference.yml` | `workflow_call` only | `fake`, `claude` | `claude` only: `factory-inference` |
| `factory-effects.yml` | `workflow_call` only | `apply` | `factory-app` |
| `factory-claim.yml` | `workflow_call` only | `claim`: posts the execution claim in triage (D-FW47) | `factory-app` |
| `factory-notice.yml` | `workflow_call` only | `notice`: posts or edits the one needs-info comment for an incomplete issue form, in triage only; no model token | `factory-app` |
| `factory-rollup.yml` | `issues`: `closed`, `reopened`; `issue_comment`: `created`; `workflow_dispatch` with an `issue` number | `rollup`: rolls a wave or campaign parent up from its children ([factory-issue-forms.md](factory-issue-forms.md#the-parent-rollup)); a dry run unless `FACTORY_ROLLUP` is `1`; no model token | `factory-app` |
| `factory-command.yml` | `issue_comment`: `created` only | `command`: `/factory pause` and `/factory resume` (D-FW46), no model token | `factory-app` |

The fake model (D-FW9) is `factory/cimmeria/fake-model.mjs`. `FACTORY_FAKE_MODEL=1` runs it with node; it ignores its prompt's content, prints one fixed triage result and calls no model. The executor refuses it while `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` is set. Production spawns `claude`; `CLAUDE_BIN` is honoured only in the test suite (`FACTORY_TEST_EXECUTOR=1`).

### Settings and gates

The owner sets these as repository settings. The workflows read them and never write them.

| Name | Kind | Meaning |
|---|---|---|
| `FACTORY_MODE` | repository variable | `off` (the default), `shadow`, `triage` or `pilot`. Missing or empty means `off`. `pilot` starts no job in the dispatcher. |
| `FACTORY_PAUSED` | repository variable | `1` pauses. The wave 3 ledger records `0`. Only `0` passes the `notice`, `inference`, `claim`, `inference-triage` and `effects` job gates; missing, empty or any other value fails them. The `admission` job gate does not read the pause, so admission still starts in `shadow` and `triage`, with a read-only App token; its `route` code does read the pause (see [The pause snapshot](#the-pause-snapshot)). |
| `FACTORY_ROLLUP` | repository variable | `1` lets the `rollup` job write. Unset or any other value is a dry run that only logs. Unset today; only the owner sets it (D-IT14). |
| `FACTORY_MODEL` | repository variable | `fake` or `claude`. Missing or any other value runs no inference job. The live state is `claude` since the R2 UAT (2026-12-21). The `fake` job sets `FACTORY_FAKE_MODEL=1`, which runs the committed `factory/cimmeria/fake-model.mjs` in place of `claude` (no model call; refused while a model credential is present). This is a different variable from the stage family below: `FACTORY_MODEL` chooses the job, and `FACTORY_MODEL_<ROLE>` chooses one stage's model. |
| `FACTORY_MODEL_<ROLE>` | repository variable, optional | The model of one stage, for example `FACTORY_MODEL_TRIAGE`. Empty or unset means the default in `factory/cimmeria/stage-models.mjs`. A bad value or a name that is no stage fails the job at the start-up check, before any model call. Only the triage pair is passed in R2 (D-FW44). |
| `FACTORY_EFFORT_<ROLE>` | repository variable, optional | The effort of one stage: `low`, `medium`, `high`, `xhigh` or `max`. Empty or unset means the default. A bad value fails the job as above. |
| `CLAUDE_CODE_OAUTH_TOKEN` | secret, Environment `factory-inference` | The subscription token for the `claude` job. It is the only model credential; there is no `ANTHROPIC_API_KEY`. The dispatcher passes it by name to the inference caller only, and `factory-inference.yml` declares it required (D-FW29). |
| `FACTORY_APP_PRIVATE_KEY` | secret, Environment `factory-app` | The App key, read by `admit`, `notice`, `claim`, `apply`, the `command` job of `factory-command.yml` and the `rollup` job of `factory-rollup.yml`. The dispatcher passes it by name to the admission, notice, claim and effects caller jobs (GitHub resolves an Environment secret in a reusable workflow only when the caller passes it); no caller uses secrets: inherit (D-FW28). |
| `FACTORY_APP_ID` | variable, Environment `factory-app` | The App id. It is not a secret. |

Each caller job in `cimmeria-factory.yml` has one `if:` line:

| Job | Runs when |
|---|---|
| `config` | `FACTORY_MODE` is set and is not `off`, `shadow`, `triage` or `pilot` |
| `admission` | `FACTORY_MODE` is `shadow` or `triage` |
| `inference` | `FACTORY_MODE` is `shadow`, admission counted one wake, `format('{0}', vars.FACTORY_PAUSED) == '0'`, and `FACTORY_MODEL` is `fake` or `claude` |
| `claim` | `FACTORY_MODE` is `triage`, admission counted one wake, the pause is `0` and `FACTORY_MODEL` is `claude` |
| `inference-triage` | `claim` counted one wake, the pause is `0` and `FACTORY_MODEL` is `claude` |
| `record` | `FACTORY_MODE` is `shadow` and `inference` succeeded |
| `effects` | `FACTORY_MODE` is `triage`, the pause is `0`, `FACTORY_MODEL` is `claude` and `inference-triage` succeeded |
| `notice` | `FACTORY_MODE` is `triage`, the pause is `0` and admission's `rejected` is `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE` or `CHORE_FORM_INCOMPLETE` |

Set every value in lowercase. GitHub compares strings without case in an `if:` and has no case-sensitive compare, so the gates are coarse filters and the code reads the exact value:

- A mis-cased `FACTORY_MODE` such as `SHADOW` passes the `admission` gate, so admission starts. The start-up check (below) then refuses it with `invalid configuration`: a red run, and no writes.
- A value no gate knows, such as `shado`, starts only the `config` job. It runs the start-up check: a red run with `invalid configuration`, no token and no write (R15-5, D-FW25). `OFF` and `Pilot` match `off` and `pilot` without case, so nothing runs, as with the lowercase values.
- `FACTORY_MODEL` is matched without case, and no code reads it: `Fake` behaves like `fake` and `CLAUDE` like `claude`.
- Only `0` unpauses. An unset `FACTORY_PAUSED` is an empty string under `format`, so it pauses. The reasons are in [ruling-fw06-gates.md](../analysis/factory-wiring/worknotes/ruling-fw06-gates.md).
- `effects` needs `FACTORY_MODEL=claude`, so a fake result is never applied to an issue (D-FW23).

With `FACTORY_MODE=off`, no job in the dispatcher starts, whatever the other two variables say.

`triage` was not usable before R3 (D-FW22). Its one write is the execution claim, and admission's App token is read-only, so before R3 GitHub refused the claim and the admission job failed. From wave 4, a `triage` run routes with `FACTORY_CLAIM_BY_JOB` and posts no claim; the `claim` job in `factory-claim.yml` posts it ([activation matrix R3-13](../analysis/factory-replacement/worknotes/activation-matrix.md#r3-live-triage-writes), D-FW47). The run gate still refuses a `triage` wake that has no claim. Live triage writes need the owner's go-ahead and `FACTORY_MODE=triage` (see [R3: live triage writes](#r3-live-triage-writes)).

### Credentials and Environments

One Environment per job, and no job holds both a model credential and an App token (D-FW5). `admit`, `notice`, `claim`, `apply`, `command` and `rollup` hold the App key and mint short-lived App tokens (`admit` with issues read; `notice`, `claim`, `apply` and `rollup` with issues write and variables read; `command` with issues write plus a best-effort variables-write token). The `claude` job holds only `CLAUDE_CODE_OAUTH_TOKEN`; its `GH_TOKEN` is the read-only `github.token`. The `fake` job names no Environment and holds no secret; its one credential is the read-only `github.token`, passed as `GH_TOKEN` (contents read, issues read). Every file sets `permissions: {}` at the top and grants each job only `contents: read` (plus `issues: read` for the inference jobs). The App key reaches `admit`, `notice`, `claim` and `apply` because the dispatcher passes it by name. The inference caller passes `CLAUDE_CODE_OAUTH_TOKEN` by name, and `factory-inference.yml` declares it required; GitHub resolves the value only inside the `claude` job, which declares the Environment (D-FW29). Every inference job holds only `contents: read` and `issues: read` (D-FW38).

### Concurrency

The `notice`, `inference`, `claim`, `inference-triage` and `effects` caller jobs have a group per issue (`factory-notice-issue-N`, `factory-inference-issue-N` shared by `inference` and `inference-triage`, `factory-claim-issue-N`, `factory-effects-issue-N`), and `factory-command.yml` has one global group `factory-command` on its `command` job with `cancel-in-progress: false`. `factory-rollup.yml` has one global group `factory-rollup` on its `rollup` job, with `cancel-in-progress: false` and `queue: max`, so waiting rollups queue instead of replacing each other. There is no workflow-level group, because GitHub keeps one pending run per group and a shared group would drop wakes before admission routes them (D-FW15). Admission is not grouped, so every event is routed. One run at a time per issue stays for triage. At R4 the group is keyed on the work item, so one issue's PRs run side by side (D-FW40).

No CI job runs actionlint. Run by hand, actionlint 1.7.12 rejects that key with `unexpected key "queue"`, although GitHub accepts the workflow. Pass `-ignore 'unexpected key "queue"'`.

### The pause snapshot

The `admit`, `fake` and `claude` jobs copy `vars.FACTORY_PAUSED` into `FACTORY_PAUSED_SNAPSHOT` when they start. The `claim` and `apply` jobs also run `factory/cli.mjs` but do not copy it: they read the pause from GitHub before each write. The `notice` and `rollup` jobs copy it too, for `notice-run.mjs` and `rollup-run.mjs`. The value is fixed when the run starts and does not follow a later pause: factory-r4 case B4 showed this. It is a first check only. Every job that writes, except `command`, reads the pause from GitHub again before each write (D-R4-33). The wake passes as a job output, from admission to inference in shadow and from claim to inference-triage and effects in triage; effects never takes it from the handoff (see [ruling-fw05-wake.md](../analysis/factory-wiring/worknotes/ruling-fw05-wake.md)).

### The handoff check

Each inference job runs `node factory/cimmeria/handoff.mjs out triage` before it uploads `out/` as the artifact `factory-handoff`, so a credential-shaped or malformed handoff is never stored. A failed check fails the job with nothing uploaded (R2-13, D-FW26). The `apply` job then downloads the artifact into `in/` and runs `node factory/cimmeria/handoff.mjs in triage` as a second check, before it mints the App token, so a bad artifact never reaches the App key. The check allows only the files `run` writes, each at most 1 MiB, with no symlink or subdirectory, no credential-shaped text, and either a `result.json` that passes the triage schema or, when `run` stopped before the model, a `stop.json` with a string `reason` and no `result.json` (D-FW24). On a stop, `apply` writes nothing for a `deferred:` reason and posts a stop notice for any other. The `record` job runs the same command (`handoff.mjs in triage`) when `FACTORY_MODE` is `shadow`.

### The status preview

Each inference job runs `node factory/cimmeria/status-preview.mjs out out` after `run` and before the handoff check, and the `admit` job runs `node factory/cimmeria/status-preview.mjs admission` after `route` (SC-02, D-SC6). Each renders the status comment the factory would post from R3 with the v2 renderer (`factory/cimmeria/status-v2.mjs`) and adds it to the run summary and the job log. The step holds no token, makes no GitHub call and adds no file to `out/`, so the handoff check is unchanged. Admission previews a pause and the refusals that get a notice under D-SC3 (`UNAUTHORIZED_APPROVAL`, `STALE_APPROVAL`, `INCOMPLETE_PACKET`, `UNSUPPORTED_KIND`, `PACKET_FORM_INCOMPLETE`, `RESEARCH_FORM_INCOMPLETE`, `DOCS_FORM_INCOMPLETE`, `CHORE_FORM_INCOMPLETE`); for one of the four form codes it also prints the needs-info comment, computed from the event payload with no decision read; for any other refusal it prints a line saying the code stays silent. A failed `run` step skips the preview: running after a failure needs a status function in a step `if:`, and the factory workflows have none (D-SC7); the R3 status writer covers failures. A renderer error prints a line and never fails the job. The step also sets `continue-on-error: true`, so a failure before the renderer starts (a missing file, a module that does not load) shows as a warning on the step, and the handoff check, the upload and the admission outputs still run; a wiring test checks that every script a factory workflow runs exists. Static-tested only; it has never run on GitHub.

### The start-up check

`factory/cli.mjs` calls `startupRefusal` (`factory/cimmeria/startup.mjs`) before any command runs (D-FW10, D-FW11). It refuses a `FACTORY_MODE` that is set, non-empty and not one of the modes. Under GitHub Actions it also refuses a model credential in any command other than `run`, and the App private key inside `run`. It never prints a credential value. The dispatcher's `config` job runs the same check alone (`node factory/cimmeria/startup.mjs`) when no gate knows the mode.

### Stage models

`factory/cimmeria/stage-models.mjs` holds the model and the effort of each of the 18 roles (D-FW41). For `run` the precedence is: the CLI argument, then the `FACTORY_MODEL_<ROLE>` or `FACTORY_EFFORT_<ROLE>` variable, then the wake's own value (so `fixModel` still applies to a fix round), then the default. The donor's `run.mjs` and `routes.mjs` are not edited; `runEntry` fills `a.model` and `a.effort`.

The start-up check refuses, with `invalid configuration` (as D-FW11), a model that is not `haiku`, `sonnet`, `opus` or an id starting `claude-haiku-`, `claude-sonnet-` or `claude-opus-`, and an effort that is not `low`, `medium`, `high`, `xhigh` or `max`. It also refuses a variable that names no role. Only Claude models are accepted (D-FW42). The default for triage is Haiku at high effort. The other defaults, and the donor and mapping basis of each, are in [stage-models.md](../analysis/factory-wiring/worknotes/stage-models.md) (D-FW43). Only triage is wired in R2: the `fake` and `claude` run steps pass `FACTORY_MODEL_TRIAGE` and `FACTORY_EFFORT_TRIAGE` and no other stage variable (D-FW44). Known gap: the R3 start comment in `route.mjs` still shows the ROSTER value; R3 reconciles it.

### The triage plugin

`plugins/cimmeria-factory` holds `.claude-plugin/plugin.json`, one file in `agents/` for each model role and `rules/coding.md`. It has no hooks and no MCP server. `agents/triage.md` has no tool list and no turn cap of its own; the turn limit is the CLI flag (D-FW37, D-FW30). Its frontmatter is `model: haiku` and `effort: high`. The manifest's deferred donor entry (`plugins/skid-factory/**`) stays, and a later port of that entry must skip `agents/triage.md` (D-FW37). Factory model runs load no repository settings: `runArgs` passes `--setting-sources user` and `--strict-mcp-config`, so the tracked `.claude/settings.json` (hooks), `CLAUDE.md` and project MCP servers are not loaded (D-FW63, which supersedes D-FW35).

**The answer tool (R4-57).** With `--json-schema`, the CLI takes the answer through its own tool, `StructuredOutput`. An agent file with a `tools:` line offers only the tools it names, so that line must name `StructuredOutput` too. Without it the run still exits 0, but no answer can arrive, and the envelope check refuses the run. A `no_structured_output` failure keeps one word in `run.json` (`failure.answered`): `json` or `text` for what the model wrote instead, or `nothing`. The text itself is not kept and never counts as the answer. Each planning stage logs its `run.json` counts and words as one `plan-run <stage>:` line.

### Runners, MCP and budgets

- **Placement.** All the merged jobs run on `ubuntu-latest`, and R2 stays there (D-FW34). Moving the real job to the colo pool is a later change (RA-1, RA-3): the token may sit on that pool under its normal label.
- **MCP.** Hosted jobs get no MCP. Self-hosted jobs may get the full MCP set, and live lab use follows the [`lab-uat` skill](../../.claude/skills/lab-uat/SKILL.md) § 0: the user's go-ahead (RA-2), except on a declared dedicated lab runner.
- **Budgets.** The `claude` job runs `--max-turns 120` in a 120-minute job (D-FW15, as the owner confirmed it). A paid run starts only on run attempt 1: `check the run attempt` refuses a re-run before the model starts (`factory/cimmeria/paid-run.mjs`, D-FW39). There is no per-issue or per-day count, no marker artifact and no other spend ceiling; every opted-in event that passes admission starts a paid run (D-FW38, D-FW39). The brakes that exist: `FACTORY_PAUSED=1` stops new jobs, `FACTORY_MODEL=fake` returns to the fake model, `FACTORY_MODE=off` stops everything, admins, maintainers and writers can opt in since wave 4 (D-FW55), and R2 test issues have their conversation locked (D-FW31). Each run's `cost_usd` and turns are in `out/run.json`, kept 7 days in the `factory-handoff` artifact, and the job log prints a summary line with the model, the effort and the estimated cost. The owner set `FACTORY_MODEL=claude` on 2026-12-21, so the `claude` job is reachable in shadow. The `fake` job runs one turn.

### What is not enforced

Both facts are accepted by the owner ([owner-answers-2026-12-20.md](../analysis/factory-wiring/worknotes/owner-answers-2026-12-20.md)):

- **No branch limit (D-FW2).** Either Environment may be used from any branch. A writer who can push a branch with a modified workflow can read either secret. The mode and pause gates do not stop that.
- **The token on the colo pool (RA-1, RA-3).** If the token runs on the shared pool under the normal label, any job on that machine can read it, and the same pool runs queued pull requests.
- **Untrusted text and every tool (D-FW27).** Untrusted issue text reaches a model that holds `CLAUDE_CODE_OAUTH_TOKEN` with every tool allowed. A prompt injection can read the token and send it out. The owner accepts this risk, and R2 test issues are conversation-locked (D-FW31).
- **The token is not reissued (D-FW16).** The current token is used as is. If it leaks, stopping it takes an owner action on the Claude account; `FACTORY_MODEL=fake` only stops new paid jobs.
- **No spend ceiling (D-FW39).** There is no daily or per-issue spend limit. The only limits are the turn, time and attempt limits above.

Companions: [factory-wiring ledger](../analysis/factory-wiring/README.md), [work packets](../analysis/factory-wiring/packets.md).

## Approval record and reapproval

The approval is the opt-in label on the issue, applied by a human approver, in a given generation. Route stamps an approval record on the admitted subject (C19, D-FR28):

- `inputHash` is 16 hex characters of the SHA-256 of the trimmed issue title followed by the issue body (body: CRLF read as LF, trailing whitespace trimmed per line, trailing blank lines dropped). A title edit therefore needs reapproval (D-FW54); approvals made before wave 4 are stale.
- `policyVersion` is 16 hex characters of the SHA-256 of `policy.json` followed by `paths.json`.
- `scope` is `{ agent, ops, addable, owned, paths }`: the operations the agent may perform, the labels it may add and remove, and the paths it may touch; `paths` is empty for triage, which has no kind.

`checkApproval` runs at admission, before the model and before publication, in this order:

1. the issue is closed: `STALE_APPROVAL` (`issue is closed`);
2. the generation is no longer current: `STALE_APPROVAL`;
3. the body changed since approval (`inputHash` differs): `STALE_APPROVAL` (`issue changed since approval`);
4. the policy changed since approval (`policyVersion` differs): `STALE_APPROVAL` (`policy changed since approval`);
5. the approver no longer holds an approver role: `UNAUTHORIZED_APPROVAL`;
6. a write outside the scope: `OP_NOT_ALLOWED` (operation) or `LABEL_NOT_ALLOWED` (label).

**Approval evidence (D-FR30).** The approval-time input is the earliest bot claim's `input=`, else a labeled opt-in payload's body, else an opened payload carrying the opt-in label. None of them gives `UNAUTHORIZED_APPROVAL`; a mismatch with the live body gives `STALE_APPROVAL`. The title is covered by `inputHash` (D-FW54).

A stale approval is not repaired by the factory. Reapproval is a new opt-in event: re-applying the opt-in label starts a new generation, and that generation is checked from the start. A title or body edit needs that new generation.

## Execution claim and publication

The claim is a bot comment that marks one run of one agent on one issue generation (C20). Its marker:

```text
<!-- cimmeria-factory:claim v=1 gen=<generation> agent=<agent> attempt=<n> run=<run id or local> at=<iso> exp=<iso> input=<inputHash> state=<state> -->
```

**Persisted states:** `claimed`, `recovering`, `completed`, `withheld` (a gate rejection, terminal) and `superseded` (a losing duplicate, terminal).

**Derived states** (`claim.mjs`):

| State | Meaning |
|---|---|
| Approved | The generation is current and has no live (`claimed` or `recovering`) and no `completed` claim |
| Running | The oldest unexpired claim is `claimed`: its run owns the generation |
| Publishing | The oldest unexpired claim is `recovering`: a recovery owns the generation and publishes the preserved result |
| Interrupted | Live claims exist, all expired, and no claim is `completed` |
| Completed | A claim is `completed` |
| Revoked | The generation is no longer current |
| withheld, superseded | The two terminal persisted states above, shown on the claim |

**Owner.** The oldest unexpired `claimed` or `recovering` claim (lowest comment id) owns the generation. A losing run checks the claim once, stops with 0 model calls, and marks its own claim `superseded` if that claim is still `claimed`.

**TTL.** The claim lasts `policy.json` `claim.ttlMinutes`, 60 minutes (D-FR29). `FACTORY_NOW` (ISO) is honoured by `claim.mjs` and is test-only by rule (reference-scan rule `l`); blocking it in production is an R2 entry condition (E-R2-2).

**Order of publication.** Labels go first. The triage text, the hop and effect markers and `state=completed` go in one final PATCH of the claim comment, so the completion marker is the last write. Without a claim (the offline CLI) the triage comment is a new comment, still last. A gate rejection PATCHes the claim to `state=withheld` with the rejection code.

**Ownership (D-FR31).** One verdict, `ownershipVerdict`, gates `run` and every publication write. A completed generation writes nothing.

**Consistency boundary (D-FR32).** The pause is checked before every write. The approval is read once per operation, and again after a rate-limit wait (D-R4-37); `terminalCheck` rechecks authorization before the completing PATCH, after a local check that the run's own claim has not expired, and again after those reads, and once more in the live hook immediately before the completing PATCH (D-FR42). Only fencing closes the window left between that check and the write landing (E-R3-2). Intermediate writes (labels, the claim PATCHes before completion) may already have happened when a check refuses: nothing rolls them back. The claim then stays uncompleted until its TTL. `run.json` records `publication { sent, stoppedAt, reason }`: how many writes went out, the step that stopped (for example `completion`) and why. A rate limit inside `terminalCheck` that outlasts the retry waits gives `STALE_APPROVAL approval unreadable` with `stoppedAt: completion`; it fails closed and the claim stays until the TTL. The only all-or-nothing step is the gate verdict of `gateEffects`; no sequence of GitHub writes is atomic.

**Deferred stops and notices (D-FR33).** A deferred stop writes nothing in `apply`. A stop notice is keyed op `notice`.

**Disposition before outcome (D-FR38).** `apply` sets the step output `disposition=deferred` and the `run.json` field `disposition` for a deferred run; `finalize` reads that field (or a deferred `stop.json`) and sets the same step output. It never writes the `disposition` field itself; its `run.json` rewrite adds only the `outcome` (and a runner stamp) to what `apply` wrote. A consumer reads `disposition` before `outcome`, because a deferred run's outcome is local only (`completed` for a deferred publication, `blocked` for a deferred stop). Outside pilot, `finalize` publishes nothing: no outcome or start comment, no status, dispatch or ledger entry. No workflow wires `finalize` today.

**Malformed model result.** A malformed model result writes nothing after the claim. The claim stays `claimed` until the TTL, a redelivery is then a recovery with one fresh model call, and re-applying the opt-in label retries at once.

**Recovery.** An interrupted generation is admitted as a recovery. Recovery posts a new claim with `state=recovering` and `attempt` one above the generation's highest. The expired claim is never PATCHed, so the lowest unexpired claim still arbitrates. Recovery publishes the preserved result with no second model call. In R1 the preserved result is the `--result` file the caller passes; R3 keeps it as a workflow artifact keyed by issue, generation and agent. With no preserved result, recovery is a new attempt with a model call.

**What the pause, a rate limit or an approval stop writes.** Those stops record `deferred:` through the existing `stop()` and write nothing more. The claim they leave stays `claimed` until the TTL. A redelivery inside the TTL is `DUPLICATE_EVENT`; after the TTL it is a recovery that wakes once. A re-applied opt-in label wakes at once, because it is a new generation.

**GitHub outages (D-FW67, D-FW68).** An outage here is a 500, 502, 503 or 504, or a dropped connection.

- A `GET` or `HEAD` that meets one is retried after 2, 8, 20, 40 and 60 s, with at most 180 s of waiting per process. Rate limits have their own rules, below, and share those 180 s.
- A write that got a 5xx or a dropped connection is never re-sent as it was, because it may have landed. A failed publication write is re-planned once from live state, so only what is still missing goes out.
- If publishing still fails in `triage`, the run's own claim comment says so and asks you to remove the opt-in label and add it again. Only the text changes: the claim keeps its state and lease, and re-applying the label retries at once. The note is tried at once, then again after 60 and 120 s if GitHub is still down. It also appears for an unexpected error, but not for a policy refusal or when the claim is no longer live.

What this does not cover:

- An outage longer than about 6 minutes in `effects` leaves only the red run. When only writes fail the limit is about 3 minutes, because writes are not retried and the only waiting is the note's own.
- A 5xx in checkout, the App token step or the artifact download in `effects` happens before `apply` starts.
- A red inference job never starts `effects`.
- A claim `POST` that returns 5xx but landed leaves a claim with no run behind it.
- A run that an outage defers before the model writes no note.
- An outage on the approver permission lookup is reported as `UNAUTHORIZED_APPROVAL`, a policy refusal, so it leaves no note. This comes from reading `policy.mjs`, not from a test.

**GitHub rate limits (D-R4-36, D-R4-37).** A rate limit is a 429, or a 403 that carries `retry-after`, has nothing left in its budget, or names a limit in its message. A GraphQL answer whose errors name one counts too. A "not accessible" 403 is a missing permission, not a limit. The waits follow [GitHub's rules](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).

- The wait is the `retry-after` time; else until `x-ratelimit-reset` when nothing is left; else one minute, doubled each time. A few random seconds are added, never taken off. The client sends nothing before the wait is over.
- A read is repeated up to three times. A limit that needs more than what is left of the 180 s fails the call at once, because asking early can get the App banned.
- A REST write that a limit refused was not applied, so it is sent again, up to three times. The pause, lane and approval checks run again after the wait, right before the write. If they refuse or cannot be read, nothing is sent. Three kinds of write are never sent again after a limit: a GraphQL mutation; a resume of `FACTORY_PAUSED` to `0`, because the owner may have paused by hand during the wait; and a rewrite of a pull request or issue body through `guard.mjs` (`editPr` or `editIssue` with a body), because it was built from an earlier read. The code lane's `pr` job does send its pull request title and body again: it builds them from the run's own records, not from the old body. A rollup tick of a parent body is sent again only while the body is still the one it was built from; otherwise it is not sent.
- One process sends its writes at least 1 s after its own previous write.
- The log ends with a line such as `factory: GitHub budget core: 4210 of 5000 left, resets <time>`, and warns once when less than 10% is left. A second line gives the number of refusals and the seconds waited.

This is tested offline only. It has never met a real limit.

The retry and the note are covered by offline tests only and have never been seen live.

### Stopped work

These are pure functions and their fields, written once here. Nothing in R1 runs a retry, a hold or a recovery (E-R3-9); `finalize` writes the stop report to `run.json` and the `success` step output, and nothing else reads it. The status preview (§ The status preview) renders the same stop report, read-only, into the run summary.

- **Stop report (D-FR46).** Seven fields plus `success`: `what`, `where`, `why`, `automatic` (`recovery` and `by`), `evidence`, `resume` and `modelCall`. `success` is true only for a completed run that was not deferred, not stopped mid-publication and not halted. `finalize` passes `halted: false` and `transient: null` to the stop report, so in R1 `success` reflects only the outcome, a deferral and a stop in publication; a caller that passes a halt or a transient class (not wired) would also lower it. `outcome` keeps its meaning (D-FR38).
- **Consumers read `success` or `disposition`, never `outcome` alone (E-R3-10).** A deferred run's `outcome` is local only.
- **Field meanings.** `modelCall` and `automatic` differ between the stop report and reassess. The definitions are in [wave7b-ruling.md § Field meanings](../analysis/factory-replacement/worknotes/wave7b-ruling.md#field-meanings) (D1).
- **Reassess table (C32).** It maps the facts of a stop to one next action: `nothing`, `wait`, `republish`, `rerun` and the rest. Any facts that match no row give `unsupported` (why: `unknown state`), with `modelCall: false`, `until: null` and `automatic: false` (the C32 row 10 of [wave7b-ruling.md § Contract amendments](../analysis/factory-replacement/worknotes/wave7b-ruling.md#contract-amendments-these-win-over-packets-w7md), D3).
- **Transient classes and retry counts (D-FR45, amended by the [borrow ruling](../analysis/factory-replacement/worknotes/gh-aw-borrow-ruling.md)).** Nine classes. The two outage classes and the three runner classes retry twice (after 60 seconds, then 300 seconds) and then hold or go to a human. Rate limits, exhausted subscriptions and an expired Claude login hold with no retry. An `unknown` failure goes to a person with no retry. The Claude signatures are provisional (E-R2-7). A retry needs `written === false`; any write that may have gone out means no automatic retry.
- **Write gate and hold release (C34).** A hold's `release` is `time` for a GitHub rate limit and `human` for every other class. A `human` hold is released only by a newer command from a person, never by a timer.

## Request budgets

A GitHub request is a read or a write. `meter.mjs` counts them per process, and every command that builds a GitHub client prints one line at exit:

```text
::notice::factory api command=<cmd> reads=<n> writes=<m> core=<n> graphql=<n> token=<variable name>
```

The coded budgets are in `factory/tests/cimmeria/budgets.mjs` (`BUDGET`). The measured counts are what the offline fake GitHub transport counts for the fixture flows (`MEASURED`). The coded values 20/22 and 30/32 are defaults that wait for the owner's ratification (D-FR35). "Route plus apply" counts `route` and `apply` together for one operation; "full flow" adds `run`.

| Flow | Measured (reads, writes) | Coded budget |
|---|---|---|
| Route plus apply, fresh triage | 15 reads, 3 writes (18) | 20 |
| Route plus apply, conflicting kind | 16 reads, 4 writes (20) | 22 |
| Full flow, fresh triage | 23 reads, 3 writes (26) | 30 |
| Full flow, conflicting kind | 24 reads, 4 writes (28) | 32 |

These rules hold in every flow:

| Flow | Budget |
|---|---|
| Completed replay | 0 writes |
| Unrelated label | 0 requests (rejected from the payload, before any read) |
| Paused publication | 0 writes |
| Exhausted budget, rate-limited run | 0 model calls |

The approval state is read at the start of the operation, again after a rate-limit wait (D-R4-37), and again before the completing PATCH (D-FR32), and the pause variable is read before every write. Physical metering counts one request per page: 100 items per page, at most 50 pages, and an incomplete history is refused (D-FR34). A read that the client retries (D-FW67) is still counted once, so during an outage the notice counts calls, not HTTP attempts. A write sent again after a rate limit is counted each time.

A rate-limit response (403 or 429 naming the rate limit) during `run` that outlasts the retry waits stops the run with `deferred: API budget exhausted` before the model. The stop prints no `rejected` line and adds no code: the rejection codes stay at 22.

A run that cannot read the pause before the model fails closed: the stop is `deferred: PAUSED pre-model check failed: <message>`, with `rejected=PAUSED`.

## Trusted origin

Only `https://api.github.com` is a trusted origin by default (C11). The factory sends no token to any other host, has no token fallback and follows no redirects. Uploads are off. `origin.mjs`, called from the GitHub client (`lib/github.mjs`, local change L6), enforces this on every request; `guard.mjs` guards writes, not origins. Local changes L18 and L19 in the same client add the read retry and the rate-limit waits (see GitHub outages and GitHub rate limits under [Execution claim and publication](#execution-claim-and-publication)).

## Rejection codes

The policy module has 22 codes (C4, C4a). A rejection is typed and recorded with its code and reason.

| Code | Raised when |
|---|---|
| `MODE_OFF` | The mode is `off`, or the bot login is missing; no GitHub call is made |
| `PAUSED` | The pause variable is `1`, missing or malformed, the environment variable is `1`, `policy.json` `paused` is true, or the pause state cannot be read |
| `BOT_LOOP` | The event comes from a bot or carries a factory marker |
| `UNTRUSTED_ACTOR` | The event has no sender login, or comes from a fork PR |
| `UNSUPPORTED_ROUTE` | The event or label is not supported (a label other than the opt-in label is refused from the payload) |
| `NOT_OPTED_IN` | The issue does not carry the opt-in label |
| `UNAUTHORIZED_APPROVAL` | The approver does not hold an approver role |
| `STALE_APPROVAL` | The issue is closed, the generation is old, or the body or policy changed since approval |
| `INCOMPLETE_PACKET` | The title is empty, the body has fewer than 20 non-whitespace characters, or the kind has no allowed paths |
| `PACKET_FORM_INCOMPLETE` | The packet form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked |
| `RESEARCH_FORM_INCOMPLETE` | The research form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked |
| `DOCS_FORM_INCOMPLETE` | The docs form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked |
| `CHORE_FORM_INCOMPLETE` | The chore form is missing a required section, a value is invalid, open questions remain, or a needed decision is not linked |
| `UNSUPPORTED_KIND` | The kinds conflict, or a kind is not in the vocabulary |
| `UNSUPPORTED_COMMAND` | The command is denied, or its class is not allowed in the mode |
| `MALFORMED_RESULT` | The model result is not well formed (for example, effects is not an array) |
| `OP_NOT_ALLOWED` | A write operation is not in the approved scope |
| `LABEL_NOT_ALLOWED` | An added label is not addable, or a removed label is not owned |
| `PROHIBITED_PATH` | A path escapes the repository, is factory control, or is owner-gated |
| `DUPLICATE_EFFECT` | Reserved for a repeated effect; a repeated effect is `dropped`, never rejected |
| `DUPLICATE_EVENT` | A completed claim, or an unexpired claimed or recovering claim, already exists |
| `UNSUPPORTED_CAPABILITY` | The agent needs a capability that is not available (see below) |

## Capability policy

`policy.json` `capabilities` lists what this checkout can provide. `available` is empty, so every agent that needs a capability is refused.

- Each agent in the roster names the capabilities it needs: `windows-runner` for every Windows-lane agent, `unreal` for the content, perf and verify agents, `lab` for the verify and playtest agents. Hosted agents need none.
- `cmdRun` checks the capabilities before any `git`, `pwsh` or `claude` spawn. A missing one gives `UNSUPPORTED_CAPABILITY` (`<agent> needs <list>`), with 0 model calls. The queue-time lookup (`queuedFor`, `commands/run.mjs` line 129) runs before this check, so it can make GitHub reads first, at most the reader's cap of 2. The check is a pure function of the agent and the policy.
- A `claude` spawn error (the binary is missing) records the outcome `unavailable` with 0 model calls. A non-zero model exit records `failed` with 1 model call. Neither is a deferred stop.

## Label vocabulary and path policy

The label vocabulary (`policy.json` `vocabulary`, D-FR25) says which labels the factory may add (`addable`) and which it may remove (`owned`). The triage labels and `addable` are kept consistent by a test: they do not drift apart.

The path policy (`paths.json`, `paths.mjs`, D-FR27) says which paths a change may touch for each kind. `scopeFor(kind)` gives the allowed paths for the approval scope; a path is checked at both its source and destination, so a rename out of a protected directory is refused. This is not yet enforced against a real diff: `checkPaths` checks the paths a model result names, and the `git diff --raw` reader (`parseRawDiff`) is called only by tests. The raw-diff reading and the binary, symlink, submodule and mode rules are R4 (E-R4-1; see the [activation matrix](../analysis/factory-replacement/worknotes/activation-matrix.md#r4-the-code-writing-pilot-and-the-lab)). The readiness evidence is a list of check ids per path glob: `crates/**` needs `lane-check` and `lane-test`, `db/resources/**` needs `live-db-test`, `crates/launcher/desktop/frontend/**` needs `repl-uat`, and every change needs `independent-review`.

## Required checks

The factory runs as the `factory` job inside the `ci` workflow (`.github/workflows/test.yml`, D-FR23). The job runs `npm run test:factory`, and the `ci gate` job requires it: if the classifier says factory tests are required and the job is skipped, the gate fails. There is no separate factory workflow; `factory-tests.yml` was deleted (FR-38). No new required check is added. The classifier marks a change as touching the factory for a file renamed out of `factory/` and in merge groups (`previous_filename` is read on both paths). The live ruleset is verified by the owner at D-FR15 (D-FR23).

## Upstream sync

`factory/upstream/sync.mjs` is the only way to change a donor-derived file. It reads `upstream/manifest.json` (the pinned donor commit, the transforms and the local changes) and the batches in `upstream/batches/`.

- **Bump the pin:** set `donor.sha` in the manifest to the new donor commit (the donor checkout must contain it). Later donor changes come only through a pin bump and `record-local`; never copy the donor's newer CLI over the `commands/` split (L3). gh-aw is a design reference only; none of its code is ported. The newer donor changes are a backlog list in [astra-review-4.md](../analysis/factory-replacement/worknotes/astra-review-4.md) (S-1), not part of R1. Re-derive each batch with `node factory/upstream/sync.mjs import --donor <path> --batch FR-NN --force`, which runs the transforms again, then run `node factory/upstream/sync.mjs check --donor <path>`. The check re-derives every donor-derived file from the pinned commit and compares it with the manifest; a hand edit that the manifest does not record fails it.
- **Local changes** are recorded with `record-local` (it needs `--why` and `--dest`). The factory keeps the local changes L1 to L4, L6 to L19 (there is no L5). L1 is the Cimmeria configuration (the `ci` workflow name, the review boundary and the bot login). L2 is the `effects.mjs` split: donor lines 1 to 99 move to `effects-common.mjs`, and `effects.mjs` re-exports them. L3 is the `cli.mjs` split into `commands/`, with the four capture commands dropped. L4 is the policy wiring (`commands/shared.mjs`, the route-decision gate in `commands/route.mjs` and the `cli.mjs` entry), plus the checks in `commands/run.mjs` and `commands/apply.mjs` (the capability check, the pre-model pause and rate-limit checks, the failure kinds, the run gate that refuses an offline run outside mode off and a claim-less or non-owning triage run, and a publication that needs its own live claim), deferred stops that publish nothing under their own `notice` key, the partial-progress record when the completion check refuses, and `finalize` in `commands/record.mjs`, which publishes nothing outside pilot. L6 is the GitHub client's trusted origin. L7 is `lib/ready.mjs`: the announce and fresh-claim markers count only when the factory bot wrote them, and readiness needs path evidence. L8 is the user-facing prose that names Cimmeria's `ci` workflow in files that carry another local change (`lib/effects.mjs`, `commands/route.mjs`). L9 is `tests/ready-dedupe.test.mjs`, whose fake comments are the factory bot's, so `announceIfReady` names `FACTORY_BOT_LOGIN`. L10 is `tests/checkpoint-resume-run.test.mjs`: `runImplementer` grants the test capability profile and fails on a capability stop instead of swallowing it (D-FR36). L11 is the halt and stop texts that say how to resume (FR-61). L12 is the model-spawn boundary in `commands/run.mjs` (FR-67): the model is spawned only through `cimmeria/executor.mjs`, which refuses in mode off, while `policy.paused` is set (environment variable or `policy.json` flag, not the repository variable), or without a run-gate grant. L13 is the push gate in `commands/branch.mjs` (FR-68): `pushBundle` refuses unless the mode is pilot, `policy.paused` is not set (environment variable or `policy.json` flag; the push gate does not read the repository variable) and push is not a denied command. L14 is the triage effort in `lib/routes.mjs`, `high` instead of `low`. L15 is `commands/run.mjs`: a run passes `--setting-sources user` and `--strict-mcp-config`, so it loads no repository settings or hooks (D-FW63), and it logs denied tools by shape only (D-FW64). L16 is `commands/apply.mjs`: the triage result passes through `cimmeria/form-overlay.mjs` (D-IT17). L17 is `lib/effects.mjs`: in shadow and triage the next steps come from `cimmeria/next-steps.mjs` (D-FW66). L18 is `lib/github.mjs`: a GET that meets a 5xx or a dropped connection is retried with a bounded wait, and no write is re-sent after one (D-FW67). L19 is the rate limits: `lib/github.mjs` reads the rate headers and waits a limit out (D-R4-36), and `commands/shared.mjs` reads the approval again before a write is sent again (D-R4-37).
- **Skip registry.** `factory/upstream/skip-registry.json` lists every donor test the factory does not run, grouped by a prefix: `R3` (deferred to the R3 workflow), `Skid-only` (the donor's own product), `L1`, `L4` and `HOST` (the Windows host cases, which run on Linux CI). Each prefix has an owner (a role, never a login), a release condition and the expected count per platform. `skip-registry.test.mjs` counts the skips in the batches and fails on any difference, on any prefix not in the registry, or on any todo.

## Testing

`npm run test:factory` runs every `factory/tests/**/*.test.mjs` file with `factory/tests/setup.mjs` preloaded. The suite is offline: `fetch` throws and no token is read. The mode is deleted in setup, so tests start from `off`.

- **Traces and goldens.** `trace --fixture <file>` runs a route offline against a fixture and prints the result, the writes and the reads. Goldens pin the trace output; a golden changes only where the change names the diff.
- **Lifecycle and publish fixtures** pin the approval lifecycle and the publication order.
- **Command matrix** (`factory/tests/cimmeria/commands-matrix.test.mjs`) runs each of the 22 command keys in off, paused (env var) and triage.
- **Fake GitHub** (`fake-github.mjs`) is the transport for request counts. It counts reads and writes, and can return a rate-limit response or an unreadable pause variable.
- **Skip registry** as above.

`route --offline` in shadow or triage rejects an opted-in, supported event with `UNAUTHORIZED_APPROVAL`, because an offline route cannot check an approval. To run a route offline, use `trace --fixture`.

## What is tested and what has never run live

- Tested: the behaviour above, in the offline suite, against the fake GitHub transport and the fixtures. The review-3 tests are the `factory/tests/cimmeria/review3-*.test.mjs` files (approval, budget, checkpoint, meter, ownership, run-gate, stop and terminal), `meter.test.mjs`, `reference-scan.test.mjs` and `ownership.test.mjs`. `review3-index.test.mjs` lists all 49 `AR3.*` test names and fails if a name does not appear exactly once (a substring count, so a name kept in a comment also counts) or if an `AR3.` test declaration is not in its list.
- The two-host run is recorded in [signoff.md](../analysis/factory-replacement/worknotes/signoff.md). On Node 22.22.0 it ran 1813 tests on Windows (1721 pass, 0 fail, 92 skip) and on WSL Linux (1739 pass, 0 fail, 74 skip), at the tested SHA named there. The `HOST` skips are Windows-only by design.
- Wave 7 (review 5, FR-53 to FR-66) at the tested SHA `b1ab825eb` (fr-main tip `227bd7837`, plus `3b46afdd9`, which changes one test file): on Windows, Node 22.22.0, the offline suite ran 1902 tests (1810 pass, 0 fail, 92 skip). The 13 new `factory/tests/cimmeria/review5-*.test.mjs` files add 89 tests: 84 `AR5.` tests, the 4 index tests and one finalize test. `review5-index.test.mjs` lists the 84 names and fails on a reverse mismatch. No existing test changed since `b1ab825eb` apart from `review5-remedies.test.mjs`. The Linux leg was not run for wave 7. The counts and the host record are in [signoff.md § Wave 7 totals](../analysis/factory-replacement/worknotes/signoff.md#wave-7-totals).
- Wave 8 (review 6) at the fr-main tip `cf1de1959`, with the wave 8 review fix pass (FR-74) on top: on Windows, Node 22.22.0, the offline suite ran 1926 tests (1834 pass, 0 fail, 92 skip). The four `factory/tests/cimmeria/review6-*.test.mjs` files (boundary, pause, push and run-gate) hold 24 `AR6.` tests. No Linux leg was run for wave 8. Local run; signoff.md has no wave 8 record yet.
- The CI Python tests, `tools/ci-runners/test_classify_changes.py` (20 tests) and `tools/ci-runners/test_workflow_policy.py` (10 tests), passed at the same SHA.
- Wave 3 (W3-01 to W3-09): the attempt step, the token pass, the stage variables and the triage plugin are static- and unit-tested only, and none has run on GitHub. No flag of CLI 2.1.353 has been checked against `runArgs`, `--model` or `--effort`; the R2 pre-flight does that (D-FW45).
- The workflow wiring (§ Workflows) is covered by the static guard tests only: `workflow-guards.test.mjs` and the wiring tests under `factory/tests/cimmeria/` read the YAML and run the code offline. The R2 UAT ran the `claude` job live on GitHub (2026-12-21); the R1.5 run used the fake model only. The status preview steps (SC-02) are covered the same way.
- Live model use: the R1.5 run reached GitHub on the fake model, and the R2 UAT (2026-12-21) ran live Haiku triage with zero writes. The R1.5 run exercised the live variables and the App token on the fake model, but no label, claim or pause release was written; the R2 UAT wrote nothing either. The R3 UAT (2026-12-21) then ran live triage writes: the claim, the triage comment, labels and the pause and resume commands ([results](../analysis/factory-wiring/worknotes/r3-results.md)). The live ruleset has not been read. The factory-replacement campaign PR activated nothing: it adds the `factory` job to `ci` (and to the `ci gate` checks), changes `runs-on` lines in existing workflows, adds bot-sender and factory-marker guards to the comment-triggered `release-on-comment.yml` and `launcher-release-on-comment.yml`, adds a bot-sender guard to `senpai-review.yml`, and deletes the old factory check workflow and the old factory directory under `.github/`; it adds no secret or runner (the factory workflows came later, in factory-wiring). The HOST cases skip on win32 and have never run on a Windows runner.
- Issue forms (waves 1 to 3 of the issue-template campaign): the parser, validator, notice, form facts, overlay and rollup are tested offline. The rollup has never written to GitHub, and its sub-issue and parent routes have not been called live. GitHub accepts `queue: max` in `factory-rollup.yml`, but two rollups have never queued. There is no lab gate.

## R3: live triage writes

Wave 4 builds stage R3 and ships it dark. Merging it wrote nothing. The [R3 UAT](../analysis/factory-wiring/worknotes/r3-results.md) ran on 2026-12-21 and the live state is now `FACTORY_MODE=triage`; the owner has not yet said that R3 is closed, or whether new issues may be opted in. The steps are in [r3-uat.md](../analysis/factory-wiring/worknotes/r3-uat.md); the decisions are D-FW46 to D-FW58 in the [ledger](../analysis/factory-wiring/README.md#decisions).

- **The switch (D-FW48).** Live triage writes happen only with `FACTORY_MODE=triage`, `FACTORY_MODEL=claude` and `FACTORY_PAUSED=0`. In `shadow` the triage path and the command workflow write nothing (the command prints a dry run). The `rollup` job is separate: it calls no model, and with `FACTORY_ROLLUP=1` it writes in `shadow` and `triage` while unpaused. The owner's order is: set `FACTORY_PAUSED=1`, then `FACTORY_MODE=triage`, check that no run is queued, then set `FACTORY_PAUSED=0` on the canary day, waiting for runs to finish between flips; the pre-flight is [r3-uat.md § 2](../analysis/factory-wiring/worknotes/r3-uat.md#2-pre-flight-before-the-owner-flips-factory_modetriage).
- **The claim job (D-FW47).** In triage, admission routes with `FACTORY_CLAIM_BY_JOB: '1'` and posts no claim. The `claim` job (`factory-claim.yml`, Environment `factory-app`, `permission-issues: write`) routes the event again and posts the execution claim. Its wake feeds `inference-triage` and `effects`. A second event for the same generation finds the live claim and routes nothing. Admission keeps its read-only token (R15-3). The shadow path (admission, `inference`, `record`) is unchanged.
- **The label hold (D-FW49).** In triage, `addLabels` and `removeLabel` effects are dropped unless `FACTORY_TRIAGE_LABELS` is `1`. The effects job always passes the variable, so an unset variable holds the labels, and the hold logs its count. The triage comment is not held. Set `FACTORY_TRIAGE_LABELS=1` only after the canary passes.
- **The commands (D-FW46).** `factory-command.yml` runs `/factory pause` and `/factory resume` on `issue_comment` `created`: one job `command`, Environment `factory-app`, no model token. Its job skips pull-request comments, bot users, factory markers and any author who is not an OWNER, MEMBER or COLLABORATOR, and it does not run unless `FACTORY_MODE` is `shadow` or `triage`. The code then applies the approver rule, so in triage a collaborator who is not an approver gets a visible refusal reply (in shadow it is only logged). In triage the command sets `FACTORY_PAUSED` through a second, best-effort variables token (D-FW56). It posts nothing on other issues. Without that token (the App lacks Variables write, or the token request fails) the reply says an owner sets `FACTORY_PAUSED` by hand. The pause is set first; the reply follows 1 s later. If a rate limit outlasts the retry waits on the pause write, `FACTORY_PAUSED` is not changed and the reply asks an owner to set it by hand. A resume is never sent again after a limit. Other verbs wait for R4 (D-FW58).
- **Approver-only context (D-FW52).** The triage prompt keeps the issue body and only the comments the factory and approvers wrote. Other comments are dropped before the prompt. The log line is `factory context: kept <k> of <n> comments (approvers and the factory)`. A triage run that cannot read its issue stops.
- **The title in the approval (D-FW54).** `inputHash` covers the trimmed title, so a title edit needs a fresh opt-in. Approvals made before wave 4 go stale and need one.
- **Write collaborators approve (D-FW55).** `approverRoles` is `admin`, `maintain` and `write`. A writer can therefore start runs and pause the factory; only a repository admin can resume it (D-FW61). The owner's hold is `FACTORY_MODE`, which no command can change.
- **Result envelope (D-FW50).** A `claude` exit 0 whose result has `is_error: true`, a subtype other than `success`, any permission denial or no `structured_output` becomes exit 1, with `factory: refused: result envelope: <reason>` on stderr. Each denied tool call is logged as one shape line, at most five and then a count, for example `permission denied: Bash [grep, head] 32 chars`: the tool name, the program names of up to six pipeline parts from a fixed list, and the command length, never its text (D-FW64). No transcript is uploaded.
- **Rollback.** `FACTORY_PAUSED=1` stops new jobs, and only a repository admin can undo it with `/factory resume`. `FACTORY_MODE=shadow` stops writes from the next run, except the `rollup` job's: with `FACTORY_ROLLUP=1` it still writes in `shadow`, so unset `FACTORY_ROLLUP` to stop it. The shadow `inference` and `record` jobs run only while `FACTORY_PAUSED=0`. `FACTORY_MODE=off` stops everything. No command can change `FACTORY_MODE`, so it is the owner's hold. A running job can be cancelled in the Actions tab.

## Gaps: what is not live yet

Each gap has its entry condition or decision in brackets. None of them is live. The one list of entry conditions is the [activation matrix](../analysis/factory-replacement/worknotes/activation-matrix.md), and its [§ Re-asks](../analysis/factory-replacement/worknotes/activation-matrix.md#re-asks) lists the questions still open.

- In the code, an unset or unknown `FACTORY_MODE` still means `off`. In the workflows a set value that is not a mode is a visible stop: a mis-cased mode reaches the start-up check in `admission`, and any other value starts the `config` job (D-FW25). Both are static-tested only and have never run live. The gates read `OFF` and `Pilot` as `off` and `pilot`.
- No workflow runs the finalize stop report, the status block, a hold or a retry (E-R3-3, E-R3-9, [astra-review-5.md](../analysis/factory-replacement/worknotes/astra-review-5.md#entry-conditions)). The GitHub client's own read retry is separate (D-FW67).
- The completing write has no fencing, and there is no "dispatch uncertain" claim state (E-R3-2, [astra-review-3.md](../analysis/factory-replacement/worknotes/astra-review-3.md#live-activation-gates)).
- The Claude failure signatures are provisional (E-R2-7).
- `/factory` verbs other than `pause` and `resume` wait for R4 (D-FW58).
- `agentEnv` hands the model only the names on `MODEL_ENV_ALLOW` plus `CIM_FACTORY_*` (FW-10, D-FW1), refuses a forbidden binding in what it builds, and the start-up check refuses a model credential outside the inference job (§ Workflows). Both are static-tested; neither has run on GitHub (E-R2-2, E-R3-3).
- The Claude invocation (`runArgs`) keeps `--dangerously-skip-permissions` by owner decision (D-FW27); it was not narrowed. That means no permission prompts: the model can use any tool its environment allows, so a prompt injection in untrusted issue text could read and send out `CLAUDE_CODE_OAUTH_TOKEN`. The compensating controls that do exist are the allowlisted environment (`agentEnv`), the turn and time limits, job separation (no App token in the model job) and the fact that the real-model job cannot run until `FACTORY_MODEL=claude`. None of them stops a token leak. It is harmless at R1.5 (the fake model ignores arguments); the owner reconfirmed it for R2 on 2026-12-20 (D-FW27; [ledger](../analysis/factory-wiring/README.md), [ruling](../analysis/factory-wiring/worknotes/ruling-runargs-permissions.md)). The flag is passed with `--setting-sources user` and `--strict-mcp-config` (D-FW63), so no repository hook, such as the shell guard, runs inside the model job.
- Receipts need `run_attempt == 1` and a result newer than its dispatch (E-R2-4, E-R4-3).
- No Diagnose stage and no status-page fetch yet: both are owner-approved (D-FR48; D-FR47 and D-FR47a for the Claude and GitHub status pages) and gated by E-R2-10, E-R3-11 and E-R3-12. No refiling or branch maintenance (owner-declined, D-FR49).
- The factory's admission, effects and test jobs run on GitHub-hosted runners. Model calls may also run on self-hosted runners (D-FR21, D-FR21b, D-FR21c, E-R2-8). Lab work will run only on a dedicated self-hosted Windows runner with the game installed, which runs `main` code or an owner-approved head from this repository and may hold the model key, the game install and the lab token together (owner decision D-FR21c; E-R4-6, E-R4-8). Any process on that runner can read the key, so the remaining bounds rest on reviewed code. No workflow uses it yet; the merged workflows run on `ubuntu-latest`.
- A factory PR that a person queues runs in the merge queue like any member's PR (D-FR21a). Pull-request CI for fork, Dependabot and `factory/*` heads runs on GitHub-hosted runners; the `runs-on` checks test the fork flag, the Dependabot actor and the `factory/` prefix, not write permission. The factory App does not exist yet. That it can never queue, merge or approve is future policy (R3-3): it becomes a fact only when the R3 permission test exists.
- Handoffs between agents are owner-approved (D-FR26) but not built. R3 adds the transition table, the App identity check, depth and per-issue caps, the pause check and the budget gate (E-R3-14). Until then every bot event wakes nothing (D-FR5).
- The path policy for factory changes is a denylist from the first pilot run (owner decisions D-FR27 and D-FR27a), so a path nobody listed is allowed. The pilot needs the mandatory deny set, the rename checks, the classification test and first-run caps first (E-R4-1, E-R4-7, E-R4-9), and a person reviews every factory PR before queueing it.

## What is not ported, and the deferrals

These are not in R1. The entry conditions come from [astra-review-3.md § Live activation gates](../analysis/factory-replacement/worknotes/astra-review-3.md#live-activation-gates) and [astra-review-4.md § Entry conditions](../analysis/factory-replacement/worknotes/astra-review-4.md#entry-conditions); read them for the wording.

- **R2, before shadow spends a model turn.** E-R2-1 (the triage plugin, built in W3-02) and E-R2-2 (the allowlisted model environment, built by FW-10) are built. E-R2-3 (result envelope, D-FW50), E-R2-4 (met by unreachability, D-FW51), E-R2-5 (approved context only, D-FW52), E-R2-6 (truncated reads throw, D-FW53) and E-R2-11 (title in `inputHash`, D-FW54) are built in wave 4.
- **R3, before live triage writes.** E-R3-1 (the pause variable is built, D-FR37, FR-70; the visible stop for an unknown `FACTORY_MODE` is wired (D-FW25) but has never run live), E-R3-2 (durable reservation), E-R3-3 (separate jobs and credentials, D-FR18 and D-FR26), E-R3-4 (runner trust, D-FR21), E-R3-5 (vocabulary, D-FR25), E-R3-6 (canary and rollback) and E-R3-7 (re-measure budgets, D-FR35). Matrix R3-13 (the execution-claim writer) is built in wave 4 (`factory-claim.yml`, D-FW47) and ran live in the R3 UAT (2026-12-21).
- **R4, before a code-writing pilot.** E-R4-1 (path policy on the real diff, D-FR27), E-R4-2 (pilot profile and pilot finalize; pilot finalize publishes nothing for a deferred run, and its outcome and start-comment writes pass `ownershipVerdict`, D-FR38) and E-R4-3 (readiness pins the CI run).

## Activation

Activation is owner-only. The live state since the R3 UAT (2026-12-21) is `FACTORY_MODE=triage`, `FACTORY_MODEL=claude`, `FACTORY_PAUSED=0` and `FACTORY_TRIAGE_LABELS=1` ([results](../analysis/factory-wiring/worknotes/r3-results.md)). Turning it on, setting `FACTORY_MODE`, `FACTORY_PAUSED`, `FACTORY_MODEL` or a stage variable, or changing the policy so a capability becomes available needs the owner's approval. The budgets of D-FR35 are set by D-FW15 as amended (D-FW38, D-FW39); paid model turns run since the owner set `FACTORY_MODEL=claude` (2026-12-21), and triage writes since `FACTORY_MODE=triage` (2026-12-21, D-FW48). No job echoes `FACTORY_MODEL`: the config job runs only for an unknown `FACTORY_MODE`, and the job that ran (`inference / fake` or `inference / claude`) shows the setting (D-FW36). The owner decided the rest on 2026-12-19, including D-FR15 (the owner merges the campaign PR), D-FR21c (a self-hosted runner may hold the model key, the game install and the lab token together) and D-FR24 (the licence basis is an attribution-only notice, so it no longer blocks the merge). The campaign ledger is [docs/analysis/factory-replacement/README.md](../analysis/factory-replacement/README.md).

The one list of entry conditions is the [activation matrix](../analysis/factory-replacement/worknotes/activation-matrix.md), and its [§ Re-asks](../analysis/factory-replacement/worknotes/activation-matrix.md#re-asks) holds the open questions. The entry conditions that gate activation are also listed by id here and in the review notes:

- R2 (E-R2-7 to E-R2-11), from [§ Round 2](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-2-owner-answers-of-2026-12-19): E-R2-7 (Claude signatures from real CLI output) is in [astra-review-5.md](../analysis/factory-replacement/worknotes/astra-review-5.md#entry-conditions). E-R2-8 (key confinement), E-R2-9 (what the source tree means) and E-R2-10 (the read-only diagnose role) are in [§ Round 2](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-2-owner-answers-of-2026-12-19).
- R3 (E-R3-8 to E-R3-14): in [astra-review-5.md](../analysis/factory-replacement/worknotes/astra-review-5.md#entry-conditions). E-R3-14 (handoffs) comes from [§ Round 2](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-2-owner-answers-of-2026-12-19). E-R3-11 (the fetch), E-R3-12 (the run and its output) and E-R3-13 (the approver predicate: the owner as sole approver, D-FR19) are in [§ Round 3](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-3-owner-answers-of-2026-12-19).
- R4 (E-R4-4 to E-R4-7): E-R4-4 is in [astra-review-5.md](../analysis/factory-replacement/worknotes/astra-review-5.md#entry-conditions). E-R4-6 and E-R4-7 come from [§ Round 2](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-2-owner-answers-of-2026-12-19). E-R4-8 and E-R4-9 come from [§ Round 3](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-3-owner-answers-of-2026-12-19). E-R4-5 (code writing on self-hosted runners, amended in round 3b) is in [§ Round 3b](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-3b-owner-answer-of-2026-12-19).

The [gh-aw borrow ruling](../analysis/factory-replacement/worknotes/gh-aw-borrow-ruling.md) amends E-R2-2, E-R2-4, E-R3-1 to E-R3-4, E-R3-9, E-R4-3 and E-R4-4. Round 2 amends E-R2-5, E-R3-4 and E-R3-11. Round 3 amends E-R2-8, E-R3-4, E-R4-2, E-R4-5 and E-R4-6. [Round 3b](../analysis/factory-replacement/worknotes/owner-answers-2026-12-19.md#round-3b-owner-answer-of-2026-12-19) amends E-R2-8, E-R4-5, E-R4-6 and E-R4-8 (a self-hosted runner may hold the model key with the game install and the lab token). Deciding an item does not activate anything; activation stays owner-only.

The gap: `policy.json` still has `approverRoles: ["admin", "maintain", "write"]` (D-FW55); D-FR19 (the owner as sole approver) is not in code and is owed as E-R3-13.
