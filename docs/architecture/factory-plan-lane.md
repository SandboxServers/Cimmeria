# The factory planning lane

> **Type:** Explanation (with reference tables) · **Audience:** approvers, and contributors who have never seen the factory · **Updated:** 2026-12-22
> **Companions:** [factory-code-lane.md](factory-code-lane.md) (the build that follows), [factory.md](factory.md) (the factory as a whole), [factory-issue-forms.md](factory-issue-forms.md), [the R4 ledger](../analysis/factory-r4/README.md)

## What it is for

Before the factory writes any code, you read what it is going to do. You label an issue, three models research it, write its acceptance criteria and plan the change, and each posts its result as a comment. If the plan is right, you add `factory:build` and the [code lane](factory-code-lane.md) builds that plan. If it is wrong, you fix the issue and plan again, before any code exists.

The planning lane is **off until the owner sets the repository variable `FACTORY_CODE` to `on`**, and **it has planned no issue**. It is tested offline, with a fake GitHub and no model, and its [`plan` probe](../analysis/factory-r4/worknotes/r4-20-probes.md) passed on GitHub on 2026-12-22. It needs `plan.enabled: true` in [lane.json](../../factory/cimmeria/code/lane.json) (it is `true` since R4-21), the repository variable `FACTORY_CODE` set to `on`, `FACTORY_MODE=triage`, and a factory that is not paused. The planning switch is separate from the code lane's `enabled`, so planning can be tried before coding is.

## How to use it

1. **Write the issue with a work form.** Use the **Packet**, **Bug report** or **Chore** form and fill in every required section, including the acceptance criteria.
2. **Opt it in.** An approver (a repository role of admin, maintain or write) adds `factory:opt-in`.
3. **Add `factory:plan`.** An approver does this. The run is named `factory plan #<issue number>` under Actions. One status comment says which step it is on.
4. **Read the three comments**, in order:
   - **Research:** what was found, with the file behind each finding, what no file backs, the files and docs involved, risks and questions.
   - **Acceptance criteria:** your criteria as `AC1`, `AC2` and so on, any the model added (marked as added), how to check each one, what is out of scope and the risk level.
   - **Plan:** the approach, the parts with their files, steps and tests, how to check the result, the docs, and the estimate in files and lines.
5. **If something is wrong,** change the issue, then remove and re-add `factory:plan`. A new run posts new comments, and only the newest run counts.
6. **If it is right,** add `factory:build`. This approves the plan.

