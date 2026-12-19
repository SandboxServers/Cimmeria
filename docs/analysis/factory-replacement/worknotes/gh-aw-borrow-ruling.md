# factory-replacement: ruling on the gh-aw borrow analysis

> **Type:** Explanation · **Audience:** orchestrator, packet-reviewer, owner · **Updated:** 2026-12-19
> **Companions:** [wave 7 packets](../packets-w7.md), [wave 7 extension](../packets-w7-borrow.md), [review-5 ruling](astra-review-5.md), [ledger](../README.md)

The owner asked for a second, independent read of the owner's own gh-aw-factory repository: "see what we should borrow from this". The analysis sits at `.claude/reports/factory-replacement/gh-aw-borrow-analysis.md` in the `fr-main` worktree. That file is git-ignored, so this note keeps what it decided. This note reconciles the analysis with the [review-5 ruling](astra-review-5.md) and wave 7.

## Verdict

The analysis is sound, and most of it fits wave 7 as it stands. It does three useful things:

- **It corrects review 5.** Cimmeria already halts on exhausted fix rounds (`lib/routes.mjs:540`, `commands/route.mjs:128`, `lib/ready.mjs:54`). So the work is a pinning test, not new logic. The pin must cover four paths, not one: exhausted rounds, an unavailable review, a failed review, and a failed repair.
- **It adds two safety rules that wave 7 lacked.** There is no automatic retry after a possible write. A Claude usage limit or expired login holds until a person acts, never until a timer runs out.
- **It names an audit guarantee that gh-aw lost.** gh-aw's needs-human audit test was deleted in its #105 (its defect D5). Cimmeria gets its own audit test (FR-61), and that test asserts that it finds at least 10 sites, so a scan that silently finds nothing fails.

What changes:

- FR-53 and everything already dispatched are unchanged.
- FR-54, FR-55, FR-56, FR-58 and FR-59 are amended. Each amendment is marked "Borrow" in [packets-w7.md](../packets-w7.md).
- Seven packets are new: FR-60 to FR-66 in [packets-w7-borrow.md](../packets-w7-borrow.md).
- Waves 7b and 7c grow to 6 and 7 packets.
- The rest goes into entry conditions and the backlog, or becomes one of three owner questions (D-FR47 to D-FR49).

## Recommendation map

