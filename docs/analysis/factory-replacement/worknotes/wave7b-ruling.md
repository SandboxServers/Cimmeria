# Wave 7b ruling: the review pass 1 decision and fix notes

> **Type:** Ruling · **Audience:** orchestrator, ops, packet-coder for the wave 7b fix, packet-reviewer (wave 7b pass 2), the FR-58 and FR-59 implementers · **Updated:** 2026-12-19
> **Inputs:** `.claude/reports/factory-replacement/wave7b-review-1.md` (fr-main tip `91752ee5e`), [packets-w7.md](../packets-w7.md) § C30 to C32, § FR-54 to FR-56 and § FR-59, [packets-w7-borrow.md](../packets-w7-borrow.md) § C37, [gh-aw-borrow-ruling.md](gh-aw-borrow-ruling.md) items 5 and 6, [astra-review-5.md](astra-review-5.md) items 3a to 3e, D-FR45, D-FR46

**Verdict.** FR-54 and FR-56 ship as merged. FR-55 gets one fix pass by one packet-coder in a new worktree. It applies N1 and N2, and it also applies D2, decided here as a C31 amendment. D1 is decided with no change in behaviour: each module's comments say what its fields mean, and FR-59 writes the definitions. D3 is already pinned, so it needs only a C32 row in FR-59. **No new owner decision.** No new test name, so the 78-name index stands. No budget, golden, `policy.json`, `CODES`, manifest or L-text changes: every touched file is Cimmeria-owned.

## Items

| Item | Ruling |
|---|---|
| N1 (FR-55) | **Real. Accepted and widened.** `run-gate.mjs:23` and `:46` put a raw GitHub error after a fixed prefix. Rule 1 then matched words inside that error (`PAUSED`, `expired`, `lost to`) before it reached the prefix. The two failed-read prefixes now come first and both use the lookup. Note on reachability: in R1, `preModelCheck` throws only for a rate limit (caught first at `:45`) or an unexpected error such as a `TypeError`. A 5xx on the pause read becomes the rejection `PAUSED pause state unreadable`, not a throw. So the realistic `:46` text is a `TypeError` message, and the fix pins it as `human` beside the reviewer's 502 row. |
| N2 (FR-55) | **Real. Accepted as written.** Delete the dead `CLAIM_READ` constant. |
| D1 (FR-55 and FR-56) | **Decided (architect): keep both behaviours, rename nothing, define each field once.** They answer different questions. The stop report answers the fifth review's "whether resuming consumes a model call" (astra-review-5 line 15): the whole resume, which reruns the model unless a result is saved. FR-66 renders it as "Model call to resume". Reassess answers "what should happen now": its `modelCall` says whether this action itself spends one. Its `wait` and `unpause` spend nothing, and the run that follows is reassessed again. `automatic` differs the same way. See § Field meanings. |
| D2 (FR-55) | **Real, latent. Decided (architect): amend C31's `written` rule and fix it in this pass.** R1 cannot reach it: FR-57 passes `transient: null`, and apply writes only `stoppedAt` `write` or `completion`, which rules 2 and 3 catch first. Fix it now anyway. FR-66's `NEXT_TEXT.retry` ("An automatic retry is allowed: nothing was written") must be true for every `retry`, and a contract hole left for E-R3-9 is easy to forget. The amendment only turns a `retry` into `human`, so it is strictly safer. |
| D3 (FR-56) | **Reviewer mistaken on "no test pins it".** `review5-reassess.test.mjs:57-61` asserts that `reassess({})` gives `unsupported`, why `unknown state`, `modelCall: false` and `automatic: false`. No code or test change. C32 gains row 10 (§ Contract amendments), and FR-59 documents it. |
| (observed) `deferred: PAUSED pause state unreadable` | **Not changed.** It still gives `unpause`, with `modelCall: true` when there is no result. C10 counts an unreadable pause as paused (fail closed), and the C36 remedy for `PAUSED` ("clears the factory pause once its reason is fixed") covers it. The resume is advisory, and nothing runs it in R1. Recorded for E-R3-9: a consumer that acts on `unpause` must re-read the pause first. |

## Contract amendments (these win over packets-w7.md)

**C31 rule 1, substring order.** The table is `DEFERRED_RESUME`, and the first match wins:

