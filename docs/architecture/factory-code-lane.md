# The factory code lane

> **Type:** Explanation (with reference tables) · **Audience:** contributors who have never seen the factory, approvers, and whoever reviews or operates the lane · **Updated:** 2026-12-22
> **Companions:** [factory-plan-lane.md](factory-plan-lane.md) (the plan a build starts from), [factory.md](factory.md) (the factory as a whole), [factory/README.md](../../factory/README.md), [factory-issue-forms.md](factory-issue-forms.md), [the R4 ledger](../analysis/factory-r4/README.md), [threat model](../analysis/factory-r4/worknotes/threat-model.md), [UAT and rollback](../analysis/factory-r4/worknotes/uat.md)

## What it does

The code lane lets you hand an issue to the factory and get a pull request back. You approve a [plan](factory-plan-lane.md) by labelling the issue, a model writes the change on GitHub Actions, a second model reviews it, CI checks it, and a person reads it and queues it. The factory never merges, queues or approves.

It is **off until the owner sets the repository variable `FACTORY_CODE` to `on`**, and **it has built no issue**. The code is tested offline, with a fake GitHub and no model, and the [live probes](../analysis/factory-r4/worknotes/r4-20-probes.md) passed on GitHub on 2026-12-22. Its switch in [lane.json](../../factory/cimmeria/code/lane.json) is `enabled: true` (R4-21), so `FACTORY_CODE` is the key that keeps it off. It also needs `FACTORY_MODE=triage` and a factory that is not paused. Turning it on is the owner's decision; the probes in [UAT phase A](../analysis/factory-r4/worknotes/uat.md#phase-a-probes) that come before it have passed.

## How to use it

