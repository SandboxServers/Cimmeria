# Campaign PR body (DRAFT, not opened)

> **Type:** Reference · **Audience:** The owner, who alone opens it (D-FR15) · **Updated:** 2026-12-17
> **Companions:** [ledger](README.md), [resume card](RESUME.md), [sign-off](worknotes/signoff.md), [skip names](worknotes/signoff-skips.md), [#2351 note](worknotes/issue-2351-note.md)
>
> Draft only. No PR exists and nothing has been merged to `main`.

## Summary

The Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) is retired and an offline port of the Skid Patrol Node factory (`factory/`) replaces it. The port is **inert**: no live GitHub or model call has ever run, there is no Actions wiring and no GitHub App, the pilot is disabled, and activation is owner-only. The #2351 safeguards are carried on their own ([note](worknotes/issue-2351-note.md)).

- Branch: `factory-replacement/fr-main` at `8a1b7aaa3999083c95e0ad9677b74c12cecfbdfc` (pushed as a branch only).
- Rollback SHA: `9a02a3691335915716bf019af0dd923fab144376` (`origin/main` at planning).
- The independent reviews are reconciled in [astra-review.md](worknotes/astra-review.md) and [astra-review-2.md](worknotes/astra-review-2.md); the campaign review (pass 3) said ship.

## Tested versus never run live

**Tested.** The Node 22.22.0 sign-off run (FR-39, checksum-verified, Windows 11, tip `7634c7849`): 1,739 tests, 1,647 pass, 0 fail, 92 skip, 0 todo. Also: `sync.mjs check` ok; the review-2 probes 40 pass; CLI parity and workflow guards 29 pass; 26 fixture traces; five failure injections (interrupt after the model result, the first label removal, the label addition, the completion marker, and an ambiguous write); the N6 CI-gate Python tests (30 pass).

**Never run live.** Any GitHub or model call; the Actions wiring; the App. The 18 `HOST` cases have not run on any host: they skip on Windows (symlinks, exec bit, shell shim). **The `factory` job in `ci` on Linux is their first run.** Linux expects 74 skips and 1,665 passes of 1,739; any other count is a finding.

### Skips by reason

| Prefix | Windows | Linux | Meaning |
|---|---|---|---|
| R3 | 48 | 48 | Reads a workflow, doc or file that this campaign did not port |
| HOST | 18 | 0 | win32 cannot run it; first run on Linux CI |
| L4 | 13 | 13 | Pilot-only or denied command; 8 have FR-35 internal tests |
| Skid-only | 9 | 9 | Donor file or agent Cimmeria does not carry |
| L1 | 4 | 4 | Switched off by D-FR7 or the autofix config |
| **Total** | **92** | **74** | The registry equals the runtime count |

## Sign-off table (from [signoff.md](worknotes/signoff.md))

Request counts per flow against the D-FR29 budgets (loopback fake log):

| Flow | Before FR-33.2 | After FR-33.2 | Sign-off run | Budget | Result |
|---|---|---|---|---|---|
| Fresh triage | 12 reads + 2 writes | 9 + 2 | 12 + 3 | at most 15 | pass, no headroom |
| Conflicting kind | 15 + 3 | 10 + 3 | 13 + 4 | at most 20 | pass |
| Completed replay | - | 12 + 2, 0 replay writes | 16 + 3, 0 replay writes | 0 writes | pass |
| Unrelated label | 4 | 0 | 0 | 0 | pass |
| Paused publication | - | 8 reads, 0 writes | 11 + 1, 0 apply writes | 0 apply writes | pass |

The review's 32 requests per fresh triage at `358ba01cd` were 25 reads and 7 writes. Per-fixture attempted, forwarded and effective counts, the replay and pause rows, the 11 workflow-guard contexts and the runner matrix are in [signoff.md](worknotes/signoff.md).

**Failure injection:** the five interruptions each recover to a Completed claim. Recovery with a preserved result makes 0 model calls; without one, 1. Pause, closed issue, edited body and demoted approver each stop publication with 0 apply writes.

### Runner matrix

| Runner | What ran | Result |
|---|---|---|
| Windows 11, Node 22.22.0 | test:factory, sync check, trace, probes, parity, guards | pass; 92 skips |
| Linux CI (`factory` job in `ci`) | the 18 `HOST` cases | not run yet; first run when the campaign PR exists (D-FR15) |

## Gating

`ci gate` needs the `factory` job; there is no new required check (D-FR23). The `factory` job refuses to be skipped when the classifier says factory tests are required, and renames out of `factory/` count under both names.

## Doc-update-map rows touched

- Row "The Node factory under `factory/**` or an input of the `factory` job" (FR-25).
- Row "CI workflow triggers or gating" (FR-25).
- Row "Project status, gap analysis, or roadmap": [project-status.md](../../project-status.md) has one factory row. The gap analysis has no factory row: tools are not gap-analysis areas.
- Row "UAT steps for a restored system": [unified-uat.md](../../guides/unified-uat.md#event-factory-live-run-owed) has the owed live checks, marked not run.

## Owner-only actions pending

| Decision | What the owner decides |
|---|---|
| D-FR15 | Push policy and opening the campaign PR. Blocks shipping |
| D-FR16 | Close #2351 (disposition below) |
| D-FR17, D-FR24 | Licence basis and the `NOTICE.md` text. `NOTICE.md` stays `pending` until written rights-holder permission exists. D-FR24 blocks shipping |
| D-FR18 | The GitHub App and the bot login |
| D-FR19 | Opt-in label, approver roles, first live mode |
| D-FR20, D-FR23 | Required-check design (D-FR20 is superseded by D-FR23). Default: a `factory` job inside `ci` that `ci gate` needs, no new required check. The owner verifies the live ruleset when deciding D-FR15 |
| D-FR28, D-FR29 | Reapproval policy and API budget values, claim TTL |

D-FR21 (queue trust), D-FR22 (origins), D-FR25 (vocabulary), D-FR26 (pause source) and D-FR27 (path policy) are also open; none blocks coding.

## #2351 disposition

The safeguards carried are FR-03 (workflow guards, marker prefix `cimmeria-factory:`), FR-04 (guard tests) and FR-38's trigger matrix. The loop guard is not carried (D-FR11). The draft comment is in [issue-2351-note.md](worknotes/issue-2351-note.md). It is not posted and #2351 stays open until D-FR16.

## Next campaign

R2 roles and plugin; R3 Actions wiring and the App (entry conditions: a result that failed `acceptResult` must not be kept as the preserved recovery result; the preserved result is kept as a workflow artifact); R4 pilot (`approvalRecord` scope, pilot coverage, completion evidence); R5 expand.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>
Claude-Session: <https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr>
