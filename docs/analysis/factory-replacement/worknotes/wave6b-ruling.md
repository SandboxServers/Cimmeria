# Wave 6b ruling: the review pass 1 decision and fix notes

> **Type:** Ruling · **Audience:** orchestrator, ops, packet-coder for the wave 6b fix, packet-reviewer (wave 6b pass 2), the FR-51 and FR-52 implementers · **Updated:** 2026-12-17
> **Inputs:** `.claude/reports/factory-replacement/wave6b-review-1.md` (fr-main tip `3aa28a422`), [packets-w6.md](../packets-w6.md) § FR-49, § FR-50 and C25 to C28, [fr-50-ruling.md](fr-50-ruling.md), [astra-review-3.md](astra-review-3.md) items 2, 4 and 5, D-FR31 to D-FR33, FR-31 Ruling 2 ([FR-31.md](FR-31.md))

**Verdict.** One fix pass, one packet-coder, in a new worktree. N1 and D1 have one root cause, and one guard fixes both: `finalize` writes to GitHub outside `publishEffects`. Outside pilot it must publish nothing. N2, N3 and N4 are accepted as written. D3's exact-output assertions move into this pass; the index names go to FR-51. D2 and D4 go to FR-52. **No new owner decision.** No safeguard is relaxed, no atomicity is claimed, and the measured budgets do not change.

## Root cause of N1 and D1

`cmdFinalize` builds its own client and calls `finalizeRun`. In every mode that client posts an outcome comment for any outcome other than `completed`, and writes a ledger entry (`recordRun`) for every run. That breaks three earlier rulings at once:

- **FR-31 Ruling 2.** The scorecard ledger is a pilot-class write on every path (C12). That ruling checked only `apply.mjs`. It said `record.mjs` "imports `scorecard` but does not call it", and so it missed `finalizeRun`, which calls `recordRun` directly.
- **D-FR31.** Every triage publication goes through `ownershipVerdict`. Finalize's outcome comment does not, so a non-owning or claim-less run still posts.
- **D-FR33.** A deferred run writes nothing. That holds for both a deferred stop (N1) and a deferred publication (D1).

Finalize also duplicates apply's owned stop notice. After a non-deferred stop in triage, apply posts the keyed notice, and then finalize posts a second, unkeyed `blocked` comment. The reviewer's guard (deferred stop only) would leave the D1 ledger write and that duplicate in place.

## Decision D-FR38 (architect-decided, inside FR-31, D-FR31 and D-FR33)

- **Outside pilot, `finalize` publishes nothing.** It builds no GitHub client: no outcome or start comment, no verify status, no infra dispatch, no ledger entry. It still decides the outcome, writes `out/run.json`, the step summary, the `::error::` line and the step outputs. Visible feedback in triage stays where it already is: apply's owned stop notice and the completed claim.
- **Deferred is a disposition, not an outcome.** The donor's ten outcomes do not change. No `deferred` outcome is added, and `blocked` is not reused, because both would mean changes to donor vocabulary and to metrics for a run that GitHub never sees. For a deferred run (run.json `disposition: 'deferred'`, or a `stop.json` reason starting `deferred:`), finalize also sets the step output `disposition=deferred` and writes one summary line. Its local `outcome` value (`completed` for a deferred publication, `blocked` for a deferred stop) is local only. No ledger entry is written, so no metric counts it. No workflow wires `finalize` today (a grep of `.github/` and `factory/**/*.yml` finds none). FR-52 documents that a future consumer reads `disposition` before `outcome`.
- **Pilot is unreachable and stays as it is.** `policy.json` has `pilot.enabled: false`, so `FACTORY_MODE=pilot` loads as off (R3-f). The pilot finalize path is unchanged and untestable, and it joins the **R4 entry condition** next to pilot ownership: in pilot, a deferred run publishes nothing, and the outcome comment and the start-comment update pass `ownershipVerdict`.
- Record D-FR38 in the README decisions table at close-out.

## Items