1. **Write the issue with a work form.** Use the **Packet**, **Bug report** or **Chore** form and fill in every required section. The issue text is the specification. A chore goes the same way as the others; when it changes no behaviour, the coder gives no revert proof and says why in the pull request.
2. **Opt it in.** An approver (a repository role of admin, maintain or write) adds `factory:opt-in`.
3. **Get a plan.** An approver adds `factory:plan`, and you [read the plan](factory-plan-lane.md#how-to-use-it). Every build needs one.
4. **Start a build.** An approver adds `factory:build`, which [approves that exact plan](factory-plan-lane.md#what-factorybuild-approves). Don't edit the title or body after that, or the run stops. Don't edit the plan comments before the run has started, or the build is refused; an edit after that changes nothing, because the build already holds the plan.
5. **Watch the issue.** A refused build gets a plain comment with the reason, or nothing for a [silent code](#stop-codes). A build that starts gets one status comment, edited in place. Find its run under Actions as `factory build #<issue number>`; the comment gets a run log link only after a round has finished its review and checks. The status comment says one of three things:
   - "writing the change (round N of 3)"
   - "the pull request is ready for a person to review"
   - "stopped", with one of the reasons below
6. **Review the pull request.** Each round also posts a "Factory build, round N" comment on it. The pull request description links the plan and lists what changed, how each acceptance criterion is met, what was shown to fail without the fix, the docs checked, the checks the coder ran, what is not done, decisions needed and sensitive files. The round comment gives the review verdict, a table with one row for each acceptance criterion, the findings, the CI result and the hashes of the plan and patch. A person queues the pull request.
7. **Close the issue by hand** after the merge, once you have done the checks the factory could not. The pull request always says "Refs", never "Closes".

**To continue a pull request,** comment on the issue with what you want changed (only approvers' comments are read), then remove and add `factory:build`. The next run starts from the open factory pull request and brings in the current `main`. Every build, the first one too, reads all approvers' comments on the issue and on its open factory pull request (at most the newest 30, 4,000 characters each). If there is no open pull request, it picks up the newest factory branch that never got one. A pull request a person closed stays closed.

**To stop a build,** see [Turning it off](#turning-it-off). Removing the label does not stop a run that has started.

## Numbered criteria

The plan's criteria are numbered `AC1`, `AC2` and so on: yours from the issue first, then any the planning run added. The coder and the reviewer answer each by number. The reviewer marks each one:

| Result | Meaning |
|---|---|
| `met` | The evidence shows it. A `met` with no evidence counts as not met. |
| `not_met` | It is not done. The build is not ready. |
| `cannot_check` | This run cannot see the check, for example it needs the game client or a lab. It does **not** block the build. The evidence, in the round comment's table, says what a person must do. When the build is ready, that comment also lists each such criterion under "A person must check before merging". |

A criterion with no answer counts as not met.

The coder returns a result with these fields: `status`, `title`, `body_markdown`, `tests_run`, `criteria` (for each number, the test or file that shows it), `revert_proof` (checks seen to fail with the fix taken out), `docs_checked`, `remaining_criteria`, `open_decisions`, `facts` and `blocked_reason`. The [schema](../../factory/cimmeria/code/schemas/result.json) is the list.

## How a run works

```mermaid
flowchart LR
  L["Approver adds factory:build"] --> A["admit<br/>first App"]
  A --> C["code<br/>model token only"]
  C --> P["push<br/>second App only"]
  P --> PR["pr<br/>first App"]
  PR --> R["review<br/>model token only"]
  PR --> CI["wait for CI<br/>read only"]
  R --> O["outcome<br/>first App"]
  CI --> O
  O -->|"changes needed, at most twice"| C
  O -->|"review passed, no criterion unmet, CI green"| H["Person reviews and queues"]
```

| Job | Environment | Credential it holds | Runs changed code? |
|---|---|---|---|
| `admit` | `factory-app` | first App: issues write, actions read (plus read on pull requests and contents); Variables: Read-only | no |
| `code` | `factory-inference` | model token | **yes**, as an unprivileged user |
| `push` | `factory-push` | workflow token read only, then the second App: contents write; Variables: Read-only | no |
| `pr` | `factory-app` | first App: issues write, pull requests write; Variables: Read-only | no |
| `review` | `factory-inference` | model token | it can, as an unprivileged user |
| `ci-wait` | none | the workflow token, read only | no |
| `outcome` | `factory-app` | first App: issues write, pull requests write; Variables: Read-only | no |
| the two stop steps | `factory-app` | first App: issues write; Variables: Read-only | no |

Jobs pass data as artifacts of the same run. [factory-code.yml](../../.github/workflows/factory-code.yml) calls [factory-code-round.yml](../../.github/workflows/factory-code-round.yml) up to three times. Round 0 builds; rounds 1 and 2 fix, and each starts only when the one before it ended in `changes`. The round's `review` job is in its own file, [factory-code-review.yml](../../.github/workflows/factory-code-review.yml).

Details worth knowing:

- **The plan comes from the bot's comments.** `admit` reads the research, criteria and plan back, refuses a build whose plan is missing, changed, old or too big, and puts them in the brief with their hashes. While the first round runs, the status comment says "Building plan" with the plan's short hash and a link to the plan; later updates replace that text, so look in the pull request or a round comment after that.
- **Admission is one shared queue** (`factory-code-admit`, nothing cancelled), so two labels can't both pass the "is anything else running?" check. One gap remains: a live build whose issue was closed, or lost its label, is not counted.
- **The model never works in the runner's checkout.** `code` and `review` copy it to a work folder and lock the unprivileged user into that copy; `code` then collects the change as that user. The [live probes](../analysis/factory-r4/worknotes/r4-20-probes.md) made that copy on a hosted runner and the disk held it; collecting a change from it has not been tried there.
- **What a model may do.** The coder and the reviewer may run any Bash command, and only the coder may use the edit tools, in its work folder only. Each command runs in a sandbox that hides the model token and every variable that looks like a credential, such as a database address with a password. So the job's throwaway Postgres takes local connections without a password (`POSTGRES_HOST_AUTH_METHOD: trust`), and its address holds none; with one, the coder could not run a live-database test. The sandbox needs `bubblewrap` and `socat`; when one is missing, the CLI refuses every command. The `isolation` probe checks the sandbox with an invented token and no model. The `database` probe runs a live-database test from the model's own shell. The CLI refuses a tool that is not on the allow list in [code-run.mjs](../../factory/cimmeria/code/code-run.mjs). A failed probe says why in its log, in fixed words and numbers.
- **The push job rebuilds the change** from the patch, gates it, and creates it through the GitHub API. It never forces and never targets `main`.
- **The factory never builds the whole workspace; CI does.** While it works, the coder builds one crate and names the test. Its last check is [check.mjs](../../factory/cimmeria/code/check.mjs), which finds the crates from the changed files: it lints those crates and every crate that uses them, and tests only the changed ones. A change to the root Cargo files or `crates/workspace-hack` lints the whole workspace. A change to no crate builds nothing. The reviewer builds nothing unless one named test settles a doubt. The check is an early warning, not a gate: the push job does not look at it. It misses a test that breaks in a crate that only uses the changed one, a test or `include_str!` that reads a changed file outside the crate folders (`db/`, `data/`, `entities/`, `tools/`, `config/`, `docker/`, `docs/`), and the slow live-database tests. Those show in CI and can cost a fix round.
- **CI is the proof.** The `pr` job adds `full-ci`, then closes and reopens the pull request once so CI sees the label. A change under `crates/` or `db/`, or to the root Cargo files, is green only if the full build job passed. The reopen starts checks twice, and GitHub cancels one of the two where the workflow has a concurrency group. The CI wait judges the newest run of each workflow. When that run is cancelled, it judges another run of the workflow that started within a minute of it and was still going when it started; with no such run, the cancelled run is red.
- **A dead run** can't clean up after itself. [factory-code-sweep.yml](../../.github/workflows/factory-code-sweep.yml) marks its status comment as stopped, every 30 minutes, only while `FACTORY_CODE` is `on` and only on open issues that still have the label. It also changes nothing while the factory is paused.
- **The coder's repo rules** come from [coding.md](../../plugins/cimmeria-factory/rules/coding.md). Hosted runs have no MCP servers, lab or game client, and six crates don't build on Linux (`cimmeria-app`, `content-editor`, `scene-editor`, `client-telemetry`, `client-patches`, `lab`).

The switches are read from GitHub again before every write. A pause, or `FACTORY_CODE` set to anything but `on`, therefore also stops a build that is already running. That build posts nothing more, and its status comment stays on running until the sweep corrects it.

## Protected paths

The push job refuses a change that touches a protected path, before it writes anything. Both the owner's list and the six extra groups (other agent setups, written agent rules, tools CI runs with a secret, files that decide what CI checks, paths existing repo rules keep out, and the release and image-scan files) are refused. The patterns live in [protected.json](../../factory/cimmeria/code/protected.json); that file is the list. The ledger explains [why each group is there](../analysis/factory-r4/README.md#protected-paths).

`protected.json` also names "sensitive" paths. Those are allowed, and the pull request body lists them so you read them closely.

The gate also refuses symlinks, submodules, new executable files, mode changes, binary files and disallowed path names. Note what this means for docs: `docs/agents/` and `TESTING.md` are protected, so a change that must update them needs a person. 2026-12-23 owner: file and line caps suspended to measure real change sizes; R4-C7 open. The build has no file or line limit, so `TOO_LARGE` does not fire until a numeric cap is set again.

## Stop codes

Each stop code has one sentence, below. A build refused before it starts gets a new plain comment with that sentence. It replaces the lane's last refusal comment, so an issue shows only the newest one. A build that stops after it started changes its status comment to "stopped" with the sentence; a stop in the `code` or `push` job also puts the code, how to retry and the details in that same comment, and a stop decided at the end of a round is also in that round's comment on the pull request. Five codes are silent: nothing is posted on the issue, and the job log may not name the code. They are `LANE_DISABLED`, `LANE_OFF`, `PAUSED`, `RERUN` and `NOT_APPROVED`. All codes live in [lane.mjs](../../factory/cimmeria/code/lane.mjs), and a test fails if this table misses a code that is not silent, or words it differently.

| Code | Sentence |
|---|---|
| `LANE_DISABLED` | The code lane is switched off, so this run did nothing. No action is needed. |
| `LANE_OFF` | The code lane is not turned on for this factory mode, so this run did nothing. Ask a maintainer to turn it on, then add the label again. |
| `PAUSED` | The factory is paused, so this run did nothing. Wait until it is resumed, then add the label again. |
| `RERUN` | This run is a re-run of an earlier attempt, so it did nothing. Add the label again to start a new build. |
| `NOT_APPROVED` | The label was not added by an approver, so this run did nothing. Ask an approver to add the label. |
| `NOT_OPTED_IN` | This issue is not opted in to automated builds. Opt it in, then add the label again. |
| `ISSUE_CLOSED` | The issue is closed, so no build was started. Reopen the issue, then add the label again. |
| `FORM_INCOMPLETE` | The issue does not use a complete packet, bug or chore form, so no build was started. Use one of those three forms and fill in every required section, then add the label again. |
| `ISSUE_NOT_READY` | The issue is marked as not ready, so no run was started. Settle that and remove the label, then add the factory label again. |
| `DEPENDENCY_OPEN` | The issue depends on another issue that is still open, so no run was started. Finish that one first, then add the factory label again. |
| `PLAN_MISSING` | There is no finished plan to build from, so no run was started. Add factory:plan, read the plan, then add factory:build again. |
| `PLAN_CHANGED` | The issue or the plan changed around the time of the label, so no run was started. Read the newest plan, or add factory:plan again if the issue changed, then add factory:build again. |
| `PLAN_OLD` | The plan is too old to build from, so no run was started. Add factory:plan again, read the new plan, then add factory:build again. |
| `PLAN_TOO_BIG` | The plan is bigger than one build may be, so no run was started. Split the issue into smaller ones and plan each. |
| `EDITED_AFTER_LABEL` | The issue changed after the label was added. Read it again, then remove and re-add `factory:build`. |
| `ALREADY_RUNNING` | A build for this issue is already running. Wait for it to finish, then add the label again. |
| `RUN_UNREADABLE` | The saved state of an earlier build could not be read, so this build stopped. Remove and re-add `factory:build` to start again. |
| `BUSY` | Another build is using the code lane, so this one did not start. Wait for it to finish, then add the label again. |
| `MODEL_FAILED` | A model run did not finish, so the build stopped. Add the label again to retry. |
| `MODEL_BLOCKED` | The coding model could not make the change, so the build stopped. Make the issue clearer or smaller, then add the label again. |
| `BAD_RESULT` | A model run returned a result the factory could not read, so the build stopped. Add the label again to retry. |
| `BAD_HANDOFF` | A build step handed over data the next step could not read, so the build stopped. Add the label again to retry. |
| `PROTECTED_PATH` | The change touches a protected path, so nothing was pushed. Narrow the issue so it does not need protected files, then add the label again. |
| `BAD_PATH` | The change uses a file path the factory does not allow, so nothing was pushed. Rename the path in the issue, then add the label again. |
| `FILE_MODE` | The change adds a symlink, a submodule or an executable file, or changes the type or mode of a file, which the factory does not allow, so nothing was pushed. Leave those changes out of the issue, then add the label again. |
| `BINARY_FILE` | The change adds or edits a binary file, which the factory does not allow, so nothing was pushed. Leave binary files out of the issue, then add the label again. |
| `TOO_LARGE` | The change is larger than the factory limit, so nothing was pushed. Split the issue into smaller parts, then add the label again. |
| `EMPTY_CHANGE` | The coding model made no change, so there was nothing to push. Make the request more specific, then add the label again. |
| `PATCH_FAILED` | The change could not be applied to the branch, so nothing was pushed. Add the label again to rebuild from the current code. |
| `TREE_MISMATCH` | The tree GitHub built did not match the one the factory checked, so nothing was pushed. Add the label again to rebuild. |
| `BRANCH_MOVED` | The factory branch or pull request for this issue is not what the build expected, so nothing was pushed. Close any extra factory pull request for this issue, then add the label again. |
| `ISSUE_CHANGED` | The issue changed while the build ran, so nothing was pushed. Read it again, then remove and re-add `factory:build`. |
| `CI_TIMEOUT` | The checks did not finish within the wait limit. Look at the checks on the pull request, then add the label again if needed. |
| `CI_NOT_FULL` | The checks ran but not the full set, so the result is not trusted. Re-run the checks on the pull request, then add the label again if needed. |
| `ROUNDS_EXHAUSTED` | The build used all its fix rounds and the review or the checks still do not pass. Read the review and check notes, then finish the change by hand. |
| `RUN_DIED` | The build stopped unexpectedly before it finished. Add the label again to start a new build. |

## Limits

These come from [lane.json](../../factory/cimmeria/code/lane.json), so changing one is a reviewed diff.

| Limit | Value |
|---|---|
| Builds at a time | 1 |
| Fix rounds after the first build | 2 |
| Files changed | No limit (suspended 2026-12-23; R4-C7 open) |
| Lines changed (added plus deleted) | No limit (suspended 2026-12-23; R4-C7 open) |
| Patch size | 20 MiB |
| Wait for CI | 60 minutes |
| Implementer | `rust-implementer`, Sonnet, high effort, 120 turns |
| Reviewer | `change-reviewer`, Sonnet, medium effort, 120 turns |
| Accepted forms | `packet`, `bug`, `chore` |
| Oldest plan a first build takes | 14 days |

The workflows also cap each job: 120 minutes for the coder, 60 for the reviewer and 75 for the CI wait job. That job asks GitHub every 2 minutes, and at minute 3, the first time it accepts a result (D-R4-38). When GitHub limits its requests it waits as long as GitHub says. Only the first attempt of a run does anything, so "Re-run jobs" never rebuilds.

## Turning it off

Fastest first:

1. Set the repository variable `FACTORY_CODE` to `off`. No new run starts, and a running build writes nothing more: no push, no pull request, no comment. A model that is already running carries on until it ends or you cancel the run. Triage keeps working.
2. Cancel the run in GitHub.
3. Comment `/factory pause`. This stops builds and triage. A running build writes nothing more.
4. Close the pull request and delete its `factory/` branch.
5. Correct the status comment by hand if it still says "writing the change". The sweep does not run while the lane is off.
6. Suspend the push App's installation.
7. Revert the pull request that turned the lane on.

A change that already merged is reverted like any other, with a revert pull request through the queue. To start again, fix the cause, rerun the phase A probe that covers it, then set `FACTORY_CODE` to `on`. The full procedure is in [UAT § Rollback](../analysis/factory-r4/worknotes/uat.md#rollback).
