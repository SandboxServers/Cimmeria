# factory-replacement: third independent review (merge review) reconciliation

> **Type:** Worknote · **Audience:** orchestrator, packet-reviewer, campaign reviewer, owner · **Updated:** 2026-12-17
> **Companions:** [ledger](../README.md), [wave 6 packets](../packets-w6.md), [second review](astra-review-2.md), [first review](astra-review.md), [sign-off](signoff.md), [PR body draft](../pr-body.md)

## Scope

The merge review read `fr-main` at `59eead4c93a278b9fecea31bfb9920ed679ecfcd`. Verdict: keep the offline replacement, open it as a draft only if the owner approves, hold the merge, and do one focused correctness pass. That pass is wave 6 ([packets-w6.md](../packets-w6.md)). It works offline only. Merge, PR, App, live runs and activation stay on hold.

- **Source.** The review text was read in full. Its probe script (`Cimmeria_FR26_Probes.mjs`) was not supplied. As in review 2, our own named native tests replace the probes: each of the nine failed expectations below maps to a test name, and the review's probes are only a cross-check if they arrive.
- **Method.** Every claim was checked by reading the code at `59eead4c9`. No test was run for this note. The review's own Linux run (Node 24.24.0) gave 1,739 tests, 1,660 pass, 74 skip and 5 fail; our Windows sign-off (Node 22.22.0, `7634c7849`) gave 1,647 pass and 92 skip.
- **Result.** All six numbered items and the pause-404 gate are **CONFIRMED**. One more defect was found while verifying (A1, below).

## The six numbered items