| Item | Ruling |
|---|---|
| N1 (FR-49) | **Accepted, re-specified.** It is fixed by the D-FR38 guard, not by a `stop.json` and pilot check. Keep the reviewer's test, plus a `disposition` assertion (test A below). |
| D1 (FR-49 with FR-47) | **Decided (architect): D-FR38.** The same guard covers it, plus the `disposition=deferred` step output. Test B. No outcome-vocabulary change, so `outcome.mjs`, metrics and the ledger schema do not change. |
| (new) duplicate stop comment | **Fixed by the same guard.** Test C pins the general rule, so a later change cannot narrow the guard back to deferred runs only. |
| N2 (FR-50) | **Accepted as written.** It closes astra item 4's lease leg end to end. |
| N3 (FR-49) | **Accepted as written.** Keep test 3 as a regression test. It closes astra item 5's notice leg in behaviour. |
| N4 (FR-50) | **Accepted.** Comments only. `shared.mjs` is donor-derived (L4), so it needs a `record-local` with its per-file L4 text updated (step 5). |
| D2 (docs) | **FR-52**, with the additions listed below. The README rows for FR-49 and FR-50 belong to the close-out. |
| D3 (index, outputs) | The names go into the **FR-51** brief's index list (below). The exact `rejected` and exit-status assertions move into **this pass** (step 4), because FR-51 cannot edit `review3-terminal.test.mjs`. This also closes the fr-50 ruling's logged "apply exits 1 is not asserted". |
| D4 (rate limit in `terminalCheck`) | **Accepted, no code change.** It fails closed and is consistent with the guard. FR-52 adds one sentence. |

## The wave 6b fix pass

**Host:** windows · **Agent:** packet-coder · **Worktree:** `fr-w6b-fix` (`C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w6b-fix`), created by `ops` · **Branch:** `factory-replacement/FR-w6b-fix` · **Base:** fr-main tip `3aa28a422` · **Size:** about 25k working tokens · **Then:** wave 6b review pass 2 over `3aa28a422..HEAD`, then `ops` merges no-ff into `factory-replacement/fr-main` (`merge-noff.ps1`). There is no PR: the campaign still ships as one PR from fr-main.

**Rules (inlined, because packet-coder skips CLAUDE.md):**

1. Use PowerShell only, never Bash. Run every command in the foreground as `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w6b-fix; <cmd>`. Use absolute paths in every `[IO.File]` call.
2. Your first command is `git merge --ff-only 3aa28a422`, then `git rev-parse HEAD`, which must print `3aa28a422e67cf20f8468e149091ea3e0b55567d`. If it does not, return `blocked`.
3. No cargo and no build lane. Node runs directly. The suite is `npm run test:factory`. A single file is `node --test --import ./factory/tests/setup.mjs <file>`.
4. Edit only these files. `factory/**` is LF.
   - `factory/commands/record.mjs`
   - `factory/commands/shared.mjs` (one comment)
   - `factory/cimmeria/pipeline.mjs` (one comment)
   - `factory/tests/cimmeria/pipeline.test.mjs` (one comment)
   - `factory/tests/cimmeria/review2-helpers.mjs`
   - `factory/tests/cimmeria/review3-stop.test.mjs`
   - `factory/tests/cimmeria/review3-terminal.test.mjs`
   - `factory/upstream/batches/FR-15.json` (through `record-local` only)
   - `factory/upstream/manifest.json` (the `localChanges.L4` string only)
5. Keep every file under 500 lines. Paste `(Get-Content <f>).Count` for each file you touch.
6. No network and fixture logins only. Restore every env change in `finally`. Do not change any golden, fixture, `policy.json`, `paths.json`, `budgets.mjs`, skip, or any check order.
7. Write the tests first, and paste their failures before you change production code.
8. Use an explicit `git add` per file and one new commit, with the brief's attribution lines. Never amend, stash, push, switch branches, or run `git worktree prune`.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w6b-fix\.claude\reports\factory-replacement\wave6b-fix-coder.md`. Return exactly one line: `FR-w6b-fix <done|blocked|failed> <sha|-> <report-path>`.

**Steps:**

1. **Helpers** (`review2-helpers.mjs`).
   - In `cli()`, change the return to `return { ...Object.fromEntries(lines), stderr: err, exitStatus: status };`.
   - In `session()`, change `const s = { fake: server.fake, dir, env };` to `const s = { fake: server.fake, dir, env, url: server.url };`.
