# FR-50 ruling: the trace golden, and the pass-1 fix notes

> **Type:** Ruling · **Audience:** orchestrator, packet-coder for the FR-50 fix (pass 2), packet-reviewer (FR-50 pass 2), the FR-51 implementer · **Updated:** 2026-12-17
> **Inputs:** `.claude/reports/factory-replacement/FR-50-review-1.md` and `FR-50-coder.md` (fr-50 worktree, HEAD `e221e1c2e`), [packets-w6.md § FR-50](../packets-w6.md#fr-50-terminal-consistency-check-before-completion) and C28, D-FR32, D-FR35, [astra-review-3.md](astra-review-3.md)

**Verdict.** The golden edit is ratified: it is the intended effect of C28, not a regression. N1 is accepted with a smaller guard. N2 is accepted with one more assertion. N3 is accepted, and the manifest-wide L4 summary gets the FR-50 clause as well. One fix pass applies all three in the fr-50 worktree. **No owner decision is new.**

## (a) `triage-opted-in.trace.json` reads 12 to 15: ratified

- The trace's `summary.reads` counts the same thing as `MEASURED.routeApply.fresh` reads: the route admission plus one apply over the triage fixture. The fixture completes its claim, so C28's fresh approval read before the completing PATCH (3 reads: issue, events, permission; D-FR32) adds exactly +3, the same +3 that step 3 asked for in `MEASURED` (12/3 to 15/3).
- The shadow golden does not change, and it should not: shadow posts claim id 0, so `converge` returns no `terminal` and `terminalCheck` never runs.
- Step 4's stop rule ("if a golden's `reads` changes, return blocked") was an architect error. The trace path calls `publishEffects`, so the +3 had to reach the triage golden. The coder was right to report it as a deviation. This ruling overrides step 4 for this one value only. Any other golden change, or any other field changing, is still a stop.
- Checked by the architect on 2026-12-17: `node --import ./factory/tests/setup.mjs factory/cli.mjs trace --fixture factory/tests/fixtures/cimmeria/traces/<name>.json --out <scratch>` gives output byte-identical to the committed `triage-opted-in.trace.json` and `shadow-opted-in.trace.json` at `e221e1c2e`. The hand edit therefore equals the tool's output, and nothing needs to be regenerated. The fix pass re-runs this as a check (step 4 below).
- Nothing else follows from it. `MEASURED` and the `N1 one apply ...` read count are already updated. The budget figures 18/20/26/28 are inside the coded `BUDGET` defaults. D-FR35 (the owner's budget values) stays BlockedDecision, as before. FR-51 and FR-52 take the numbers from `budgets.mjs`.

## Fix notes

| Note | Ruling |
|---|---|
| N1 | **Accepted, with a smaller guard.** The guard should reuse the `claimId` constant that `publishEffects` already computes (`const claimId = claim ? ownClaimId(subject, policy) : null;`) rather than compute it a second time. Same value, one source. Keep the reviewer's test. |
| N2 | **Accepted.** Also assert the rejection's `stoppedAt === 'completion'`, so the test pins the retry gate's own refusal and not some other error. |
| N3 | **Accepted, extended.** Restore the per-file text for `apply.mjs` exactly as the reviewer gave it. FR-49 kept the manifest-wide `localChanges.L4` summary in step, so append the FR-50 clause there too (FR-22 campaign review N3: the summary covers every shipped L4 change). `manifest.json` is already in FR-50's file list. |

Low items in the review: all accepted with no change.

- `publish.failed` does not list the withheld completing PATCH. Per C28, `publication` is the record of truth.
- A repeated op in `publish.failed` is deliberate (C28: sent accumulates over every exec call).
- "apply exits 1" is not asserted, because the `cli()` helper drops the status. Changing that helper is outside FR-50. It is logged for the W6 wave-boundary review, not for this pass.

## The FR-50 fix pass (pass 2)

**Host:** windows · **Agent:** packet-coder · **Worktree:** `fr-50` (`C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-50`, HEAD `e221e1c2e`) · **Branch:** `factory-replacement/FR-50-consistency` · **Size:** about 15k working tokens · **Then:** FR-50 review pass 2 over `e221e1c2e..HEAD`; merges into `factory-replacement/fr-main` as in the W6 merge order.

**Rules (inlined; packet-coder skips CLAUDE.md):**

1. Use PowerShell only, never Bash. Run every command as `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-50; <cmd>`, in the foreground.
2. No cargo and no build lane. Node runs directly. The suite is `npm run test:factory`. A single file is `node --test --import ./factory/tests/setup.mjs <file>`.
3. Edit only these files: `factory/cimmeria/pipeline.mjs`, `factory/tests/cimmeria/review3-terminal.test.mjs`, `factory/upstream/batches/FR-15.json` (through `record-local` only), `factory/upstream/manifest.json` (the `localChanges.L4` string only). `factory/**` files are LF.
4. Keep files under 500 lines. Paste `(Get-Content <f>).Count` for every file you touch.
5. No network, fixture logins only. Restore every env change in `finally`. Do not weaken any safeguard. Do not change any golden or fixture.
6. Write the tests first. Paste their failures before you change production code.
7. Use an explicit `git add` per file and one new commit. Never amend, stash, push or run `git worktree prune`.

**Steps:**

1. **Tests first, in `review3-terminal.test.mjs`.** These exact names must each appear once in the repo.
   - `AR3.4 an ambiguous retry with no own claim still re-plans`: unit test of `publishEffects`, with the fake built from the `triage-opted-in.json` state the same way `pipeline.test.mjs` builds it, and `loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: BOT })`. Use a subject with no `claim` and effects `[{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }]`. The exec throws `new Error('502 boom')` on call 1. On call 2 it pushes the ops it was given into `sent` and returns them. Assert that `publishEffects` resolves and `sent.map((o) => o.op)` deep-equals `['addLabels']`.
   - `AR3.4 a retry after a write that did not land re-reads the approval before it re-plans`: unit test of `publishEffects`, with the triage fake, the triage policy, and an own claim seeded the way `seedClaim` in `pipeline.test.mjs` seeds it. Effects are `[{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }, { op: 'comment', issue: 12, body: 'x' }]`. On call 1, the exec sets `fake.state.issues[12].state = 'closed'` and throws `new Error('502 boom')`. On later calls it pushes the ops it was given into `sent`. Assert that `publishEffects` rejects with `stoppedAt === 'completion'`, and that `sent` is `[]`.

   Run the file. Paste the result: test 1 fails with `DUPLICATE_EVENT: execution claim expired before completion`, and test 2 passes, because it guards line 208.
2. **N1.** In `pipeline.mjs`, in the catch block of `publishEffects`, change `    await completionGate(gh, subject, policy, own);` to `    if (claimId !== null) await completionGate(gh, subject, policy, own);`. Change nothing else in the file. Both new tests pass.
3. **N3.** Run these two commands:

   ```powershell
   node factory/upstream/sync.mjs record-local --dest factory/commands/apply.mjs --id L4 --why "FR-33.4 review fix N1: the stop call passes claim: false so a stopped run never completes or withholds its claim (D1); a triage publication needs its own live claim and a completed generation writes nothing (FR-47); a deferred stop publishes nothing and a stop notice has its own effect key (FR-49); publication records partial progress when the completion check refuses (FR-50)"
   node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219
   ```

   In `manifest.json`, append `; publication records partial progress when the completion check refuses (FR-50)` to the end of the `localChanges.L4` string, after `(FR-49)`. Run the check again. It must print `upstream manifest: ok`. `git diff 2a5fac8cf -- factory/upstream/batches/FR-15.json` must show only the `apply.mjs` dest hash and the appended FR-50 clause on the `apply.mjs` L4 text. The `route.mjs` and `run.mjs` texts must not change.
4. **Check.**
   - `npm run test:factory` must give **1803 tests, 1711 pass, 0 fail, 92 skip**.
   - Paste the `N1` and `AR3.6 full flow` count lines. They must be 15/3, 16/4, 23/3 and 24/4.
   - `git diff e221e1c2e -- factory/tests/fixtures/` must be empty.
   - Run `node --import ./factory/tests/setup.mjs factory/cli.mjs trace --fixture factory/tests/fixtures/cimmeria/traces/triage-opted-in.json --out <scratch>\t.json` and compare it byte-for-byte with the committed golden. It must be equal.
5. **Revert proofs.** Paste each failing name, and restore the code before the next proof.

   | Revert | Must fail |
   |---|---|
   | Remove the `if (claimId !== null) ` guard (gate unconditional) | `AR3.4 an ambiguous retry with no own claim still re-plans` |
   | Delete the retry `completionGate` line | `AR3.4 a retry after a write that did not land re-reads the approval before it re-plans` |

6. **Commit:** `fix(factory): FR-50 review fixes: retry gate only with an own claim, pin the retry gate, restore apply L4 text`. Paste `git show --stat HEAD`.

**Reviewer checklist (pass 2):**

- `pipeline.mjs` changes by one guard only.
- Both new tests fail under their reverts.
- The goldens are untouched since `e221e1c2e`.
- The L4 texts are as specified, and the sync check is ok.
- The counts are as in step 4.

## Follow-ups for the orchestrator

- **FR-51:** the two new names are not in packets-w6.md, so the review-3 index would miss them. Add them to the FR-51 brief's index list, next to the six FR-50 `AR3.4` names.
- **Spec record:** this ruling replaces packets-w6.md § FR-50 step 4's golden stop for the one `reads` value in `triage-opted-in.trace.json`. The FR-52 architecture doc follows `budgets.mjs` and needs nothing extra.

## Owner decisions

None new. D-FR35 (the budget values) stays BlockedDecision with its coded defaults. The new measured counts fit inside those defaults.
