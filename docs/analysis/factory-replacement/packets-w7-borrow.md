# factory-replacement: wave 7 extension (the gh-aw borrow: pins, holds, audits, operator text)

> **Type:** Reference · **Audience:** packet-coder, packet-reviewer · **Updated:** 2026-12-19
> **Companions:** [wave 7 packets and the review-5 rules](packets-w7.md), [borrow ruling](worknotes/gh-aw-borrow-ruling.md), [review-5 ruling](worknotes/astra-review-5.md), [ledger](README.md)

These seven packets (FR-60 to FR-66) come from the [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md). They join waves 7b and 7c; the order is in [packets-w7.md § Waves](packets-w7.md#waves-merge-order-and-review-gates). Like the rest of wave 7 they are offline only. No packet pushes, opens a PR, runs a workflow or changes a GitHub setting, and nothing they add is wired to a live path: the writers are entry conditions (E-R3-3, E-R3-9).

## Rules (every packet here carries these; CLAUDE.md is not read)

The [review-5 rules](packets-w7.md#review-5-rules-every-wave-7-packet-carries-these-claudemd-is-not-read) apply in full. The brief inlines them. The ones these packets hit most:

1. **Host: windows.** PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. **Worktree start.** Your first command is `Set-Location <wt>; git merge --ff-only <fr-main tip from the brief>`. If it fails, return `blocked`.
3. **No cargo.** Run `npm run test:factory`, or one file with `node --test --import ./factory/tests/setup.mjs <file>`.
4. **Git.** Edit only the listed files. Stage with `git add <explicit paths>`; make one commit with the given subject and the brief's attribution lines. Never stash, push, `git worktree prune`, switch branches or amend.
5. **Line endings and caps.** `factory/**` is LF. Every file you write stays under 500 lines (700 hard).
6. **Donor-derived files** (not `cimmeriaOwned` in `factory/upstream/manifest.json`) change only with `node factory/upstream/sync.mjs record-local --dest <file> --id <L-id> --why "<text>"`, and `node factory/upstream/sync.mjs check` prints ok before the commit. `factory/cimmeria/**` and `factory/tests/cimmeria/**` need no record.
7. **Tests first** (R5-b). Write the tests, run them, paste the failing output; then implement. Paste the file's totals and the full suite's totals (tests, pass, fail, skip, todo). A pin test that passes at the base is allowed, but its revert proof must turn it red.
8. **Revert proofs that touch a donor file** are temporary: make the edit, run the test, paste the failure, then `git checkout -- <file>` and run `node factory/upstream/sync.mjs check` (ok). Never commit the edit.
9. **Frozen.** `CODES` stays 18; `policy.json`, `paths.json`, `budgets.mjs`, `lib/outcome.mjs` and both trace goldens are not changed; `MEASURED` and the `N1` lines do not move. No new CLI command (D-FR43). Add or remove no skip or todo.
10. **Pure modules** (`hold.mjs`, `remedies.mjs`, `status-render.mjs`) import no `node:fs`, `node:child_process` or network module, never call `Date.now()` or read `FACTORY_NOW`, and make no request. `status-render.mjs` may import `node:crypto`.
11. **No secrets.** Placeholder logins only (`fixture-maintainer`, `fixture-writer`, `cimmeria-factory[bot]`). Tests reach no network.
12. **Report** at `<wt>\.claude\reports\factory-replacement\FR-NN-coder.md`. Return exactly one line: `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

## Contract (wave 7 extension)

These add to C29 to C33 in [packets-w7.md](packets-w7.md#contract-wave-7). They rely on the FR-54 amendment there: `transientDecision` returns `release` (`'time'`, `'human'` or null) and takes `written`.

### C34. Holds (FR-62)

```js
// factory/cimmeria/hold.mjs (new; pure)
export const HOLD_MARKER = 'cimmeria-factory:hold';
export function holdFor(decision, { since, issue, generation, agent }) // -> hold or null
export function holdMarker(hold) // -> string
export function parseHold(text) // -> hold or null
export function releaseHold(hold, { command = null, clear = false } = {}) // -> { released, why }
```

- **`holdFor`** returns null unless `decision?.action === 'hold'`. Otherwise it returns a frozen `{ cls, release, since, issue, generation, agent }`, where `cls` and `release` come from the decision and `generation` is stored as `String(generation)`. It throws `TypeError` when `Date.parse(since)` is NaN, `issue` is not a positive integer, `String(generation)` is empty, `agent` does not match `/^[a-z][a-z0-9-]*$/`, or `release` is not `time` or `human`.
- **`holdMarker`** is `<!-- cimmeria-factory:hold v=1 cls=<cls> release=<release> issue=<issue> gen=<generation> agent=<agent> since=<since> -->`.
- **`parseHold`** reads the first match of `/<!-- cimmeria-factory:hold v=1 cls=([a-z_]+) release=(time|human) issue=(\d+) gen=(\S+) agent=([a-z][a-z0-9-]*) since=(\S+) -->/`. It returns the hold shape with `issue` as a number, or null when nothing matches or `cls` is not in `TRANSIENT_CLASSES`.
- **`releaseHold`** takes the first matching rule:

  | # | When | Result |
  |---|---|---|
  | 1 | `hold` is null | `{ released: true, why: 'no hold' }` |
  | 2 | `clear !== true` | `{ released: false, why: 'upstream not clear' }` |
  | 3 | `hold.release === 'time'` | `{ released: true, why: 'limit cleared' }` |
  | 4 | `command` is null | `{ released: false, why: 'held until a person acts' }` |
  | 5 | `command.human !== true` | `{ released: false, why: 'command not from a person' }` |
  | 6 | `command.issue !== hold.issue` or `String(command.generation) !== hold.generation` | `{ released: false, why: 'command for another issue or generation' }` |
  | 7 | `!(Date.parse(command.createdAt) > Date.parse(hold.since))` | `{ released: false, why: 'command older than the hold' }` |
  | 8 | otherwise | `{ released: true, why: 'released by a person' }` |

- Nothing releases a `human` hold except rule 8: no timer, no attempt count. A hold never sets or clears `FACTORY_PAUSED`. Writing the marker, the command syntax and the clear check are E-R3-9.

### C35. Forbidden bindings (FR-64)

```js
// factory/cimmeria/agent-env.mjs (additions)
export const FORBIDDEN = Object.freeze([...STRIPPED]);
export function forbiddenBindings(env) // -> the keys of env whose upper-case form is in FORBIDDEN, in key order
export function assertNoForbidden(env) // throws Error(`forbidden binding: ${names.join(', ')}`) when any; else undefined
```

A name is bound when `Object.hasOwn(env, key)`, whatever the value: `''` and `undefined` count. `agentEnv` calls `assertNoForbidden(out)` after its strip loop, as a postcondition. The strip loop stays key-based. Calling `assertNoForbidden(process.env)` at the start of the inference job is E-R2-2 and E-R3-3.

### C36. Remedies (FR-65)

```js
// factory/cimmeria/remedies.mjs (new; pure)
export const LAST_RESORT = 'Ask a maintainer on the thread.';
export const REMEDIES = Object.freeze({ /* one frozen { why, toClear } per code in CODES */ });
export function remedyFor(code) // -> { code, why, toClear, lastResort: LAST_RESORT }
```

`why` is the "Raised when" cell of the code's row in `docs/architecture/factory.md` § Rejection codes, copied with the backticks removed. `remedyFor` of a code not in `CODES` returns `{ code: 'UNKNOWN', why: 'Unknown rejection code.', toClear: 'A maintainer reads the run log.', lastResort: LAST_RESORT }`. `toClear`:

| Code | `toClear` |
|---|---|
| `MODE_OFF` | The owner sets the factory mode and the bot login; activation is owner-only. |
| `PAUSED` | A maintainer clears the factory pause once its reason is fixed. |
| `BOT_LOOP` | A person acts on the thread; the factory never answers a bot or its own marker. |
| `UNTRUSTED_ACTOR` | A maintainer repeats the action from the base repository. |
| `UNSUPPORTED_ROUTE` | Use a supported event or the opt-in label. |
| `NOT_OPTED_IN` | A maintainer adds the opt-in label. |
| `UNAUTHORIZED_APPROVAL` | A person with an approver role re-applies the opt-in label. |
| `STALE_APPROVAL` | Reopen the issue if it is closed, then a person with an approver role re-applies the opt-in label to start a new generation. |
| `INCOMPLETE_PACKET` | Give the issue a title, a body of at least 20 characters and a kind that has allowed paths. |
| `UNSUPPORTED_KIND` | Keep exactly one kind label from the vocabulary. |
| `UNSUPPORTED_COMMAND` | Use a command the current mode allows. |
| `MALFORMED_RESULT` | Nothing was published; re-apply the opt-in label to run again. |
| `OP_NOT_ALLOWED` | Nothing was written; a maintainer checks the approved scope. |
| `LABEL_NOT_ALLOWED` | Nothing was written; the owner widens the label vocabulary if the label should be allowed. |
| `PROHIBITED_PATH` | Change only paths the kind allows; factory control and owner-gated paths need a person. |
| `DUPLICATE_EFFECT` | Nothing to clear: the effect was already applied. |
| `DUPLICATE_EVENT` | Nothing to clear: wait for the running claim to finish or expire. |
| `UNSUPPORTED_CAPABILITY` | The owner makes the capability available; that is a policy change. |

### C37. Status render (FR-66)

```js
// factory/cimmeria/status-render.mjs (new; pure; node:crypto allowed)
export const STATUS_MARKER = 'cimmeria-factory:status';
export const NEXT_TEXT = Object.freeze({ /* one fixed sentence per RESUME_ACTIONS value */ });
export function renderStatus(report, { agent }) // -> { body, digest }
export function statusDigest(body) // -> the digest on the first line, or null
export function sameStatus(existingBody, rendered) // -> boolean
```

- **Validation.** `renderStatus` throws `TypeError` unless `agent` matches `/^[a-z][a-z0-9-]*$/`, `report.where` is in `STOP_WHERE`, `report.resume` is in `RESUME_ACTIONS` (both from `./stop-report.mjs`), `report.success` and `report.modelCall` are booleans, and `report.what` matches `/^[a-z_]+( \(deferred\))?$/`.
- **Lines 2 to 6:** `**Factory <agent>: finished**` (or `stopped` when `success` is false), `What: <what>`, `Where: <where>`, `Next: <NEXT_TEXT[resume]>`, `Model call to resume: yes` (or `no`).
- **Digest:** the first 16 hex characters of the sha256 of lines 2 to 6 joined with `\n`.
- **Line 1:** `<!-- cimmeria-factory:status v=1 digest=<digest> -->`. `body` is all six lines joined with `\n`.
- `why` and `evidence` are never rendered: free text stays in `run.json`.
- `statusDigest` reads `/^<!-- cimmeria-factory:status v=1 digest=([0-9a-f]{16}) -->/` on the first line. `sameStatus` is `statusDigest(existingBody) === rendered.digest`, so a body with no marker is never the same.
- `NEXT_TEXT`:

  | Resume | Sentence |
  |---|---|
  | `none` | Nothing to do. |
  | `wait` | Wait. The factory may act again once the limit or the running claim ends. |
  | `retry` | An automatic retry is allowed: nothing was written. |
  | `unpause` | A maintainer clears the factory pause. |
  | `reapprove` | A person with an approver role re-applies the opt-in label. |
  | `recover` | A later event can publish the saved result. |
  | `rerun` | A person re-applies the opt-in label to run it again. |
  | `human` | A maintainer reads the run log and decides. |

Writing the status comment (by the effects job only, skipped when `sameStatus` is true) is E-R3-9.

### C38. Every halt or blocker label says why and how to resume (FR-61)

- **Scan:** every `.mjs` file directly under `factory/lib/`, `factory/commands/` and `factory/cimmeria/`.
- **Hit:** a line matching `/labels:\s*\[\s*LABELS\.(halted|blocker)\s*\]/`. There are 10 today: `commands/route.mjs` 118, 132 and 173; `lib/effects.mjs` 333, 421, 433, 440, 455, 549 and 589.
- **Rule:** for a hit at 0-based line `i`, the window of lines `i-4` to `i+3` (clamped to the file) matches `/human\(/` or `/\b(remove|re-add)[^\n]*\$\{LABELS\.(halted|blocker|specApproved)\}/i`.
- **Today** two hits fail: the gate-violation halt (`route.mjs:118`, its comment gives a why and no resume step) and the stop notice (`effects.mjs:333`, `stopEffectsRaw`, the same). FR-61 fixes both texts. The new texts are local change L11.

## FR-60: The review loop never ends as success (pin tests)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged) · **Worktree:** `fr-60` · **Branch:** `factory-replacement/FR-60-loop-end` · **Size:** about 25k working tokens

**Files:** new `factory/tests/cimmeria/review5-loop-end.test.mjs`. Nothing else: this packet only tests donor modules and changes no production file.

1. **Tests.** Import `readyPlan` from `../../lib/ready.mjs`, `route` from `../../lib/routes.mjs`, `planEffects` from `../../lib/effects.mjs`, `requestVerifyIfGreen` from `../../lib/verify-gh.mjs`, and `LABELS` and `CI_WORKFLOW_NAME` from `../../lib/config.mjs`. Copy `ok`, `ci` and `readyBase` from `factory/tests/factory-blocker-ready.test.mjs` (lines 96 to 105); do not export them from there.
   - **`AR5.7 a halted pull request is never ready`**: first assert `readyPlan(readyBase()).ready === true` (the fixture is not vacuous). Then with labels `[{ name: LABELS.halted }]`: `ready` is false and no effect is `addLabels`.
   - **`AR5.7 an unavailable or failed code review is never ready`**: `factory/code-review` with state `error`, then `failure`, then `pending`, then missing from `statuses`. Each gives `ready: false`.
   - **`AR5.7 a failed repair is never ready`**: `factory/code-review` `failure` plus `threads: [{ id: 't1', factory: true, blocking: true, resolved: false, path: 'a.cpp', line: 3 }]` gives `ready: false`.
   - **`AR5.7 an open blocking thread is never ready with everything else green`**: the thread alone, all statuses `success`, gives `ready: false`.
   - **`AR5.7 exhausted fix rounds wake nobody`**: copy the fixtures of `fix-rounds.test.mjs:38` (`env`, `bot`, `p`, the `human` and `fac` PR infos). For both infos, incoming round 6 gives one wake; rounds 7 and 12 give `wake` deep-equal to `[]` and `roundsExhausted === true`.
   - **`AR5.7 a blocked repair asks a human and dispatches nothing`**: `planEffects('review-fixer', { status: 'blocked', body_markdown: 'cannot fix' }, { hop: 1, round: 1, subject: { type: 'pr', number: 9, headSha: 'h', headRef: 'factory/issue-9' }, data: {} })`. It has an `addLabels` with `LABELS.blocker` and a comment whose body contains `**Needs you:**`; it has no `dispatch` op, no `addLabels` with `LABELS.ready`, and no `status` op with state `success`.
   - **`AR5.7 verify is never requested on a halted pull request`**: a fake client whose `req(method, path)` records the path and, for a path ending `/pulls/9`, returns `{ state: 'open', draft: false, labels: [{ name: LABELS.halted }], head: { ref: 'factory/issue-9', sha: 'abc', repo: { full_name: 'o/r' } }, base: { repo: { full_name: 'o/r' } }, user: { login: 'fixture-writer' } }`; any other path throws. `requestVerifyIfGreen(gh, 9, { hop: 1, execute: async () => { throw new Error('no write'); }, enabled: true })` gives `{ requested: false, reason: 'pull request is halted' }` after 1 request.

   All seven pass at the base: they pin donor behaviour (the analysis's correction: Cimmeria already halts). Paste the passing output.
2. **Check:** the full suite. `sync.mjs check` prints ok.
3. **Revert proofs** (rule 8): delete the halted refusal in `lib/ready.mjs` (the `halted` check near line 54); the first test fails. Restore. Then in `lib/routes.mjs`, in the `review.changes` branch near line 540, add 10 to `MAX_FIX_ROUNDS` in the comparison that sets `roundsExhausted`; the rounds test fails. Restore. Paste both.

**Commit:** `test(factory): pin that a halted, blocked or exhausted review never reads as ready (FR-60)`

## FR-64: A forbidden credential variable counts even when empty

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged) · **Worktree:** `fr-64` · **Branch:** `factory-replacement/FR-64-forbidden-binding` · **Size:** about 15k working tokens

**Files:** `factory/cimmeria/agent-env.mjs`, new `factory/tests/cimmeria/review5-forbidden.test.mjs`. `agent-env.test.mjs` is not changed and must still pass.

1. **Tests first:**
   - **`AR5.10 a forbidden variable counts as bound even when empty`**: `forbiddenBindings({ PATH: '/x', GH_TOKEN: '' })` deep-equals `['GH_TOKEN']`; `{ github_token: undefined }` gives `['github_token']`; `{ PATH: '/x' }` gives `[]`. `FORBIDDEN` has the five names of `agent-env.test.mjs` `TOKENS`.
   - **`AR5.10 assertNoForbidden stops on an empty token variable`**: `{ ACTIONS_ID_TOKEN_REQUEST_TOKEN: '' }` throws `/forbidden binding: ACTIONS_ID_TOKEN_REQUEST_TOKEN/`; `{ PATH: '/x' }` returns undefined.
   - **`AR5.10 agentEnv strips an empty token variable`**: `agentEnv({ GH_TOKEN: '', Github_Token: '', PATH: '/x' }, 'triage', 1)` has neither key (`Object.hasOwn` is false for both) and keeps `PATH`.

   The first two fail on the missing exports; the third passes at the base (a pin). Paste the output.
2. **Implement** C35. Add one JSDoc sentence to each new export.
3. **Check:** the full suite, including `agent-env.test.mjs` and the run.mjs source-match test.
4. **Revert proof:** make `forbiddenBindings` keep a key only when its value is truthy; the first two tests fail. Restore and paste.

**Commit:** `feat(factory): a forbidden credential variable is bound even when empty (FR-64)`

## FR-62: Upstream holds that only a person releases

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-54 (merged) · **Worktree:** `fr-62` · **Branch:** `factory-replacement/FR-62-hold` · **Size:** about 25k working tokens

**Files:** new `factory/cimmeria/hold.mjs` (about 80 lines), new `factory/tests/cimmeria/review5-hold.test.mjs`. Nothing else.

1. **Tests first.** Build holds from real decisions: `transientDecision({ cls: 'subscription_exhausted' })`, `transientDecision({ cls: 'claude_auth_expired' })` and `transientDecision({ cls: 'github_rate_limited' })` from `../../cimmeria/transient.mjs`. Use `since: '2026-01-01T00:00:00.000Z'`, `issue: 12`, `generation: '7'`, `agent: 'triage'`, and a command `{ human: true, issue: 12, generation: '7', createdAt: '2026-01-01T00:05:00.000Z' }`.
   - **`AR5.6 only a hold decision makes a hold`**: `transientDecision({ cls: 'github_unavailable', written: false })` (a `retry`) and `transientDecision({ cls: 'unknown' })` (a `human`) give null; a `hold` gives the six fields, frozen.
   - **`AR5.6 a Claude hold is released by a newer person's command with the upstream clear`**: both Claude classes, the command and `clear: true`, give `{ released: true, why: 'released by a person' }`.
   - **`AR5.6 time alone never releases a Claude hold`**: `clear: true` and no command give `released: false` and `why: 'held until a person acts'`, for both Claude classes.
   - **`AR5.6 a command older than the hold does not release it`**: `createdAt` equal to `since`, then one minute before it. Both give `why: 'command older than the hold'`.
   - **`AR5.6 a bot command or one for another generation does not release it`**: `human: false`; then `generation: '8'`; then `issue: 13`.
   - **`AR5.6 a command does not release a hold while the upstream is not clear`**: the command with `clear: false`, and with `clear` omitted.
   - **`AR5.6 a rate-limit hold releases when the limit clears, with no command`**: `clear: true` gives `{ released: true, why: 'limit cleared' }`; `clear: false` gives `released: false`.
   - **`AR5.6 the hold marker round-trips and the module is pure`**: `parseHold('x ' + holdMarker(h) + ' y')` deep-equals `h`; a marker with `cls=nope` parses to null; bad `since`, `issue: 0`, `agent: 'Bad'` throw `TypeError`. Then read the source with `readFileSync`: it contains none of `node:fs`, `node:child_process`, `fetch(`, `FACTORY_NOW`, `Date.now` or `FACTORY_PAUSED`.

   All fail on the missing module. Paste the output.
2. **Implement** C34. Import `TRANSIENT_CLASSES` from `./transient.mjs`.
3. **Check:** the full suite.
4. **Revert proof:** delete rule 7 (the `createdAt` comparison); the older-command test fails. Restore and paste.

**Commit:** `feat(factory): upstream holds that only a newer person's command releases (FR-62)`

## FR-63: CI Doctor invariants (pin tests)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged) · **Worktree:** `fr-63` · **Branch:** `factory-replacement/FR-63-doctor-pins` · **Size:** about 20k working tokens

**Files:** new `factory/tests/cimmeria/review5-doctor.test.mjs`. Nothing else. The doctor's one-run-per-fingerprint rule is already pinned by `factory/tests/dependency-55.test.mjs` (lines 60 to 110); name it in the report and do not repeat it.

1. **Tests.** The doctor context, from `dependency-55.test.mjs` `runDoctor`: `{ subject: { type: 'pr', number: 55, headSha: 'h1', headRef: 'factory/issue-55' }, data: { fingerprint: 'fp1' }, hop: 1, round: 0, runUrl: 'https://ci/1', dependency: null }`. Read that file first and match its context shape.
   - **`AR5.9 a doctor fix never marks a pull request ready`**: `planEffects('build-doctor', { fixed: true, diagnosis_markdown: 'd' }, ctx)` has no `addLabels` with `LABELS.ready`, no `status` op with state `success`, and no `dispatch` op.
   - **`AR5.9 readiness after a doctor fix still waits for ci`**: copy `readyBase` as in FR-60, set `ci.conclusion` to `failure` and add the doctor's "fix pushed" comment to `comments`; `readyPlan` gives `ready: false`.
   - **`AR5.9 an unfixed diagnosis sets blocker and asks a human`**: `{ fixed: false, diagnosis_markdown: 'd' }` gives an `addLabels` with `LABELS.blocker` and a comment containing `**Needs you:**`.
   - **`AR5.9 the doctor cannot run without a Windows runner`**: `checkCapability('build-doctor', loadPolicy({ FACTORY_MODE: 'triage', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }))` from `../../cimmeria/policy.mjs` returns (does not throw) `{ code: 'UNSUPPORTED_CAPABILITY', reason }` with `reason` matching `/windows-runner/`. Do not call `withCapabilities`.

   All four pass at the base (pins). Paste the output.
2. **Check:** the full suite. `sync.mjs check` prints ok.
3. **Revert proof** (rule 8): in `lib/effects.mjs`, in the `build-doctor` case, add `if (out.fixed) fx.push({ op: 'addLabels', issue: n, labels: [LABELS.ready] });`; the first test fails. Restore and paste.

**Commit:** `test(factory): pin the CI Doctor invariants (FR-63)`

## FR-65: A remedy for every rejection code

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged) · **Worktree:** `fr-65` · **Branch:** `factory-replacement/FR-65-remedies` · **Size:** about 20k working tokens

**Files:** new `factory/cimmeria/remedies.mjs` (about 60 lines), new `factory/tests/cimmeria/review5-remedies.test.mjs`. Nothing else. Read `docs/architecture/factory.md` § Rejection codes for the `why` text; do not edit it.

1. **Tests first:**
   - **`AR5.11 every rejection code has a remedy`**: `Object.keys(REMEDIES).sort()` deep-equals `[...CODES].sort()` (`CODES` from `../../cimmeria/policy.mjs`), and `remedyFor(code).code === code` for each.
   - **`AR5.11 remedies are fixed text`**: every `why` and `toClear` is a non-empty string of at most 200 characters with none of `${`, a backtick, `<` or `@`; `Object.isFrozen` holds for `REMEDIES` and each entry.
   - **`AR5.11 an unknown code gets the maintainer remedy`**: `remedyFor('NOPE')` and `remedyFor(undefined)` give `code: 'UNKNOWN'` and `lastResort: LAST_RESORT`.
   - **`AR5.11 the module is pure`**: the source contains none of `node:fs`, `node:child_process`, `fetch(`, `FACTORY_NOW` or `Date.now`.

   All fail on the missing module. Paste the output.
2. **Implement** C36, with the `toClear` text exactly as the table gives it.
3. **Check:** the full suite. `CODES` is still 18.
4. **Revert proof:** delete the `DUPLICATE_EFFECT` entry; the first test fails. Restore and paste.

**Commit:** `feat(factory): a fixed remedy for every rejection code (FR-65)`

## FR-66: A status block with a digest and a next step

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-55 (merged) · **Worktree:** `fr-66` · **Branch:** `factory-replacement/FR-66-status-render` · **Size:** about 25k working tokens

**Files:** new `factory/cimmeria/status-render.mjs` (about 70 lines), new `factory/tests/cimmeria/review5-status.test.mjs`. Nothing else.

1. **Tests first.** Build reports with `stopReport` from `../../cimmeria/stop-report.mjs`: `A = stopReport({ outcome: 'completed' })`, `B = stopReport({ outcome: 'agent_failed' })` and `C = stopReport({ outcome: 'validation_failed' })`. `B` and `C` are both stopped, so they share line 2.
   - **`AR5.12 the first line carries the marker and a digest of the rest`**: `renderStatus(A, { agent: 'triage' })`. Line 1 matches the C37 marker; its digest equals the first 16 hex characters of the sha256 of lines 2 to 6; line 2 is `**Factory triage: finished**`.
   - **`AR5.12 a changed report changes the digest`**: `B` and `C` give different digests; rendering `A` twice gives the same one.
   - **`AR5.12 an unchanged status is not rewritten`**: `sameStatus(renderStatus(A, o).body, renderStatus(A, o))` is true; against `B`'s render it is false; a body with no marker gives false.
   - **`AR5.12 free text never reaches the status`**: a report whose `why` is `ghp_` plus 36 letters and `@fixture-outsider` renders a body containing neither, and no `evidence` text.
   - **`AR5.12 a value outside its closed set throws`**: `where: 'nowhere'`, `resume: 'later'`, `what: 'Done!'`, `success: 'yes'` and `agent: 'Triage'` each throw `TypeError`.
   - **`AR5.12 every resume action has a fixed next step, and the module is pure`**: `Object.keys(NEXT_TEXT).sort()` deep-equals `[...RESUME_ACTIONS].sort()`; the source contains none of `node:fs`, `node:child_process`, `fetch(`, `FACTORY_NOW` or `Date.now`.

   All fail on the missing module. Paste the output.
2. **Implement** C37. Use `createHash('sha256')` from `node:crypto`.
3. **Check:** the full suite.
4. **Revert proof:** hash line 2 only; the changed-report test fails, because `B` and `C` then share a digest. Restore and paste.

**Commit:** `feat(factory): a status block with a digest and a fixed next step (FR-66)`

## FR-61: Every halt or blocker label says how to resume (audit test, L11)

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-57 (merged; `FR-15.json` is serial) · **Worktree:** `fr-61` · **Branch:** `factory-replacement/FR-61-halt-audit` · **Size:** about 30k working tokens

**Files:** `factory/commands/route.mjs` (the gate-violation comment only), `factory/lib/effects.mjs` (`stopEffectsRaw` only), `factory/upstream/manifest.json` (one new `localChanges` entry), `factory/upstream/batches/FR-15.json` and `factory/upstream/batches/FR-09.json` (through `record-local` only), new `factory/tests/cimmeria/review5-halt-audit.test.mjs`.

1. **Tests first:**
   - **`AR5.8 every halt or blocker label comes with a why and a resume step`**: the C38 scan with `readFileSync` and `readdirSync`. Collect every failing hit as `file:line` (1-based) and assert the list is empty. Also assert at least 10 hits, so a scan that finds nothing fails.
   - **`AR5.8 a stop before starting says how to resume`**: `stopEffects('triage', { reason: 'no execution claim' }, { hop: 1, round: 0, subject: { type: 'issue', number: 9 } })` from `../../lib/effects.mjs`. The comment body still matches `/Stopped before starting:\*\* no execution claim/`, contains `**Needs you:**` and names `LABELS.blocker`; the effects still include the `blocker` `addLabels`.

   At the base the first test lists `factory/commands/route.mjs:118` and `factory/lib/effects.mjs:333`, and the second fails. Paste the output.
2. **Implement:**
   - `route.mjs`, the gate-violation comment body becomes: ``Factory halted: ${decision.gateViolation}. To resume, a person with an approver role re-adds \`${LABELS.specApproved}\` if the spec is approved, then removes \`${LABELS.halted}\`.``
   - `effects.mjs` `stopEffectsRaw`, the comment body becomes: ``signed(`**Stopped before starting:** ${stop.reason}${nextSteps([human(`fix what stopped the run; \`${LABELS.blocker}\` is set. Remove it when resolved, then act on the thread again to retry.`)], ctx.hop)}`, ctx.hop, agent)``. `human` and `nextSteps` are already in scope.
   - Change nothing else in either file.
3. **Record:**
   - Add to `manifest.json` `localChanges`, after `L10`: `"L11": "every halt or blocker label the factory adds says why and how to resume: the gate-violation halt in commands/route.mjs and the stop notice in lib/effects.mjs (FR-61)"`.
   - `node factory/upstream/sync.mjs record-local --dest factory/commands/route.mjs --id L11 --why "the gate-violation halt says how to resume (FR-61)"`.
   - `node factory/upstream/sync.mjs record-local --dest factory/lib/effects.mjs --id L11 --why "the stop notice says how to resume (FR-61)"`.
   - `node factory/upstream/sync.mjs check` prints ok.
4. **Check:** the full suite. `amendments-1.test.mjs:380` and `factory-3.test.mjs:87` still pass. `MEASURED`, the `N1` lines and the goldens are unchanged. If any other test compares a stop notice or halt comment body exactly, return `blocked` with its name.
5. **Revert proof:** remove the `To resume ...` clause from the route comment; the audit test fails, naming `route.mjs:118`. Restore and paste.

**Commit:** `fix(factory): every halt and blocker label says how to resume (FR-61)`