2. **Tests first, in `review3-stop.test.mjs`.** Change the helper import to `import { session, freshState, fixture, BOT, cli } from './review2-helpers.mjs';`, then append these four tests. The names are exact, and each must appear once in the repo.

   ```js
   const finalize = (s) => cli(s.url, s.dir, ['finalize', '--wake', JSON.stringify(s.wake[0]), '--out', s.dir], [0, 1], { env: s.env });

   test('AR3.5 finalize after a deferred stop writes 0', async () => {
     const s = await session(freshState());
     try {
       await pausedStop(s);
       await s.apply();
       const writes = s.fake.log.writes.length;
       const done = await finalize(s);
       assert.equal(s.fake.log.writes.length - writes, 0, 'no outcome comment and no ledger comment');
       assert.equal(done.disposition, 'deferred');
     } finally { await s.close(); }
   });

   test('AR3.5 finalize after a deferred publication writes 0', async () => {
     const s = await session(freshState());
     try {
       await s.route();
       delete s.wake[0].subject.claim;
       writeFileSync(join(s.dir, 'run.json'), '{}');   // the run's record: apply merges its disposition into it
       const applied = await s.apply(fixture.result);
       assert.equal(applied.disposition, 'deferred');
       const writes = s.fake.log.writes.length;
       const done = await finalize(s);
       assert.equal(s.fake.log.writes.length - writes, 0, 'no ledger entry counts a deferred publication');
       assert.equal(done.disposition, 'deferred');
     } finally { await s.close(); }
   });

   test('AR3.5 finalize outside pilot writes nothing after a stop notice', async () => {
     const s = await session(freshState());
     try {
       await s.route();
       writeFileSync(join(s.dir, 'stop.json'), JSON.stringify({ reason: 'model run failed' }));
       await s.apply();
       assert.equal(bodies(s).filter((b) => b.includes(marker(s, 'notice'))).length, 1, 'apply posted the owned notice');
       const writes = s.fake.log.writes.length;
       const done = await finalize(s);
       assert.equal(s.fake.log.writes.length - writes, 0, 'no second, unowned outcome comment and no ledger comment');
       assert.equal(done.disposition, undefined, 'a non-deferred stop is not reported as deferred');
     } finally { await s.close(); }
   });
   ```

   Then append the reviewer's N3 test exactly as `wave6b-review-1.md` gives it: `AR3.5 a non-deferred stop notice, then recovery after the TTL, still publishes the summary`. Keep test 3 (`an existing notice marker ...`) unchanged as a regression test.

   Run the file and paste the result. At the base, A, B and C must fail (A: 2 writes, B: 1 write, C: 2 writes), and the N3 test passes (it is a regression guard; its proof is revert 4). If A, B or C fails for any other reason, such as an exit status or a missing `url`, return `blocked` with the output.
3. **Tests first, in `review3-terminal.test.mjs`.** Append the reviewer's N2 test exactly as given: `AR3.4 an own claim that expires between writes gets no completion PATCH`. It passes at the base (regression guard; its proof is revert 3).
4. **Exact outputs, in `review3-terminal.test.mjs` (D3).** Add two assertions after the existing `assert.match(out.stderr, ...)` line in each of three tests:
   - `an issue closed after the label write ...`: `assert.equal(out.rejected, 'STALE_APPROVAL');` and `assert.equal(out.exitStatus, 1);`
   - `opt-out between writes ...`: `assert.equal(out.rejected, 'NOT_OPTED_IN');` and `assert.equal(out.exitStatus, 1);`
   - `demotion between writes ...`: `assert.equal(out.rejected, 'UNAUTHORIZED_APPROVAL');` and `assert.equal(out.exitStatus, 1);`

   These should pass at the base. If one does not, do not change production code to make it pass. Remove only that assertion, and name it in the report as a finding for the campaign review.
