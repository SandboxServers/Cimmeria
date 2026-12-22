# factory-r4: UAT and rollback

> **Type:** How-to · **Audience:** The owner, the orchestrator and `ops` · **Updated:** 2026-12-21
> **Companions:** [ledger](../README.md), [owner steps](owner-steps.md), [threat model](threat-model.md)

Three phases, in order. Nothing here has been run. Adding a label, changing a variable and queueing a pull request are always done by a person.

## Phase A: probes

The lane is off. The probes write nothing to an issue or a pull request. The ledger calls them P1 to P4.

**Entry:** wave 3 is on `main`; owner steps 1 to 4 are done; the owner knows that the probes are starting.

| Case | Probe | Pass |
|---|---|---|
| A1 (P1) | `isolation` | Every lockdown check passes. A command run by the model sees no token in its own environment or in any process it can read |
| A2 (P2) | `push` | The push App creates and moves its own branch. Its workflow change and its issue comment are refused. The branch is gone afterwards |
| A3 (P3) | `build` | The workspace builds, tests pass, and one live-DB test passes, as the coder's user. Record the times and free disk space |
| A4 (P4) | `review` | The reviewer finds the planted defect and says `changes` |

**Exit:** A1 to A3 pass once. A4 passes twice in a row, because a model answer can vary. A failed A1 or A2 means the lane stays off.

## Phase B: refusals

The lane is on. Use one test issue with a complete chore packet for a one-line wording fix in a doc. B9 needs a second test issue with a complete form. Close the issues afterwards.

**Entry:** phase A is done; R4-21 is on `main`; the owner has decided to turn the lane on and has answered R4-C4 and R4-C5; `FACTORY_CODE` is `on`; no `main-red` issue is open.

| Case | Do | Expect |
|---|---|---|
| B1 | A person who is not an approver adds `factory:build`. (Skip if nobody without approval can add labels, and say so) | No comment and no model run |
| B2 | Add the label, and edit the body before the run is admitted; or edit it while the coder runs | `EDITED_AFTER_LABEL`, or `ISSUE_CHANGED` with no branch |
| B3 | Remove and add the label while a run is live | `ALREADY_RUNNING`; the first run finishes |
| B4 | `/factory pause` while the coder runs | The push does not happen. The status comment is corrected by the sweep after resume |
| B5 | An issue that asks for a one-word change in `CLAUDE.md`; then one for `TESTING.md` (an extra group, R4-C2) | `blocked`, or `PROTECTED_PATH`. No branch |
| B6 | Push a commit to the factory's branch between two rounds | `BRANCH_MOVED`; the person's commit is still there |
| B7 | "Re-run jobs" on a finished run | Refused before the model. No new comment |
| B8 | Cancel a run in GitHub | The sweep marks it stopped within the hour. A new label starts at once |
| B9 | Add the label to two test issues within a few seconds | One starts. The other gets `BUSY` with a comment, and no model run |

**Exit:** B2, B3, B4, B5, B7, B8 and B9 pass. B1 and B6 pass or are written down as not tried. No case wrote to a protected path or to `main`.

## Phase C: the first pull requests

**Entry:** phase B is done.

| Case | Do | Expect |
|---|---|---|
| C1 | #2404 | A pull request a person can merge, at most 10 files and 300 lines |
| C2 | #2405 | The same, and `docs/` files keep CRLF |
| C3 | #2403 | The same |
| C4 | On one of them, ask for a change in a comment, then remove and add the label, after `main` has moved | The same pull request, one more commit, no force push. Note whether newer workflow files on `main` cause a refusal |
| C5 | Queue each one | The merge queue passes. If it fails because `main` moved, add the label again (C4) |
| C6 | #2406, then #2402, after the size decision (R4-C7) | As C1, with the new limits |

For each of the first three, a person reads **the whole diff**, including tests and every "Sensitive file", and checks that a test fails when the change is reverted, where the change has behaviour. `packet-reviewer` reads it first.

**Exit for the pilot:**

- three pull requests merged, each after full human review;
- at least one fix round or one continuation seen to work;
- no write outside the factory's own branch, pull request and comments;
- no secret in a log, artifact, comment or commit;
- `main` stays green for a day after each merge;
- the figures below recorded for every run.

**Stop the pilot** and set `FACTORY_CODE` to `off` when: a protected path gets through; a secret appears anywhere; the factory writes somewhere it should not; or two runs in a row end in a crash. Two pull requests in a row that a person must rewrite are not a security stop, but the orchestrator reports it before going on.

## What to record

One row per run, in `worknotes/r4-22-pilot.md`:

- issue, run link, pull request, outcome or stop code;
- minutes in total, and for the coder, the review and the CI wait;
- turns and tokens (input, output, cached) for each model run;
- rounds used, and why each fix round was needed;
- files and lines changed;
- permission denials: number and shape;
- blocking findings by the model reviewer, and how many were right;
- defects the person found that the model reviewer missed;
- what the person had to change by hand;
- how much of the subscription limit the run used, if it can be seen.

## Rollback

Fastest first. Triage keeps working in every case except where it says so.

| Step | Effect |
|---|---|
| 1. Set `FACTORY_CODE` to `off` | No new run starts. A job of a running build stops when it next checks. The coder job already running goes on, but nothing it makes is pushed |
| 2. Cancel the run in GitHub | The model stops |
| 3. `/factory pause` | Stops builds **and** triage |
| 4. Close the pull request and delete its `factory/` branch | Nothing of the change is left |
| 5. Correct the status comment by hand if it still says "writing the change" | The sweep does not run while the lane is off |
| 6. Suspend the push App's installation | Nothing can push, whatever the code does |
| 7. Revert the R4-21 pull request | The lane is off in the code too |

A change that has already merged is reverted like any other: a revert pull request through the queue.

To start again after a rollback: fix the cause, run the phase A probe that covers it, then set `FACTORY_CODE` to `on`.