1. `claim unreadable:` gives the lookup.
2. `pre-model check failed:` gives the same lookup.
3. `PAUSED` gives `unpause`.
4. `API budget exhausted` gives `wait`, with `automatic.by = transientDecision({ cls: 'github_rate_limited' })`.
5. `already completed` gives `none`.
6. `expired` or `lost to` gives `recover`.
7. `STALE_APPROVAL`, `UNAUTHORIZED_APPROVAL` or `NOT_OPTED_IN` gives `reapprove`.
8. Anything else gives `human`.

The lookup is unchanged. It runs `classifyFailure({ text: <the rest after the prefix>, phase: 'github' })`, then `transientDecision({ cls, written })`, then the C31 mapping from action to resume. The two failed-read prefixes come first, so the words of a GitHub error message never choose the action.

**C31 `written`.** It is `false` only when `where` is `pre-model` **and** `publication` is null. Otherwise it is `mayHaveWritten({ publication })`. A `pre-model` stop that carries a publication record with writes sent never retries automatically.

**C32 row 10.** Any facts that match no row give `unsupported` (why: `unknown state`), with `modelCall: false`, `until: null` and `automatic: false`.

### Field meanings

FR-59 writes these definitions once, in "Stopped work". The two modules carry them as comments (fix step 4).

| Field | `stopReport` (C31) | `reassess` (C32) |
|---|---|---|
| `modelCall` | Finishing the whole resume spends a model call. True for `rerun` and `reapprove`, and for `wait`, `retry`, `unpause` and `recover` when no result is saved. | This action itself spends a model call. True only for `reapprove` and `rerun`. |
| `automatic` | `{ recovery, by }`. `recovery` is true only for `retry`, a re-dispatch the system may run itself once E-R3-9 wires it. `by` is the transient decision or null. | A boolean: the action needs no person. True for `nothing` and `wait`. |
| Resume words | `recover` publishes the saved result when `hasResult` is true. With no result it means a model run as well. | `republish` is an interrupted run with a saved result. With no result it is `rerun`. |

So `wait` reads as `automatic: true` in reassess (waiting needs no person) and `automatic.recovery: false` in the stop report (waiting is not a retry). Both are correct. A future consumer that merges the two (E-R3-9) maps them through this table and never compares the fields directly.

## The wave 7b fix pass

**Host:** windows · **Agent:** packet-coder · **Worktree:** `fr-w7b-fix` (`C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w7b-fix`), created by `ops` · **Branch:** `factory-replacement/FR-w7b-fix` · **Base:** fr-main tip `91752ee5e` · **Size:** about 15k working tokens · **Then:** `ops` merges it no-ff into `factory-replacement/fr-main` (`merge-noff.ps1`) before FR-60, FR-64 and FR-62, and wave 7b review pass 2 covers it (§ Wave plan). There is no PR.

**Rules (inlined, because packet-coder skips CLAUDE.md):**

1. Use PowerShell only, never Bash. Run every command in the foreground as `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w7b-fix; <cmd>`. Use absolute paths in every `[IO.File]` call.
2. Your first command is `git merge --ff-only 91752ee5e`, then `git rev-parse HEAD`, which must print `91752ee5e999d4b05c2c2db58176ae28c6deb5b2`. If it does not, return `blocked`.
3. No cargo and no build lane. Node runs directly. The suite is `npm run test:factory`. A single file is `node --test --import ./factory/tests/setup.mjs <file>`.
4. Edit only these three files. `factory/**` is LF. All three are Cimmeria-owned, so they need no `record-local`.
   - `factory/cimmeria/stop-report.mjs`
   - `factory/cimmeria/reassess.mjs` (comments only)
   - `factory/tests/cimmeria/review5-stop-report.test.mjs`

   Do not touch `transient.mjs`, `run-gate.mjs`, `review5-reassess.test.mjs`, `budgets.mjs`, a golden, `policy.json`, `paths.json` or `manifest.json`.
5. Keep lines at 120 characters or fewer and files under 500 lines. Paste `(Get-Content <f>).Count` for each file you touch.
6. Add no test name, no `skip` and no `todo`. Every new assertion goes inside an existing `AR5.3` test, so the 78-name index (FR-58) is unchanged. Use no real login, token or IP.
7. Write the tests first and paste their failures before you change production code.
8. Use an explicit `git add` per file and one new commit, with the brief's attribution lines. Never amend, stash, push, switch branches or run `git worktree prune`.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w7b-fix\.claude\reports\factory-replacement\wave7b-fix-coder.md`. Return exactly one line: `FR-w7b-fix <done|blocked|failed> <sha|-> <report-path>`.

**Steps:**

