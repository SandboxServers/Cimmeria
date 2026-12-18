# Campaign PR body (DRAFT, not opened)

> **Type:** Reference · **Audience:** The owner, who alone opens it (D-FR15) · **Updated:** 2026-12-18
> **Companions:** [ledger](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/README.md), [resume card](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/RESUME.md), [sign-off](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md), [skip names](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/signoff-skips.md), [#2351 note](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md)
>
> Draft only. No PR exists and nothing has been merged to `main`. D-FR24 (licence basis) and D-FR15 (push and PR call) are owner-pending; D-FR24 blocks the merge.

## Summary

The Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) is retired and an offline port of the Skid Patrol Node factory (`factory/`) replaces it. The port is **inert**: no live GitHub or model call has ever run, there is no Actions wiring and no GitHub App, the pilot is disabled, and activation is owner-only. The #2351 safeguards are carried on their own ([note](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md)).

- Branch: [`factory-replacement/fr-main`](https://github.com/SandboxServers/Cimmeria/tree/factory-replacement/fr-main) (pushed as a branch only; no PR; opening the PR is the owner's call, D-FR15).
- Tested code SHA: `266a4cb01` (`FR-51 review fixes, pass 2`: the FR-51 index commit `b9cb67289` plus one regex change in `review3-index.test.mjs`; the commits after it change docs only).
- Rollback SHA: `9a02a3691335915716bf019af0dd923fab144376` (`origin/main` at planning).
- The independent reviews are reconciled in [astra-review.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review.md), [astra-review-2.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-2.md), [astra-review-3.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-3.md) and [astra-review-4.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md).

Wave 6 (reviews 3 and 4):

- **Waves 6a and 6b (FR-43 to FR-50)** close the review-3 findings in code: one ownership verdict for `run` and every publication write, a terminal check before the completing PATCH, physical request metering, and `finalize` that publishes nothing outside pilot and reports a deferred run as `disposition=deferred` (D-FR38).
- **FR-51** adds the review-3 test index (49 names with a reverse check) and records the two-host run on the tested SHA.
- **FR-52** (this refresh) corrects the architecture doc: the pause is read before every write, authorization is rechecked at completion, and intermediate writes may already have happened. No atomicity is claimed beyond the gate verdict.
- Each live gate is an entry condition for R2, R3 or R4, not a defect in this release: [astra-review-3.md § Live activation gates](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-3.md#live-activation-gates) and [astra-review-4.md § Entry conditions](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md#entry-conditions).

## Tested versus never run live

**Tested.** At `266a4cb01`, on Node 22.22.0, `npm run test:factory` ran on two hosts (figures from [signoff.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md)):

| Host | tests | pass | fail | skip | todo |
|---|---|---|---|---|---|
| Windows 11 | 1813 | 1721 | 0 | 92 | 0 |
| Linux (WSL Ubuntu, ext4 clone) | 1813 | 1739 | 0 | 74 | 0 |

The CI runner tests passed on Windows with `python -I`: `test_classify_changes.py` 20 tests and `test_workflow_policy.py` 10 tests. `sync.mjs check` printed `upstream manifest: ok`. The nine review-3 probe lines each have a native test that passes on both hosts. The five checkpoint-resume cases pass on Linux and skip on Windows (HOST).

**Never run live.** Any GitHub or model call; the Actions wiring; the App; the live ruleset (the sandbox cannot read it). The `factory` job in `ci` on hosted Linux has not run on this branch: the Linux result above is a WSL run, not a hosted run.

### Skips by reason

Compared with the FR-39 sign-off (`7634c7849`): no skip was added or removed, delta none.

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

## Owner-only actions pending

| Decision | What the owner decides |
|---|---|
| D-FR15 | **Owner-pending.** The owner's push and PR call: when `fr-main` is pushed and the campaign PR opened. Blocks shipping |
| D-FR24 | **Owner-pending; blocks the merge.** Licence basis. The donor's plugin manifest alone does not settle provenance: D-FR24 needs written rights-holder permission and third-party notices. `NOTICE.md` stays `pending` until then |
| D-FR16 | Close #2351 (disposition below) |
| D-FR17 | The `NOTICE.md` text |
| D-FR18 | The GitHub App and the bot login |
| D-FR19 | Opt-in label, approver roles, first live mode |
| D-FR20, D-FR23 | Required-check design (D-FR20 is superseded by D-FR23). Default: a `factory` job inside `ci` that `ci gate` needs, no new required check. The owner verifies the live ruleset when deciding D-FR15: verify that ruleset 24891672 still requires only `ci gate`, with the merge queue |
| D-FR28, D-FR29, D-FR35 | Reapproval policy, claim TTL and API budget values (the coded defaults above wait for ratification) |
| D-FR37, D-FR39 to D-FR41 | Pause variable (R3 gate), the model runtime, approved context (title binding) and the related R2 and R3 choices |

D-FR21 (queue trust), D-FR22 (origins), D-FR25 (vocabulary), D-FR26 (pause source) and D-FR27 (path policy) are also open; none blocks coding.

## #2351 disposition

The safeguards carried are FR-03 (workflow guards, marker prefix `cimmeria-factory:`), FR-04 (guard tests) and FR-38's trigger matrix. The loop guard is not carried (D-FR11). The draft comment is in [issue-2351-note.md](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/issue-2351-note.md). It is not posted and #2351 stays open until D-FR16.

## Next campaign

R2 roles and plugin; R3 Actions wiring and the App; R4 pilot; R5 expand. The entry conditions are listed by id in [astra-review-4.md § Entry conditions](https://github.com/SandboxServers/Cimmeria/blob/266a4cb01/docs/analysis/factory-replacement/worknotes/astra-review-4.md#entry-conditions).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
