# FR-62 ruling: review pass 3, closing the mutant ratchet

> **Type:** Ruling · **Audience:** orchestrator, the Sonnet implementer for the FR-62 ruling fix, the FR-62 ruling-check reviewer, the FR-59 writer · **Updated:** 2026-12-19
> **Inputs:** `.claude/reports/factory-replacement/FR-62-review-1.md` to `FR-62-review-3.md`, `FR-62-fix-1.md` and `FR-62-fix-2.md` (fr-62 worktree, HEAD `8ee92afff`), [packets-w7-borrow.md § C34](../packets-w7-borrow.md#c34-holds-fr-62) and [§ FR-62](../packets-w7-borrow.md#fr-62-upstream-holds-that-only-a-person-releases), [gh-aw-borrow-ruling.md](gh-aw-borrow-ruling.md#entry-condition-amendments)

**Verdict.** Accept review 3's N1 as a test-only change, with corrected line references. It is a real gap: each of its four mutants breaks behaviour that C34 writes out literally (`decision?.action`, the `= {}` default, `String(command.generation)`, "null when nothing matches"), and no test covers any of them. The code needs no change. Ruling type: **re-spec (a review bar) plus accept.** One Sonnet implementer applies the fix and one ruling check follows. **No owner decision.**

## Why the loop cycled

The spec lists eight named tests and one revert proof (rule 7). It sets no coverage bar. Each reviewer applied an unwritten bar, "every non-equivalent single-line mutant of `hold.mjs` must fail a test", and mutated different lines on each pass, so each pass found new survivors. Pass 1 N2 was a real defect: a hold could be silently lost. Pass 2 N1(b) was a real safety gap: a non-boolean `clear` could release a hold. Pass 3 N1 is a contract gap but not a safety defect. Without a written bar, a ruling check would find the next survivor and turn into BlockedDecision. The bar below closes the loop.

## The review bar for FR-62 (binding on the ruling check)

The ruling check raises a fix note only for one of these:

1. **N1 not applied as written below**, or one of its four mutants still gives `# fail 0`.
2. **A safety mutant.** A single-line change to `hold.mjs` that gives `# fail 0` and either lets a `human` hold be released by any rule except rule 8 for inputs C34 names, or makes `parseHold(holdMarker(h))` differ from `h` for a hold that `holdFor` returned.
3. **A regression.** The full suite fails, a mutant listed as caught in reviews 1 to 3 survives, or a file outside the two FR-62 files changed.

Any other surviving mutant, such as one that changes behaviour only for an input type C34 does not name, goes to the report's `## Not fixed` section, not to a fix note. The reviewer does not use it to return `fix`.

## Notes

| Note | Ruling |
|---|---|
| Review 3 N1 (a) `parseHold` with no marker | **Accepted.** C34: "null when nothing matches". E-R3-9 will call it on every comment. |
| Review 3 N1 (b) numeric `command.generation` | **Accepted.** Rule 6 is `String(command.generation) !== hold.generation`, and `holdFor` already accepts a numeric generation. |
| Review 3 N1 (c) `holdFor(undefined, …)` | **Accepted.** C34: "returns null unless `decision?.action === 'hold'`". |
| Review 3 N1 (d) `releaseHold(hold)` with no options | **Accepted.** The C34 signature has `= {}`. |
| Review 3 N1 line references | **Corrected.** The mutated lines are `hold.mjs:37`, `:52`, `:16` and `:46` at `8ee92afff`, not 40, 48, 23 and 46. The test goes before line 92 of the test file. |
| Carried since pass 1: `parseHold` trusts the marker's `release` against its `cls` | **Not FR-62.** No R1 path reads a marker. **E-R3-9 entry item** (below). |
| Carried since pass 2: `generation` or `since` containing `-->` | **Not FR-62.** E-R3-9 entry item. |
| Carried since pass 1: `holdFor` with `generation` undefined stores `'undefined'`; `parseHold` does not check `since` | **Not FR-62.** Both conform to C34. A human hold with a bad `since` fails closed (rule 7). E-R3-9 entry item. |
| Survivors judged equivalent in review 3 (`release !== 'human'`, the `parseHold` freeze, the `holdFor` `= {}`, `v=2` everywhere) | **Agreed.** No change. |
| Branch name differs from the spec | **No change.** The brief set it. |

## The FR-62 ruling fix, one Sonnet implementer

**Host:** windows · **Agent:** `rust-gameserver-dev` (the Sonnet implementer tier) · **Worktree:** `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-62`, branch `factory-replacement/FR-62-upstream-holds`, base `8ee92afff` · **Files:** `factory/tests/cimmeria/review5-hold.test.mjs` only · **Size:** about 10k working tokens · **Report:** `<wt>\.claude\reports\factory-replacement\FR-62-ruling-3.md` · **Return:** `FR-62 <done|blocked|failed> <sha|-> <report-path>`

Rules, carried here because the implementer does not read CLAUDE.md:

1. Use PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. Never run cargo. Use Node v22.22.0: start each command with `$env:PATH='C:\Users\Steve\AppData\Local\Temp\factory-compare-73abb5\node-v22.22.0-win-x64;'+$env:PATH;` and check that `node --version` prints `v22.22.0`. If that folder is gone, use any v22.22.0 and name it in the report.
3. Commit only the test file. `factory/cimmeria/hold.mjs` must be unchanged at the commit. It is `cimmeriaOwned`, so no `record-local` step applies, but every mutant edit is temporary.
4. `factory/**` is LF. Check that the test file has 0 CR bytes after the edit. It stays under 500 lines (it will be about 117).
5. Stage with `git add factory/tests/cimmeria/review5-hold.test.mjs`. Make one commit with the brief's attribution lines. Never stash, push, amend, switch branches or run `git worktree prune`.
6. `CODES`, `policy.json`, the goldens, `MEASURED`, the skip registry and the manifest stay unchanged. Add or remove no skip or todo.
7. Write no login, token, IP or home path into the file.

Steps:

1. **Check the base.** `git -C <wt> status --short` is empty and `git -C <wt> rev-parse --short HEAD` is `8ee92afff`. Otherwise return `blocked`.
2. **Insert the test.** In `factory/tests/cimmeria/review5-hold.test.mjs`, insert these lines immediately before the line `test('AR5.6 the hold marker round-trips and the module is pure', () => {` (line 92), followed by one blank line:

   ```js
   test('AR5.6 absent input is tolerated', () => {
     const hold = holdOf('claude_auth_expired');
     assert.equal(parseHold('an ordinary comment'), null);
     assert.equal(parseHold(''), null);
     assert.equal(parseHold(undefined), null);
     assert.equal(holdFor(undefined, SITE), null);
     assert.deepEqual(releaseHold(hold), { released: false, why: 'upstream not clear' });
     assert.deepEqual(releaseHold(hold, { command: { ...COMMAND, generation: 7 }, clear: true }),
       { released: true, why: 'released by a person' });
   });
   ```

3. **Run the file.** `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review5-hold.test.mjs` must give `# pass 11`, `# fail 0`. Paste the totals.
4. **Mutant proofs, in the worktree, one at a time.** Make each edit to `factory/cimmeria/hold.mjs`, run the step 3 command, paste `# pass` and `# fail` and the failing test name, then run `git -C <wt> checkout -- factory/cimmeria/hold.mjs` before the next edit. Each must give `# fail 1`, failing `AR5.6 absent input is tolerated`:
   - (a) line 37: `if (!match || !TRANSIENT_CLASSES.includes(match[1])) return null;` becomes `if (!TRANSIENT_CLASSES.includes(match[1])) return null;`
   - (b) line 52: `String(command.generation) !== hold.generation` becomes `command.generation !== hold.generation`
   - (c) line 16: `decision?.action` becomes `decision.action`
   - (d) line 46: `{ command = null, clear = false } = {}) {` becomes `{ command = null, clear = false }) {`

   If any gives `# fail 0`, stop and return `blocked` with the output. Do not change `hold.mjs` to make it pass.
5. **Check that the code is unchanged.** `git -C <wt> diff --name-only` lists only `factory/tests/cimmeria/review5-hold.test.mjs`.
6. **Full suite.** `npm run test:factory`, or the same command run directly if the wrapper prints no TAP output: `node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"`. Expected: tests 1864, pass 1772, fail 0, cancelled 0, skipped 92 (one more test than pass 2). Then run `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219`, which must print `upstream manifest: ok`. Paste both.
7. **Commit.** Use the subject `FR-62 ruling fix (review pass 3)`. Then check that `git -C <wt> diff --stat HEAD~1 HEAD` shows only the test file and `git -C <wt> status --short` is empty.

## The ruling check, one fresh packet-reviewer

The ruling check runs outside the 3-pass count, over `8ee92afff..<new HEAD>`, with this note as its spec. It applies the bar above and nothing wider. It re-runs the four mutants of step 4, a sample of the mutants that reviews 1 to 3 listed as caught (at least rule 7 deleted, `clear !== true` changed to `clear === false`, and `/\s/.test(since)` removed), and the full suite. It writes `FR-62-ruling-check.md` and returns `ship` unless the bar's items 1 to 3 hit. A `fix` or `decision` from the ruling check is BlockedDecision (campaign-packet § Sessions, passes and escalation).

## E-R3-9 entry items (for FR-59)

These are not FR-62 defects. They hold no risk in R1 because nothing reads or writes a marker. The orchestrator adds them to FR-59's brief, and FR-59 lists them under E-R3-9 when it writes § Activation. Before E-R3-9 wires holds to a live path:

- Read hold markers only from comments that the factory bot wrote. Before using a parsed hold, require `release` to be `time` exactly when `cls` is `github_rate_limited` and `human` otherwise. Either change `parseHold` to return null on a mismatch (a C34 amendment) or check this in the caller.
- Pass `holdFor` a real generation (never undefined) and a generation and `since` with no `-->`. Either validate this in the writer or tighten `holdFor` (a C34 amendment).
- A `parseHold` result with an unparseable `since` must stay held. Rule 7 already fails closed for `human` holds. E-R3-9 adds a test that keeps it that way.

## Recommendation for wave 7c reviews

FR-65 and FR-66 are pure modules like `hold.mjs`, and the same ratchet can start there. The orchestrator should add a short form of the bar to their review briefs: a surviving mutant is a fix note only when it breaks a behaviour that the contract writes out, or a safety property that the packet names. Every other survivor goes to `## Not fixed`.

## Owner calls

None new. D-FR47 (status-page fetch) stays open and does not affect FR-62.