5. **Implement D-FR38** in `factory/commands/record.mjs`.
   - After `import { scorecard } from './apply.mjs';` add `import { loadPolicy } from '../cimmeria/policy.mjs';`.
   - In `cmdFinalize`, replace the two lines `let gh = null;` and `try { gh = ghClient(); } catch { gh = null; }   // no token: ...` with:

     ```js
     // Outside pilot finalize publishes nothing: a triage publication goes through publishEffects and its ownership
     // verdict (D-FR31), a deferred run writes nothing (D-FR33), and the ledger is a pilot-class write (C12, FR-31).
     // Pilot finalize (start comment, ledger, deferred runs) is an R4 entry condition (D-FR38).
     let gh = null;
     if (loadPolicy().mode === 'pilot') {
       try { gh = ghClient(); } catch { gh = null; }   // no token: the outcome is still decided and written to the summary
     }
     const deferred = deferredReason(outDir);
     ```

   - At the end of `cmdFinalize`, after the existing `setOutput` try/catch, add:

     ```js
     if (deferred) {
       try { setOutput('disposition', 'deferred'); } catch (e) { console.error(`finalize: step outputs not written: ${e.message}`); }
       summary(`finalize: deferred (${deferred}); nothing published, and the outcome above is local only`);
     }
     ```

   - Directly above `export async function cmdFinalize`, add this function. Do not export it, because the donor export list is a contract.

     ```js
     /** The reason a run was deferred (C25, C27, D-FR33), or null: run.json's disposition, else a deferred stop.json. Never throws. */
     function deferredReason(outDir) {
       try {
         const run = readIfExists(join(outDir, 'run.json'));
         if (run?.disposition === 'deferred') return String(run.deferred_reason ?? run.stop_reason ?? 'deferred');
         const stop = readIfExists(join(outDir, 'stop.json'));
         return typeof stop?.reason === 'string' && stop.reason.startsWith('deferred:') ? stop.reason : null;
       } catch { return null; }
     }
     ```

   Change nothing in `lib/finalize.mjs` or `lib/outcome.mjs`. Tests A, B and C now pass.
6. **N4, comments only.**
   - In `factory/cimmeria/pipeline.mjs`, replace `One operation therefore reads the approval once.` with `The memoised live check reads the approval once; terminalCheck (C28) reads it again, fresh, before the completing PATCH.`
   - In `factory/commands/shared.mjs`, replace `the approval is read once per operation` with `the live check reads the approval once per operation (the completion check reads it again, FR-50)`.
   - In `factory/tests/cimmeria/pipeline.test.mjs`, replace `the approval is read once per operation;` with `the live check reads the approval once per operation (FR-50 adds the completion read);`.
   - If a replaced comment line now passes 120 characters, wrap it at a word boundary. Do not change the code.
7. **Record the local changes.** Run these commands as written. Each `--why` is the whole per-file text (R3-e).

   ```powershell
   node factory/upstream/sync.mjs record-local --dest factory/commands/record.mjs --id L4 --why "finalize publishes nothing outside pilot (no outcome or start comment, status, dispatch or ledger entry: the ledger is pilot-class, C12, FR-31; triage publication needs ownership, D-FR31) and reports a deferred run as disposition=deferred (D-FR33, D-FR38)"
   node factory/upstream/sync.mjs record-local --dest factory/commands/shared.mjs --id L4 --why "policy wiring: ghClient() loads the policy and throws MODE_OFF (naming a missing FACTORY_BOT_LOGIN) before the transport or client() runs, and wraps every transport, including the setTransportFactory test seam, in the guard; the setRouteGate seam for the route-decision gate (FR-22, FR-30); in triage and pilot the guard's live hook runs one live check per operation: the live check reads the approval once and the pause variable before every write, and the completion check reads the approval again (FR-50); every transport sits under the request meter (FR-31, FR-33.2); the request notice counts REST and GraphQL requests and names the token variable (FR-45)"
   ```

   In `manifest.json`, append `; finalize in commands/record.mjs publishes nothing outside pilot and reports a deferred run as disposition deferred (D-FR38)` to the end of the `localChanges.L4` string, after `(FR-50)`. Then run `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219`. It must print `upstream manifest: ok`.

   Then run `git diff 3aa28a422 -- factory/upstream/batches/FR-15.json`. It must show only these changes:
   - the `record.mjs` and `shared.mjs` dest hashes;
   - `record.mjs` gaining `L4` in `local`, with its new `localWhy.L4`;
   - the `shared.mjs` `localWhy.L4` text.

   The `apply.mjs`, `route.mjs` and `run.mjs` entries must not change.
8. **Check.**
   - `npm run test:factory` must give **1808 tests, 1716 pass, 0 fail, 92 skip, 0 todo** (1803 + 5 new tests).
   - Paste the `N1` and `AR3.6 full flow` count lines. They must still be 15/3, 16/4, 23/3 and 24/4, and `git diff 3aa28a422 -- factory/tests/cimmeria/budgets.mjs factory/tests/fixtures/` must be empty.
   - CR count 0 in every changed file.
