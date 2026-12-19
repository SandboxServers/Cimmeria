# factory-replacement: wave 8 (review-6 pass: the model and push boundaries, a fail-closed run gate and pause)

> **Type:** Reference · **Audience:** packet-coder, packet-reviewer, documentation-writer · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [review-6 ruling](worknotes/astra-review-6.md), [activation matrix](worknotes/activation-matrix.md), [wave 7 packets and the review-5 rules](packets-w7.md), [wave 6 packets and the review-3 rules](packets-w6.md), [owner answers](worknotes/owner-answers-2026-12-19.md)

Wave 8 answers the [sixth review](worknotes/astra-review-6.md) of `fr-main` at `9acf85d48`. It is small and corrective. Its packets make the four boundaries the review found open fail closed (F01, F02, D-FR37), and make the docs and the PR body say only what is enforced (F11). Like waves 6 and 7 it is offline only: no packet pushes, opens a PR, runs a workflow or changes a GitHub setting. The factory stays off, and pilot stays disabled.

## Waves, merge order and review gates

Wave 8 is one wave of seven packets (FR-73 added by ruling). Each packet merges no-ff into `factory-replacement/fr-main` through `ops` (`merge-noff.ps1`), in the order below. Packets get no PRs of their own: wave 8 ships in the open campaign PR #2356, which `ops` updates by pushing `fr-main`. `ops` creates each packet worktree from `origin/main`. The coder's first command fast-forwards it to the `fr-main` tip named in the brief, and that tip must already contain every packet the packet depends on.

| Order | Packet | Agent | Depends on | Starts |
|---|---|---|---|---|
| 1 | FR-70 fail-closed pause | packet-coder | - | at once |
| 2 | FR-67 model-spawn boundary | packet-coder | - | at once |
| 3 | FR-68 push boundary | packet-coder | FR-67 (both write `manifest.json`) | after FR-67 merges |
| 4 | FR-69 fail-closed run gate | packet-coder | FR-67, FR-70 | after both merge |
| 5 | FR-71 factory.md corrections | documentation-writer | FR-69 merged (it describes the merged code) | after FR-69 merges |
| 6 | FR-73 the factory suite is green (FR-72 review 1 ruling) | packet-coder | FR-71 merged (`3dba0c781`) | at once |
| 7 | FR-72 PR body refresh | documentation-writer | FR-71, FR-73 | last |

**Why this order.**

- FR-70 and FR-67 share no file, so they run in parallel; merge FR-70 first.
- FR-67 and FR-68 both change donor-derived files (`commands/run.mjs` under a new L12, `commands/branch.mjs` under a new L13), so both write `factory/upstream/manifest.json` and may write a batch record. They run one after the other.
- FR-69 edits `run-gate.mjs`, which FR-67 also touches (one grant line), and its tests need FR-70's seeded pause variable.
- FR-71 and FR-72 describe the merged code and the final tip.
- FR-73 was added by the [FR-73 ruling](worknotes/fr-73-ruling.md) after FR-72 review pass 1: at `3dba0c781` two factory tests fail (FR-71 leftovers), which fails the `factory` job and `ci gate`. It merges before FR-72, whose test lines are measured after it.

**Review gates.**

1. A packet loop (campaign-packet skill § 4) runs as soon as each implementer returns `done`.
2. The wave review runs on the integrated `fr-main` tip after FR-72 (FR-73 merged first). It looks hardest at: the grant key meaning the same thing in `executor.mjs` and `run-gate.mjs`; the check order in C41 against C39 (mode, then pause, then grant); the L12 and L13 records; the reference-allowlist rows; the pause seed (the trace inputs and the five interrupt fixtures state `"0"`, every other fixture gets it only from the test-side `seedUnpaused`, with exactly two exemptions; [FR-70 ruling](worknotes/fr-70-ruling.md)); and whether `factory.md` and `pr-body.md` claim anything wave 8 did not build.
3. Then `ops` pushes `fr-main`, and updates the PR body with `gh pr edit 2356 --body-file docs/analysis/factory-replacement/pr-body.md`. PR #2356 merges after CI is green and the owner approves (R1-6 in the [activation matrix](worknotes/activation-matrix.md)).

## Review-6 rules (every wave 8 packet carries these; CLAUDE.md is not read)

**W5 rules 1-13**, restated:

1. **Host: windows.** Use PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. **Worktree start.** `ops` creates the worktree from `origin/main`. Your first command is `Set-Location <wt>; git merge --ff-only <fr-main tip from the brief>`. If that fails, return `blocked`.
3. **No cargo.** Node runs directly: `npm run test:factory`, or one file with `node --test --import ./factory/tests/setup.mjs <file>`.
4. **Git.** Edit only the files the packet lists. Stage them with `git add <explicit paths>`, and make one commit with the given subject and the brief's attribution lines. Never `git stash`, push, `git worktree prune`, switch branches or amend.
5. **Line endings.** `factory/**` is LF. `docs/**/*.md` is CRLF: after writing one, run `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
6. **Size caps.** A file you write is at most 500 lines (soft) and 700 (hard).
7. **No secrets, no network.** Put no token, real login, IP or account name in any file. Tests reach no network. A test that needs HTTP uses `startFakeServer` on `127.0.0.1` and closes it in `finally`. Use placeholder logins only: `fixture-maintainer`, `fixture-writer`, `fixture-outsider`, `cimmeria-factory[bot]`.
8. **Donor-derived files** (anything not `cimmeriaOwned` in `factory/upstream/manifest.json`) change only through `node factory/upstream/sync.mjs`. After a hand edit, run `node factory/upstream/sync.mjs record-local --dest <file> --id <L-id> --why "<text>"`. `node factory/upstream/sync.mjs check` must print ok before the commit. Everything under `factory/cimmeria/**`, `factory/tests/cimmeria/**` and `factory/tests/fixtures/cimmeria/**`, plus `factory/tests/setup.mjs`, is Cimmeria-owned and needs no record.
9. **Tests first.** Write the tests, run them, and paste the failing output. Then implement. Run the file and `npm run test:factory`, and paste the totals (tests, pass, fail, skip, todo). Commit. Run the packet's revert proof yourself and paste its failing output.
10. **Goldens.** The two golden files `factory/tests/fixtures/cimmeria/traces/*.trace.json` must not change in wave 8. FR-70 edits the trace **input** files beside them (`triage-opted-in.json`, `shadow-opted-in.json`), never a `.trace.json`. If a golden shows a diff, run `git checkout -- <golden>` and return `blocked`.
11. **Skips.** Add or remove no skip. No `HOST:` skip, ever. The skip registry stays at 92.
12. **Owner decisions.** Code the default the packet states, and never widen it. Never push, open a PR, change a GitHub setting or run a workflow.
13. **Report** at `<wt>\.claude\reports\factory-replacement\FR-NN-<role>.md`. Return exactly one line: `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

**Earlier rules kept:**

- A test that measures requests uses `startFakeServer` and spawns the CLI through the helpers in `factory/tests/cimmeria/review2-helpers.mjs`: `cli`, `session`, `freshState`, `fixture`, `claimComment`, `FUTURE`, `PAST`, `BOT`, `FIX`.
- `CODES` stays at 18 (R3-d). Wave 8 adds no code; it reuses `MODE_OFF`, `PAUSED`, `UNSUPPORTED_ROUTE`, `UNSUPPORTED_COMMAND` and `UNAUTHORIZED_APPROVAL`.
- `policy.json` and `paths.json` stay byte-identical, because they feed `policyVersion` (R3-f). Wave 8 needs no policy change: every new check reads fields `policy.json` already has (`unsupportedAgents`, `capabilities.needs`, `commands.denied`).
- `record-local` for an existing id replaces that id's whole text (R3-e). Wave 8 uses only the new ids **L12** (FR-67) and **L13** (FR-68), so this does not bite; never reuse L1 to L11.
- R5-a names exact, R5-b red first, R5-c `budgets.mjs` and `MEASURED` unchanged, R5-d no new CLI command (no key in `COMMANDS`, no class in `policy.json`), R5-e time only from `now()` in `claim.mjs`.

**Changed by review 6:**

- **R3-g is lifted by FR-70 and only by FR-70.** A missing `FACTORY_PAUSED` repository variable now reads as PAUSED (D-FR37). Until FR-70 merges, packets based on an older tip keep the old rule.
- **R6-a Names.** New tests are named `AR6.<n> <text>`, exactly as this file gives them. No `todo`, no `skip`.
- **R6-b No new exports from `factory/cli.mjs`.** `cli-exports.test.mjs` pins the list. New code is imported from its own module.
- **R6-c Stop at the stated blocks.** Each packet names when to return `blocked` instead of widening its file list. Follow it.

## Contract (wave 8)

These add to the contracts in [work-packets.md](work-packets.md), [packets-w6.md](packets-w6.md) and [packets-w7.md](packets-w7.md). Where they conflict, this file wins.

### C39. The model executor (FR-67, F01)

```js
// factory/cimmeria/executor.mjs (new, Cimmeria-owned)
import { spawnSync } from 'node:child_process';            // the same import form as run.mjs, so the stub loader still sees it
import { PolicyRejection, loadPolicy } from './policy.mjs';
export function modelKey(agent, subject)                     // `${agent}#${subject?.type}#${subject?.number}#${subject?.generation?.id ?? ''}`
export function grantModelRun(key)                           // adds key to a module-level Set
export function modelRefusal(key, policy)                    // pure -> null | { code, reason }
export function spawnModel(key, args, opts, policy = loadPolicy()) // -> spawnSync result | { error: PolicyRejection, refused }
export function setModelExecutor(fn)                         // test seam; returns the previous executor
```

`modelRefusal(key, policy)` returns the first that applies:

1. `policy.mode === 'off'`: `{ code: 'MODE_OFF', reason: 'the model does not run in mode off' }`.
2. `!['shadow', 'triage', 'pilot'].includes(policy.mode)`: `{ code: 'MODE_OFF', reason: 'unknown mode <mode>' }`.
3. `policy.paused === true`: `{ code: 'PAUSED', reason: 'factory is paused' }`.
4. The key is not in the grant set: `{ code: 'UNAUTHORIZED_APPROVAL', reason: 'no run-gate grant' }`.
5. Otherwise `null`.

No reason, message or comment in `factory/**` outside `factory/lib/github.mjs` and `factory/tests/**` may contain the word "authorization": reference-scan rule `g` flags it there, and it gets no allowlist row. Write "grant", "approval" or "permission" instead ([FR-67 ruling](worknotes/fr-67-ruling.md)).

`spawnModel(key, args, opts, policy)`:

- With a test executor installed, return `executor(key, args, opts, launch)`, where `launch(args, opts)` is the internal function below.
- Compute `modelRefusal(key, policy)`, then delete the key from the grant set whether or not it refused (a grant is single use, and a refusal uses it up). On a refusal, return `{ error: new PolicyRejection(r), refused: r }` and spawn nothing. Otherwise return `launch(args, opts)`.
- `launch` is `(args, opts) => spawnSync(process.env.CLAUDE_BIN ?? 'claude', args, opts)`. This is the only line in `factory/**` that spawns the agent binary, and reference-scan rule c sees it there.

`setModelExecutor(fn)` throws `new Error('setModelExecutor is test-only')` unless `process.env.FACTORY_TEST_EXECUTOR === '1'`. It stores `fn` (or `null`, which restores the real path) and returns the previous value. Only `executor.mjs` and `factory/tests/**` may contain the text `setModelExecutor(`.

`factory/tests/setup.mjs` sets `process.env.FACTORY_TEST_EXECUTOR = '1'` and installs `setModelExecutor((key, args, opts, launch) => launch(args, opts))`, so the in-process suite spawns exactly as before. Child processes the tests spawn do not import `setup.mjs`, so they run the real executor.

**The grant.** `runGate` calls `grantModelRun(modelKey(agent, subject))` immediately before its final `return null`, and only when `policy.mode` is shadow, triage or pilot. In mode off it returns `null` without a grant, so the executor refuses with `MODE_OFF`.

**The call site.** `run.mjs` (donor-derived, L12) replaces its spawn with `const r = spawnModel(modelKey(agent, w.subject), claudeArgs, { cwd: ROOT, env, input: prompt, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: false });` and, directly below it and before `if (r.error)`, adds `if (r.refused) { setOutput('rejected', r.refused.code); return stop(`${r.refused.code}: ${r.refused.reason}`); }`. A refusal therefore records `stopped` with 0 model calls, never `unavailable`.

### C40. The push gate (FR-68, F01)

```js
// factory/cimmeria/push-gate.mjs (new, Cimmeria-owned, pure)
export function pushRefusal(policy) // -> null | { code, reason }
```

The first that applies: mode `off` gives `MODE_OFF` `'pushes do not run in mode off'`; `policy.paused === true` gives `PAUSED` `'factory is paused'`; mode other than `pilot` gives `UNSUPPORTED_COMMAND` `'pushes run only in pilot mode'`; `policy.commands.denied` includes `'push'` gives `UNSUPPORTED_COMMAND` `'push is a denied command'`; otherwise `null`. With today's `policy.json` it always refuses.

`pushBundle` (`commands/branch.mjs`, donor-derived, L13) calls `pushRefusal(loadPolicy())` after the docs-keeper refusal block and before `git(['bundle', 'verify', bundle])`. On a refusal: `summary(`${agent}: not pushing: ${r.code}: ${r.reason}`); console.error(`factory rejected ${r.code}: ${r.reason}`); return null;`.

### C41. The run gate fails closed (FR-69, F02)

`runGate({ offline, gh, subject, agent, policy })` keeps its signature and return shape. Its checks run in this order; the first that fails returns:

| # | Check | Return on failure |
|---|---|---|
| 1 | `policy.mode === 'off'` | `null` (no grant; C39 refuses the spawn) |
| 2 | mode is one of shadow, triage, pilot | `{ reason: 'deferred: MODE_OFF unknown mode <mode>', rejected: 'MODE_OFF' }` |
| 3 | not offline | `{ reason: 'deferred: offline run refused in <mode> mode' }` (unchanged text) |
| 4 | role: in shadow and triage `agent === 'triage'`; in pilot, `agent` is a key of `policy.capabilities?.needs` and not in `policy.unsupportedAgents` | `{ reason: 'deferred: UNSUPPORTED_ROUTE agent <agent> may not run in <mode> mode', rejected: 'UNSUPPORTED_ROUTE' }` |
| 5 | `subject?.type === 'issue' && Number.isInteger(subject.number) && subject.number > 0` | `{ reason: 'deferred: UNSUPPORTED_ROUTE subject is not an issue with a valid number', rejected: 'UNSUPPORTED_ROUTE' }` |
| 6 | triage only: `subject.claim?.id > 0` | `{ reason: 'deferred: no execution claim' }` (unchanged text) |
| 7 | `subject.generation?.id` is present | `{ reason: 'deferred: UNAUTHORIZED_APPROVAL no approval generation in the wake', rejected: 'UNAUTHORIZED_APPROVAL' }` |
| 8 | `subject.approval?.inputHash` is a non-empty string | `{ reason: 'deferred: UNAUTHORIZED_APPROVAL no approval receipt in the wake', rejected: 'UNAUTHORIZED_APPROVAL' }` |
| 9 | `gh` is present | `{ reason: 'deferred: PAUSED no GitHub client for the pre-model check', rejected: 'PAUSED' }` |
| 10 | triage only: the claim read and ownership verdict (existing code, unchanged) | as today |
| 11 | `preModelCheck(gh, subject, policy)` in every live mode (existing code, now unconditional) | as today |
| 12 | grant (C39) | `null` |

Shadow forwards no write, so a shadow run has no execution claim to check (step 6 and 10 are triage only). That is an architect ruling; the reservation that stops a double paid dispatch is R2-8 in the [activation matrix](worknotes/activation-matrix.md).

### C42. The pause fails closed (FR-70, D-FR37)

`pauseVerdict(gh, { rethrow })` keeps its signature. The repository variable is read first:

| Read result | Verdict |
|---|---|
| 200 with `value === '1'` | `PAUSED` `'factory is paused (FACTORY_PAUSED variable)'` (unchanged) |
| 200 with `value === '0'` | not paused by the variable |
| 200 with any other value, including `''`, `null`, a missing `value`, `'true'`, `'2'` | `PAUSED` `'pause variable malformed'` |
| 404 | `PAUSED` `'pause variable missing'` |
| a rate-limit refusal with `rethrow` | thrown (unchanged) |
| any other error | `PAUSED` `'pause state unreadable'` (unchanged) |

Then, only when the variable said `'0'`, `process.env.FACTORY_PAUSED === '1'` gives `PAUSED` `'factory is paused (FACTORY_PAUSED env)'` (unchanged). The environment variable adds a pause; it never removes one. Compare with `String(v?.value)` exactly as today, so a number `0` from a fake reads as `'0'`.

The owner action this creates: the `FACTORY_PAUSED` repository variable must exist, with `0` to run and `1` to pause. A missing variable keeps the factory paused.

## FR-70. Fail-closed pause (C42, D-FR37)

**Host:** windows · **Agent:** packet-coder · **Depends on:** - · **Worktree:** fr-70 · **Branch:** factory-replacement/FR-70-pause-fail-closed · **Rules:** review-6 rules · **Default coded:** a missing or malformed variable is PAUSED (D-FR37)

**Files.**

- `factory/cimmeria/pause.mjs` (the verdict; update the header comment, which says a 404 means not paused).
- `factory/tests/cimmeria/review6-pause.test.mjs` (new).
- Trace inputs: `factory/tests/fixtures/cimmeria/traces/triage-opted-in.json` and `shadow-opted-in.json`. Add `"variables": { "FACTORY_PAUSED": "0" }` to each `state`. `freshState()` clones `fixture.state`, so every session test gets it.
- Publish fixtures whose unpause step sets `"value": null`: `interrupt-after-add.json` (line 134), `interrupt-after-first-remove.json` (134), `interrupt-after-marker.json` (133), `interrupt-after-result.json` (134), `interrupt-ambiguous.json` (140). Change `null` to `"0"`, and seed `"FACTORY_PAUSED": "0"` in the state where the variable is missing. Find the folder with Glob `factory/tests/fixtures/cimmeria/**/interrupt-*.json`.
- `factory/tests/cimmeria/policy.test.mjs`: the `gh` helper (lines 14-24) answers `{ value: '0' }` for the `FACTORY_PAUSED` path. The test at line 55 (a 404 is OK) now expects `PAUSED` `'pause variable missing'`. Update the cases at lines 96-101 and 119-121 the same way.
- `factory/tests/cimmeria/entry.test.mjs` (lines 199-200).
- Tests that `delete ... variables.FACTORY_PAUSED` to unpause set it to `'0'` instead: `review2-claim.test.mjs`, `review2-probes.test.mjs`, `review3-stop.test.mjs`, `review5-finalize.test.mjs`. In `review2-probes.test.mjs`, the two `variables = {}` unpauses (lines 249 and 360) become `{ FACTORY_PAUSED: '0' }` too.
- `factory/tests/cimmeria/entry.test.mjs` `grantRead`: answers the `FACTORY_PAUSED` path with `{ value: '0' }`.
- **The test-side pause seed** ([FR-70 ruling](worknotes/fr-70-ruling.md), which gives the exact code): a new `factory/tests/cimmeria/pause-seed.mjs` exports `seedUnpaused(fixture, id)` and `UNSEEDED`. It sets `state.variables` to `{ FACTORY_PAUSED: '0' }` only when the fixture's `state` has no `variables` key and `id` is not `rejections/paused` or `rejections/mode_off`. Seven fixture loaders call it, one line each: `rejections.test.mjs`, `lifecycle.test.mjs`, `pipeline.test.mjs`, `converge.test.mjs`, `review-probes.test.mjs`, `review2-helpers.mjs` and, from [FR-70 ruling 2](worknotes/fr-70-ruling-2.md), `cli-parity.test.mjs`. The seed lives only in `factory/tests/cimmeria/**`. `pause.mjs`, `trace.mjs`, `fake-github.mjs` and `setup.mjs` keep a missing variable as a 404, so it is PAUSED.
- No other fixture JSON is edited. `publish-paused-after-route`, `publish-pause-unreadable` and `replay` are seeded, not exempt: each sets its pause after a good route.

**Steps.**

1. Write `review6-pause.test.mjs` with these tests, using a fake `gh` whose `req('GET', path)` answers from a table:
   - `AR6.1 a missing pause variable is PAUSED` (404: code `PAUSED`, reason `pause variable missing`).
   - `AR6.2 a malformed pause variable is PAUSED` (loop over `''`, `'true'`, `'2'`, `null`, and an object with no `value`).
   - `AR6.3 FACTORY_PAUSED=0 is not paused` (null).
   - `AR6.4 FACTORY_PAUSED=1 is paused` (unchanged reason).
   - `AR6.5 the env pause adds to a variable of 0` (variable `'0'`, `process.env.FACTORY_PAUSED = '1'` restored in `finally`: `PAUSED`, env reason).
   - `AR6.6 route with no pause variable wakes nothing`: `session(freshState() with variables deleted)`, `route()`; assert `rejected` is `PAUSED` and the wake list is empty.
   - `AR6.7 runTrace on a fixture with no pause variable is PAUSED; the test seed restores its own refusal` (added by the ruling: unseeded `rejections/not_opted_in.json` is admit `PAUSED` `pause variable missing` with 0 forwarded; seeded, it is `NOT_OPTED_IN`).
   - `AR6.8 the test seed never overrides a stated variable or an exempt fixture` (added by the ruling).
2. Run the file; AR6.1, AR6.2 and AR6.6 must fail at the base. Paste the output.
3. Change `pause.mjs` per C42. Seed the fixtures and update the tests listed above.
4. Run the file, then `npm run test:factory`; paste the totals. The two `.trace.json` goldens must be unchanged and `budgets.mjs` untouched (the triage golden still shows 15 reads). After the ruling the totals are tests 1910, pass 1818, fail 0, skipped 92. Commit.
5. **Revert proofs**, after the commit: (a) make a 404 not paused again and run `review6-pause.test.mjs`; AR6.1, AR6.6 and AR6.7 fail. (b) Remove the `seedUnpaused` call from `rejections.test.mjs` and run that file; 16 tests fail on `PAUSED`. (c) From review fix 1: remove it from `cli-parity.test.mjs` and run that file; 6 tests fail. Paste each, then `git checkout -- <file>`.

**Status (2026-12-19).** The first coder run returned `blocked` on the old 12-file seeding limit (R6-c), correctly. The [FR-70 ruling](worknotes/fr-70-ruling.md) replaced per-fixture seeding with the test-side seed, and the continuation committed `861f8625f`. Review pass 1 returned `decision`: `cli-parity.test.mjs` line 23 loaded the lifecycle fixtures without the seed, so 5 of its lifecycle cases compared 0 writes to 0, and the sixth (`edit-reopen`) compared refusal codes that were all `PAUSED`. [FR-70 ruling 2](worknotes/fr-70-ruling-2.md) adds the seventh loader and a guard. A fresh packet-coder applies **Review fix 1** below (review fix, pass 1 of 3). Then a fresh packet-reviewer runs pass 2 over `861f8625f..<fix sha>`. Merged `e3d227f92`.

**Review fix 1 (ruling 2).** Worktree fr-70, branch `factory-replacement/FR-70-pause-fail-closed`, base `861f8625f` with a clean tree. Exactly 3 files, all under `factory/tests/cimmeria/` (Cimmeria-owned, LF, no `record-local`):

1. `cli-parity.test.mjs`:
   - Add `import { seedUnpaused } from './pause-seed.mjs';` after the `fake-server.mjs` import.
   - Replace line 23 with `const load = (rel) => seedUnpaused(JSON.parse(readFileSync(join(FIX, rel), 'utf8')), rel.replace(/\.json$/, ''));`. Follow it with the comment `// The one parity fixture whose events all refuse, so it forwards nothing; every other one must compare real writes.` and then `const ZERO_WRITES = new Set(['lifecycle/edit-reopen.json']);`.
   - After `const run = runs[i];` add ``assert.ok(!run.steps.some((s) => s.rejection?.reason === 'pause variable missing'), `${rel} ${ev.name}: the fixture loaded without the pause seed`);``.
   - Replace the `if (rel === 'traces/triage-opted-in.json') assert.ok(total > 0, ...)` line with ``if (!ZERO_WRITES.has(rel)) assert.ok(total > 0, `${rel}: a parity pass that compares nothing proves nothing`);``.
2. `review2-claim.test.mjs`: in the `pausedAfterClaim` doc comment, change `The pause variable is removed before return.` to `The pause variable is set back to '0' before return.`
3. `policy.test.mjs`: rename the predicate `absent` to `isPauseRead` (the declaration and its 2 uses, lines 98 to 102).

Run `cli-parity.test.mjs`: 9 tests, 9 pass, and the log lines read 3, 3, 0, 3, 3, 4, 3 writes, each equal to trace forwarded. Run the full suite: tests 1910, pass 1818, fail 0, skipped 92. Commit the 3 paths as `test(factory): seed the cli-parity loader and fail a parity case that compares nothing (FR-70 review fix 1)`. **Revert proof**, after the commit: restore line 23 to the bare `JSON.parse(...)` and run the file. Expect `# fail 6`, one per lifecycle fixture, each on `the fixture loaded without the pause seed`. Then `git checkout -- factory/tests/cimmeria/cli-parity.test.mjs`. Blocked if any other test changes result, a golden or fixture JSON would change, or a fourth file is needed.

**Blocked if:** a golden changes, `MEASURED` moves, a rejection fixture's `expect` no longer matches, any fixture JSON beyond the seven listed above needs a change, or the work needs any file beyond the ones listed above.

**Commit subject:** `factory: a missing or malformed FACTORY_PAUSED variable pauses the factory (FR-70)`

## FR-67. The model-spawn boundary (C39, F01)

**Host:** windows · **Agent:** packet-coder · **Depends on:** - · **Worktree:** fr-67 · **Branch:** factory-replacement/FR-67-model-executor · **Rules:** review-6 rules · **Default coded:** the model runs only in a live mode, unpaused, after the run gate granted it

**Files.**

- `factory/cimmeria/executor.mjs` (new, C39).
- `factory/commands/run.mjs` (donor-derived): the import, the spawn call at line 323 and the refusal line. Record it with `record-local --dest factory/commands/run.mjs --id L12 --why "FR-67 (review 6 F01): the model is spawned only through factory/cimmeria/executor.mjs, which refuses in mode off, while paused, or without a run-gate grant"`. If `spawnSync` is now unused in `run.mjs`, leave the import alone (the four `pwsh` spawns still use it).
- `factory/cimmeria/run-gate.mjs`: import `grantModelRun` and `modelKey`; one grant line before the final `return null`, inside a live-mode check.
- `factory/tests/setup.mjs`: the two lines in C39.
- `factory/cimmeria/reference-allowlist.json`: move the `spawnSync(process.env.CLAUDE_BIN ?? 'claude'` row from `factory/commands/run.mjs` to `factory/cimmeria/executor.mjs` (count 1; `why`: "the executor's launch, the only spawn of the agent binary; refused in mode off, while paused and without a run-gate grant"). If `record-local` changes a batch file's count of a listed pattern (for example `client(` in `factory/upstream/batches/FR-15.json`), update that row's count.
- `factory/upstream/manifest.json`: first add the `localChanges` key by hand, after `L11` (`record-local` throws on an id that is not there yet, as for `L10` and `L11`): `"L12": "commands/run.mjs: the model is spawned only through cimmeria/executor.mjs, which refuses in mode off, while paused, or without a run-gate grant (FR-67, review 6 F01)"`. After that, `sync.mjs record-local` writes the hashes and batch records.
- `factory/tests/cimmeria/review6-boundary.test.mjs` (new).
- `factory/tests/fixtures/cimmeria/review6/direct-run.mjs` (new): a script that imports `cmdRun` from `factory/cli.mjs` and calls it once with the arguments it reads from `process.argv[2]` (JSON).

**Steps.**

1. Write `review6-boundary.test.mjs`:
   - `AR6.7 a direct cmdRun in mode off spawns no model`: spawn `process.execPath` with `[direct-run.mjs, JSON.stringify(args)]` and **no** `--import` of `setup.mjs`. The env deletes `FACTORY_MODE`, `FACTORY_PAUSED`, `FACTORY_TEST_EXECUTOR`, `GH_TOKEN`, `GITHUB_TOKEN`, `GITHUB_API_URL` and `FACTORY_TEST_ORIGIN`, sets `FACTORY_BOT_LOGIN=cimmeria-factory[bot]`, `CI=1`, `GITHUB_REPOSITORY=fixture/cimmeria` and `CLAUDE_BIN` to a shim that writes a marker file when run. Build the shim and the run arguments the way `factory/tests/review-run.test.mjs` does (its `claudeShim` and the wake near line 84), with `offline: true` and the `--out` path in a temp dir. Assert: the marker file does not exist, `stop.json` beside the out file has a `reason` starting `MODE_OFF:`, and `run.json` has `model_calls` 0.
   - `AR6.8 a direct cmdRun with FACTORY_PAUSED=1 spawns no model`: the same with `FACTORY_PAUSED=1` added; the marker is absent.
   - `AR6.9 modelRefusal refuses off, unknown, paused and ungranted`: unit cases for C39 steps 1 to 5, with a granted key returning null.
   - `AR6.10 spawnModel without a grant is refused even in triage`: `const prev = setModelExecutor(null)`, restore in `finally`; `spawnModel(key, [], {}, loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }))` returns `refused.code === 'UNAUTHORIZED_APPROVAL'`; after `grantModelRun(key)` with `CLAUDE_BIN` set to a missing path, it returns an `error` with code `ENOENT` (the spawn was attempted), and a second call is refused again (single use).
   - `AR6.11 only the executor and tests install a model executor`: walk `factory/` (skip `node_modules`) and assert that `setModelExecutor(` appears only in `factory/cimmeria/executor.mjs` and under `factory/tests/`.
   - `AR6.12 setModelExecutor refuses outside tests`: with `FACTORY_TEST_EXECUTOR` deleted (restored in `finally`), the call throws.
2. Run the file; AR6.7 and AR6.8 fail at the base (the shim runs), and the rest fail on the missing module. Paste the output.
3. Implement C39. Run `node factory/upstream/sync.mjs check` (ok).
4. Run the file, then `npm run test:factory`; paste the totals. The existing spawn tests (`capabilities.test.mjs` "a claude spawn error records unavailable", `agent-env.test.mjs`, `review3-checkpoint.test.mjs`) must stay green. Commit.
5. **Revert proof:** make `modelRefusal` return `null` and run `review6-boundary.test.mjs`; AR6.7 to AR6.10 fail (AR6.9 unit-tests `modelRefusal`), and AR6.11 and AR6.12 pass. Paste, then `git checkout -- factory/cimmeria/executor.mjs`.

**Status (2026-12-19).** The first coder run returned `blocked` because reference-scan rule `g` flagged the old C39 reason text (`no run-gate authorization`) in `executor.mjs`. The [FR-67 ruling](worknotes/fr-67-ruling.md) changed the text to `no run-gate grant`, kept rule `g` and the allowlist as they are, and accepted the hand-added `L12` key and the AR6.8 form. A fresh packet-coder continues on the uncommitted state (continuation 1 of 3, no fast-forward) and follows the ruling's steps. The expected totals are tests 1908, pass 1816, fail 0, skipped 92. Merged `e59bceb40`.

**Blocked if:** a child-process test that runs in triage or shadow now stops with `UNAUTHORIZED_APPROVAL` (its wake skipped the run gate), or the reference scan needs a rule change.

**Commit subject:** `factory: the model runs only through an executor that refuses off, paused and ungranted runs (FR-67)`

## FR-68. The push boundary (C40, F01)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-67 · **Worktree:** fr-68 · **Branch:** factory-replacement/FR-68-push-gate · **Rules:** review-6 rules · **Default coded:** no push in any mode today (`push` is denied)

**Files.**

- `factory/cimmeria/push-gate.mjs` (new, C40).
- `factory/commands/branch.mjs` (donor-derived): import `pushRefusal` and `loadPolicy`; the refusal block in `pushBundle`. Record it with `record-local --dest factory/commands/branch.mjs --id L13 --why "FR-68 (review 6 F01): pushBundle refuses unless the mode is pilot, nothing is paused and push is not a denied command"`.
- `factory/cimmeria/reference-allowlist.json`: the `branch.mjs` `git(['push'` row keeps count 1; append "; refused by factory/cimmeria/push-gate.mjs unless pilot, unpaused and not denied" to its `why`. Update a batch-file count only if `record-local` moved it.
- `factory/upstream/manifest.json`: first add the `localChanges` key by hand, after `L12` (`record-local` throws on an id that is not there yet; [FR-67 ruling](worknotes/fr-67-ruling.md) ruling 2): `"L13": "commands/branch.mjs: pushBundle refuses unless the mode is pilot, nothing is paused and push is not a denied command (FR-68, review 6 F01)"`. Leave `L1` to `L12` byte for byte. After that, `sync.mjs record-local` writes the hashes and batch records.
- `factory/tests/cimmeria/review6-push.test.mjs` (new).

**Steps.**

1. Write `review6-push.test.mjs`:
   - `AR6.13 pushRefusal refuses off, paused, non-pilot and denied`: synthetic policies for each row of C40, and `{ mode: 'pilot', paused: false, commands: { denied: [] } }` returns null.
   - `AR6.14 pushBundle refuses before git in mode off`: in-process (setup.mjs leaves mode off), `pushBundle({ bundle: <missing path in a temp dir>, plan: { local: 'factory/x', remote: 'factory/x' }, agent: 'triage', result: {}, subject: {}, gh: null })` resolves `null` and logs `factory rejected MODE_OFF`. At the base it throws from `git bundle verify`.
   - `AR6.15 pushBundle refuses while paused even in pilot`: call `pushRefusal` with `loadPolicy({ FACTORY_MODE: 'pilot', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]', FACTORY_PAUSED: '1' }, { ...policyJson, pilot: { enabled: true, ops: [] }, commands: { ...policyJson.commands, denied: [] } })`, reading `policyJson` from `factory/cimmeria/policy.json`; the code is `PAUSED`.
2. Run the file; it fails at the base. Paste the output.
3. Implement C40. Add the `L13` key to `manifest.json` (see Files), then run the `record-local` command above. `node factory/upstream/sync.mjs check` prints ok. Write no reason or comment containing the word "authorization" (C39, rule `g`).
4. Run the file, `factory/tests/docs-pr-race.test.mjs` (the docs refusal still logs first) and `npm run test:factory`; paste the totals. Commit.
5. **Revert proof:** delete the refusal block in `pushBundle` and run the file; AR6.14 fails. Paste, then `git checkout -- factory/commands/branch.mjs`.

**Commit subject:** `factory: pushBundle refuses unless pilot, unpaused and not denied (FR-68)`

## FR-69. The run gate fails closed (C41, F02)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-67, FR-70 · **Worktree:** fr-69 · **Branch:** factory-replacement/FR-69-run-gate-closed · **Rules:** review-6 rules · **Default coded:** shadow and triage run only the triage role, on an issue, with an approval receipt

**Files.**

- `factory/cimmeria/run-gate.mjs` (Cimmeria-owned): the C41 order. Keep the FR-67 grant as step 12. Keep the existing messages for steps 3, 6, 10 and 11 byte for byte; `review3-run-gate.test.mjs` pins them.
- `factory/tests/cimmeria/review6-run-gate.test.mjs` (new).

**Steps.**

1. Write `review6-run-gate.test.mjs`:
   - `AR6.16 a shadow run on a commit subject never reaches the model`: `session(freshState(), { FACTORY_MODE: 'shadow' })`, `route()`, then rewrite the run's wake so `subject` is `{ type: 'commit', number: 12, ... }` (keep the other fields), `run()`; assert `models === 0` and `stop` starts `deferred: UNSUPPORTED_ROUTE subject`. Look at how `review3-run-gate.test.mjs` line 13 edits `s.wake[0]` before `run()`.
   - `AR6.17 the same commit subject is refused in triage`.
   - `AR6.18 runGate refuses issue number 0, a non-triage role, a missing generation, a missing receipt and an unknown mode`: unit calls with a fake `gh` whose every call throws (so a call shows as a failure); each returns its C41 reason and `rejected`.
   - `AR6.19 runGate without a GitHub client is PAUSED`: a live triage subject with a claim, generation and receipt, `gh: null`, offline false.
   - `AR6.20 a pause set after route stops a shadow run`: shadow session, `route()`, then set the pause before `run()`: `state.variables.FACTORY_PAUSED = '1'` on the fake if `review2-helpers.mjs` exposes the server state, else `FACTORY_PAUSED: '1'` in the run's env (the way `flow()` does it); `models === 0`, `rejected` is `PAUSED`. This one passes at the base; it guards the order.
2. Run the file; AR6.16 to AR6.19 fail at the base. Paste the output.
3. Implement C41.
4. Run the file, `review3-run-gate.test.mjs` and `npm run test:factory`; paste the totals. Commit.
5. **Revert proof:** delete the step 5 check and run the file; AR6.16 and AR6.17 fail. Paste, then `git checkout -- factory/cimmeria/run-gate.mjs`.

**Blocked if:** an existing test expects a live run with a non-issue subject or a non-triage role in shadow or triage to reach the model. Return `blocked` with the test name; do not edit it.

**Commit subject:** `factory: the run gate refuses unknown modes, roles and subjects before the model (FR-69)`

## FR-71. factory.md says only what is enforced (F11)

**Host:** windows · **Agent:** documentation-writer · **Depends on:** FR-69 merged · **Worktree:** fr-71 · **Branch:** factory-replacement/FR-71-factory-doc · **Rules:** review-6 rules 1, 2, 4, 5, 7, 12, 13 · **Default coded:** -

**Files.** `docs/architecture/factory.md` only (CRLF). Line numbers are at `9acf85d48`; find each passage by its text.

**Steps.**

1. Line 80 (the pause): only `FACTORY_PAUSED=0` runs; a missing, malformed or unreadable variable pauses; the env variable adds a pause and never removes one.
2. Line 85 ("pause before every model run"): the run gate needs an issue subject, an allowed role and an approval receipt, reads the pause, and grants one model spawn; the executor refuses any spawn without a grant, in mode off or while paused.
3. Line 230 ("0 requests"): "0 model calls; the queue-time lookup can make one read first".
4. Line 237 (the path policy): add that it is not yet enforced against a real diff; the raw-diff reading and the binary and mode rules are R4 (link the [activation matrix](../analysis/factory-replacement/worknotes/activation-matrix.md#r4-the-code-writing-pilot-and-the-lab)).
5. Line 248 (local changes): add L12 (the executor call in `run.mjs`) and L13 (the push gate in `branch.mjs`).
6. Lines 265-267 (tests): add the `review6-*` files and the totals from `npm run test:factory` on the merged tip (run it; Node only, no cargo).
7. Line 269 ("no live workflow"): say the campaign PR adds the `factory` job to `ci` and changes `runs-on` lines in existing workflows, and adds no secret, runner or factory workflow.
8. Line 284 (the App): the App does not exist yet; its permission set is future policy, and "the App never merges" becomes a fact only when the R3 permission test exists. The `runs-on` checks test the fork flag, the Dependabot actor and the `factory/` prefix, not write permission.
9. Line 283 and the Activation section: link the activation matrix as the one list of entry conditions, and its § Re-asks.
10. Convert to CRLF, run `npx markdownlint-cli2 docs/architecture/factory.md`, fix what it reports, commit.

**Commit subject:** `docs(factory): say only what the code enforces after review 6 (FR-71)`

## FR-72. The PR body matches the open PR (F11)

**Host:** windows · **Agent:** documentation-writer · **Depends on:** FR-71 · **Worktree:** fr-72 · **Branch:** factory-replacement/FR-72-pr-body · **Rules:** review-6 rules 1, 2, 4, 5, 7, 12, 13 · **Default coded:** -

**Files.** `docs/analysis/factory-replacement/pr-body.md` only (CRLF).

**Steps.**

1. Remove "DRAFT, not opened" and "No PR exists". Say PR #2356 is open, and name the `fr-main` tip the brief gives (the post-wave-8 tip).
2. CI line: write the status the brief passes. If the brief has none, write exactly: "At `9acf85d48` one client-telemetry timing check failed in a crate this PR does not touch; a rerun is pending." Never write "green" without a run the brief names.
3. Disclose the `factory` job added to `ci` and the `runs-on` changes to existing workflows (lines 10 and 37 say there is no live workflow change; correct them).
4. Add a wave 8 summary in plain words: the model and push refuse outside a live, unpaused, granted run; the run gate fails closed; the pause fails closed. Skips unchanged (92 on Windows, 74 on WSL).
5. Owner action: create the `FACTORY_PAUSED` repository variable, `0` to run and `1` to pause; a missing variable keeps the factory paused.
6. Link the activation matrix for everything after R1. Keep the attribution footer exactly as it is.
7. Convert to CRLF, run `npx markdownlint-cli2 docs/analysis/factory-replacement/pr-body.md`, commit. `ops` runs `gh pr edit 2356 --body-file` after the wave review; this packet does not.

**Commit subject:** `docs(factory): refresh the PR body for PR #2356 after wave 8 (FR-72)`

**Status (2026-12-19).** The coder committed `9c3993ffd`. Review pass 1 returned `decision`: two factory tests fail at `3dba0c781`, outside FR-72's one file. The [FR-73 ruling](worknotes/fr-73-ruling.md) re-slices them into FR-73. After FR-73 merges into `fr-main`, `ops` merges the new `fr-main` tip into the `fr-72` branch (no-ff, conflict-free: FR-73 does not touch `pr-body.md`). Then a fresh packet-coder applies review 1's N1 to N8 as amended by the ruling (N4 re-specified), re-measures `npm run test:factory` and rewrites the tip and test lines (review fix, pass 1 of 3). The CI paragraph stays as the spec wrote it; the orchestrator replaces it with the real status of the pushed tip in the copy `ops` posts. FR-73 merged `d1051a87e`; review fixes 1 and 2 merged `cf1de1959`; posting still to do.

## FR-73. The factory suite is green at the wave 8 tip (FR-72 review 1 ruling)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-71 merged (`3dba0c781`) · **Worktree:** fr-73 · **Branch:** factory-replacement/FR-73-suite-green · **Rules:** review-6 rules 1 to 13 and the earlier rules above, except that rule 4 allows the two commits in steps 5 and 6 · **Default coded:** `factory.md` is the oracle for the remedy `why` text; the code follows the doc

**Why.** At `3dba0c781` `npm run test:factory` gives 1925 tests, 1831 pass, 2 fail, 92 skip. Both failures are FR-71 leftovers ([FR-73 ruling](worknotes/fr-73-ruling.md)), and the `factory` job in `ci` runs this suite, so `ci gate` fails on PR #2356:

- `AR5.11 why text is the factory.md Raised-when cell` (`review5-remedies.test.mjs`): the test compares each `REMEDIES[code].why` with the `factory.md` § Rejection codes cell, backticks removed. FR-71 corrected the `PAUSED` cell; `remedies.mjs` line 15 still has the old text.
- `the real tree has no findings after the allowlist` (`reference-scan.test.mjs`): rule `e` forbids the retired path names outside `docs/analysis/event-factory/` and `docs/analysis/factory-replacement/`; `factory.md` line 276 names two of them.

**Files.** Exactly these five paths:

1. `factory/cimmeria/remedies.mjs` (LF, Cimmeria-owned, no `record-local`). Line 15, the `PAUSED` `why` (indented 4 spaces; keep the indent). Replace
   `why: 'The pause variable or env var is set, or the pause state cannot be read',`
   with
   `why: 'The pause variable is 1, missing or malformed, the environment variable is 1, policy.json paused is true, or the pause state cannot be read',`
   (139 characters of text; no backtick, `<`, `@` or `${`, so `AR5.11 remedies are fixed text` stays green). Change nothing else; `toClear` stays.
2. `docs/architecture/factory.md` (CRLF). In the bullet that starts `- Never run live: no run has reached GitHub or a model.` (line 276), replace
   ``and deletes the old `factory-checks.yml` and `.github/factory/`; it adds``
   with
   ``and deletes the old factory check workflow and the old factory directory under `.github/`; it adds``.
   Nothing else in the file changes; the `PAUSED` cell (line 213) stays as FR-71 wrote it.
3. `factory/tests/cimmeria/review6-pause.test.mjs` (LF): rename two tests, the number only. Line 72 `'AR6.7 runTrace on a fixture` becomes `'AR6.21 runTrace on a fixture`; line 81 `'AR6.8 the test seed never` becomes `'AR6.22 the test seed never`. `review6-boundary.test.mjs` keeps AR6.7 and AR6.8.
4. `factory/tests/cimmeria/review6-run-gate.test.mjs` (LF): line 63 `'AR6.18 a pilot run refuses` becomes `'AR6.23 a pilot run refuses`. Line 45 keeps AR6.18.
5. `.claude/reports/factory-replacement/FR-33-3-impl.md`: delete it with `git rm` (commit 2). A packet report is not a deliverable, nothing links to it, and the campaign squash then leaves it out of `main`. History is not rewritten.

**Steps.**

1. `Set-Location <wt>; git merge --ff-only 3dba0c781`. If it fails, return `blocked`.
2. **Red first.** Run `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review5-remedies.test.mjs` and the same for `factory/tests/cimmeria/reference-scan.test.mjs`. Paste each `# fail` line and the failing assertion: `PAUSED why` in the first, two rule `e` findings at `docs/architecture/factory.md:276` in the second.
3. Make edits 1 to 4 with the Edit tool. Then convert the doc: `$p='<wt>\docs\architecture\factory.md'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`. Check: `([regex]::Matches([IO.File]::ReadAllText($p),"(?<!`r)`n")).Count` prints 0.
4. **Green.** Run the two files again (0 fail), then `review6-pause.test.mjs` and `review6-run-gate.test.mjs` (all pass). Run the name check, which prints nothing: `Set-Location <wt>; Select-String -Path factory/tests/cimmeria/review6-*.test.mjs -Pattern "test\('(AR6\.\d+) " | ForEach-Object { $_.Matches[0].Groups[1].Value } | Group-Object | Where-Object Count -gt 1`. The same pipeline without the last stage, piped to `Measure-Object`, counts 23. Run `npx markdownlint-cli2 --no-globs docs/architecture/factory.md` (`Summary: 0 issues`; without `--no-globs` the repo config lints every file). Run `npm run test:factory` and paste the totals: tests 1925, pass 1833, fail 0, skipped 92, todo 0.
5. **Commit 1.** `git add factory/cimmeria/remedies.mjs docs/architecture/factory.md factory/tests/cimmeria/review6-pause.test.mjs factory/tests/cimmeria/review6-run-gate.test.mjs`, subject `factory: the PAUSED remedy matches factory.md, the doc names no retired path, and review-6 test names are unique (FR-73)`.
6. **Commit 2.** `git rm .claude/reports/factory-replacement/FR-33-3-impl.md`, subject `chore(factory): drop a committed packet report from the campaign diff (FR-73)`. Check: `git diff --name-only 9a02a3691335915716bf019af0dd923fab144376..HEAD -- .claude` prints nothing, and `git diff --stat 3dba0c781..HEAD` lists exactly the five paths.
7. **Revert proofs**, after both commits:
   - (a) Put the old `why` text back on `remedies.mjs` line 15 and run `review5-remedies.test.mjs`: `# fail 1`, `AR5.11 why text is the factory.md Raised-when cell`. Paste, then `git checkout -- factory/cimmeria/remedies.mjs`.
   - (b) Put the old fragment back on `factory.md` line 276 and run `reference-scan.test.mjs`: `# fail 1`, `the real tree has no findings after the allowlist`, with the two rule `e` findings. Paste, then `git checkout -- docs/architecture/factory.md`.
   - The renames change no behaviour; the name check in step 4 is their proof. End with `git status --short` clean apart from your report.
8. Write the report at `<wt>\.claude\reports\factory-replacement\FR-73-coder.md`. Never stage a file under `.claude/reports/`.

**Hard limits.** No new CLI command (no key in `COMMANDS`, no class in `policy.json`). `CODES` stays 18. No golden (`*.trace.json`), fixture JSON, `budgets.mjs` or `MEASURED` change. No skip added or removed, no `HOST:` skip; the registry stays at 92. `policy.json`, `paths.json`, `reference-allowlist.json`, `skip-registry.json` and `upstream/manifest.json` are byte-identical (`git diff --quiet 3dba0c781 HEAD -- factory/cimmeria/policy.json factory/cimmeria/paths.json factory/cimmeria/reference-allowlist.json factory/upstream` exits 0).

**Blocked if:** any test other than the two named changes result; the scan reports any other finding after the reword; markdownlint reports a rule outside line 276 (report it, do not fix it); a sixth path is needed; or an allowlist row, a scan rule or a test oracle seems to need a change. Return `blocked` with the reason; do not widen the file list.

**Review.** One packet-reviewer pass over `3dba0c781..<commit 2>`, spec this section and the [FR-73 ruling](worknotes/fr-73-ruling.md). `ops` merges it no-ff into `fr-main` before FR-72.

## FR-74. Wave 8 review fix pass 1

Wave 8 review pass 1 returned `fix`. FR-74 applies that review's fix notes only: the code notes N1 to N4 (the grant is used up on a refusal too, in `executor.mjs`; the republish refusal text; the boundary and push tests; the `FR-15.json` record for `republish.mjs`) and the docs notes N1 to N9 (the wave 8 docs, the FR-67 and FR-73 rulings, and the PR body). Scope is those files and no policy, code, golden or CLI change; the suite is 1926 tests, 1834 pass, 0 fail, 92 skip, 0 todo on Windows with Node 22.22.0. **Status: Integrated pending review.** The fix is committed on `factory-replacement/FR-74-wave8-fixes` (`3bb11a4e9` code and tests, `e8c02cdef` docs) and is not merged to `fr-main`; the wave review of the integrated tip has not run.
