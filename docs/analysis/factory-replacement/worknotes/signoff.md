# Review-3 two-host sign-off evidence (FR-51)

`<donor>` is the local checkout of the donor repository.

Evidence for the review-3 wave (FR-43 to FR-50) at the tested SHA. FR-51 changes no production code. It adds the review-3 test index (49 names, with a reverse check) and this record. The amendment for the fourth review ([astra-review-4.md](astra-review-4.md#what-fr-51s-coder-must-be-told)) raised the index from 44 to 49 names, added the CI runner tests, and replaced the totals with measured ones. The FR-39 sign-off (`7634c7849`) is kept in git history.

## Tested SHA and hosts

- Tested SHA: `266a4cb01` (`FR-51 review fixes, pass 2`), branch `factory-replacement/FR-51-evidence-index`. It is the index commit `b9cb67289` plus one regex change in `factory/tests/cimmeria/review3-index.test.mjs` (the reverse check also matches `test.skip`, `test.todo`, `test.only` and `it(`) and sign-off edits. The first run of this amendment was at `b9cb67289`, on both hosts; its totals were the same as below. The packet's branch label `factory-replacement/FR-51-signoff` was not used; the worktree branch governs. The sign-off commit that carries this file changes docs only.
- Windows: Windows 11 Pro for Workstations 10.0.26300, Node `v22.22.0`, in a fresh local clone detached at the tested SHA (not the worktree). A full v22.22.0 distribution was prepended to `PATH` for the run. The default `PATH` node is `v22.23.2` and was not used.
- Linux: WSL Ubuntu, Node `v22.22.0` at `~/.local/node-v22.22.0/bin/node`, placed first on `PATH` for the run (environment only, no file changed).
- Linux clone: `git clone --depth 10 --branch factory-replacement/FR-51-evidence-index` of the local main repository, into a fresh directory on the WSL ext4 file system, then `git checkout --detach` to the tested SHA. The worktree itself was not cloned, because its `.git` file holds a Windows path that WSL cannot follow; the branch ref is shared through the main repository. `git log -1 --format=%H` printed `266a4cb015fd17f355575e0e50ec69d8d6d2d7b5`, equal to the tested SHA.

## Totals

| Host | tests | pass | fail | skip | todo | Log |
|---|---|---|---|---|---|---|
| Windows (Node 22.22.0) | 1813 | 1721 | 0 | 92 | 0 | `.claude/reports/factory-replacement/FR-51-r3-win.txt` (local) |
| Linux (WSL Node 22.22.0) | 1813 | 1739 | 0 | 74 | 0 | `.claude/reports/factory-replacement/FR-51-r3-linux.txt` (local, home path redacted) |

Baseline before the index (review 4 ruling, same tip without the index commit): 1809 tests, 1717 pass, 0 fail, 92 skip, 0 todo. The index file adds 4 tests, so the measured totals are 1813. Commands: `npm run test:factory` on each host, at the tested SHA. Both runs exited 0 with 0 cancelled.

## CI runner tests

Run from the repository root of the Windows clone at the tested SHA, with `python -I` (Python 3.13.0):

| Test file | Tests | Result | Exit |
|---|---|---|---|
| `tools/ci-runners/test_classify_changes.py` | 20 | OK | 0 |
| `tools/ci-runners/test_workflow_policy.py` | 10 | OK | 0 |

## Index

`factory/tests/cimmeria/review3-index.test.mjs` lists 49 `AR3.*` names: the 37 in packets-w6.md, the 7 in wave6b-ruling.md (D3) and fr-50-ruling.md, and the 5 in astra-review-4.md. Each name must appear exactly once across the review-3 test files, `meter.test.mjs`, `reference-scan.test.mjs` and `ownership.test.mjs`. A reverse check fails on any `AR3.` test declaration that the index does not list. It passes on both hosts at the tested SHA (4 of 4 tests: the presence check, the 37+7+5 once-each check, the exactly-once check and the declaration check).

Revert proofs, run on Node 22.22.0 in a scratch clone detached at the tested SHA (deleted afterwards; the worktree was not changed). Command each time: `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review3-index.test.mjs`, restoring with `git checkout -- factory/tests/cimmeria` between runs:

- Baseline, no change: `# pass 4`, `# fail 0`.
- Five declaration forms, each appended alone to `review3-stop.test.mjs`, with the current regex. Each gave `# pass 3`, `# fail 1`, failing `every AR3 test declaration is in the index` with `"<name>" is declared but not listed in the index`:
  - `test.skip('AR3.5 skipped unlisted probe', ...)`
  - `test.todo('AR3.5 todo unlisted probe', ...)`
  - `test.only('AR3.5 only unlisted probe', ...)`
  - `it('AR3.5 it unlisted probe', ...)`
  - `test('AR3.5 plain unlisted probe', ...)`
- Mapped name renamed: `AR3.5 finalize after a deferred stop writes 0` became `... writes zero` in `review3-stop.test.mjs`. `# pass 2`, `# fail 2`: `"AR3.5 finalize after a deferred stop writes 0" appears 0 times across the review-3 test files`, and the reverse check fails on `"AR3.5 finalize after a deferred stop writes zero" is declared but not listed in the index`.
- Old regex (`` /\btest\(\s*(['"`])(AR3\..*?)\1/g ``) put back, then `test.skip('AR3.5 skipped unlisted probe', ...)` appended: `# pass 4`, `# fail 0`. The old regex does not see the declaration, so the reverse check passes. This is the gap the current regex closes.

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

No skip was added or removed. The HOST skips are Windows-only by design.

## Checkpoint-resume tests (Linux proof)

On Linux, these pass (`ok` in the log): `cmdRun resumes an identical pin`, `cmdRun restore-start (the #85 fixture)`, `cmdRun with a PR head that moved`, `cmdRun refused by the contract`, `cmdRun with no resolution file`, and `buildPrompt: a resumed implementer ...`. This is the R3 entry condition's Linux proof, and it comes from the Linux run at the tested SHA. On Windows the five `cmdRun` cases are skipped (HOST) and `buildPrompt: a resumed implementer ...` passes.

## Probe map (Astra review 3)

Each of the nine probe lines in [astra-review-3.md](astra-review-3.md#probe-map-the-nine-failed-expectations) has its native test. Each reports `ok` on both hosts at the tested SHA:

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

The budget tests (`N1 ...` and `AR3.6 full flow ...`) also report `ok` on both hosts.

## Request matrix

Counts come from the `# N1` lines in both logs at the tested SHA (identical on both hosts) and from `factory/tests/cimmeria/budgets.mjs` (`BUDGET`, D-FR35 owner ratification pending). `MEASURED` was not changed.

| Flow | reads | writes | total | BUDGET | Within budget |
|---|---|---|---|---|---|
| route plus apply, fresh triage (N1 fresh triage) | 15 | 3 | 18 | 20 | yes |
| route plus apply, conflicting kind (N1 conflicting kind) | 16 | 4 | 20 | 22 | yes |
| full flow, fresh triage (N1 full-flow fresh triage) | 23 | 3 | 26 | 30 | yes |
| full flow, conflicting kind (N1 full-flow conflicting kind) | 24 | 4 | 28 | 32 | yes |

## Upstream manifest

`node factory/upstream/sync.mjs check --donor <donor>` printed `upstream manifest: ok` (exit 0), on Node 22.22.0, in the Windows clone at the tested SHA.

## Open decisions

- D-FR15: open (owner-pending).
- D-FR21: open (owner-pending).
- D-FR24 (licence): open (owner-pending).
- D-FR35 (budget values): coded defaults 20/22 and 30/32 in `budgets.mjs`; owner ratification pending.
- D-FR37: the gate is an R3 entry condition (pause 404 unchanged, R3-g); open.

## Wave 7 (review 5)

Evidence for the review-5 wave (FR-53 to FR-66) at the tested SHA. FR-58 changes no production code. It adds the review-5 test index (`factory/tests/cimmeria/review5-index.test.mjs`, 84 names, with a reverse check) and this record.

## Wave 7 tested SHA and hosts

- Tested SHA: `b1ab825eb`, the review-5 index commit. The run was made in the FR-58 worktree at that commit.
- Windows: Windows 11 Pro for Workstations 10.0.26300, Node `v22.22.0` from the Windows distribution under the Temp folder, placed first on `PATH` for the run. The default `PATH` node is `v22.23.2` and was not used. The suite was run as `node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"` with that binary, the command behind `npm run test:factory`. `npm run` with the prepended `PATH` exited 1 with no output in this environment, so it was not used for the counts.
- Linux: Linux leg not run for wave 7, so the first hosted-Linux run of the `factory` job is also the first Linux run of all of wave 7. The production change on the checkpoint path since FR-51 is FR-64's `agentEnv` postcondition (`factory/cimmeria/agent-env.mjs`, called from `factory/commands/run.mjs:320`). It runs after the forbidden-variable strip, so it cannot fire and the output is unchanged; FR-51's Linux run stands.

## Wave 7 totals

| Host | tests | pass | fail | skip | todo | Log |
| --- | --- | --- | --- | --- | --- | --- |
| Windows (Node 22.22.0) | 1902 | 1810 | 0 | 92 | 0 | `.claude/reports/factory-replacement/FR-58-win.txt` (local) |

Against FR-51's Windows run (1813 tests, 1721 pass, 0 fail, 92 skip): +89 tests, +89 pass, skip unchanged. The delta is exactly the 13 new `review5-*.test.mjs` files and nothing else: 84 `AR5.` tests, the 4 index tests, and 1 other test in `review5-finalize.test.mjs` ("FR-57 finalize survives a stop report that cannot be built"), 89 in all. No existing test changed.

Skips by prefix (Windows, from the `# SKIP` reasons in the log): R3 48, Skid-only 9, L1 4, L4 13, HOST 18. Total 92, the same as the expected Windows column. No skip was added or removed.

## Budget counts

Counts come from the `# N1` lines in the Windows log and from `factory/tests/cimmeria/budgets.mjs` (`BUDGET`, D-FR35 owner ratification pending). `MEASURED` was not changed.

| Flow | reads | writes | total | BUDGET | Within budget |
| --- | --- | --- | --- | --- | --- |
| route plus apply, fresh triage (N1 fresh triage) | 15 | 3 | 18 | 20 | yes |
| route plus apply, conflicting kind (N1 conflicting kind) | 16 | 4 | 20 | 22 | yes |
| full flow, fresh triage (N1 full-flow fresh triage) | 23 | 3 | 26 | 30 | yes |
| full flow, conflicting kind (N1 full-flow conflicting kind) | 24 | 4 | 28 | 32 | yes |

The counts are unchanged against the FR-51 record.

## Wave 7 upstream manifest

`node factory/upstream/sync.mjs check --donor <donor path>` printed `upstream manifest: ok` (exit 0), on Node 22.22.0, in the FR-58 worktree at the tested SHA.
