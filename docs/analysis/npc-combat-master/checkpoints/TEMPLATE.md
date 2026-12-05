# NPC combat master: 24-hour checkpoint (TEMPLATE)

| | |
|---|---|
| Type | Reference (a template; the filled copy is a dated record, not a plan) |
| Audience | The owner and any reviewer who must see from the repository alone what changed in the last 24 hours |
| Last updated | 2026-12-05 (addendum 5: evidence identity and missing checkpoints) |
| Companions | [../registry/test-readiness.md](../registry/test-readiness.md) (the queue), [../directive-final-disposition.md § 3](../directive-final-disposition.md#3-section-by-section-disposition-its--3-23) (why checkpoints exist; D-NM42), [../README.md](../README.md) (the ledger), [../owner-decisions.md](../owner-decisions.md), [../templates/test-handoff.md](../templates/test-handoff.md) |

Copy this file to `checkpoints/<yyyy-mm-dd>.md` once per run (about every 24 hours) and fill every section, or write `none in window`. Replace each `<...>`. Never write a value you did not read from git, `gh`, a ledger file or a `provenance/` file; write `unknown` or `unconfirmed` instead. A checkpoint is a record, not a plan: add no test plans and no packets.

Remove this paragraph from the copy. Replace the title with `# NPC combat master: checkpoint <yyyy-mm-dd>` and fill the metadata table (window start and end in UTC, `origin/main` commit read, commands used).

## Evidence identity

Fill once per record, from the files named; `unknown` where a field cannot be read. Addendum 5 § 4: a result with no identity is not evidence.

| Field | Value |
|---|---|
| `origin/main` commit read | `<sha>` |
| Server build and release tag under test | `<sha or tag>` or `none in window` |
| Client build (the `SGW.exe` version and the patch manifest id) | `<value>` or `not recorded` |
| Client patches loaded, each with its lab-load file | `<id: lab/...>` or `none` |
| Lab sessions in the window, each with its results file and C19 fields | `<lab/...>` or `none in window` |
| Client log bytes per lab bundle (0 bytes in the instance profile Logs is a defect, NM-V09; Launch.log alone is near-empty by design) | `<n>` or `none in window` |
| "Queued to base" vs "received by the client" | stated per row; queued is never receipt |

## Missing checkpoints

If the previous checkpoint is more than 24 hours older than this window's start, list each missing date as `missing: <yyyy-mm-dd>`. Never backdate a record and never fill a missing day from memory (addendum 5 § 10: the 2026-12-02 checkpoint is absent).

## C17 stage counts

Open every record with the per-NPC C17 stage counts from `registry/npc-completion.md`. If that file is not merged, write exactly: "The C17 matrix (NM-M02) is not merged yet; no completion figure is given." Then write exactly: "Packets are ledger work; the C17 matrix is the gameplay measure." Never derive a completion percentage from packet counts.

## 1. Changes in the window

What changed in the repository in the 24 hours, one line each, grouped by what a player or the server does differently versus documentation only.

## 2. Merged commits

`git log --since=<window start> origin/main --oneline`, pasted, newest first, with the PR number.

## 3. Open PRs

`gh pr list --search "npc-combat-master in:head"`: number, title, what it waits for. `none in window` if the list is empty.

## 4. Packets that changed status

Diff the ledger README packet table between the window's first and last README commit. Name each row and its old and new status; give counts by status at both ends. If the README was not refreshed, say so.

## 5. New original evidence

New or changed files under `re/`, `registry/`, `npc/`, `provenance/`, with each file's C2 label (ORIGINAL CLIENT VERIFIED, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and the word `read` or `not read` for whether you opened it.

## 6. Changed assumptions

Any statement the ledger previously made that a merge, a decision or a finding in the window changed, and the file that now says so.

## 7. Regressions found

Issues labelled as regressions, ledger rows reopened (a Done row that moved back), and tester results that reopened an item (addendum-4 § 5).

## 8. Implementations that passed automated tests

Each one marked `TEST ONLY / NOT TESTED LIVE`, with the test names or the PR. Passing tests is not a gameplay result.

## 9. NPCs that advanced a C17 stage

From `registry/npc-completion.md`: NPC, template id, old stage, new stage, evidence. If the matrix is not merged: "The C17 matrix (NM-M02) is not merged yet; no completion figure is given."

## 10. Unresolved issues

Open `UNRESOLVED` findings, `BlockedEvidence` rows and known limitations that still stand, with the file that holds each.

## 11. Batches approaching readiness

From `registry/test-readiness.md`: each proposed batch (`PB-n`), its state and what it still misses. A batch is `batch-ready` only with every field known and deployment confirmed in a `provenance/` file.

## 12. Owner decisions needed

Summary rows in `owner-decisions.md` whose status is still open, with the gate that raised each.

## 13. Is gameplay testing worthwhile now

Answer in one or two sentences from section 11. When no batch in the queue is `batch-ready`, this section is exactly: "No meaningful new gameplay test batch is ready yet. Development is continuing." and nothing else. When one is, name it and point at the handoff made from the template.