1. **Tests first, N1** (`review5-stop-report.test.mjs`). Append three rows to `DEFERRED_CASES`, after the `NOT_OPTED_IN` row:

   ```js
     ['deferred: PAUSED pre-model check failed: GET /x -> 502: Bad Gateway', 'retry'],
     ["deferred: PAUSED pre-model check failed: Cannot read properties of undefined (reading 'id')", 'human'],
     ['deferred: claim unreadable: GET /x -> 502: Bad Gateway, token expired', 'retry'],
   ```

   `AR5.3 deferred reasons map to resume actions` and `AR5.3 every field is in its closed set` both read the array, so no new test is added.
2. **Tests first, D2.** In `AR5.3 an infrastructure failure retries only with a transient class`, append the following after the `unclassified` assertions. The `stoppedAt` value is one that no R1 producer writes (apply writes only `write` and `completion`), so the input reaches rule 5.

   ```js
     // C31 written (wave 7b ruling): a pre-model stop with writes on record never retries on its own.
     const transient = { cls: 'github_unavailable', attempt: 1 };
     const afterWrites = stopReport({ outcome: 'infrastructure_failed', transient,
       publication: { sent: 3, stoppedAt: 'finalize', reason: 'x' } });
     assert.equal(afterWrites.resume, 'human');
     assert.equal(afterWrites.automatic.recovery, false);
     assert.equal(afterWrites.automatic.by.action, 'human');
     const nothingSent = stopReport({ outcome: 'infrastructure_failed', transient,
       publication: { sent: 0, stoppedAt: 'finalize', reason: 'x' } });
     assert.equal(nothingSent.resume, 'retry');
   ```

   Run the file and paste the result. At the base, exactly two tests fail, and only for these reasons:
   - `deferred reasons map to resume actions`: its first new row gives `unpause`, not `retry`.
   - `an infrastructure failure retries only with a transient class`: `afterWrites` gives `retry`, not `human`.

   `every field is in its closed set` still passes. If anything else fails, return `blocked` with the output.
3. **Implement in `stop-report.mjs`.**
   - Replace the `DEFERRED_RESUME` array with this order. The two lookup rows come first, and the old `claim unreadable:` row between `lost to` and `STALE_APPROVAL` is gone:

     ```js
     export const DEFERRED_RESUME = Object.freeze([
       Object.freeze({ match: 'claim unreadable:', resume: null, cls: null }),
       Object.freeze({ match: 'pre-model check failed:', resume: null, cls: null }),
       Object.freeze({ match: 'PAUSED', resume: 'unpause', cls: null }),
       Object.freeze({ match: 'API budget exhausted', resume: 'wait', cls: 'github_rate_limited' }),
       Object.freeze({ match: 'already completed', resume: 'none', cls: null }),
       Object.freeze({ match: 'expired', resume: 'recover', cls: null }),
       Object.freeze({ match: 'lost to', resume: 'recover', cls: null }),
       Object.freeze({ match: 'STALE_APPROVAL', resume: 'reapprove', cls: null }),
       Object.freeze({ match: 'UNAUTHORIZED_APPROVAL', resume: 'reapprove', cls: null }),
       Object.freeze({ match: 'NOT_OPTED_IN', resume: 'reapprove', cls: null }),
     ]);
     ```

   - In the JSDoc above it, replace `` `resume` null means the claim-read lookup: the text `` with `` `resume` null means a failed-read lookup (a claim read or the pre-model check): the text ``. Then add this sentence at the end: `The two lookup rows come first, so words inside a GitHub error (PAUSED, expired) never choose the action.` Wrap at 120 characters.
   - Delete the line `const CLAIM_READ = 'claim unreadable:';` and the blank line after it (N2).
   - Replace the `writtenAt` JSDoc and its line with:

     ```js
     /** writtenAt: a pre-model stop with no publication record has written nothing; any other asks the record (C31). */
     const writtenAt = (where, publication) => !(where === 'pre-model' && !publication) && mayHaveWritten({ publication });
     ```

4. **D1 comments only.**
   - In `stop-report.mjs`, add these two lines after line 3 of the header comment:

     ```js
     // `modelCall`: finishing the whole resume spends a model call (a resume reruns the model unless a result is saved).
     // `automatic.recovery`: a retry the system may run itself. reassess.mjs fields mean other things (wave 7b ruling).
     ```

   - In `reassess.mjs`, at the end of the `reassess` JSDoc (before its closing `*/` line), add:

     ```js
      * `modelCall`: this action itself spends a model call (`wait` and `unpause` do not; the run that follows is
      * reassessed). This differs from the stop report's `modelCall` and `automatic.recovery` (wave 7b ruling).
     ```

     Change no code in `reassess.mjs`.
