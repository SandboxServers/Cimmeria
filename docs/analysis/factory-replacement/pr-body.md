# Campaign PR body (DRAFT, not opened)

> **Type:** Reference · **Audience:** The owner, who alone opens it (D-FR15) · **Updated:** 2026-12-19
> **Companions:** [ledger](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/README.md), [resume card](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/RESUME.md), [sign-off](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md), [skip names](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/signoff-skips.md), [#2351 note](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md)
>
> Draft only. No PR exists and nothing has been merged to `main`. The owner's decisions of 2026-12-19 settle D-FR15 (`ops` opens the PR after the wave 7 campaign review; the owner merges) and D-FR24 (an attribution-only notice; it no longer blocks the merge).

## Summary

The Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) is retired and an offline port of the Skid Patrol Node factory (`factory/`) replaces it. The port is **inert**: no live GitHub or model call has ever run, there is no Actions wiring and no GitHub App, the pilot is disabled, and activation is owner-only. The #2351 safeguards are carried on their own ([note](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md)).

- Branch: [`factory-replacement/fr-main`](https://github.com/SandboxServers/Cimmeria/tree/factory-replacement/fr-main) (pushed as a branch only; no PR; opening the PR is the owner's call, D-FR15). The wave 7 tip is `227bd7837`.
- Wave 7 tested code SHA: `b1ab825eb` (the review-5 index commit). Since then: the FR-59 docs commits (no code, test or manifest) and `3b46afdd9`, which changes one test file (`review5-remedies.test.mjs`: the oracle becomes a literal 18-entry `C36_TO_CLEAR` object; the test count is unchanged). The full suite was last recorded at `e11f3ae64` (1902 tests, 1810 pass, 92 skip, 0 fail); it was not re-recorded at `227bd7837`.
- Earlier tested code SHA: `266a4cb01` (`FR-51 review fixes, pass 2`: the FR-51 index commit `b9cb67289` plus one regex change in `review3-index.test.mjs`; the commits after it change docs only).
- Rollback SHA: `9a02a3691335915716bf019af0dd923fab144376` (`origin/main` at planning). Rollback after merge is `git revert` of the campaign squash commit on `main`; `9a02a369...` is the content of `main` before the campaign (remote `main` equals it on 2026-12-19). The old Python factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) returns with the revert.
- The independent reviews are reconciled in [astra-review.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review.md), [astra-review-2.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-2.md), [astra-review-3.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-3.md) and [astra-review-4.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md).

Wave 6 (reviews 3 and 4):