| Item | Status | Evidence at `59eead4c9` | What remains | Decision | Packet | Regression tests |
|---|---|---|---|---|---|---|
| 1. Linux checkpoint tests | **CONFIRMED** | `checkpoint-resume-run.test.mjs` `runImplementer` (lines 134-153) calls `cmdRun({ wake: { agent: 'cpp-implementer' }, offline: true }).catch(() => {})`, then reads `prompt.txt`. `run.mjs` 158-165 stops first: `checkCapability` finds `capabilities.available` `[]`, and `cpp-implementer` needs `windows-runner`. The shim never runs, `prompt.txt` is never written, and the catch hides the stop. On Windows the 5 tests skip (`HOST: win32 claudeShim (#!/bin/sh)`). | A test-scoped capability profile; a default-refusal test with zero spawns; the stop reason surfaced; a Linux run | D-FR36 | FR-43, FR-51 | `AR3.1 the test capability profile lets cpp-implementer reach the claude spawn`, `AR3.1 the default policy refuses cpp-implementer with zero spawns`, `AR3.1 withCapabilities restores the default after the callback throws`, `AR3.1 reference scan refuses withCapabilities outside tests`; the 5 donor cases green on Linux |
| 2. Ownership at publication | **CONFIRMED** | `run.mjs` 306-325 checks the claim only when `w.subject.claim?.id > 0`, so a wake stripped of its claim skips it; the pre-model check (329-342) has no claim check. `pipeline.mjs` `publishEffects` (127-153) sends the withheld PATCH (133-136) and converges with no ownership check. `converge.mjs` 42-43: without a claim, `claimId` is null and labels plus a plain comment are sent; `claimDone` suppresses only the claim PATCH, so a completed generation still reconciles labels. | Ownership verdict for connected triage `run` and `apply`, withheld PATCH and retries included; completed generations short-circuit; takeover test; Actions serialisation is an R3 entry condition | D-FR31 | FR-46, FR-47 | see the probe map: `expired apply`, `missing before model`, `missing apply`, `completed apply`; plus `AR3.2 takeover: B recovers after expiry and A's late apply writes 0`, `AR3.2 a lost claim's withheld PATCH is not sent`, `AR3.2 the ambiguous retry re-reads ownership` |
| 3. Approval across delayed events | **CONFIRMED** | `policy.mjs` `admit` refuses only `edited` with `changes.body` (157-158) and mints the approval from the live issue (172). It compares the claim's input only on recovery (174). So a delayed `labeled` or `opened` delivery carrying the original body, arriving after a live body change, is admitted with the new body's hash. | Bind the fingerprint to approval-time evidence; refuse when it is missing or conflicts; no later event mints a new hash | D-FR30 | FR-48 | `late-label`, `late-edit` (probe map) plus the delayed-edit, reordered, title-only, remove/re-add and interrupted-recovery tests in FR-48 |
| 4. Completion after the first write | **CONFIRMED** (by design) | `pipeline.mjs` `liveCheck` (67-85) memoises the approval read per operation; only the pause is read again before each write. The ambiguous retry (147-150) re-converges with `issue: null` but does not re-read the approval. `docs/architecture/factory.md` § Pause and § Execution claim describe the two halves separately. | A defined consistency boundary, a fresh check before the completing PATCH and on the retry, honest partial-progress records | D-FR32 | FR-50 | `mid-close apply` (probe map); `AR3.4 opt-out between writes: no completion PATCH`, `AR3.4 pause between writes: no completion PATCH`, `AR3.4 demotion between writes: no completion PATCH`, `AR3.4 takeover between writes: terminalCheck refuses an expired own claim`, `AR3.4 the ambiguous retry re-reads the approval` |
| 5. Deferred stops in publication | **CONFIRMED** | `apply.mjs` 273-284: a stop file with no result runs `stopEffects`, keeps the comment outside pilot and calls `publishEffects(..., claim: false)` with `disposition: 'none'`. `effects.mjs` 328-335 builds `**Stopped before starting:** <reason>`. `converge.mjs` 69 keys that comment `effectKey(op 'comment', ordinal 0)`, the same key as the result's summary, so after the TTL the recovery drops the summary as "already published" and completes the claim with "Factory execution already published." (86). | Deferred stops write nothing; a diagnostic notice has its own key namespace; the full sequence test | D-FR33 | FR-49 | `deferred apply`, `recovered summary appears once` (probe map); `AR3.5 an existing notice marker does not suppress the summary`, `AR3.5 a non-deferred stop notice carries the notice key` |
| 6. Evidence and release gates | **CONFIRMED** | `meter.mjs` counts one read per `paged` call; `lib/github.mjs` 62-71 loops up to 49 pages of 100 and silently returns partial data at the cap; `readThreads` (95-108) caps at 50 pages silently. The review's full-flow counts (route 7, run 8, apply 8, total 23 fresh; 25 conflict) match the code; the D-FR29 numbers cover route plus apply only. `pr-body.md` line 12 cites `8a1b7aaa3`, lines 89-91 hold internal session links, and the ledger still names `8a1b7aaa3` as the tip. | Physical metering, pagination tests, refusal of incomplete history, full-flow counters, owner budget values, refreshed PR body and sign-off | D-FR34, D-FR35 | FR-44, FR-45, FR-51, FR-52 | `AR3.6 a multi-page comment list counts one read per page`, `AR3.6 a rate limit on page 2 defers the run with 0 model calls`, `AR3.6 exhausted comment history refuses admission`, `AR3.6 exhausted history in the run's claim check stops deferred`, `AR3.6 full flow fresh triage stays within the full-flow budget`, `AR3.6 full flow conflicting kind stays within the full-flow budget` |

## Found while verifying

| Id | Status | Evidence | Ruling | Packet | Regression test |
|---|---|---|---|---|---|
| A1 | **Defect** | Every claim and pre-model check in `run.mjs` is guarded by `a.offline !== true`. `run --offline` is a CLI flag, so in triage or shadow it skips the claim check and the pre-model pause and approval check, then spawns the model. No workflow passes `--offline` today (grep of `.github/` and `factory/` finds none outside tests). | In shadow, triage and pilot, `run --offline` stops with `deferred: offline run refused in <mode> mode` before any spawn. Offline runs stay legal in mode off, where `ghClient` throws `MODE_OFF` anyway; every test that runs `--offline` to reach a spawn moves to mode off. | FR-46 | `AR3.2 an offline run in triage mode stops before the model` |
| A2 | Note | The claim marker carries `input=` but no policy version, so "preserve input and policy identity across recovery artifacts" holds for input only. | Policy identity on recovery joins the R2 entry condition on accepted-result-only recovery with an artifact identity and digest (below); the marker grammar is not changed in wave 6. | none | none (entry condition) |

## Probe map: the nine failed expectations

Each failed line of the review's probe log becomes one native test, written first and run red at the packet's base. Names are exact; FR-51's `review3-index.test.mjs` asserts each appears exactly once.

| Probe line | What it showed | Test name | File | Packet |
|---|---|---|---|---|
| `FAIL expired apply` | an apply two hours after its 60-minute lease sent addLabels and the completing PATCH | `AR3.2 an apply after the claim expired writes 0` | `review3-ownership.test.mjs` | FR-47 |
| `FAIL missing before model` | a triage wake stripped of its claim reached the model | `AR3.2 a claim-less triage run stops before the model` | `review3-run-gate.test.mjs` | FR-46 |
| `FAIL missing apply` | the same wake's apply sent addLabels and a plain comment | `AR3.2 a claim-less triage apply writes 0` | `review3-ownership.test.mjs` | FR-47 |
| `FAIL completed apply` | re-applying a completed bug result as a chore changed two labels | `AR3.2 a completed generation writes 0 for a different result` | `review3-ownership.test.mjs` | FR-47 |
| `FAIL late-edit after live body change` | a delayed `edited` delivery woke triage and posted a claim | `AR3.3 a late edited delivery after a live body change wakes nothing` | `review3-approval.test.mjs` | FR-48 |
| `FAIL mid-close apply` | closing the issue after the label POST still let the completing PATCH through | `AR3.4 an issue closed after the label write gets no completion PATCH` | `review3-terminal.test.mjs` | FR-50 |
| `FAIL deferred apply` | a pause-deferred stop posted a comment once the pause cleared | `AR3.5 a deferred stop's apply writes 0 and records disposition deferred` | `review3-stop.test.mjs` | FR-49 |
| `FAIL recovered summary appears once` | after the TTL the recovery completed with "already published" and the summary never appeared | `AR3.5 pause, stop, unpause, apply, TTL, recovery publishes one summary and one completed claim` | `review3-stop.test.mjs` | FR-49 |
| `FAIL late-label after live body change` | a delayed `labeled` delivery woke triage with the new body's hash | `AR3.3 a late labeled delivery after a live body change wakes nothing` | `review3-approval.test.mjs` | FR-48 |

