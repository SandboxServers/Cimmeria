# FR-39 sign-off evidence (pinned Node 22.22.0)

**Status:** partial sign-off on the local tip. No live GitHub or model run has happened. Linux is not run yet.

## Tip and Node

- Local `fr-main` tip: `7634c7849fb5dfe077530524bd564d4030b2e507`. The worktree branch `factory-replacement/FR-39-evidence` is at the same commit before this slice.
- Remote: `origin/factory-replacement/fr-main` is also `7634c7849fb5dfe077530524bd564d4030b2e507`. This is a local ref read, not a fetch. No push was made.
- Node: `v22.22.0` (matches `.nvmrc`), from `https://nodejs.org/dist/v22.22.0/node-v22.22.0-win-x64.zip`.
- SHA-256 of the zip, computed with `Get-FileHash`: `C97FA376D2BECDC8863FCD3CA2DD9A83A9F3468EE7CCF7A6D076EC66A645C77A`.
- Published line in `SHASUMS256.txt`: `c97fa376d2becdc8863fcd3ca2dd9a83a9f3468ee7ccf7a6d076ec66a645c77a`. The values match (case only differs).
- npm: `10.9.4`, run through the pinned `node.exe` (`npm-cli.js`).

## Runs

Command: `npm run test:factory` with the pinned node first on `PATH`, from the worktree.

| Measure | Value |
|---|---|
| Tests | 1739 |
| Pass | 1647 |
| Fail | 0 |
| Cancelled | 0 |
| Skipped | 92 |
| Todo | 0 |
| Exit code | 0 |

Skips by reason (from the `# SKIP` markers in the TAP log):

| Prefix | Count | Meaning |
|---|---|---|
| R3 | 48 | deferred to R3: the test reads a workflow, doc or other file the campaign has not ported |
| HOST | 18 | win32 cannot run it (symlinks, exec bit, shell shim); runs on Linux CI |
| L4 | 13 | pilot-only or denied command (`UNSUPPORTED_COMMAND`), internal test |
| Skid-only | 9 | Skid Patrol donor file or agent, not a Cimmeria one |
| L1 | 4 | feature switched off by D-FR7 or the autofix config |

Registry (`factory/upstream/skip-registry.json`, win32): R3 48, Skid-only 9, L1 4, L4 13, HOST 18 = 92, equal to the runtime count above. On Linux the registry expects HOST 0, so 74 skips and 1665 passes of 1739; that is what the Linux `factory` job must show. The registry comparison is by hand: `skip-registry.test.mjs` checks only the batches.

Every skipped name, grouped by prefix, is in [signoff-skips.md](signoff-skips.md) (92 names).

Other runs on the same tip, with the same pinned node:

- `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219`: `upstream manifest: ok`, exit 0. The donor SHA printed by the trace is `7979a4e`.
- `review2-probes.test.mjs` (N1, N2, N3, N4, N5 probes): 40 pass, 0 fail.
- `cli-parity.test.mjs` and `workflow-guards.test.mjs` (FR-41 parity, FR-38 guards): 29 pass, 0 fail.

## Trace per fixture

Command per row: `node factory/cli.mjs trace --fixture <file>`, exit 0 for all 26 fixtures. Columns: attempted, forwarded, effective, reads, writes (from the trace `summary`). `rejections (code)` lists the refusal codes the trace prints, one per refused step.