5. **Check.**
   - Run the file. Then run `npm run test:factory`, which must give **1853 tests, 1761 pass, 0 fail, 92 skipped, 0 todo** (unchanged: no new test).
   - `Select-String CLAIM_READ factory/cimmeria/stop-report.mjs` prints nothing.
   - `git diff 91752ee5e --stat` lists exactly the three files.
   - `git diff 91752ee5e -- factory/tests/cimmeria/budgets.mjs factory/tests/fixtures/ factory/upstream/` is empty.
   - `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219` prints `upstream manifest: ok`.
   - The CR count is 0 in every changed file.
6. **Revert proofs.** For each row, paste the failing test name and its assertion message. Restore the code before the next row.

   | Revert | Must fail |
   |---|---|
   | 1. Move the `claim unreadable:` row back to between `lost to` and `STALE_APPROVAL` | `deferred reasons map to resume actions`, on the `token expired` row (`recover`) |
   | 2. Delete the `pre-model check failed:` row | `deferred reasons map to resume actions`, on the first pre-model row (`unpause`) |
   | 3. Restore `const writtenAt = (where, publication) => where !== 'pre-model' && mayHaveWritten({ publication });` | `an infrastructure failure retries only with a transient class` (`afterWrites` gives `retry`) |

7. **Commit:** `fix(factory): wave 7b review fixes: failed-read lookups come first and a recorded write blocks a retry (FR-55)`. Paste `git show --stat HEAD`.

**Reviewer checklist (wave 7b pass 2, for this commit):**

- `DEFERRED_RESUME` matches step 3, with exactly one `claim unreadable:` row. The lookup branch in `stopReport` is unchanged.
- `writtenAt` matches the C31 amendment. Every `transientDecision` call still passes it.
- `reassess.mjs` differs only in comments. Its tests are untouched.
- No new test name. The counts match step 5, and the three reverts turn exactly the listed tests red.

## Wave plan

The fix pass runs in parallel with FR-60, FR-64 and FR-62. None of the three shares a file with it, and their specs do not change. FR-62 imports only `transient.mjs`, which this pass does not touch.

- **Merge order:** FR-w7b-fix, then FR-60, FR-64 and FR-62, each no-ff into `fr-main` through `ops`.
- **Wave 7b review pass 2:** it runs once all four have merged, over `396e5575c..<tip>` (the whole wave). It applies the checklist above. It also runs the checks pass 1 could not: FR-62's class names and `release` against FR-54, `written` and `release` meaning the same thing in FR-54, FR-55 and FR-62, and FR-60 and FR-64 against their specs.
- **Wave 7c is unchanged** and starts after pass 2 returns ship.

## Follow-ups for the orchestrator

- **FR-58 brief:** the 78-name list is unchanged. One merged name differs from packets-w7.md: `AR5.4 interrupted work without a result reruns the model, and so does an approved generation` (`review5-reassess.test.mjs:94`). The merged name wins (FR-58 step 1).
- **FR-59 brief:** cite this ruling. In "Stopped work":
  - the § Field meanings table;
  - the C31 rule 1 order, with "`pre-model check failed:` gives the same lookup as `claim unreadable:`, and both are tried before the other substrings";
  - the amended `written` rule;
  - C32 row 10;
  - one sentence: "an unreadable pause reads as paused, so its resume is `unpause`; a consumer re-reads the pause before acting (E-R3-9)".
- **FR-66:** no change. `NEXT_TEXT.retry` is now true on every path that yields `retry`.
- **E-R3-9 note** (add when the campaign review updates entry conditions): wiring `transient` into `stopReport` must give it a `publication` or the guard's write log, never `null` after a write. A consumer that merges stop-report and reassess outputs maps them through § Field meanings.

## Budgets

No change. The stop report and reassess are library code that no measured flow calls. `MEASURED` stays 18/20/26/28, and `BUDGET` stays 20/22 and 30/32 (D-FR35, owner-pending).

## Owner decisions

None new, and none blocks coding. D1 and D2 are architect decisions inside D-FR46 and the borrow ruling's item 5. D-FR15 and D-FR24 still block shipping only. D-FR39 and D-FR40 still block the start of R2. Nothing activates.
