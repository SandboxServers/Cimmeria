# factory-replacement: fifth independent review (readiness review) ruling

> **Type:** Explanation · **Audience:** The orchestrator, the wave 7 packets, and whoever opens R2, R3 or R4 · **Updated:** 2026-12-19
> **Companions:** [ledger](../README.md), [wave 7 packets](../packets-w7.md), [fourth review ruling](astra-review-4.md), [third review ruling](astra-review-3.md), [wave 6 packets](../packets-w6.md)

## Summary of the review

The fifth review (dated 2026-12-18) is a readiness review of `fr-main` at `28f255592`, the wave 6 close-out. The orchestrator relayed its substance; the source text was not saved. This is a faithful summary of it.

1. **Progress.** Astra's run: 1,721 tests passed and 92 were skipped. Wave 6 is shippable for the offline release only. There has been no production runtime change since review 4.
2. **Defect.** A claim can expire during the final approval lookup and still pass the completion check (`factory/cimmeria/pipeline.mjs`, about line 143). Astra wants a fresh expiry and ownership check after the last async read, just before the completing write, plus a durable reservation with fencing at R3. It blocks live automated writes but does not invalidate the offline release. Astra supplied a reproduction test (`lease-expiry.test.mjs`).
3. **What to port from gh-aw-factory** (read-only, rev `f27c101`; not the Skid donor):
   - P0: #102 explain and recover stopped work; #103 reassess paused work (`/factory reassess` chooses one of: continue; rebase and revalidate; rerun verification; regenerate one task; require new approval); #107 transient retries and outage holds (deterministic infrastructure classification, retries with zero model calls, an outage hold, lost-push reconcile; outage detection adapted to Claude availability and subscription exhaustion).
   - P1: #99 CI Doctor, #111 lost-push recovery. P2: #109 docs pass, #104 screenshots. P3: #106, #108. Skip #100, #101, #105.
   - A stop report answers seven questions: what stopped, where, why, whether recovery is automatic, what evidence is kept, the resume action, and whether resuming consumes a model call.
4. **Do not import** gh-aw `central-logic.cjs` line 1474, which treats exhausted repair rounds as the final review. EXHAUSTED must never read as success.
5. **Blockers and plan.**
   - R2: a pinned triage agent, an isolated environment, a strict envelope, trusted receipts, approved context.
   - R3: a fail-closed pause, durable ownership and fencing, App permissions and runner trust, a canary and rollback.
   - R4: the coding pilot stays disabled.
   - Plan: R1, the offline release (D-FR15, D-FR24). R2, shadow Claude on one issue. R3, a live triage canary with a failure-injection table: duplicate event, replayed accepted result, lease expiry during approval, pause variable removed, GitHub outage, interrupt after a write, edited approved brief, subscription exhausted. R4, a docs pilot with a seeded defect.
   - Direction: close W6 as shipped offline; start R2; add stop recovery, reassessment and bounded infrastructure retries; add the lease-expiry regression; defer CI Doctor and docs automation. "No redesign needed."

## Verdict

- **The defect is real.** It is in merged wave 6 code and fails Astra's test at `28f255592` (§ Item 2). Its root is the C28 spec ordering, which the architect wrote. FR-50 implemented that spec faithfully. **FR-53** (wave 7a) fixes it with 0 extra requests. The fix is part of R1: the campaign PR waits for it (D-FR44).
- **Nothing else in the offline scope is a defect.** One hazard turned up while checking item 4: a deferred publication finalizes with `outcome=completed`. D-FR38 documents that, but it is the pattern item 4 warns about. FR-55 and FR-57 give every run a `success` flag that is false in that case.
- **Absorbed as offline packets (waves 7b and 7c):** a deterministic transient classifier (FR-54), a stop report with a success guard (FR-55), a reassessment decision with a read-only facts reader (FR-56), the stop report written by `finalize` (FR-57), the review-5 index (FR-58) and the docs (FR-59).
- **Deferred:** everything that needs live GitHub, a live model, an owner decision or an Actions runtime (§ Entry conditions). CI Doctor, lost-push recovery, the docs pass and screenshots are backlog items.
- **No new owner decision.** D-FR39 and D-FR40 still block the start of R2. D-FR15 and D-FR24 still hold shipping. The architect decided D-FR42 to D-FR46.

## Items

Evidence paths are relative to the repository root at `28f255592`.

