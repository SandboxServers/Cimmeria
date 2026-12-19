# Campaign PR body (PR #2356)

> **Type:** Reference · **Audience:** The owner, who merges PR #2356 · **Updated:** 2026-12-19
> **Companions:** [ledger](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/README.md), [resume card](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/RESUME.md), [activation matrix](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/activation-matrix.md), [sign-off](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/signoff.md), [factory design](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/architecture/factory.md)

## Summary

PR #2356 is open. It retires the Python event factory (`tools/factory/`, `.github/factory/`, `factory-checks.yml`) and adds an offline port of the Skid Patrol Node factory (`factory/`). The branch is [`factory-replacement/fr-main`](https://github.com/SandboxServers/Cimmeria/tree/factory-replacement/fr-main); its tip before this body refresh is `d1051a87e`. The owner merges.

Nothing has run live. The factory code made no GitHub call and no model call, and this campaign created no GitHub App, secret, `FACTORY_PAUSED` variable or runner. A missing `FACTORY_PAUSED` variable keeps the factory paused (see Owner-only actions).

## Wave 8 (review 6)

Wave 8 addresses the review-6 findings F01, F02 and F11 in code and docs; the wave review has not yet run ([astra-review-6.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/astra-review-6.md)):

- **Model executor (FR-67, C39, F01).** `factory/cimmeria/executor.mjs` is the only code in `factory/` that spawns the agent binary. The real executor refuses a spawn in mode `off`, in an unknown mode, when `policy.paused` is true, and without a run-gate grant. A grant is single use. A test-only executor, enabled by `FACTORY_TEST_EXECUTOR=1`, replaces the spawn and skips these checks.
- **Push gate (FR-68, C40, F01).** `factory/cimmeria/push-gate.mjs`: `pushBundle` pushes only in pilot mode, unpaused, with `push` not a denied command. Today's `policy.json` refuses every push.
- **Fail-closed run gate (FR-69, C41, F02).** `runGate` stops on an unknown mode, role or subject, an unreadable claim or pre-model state, a missing GitHub client or a missing approval. An exhausted API budget defers the run. Mode `off` gets no grant.
- **Fail-closed pause (FR-70, C42, D-FR37).** `pauseVerdict` in `factory/cimmeria/pause.mjs` lets the factory run only when the repository variable `FACTORY_PAUSED` is `0`. A 404, a malformed value or any other read error is `PAUSED`, except that a rate-limit refusal in the pre-model check defers the run. The environment variable `FACTORY_PAUSED=1` adds a pause and never removes one.
- **Doc corrections (FR-71, F11).** [factory.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/architecture/factory.md) now states the pause, pre-model check, model spawn and write rules as the code enforces them.

## Tested and not tested

**Measured for this body.** The figures come from running the suite's test command through Node 22.22.0 directly (`node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"`, the command behind `npm run test:factory`) on Windows 11, at `cf1de1959` with the wave 8 review fix pass (FR-74):

| Host | tests | pass | fail | skip | todo |
|---|---|---|---|---|---|
| Windows 11, `cf1de1959` with the FR-74 fixes | 1926 | 1834 | 0 | 92 | 0 |
| WSL Ubuntu, before wave 8 (Astra; not re-run) | 1902 | 1828 | 0 | 74 | - |

Skips: 92 on Windows and 74 on WSL before wave 8. On Windows the HOST cases skip, because win32 cannot run them.

Request counts (the `# N1` lines of the Windows run; the coded budgets are defaults and the owner's values are open under D-FR35):

| Flow | reads | writes | total | Budget |
|---|---|---|---|---|
| Route plus apply, fresh triage | 15 | 3 | 18 | 20 |
| Route plus apply, conflicting kind | 16 | 4 | 20 | 22 |
| Full flow, fresh triage | 23 | 3 | 26 | 30 |
| Full flow, conflicting kind | 24 | 4 | 28 | 32 |

**Never run.** No live GitHub or model call. This campaign created no GitHub App, secret, `FACTORY_PAUSED` variable, runner or live factory workflow, and the live repository settings were not read. The `factory` job in `ci` has not run on a hosted Linux runner from this branch. This campaign ran no Linux or hosted-runner leg, and the WSL figures above are not re-run at this tip. The HOST cases have never run on a Windows runner. Whether the workflow job token can read `FACTORY_PAUSED` is unverified (activation matrix R15-3). The bot-sender and factory-marker guards have not run on GitHub. The live ruleset on `main` has not been read; D-FR23 leaves the owner to check that it still requires only `ci gate`.

## Changes outside `factory/`

- `ci` (`test.yml`) gains a `factory` job that runs `npm run test:factory` on a hosted runner. `ci gate` needs it. No new required check (D-FR23).
- The `runs-on` expressions of 30 lines in existing workflows gain a `startsWith(... 'factory/')` clause, so `factory/*` branch PRs get GitHub-hosted runners.
- Deleted: `.github/workflows/factory-checks.yml`, `.github/factory/` (4 files) and `tools/factory/` (23 files).
- Guards: `release-on-comment.yml` and `launcher-release-on-comment.yml` skip bot senders and comments that carry the `<!-- cimmeria-factory:` marker. `senpai-review.yml` skips bot senders.
- Also changed outside `factory/`: `tools/ci-runners/classify_changes.py` and its two test files (the `factory` job's input list and the gate rule), the `test:factory` script in `package.json`, `.gitattributes`, `.gitignore`, `docs/architecture/factory.md` (new), the docs named under Doc-update-map rows, `tools/README.md`, `tools/ci-runners/README.md`, `tools/docs-gen/tools_catalog.toml`, and `docs/analysis/event-factory/` (a retirement note on each file).

## Owner-only actions

Create the repository variable `FACTORY_PAUSED`: `0` lets the factory run, `1` pauses it. A missing variable keeps the factory paused. Creating it starts nothing: the factory stays off while `FACTORY_MODE` is unset, and this PR adds no factory workflow.

The [activation matrix](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/analysis/factory-replacement/worknotes/activation-matrix.md) covers everything after R1 (R1.5, R2 to R4) and the owner re-asks. Nothing after R1 is activated by this PR. D-FR35 (API budget values) is open.

## Doc-update-map rows touched

- The row for the Node factory under `factory/**` or an input of the `factory` job.
- The row for CI workflow triggers or gating.
- The row "Project status, gap analysis, or roadmap": [project-status.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/project-status.md) has one factory row; the gap analysis has none.
- The row "UAT steps for a restored system": [unified-uat.md](https://github.com/SandboxServers/Cimmeria/blob/factory-replacement/fr-main/docs/guides/unified-uat.md#event-factory-live-run-owed) lists the owed live checks, marked not run.

## #2351

The safeguards carried are FR-03 (workflow guards, marker prefix `cimmeria-factory:`), FR-04 (guard tests) and FR-38 (trigger matrix). The loop guard is not carried (D-FR11). The owner closes #2351 with the drafted note (D-FR16).

## CI

At `9acf85d48` one client-telemetry timing check failed in a crate this PR does not touch; a rerun is pending.

## Rollback

Rollback SHA: `9a02a3691335915716bf019af0dd923fab144376` (`origin/main` when the campaign began). After merge, rollback is a `git revert` of the campaign squash commit on `main`; the Python factory returns with the revert.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
[https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr](https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr)