| Fixture | att | fwd | eff | reads | writes | wakes | rejections (code) |
|---|---|---|---|---|---|---|---|
| traces/triage-opted-in | 3 | 3 | 3 | 12 | 2 | 1 | none |
| traces/shadow-opted-in | 3 | 0 | 0 | 9 | 2 | 1 | none |
| publish/converge-replay | 3 | 3 | 3 | 16 | 2 | 1 | none |
| publish/replay | 3 | 1 | 1 | 16 | 0 | 1 | PAUSED x2 |
| publish/converge-conflict | 4 | 4 | 4 | 13 | 3 | 1 | none |
| publish/conflicting-kinds | 0 | 0 | 0 | 5 | 0 | 0 | UNSUPPORTED_KIND |
| publish/late-invalid | 2 | 2 | 2 | 10 | 1 | 1 | LABEL_NOT_ALLOWED |
| publish/failwrite-recovery | 4 | 4 | 3 | 19 | 3 | 1 | none |
| publish/interrupt-after-result | 6 | 5 | 5 | 24 | 3 | 2 | PAUSED |
| publish/interrupt-after-first-remove | 6 | 5 | 5 | 24 | 3 | 2 | PAUSED |
| publish/interrupt-after-add | 6 | 5 | 5 | 24 | 3 | 2 | PAUSED |
| publish/interrupt-after-marker | 4 | 4 | 4 | 18 | 3 | 1 | DUPLICATE_EVENT |
| publish/interrupt-ambiguous | 6 | 5 | 5 | 26 | 3 | 2 | PAUSED |
| publish/approver-demoted | 2 | 1 | 1 | 11 | 0 | 1 | UNAUTHORIZED_APPROVAL |
| publish/body-edited-after-route | 2 | 1 | 1 | 11 | 0 | 1 | STALE_APPROVAL |
| publish/closed-after-route | 2 | 1 | 1 | 11 | 0 | 1 | STALE_APPROVAL |
| publish/publish-optin-removed | 2 | 1 | 1 | 10 | 0 | 1 | NOT_OPTED_IN |
| publish/publish-pause-unreadable | 2 | 1 | 1 | 11 | 0 | 1 | PAUSED |
| publish/publish-paused-after-route | 2 | 1 | 1 | 11 | 0 | 1 | PAUSED |
| publish/publish-regenerated | 2 | 1 | 1 | 11 | 0 | 1 | STALE_APPROVAL |
| lifecycle/bot-own-events | 3 | 3 | 3 | 12 | 2 | 1 | BOT_LOOP x2 |
| lifecycle/edit-reopen | 0 | 0 | 0 | 15 | 0 | 0 | STALE_APPROVAL |
| lifecycle/optin-sequence | 3 | 3 | 3 | 20 | 2 | 1 | DUPLICATE_EVENT, NOT_OPTED_IN, UNSUPPORTED_ROUTE |
| lifecycle/prelabeled-history-delayed | 3 | 3 | 3 | 15 | 2 | 1 | UNAUTHORIZED_APPROVAL |
| lifecycle/readd-new-generation | 4 | 4 | 4 | 23 | 2 | 2 | DUPLICATE_EVENT |
| lifecycle/revoked-delayed | 3 | 3 | 3 | 15 | 2 | 1 | NOT_OPTED_IN, UNSUPPORTED_ROUTE |

Notes:

- `writes` is the apply step's planned writes; `fwd` is what the fake received, including the route claim POST, and equals the N1 write count (triage-opted-in: 12 reads and fwd 3 = N1 12 and 3).
- `publish/replay`: the apply is refused PAUSED and so is its replay; 0 apply writes are sent; the one forwarded request is the route claim POST. The completed-replay case is `publish/converge-replay` and the test `N1 completed replay forwards 0 writes`.
- `publish/publish-paused-after-route`, `publish-pause-unreadable`: 0 apply writes.
- Trace `reads` and `writes` are the trace tool's own counts. They are not the live request counts of the N1 probes below.

## Request counts (N1), from the `review2-probes` printed lines

| Flow | Before FR-33.2 | After FR-33.2 | This run | Budget (D-FR29) | Result |
|---|---|---|---|---|---|
| fresh triage | 12 reads + 2 writes | 9 + 2 | 12 + 3 | at most 15 | pass, at the budget, 0 headroom |
| conflicting kind | 15 + 3 | 10 + 3 | 13 + 4 | at most 20 | pass, 3 spare |
| completed replay | - | 12 + 2, 0 replay writes | 16 + 3, 0 replay writes | 0 writes on replay | pass |
| unrelated label | 4 requests | 0 | 0 + 0 | 0 requests | pass |
| paused publication | - | 8 reads, 0 writes | 11 + 1, 0 apply writes | 0 apply writes | pass |
| apply approval read | 3 reads | 1 read | 6 + 2, with 1 issue read | 1 issue read, pause read before each write | pass |
| rate-limited run | - | - | 0 model calls | 0 model calls | pass (test `N1 rate-limited run makes 0 model calls`) |

The counts come from the loopback fake's request log (`fake.log`), not from the `::notice::factory api` exit line.

