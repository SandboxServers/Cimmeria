# factory-replacement: sixth independent review (campaign PR review) ruling

> **Type:** Explanation · **Audience:** The orchestrator, the wave 8 packets, and whoever opens R1.5, R2, R3 or R4 · **Updated:** 2026-12-19
> **Companions:** [ledger](../README.md), [wave 8 packets](../packets-w8.md), [activation matrix](activation-matrix.md), [fifth review ruling](astra-review-5.md), [owner answers](owner-answers-2026-12-19.md)

## Summary of the review

The sixth review covers the campaign PR #2356 at `fr-main` `9acf85d48`. The orchestrator passed on its findings table and sections in a structured form; the source text was not saved. This file copies that relayed text section by section. Where the relay gave only the substance, this file gives the substance and does not claim to quote the review word for word.

**Verdict as relayed.** Merge after two targeted fixes (F01, F02). Activation is approved in stages, with revisions (F03 to F10 and the recommendations below).

**Astra's evidence.** On Windows, 1902 tests ran: 1810 pass, 0 fail, 92 skip. On WSL Linux, 1902 tests ran: 1828 pass, 0 fail, 74 skip. The manifest check passed. 452 files changed. The factory CI job looks appropriate.

## Findings as relayed

| # | Severity | Finding | Fix Astra asks for |
|---|---|---|---|
| F01 | High, blocks merge | The exported `cmdRun` and `pushBundle` (`factory/cli.mjs` lines 38 to 44) bypass the off switch. `enforceEntry` (`policy.mjs` 315 to 323) and `ghClient` (`shared.mjs` 29 to 44) guard only the CLI. With mode off and the pause set, an imported `cmdRun` launched Claude, and `pushBundle` verified, fetched and pushed (subprocesses intercepted). Cited: `run-gate.mjs` 12 to 15, `run.mjs` 304 to 325, `branch.mjs` 93 to 103. | Enforce the execution policy at the real model-spawn and git-push boundaries. Offline tests use injected fake executors; a real executor needs a valid execution authorization. Add regression tests for direct imports with mode off and the pause on. |
| F02 | High, blocks merge | The pre-model pause and approval gate checks claim ownership only when the mode is triage and the subject is an issue. A synthetic shadow or triage wake with a commit subject reached the Claude launch with no pause lookup and no approval check. | In shadow and triage, require an authorized role, an issue subject with a valid number, the current approval and generation, a valid receipt or claim, and a successful pause check. Unknown subject types and unknown agent and mode pairs fail closed. |
| F03 | Critical for self-hosted activation | D-FR21c (the round 3b wording, "any self-hosted runner") extends inference to the shared colo CI pool. The round 3 text excluded it. | Three trust levels. No inference credentials on the shared colo pool. A dedicated machine or VM with a separate service identity and a dedicated spend-limited key. An owner-approved lab SHA and network limits. No concurrent unrelated CI on a machine that holds a credential. Rotation, and tested revocation. Make the effective text unambiguous. |
| F04 | Critical for R4 | D-FR50 ("no MCP rule") conflicts with a role policy: triage, Diagnose, architect, reviewer and effects get no MCP; the implementer gets repo-dev tools only; the lab operator gets the approved lab tools. | Block unattended lab inference until this is settled. |
| F05 | High | The R3 safety prerequisites must land before R2 spends money. | Before the first paid turn: a fail-closed pause, a durable paid-dispatch reservation, credential and job separation, and owner-only approval. |
| F06 | High | The denylist pilot is under-specified. | An approved module scope per implementation. Classify executable and build changes. Reject binary, symlink, submodule and mode changes. Count additions plus deletions. Bind the verdict to the base and head SHA, and invalidate it on push. |
| F07 | Not relayed | The runner trust assumptions are stronger than what the workflows enforce. | Enforce in the workflows what the docs assume, or say what is assumed. |
| F08 | Not relayed | App handoffs lack durable uniqueness. | Atomic uniqueness over repo, issue, generation, source role, destination role and approved input digest; a spend reservation; no restart on a stale-generation event. |
| F09 | Not relayed | Diagnose and the model sandbox are under-bounded. The hooks and MCP servers in `.claude/settings.json`, and `--dangerously-skip-permissions` in `run.mjs` 318 to 363, are in reach. | Diagnose: redaction, input and output size caps, a separate daily budget, no recursion, never during an auth failure, exhaustion, pause, outage or uncertain dispatch, and no authority to clear a hold. Before the first model call, prove that repo and personal hooks and MCP cannot start and that only the pinned plugin loads. A read-only materialized snapshot with no symlink or junction escapes. A credential that tools cannot reach and that never appears in a transcript. |
| F10 | Not relayed | The entry conditions contradict each other in 13 pairs (listed in [activation-matrix.md § F10](activation-matrix.md#f10-which-text-wins)). | One authoritative activation matrix. For E-R3-4 and E-R3-3, use a separate read-only admission credential instead of the effects App token. |
| F11 | Low | The docs overclaim. Claims: `FACTORY_PAUSED` defaults to paused; the pause is checked before every model run; a missing capability costs zero requests (`factory.md` line 230, against the queue-telemetry read at `run.mjs` 128); non-writer PRs never reach self-hosted runners (`test.yml` line 79 checks fork, the Dependabot actor and the branch prefix, not writer permission); the App can never merge, queue or approve; the path policy protects every changed file; no live workflow exists. Also, the local `pr-body.md` draft says no PR exists and has old tips. | Correct each claim. Say that the PR changes existing live CI workflows and adds an automatically invoked factory test job. |

The relay gave no severity for F07 to F10, and gave F07 only as one sentence.

## Recommendations as relayed

1. **One authoritative activation matrix**, replacing the scattered E-R text. Written: [activation-matrix.md](activation-matrix.md).
2. **A new stage, R1.5**, before paid R2: a real event, fake inference, zero writes, with expected outcomes written down first.
3. **R2 starting limits**: Haiku, low reasoning, 1 issue, 1 invocation, 0 retries, no Diagnose, no handoffs, no publication, plus stop conditions.

## Verification

Each claim was checked against `fr-main` at `9acf85d48`.

| Claim | Verified | Evidence |
|---|---|---|
| F01 `cmdRun` | Confirmed | `runGate` returns null in mode off (`run-gate.mjs` line 12 refuses an offline run only outside mode off; the triage and pre-model checks need a live mode). Nothing between `run.mjs` line 306 and the spawn at line 323 reads the mode or the pause. `enforceEntry` runs only in `entry.mjs`. |
| F01 `pushBundle` | Confirmed | `branch.mjs` 93 to 104 runs `git bundle verify`, the fetch and the push after the docs-keeper refusal, with no mode, pause or denied-command check. `cmdPush` is guarded only because it calls `ghClient()` first. |
| F02 | Confirmed | `run-gate.mjs` runs the claim check only for `triage` plus an issue, and `preModelCheck` only for an issue; `preModelCheck` itself returns null for a non-issue subject after the pause read. The agent is never checked. |
| F11 pause default | Partly | The code treats a 404 and any value other than `1` as not paused (`pause.mjs` 16 to 24), and `policy.json` line 2 is `"paused": false`. `factory.md` line 80 says so correctly. The overclaim is in the decision text: D-FR37 (owner, "missing, unreadable or malformed means paused") is decided but not built; the architect staged it at R3 (wave 7 rule R3-g). Wave 8 builds it (FR-70). |
| F11 pause before every model run | Confirmed overclaim | `factory.md` line 85. False for a non-issue wake and for a direct import in mode off. FR-67 and FR-69 make it true. |
| F11 zero requests | Confirmed overclaim | `run.mjs` line 128 (`queuedFor`) can read GitHub before the capability check at line 158. |
| F11 non-writer PRs | Partly | `factory.md` line 284 states the real rule (fork, Dependabot, `factory/*`). The overclaim is in the owner-answers text (round 2 and 3b) and the ledger. A same-repo head needs push access, so in practice it is a writer, but no workflow checks the permission, and a merge group carries no fork flag. |
| F11 App never merges | Confirmed overclaim | No App exists. This is the future App permission set, not an enforced fact. |
| F11 path policy | Partly | The exact phrase is not in the docs. `factory.md` line 237 does not say that `paths.json` has not yet been applied to a real diff; the denylist is R4. |
| F11 no live workflow | Confirmed overclaim | `factory.md` line 269 and `pr-body.md` lines 10 and 37. The PR adds the `factory` job to `ci` and changes the `runs-on` lines of existing workflows. |
| F11 `pr-body.md` stale | Confirmed | Lines 1, 6, 12 and 37. |

## Ruling

- **F01, F02 and the D-FR37 pause** are R1 defects and block the merge of #2356. Wave 8 ([packets-w8.md](../packets-w8.md)) fixes them: FR-67 (model-spawn boundary), FR-68 (push boundary), FR-69 (fail-closed run gate) and FR-70 (fail-closed pause, lifting R3-g). No `policy.json` change is needed.
- **F11** is fixed by FR-71 (docs) and FR-72 (`pr-body.md`).
- **F03 to F10 and the recommendations** are activation work, not R1. They are settled in [activation-matrix.md](activation-matrix.md): R1.5 is added, the F10 pairs are resolved, and the collisions with owner decisions are listed as re-asks. The owner's decisions are recorded, not overruled.