9. **Revert proofs.** For each row, paste the failing names, then restore the code before the next row.

   | Revert | Must fail |
   |---|---|
   | 1. In `record.mjs`, build the client in every mode (restore `try { gh = ghClient(); } catch { gh = null; }` without the pilot `if`) | A `finalize after a deferred stop writes 0`, B `finalize after a deferred publication writes 0`, C `finalize outside pilot writes nothing after a stop notice` |
   | 2. Delete the `setOutput('disposition', 'deferred')` line | A and B |
   | 3. In `pipeline.mjs`, change `own, at = now()) {` to `own, at = 0) {` | only `AR3.4 an own claim that expires between writes gets no completion PATCH` |
   | 4. In `converge.mjs`, change `op: effect.notice ? 'notice' : 'comment'` to `op: 'comment'` | `AR3.5 a non-deferred stop notice carries the notice key` and `AR3.5 a non-deferred stop notice, then recovery after the TTL, still publishes the summary` |

10. **Commit:** `fix(factory): wave 6b review fixes: finalize publishes nothing outside pilot, pin the lease wiring and the stop notice key (FR-49, FR-50)`. Paste `git show --stat HEAD`.

**Reviewer checklist (wave 6b pass 2):**

- `record.mjs` changes as in step 5 only. `lib/finalize.mjs`, `lib/outcome.mjs` and `budgets.mjs` are untouched.
- The guard builds no client outside pilot. It does not narrow to deferred runs. In triage, finalize still writes `run.json`, the summary and the step outputs.
- Every revert row turns exactly the listed tests red.
- The comment edits in `pipeline.mjs`, `shared.mjs` and `pipeline.test.mjs` change no code.
- The L4 texts and the sync check are as in step 7. The counts are as in step 8. The goldens are untouched.

## Budgets

No change. Finalize is not part of the measured route-plus-apply or full flows, so `MEASURED` stays 18/20/26/28 and `BUDGET` stays 20/22 and 30/32 (D-FR35, owner-pending). The fix only removes writes: finalize's 1 to 2 writes per non-completed or deferred triage run are now 0.

## Follow-ups for the orchestrator

- **FR-51 index list.** Add these names next to the six FR-50 `AR3.4` names:
  - `AR3.4 an ambiguous retry with no own claim still re-plans`
  - `AR3.4 a retry after a write that did not land re-reads the approval before it re-plans`
  - `AR3.4 an own claim that expires between writes gets no completion PATCH`
  - `AR3.5 a non-deferred stop notice, then recovery after the TTL, still publishes the summary`
  - `AR3.5 finalize after a deferred stop writes 0`
  - `AR3.5 finalize after a deferred publication writes 0`
  - `AR3.5 finalize outside pilot writes nothing after a stop notice`

  Also update the FR-51 expected totals to the counts in step 8.
- **FR-52 `docs/architecture/factory.md` additions.** Make no atomicity claim anywhere.
  - § Execution claim, line 135: a deferred stop writes nothing in apply, and finalize publishes nothing outside pilot (D-FR33, D-FR38). Deferred is a disposition, so a consumer reads `disposition` before `outcome`.
  - § Request budgets, lines 145-153: route plus apply 18 fresh and 20 conflict; full flow 26 and 28; coded budgets 20/22 and 30/32, owner-pending (D-FR35).
  - Line 156: the approval is read at the start of the operation and again before the completing PATCH, which adds 3 reads.
  - `terminalCheck`, the `publication { sent, stoppedAt, reason }` record, and the consistency boundary.
  - D4: one sentence saying that a rate limit during `terminalCheck` gives `STALE_APPROVAL approval unreadable` with `stoppedAt: completion`, which fails closed. The claim stays claimed until the TTL.
  - § Activation, R4: pilot finalize publishes nothing for a deferred run, and its outcome and start-comment writes pass `ownershipVerdict` (D-FR38).
- **Close-out.** Update the README rows FR-49 and FR-50, and add D-FR38 to the decisions table.

## Owner decisions

None new, and none blocks coding. D-FR38 is architect-decided inside FR-31 Ruling 2, D-FR31 and D-FR33. The owner may revisit triage failure visibility at R3 activation. Any such feedback would be a new keyed notice through `publishEffects`, never finalize's raw comment. D-FR35 (budget values) and D-FR37 (pause variable) stay BlockedDecision with their coded defaults. D-FR15 and D-FR24 still block shipping only.