A model that has a question stops the run. Answer it in the issue text or in a comment (only approvers' comments are read), then remove and re-add `factory:plan`. There is no file or line limit: no plan is marked too big, and the build does not refuse one for its size. A plan that was marked too big before the caps were suspended is still refused: remove and re-add `factory:plan`. 2026-12-23 owner: file and line caps suspended to measure real change sizes; R4-C7 open.

Removing `factory:plan` does not stop a run that has started.

## What `factory:build` approves

It approves **the exact plan**, identified by a hash. The label carries no hash itself. The build reads the research, criteria and plan back from the bot's own comments, checks that they belong to one planning run and chain to each other by hash, and writes the plan's short hash into the pull request and each round comment (the status comment shows it only while the first round runs).

The approval does not survive these:

| What happened | The build says |
|---|---|
| The issue's title or body changed after the plan | `PLAN_CHANGED`, or `EDITED_AFTER_LABEL` when the edit came after the label |
| Someone edited one of the three plan comments | `PLAN_MISSING` |
| The plan was posted at or after the label | `PLAN_CHANGED` |
| A newer planning run exists and is unfinished or stopped | `PLAN_MISSING` |
| The plan is more than 14 days old | `PLAN_OLD` (not checked when the build continues earlier factory work) |

The hash covers the issue's title and body, **not comments**. A comment added after the plan does not cancel it, and the coder still reads approvers' comments. The sentences for these codes are in the [code lane's stop table](factory-code-lane.md#stop-codes). These checks are made when the build starts, and an edit to a plan comment after that does not stop the run. Before each push, the run checks again that the issue is open and its title and body are unchanged; if not, it stops with `ISSUE_CHANGED` and pushes nothing more.

## Who reads, writes and posts what

A model job holds the model token and no App key. A posting job holds the first App's key and no model token. It checks the model's output again before it posts anything.

| Job | Reads | Writes (run artifacts) | Posts on the issue |
|---|---|---|---|
| `admit` | The issue, its labels and events, approvers' comments, the triage comment | `intake.json` | The status comment, or a refusal |
| `research` (model, read only) | `intake.json`, the repository | `research.model.json`, `run.json` | Nothing |
| `post_research` | `intake.json`, the model output, the live issue, the repository | `research.json` | The research |
| `refine` (model, read only) | `intake.json`, `research.json`, the repository | `refine.model.json`, `run.json` | Nothing |
| `post_refine` | The same, and the live issue | `refine.json` | The numbered criteria |
| `plan` (model, read only) | `intake.json`, `research.json`, `refine.json`, the repository | `plan.model.json`, `run.json` | Nothing |
| `post_plan` | The same, and the live issue | `plan.json` | The plan, and a link to it in the status comment |

The jobs are in [factory-plan.yml](../../.github/workflows/factory-plan.yml). Admissions take turns. A planning run or a build that is still running on the same issue blocks a new planning run. There is no limit on how many issues are planned at once.

## The record and its hash

Each stage comment holds a readable part and the whole record as JSON in a folded block. The record names its stage, issue, run, the commit it read, a hash of the issue's title and body, the hashes of the records it was made from, and its verdict (`go` or `stop`). Its own hash is SHA-256 over the JSON with sorted keys. A reader accepts a comment only when the bot wrote it, nobody edited it, and the record renders to exactly the same text. The code is in [record.mjs](../../factory/cimmeria/plan/record.mjs).

## Stop codes

A run refused at the start gets a plain comment with the sentence below. It replaces the lane's last refusal comment, so an issue shows only the newest one. A run that stops later changes its status comment to "stopped" with the sentence, sometimes with a short quoted detail. Five codes are silent at the start and are not in the table: `LANE_DISABLED`, `LANE_OFF`, `PAUSED`, `RERUN` and `NOT_APPROVED`. If the factory is paused or the lane is switched off while a run is going, the run posts nothing more. A model stage that is already running, or already due, may still run; its result is not posted and no stage follows it. The status comment stays on "working on" until the sweep corrects it. All codes live in [stops.mjs](../../factory/cimmeria/plan/stops.mjs), and a test fails if this table differs from them.

| Code | Sentence |
|---|---|
| `NOT_OPTED_IN` | This issue is not opted in to automated planning. Opt it in, then add `factory:plan` again. |
| `ISSUE_CLOSED` | The issue is closed, so no planning was started. Reopen the issue, then add `factory:plan` again. |
| `ISSUE_NOT_READY` | The issue is marked as not ready, so no planning was started. Settle that and remove the label, then add `factory:plan` again. |
| `FORM_INCOMPLETE` | The issue does not use a complete packet, bug or chore form, so no planning was started. Use one of those three forms and fill in every required section, then add `factory:plan` again. |
| `DEPENDENCY_OPEN` | An issue this one depends on is still open, so no planning was started. Close that issue or remove the dependency, then add `factory:plan` again. |
| `EDITED_AFTER_LABEL` | The issue changed after the label was added. Read it again, then remove and re-add `factory:plan`. |
| `ALREADY_RUNNING` | A planning run or a build for this issue is already running. Wait for it to finish, then add `factory:plan` again. |
| `RUN_UNREADABLE` | The saved state of an earlier planning run or build could not be read, so this planning stopped. Remove and re-add `factory:plan` to start again. |
| `MODEL_FAILED` | A model run did not finish, so planning stopped. Add `factory:plan` again to retry. |
| `BAD_RESULT` | A model run returned a result the factory could not read, so planning stopped. Add `factory:plan` again to retry. |
| `BAD_HANDOFF` | A planning step handed over data the next step could not read, so planning stopped. Add `factory:plan` again to retry. |
| `ISSUE_CHANGED` | The issue changed while planning ran, so planning stopped and nothing more was posted. Read it again, then remove and re-add `factory:plan`. |
| `PLAN_INVALID` | The plan did not cover the issue correctly, so it was not posted. Add factory:plan again to retry. |
| `PLAN_QUESTIONS` | Planning stopped because a person must answer a question first. Answer in the issue text or a comment, then add factory:plan again. |
| `RUN_DIED` | Planning stopped unexpectedly before it finished. Add `factory:plan` again to start a new planning run. |

A run that dies without writing its stop keeps a "working on" comment until the [sweep](../../.github/workflows/factory-code-sweep.yml) marks it `RUN_DIED`. The sweep looks only at open issues that still have `factory:plan`, and does nothing while `FACTORY_CODE` is not `on` or planning is switched off. It also changes nothing while the factory is paused.

## What planning cannot do

- **It is read only.** The planning models can read and search the repository, and nothing else. They run no code and no tests.
- **It does not split an issue.** When a change is too big for one build, you split it.
- **It is not proof that the plan is right.** The checks confirm that named files exist, that every criterion is in a part and that no protected file is named. They cannot tell whether the approach works. Read it.
- **It is not proven on a real issue.** Only the `plan` probe has run on GitHub, on a fixture issue ([results](../analysis/factory-r4/worknotes/r4-20-probes.md)), so model quality, run times and cost on real issues are unknown.
