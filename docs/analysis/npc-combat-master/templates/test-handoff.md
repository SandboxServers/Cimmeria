# NPC combat master: gameplay test-handoff template

| | |
|---|---|
| Type | Reference (a template, with the one rule set for ids and results) |
| Audience | The orchestrator and `ops` who fill it in; the tester (Lomiada or a delegate) who runs it |
| Last updated | 2026-12-01 (NM-Q01) |
| Companions | [registry/test-readiness.md](../registry/test-readiness.md) (the queue this template draws from), [directive-final-disposition.md § 3](../directive-final-disposition.md#3-section-by-section-disposition-its--3-23) (why it exists), [provenance/uat-2026-12-01.md](../provenance/uat-2026-12-01.md) (the model for deployment evidence), [addendum-4-disposition.md § 5](../addendum-4-disposition.md#5-reopen-and-follow-up-list) (the reopen mechanism), [work-packets-ad4c.md § Contract C17](../work-packets-ad4c.md#contract-c17-the-ten-verification-stages-her--20) (the stages a PASS fills) |

Copy this file to `batches/TB-<yyyymmdd>-<n>.md` when a batch is handed off. Fill every field, or write `none`, `unknown` or `unconfirmed`. Never leave a field blank, and never write a value you did not read from evidence.

A batch is a meaningful group of related work (see the definition in [registry/test-readiness.md](../registry/test-readiness.md#what-a-batch-is)). Nothing is handed to a tester because a PR merged. Ids and results are defined once, in § 5.

## 1. Batch header

| Field | Value |
|---|---|
| Batch id | `TB-<yyyymmdd>-<n>` |
| Date | `<yyyy-mm-dd>` |
| Server release tag | `<tag>` |
| Confirmed running server commit | `<sha>`, read from the colo by `ops` on `<date, time, clock>` (evidence: `provenance/<file>`) |
| Database revision | `<release tag the colo rebuilt from>` (the colo rebuilds its database from seeds on each deploy) |
| Client build | `<build>` |
| Required client patch ids | `<ids, or none>` |
| Manifest version | `<version, or "no version key">` |
| Included PRs and fixes | `<#n: one line each, with the RQ id>` |
| Players needed | `<count and roles>` |
| Equipment | `<weapons, level, character setup>` |
| Recording instructions | `<what to record, where to attach it, whether voice is wanted>` |

## 2. Release check

Tick a box only with its evidence beside it: a PR link, a `gh run` id, an `ops` colo-check file under `provenance/`, or a lab result file. A box with no evidence stays empty.

- [ ] 1. Identify the batch (RQ ids from the queue, one definition-matching reason). Evidence: the `RQ-` list.
- [ ] 2. Summarize the player-visible changes, in gameplay words. Evidence: this file § 1 "Included PRs and fixes".
- [ ] 3. List the exact PRs and commits. Evidence: `gh pr view <n> --json mergeCommit` for each.
- [ ] 4. List the remaining merge requirements (open PRs, reviews, queue position). Evidence: `gh pr list` output.
- [ ] 5. List the database and client-package requirements (seed files, patch ids, manifest entries). Evidence: `gh pr view <n> --json files`.
- [ ] 6. Confirm the automated checks. Evidence: the `gh run` id of the green run on the merge commit.
- [ ] 7. Confirm offline package validation for every client package in the batch. Evidence: the patcher report or `none: no package`.
- [ ] 8. Obtain the lab, client-patch and deployment approvals (the user's yes for each; the owner signature for a patch). Evidence: the owner's message or decision row.
- [ ] 9. Complete the merges. Evidence: the merge commits on `main`.
- [ ] 10. Build the test release. Evidence: the release tag and its workflow run id.
- [ ] 11. Deploy to the designated test server by the established process. Evidence: the `ops` deploy record. The rollback is named before this step (below).
- [ ] 12. Confirm the running server version. Evidence: an `ops` colo-check file under `provenance/` naming the running commit.
- [ ] 13. Confirm the active database revision. Evidence: the same file, the rebuild line.
- [ ] 14. Confirm the client build and the patch manifest. Evidence: the manifest read, with its keys.
- [ ] 15. Confirm availability and a basic smoke test (log in, enter world 1300, one `.gotolocation` stop). Evidence: the smoke-test note.
- [ ] 16. Write the test instructions (the case blocks below). Evidence: this file.

Rollback, named before step 11: previous release tag `<tag>`; database rebuilt from that tag; patch manifest restored to `<version>`.

Published is not deployed. Deployed is not tested. Never bypass an owner signature or the patch-manifest approval. Deploy only to the designated test server. Name the rollback (the previous release tag and the database rebuild from it) before step 11. Never deploy an incomplete or incompatible batch only because its PRs are merged.

## 3. Test order

| Order | Case id | NPC or area | Why this position |
|---|---|---|---|
| 1 | `TC-<subject>-<nnn>` | `<name, template id>` | `<for example: shared foundation first>` |

## 4. Case blocks

One block per case, in the order of § 3. Copy the block below.

### TC-`<subject>`-`<nnn>` `<short title>`

- **NPC and template id:** `<name, id>`
- **Location:** `<world, spawn id>`; teleport `<verified command>` (taken from [docs/content/debug-area.md § Combat test route](../../../content/debug-area.md#combat-test-route) or the spawn registry, never typed from memory)
- **What to do:**
  1. `<action>`
- **What to observe:**
  - `<one expected result per bullet>`
- **What makes it differ from other roles:** `<the NPC's role difference, its § 6.4>`
- **Dependencies:** `<packet ids>`. A change to any of them invalidates an earlier PASS.
- **C17 stage a PASS fills:** `<stage 9 (lab or recording)>`; stage 10 only with the tester's own acceptance.
- **Result:** `<PASS | FAIL | PARTIAL | NOT TESTED | NOT APPLICABLE | BLOCKED>`
- **Notes:** `<free text>`

## 5. Result vocabulary and id rules

This section is the only place these are defined. The queue, the checkpoints and every handoff link here.

**Ids.** A batch is `TB-<yyyymmdd>-<n>` (date of handoff, `<n>` from 1 within that day). A case is `TC-<subject>-<nnn>`. The subject is `T<template id>` for one NPC (for example `T76` for ScavDog), or one shared area: `TURN`, `AGGRO`, `SYNC`, `SOUND`, `COVER`, `OWN`, `MUSIC`, `REG`. **Ids are never reused**, not after a case is dropped, merged or re-run.

**Results.** Exactly one per case:

| Result | Meaning |
|---|---|
| PASS | Every "what to observe" bullet held. |
| FAIL | At least one bullet did not hold. |
| PARTIAL | Some bullets held, some did not, or the tester could not finish. |
| NOT TESTED | The tester did not run it. |
| NOT APPLICABLE | The case does not apply to this build or setup (name why). |
| BLOCKED | Something outside the case stopped it (name what). |

PARTIAL is not a pass. A PASS stands until a listed dependency changes. A FAIL or PARTIAL reopens the item: the same mechanism as [addendum-4-disposition.md § 5](../addendum-4-disposition.md#5-reopen-and-follow-up-list) (contract C17 rule 4: the row stays open whatever stages 1-8 say, and its issue becomes an NM-G05 cut).

## 6. Known incomplete features

List every feature in the batch that is known not to work yet, so a tester does not file it as a new bug. One line each with the packet or limitation id. `none` is a valid entry.

## 7. Regression cases

Case ids from earlier batches that this batch must not break. One line each: `TC-...-...` and the batch it passed in. `none` is a valid entry. A batch that includes a shared-system change (turning, aim gate, scheduling, presentation loader, a shared client patch) lists here every earlier case whose dependencies it changes; those cases are rerun in this batch and their earlier PASS no longer stands.

## 8. Example case

**EXAMPLE, not a request.** It shows the level of detail only. `npc/scavdog-76.md` does not exist yet, so the example is built from [addendum-4-disposition.md](../addendum-4-disposition.md) (row 2.3 of its § 2) and the Debug Area spawn registry. The ids `TB-` and `TC-T76-001` are not issued.

### TC-T76-001 ScavDog one-shot attack animation (EXAMPLE, not a request)

- **NPC and template id:** ScavDog, template 76 (spawn 14302, `DebugArea_Ref_ScavDog`)
- **Location:** world 1300, Debug Area; teleport `.gotolocation DebugArea 70 9.56 -920` (stop 5 of the combat test route)
- **What to do:**
  1. Teleport to stop 5. Clear any dialog.
  2. Stand 4 to 6 m from the ScavDog and wait for it to attack you.
  3. Let it fight you for one full exchange, then step sideways once so it must turn.
- **What to observe:**
  - The ScavDog plays an attack animation when its bite lands (the one-shot on event set 1624, sequence 3134), not only the run cycle.
  - It does not slide while rotating (the stepped turn from the turn-rate packets).
  - The target frame shows its portrait and health.
- **What makes it differ from other roles:** a melee creature with no `CachedNodeNames` of its own, so its one-shot depends on a server route, not on the body's own animation nodes.
- **Dependencies:** NM-C14a (rows merged in PR #2132), NM-B01, NM-B02 (turn rate). A change to any of them invalidates an earlier PASS.
- **C17 stage a PASS fills:** stage 9 (lab or the tester's recording); stage 10 only with the tester's own acceptance.
- **Result:** NOT TESTED (an example is never graded)
- **Notes:** The ScavDog rows are not deployed as of the last provenance file; this case could not be issued until release-check steps 12 and 13 name a commit that contains #2132.