Before and after FR-33.2 figures are the FR-33.2 coder report's counts (`-` where it measured none); the review's earlier 32 requests per fresh triage at `358ba01cd` (25 reads, 7 writes, astra-review-2.md row N1) is not a cell. For fresh triage this run is higher than after FR-33.2 by one read each from FR-34.2, FR-41.2 and FR-33.3 (golden `summary.reads` 9, 10, 11, 12) and by one write from FR-33.3 (the route claim POST).

## Emergency stop, approval and failure injection

Mapping (test names from `factory/tests/cimmeria/review2-index.test.mjs`; the index checks each name exists once; all probes pass):

| Row | Test |
|---|---|
| N2 paused at route | `N2 paused variable at route: 0 wakes` |
| N2 paused before model | `N2 pause after route: run stops before the model (0 model calls)` |
| N2 paused at publication | `N2 pause at publication: 0 writes, result preserved` |
| N2 pilot start refused | `N2 pilot start comment refused: no wake` |
| N2 unpause, redelivery | `N2 unpause and redelivery wakes once` |
| N5 closed issue | `N5 closed issue: no wake and no publication` |
| N5 edited body | `N5 body changed after routing: STALE_APPROVAL at publication` |
| N5 demoted approver | `N5 approver lost the role: UNAUTHORIZED_APPROVAL at publication` |
| N3 duplicate delivery | `N3 two deliveries before the first result: one claim owns, one model call` |
| N3 expired claim | `N3 expired claim without completion is interrupted, not duplicate` |
| N4 after model result | `N4 interrupted after the model result: recovery publishes the preserved result, 0 model calls` |
| N4 after first label removal | `N4 interrupted after the first label removal: recovery finishes the rest` |
| N4 after label addition | `N4 interrupted after the label addition: recovery publishes the marker only` |
| N4 after completion marker | `N4 interrupted after the marker: recovery writes nothing` |
| N4 ambiguous response | `N4 ambiguous write response: state is read before any retry` |

Trace counts for the five N4 injections (`node factory/cli.mjs trace --fixture factory/tests/fixtures/cimmeria/publish/interrupt-<name>.json`). Counts are forwarded writes per run, including the claim POST; the ops are the writes after the claim.

| Injection | First run writes (ops sent) | Recovery writes (ops sent) | Final claim state |
|---|---|---|---|
| after the model result | 1 (none) | 4 (removeLabel, addLabels, updateComment) | Completed |
| after the first label removal | 2 (removeLabel) | 3 (addLabels, updateComment) | Completed |
| after the label addition | 3 (removeLabel, addLabels) | 2 (updateComment) | Completed |
| after the completion marker | 4 (removeLabel, addLabels, updateComment) | 0 (DUPLICATE_EVENT) | Completed |
| ambiguous response | 2 (removeLabel; the first run then pauses) | 3 (addLabels, updateComment) | Completed |

Model calls on recovery: 0 with a preserved result (`N4 recovery with a preserved result: 0 model calls and the preserved result is the output`), 1 without one (`N4 recovery without a preserved result spawns the model once`). The five interrupt tests use the trace, which has no model, so they assert no model count.

N2 and N5 cases (printed `# N2` and `# N5` lines of `review2-probes`, and the trace for the rest):

| Case | Wakes | Model calls | Writes |
|---|---|---|---|
| paused at route | 0 | 0 | 0 (1 read) |
| paused before the model | 1 | 0 | 1 (the route claim) |
| paused at publication | 1 | not counted (the test supplies the result) | 0 apply writes; result kept, publishes after unpause |
| closed issue at route | 0 | 0 | 0 (STALE_APPROVAL, 5 reads) |
| closed after route | 1 | 0 | 0 apply writes (STALE_APPROVAL) |
| edited body | 1 | 0 | 0 apply writes (STALE_APPROVAL) |
| demoted approver | 1 | 0 | 0 apply writes (UNAUTHORIZED_APPROVAL) |

The test `N5 run refuses a closed, edited or demoted approval before the model` asserts 0 model calls for the three post-route cases.

Model error: `capabilities.test.mjs`, `a non-zero claude exit records failed with 1 model call` (existing test; no new test added).

N6 (CI gate): the tests already exist from FR-38.2 (merged) and are mapped here, no test added: `tools/ci-runners/test_classify_changes.py` `ChangesJobMain.test_rename_out_of_factory_requires_factory_tests` and `..._on_merge_group`; `tools/ci-runners/test_workflow_policy.py` `WorkflowPolicy.test_gate_rejects_skipped_factory_when_required`. Run: `python -m unittest test_workflow_policy test_classify_changes` from `tools/ci-runners`: 30 tests, OK.