The five `PASS` lines (fresh, conflict, closed apply, wrong-agent before model, duplicate apply) are already covered by `review2-probes.test.mjs` and stay green.

## Live activation gates

| Gate | Status | Ruling |
|---|---|---|
| Accepted-result-only recovery with artifact identity and digest | CONFIRMED open (`run.mjs` 345-349 copies any file at `--result`) | R2 entry condition, with A2 (policy identity on recovery) |
| Constrained model environment | PARTLY: `agentEnv` strips tokens (FR-42) but passes the rest of `process.env` | R2 entry condition: an allowlist of variables, with a test that a new variable does not reach the model |
| Pause-variable 404 | CONFIRMED: `factory/cimmeria/pause.mjs` reads a 404 as "not paused"; GitHub also returns 404 to a token without Variables: read | **Not a 1-line fix** (below). R3 entry condition, D-FR37 (owner) |
| Runner trust for `factory/` vs `factory-replacement/fr-main` and merge-queue refs | CONFIRMED: D-FR10's prefix test does not match either | R3 entry condition, under D-FR21 (owner) |
| Publication serialised per repository, issue and generation | Not built: a comments read is no lock | R3 entry condition (Actions `concurrency` group `factory-<repo>-<issue>-<generation>`), D-FR31 |
| `readThreads` silent 50-page cap | CONFIRMED (L6) | R2 entry condition: the PR-thread readers are pilot-only, so triage never reaches it |

### Ruling on the pause-404 exception

The brief allowed one live gate into wave 6 if it is a 1-line fail-closed fix. It is not:

- `fake-github.mjs` line 90 answers 404 for any missing variable. Flipping `pause.mjs` alone pauses every flow that does not seed `FACTORY_PAUSED`, which is nearly the whole suite.
- At least 8 tests unpause by deleting the variable (`review2-claim.test.mjs:30`, `review2-probes.test.mjs:168` and `:199`, `fake-github.test.mjs:201-206`, `policy.test.mjs:55` and `:95-120`, `entry.test.mjs:196`), and contract text C6a and C10 (`packets-w5a.md` lines 51 and 84) say "404 means not paused".
- The right behaviour depends on how the App is installed, which is R3 and owner-only (D-FR26, D-FR18).

So it stays a gate. The R3 entry tests, specified now: `pause: a missing variable is PAUSED "pause variable missing or inaccessible"`; `pause: FACTORY_PAUSED=0 is not paused`; `pause: a 403 is PAUSED`; the fake's default state seeds `FACTORY_PAUSED: '0'`. Activation then requires the variable to exist (D-FR37).

## Decisions (D-FR30 to D-FR37)