| # | Claim | Verified | Evidence | Ruling |
|---|---|---|---|---|
| 1a | 1,721 pass, 92 skip | Yes | Equals FR-51's Windows run at tested SHA `266a4cb01`: 1,813 tests, 1,721 pass, 0 fail, 92 skip ([signoff.md](signoff.md)) | Noted. FR-53 to FR-58 record the new totals |
| 1b | No production runtime change since review 4 | Yes | `git diff --stat c30f59dae 28f255592 -- factory/` touches only `factory/README.md` and `factory/tests/cimmeria/review3-index.test.mjs` | Noted |
| 1c | Wave 6 ships offline only | Yes | Mode `off` by default, `pilot.enabled` false, no workflow sets a mode ([astra-review-4.md § Verdict](astra-review-4.md#verdict)) | Agreed. "Shipped" waits on D-FR15 and D-FR24; FR-53 joins R1 first (D-FR44) |
| 2 | A lease can expire during the final approval read and still pass the completion check | **Yes: a defect** | `pipeline.mjs:143-147`: `terminalCheck` compares `own.exp` with `at` once, **before** the 3 approval reads (issue, events, permission). Then the guard's live hook reads the pause (`pipeline.mjs:75-80`, `guard.mjs:121`) before the PATCH. So 4 network reads separate the lease check from the completing write. Astra's test, run read-only from a scratch copy outside the repository on Node 22.23.2: 1 test, 0 pass, 1 fail, "expired during approval lookup but completion was allowed". The C28 text ([packets-w6.md § C28](../packets-w6.md#c28-terminal-check-and-the-publication-record-fr-50-d-fr32)) orders it that way; D-FR32 promised a lease check before the PATCH but did not make it the last step. `AR3.4 takeover between writes` passes only because it hands in an `at` that is already past expiry | **Absorb: FR-53 (wave 7a)**, as D-FR42 says: recheck the lease locally after the approval reads, and once more in the live hook after the pause read, immediately before the completing PATCH. Both checks are local, so they add 0 reads |
| 2b | The fix needs a fresh **ownership** check before the write | Partly | A fresh comments read adds 1 request to every completing flow (the `MEASURED` counts and both goldens change). It still leaves a window between the read and the PATCH. Without fencing it closes nothing: a compliant worker cannot take over an unexpired claim (`claim.mjs` `deriveState`, `blocksAdmission`), and once the lease is checked last, expiry is the only takeover path | **Reject for R1.** The remaining window (PATCH latency plus clock skew between workers) is E-R3-2's fencing epoch. The failure-injection row "lease expiry during approval" covers it (E-R3-8) |
| 2c | Durable reservation and fencing (R3) | Yes | Already E-R3-2 ([astra-review-4.md](astra-review-4.md#entry-conditions)) | Defer: E-R3-2 (unchanged; this note adds the residual-window wording) |
| 3a | #102: explain stopped work | Partly present | `lib/outcome.mjs` gives each of the 10 outcomes a description; `run.json` has `publication {sent, stoppedAt, reason}` (C28), `disposition` and `deferred_reason` (D-FR38); `lib/checkpoint.mjs` has `budget_exhausted`. Nothing answers the seven questions in one place, and nothing says whether a resume costs a model call | **Absorb: FR-55** (pure `stopReport`) **and FR-57** (`finalize` writes it to `run.json` and the summary) |
| 3b | #102: automatic recovery of stopped work | Partly present | Recovery after the lease expires exists (FR-33.5: redeliver, route, recover). The donor's `republish` (denied in Cimmeria) and `reconcile` are pilot paths | Defer: running a recovery automatically needs a trigger, so it is E-R3-9. FR-55 names the resume action; nothing runs it |
| 3c | #103: reassess paused work | Not present | No reassess path. gh-aw `controller/reassess.cjs` classifies PR heads (same, update, adoptable, foreign): a pilot concept | **Absorb the triage half: FR-56**, a pure decision plus a read-only facts reader against the fake. The `/factory reassess` comment command is E-R3-9 (D-FR43: no new CLI command in wave 7). Rebase and revalidate, rerun verification and regenerate one task are pilot actions: E-R4-4 |
| 3d | #107: deterministic classification with zero model calls | Partly present | Donor `lib/infra.mjs` is pure and calls no model, with one retry on another runner (`MAX_INFRA_ATTEMPTS = 2`, line 18). Its classes are Skid's runner faults (workspace, Lore, ports, disk, tooling). It has no class for a GitHub outage, a rate limit, a Claude outage or an exhausted subscription | **Absorb: FR-54**, a Cimmeria-owned `transient.mjs` with Cimmeria's classes. The donor file is not touched (no port, S-1). The Claude signatures are provisional (D-FR45, E-R2-7) |
| 3e | #107: retries, outage hold, lost-push reconcile | Not present (live) | A retry re-dispatches an Actions job; a hold needs a durable marker; lost-push reconcile is pilot (pushes) | Defer: E-R3-9 (retry and hold), E-R4-4 (lost push) |
| 3f | P1 #99 CI Doctor, #111 lost push; P2 #109 docs pass, #104 screenshots; P3 #106, #108 | Not verified | The gh-aw issues were not opened; the titles of #106 and #108 were not supplied. CI Doctor needs a model call; the docs pass and lost push need pilot writes; screenshots need the lab | **Backlog**, each with its entry condition (§ Backlog) |
| 3g | Skip #100, #101, #105 | Not verified | Not opened | Agreed: not carried |
| 3h | The seven stop-report fields | Yes, as design | They map onto data `finalize` already reads: outcome, `run.json`, `stop.json`, `result.json` | Absorb in C31 (FR-55) |
| 4a | Do not import gh-aw `central-logic.cjs:1474` | Yes | Lines 1462-1481: `final: event.verdict !== 'changes-requested' \|\| rounds >= MAX_REPAIR_ROUNDS`, so an exhausted repair loop is flagged `final` like an approval. Nothing under `factory/` comes from gh-aw ([astra-review-4.md](astra-review-4.md) R1-13) | Agreed; nothing is imported |
| 4b | EXHAUSTED must never read as success | **Partly guaranteed** | Exhausted fix rounds: `lib/routes.mjs:540` returns `wake: []` with `roundsExhausted: true`; `commands/route.mjs:128` labels `factory:halted`; `lib/ready.mjs:54` refuses `halted` and `:73` refuses open blocking threads; donor tests `fix-rounds.test.mjs:38` and `factory-3.test.mjs:48` cover it (a pilot path). A checkpoint `budget_exhausted` is never `completed`. **But** a deferred publication finalizes with `outcome=completed`. Probe (scratch, read-only), the AR3.5 deferred-publication flow: apply `disposition=deferred`; finalize `outcome=completed`, `disposition=deferred`, `preserve=false`. `lib/outcome.mjs:80` returns `completed` by default once a valid result exists | **Absorb: FR-55** (`success` is true only for a completed run with no deferral, no stopped publication and no halt; one test walks every outcome) **and FR-57** (the `success` step output). D-FR38 stands: "deferred" stays a disposition. A consumer reads `success` or `disposition`, never `outcome` alone: E-R3-10 |
| 5a | R2 blockers: pinned agent, isolated environment, strict envelope, trusted receipts, approved context | Yes | Already E-R2-1 to E-R2-5 | Defer (unchanged) |
| 5b | R3 blockers: fail-closed pause, ownership and fencing, App permissions and runner trust, canary and rollback | Yes | Already E-R3-1 to E-R3-4 and E-R3-6 | Defer (unchanged) |
| 5c | R4: pilot stays disabled | Yes | `policy.json` `pilot.enabled` false | Agreed |
| 5d | R3 failure-injection table (8 rows) | Partly present offline | See § Failure-injection map: 5 rows have offline tests, 1 arrives with FR-53, 2 wait on owner decisions or real CLI output | **E-R3-8 (new)**: run the table on the canary; each row's offline test must pass first |
| 5e | R4: a docs pilot with a seeded defect | Yes, as plan | E-R4-2 already says "a docs-only chore first" | Defer: E-R4-2 gains "a seeded defect the pilot must find" |
| 5f | Close W6 as shipped offline and start R2 | Partly | R2 cannot start before D-FR39 and D-FR40; shipping waits on D-FR15 and D-FR24 | Agreed as direction. The orchestrator asks the owner; the architect decides none of these |

## Failure-injection map

| Row | Offline proof today | Status |
|---|---|---|
| Duplicate event | FR-33.3 claim tests; `blocksAdmission` | Present |
| Replayed accepted result | N1 replay (a completed replay writes 0), FR-33.5 | Present |
| Lease expiry during approval | `AR5.1` (FR-53) | Wave 7a |
| Pause variable removed | R3-g: a missing `FACTORY_PAUSED` still reads as not paused | E-R3-1, D-FR37 (owner) |
| GitHub outage | Pause unreadable is PAUSED; a rate limit defers (`pause.mjs`); FR-54 classifies 5xx | Present, plus FR-54 |
| Interrupt after a write | FR-33.5 recovery, `AR3.4` afterWrite tests | Present |
| Edited approved brief | FR-34.2, FR-48 (`STALE_APPROVAL`) | Present |
| Subscription exhausted | FR-54 (provisional signatures) | E-R2-7 (real CLI output) |

## Entry conditions

These add to [astra-review-4.md § Entry conditions](astra-review-4.md#entry-conditions). The [gh-aw borrow ruling](gh-aw-borrow-ruling.md#entry-condition-amendments) extends E-R2-2, E-R2-4, E-R3-1 to E-R3-4, E-R3-9, E-R4-3 and E-R4-4.

- **E-R2-7 (new).** FR-54's Claude signatures (`claude_unavailable`, `subscription_exhausted`) are checked against real CLI output from the first shadow turns (the D-FR39 canary) and corrected through a test packet. Until then an unmatched model failure is `unknown`, which needs a human.
- **E-R3-2 (wording added).** FR-53 closes the local window. The remaining window between the last check and the PATCH landing (request latency, clock skew between workers) closes only with the fencing epoch.
- **E-R3-8 (new).** The eight-row failure-injection table (§ Failure-injection map) runs on the canary issue, after each row's offline test passes.
- **E-R3-9 (new).** Stop recovery wiring: a `/factory reassess` comment command (a new command class, so `policy.json`, `policyVersion` and both goldens change); bounded retry re-dispatch per D-FR45 (an attempt counter carried by the run, never a model call before the model step); an outage hold with a durable marker; automatic recovery after the lease expires. Each needs the Actions wiring of R3.
- **E-R3-10 (new).** Every workflow and dashboard reads `success` (or `disposition`) before `outcome`; no consumer gates on `outcome=completed` alone.
- **E-R4-2 (extended).** The docs-only chore carries a seeded defect the pilot must find.
- **E-R4-4 (new).** Reassess pilot actions (rebase and revalidate, rerun verification, regenerate one task), lost-push reconcile, and Cimmeria tests for the exhausted-fix-round path (`factory:halted`) before the pilot writes code.

## Backlog

| Item | Entry condition |
|---|---|
| #99 CI Doctor | R4 live: it spends a model call on a red CI run, so it needs D-FR39 and a cost owner |
| #111 Lost-push recovery | E-R4-4 (pushes exist only in pilot) |
| #109 Docs pass | R4 after the seeded-defect docs pilot |
| #104 Screenshots | The lab pipeline, an owner call on lab use |
| #106, #108 (P3) | Titles not supplied; reassess after R3 |

Nothing is ported from newer Skid (S-1 stands). Nothing is copied from gh-aw: it is a design reference only.

## Decisions

All architect decisions; none is an owner decision.

- **D-FR42 Lease recheck.** The lease is rechecked locally after every read and immediately before the completing PATCH, with no margin. No ownership re-read. The remaining window is fencing (E-R3-2).
- **D-FR43 No new CLI command in wave 7.** A command needs a class in `policy.json`, and that changes `policyVersion` and both goldens (R3-f). Reassess and the stop report are library code; only `finalize` gains output.
- **D-FR44 Wave 7a gates the R1 PR; 7b and 7c do not.** If the owner decides D-FR15 before wave 7c merges, the PR ships at the first `fr-main` tip after FR-53 merges, and the remaining wave 7 packets continue on a new integration branch cut from that tip.
- **D-FR45 Transient policy.** Classification is deterministic and calls no model. `github_unavailable`, `claude_unavailable`, `checkout_failed`, `dependency_install_failed` and `artifact_transfer_failed` retry at most twice (3 attempts), after 60 and then 300 seconds. `github_rate_limited` and `subscription_exhausted` hold, with no retry in the run. `unknown` goes to a human. The owner may change the counts. Amended by the [gh-aw borrow ruling](gh-aw-borrow-ruling.md#corrections-to-wave-7): a ninth class `claude_auth_expired` holds; every hold has a `release` (`time` or `human`); a retry needs `written === false`.
- **D-FR46 Stop report.** Seven fields plus `success`. `success` is true only when the outcome is `completed`, the disposition is not `deferred`, no publication stopped, and the subject is not halted. `finalize` writes `run.json` `stop_report` and the `success` step output. The outcome vocabulary is unchanged (D-FR38 stands).