| # | Recommendation | Ruling |
|---|---|---|
| 1 | The review loop never ends as success | **FR-60** pins 7 paths in donor code: halted, unavailable or failed review, failed repair, blocking thread, exhausted rounds, blocked fixer, verify on halted. FR-55 keeps only its own `halted` stop-report case |
| 2 | Operator surface: status comment and remedies | **FR-65** remedies for all 18 codes; **FR-66** status block with a digest and a fixed "Next" line. Writing the comment: E-R3-9 |
| 3 | Every halt or needs-human label says why and how to resume | **FR-61**: a static audit test plus two text fixes (L11). 8 of the 10 sites already comply |
| 4 | Upstream hold adapted to a subscription | **FR-54** (`claude_auth_expired`, `release`), **FR-62** (`hold.mjs`, released only by a newer person's command plus a clear check). Marker write and command: E-R3-9. Status-page fetch: **D-FR47** |
| 5 | Retry safety | **FR-54** `mayHaveWritten` and the write gate; **FR-55** passes `written`. Wiring the guard write log and the donor `lib/infra.mjs` retry through the gate: E-R3-9 |
| 6 | Dispatch-uncertain state | **E-R3-2** (amended below). FR-56 adds `automatic`, so a `rerun` is never automatic |
| 7 | Never trust a re-run | **E-R2-4** and **E-R4-3** (amended below) |
| 8 | Forbidden binding; three-way config parsing | **FR-64** (an empty credential variable counts as bound); **E-R2-2** and **E-R3-1** (amended below) |
| 9 | A Gaps section | **FR-59** adds "Gaps: what is not live yet" to `docs/architecture/factory.md` |
| 10 | Stage-usage accounting rules | Backlog (R2 metering) |
| 11 | Static workflow-boundary tests | **E-R3-3** and **E-R3-4** (amended below) |
| 12 | Repair-push provenance | **E-R4-4** (amended below) |
| 13 | CI Doctor invariants as tests | **FR-63**, plus E-R4-4 "never weaken base tests" |
| 14 | Bounded restarts as generations | **E-R3-9** (amended below) |
| 15 | Retro evidence discipline | Backlog (campaign-metrics tooling) |
| 16 | Bounded read-only Diagnose | **D-FR48** (owner) |
| 17 | Reassess, continue or refile | Reassess is FR-56. The once-per-facts-digest rule goes to E-R3-9. Refile: **D-FR49** (owner) |
| 18 | Bounded, fail-open docs pass | Backlog #109 (R4), unchanged |
| 19 | Overlap acknowledgement | **E-R4-4** (amended below) |

Two of the analysis's defects shape packets:

- **D5** (the audit test silently lost) is why FR-61 asserts a minimum hit count.
- **D10** (the Doctor pushing fixes it cannot run) is why FR-63 pins that `build-doctor` cannot run without a Windows runner.

The "do not borrow" list stands as written: the Azure plane, the gh-aw workflows, model overrides, "every verdict is data", automatic refiling, branch maintenance, hosted screenshots, an explicit CI test list, oversized files, and any code copy. gh-aw stays a design reference only: no packet copies its code.

## Corrections to wave 7

1. **FR-55 did not cover the whole loop end.** Its halted test mirrored exhausted rounds and the `ready.mjs` halt only. An unavailable review and a failed repair were not pinned, and FR-57 adds none. The donor asserts move from FR-55 into FR-60, which pins all four paths and the verify refusal.
2. **FR-55's `claim unreadable` row would retry after a write.** It classified a 502 as `retry` without asking whether anything had been sent. It now passes `written`: false only at `pre-model`, otherwise `mayHaveWritten({ publication })`. The table test runs at `pre-model`. A new test shows that the same reason after a possible write goes to a human.
3. **D-FR45 is amended** (an architect decision; the owner may still change the counts):
   - a ninth class, `claude_auth_expired`, holds at any attempt;
   - every hold carries `release`: `time` for a GitHub rate limit, `human` for everything else;
   - a retry happens only when nothing may have been written (`written === false`).
   This is stricter than gh-aw in one way and looser in another. Cimmeria still retries a GitHub or Claude outage twice before it holds, where gh-aw holds at once. But Cimmeria never retries after a possible write, and a Claude hold never releases on a timer.
4. **Hold storage stays out of `FACTORY_PAUSED`.** A hold is per issue and generation. Pause is factory-wide and owner-facing (E-R3-1).

## Entry-condition amendments

These amend [astra-review-5.md § Entry conditions](astra-review-5.md#entry-conditions) and [astra-review-4.md § Entry conditions](astra-review-4.md#entry-conditions).

- **E-R2-2 (extended).** The inference job calls `assertNoForbidden(process.env)` (FR-64) before it starts the Claude CLI. A forbidden variable that is present, even with an empty value, stops the job. The strip in `agentEnv` stays as defence in depth.
- **E-R2-4 and E-R4-3 (extended).** A receipt is accepted only when `run_attempt == 1` and the result's `createdAt` is later than the dispatch it answers. A re-run job is never a trusted publisher.
- **E-R3-1 (extended).** An unknown or malformed config value (`FACTORY_MODE`, the pause variable, a policy field) is a visible `invalid configuration` stop, never a silent default. Today an unknown `FACTORY_MODE` reads as `off` (`policy.mjs:40`). FR-59 lists that under Gaps.
- **E-R3-2 (extended).** A durable reservation is written before a paid dispatch:
  - a 4xx reply releases it;
  - a 5xx reply, a network error or a missing run id leaves it `uncertain`;
  - an uncertain reservation is never redispatched;
  - it resolves only when exactly one matching run receipt exists; otherwise a person decides.
  The preflight makes no write. FR-56's `automatic: false` for `rerun` is the offline half of this.
- **E-R3-3 and E-R3-4 (extended).** Static workflow-boundary tests cover every R3 workflow:
  - only allowlisted dispatches;
  - off by default;
  - main branch only;
  - pinned actions;
  - no token inputs;
  - no event text in a shell.
- **E-R3-9 (extended).**
  - `mayHaveWritten` is fed by the `guard.mjs` write log and by the `run.json` `publication` record. The donor `lib/infra.mjs` retry passes the same gate.
  - A hold writes the `hold.mjs` marker. A `human` hold is released by a fresh comment command from a person (proposed: `/factory retry`; a new command class, so `policyVersion` and both goldens change), plus a clear check.
  - Restarts are bounded, and each one is a new generation.
  - Automatic reassessment runs once per digest of its facts.
  - The status comment is written by the effects job only, and skipped when `sameStatus` is true.
- **E-R4-4 (extended).** Before the pilot writes code:
  - repair-push provenance: a new head is accepted only as the run's own push, inside the run's lifetime, through at most N single-parent commits;
  - the doctor and the fixer never weaken or delete a base test;
  - two plans that touch the same files need an explicit, recorded overlap token.

## Decisions

All three are **BlockedDecision (owner)**. None blocks an offline packet: each default is the current behaviour.

- **D-FR47 Status-page fetch.** May a runner fetch a public status page (GitHub's or Anthropic's) to set or clear a hold? This is a network-egress question. Default: no. Holds use local signals only: the CLI result envelope and HTTP status codes.
- **D-FR48 Diagnose budget.** Should there be a bounded, read-only Diagnose stage, and with what subscription turn budget per stop (the D-FR39 family)? Default: no Diagnose stage; a stop goes to a person with its stop report.
- **D-FR49 Refile and branch-maintenance scope.** May the factory create follow-up issues or merge the base branch into a factory PR? Default: neither. If adopted, keep merges only, `expected_head_sha` and no force push.

## Backlog additions

| Item | Entry condition |
|---|---|
| Stage-usage accounting: count each run once, never re-bill a reused stage, write `?` for unknown, reporting never blocks dispatch | R2 metering (`meter.mjs`, `scorecard.mjs`) |
| Retro evidence discipline: a milestone is validated only by a merged PR, a release or a green run | Campaign-metrics tooling |