- **Waves 6a and 6b (FR-43 to FR-50)** close the review-3 findings in code: one ownership verdict for `run` and every publication write, a terminal check before the completing PATCH, physical request metering, and `finalize` that publishes nothing outside pilot and reports a deferred run as `disposition=deferred` (D-FR38).
- **FR-51** adds the review-3 test index (49 names with a reverse check) and records the two-host run on the tested SHA.
- **FR-52** corrects the architecture doc: the pause is read before every write, authorization is rechecked at completion, and intermediate writes may already have happened. No atomicity is claimed beyond the gate verdict.
- Each live gate is an entry condition for R2, R3 or R4, not a defect in this release: [astra-review-3.md § Live activation gates](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-3.md#live-activation-gates) and [astra-review-4.md § Entry conditions](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md#entry-conditions) and [astra-review-5.md § Entry conditions](https://github.com/SandboxServers/Cimmeria/blob/227bd7837/docs/analysis/factory-replacement/worknotes/astra-review-5.md#entry-conditions) and [gh-aw-borrow-ruling.md](https://github.com/SandboxServers/Cimmeria/blob/227bd7837/docs/analysis/factory-replacement/worknotes/gh-aw-borrow-ruling.md).
- Wave 7 (review 5): the completing write now rechecks the claim lease after its last read (FR-53); a stop report and a `success` output say whether a run really finished and how to resume (FR-55, FR-57); transient failures and paused work have deterministic, model-free decisions that nothing runs yet, with no automatic retry after a possible write and Claude limits held until a person acts (FR-54, FR-56, FR-62); every halt or blocker label says how to resume (FR-61); remedies and a status block are ready for a later writer (FR-65, FR-66).

## Tested versus never run live

**Tested.** On Node 22.22.0, `npm run test:factory` ran on two hosts (figures from [signoff.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md)). Wave 7 was run on Windows at the tested SHA `b1ab825eb`:

| Host | tests | pass | fail | skip | todo |
|---|---|---|---|---|---|
| Windows 11, wave 7 (`b1ab825eb`) | 1902 | 1810 | 0 | 92 | 0 |
| Linux (WSL Ubuntu, ext4 clone), FR-51 (`266a4cb01`) | 1813 | 1739 | 0 | 74 | 0 |

Wave 7 added 89 tests over FR-51's Windows run (the 13 new `review5-*.test.mjs` files, 84 `AR5.` names and the index tests) and no skip. The Linux leg was not run for wave 7; the FR-51 Linux run stands for the code it covered. The CI runner tests passed on Windows with `python -I` at `266a4cb01`: `test_classify_changes.py` 20 tests and `test_workflow_policy.py` 10 tests. `sync.mjs check --donor` printed `upstream manifest: ok` at `b1ab825eb`. The nine review-3 probe lines each have a native test that passes on both hosts. The five checkpoint-resume cases pass on Linux and skip on Windows (HOST).

**Never run live.** Any GitHub or model call; the Actions wiring; the App; the live ruleset (the sandbox cannot read it). Nothing is activated: no secret, runner or live workflow exists. The `factory` job in `ci` on hosted Linux has not run on this branch: the Linux result above is a WSL run, not a hosted run. The HOST-prefixed cases skip on win32 and have never run on a Windows runner.

### Skips by reason

Compared with FR-51's Windows run (92 skips): wave 7 added and removed no skip; the total stays 92.

| Prefix | Windows | Linux | Meaning |
|---|---|---|---|
| R3 | 48 | 48 | Reads a workflow, doc or file that this campaign did not port |
| HOST | 18 | 0 | win32 cannot run it |
| L4 | 13 | 13 | Pilot-only or denied command; 8 have FR-35 internal tests |
| Skid-only | 9 | 9 | Donor file or agent Cimmeria does not carry |
| L1 | 4 | 4 | Switched off by D-FR7 or the autofix config |
| **Total** | **92** | **74** | The registry equals the runtime count |

## Request counts (from [signoff.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md))

Counts from the `# N1` lines of both logs (identical on both hosts) against `factory/tests/cimmeria/budgets.mjs`. The coded budgets 20/22 and 30/32 are defaults; the owner's values are pending (D-FR35).

| Flow | reads | writes | total | Coded budget | Within |
|---|---|---|---|---|---|
| Route plus apply, fresh triage | 15 | 3 | 18 | 20 | yes |
| Route plus apply, conflicting kind | 16 | 4 | 20 | 22 | yes |
| Full flow, fresh triage | 23 | 3 | 26 | 30 | yes |
| Full flow, conflicting kind | 24 | 4 | 28 | 32 | yes |

## Gating

`ci gate` needs the `factory` job; there is no new required check (D-FR23). The job refuses to be skipped when the classifier says factory tests are required, and renames out of `factory/` count under both names, on a PR and in a merge group.

## Doc-update-map rows touched

- Row "The Node factory under `factory/**` or an input of the `factory` job" (FR-25).
- Row "CI workflow triggers or gating" (FR-25).
- Row "Project status, gap analysis, or roadmap": [project-status.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/project-status.md) has one factory row. The gap analysis has no factory row: tools are not gap-analysis areas.
- Row "UAT steps for a restored system": [unified-uat.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/guides/unified-uat.md#event-factory-live-run-owed) has the owed live checks, marked not run.

## Owner-only actions

| Decision | Status and what the owner does |
|---|---|
| D-FR15 | **Decided (owner, 2026-12-19).** `ops` opens the campaign PR after the wave 7 campaign review; the owner merges |
| D-FR24 | **Decided (owner, 2026-12-19): an attribution-only notice.** `factory/upstream/NOTICE.md` says so; it does not block the merge |
| D-FR16 | **Decided.** The owner closes #2351 with the drafted note pointing at `factory-replacement/fr-main` |
| D-FR17 | Superseded by D-FR24 (the `NOTICE.md` text) |
| D-FR18 | **Decided (owner, 2026-12-19).** The GitHub App is created later by the owner, without `workflows` permission or a ruleset bypass |
| D-FR19 | **Decided (owner, 2026-12-19).** Opt-in label, approver roles and first live mode |
| D-FR20, D-FR23 | **Decided.** Default: a `factory` job inside `ci` that `ci gate` needs, no new required check. Before merging, the owner checks that the `main` ruleset (24891672) still requires only `ci gate` |
| D-FR28, D-FR29 | **Decided (owner, 2026-12-19).** Reapproval policy and claim TTL |
| D-FR35 | **Open (deferred by the owner).** The API budget values; the coded defaults above wait for ratification, and no paid turn runs until they are set |
| D-FR37, D-FR39 to D-FR41, D-FR40a | **Decided (owner, 2026-12-19).** Pause variable, model runtime, approved context and the related R2 and R3 choices |
| D-FR47 to D-FR49 | **Decided (owner, 2026-12-19).** Status-page fetch (D-FR47, amended by D-FR47a) and Diagnose stage (D-FR48) are owner-approved but not built; refiling and branch maintenance are declined (D-FR49) |

D-FR21 to D-FR27 (with D-FR21a to D-FR21c and D-FR27a) are decided (owner, 2026-12-19). D-FR50 (an MCP rule) is declined. D-FR35 is the only open decision, and it bounds spend, not coding.

## #2351 disposition

The safeguards carried are FR-03 (workflow guards, marker prefix `cimmeria-factory:`), FR-04 (guard tests) and FR-38's trigger matrix. The loop guard is not carried (D-FR11). The draft comment is in [issue-2351-note.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md). It is not posted by the factory: the owner closes #2351 with it (D-FR16).

## Next campaign

R2 roles and plugin; R3 Actions wiring and the App; R4 pilot; R5 expand. The entry conditions are listed by id in [astra-review-4.md § Entry conditions](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md#entry-conditions).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
