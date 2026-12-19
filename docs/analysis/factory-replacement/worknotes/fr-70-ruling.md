# FR-70 ruling: seeding the pause variable for fixtures that state none

> **Type:** Ruling · **Audience:** orchestrator, the FR-70 continuation packet-coder, the FR-70 packet reviewer, the wave 8 reviewer · **Updated:** 2026-12-19
> **Inputs:** `.claude/reports/factory-replacement/FR-70-coder.md` (fr-70 worktree, HEAD `2528ff563`, 15 uncommitted paths), [packets-w8.md § C42](../packets-w8.md#c42-the-pause-fails-closed-fr-70-d-fr37) and [§ FR-70](../packets-w8.md#fr-70-fail-closed-pause-c42-d-fr37)

**Verdict.** Continue on the same uncommitted state with a fresh packet-coder, **continuation 1 of 3**. The coder stopped correctly (R6-c). The blocker is a spec gap, not a code defect: the packet only allowed seeding fixture JSON one file at a time, and about 40 fixtures need it. Ruling type: **re-spec.** The seed moves into one test-side helper, called from the six fixture loaders. That is 7 extra files, inside the 12-file limit, and no further fixture JSON is edited. **No owner decision.**

## What I checked

- **The failures.** I ran the suite on the uncommitted state (Node v22.23.2): tests 1908, pass 1777, fail 39, skipped 92. That matches the coder's report. All 39 are in `rejections`, `lifecycle`, `pipeline`, `converge`, `review-probes` and `review2-probes`, plus one in `entry.test.mjs`.
- **Every fixture loads through `runTrace` (`factory/cimmeria/trace.mjs`) or `createFakeGitHub` (`factory/cimmeria/fake-github.mjs`).** Both are in the production tree. `runTrace` backs the `factory trace` CLI command, and the fake's 404 for a missing variable is what AR6.6 relies on. So the seed must not go there.
- **`factory/tests/setup.mjs` cannot do it.** It is a preload that sets env and stubs `fetch`. It cannot intercept a JSON read or wrap an ES module export. A preload hook that patched `runTrace` would also hide the seed from anyone reading the tests.
- **A probe of the proposed seed** (scratch script, nothing in the worktree changed). For every fixture in `rejections/`, `lifecycle/` and `publish/`, I seeded `FACTORY_PAUSED: "0"` only where `state` has no `variables` key, exempted `rejections/paused` and `rejections/mode_off`, and ran `runTrace`. All 22 rejection fixtures give exactly their `expect.rejections` and `expect.writes`. No lifecycle or publish trace contains `pause variable missing`. Unseeded, 13 rejection, 6 lifecycle and 13 publish fixtures do contain it, which is the cause of the 39 failures.
- **The production path still fails closed.** Without the seed, `runTrace` on `rejections/not_opted_in.json` returns admit `{ code: 'PAUSED', reason: 'pause variable missing' }` with 0 forwarded. With the seed, it returns `NOT_OPTED_IN`, which is today's code. The new AR6.7 pins both results.
- **Limits.** The seed touches no golden (`*.trace.json`), no `policy.json` or `paths.json`, no `CODES` (18), no skip (registry 92, no `HOST:` skip) and not `budgets.mjs` or `MEASURED`. The two trace inputs already state `"0"`, so a 404 read is replaced by a `"0"` read, and the read count (15 in the triage golden) does not move.

## The exemption list differs from the brief's example

The brief suggested exempting `paused`, `publish-pause-unreadable`, `publish-paused-after-route` and `mode_off`. Two of those must be seeded instead:

| Fixture | Ruling | Why |
|---|---|---|
| `rejections/paused` | **Exempt** | It pauses through the env (`policy.paused`), which admit refuses before the live read. Unseeded, it proves that order. Its code stays `PAUSED`. |
| `rejections/mode_off` | **Exempt** | `MODE_OFF` refuses before the live read. Unseeded, it would turn into `PAUSED` if the order ever regressed, so it stays a guard. |
| `rejections/paused-variable` | Not touched | It states `variables` (`"1"`). The seed never overrides a stated `variables` key. |
| `publish/publish-paused-after-route` | **Seeded** | Its point is a pause set *after* the route. Unseeded, the route itself refuses with `pause variable missing`, so the apply-time `"1"` it exists to test is never reached (test 425 fails today). |
| `publish/publish-pause-unreadable` | **Seeded** | Its point is a 500 (`variablesError`) at apply time after a good route. Unseeded, the route refuses first (test 428). |
| `publish/replay` | **Seeded** | Same shape: a mutation sets `"1"` after a good route (test 429). |

The rule is mechanical: **seed `{ FACTORY_PAUSED: "0" }` when the fixture's `state` has no `variables` key and the fixture is not one of the two exempt ids.** A fixture that states `variables`, even `{}`, keeps exactly what it states. A stated `{}` still reads as missing, so it is PAUSED.

## Why this is honest and cannot mask fail-closed behaviour

- The seed lives only in `factory/tests/cimmeria/pause-seed.mjs` and is called from test loaders. `pause.mjs`, `trace.mjs`, `fake-github.mjs` and the `factory trace` command keep "missing = 404 = PAUSED".
- AR6.1 (unit, 404), AR6.6 (route session with `variables` deleted), the updated `policy.test.mjs` N2 case (404 = PAUSED) and the new AR6.7 (`runTrace` on an unseeded fixture) each prove fail-closed on the production code without the seed.
- AR6.8 pins the helper itself: it never overrides a stated variable, never seeds an exempt id, and leaves a stated `{}` alone.
- The revert proof gains one step: removing the seed call from `rejections.test.mjs` fails the 13 rejection fixtures with `PAUSED`, which shows that the seed is what these fixtures depend on and that nothing else hides the missing variable.

## The uncommitted edits: keep all of them

| Path | Ruling |
|---|---|
| `factory/cimmeria/pause.mjs` | Keep. It matches C42 row for row. |
| `factory/tests/cimmeria/review6-pause.test.mjs` | Keep AR6.1 to AR6.6. Add AR6.7 and AR6.8 (below). |
| `traces/triage-opted-in.json`, `traces/shadow-opted-in.json` | Keep. Many tests use this state directly (`freshState`, `createFakeGitHub(fixture.state)`), not through a loader. |
| `publish/interrupt-*.json` (5) | Keep. The unpause mutation `null` to `"0"` is required, because deleting the variable now pauses. The stated `variables` block is redundant with the helper but explicit, and the helper leaves it alone. |
| `policy.test.mjs`, `entry.test.mjs` (lines 199-200), `review2-claim`, `review2-probes`, `review3-stop`, `review5-finalize` | Keep. Each is in the packet's list. |

## The continuation, one fresh packet-coder

**Host:** windows · **Agent:** packet-coder · **Continuation:** 1 of 3 · **Worktree:** `<repo>\.claude\worktrees\fr-70`, branch `factory-replacement/FR-70-pause-fail-closed`, HEAD `2528ff563` with the 15 uncommitted paths kept · **Size:** about 15k working tokens · **Report:** `<wt>\.claude\reports\factory-replacement\FR-70-coder-2.md` · **Return:** `FR-70 <done|blocked|failed> <sha|-> <report-path>`

The packet text in [packets-w8.md § FR-70](../packets-w8.md#fr-70-fail-closed-pause-c42-d-fr37) now carries these steps and the review-6 rules. The brief points the coder at that section and at this note.

Rules, carried here because the coder does not read CLAUDE.md:

1. Use PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. Never run cargo. Use Node v22.22.0: start each command with `$env:PATH='<temp>\factory-compare-73abb5\node-v22.22.0-win-x64;'+$env:PATH;` and check that `node --version` prints `v22.22.0`. If that folder is gone, use any v22.22.0 and name it in the report.
3. Do not run `git merge --ff-only`, `git checkout` or `git stash` on the worktree before step 1. The uncommitted edits are the work.
4. `factory/**` is LF, with 0 CR bytes after each edit. Every file stays under 500 lines.
5. Edit only the files in step 2 plus the 15 already-changed paths. Edit no fixture JSON. Stage with `git add <explicit paths>` and make one commit with the brief's attribution lines. Never push, amend, switch branches or run `git worktree prune`.
6. The goldens `factory/tests/fixtures/cimmeria/traces/*.trace.json`, `policy.json`, `paths.json`, `CODES` (18), `budgets.mjs` and `MEASURED` stay unchanged. Add or remove no skip or todo. No `HOST:` skip. The skip registry stays at 92.
7. Write no login, token, IP or home path into a file.

Steps:

1. **Check the base.** `git -C <wt> rev-parse --short HEAD` is `2528ff563`, and `git -C <wt> status --short` lists exactly the 15 paths in the coder report (14 `M` and `?? factory/tests/cimmeria/review6-pause.test.mjs`). Otherwise return `blocked`.
2. **Edit.**
   - **New** `factory/tests/cimmeria/pause-seed.mjs`:

     ```js
     // Test-side pause seed (C42, FR-70 ruling). A missing FACTORY_PAUSED variable is PAUSED (D-FR37), so a fixture that
     // states no `variables` would refuse PAUSED before the check it exists to prove. seedUnpaused gives such a fixture the
     // unpaused variable '0'. Only tests call it: runTrace, the fake GitHub and the `trace` command still answer a missing
     // variable with a 404, so production code fails closed. The name has no .test, so the test glob skips this file.

     /** Fixtures left unseeded: they refuse before the live pause read, so running them without the variable guards that order. */
     export const UNSEEDED = Object.freeze(['rejections/paused', 'rejections/mode_off']);

     /** seedUnpaused(fixture, id): sets state.variables to { FACTORY_PAUSED: '0' } when the state has no `variables` key and `id` is not in UNSEEDED. Mutates and returns `fixture`. */
     export function seedUnpaused(fixture, id) {
       if (UNSEEDED.includes(id)) return fixture;
       fixture.state ??= {};
       if (!Object.hasOwn(fixture.state, 'variables')) fixture.state.variables = { FACTORY_PAUSED: '0' };
       return fixture;
     }
     ```

   - Six loaders, each a one-line change plus `import { seedUnpaused } from './pause-seed.mjs';` after the file's last import. Replace the named line with the line shown:
     - `factory/tests/cimmeria/rejections.test.mjs` line 18:

       ```js
       const load = (file) => seedUnpaused(JSON.parse(readFileSync(join(DIR, file), 'utf8')), `rejections/${file.replace(/\.json$/, '')}`);
       ```

     - `factory/tests/cimmeria/lifecycle.test.mjs` line 14:

       ```js
       const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')), `lifecycle/${name}`);
       ```

     - `factory/tests/cimmeria/pipeline.test.mjs` line 32:

       ```js
       const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8')), `publish/${name}`);
       ```

     - `factory/tests/cimmeria/converge.test.mjs` line 17:

       ```js
       const load = (dir, name) => seedUnpaused(JSON.parse(readFileSync(join(dir, name), 'utf8')), `${dir === PUBLISH ? 'publish' : 'traces'}/${name.replace(/\.json$/, '')}`);
       ```

     - `factory/tests/cimmeria/review-probes.test.mjs` line 80:

       ```js
       const publishFixture = (name) => seedUnpaused(JSON.parse(readFileSync(join(PUBLISH, `${name}.json`), 'utf8')), `publish/${name}`);
       ```

     - `factory/tests/cimmeria/review2-helpers.mjs` line 21:

       ```js
       export const load = (name) => seedUnpaused(JSON.parse(readFileSync(join(FIX, 'publish', `${name}.json`), 'utf8')), `publish/${name}`);
       ```

   - `factory/tests/cimmeria/review2-probes.test.mjs` lines 249 and 360: `fake.state.variables = {};` and `s.fake.state.variables = {};` become `... = { FACTORY_PAUSED: '0' };` (both are an unpause; the fake checks `rateLimited` before the variable, so line 249 still throws the rate limit).
   - `factory/tests/cimmeria/entry.test.mjs`: make the first line of `grantRead`'s body `if (/actions\/variables\/FACTORY_PAUSED/.test(p)) return { value: '0' };` (test "a triage-class command binds the guard to its wake's subject" fails today because `grantRead` answers the variable path with an issue).
   - `factory/tests/cimmeria/review6-pause.test.mjs`: add `import { readFileSync } from 'node:fs';`, `import { runTrace } from '../../cimmeria/trace.mjs';` and `import { seedUnpaused } from './pause-seed.mjs';`, then append:

     ```js
     test('AR6.7 runTrace on a fixture with no pause variable is PAUSED; the test seed restores its own refusal', async () => {
       const raw = JSON.parse(readFileSync(new URL('../fixtures/cimmeria/rejections/not_opted_in.json', import.meta.url), 'utf8'));
       const unseeded = await runTrace(structuredClone(raw));
       assert.deepEqual(unseeded.steps.find((s) => s.rejection)?.rejection, PAUSED_MISSING);
       assert.equal(unseeded.summary.forwarded, 0);
       const seeded = await runTrace(seedUnpaused(structuredClone(raw), 'rejections/not_opted_in'));
       assert.equal(seeded.steps.find((s) => s.rejection)?.rejection.code, 'NOT_OPTED_IN');
     });

     test('AR6.8 the test seed never overrides a stated variable or an exempt fixture', () => {
       assert.deepEqual(seedUnpaused({ state: { variables: { FACTORY_PAUSED: '1' } } }, 'publish/x').state.variables, { FACTORY_PAUSED: '1' });
       assert.deepEqual(seedUnpaused({ state: { variables: {} } }, 'publish/x').state.variables, {});
       assert.equal(Object.hasOwn(seedUnpaused({ state: {} }, 'rejections/paused').state, 'variables'), false);
       assert.equal(Object.hasOwn(seedUnpaused({ state: {} }, 'rejections/mode_off').state, 'variables'), false);
       assert.deepEqual(seedUnpaused({ state: {} }, 'rejections/not_opted_in').state.variables, { FACTORY_PAUSED: '0' });
     });
     ```

3. **Run the new file.** `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review6-pause.test.mjs` gives `# pass 8`, `# fail 0`. Paste the totals.
4. **Full suite.** `node --test --import ./factory/tests/setup.mjs "factory/tests/**/*.test.mjs"`. Expected: tests 1910, pass 1818, fail 0, skipped 92. Then `git -C <wt> status --short -- factory/tests/fixtures/cimmeria/traces/*.trace.json factory/cimmeria/policy.json factory/cimmeria/paths.json factory/tests/cimmeria/budgets.mjs` prints nothing. Paste both. If a golden shows a diff, run `git checkout -- <golden>` and return `blocked`.
5. **Commit** with the packet subject `factory: a missing or malformed FACTORY_PAUSED variable pauses the factory (FR-70)`. Stage the 15 earlier paths, the new `pause-seed.mjs` and the 6 loader files: 22 paths in all. Then `git -C <wt> status --short` is empty.
6. **Revert proofs, after the commit, one at a time.** Restore each with `git -C <wt> checkout -- <file>` before the next.
   - (a) In `factory/cimmeria/pause.mjs`, replace the 404 line with `if (/-> 404:/.test(String(e?.message))) return null;`, so a 404 is not paused again. Run step 3: AR6.1, AR6.6 and AR6.7 fail. Paste, then restore the file.
   - (b) In `factory/tests/cimmeria/rejections.test.mjs`, make line 18 the bare `JSON.parse(readFileSync(join(DIR, file), 'utf8'))` again. Run that file: 16 tests fail (the 13 rejection fixtures in the coder report's failing group, and the three named `rejection fixtures:` tests), each on `PAUSED`. Paste the count, then restore the file. `git -C <wt> status --short` is empty at the end.

**Blocked if:** a golden or `MEASURED` changes, a rejection fixture's `expect` no longer matches, any fixture JSON beyond the 7 already edited needs a change, or a test outside the files above fails.

## Review bar for the FR-70 packet review

The packet reviewer checks the C42 table, AR6.1 to AR6.8, the exemption list above (two ids, no more), and that the seed appears only in `factory/tests/cimmeria/**`. A request to seed or exempt more fixtures, or to move the seed into `trace.mjs`, `fake-github.mjs` or `setup.mjs`, is outside this ruling and goes to `## Not fixed`.

## Owner calls

None. D-FR37 already decided "missing = PAUSED". The owner action it creates is unchanged: create the `FACTORY_PAUSED` repository variable with `0` before any live mode.
