# factory-replacement: second independent review reconciliation

> **Type:** Worknote · **Audience:** orchestrator, packet-reviewer, campaign reviewer, owner · **Updated:** 2026-12-16
> **Companions:** [ledger](../README.md), [first review](astra-review.md), [wave 5b and the review-2 passes](../packets-w5b.md), [waves 2-5d](../packets-w2-w5.md), [FR-36 addendum](FR-36.md)

## Scope

The second review read `fr-main` through `358ba01cd`. Its verdict: continue, but hold the merge and any live activation. This note reconciles every finding against `fr-main` at `cc07d392d` (all of W1-W5b merged, FR-22, FR-28 to FR-34, FR-36, FR-37, FR-38, FR-41 and FR-42; the FR-36 addendum applied in fix pass 1 of the W5b review).

- **Source.** The review text (`worknotes/astra-review-2-source.md`) and its offline probes ("Files for Claude") were not given to this session. This note works from the orchestrator's summary. The probes are replaced by our own regression tests against the fake GitHub transport, named below and collected in `factory/tests/cimmeria/review2-probes.test.mjs`. If the review's probes arrive later, they are a cross-check, not a gate.
- **Measured here** (Node 22.23.2, not the pinned 22.22.0): `npm run test:factory` at `cc07d392d` gives 1,593 tests, 1,501 pass, 92 skip, 0 fail, 0 todo (the first measurement at `164d0b5f7` was 1,576 tests, 1,483 pass, 1 todo). `review-probes.test.mjs` gives 9 tests, 9 pass, 0 todo: P1 to P7 pass, and no probe carries a todo (P7 closed by FR-36).
- **Shape of the fix.** No competing plan and no new packet IDs. Each open finding lands as a reopened pass of the packet that owns the seam (FR-33.2 to FR-33.5, FR-34.2, FR-38.2, FR-41.2), sized at about 40k working tokens each, plus amendments to FR-23, FR-25, FR-35, FR-36, FR-39 and FR-40. Specs: [packets-w5b.md § Review-2 passes](../packets-w5b.md#review-2-passes-w5c-and-w5d).

## First-review items the second review still listed

| Item | Resolved by merged work? | Evidence at `cc07d392d` | What remains | Owner | Regression test |
|---|---|---|---|---|---|
| FR-33 replayed label writes | **Yes** | `converge.mjs`: effect key per generation, bot-authored markers; triage forwards 2, conflict 3, replay 0; the 4 `removeLabel` writes are gone | Request count (N1), publication order (N4) | FR-33 (merged); FR-33.2, FR-33.4 | `review-probes` P3; `converge.test.mjs`; fixtures `converge-replay`, `converge-conflict` |
| FR-34 unsupported kinds, partial publication | **Yes** | Atomic gate (`kept: []`, `withheld: true`); input conflicting kinds | Closed issue, stale input, approver authority at publication (N5) | FR-34 (merged); FR-34.2 | P4, P5; fixtures `conflicting-kinds`, `late-invalid` |
| FR-36 protected paths | **Yes** (integrated) | `paths.mjs` `checkChange` tests `src` and `dst`, control and owner-gated globs, modes; `scopeFor(kind)` and the rename-out tests | Nothing | FR-36 + [addendum](FR-36.md) (resolved) | P7; `paths.test.mjs` |
| FR-42 command coverage | **Yes** | 22-key `commands-matrix.test.mjs` across off, paused (env) and triage; tokenless `agentEnv` | The matrix's paused column uses only the env var; the repo variable is never read before a wake (N2) | FR-42 (merged); FR-41.2 | `commands-matrix.test.mjs` |
| FR-37 CI binding | **Yes** | `CI_WORKFLOW_NAME = 'ci'`, Cimmeria review boundary | Nothing | FR-37 | `config-profile.test.mjs` |
| FR-41 route side effects | **Yes** | No pre-gate route write outside pilot; CLI writes equal trace writes | The pilot start comment's refusal is swallowed (N2) | FR-41 (merged); FR-41.2 | `cli-parity.test.mjs`, `route-pilot.test.mjs` |
| P3, P4, P5 probes must pass | **Yes** | Pass on Node 22.23.2 | Pinned-Node run | FR-39 | `review-probes` |
| P6 todo annotation removed | **Yes** | No todo on P6 | Nothing | - | P6 |
| P7 probe | **Yes** (resolved at `cc07d392d`) | No todo on any probe (FR-36 deleted P7's) | Nothing | FR-36 | P7 |
| Licence basis | **No** (owner) | `NOTICE.md` pending | Written permission | D-FR24 (BlockedDecision) | - |
| Pinned Node 22.22.0 on the integrated tip | **No** | Only dev-host and review Node so far | Run it | FR-39 | `worknotes/signoff.md` |

## New findings N1-N6

| # | Finding | Resolved by merged work? | Owner | Acceptance criterion | Regression tests (`review2-probes.test.mjs` unless named) |
|---|---|---|---|---|---|
| N1 | API consumption: 32 requests per fresh triage (25 reads, 7 writes) at `358ba01cd`; 56 with one replay | **Partly.** FR-33 removed the 4 avoidable `removeLabel` writes. Open: `shared.mjs` builds a new `liveCheck` per write, so each write costs 3 reads (pause variable, issue, events) plus a permission read; no request meter; an unrelated `labeled` event still reads live state; no rate-limit stop before the model | FR-33.2; the rate-limit stop in FR-41.2 (it edits `run.mjs`) | Budgets (D-FR29 defaults), counted over route plus apply as the review measured: fresh triage at most 15; existing conflicting kind at most 20; completed replay 0 writes; unrelated label 0 requests; paused publication 0 writes; rate-limited run 0 model calls. One operation reads approval once and the pause variable before every write. Before and after counts recorded in the FR-33.2 report and in FR-39. Every later pass keeps these tests green | FR-33.2: `N1 fresh triage: route and apply stay within 15 requests`; `N1 conflicting kind: route and apply stay within 20 requests`; `N1 completed replay forwards 0 writes`; `N1 unrelated label is rejected from the payload with 0 requests`; `N1 paused publication forwards 0 writes`; `N1 one apply reads the approval once and the pause variable before every write`. FR-41.2: `N1 rate-limited run makes 0 model calls` |
| N2 | Emergency stop does not stop model execution: with `FACTORY_PAUSED` set, route still wakes and the model runs | **No.** `admit` reads only the env `paused`; `run.mjs` spawns `claude` with no live check; `route.mjs` swallows a refused pilot start comment and still wakes | FR-41.2 | Live pause check in `admit` before any wake (unreadable fails closed); recheck in `run` before the model spawn (refusal stops with `deferred:`, 0 model calls, result directory kept); recheck before every publication write (FR-31, kept); a refused start comment stops the wake. After unpause, a redelivery wakes once | `N2 paused variable at route: 0 wakes`; `N2 pause after route: run stops before the model (0 model calls)`; `N2 pause at publication: 0 writes, result preserved`; `N2 pilot start comment refused: no wake`; `N2 unpause and redelivery wakes once`; plus a paused-variable column in `commands-matrix.test.mjs` |
| N3 | Duplicate in-flight work: two deliveries before the first result both wake | **No.** `triagedSince` sees only completed hop-marker comments | FR-33.3 | An execution claim per (repo, issue, generation, agent): a bot comment with the claim marker (fields below), posted by route after the gate. The oldest unexpired claim owns the generation; `run` repeats the eligibility check after any concurrency wait and a losing run stops with 0 model calls and marks its claim `superseded`. Admission gives DUPLICATE_EVENT on a completed or unexpired claim | `N3 two deliveries before the first result: one claim owns, one model call`; `N3 completed claim gives DUPLICATE_EVENT`; `N3 expired claim without completion is interrupted, not duplicate` |
| N4 | Interrupted publication strands an issue: the comment is posted first, a pause before the labels, and after unpause the comment counts as completion | **No.** `converge` keeps plan order (comment before labels) and the hop-marker comment is the completion evidence | FR-33.4 (order, completion marker); FR-33.5 (recovery, failure injection) | Labels first, completion marker last: the triage text and `state=completed` land in one final PATCH of the claim comment. Reconciliation detects an incomplete effect set and resumes only the missing effects; an accepted, preserved result is published with no new model call. Failure injection after every publication step, and an ambiguous response reads GitHub state before any retry | `N4 publication order: labels before the completion marker`; `N4 interrupted after the model result: recovery publishes the preserved result, 0 model calls`; `N4 interrupted after the first label removal: recovery finishes the rest`; `N4 interrupted after the label addition: recovery publishes the marker only`; `N4 interrupted after the marker: recovery writes nothing`; `N4 ambiguous write response: state is read before any retry`; `N4 pause before labels, unpause, redelivery: the issue is not stranded` |
| N5 | Approval validity: a closed issue, a body changed after routing, and an approver who lost the role all still publish | **No.** `approvalVerdict` checks the label and the generation only | FR-34.2 (closed, input, authority, policy version, scope); FR-36 addendum (`scopeFor`) | Route stamps `subject.approval = { inputHash, policyVersion, scope }`. Before the model runs and before publication: issue open, generation current, `inputHash` unchanged (normalisation per D-FR28), approver still holds an approver role, no halt or pause, every write within `scope`. A closed issue is refused at admission too | FR-34.2: `N5 closed issue: no wake and no publication`; `N5 body changed after routing: STALE_APPROVAL at publication`; `N5 approver lost the role: UNAUTHORIZED_APPROVAL at publication`; `N5 policy changed after approval: STALE_APPROVAL`; `N5 write outside the approved scope is refused`. FR-41.2 (the run half): `N5 run refuses a closed, edited or demoted approval before the model`. FR-36: `paths.test.mjs` `scopeFor bounds the approved paths` |
| N6 | CI: `ci gate` accepts a skipped `factory` job even when the classifier says factory tests are required; renames out of factory or protected directories are not classified; runner trust for merge groups and `factory-replacement/*` | **Partly.** FR-38 binds the `factory` job into `ci gate` (merged). Open: the gate script treats every non-`changes` skip as success (`test.yml` gate step), and `classify_changes.py` reads only `filename` | FR-38.2; D-FR21 stays open | The gate fails when `changes.outputs.factory == 'true'` and `factory` is `skipped`; the classifier reads `previous_filename` as well, for PRs and merge groups. The runner trust boundary is not decided here | `tools/ci-runners/test_classify_changes.py`: `test_rename_out_of_factory_requires_factory_tests`; `tools/ci-runners/test_workflow_policy.py`: `test_gate_rejects_skipped_factory_when_required` |

## Design rulings for the passes

**Request accounting (FR-33.2).** A Cimmeria-owned meter wraps the raw transport in `ghClient()` and counts reads and writes per process; at exit it prints `::notice::factory api command=<cmd> reads=<n> writes=<m>`, and the trace summary gains `reads`. The pinned donor has no API or rate-limit telemetry (searched for `ratelimit` and request counters at the pin), so nothing is ported. One `liveCheck` per `ghClient()` instance: approval state (issue, events, approver permission) is read once per operation and shared with `converge`'s issue read; the pause variable is read before every write, and a pause read already made in the same operation since the last write (admission's, or the approval phase's) counts for the next write. Route's claim write (FR-33.3) reuses admission's approval state. A `labeled` or `unlabeled` event for any label other than the opt-in label is UNSUPPORTED_ROUTE from the payload, before any read. FR-41.2 adds the rate-limit stop: a GitHub rate-limit response (403 or 429 naming the rate limit, or the fake's `rateLimited`) during `run`'s pre-model check stops before the model with `deferred: API budget exhausted`.

**Execution claim (FR-33.3).** The claim is a bot comment holding `<!-- cimmeria-factory:claim v=1 gen=<id> agent=<agent> attempt=<n> run=<run id> at=<iso> exp=<iso> input=<hash16> state=<state> -->`. Persisted states: `claimed`, `recovering`, `completed`, `withheld` (gate rejection, terminal), `superseded` (a losing duplicate, terminal). Derived states: Approved (live generation, no claim), Running and Publishing (claimed or recovering and unexpired), Interrupted (claimed or recovering, expired, no completed claim), Revoked (generation no longer current). The TTL is `policy.json` `claim.ttlMinutes`, default 60 (D-FR29). R3 adds an Actions `concurrency` group per issue on top; the claim does not depend on it. In shadow mode the claim write is synthetic and its logic is skipped.

**Publication order (FR-33.4).** `converge` sends label effects first and the plan's triage comment last, as a PATCH of the claim comment (body, hop and effect markers, `state=completed`). Without a claim (offline CLI) it posts a new comment, still last. The donor's 6-effect plan is unchanged. Gate rejection PATCHes the claim to `state=withheld` with the rejection code.

**Recovery (FR-33.5).** Route emits a `recover` wake for an Interrupted generation; recovery PATCHes the claim to `recovering` with `attempt+1`, then publishes the preserved result. In R1 the preserved result is the `--result` file the caller passes; R3 stores it as a workflow artifact keyed by issue, generation and agent (an R3 entry condition). No preserved result means a new attempt with a model call.

**Recorded deviations.** P4 and P5 asserted 0 forwarded writes; with claims, a gate-rejected triage forwards exactly the claim's POST and its `withheld` PATCH, and no plan effect. The probes change to "no plan-effect writes" in FR-33.3, and FR-23's gate-rejection rows forward 2. Admission rejections still forward 0. The triage golden goes from 2 to 3 writes (claim, labels, completing PATCH).

## Budget arithmetic (D-FR29 defaults)

| Flow | Route | Apply | Total | Budget |
|---|---|---|---|---|
| Fresh bug triage | 5 reads (pause, issue, events, permission, comments) + 1 write (claim) | 4 approval reads + 1 comments read + 1 pause read per extra write; 2 writes (labels, completing PATCH) | about 14 | 15 |
| Existing conflicting kind | 5 + 1 | 7 reads, 3 writes (remove, add, PATCH) | about 16 | 20 |
| Completed replay | DUPLICATE_EVENT at admission | not run | 0 writes | 0 writes |
| Unrelated label | 0 | not run | 0 | 0 |
| Paused publication | - | the pause read only | 0 writes | 0 writes |

`run` is budgeted on its own: its pre-model check reuses the issue it reads for the prompt and adds at most 4 reads and no write. FR-33.2 measures the real numbers before and after; a flow over budget returns `blocked` with the counts rather than loosening a safeguard.

## Waves for the remaining work

| Wave | Packets and merge order | Review |
|---|---|---|
| W5b tail | FR-36 (with the addendum) | W5b wave review |
| W5c (6) | FR-38.2 and FR-40 in parallel (merge in that order); then FR-33.2 (after FR-40: both record L4 hashes); then FR-34.2; then FR-41.2; then FR-33.3. FR-38.2 touches no factory file and may merge at any point | W5c wave review |
| W5d (6) | FR-33.4; then FR-33.5; then FR-24, FR-23 and FR-35 in parallel (merge in that order); then FR-25 | W5d wave review |
| Sign-off | FR-39 on the reviewed tip; then the campaign review; then FR-26 | Campaign review (re-run FR-39 if its fixes change code) |

Every wave integrates on `fr-main` with no-ff merges and ships in the one campaign PR (D-FR13, D-FR15).

## Owner decisions

- **D-FR28 (new, BlockedDecision): reapproval after an edit.** Default: `inputHash` covers the issue body only, with CRLF as LF, trailing whitespace trimmed per line and trailing blank lines dropped; title edits never need reapproval (D-FR25). Any other body change needs a fresh opt-in generation.
- **D-FR29 (new, BlockedDecision): API budgets, the cache boundary and the claim TTL.** Default: the budget table above; approval read once per operation, the pause variable before every write; claim TTL 60 minutes.
- **D-FR21 (open):** runner trust for merge groups and `factory-replacement/*` heads; FR-38.2 does not change it.
- **D-FR24 (open, blocks shipping):** licence basis.