| ID | Decision | Status | Why |
|---|---|---|---|
| D-FR30 | **Approval evidence.** The approval-time fingerprint for generation G comes from, in order: (1) the `input=` of the earliest bot claim for G (lowest comment id, any state); (2) an `issues.labeled` delivery whose `payload.label.name` is the opt-in label: its `payload.issue.body`; (3) an `issues.opened` delivery whose payload labels include the opt-in label: its `payload.issue.body`. With none (an `edited` or `reopened` delivery and no claim, or an `opened` delivery without the label) admission refuses `UNAUTHORIZED_APPROVAL` "approval-time input not established; re-apply the opt-in label". When the evidence hash differs from the live `inputHash`, admission refuses `STALE_APPROVAL` "issue changed since approval". A later event never mints a new hash for G. | Decided (architect) | Uses only data already read (comments, payload): 0 extra requests. Fails closed when chronology is unknowable, as the review asks. A changed default is the owner's (D-FR28 owns the reapproval policy). |
| D-FR31 | **Ownership.** One verdict, `ownershipVerdict`, gates connected triage `run` (claim-less included) and every triage publication: the withheld PATCH, the plan, the ambiguous retry and non-deferred stop notices. It reads the claims from the comments the operation already reads. A completed generation short-circuits before any label reconciliation. Shadow (synthetic claim id 0) and mode off are unchanged; pilot ownership is an R4 entry condition. Serialisation by repository, issue and generation is an R3 entry condition: no atomic lock is claimed. | Decided (architect) | The review's item 2. Reusing the comments read keeps the count flat. |
| D-FR32 | **Consistency boundary.** Intermediate label writes are checked against the operation's approval read plus a pause read before each write (as today). Before the completing PATCH, and before the ambiguous retry re-plans, the operation re-reads the approval (issue, events, approver permission: +3 reads) and checks its own claim's expiry locally (a takeover needs that claim to have expired). On a refusal it does not complete; the claim stays claimed until its TTL; `run.json` records `publication: { sent, stoppedAt, reason }`; apply exits 1 with the rejection code. No atomicity across GitHub calls is claimed. | Decided (architect) | The review's item 4. A completed claim is the publication's proof, so it is the write that needs fresh evidence. |
| D-FR33 | **Deferred stops and notice identity.** A stop whose reason starts `deferred:` makes `apply` return before any read or write, with `disposition: 'deferred'` and `stop_reason` in `run.json` and `disposition=deferred` in the step output; diagnostics stay local (stderr, step summary). A non-deferred stop's comment is a **notice**: its effect key uses op `notice`, never `comment`, so it cannot collide with a result's summary, and in triage it needs ownership. No legacy `comment`-keyed stop marker can exist, because R1 never ran live. | Decided (architect) | The review's item 5. A deferred run is recovered later; a notice on the thread would be the thing that blocks the real summary. |
| D-FR34 | **Physical metering and complete history.** The meter counts HTTP requests: its `paged` runs the page loop itself over the metered `req` (100 per page, at most 50 pages), so `lib/github.mjs` (L6) is untouched. A 50th full page throws `incomplete history: <path> exceeds 50 pages`; every caller that decides approval or ownership fails closed on it. Counts gain `core`, `graphql` and the token source's variable name (never its value). The fake honours `per_page` and `page`. | Decided (architect) | The review's item 6. A silent partial list could hide the claim that owns a generation. |
| D-FR35 | **Request budgets (owner values).** Keep route-plus-apply budgets and add full-flow (route, run, apply) budgets. Proposed defaults: fresh triage route plus apply at most 20 requests, conflicting kind at most 22; full flow fresh at most 30, conflicting at most 32; completed replay 0 writes, unrelated label 0 requests, paused publication 0 writes, rate-limited run 0 model calls (unchanged). The numbers live in `factory/tests/cimmeria/budgets.mjs` and the docs, never in `policy.json` (that would change `policyVersion` and every approval). Checks are never traded for budget. | **BlockedDecision** (owner values; coded defaults, blocks nothing) | Expected after wave 6: route plus apply 18 fresh and 20 conflict; full flow 26 and 28 (FR-50 adds 3 reads). |
| D-FR36 | **Test capability profile.** `policy.mjs` exports `withCapabilities(list, fn)`, an in-process, test-only override of `capabilities.available`, restored in `finally`. Reference-scan rule `n` refuses `withCapabilities(` outside `factory/cimmeria/policy.mjs` and tests. No environment variable, no CLI flag, and `policy.json` is unchanged. | Decided (architect) | The review's item 1: tests reach the shim without widening production capabilities. |
| D-FR37 | **Pause variable must exist** (amends D-FR26). At activation, a missing or unreadable `FACTORY_PAUSED` is PAUSED; the owner creates `FACTORY_PAUSED=0`. | **BlockedDecision** (owner; R3 entry condition) | GitHub's 404 cannot tell "missing" from "no permission". |

## Owner-only items

None blocks wave 6 coding. D-FR24 and D-FR15 block shipping.

| Item | Default coded or proposed | Blocks |
|---|---|---|
| D-FR35 budget values | 20 / 22 route plus apply; 30 / 32 full flow | nothing |
| D-FR37 pause variable must exist | gate at R3 | activation |
| D-FR30 evidence source (architect-decided; the owner may ask for claim-only) | claim, then labeled payload, then opened payload | nothing |
| D-FR21 merge-queue runner trust | as documented | activation |
| D-FR24 licence basis | `NOTICE.md` pending | **shipping** |
| D-FR15 push and campaign PR | none | **shipping** |
| D-FR16 close #2351 | draft note | nothing |
