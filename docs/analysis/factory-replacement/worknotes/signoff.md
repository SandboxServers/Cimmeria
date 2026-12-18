# Review-3 two-host sign-off evidence (FR-51)

Evidence for the review-3 wave (FR-43 to FR-50) at the tested SHA. FR-51 changes no production code; it adds the index test and this record. The FR-39 sign-off (`7634c7849`) is kept in git history.

## Tested SHA and hosts

- Tested SHA: `358c3682c5bf6fc5e35ed9b3f8c75e85ed7262c5` (`test(factory): the review-3 test index (FR-51)`), branch `factory-replacement/FR-51-evidence-index`. The packet's branch label `factory-replacement/FR-51-signoff` was not used; the worktree branch governs.
- Windows: Windows 11 Pro for Workstations 10.0.26300, Node `v22.22.0` (the pinned version; `node --version` printed `v22.22.0`). The Node binary was an existing full v22.22.0 distribution, prepended to `PATH` for the run. The default `PATH` node is `v22.23.2` and was not used.
- Linux: WSL Ubuntu, Node `v22.22.0` at a user-local path, run directly as `node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"`.
- Linux clone: `git clone --depth 1 --branch factory-replacement/FR-51-evidence-index` from the Windows repo into a Linux-native directory. Its `git log -1 --format=%H` printed `358c3682c5bf6fc5e35ed9b3f8c75e85ed7262c5`, equal to the tested SHA.

## Totals

| Host | tests | pass | fail | skip | todo | Log |
|---|---|---|---|---|---|---|
| Windows (Node 22.22.0) | 1812 | 1720 | 0 | 92 | 0 | `.claude/reports/factory-replacement/FR-51-win.txt` (local) |
| Linux (WSL Node 22.22.0) | 1812 | 1738 | 0 | 74 | 0 | `.claude/reports/factory-replacement/FR-51-linux.txt` (local, home path redacted) |

Baseline before the index test (same fr-main tip, Windows): 1809 tests, 1717 pass, 0 fail, 92 skip.

First Linux attempt: 1812 tests, 1734 pass, 4 fail, 74 skip. The four failures were `spawnSync node ENOENT` in `escape.test.mjs` (`cli: escape candidates ...`) and three `infra-wiring.test.mjs` cases. The tests spawn `node` by name, and the WSL shell `PATH` did not contain the user-local Node. The rerun put the Node 22.22.0 `bin` directory first on `PATH` (environment only, no file changed) and gave 0 failures. The Linux result above is that rerun.

## Skip registry

Skips counted by prefix from the `# SKIP` reasons in each log, against the `7634c7849` sign-off (R3 48/48, Skid-only 9/9, L1 4/4, L4 13/13, HOST 18/0, as Windows/Linux):

| Prefix | Windows | Linux | Expected (Win/Linux) | Delta |
|---|---|---|---|---|
| R3 | 48 | 48 | 48/48 | none |
| Skid-only | 9 | 9 | 9/9 | none |
| L1 | 4 | 4 | 4/4 | none |
| L4 | 13 | 13 | 13/13 | none |
| HOST | 18 | 0 | 18/0 | none |
| Total | 92 | 74 | 92/74 | none |

No skip was added or removed. Linux has 74 skips, as expected. The HOST skips are Windows-only by design.

## Request matrix

The measured counts come from `N1` and `AR3.6 full flow` lines in both logs (identical on both hosts) and from `factory/tests/cimmeria/budgets.mjs`. `MEASURED` was not changed in FR-51, and FR-51 changes no production code.

| Flow | reads | writes | total | BUDGET | Within budget |
|---|---|---|---|---|---|
| route plus apply, fresh triage (`N1 fresh triage`) | 15 | 3 | 18 | 20 | yes |
| route plus apply, conflicting kind (`N1 conflicting kind`) | 16 | 4 | 20 | 22 | yes |
| full flow, fresh triage (`N1 full-flow fresh triage`) | 23 | 3 | 26 | 30 | yes |
| full flow, conflicting kind (`N1 full-flow conflicting kind`) | 24 | 4 | 28 | 32 | yes |

Before and after: the values before FR-51 were the same 15/3, 16/4, 23/3 and 24/4 that the wave 6b ruling required to hold after FR-50. FR-50 moved the trace golden `triage-opted-in.trace.json` reads from 12 to 15 (fr-50 ruling (a)); FR-51 moves nothing.

## Probe map (Astra review 3)

Each of the nine probe lines in [astra-review-3.md](astra-review-3.md#probe-map-the-nine-failed-expectations) has its native test. Both hosts run the whole suite with 0 failures, so each named test passes on both hosts at the tested SHA. The base-red result (each test failing at the pre-fix base) was established by the packet that added the test and is not re-run here.

| Probe line | Test | Windows | Linux |
|---|---|---|---|
| FAIL expired apply | AR3.2 an apply after the claim expired writes 0 | pass | pass |
| FAIL missing before model | AR3.2 a claim-less triage run stops before the model | pass | pass |
| FAIL missing apply | AR3.2 a claim-less triage apply writes 0 | pass | pass |
| FAIL completed apply | AR3.2 a completed generation writes 0 for a different result | pass | pass |
| FAIL late-edit after live body change | AR3.3 a late edited delivery after a live body change wakes nothing | pass | pass |
| FAIL mid-close apply | AR3.4 an issue closed after the label write gets no completion PATCH | pass | pass |
| FAIL deferred apply | AR3.5 a deferred stop's apply writes 0 and records disposition deferred | pass | pass |
| FAIL recovered summary appears once | AR3.5 pause, stop, unpause, apply, TTL, recovery publishes one summary and one completed claim | pass | pass |
| FAIL late-label after live body change | AR3.3 a late labeled delivery after a live body change wakes nothing | pass | pass |

## Checkpoint-resume tests (Linux proof)

The five `cmdRun` checkpoint-resume cases in `factory/tests/checkpoint-resume-run.test.mjs` that failed on Linux in the review (`runImplementer` stopped at the capability check) now pass on Linux: `cmdRun resumes an identical pin`, `cmdRun restore-start (the #85 fixture)`, `cmdRun with a PR head that moved`, `cmdRun refused by the contract`, and `cmdRun with no resolution file`. `buildPrompt: a resumed implementer ...` also passes. The Linux run shows them `ok`. This is the R3 entry condition's Linux proof.

## Index

`factory/tests/cimmeria/review3-index.test.mjs` asserts that the 37 `AR3.*` names from packets-w6.md and the 7 names from wave6b-ruling.md D3 and fr-50-ruling.md each appear exactly once across the review-3 test files. It passes on both hosts. Its revert proof (rename of `AR3.5 finalize after a deferred stop writes 0`) fails with `appears 0 times`.

## Open decisions

- D-FR15: open (owner-pending).
- D-FR21: open (owner-pending).
- D-FR24 (licence): open (owner-pending).
- D-FR35 (budget values): coded defaults 20/22 and 30/32 in `budgets.mjs`; owner ratification pending.
- D-FR37: the gate is an R3 entry condition (pause 404 unchanged, R3-g); open.
