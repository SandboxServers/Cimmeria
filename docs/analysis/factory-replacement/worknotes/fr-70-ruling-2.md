# FR-70 ruling 2: the seventh fixture loader (cli-parity)

> **Type:** Ruling · **Audience:** orchestrator, the FR-70 fix packet-coder, the FR-70 packet reviewer, the wave 8 reviewer · **Updated:** 2026-12-19
> **Inputs:** `.claude/reports/factory-replacement/FR-70-review-1.md` (fr-70 worktree, HEAD `861f8625f`, § Not fixed D1 and N-1), [FR-70 ruling](fr-70-ruling.md), [packets-w8.md § FR-70](../packets-w8.md#fr-70-fail-closed-pause-c42-d-fr37)

**Verdict.** The reviewer is right, so the proposal is **accepted and amended**. Ruling type: **re-spec.** The first ruling closed the loader list at six because its probe ran only `runTrace` and missed the seventh loader. The list now has seven. `cli-parity.test.mjs` also gets a guard, so a parity case that compares nothing fails. A fresh packet-coder applies it as **review fix, pass 1 of 3**, in 3 files that are all Cimmeria-owned. No Sonnet implementer is needed. **No owner decision.**

## What I checked

- **The finding is real.** I ran a scratch probe of `runTrace` on the seven parity fixtures, read-only against the fr-70 code at `861f8625f`, on Node v22.22.0. Unseeded, every lifecycle fixture has a step with reason `pause variable missing` and forwards 0. Seeded, none of them has one, and they forward `bot-own-events` 3, `edit-reopen` 0, `optin-sequence` 3, `prelabeled-history-delayed` 3, `readd-new-generation` 4 and `revoked-delayed` 3. `traces/triage-opted-in` forwards 3 either way, because FR-70 stated `variables` in its JSON.
- **No other loader was missed.** I grepped `factory/tests/**` for readers of `fixtures/cimmeria`. The `rejections/`, `lifecycle/` and `publish/` folders are read only by the six seeded loaders and by `cli-parity.test.mjs` line 23. Every other reader opens `traces/triage-opted-in.json` or `traces/shadow-opted-in.json`, and both state `"FACTORY_PAUSED": "0"`: `commands-matrix`, `internal-commands`, `review3-terminal`, `review5-lease`, `review5-reassess`, `route-pilot`, `trace.test`, `pipeline` line 178, `review-probes` `DIR` and `review2-helpers` `fixture`. `prompts/` holds no state. This matches the reviewer's instrumented run: only `review6-pause`, `policy` N2 (intended) and `cli-parity` hit `missing`.
- **The amended change, in a scratch copy of `factory/`.** I applied the seed plus the guard below: 9 tests, 9 pass, with log lines 3, 3, 0, 3, 3, 4, 3 writes and trace forwarded equal. With the seed call removed, 6 of the 9 fail, one per lifecycle fixture, each on `the fixture loaded without the pause seed`. Without the guard, the same revert passes green, which is the defect.

## Rulings

1. **Seven loaders.** `factory/tests/cimmeria/cli-parity.test.mjs` line 23 calls `seedUnpaused(..., rel.replace(/\.json$/, ''))` exactly as the reviewer proposed. The ids it produces (`traces/triage-opted-in`, `lifecycle/<name>`) match the scheme in the other six. Neither id is in `UNSEEDED`, and `triage-opted-in` states `variables`, so for it the seed changes nothing. `admissionRefuses` (line 99) also goes through `load`. It refuses before any read, so the seed has no effect there.
2. **The file count.** The first ruling added 7 files beyond the packet list (`pause-seed.mjs` and six loaders), inside the 12-file limit. This adds 1, for 8. The two nit files, `review2-claim.test.mjs` and `policy.test.mjs`, are already in the packet list. The fix commit touches exactly 3 paths. No fixture JSON changes. The FR-70 branch diff grows from 22 paths to 23.
3. **The guard: yes, two asserts in `cli-parity.test.mjs` only.**
   - **(a)** For every parity fixture, assert that no step of any run has reason `pause variable missing`. This is the check that catches this exact regression, and it covers `edit-reopen`, which forwards 0 even when seeded. All its events refuse on approval (`UNAUTHORIZED_APPROVAL`, `UNAUTHORIZED_APPROVAL`, `STALE_APPROVAL`).
   - **(b)** Widen line 88's `total > 0` guard from `triage-opted-in` alone to every parity fixture except an explicit `ZERO_WRITES` set that holds only `lifecycle/edit-reopen.json`. This catches any other cause of a vacuous pass. A new lifecycle fixture that forwards nothing must now be added to the set by name.
   - No guard goes into the other six loaders' tests. The review's revert proofs show that each fails when its seed is neutralised, so none of them passes vacuously.
4. **The nits (N-1) are fixed in the same pass,** because both files are in the packet list and the fix is two text edits. In `review2-claim.test.mjs`, the doc comment of `pausedAfterClaim` says the variable is "set back to '0'", not "removed". In `policy.test.mjs`, the predicate `absent` (3 uses, lines 98 to 102) is renamed `isPauseRead`.
5. **The review bar for pass 2.** The reviewer reviews `861f8625f..<fix sha>`. It checks the seven-loader list, guards (a) and (b), the `ZERO_WRITES` set (exactly one id), the revert proof and the two nit edits. The first ruling's bar still holds for everything else. A request for more loaders, more `UNSEEDED` ids or a suite-wide loader audit goes to `## Not fixed`.

## The fix pass

The exact steps are in [packets-w8.md § FR-70](../packets-w8.md#fr-70-fail-closed-pause-c42-d-fr37), under **Review fix 1**, and in the architect report the orchestrator passes on. Expected results:

- `cli-parity.test.mjs`: 9 tests, 9 pass.
- The full suite: tests 1910, pass 1818, fail 0, skipped 92. No test is added.
- Revert proof: with the seed call removed, 6 tests fail.

## Owner calls

None.