Revert proofs (temporary mutations, originals restored, `git status` clean): the classifier without `previous_filename` fails both classifier tests (failures=2); the gate without the factory rule fails `test_gate_rejects_skipped_factory_when_required` (failures=1).

## CLI equals trace (FR-41)

From the `cli-parity <fixture>: N writes, trace forwarded M` lines of `cli-parity.test.mjs` (all seven pass):

| Fixture | CLI writes / trace forwarded |
|---|---|
| traces/triage-opted-in | 3 / 3 |
| lifecycle/bot-own-events | 3 / 3 |
| lifecycle/edit-reopen | 0 / 0 |
| lifecycle/optin-sequence | 3 / 3 |
| lifecycle/prelabeled-history-delayed | 3 / 3 |
| lifecycle/readd-new-generation | 4 / 4 |
| lifecycle/revoked-delayed | 3 / 3 |

## Workflow guard contexts (FR-38)

The 11 contexts of `workflow-guards.test.mjs:59-71` and their routing (`true` in the test is self-hosted, `false` is hosted):

| Context | Routing |
|---|---|
| same-repo PR | self-hosted |
| PR synchronize | self-hosted |
| fork PR | hosted |
| dependabot | hosted |
| factory head_ref | hosted |
| factory push | hosted |
| fr-main integration PR | self-hosted |
| merge queue (D-FR21) | self-hosted |
| push to main | self-hosted |
| workflow_dispatch on main | self-hosted |
| schedule | self-hosted |

## Runner matrix

| Runner | What ran | Result |
|---|---|---|
| Windows 11, Node 22.22.0 (this run) | `test:factory`, sync check, trace, probes, parity, guards | pass; 92 skips as above |
| Linux CI (`factory` job in `ci`) | the 18 HOST skips | not run yet; first run when the campaign PR exists (D-FR15) |

Linux is not claimed. The HOST rows are not run on Windows.

## Gating and notice

- `ci gate` and the `factory` job: the FR-38 guard file passes on Windows (29 with parity). The gate's skipped-`factory` rule is covered by the N6 test above.
- `factory/upstream/NOTICE.md` status line: `Status: pending owner decision D-FR24 (licence basis: written rights-holder permission)` (changed after the signoff run, by campaign review fix N2, from `pending owner confirmation (D-FR17)`; still pending).

## Open decisions

- D-FR28 (approval input normalisation) and D-FR29 (request budgets) remain open for the owner.
- D-FR21 (runner trust for merge groups and `factory-replacement/*`) stays open; the N6 rename and gate rules are covered.
- D-FR24 (licence basis, blocks shipping together with D-FR15): open. `NOTICE.md` stays pending until written rights-holder permission exists.
- FR-34 ruling follow-up: the pilot needs `addable` and `owned` widened for blocker, halted and duplicate.
- D3, R3, R4 follow-ups: recorded, no code change in this slice. D3 (the request meter classifies GraphQL by a leading `mutation`, so a write can count as a read; `guard.mjs` is unchanged and fail-closed): telemetry only, accepted for R1; a later packet that already lists `guard.mjs` reuses its classifier (FR-33.2 ruling). D4 (the exit notice counts one read per `paged` call; the W5c ruling calls this D3): telemetry only, accepted for R1. D5 (shadow converge costs 2 reads where triage dropped from 3 to 1): noted, no change. R3 (a result that failed `acceptResult` must not be kept as the preserved recovery result): entry condition for the R3 campaign (FR-23 note). Also an R3 entry condition: the preserved result is kept as a workflow artifact (FR-33.5). R4 (`approvalRecord(issue, 'triage')` hard-coded, non-triage scope empty): entry condition for the R4 campaign (W5c ruling 1, D4); pilot is off in R1.
- Carried to the campaign review or R4: the manifest `localChanges.L4` summary named only FR-22 (widened by campaign review fix N4); `DUPLICATE_EFFECT` (F-31b) cannot fire from the CLI because it passes no `existingTexts`; `triagedSince` needs a `completed` claim, so pilot and shadow completion evidence is an R4 item; the N6 Python tests run in the `contracts` job, not in `npm run test:factory`.
