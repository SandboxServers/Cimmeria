# Triage Labels

> **Last updated**: 2026-12-21
> **Audience**: Agent skills that triage, and the maintainers who label
> **Type**: Reference

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker, and says what each one means here.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

The decision form applies `ready-for-human`. A label that does not exist yet is created the first time a maintainer's `/triage` run applies it. Only a maintainer should apply `ready-for-agent`. An agent that thinks an issue qualifies does not label it: it comments with the missing pieces filled in (evidence, acceptance criteria, test type, doc rows) and leaves the label to the maintainer. If a label it needs does not exist yet, it says so in the comment and moves on.

**Autonomous kickoff:** unattended agents following [autonomous-agent-kickoff.md](../guides/autonomous-agent-kickoff.md) may pick work **only** from issues that already carry `ready-for-agent`. The `/triage` skill is how maintainers promote an issue from `needs-triage` (or unlabeled) into that queue. `ready-for-agent` is the queue for unattended agents a person starts. The factory does not read it: an approver starts the factory with `factory:opt-in`.

## What `ready-for-agent` means here

An issue is `ready-for-agent` only when all of these hold. If any is missing, it is `needs-triage` or `ready-for-human`.

- **The premise is reconciled with the docs.** Any claim that a constant, index, or wire layout is wrong has been checked against [`docs/protocol/`](../protocol/) and the RE findings, per "When sources disagree" in [`domain.md`](domain.md). An unverified claim is the most expensive kind of ticket to hand an agent.
- **Acceptance criteria are observable.** A reviewer can tell from a test or a byte string whether it is done.
- **The test type is named**, using the picker in [`TESTING.md`](../../TESTING.md).
- **The doc-update map rows are named**, from [doc-update-map.md](doc-update-map.md).
- **Nothing in it needs tools an unattended agent does not have.** See the next section.

The ticket body should follow the contract in [`issue-tracker.md`](issue-tracker.md).

## What is always `ready-for-human`

- Anything that needs new reverse engineering: Ghidra, x64dbg, or a live `SGW.exe` client session.
- Anything whose acceptance test is in-game UAT (animations, UI feedback, "does the window open").
- Anything that touches the colo deployment, release workflow, secrets, or Discord webhooks.
- Anything that changes wire encryption, adds an opcode, or otherwise needs a client patch.
- Architecture decisions. Write the proposal, let a human decide.

## Label families

| Family | Labels | Who sets them |
|---|---|---|
| Triage role | `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` | Maintainers, through `/triage`. The decision form sets `ready-for-human` |
| Factory start | `factory:opt-in` | An approver, by hand, after reading the issue. Editing the issue voids it |
| Factory result | `kind:bug`, `kind:systems`, `kind:chore`, `needs-spec`, `needs-plan`, `spec:ready`, `spec:approved` | The factory or a maintainer, except `spec:approved`: only a person adds it, never an agent or a bot. The bug, docs and chore forms set their `kind:` label |
| Lab | `needs-lab-slot` | Nobody yet. The label exists, but nothing adds it and nothing reads it |
| Intake | `intake:untrusted` | A maintainer, by hand, to hold a packet. No form applies it, and only a maintainer removes it |
| Campaign ledger | `status:*`, `archive`, `campaign:<slug>` | Maintainers. `status:writing` is no longer applied by a form |

[`.github/labels.toml`](../../.github/labels.toml) holds the names and colours of the factory result, lab, intake, `status:*` and `archive` labels; the triage role labels and `factory:opt-in` are not listed there. What each form applies is in [factory-issue-forms.md](../architecture/factory-issue-forms.md#the-forms).

## Category labels

These existing labels describe what an issue is about and sit alongside the triage role: `bug`, `enhancement`, `documentation`, `security`. `duplicate` and `invalid` are closing reasons, applied by a maintainer when closing. `good first issue` and `help wanted` are for human newcomers and do not imply `ready-for-agent`. `question` marks a research issue (its form applies it) and is not a substitute for `needs-info`.

`/wayfinder` adds its own `wayfinder:map` and `wayfinder:<type>` labels as described in [`issue-tracker.md`](issue-tracker.md).

## PR labels that start workflows

`full-ci`, `coverage` and `senpai` go on pull requests, not issues, and each one starts a CI job ([pre-pr-checks.md § CI checks](pre-pr-checks.md#ci-checks)). `senpai` asks [senpai-review.yml](../../.github/workflows/senpai-review.yml) for one in-character Claude review, which costs API money from a fixed budget; the workflow removes the label when it ends. Agents don't add `senpai` unless a human asks for the review.
