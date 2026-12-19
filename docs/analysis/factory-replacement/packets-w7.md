# factory-replacement: wave 7 (review-5 pass: the lease recheck, transient classes, stop reports, reassessment)

> **Type:** Reference · **Audience:** packet-coder, packet-reviewer, documentation-writer · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [review-5 ruling](worknotes/astra-review-5.md), [wave 7 extension FR-60 to FR-66](packets-w7-borrow.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [wave 6 packets and the review-3 rules](packets-w6.md), [review-4 ruling](worknotes/astra-review-4.md), [sign-off](worknotes/signoff.md)

Wave 7 answers the [fifth review](worknotes/astra-review-5.md) of `fr-main` at `28f255592`. Like wave 6 it is offline only: every packet works against the fake GitHub or a loopback server. No packet pushes, opens a PR, runs a workflow or changes a GitHub setting. The factory stays off, and pilot stays disabled. Decisions D-FR42 to D-FR46 are in the ruling note; this file inlines what each packet needs. The [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md) amends FR-54 to FR-59 here (marked "Borrow") and adds FR-60 to FR-66 in [packets-w7-borrow.md](packets-w7-borrow.md); FR-53 is unchanged.

## Waves, merge order and review gates

All packets merge no-ff into `factory-replacement/fr-main` through `ops` (`merge-noff.ps1`), in the order below. Packets get no PRs, and neither do waves. The campaign ships as one PR from `fr-main`, and only after the owner decides D-FR15 and D-FR24. `ops` creates each packet worktree from `origin/main`. The coder's first command fast-forwards it to the `fr-main` tip named in the brief, and that tip must already contain every packet it depends on.

| Wave | Packets | Order |
|---|---|---|
| 7a (1) | FR-53 | Alone. It is the only wave 7 packet that the R1 PR waits for (D-FR44) |
| 7b (6) | FR-54, FR-56, FR-60, FR-64, FR-55, FR-62 | FR-54, FR-56, FR-60 and FR-64 in parallel (merge in that order), then FR-55 and FR-62 in parallel (merge FR-55 first) |
| 7c (7) | FR-57, FR-63, FR-65, FR-66, FR-61, FR-58, FR-59 | FR-57, FR-63, FR-65 and FR-66 in parallel (merge in that order), then FR-61, then FR-58, then FR-59 |

**Why this order.**

- FR-53 is a correctness fix in `pipeline.mjs`, so nothing waits behind it.
- FR-54 (`transient.mjs`), FR-56 (`reassess.mjs`), FR-60 (a new test file), FR-64 (`agent-env.mjs`) and FR-65 (`remedies.mjs`) share no file. FR-63 is a new test file.
- FR-55 and FR-62 import FR-54. FR-66 imports FR-55. FR-57 imports FR-55 and changes `commands/record.mjs`, which is donor-derived (an L4 edit), so `FR-15.json` changes in FR-57.
- FR-61 changes `commands/route.mjs` and `lib/effects.mjs` (L11), so it writes `FR-15.json`, `FR-09.json` and `manifest.json`: it runs alone, after FR-57.
- FR-58 indexes every `AR5.*` name, so it comes after the last test packet (FR-61).
- FR-59 documents the merged result.

**Review gates.**

1. A packet loop (campaign-packet skill § 4) runs as soon as each coder returns `done`. Wave 7a is one packet, so it has no wave loop.
2. A wave review of 7b runs on the integrated `fr-main` tip. It looks hardest at the class names FR-55 and FR-62 take from FR-54, at `written` and `release` meaning the same thing in FR-54, FR-55 and FR-62, and at whether `success`, `modelCall` and `automatic` mean the same thing in FR-55 and FR-56.
3. A wave review of 7c runs on the integrated tip. It looks hardest at the L4 and L11 records, the C38 scan window, and the FR-66 digest. Then the campaign review (review-5 scope: everything wave 7 merged, checked against [astra-review-5.md](worknotes/astra-review-5.md)) runs before the owner reads the PR body.

**D-FR44, shipping early.** If the owner decides D-FR15 and D-FR24 while wave 7b or 7c is still open, the R1 PR ships from the first `fr-main` tip that contains FR-53. The orchestrator then dispatches a `documentation-writer` for FR-59 step 1 alone (`pr-body.md`), and the rest of wave 7 continues on a new integration branch cut from the shipped tip.

## Review-5 rules (every wave 7 packet carries these; CLAUDE.md is not read)

**W5 rules 1-13**, restated:

1. **Host: windows.** Use PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. **Worktree start.** `ops` creates the worktree from `origin/main`. Your first command is `Set-Location <wt>; git merge --ff-only <fr-main tip from the brief>`. If that fails, return `blocked`.
3. **No cargo.** Node runs directly: `npm run test:factory`, or one file with `node --test --import ./factory/tests/setup.mjs <file>`.
4. **Git.** Edit only the files the packet lists. Stage them with `git add <explicit paths>`, and make one commit with the given subject and the brief's attribution lines. Never `git stash`, push, `git worktree prune`, switch branches or amend.
5. **Line endings.** `factory/**` is LF. `docs/**/*.md` is CRLF: after writing one, run `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
6. **Size caps.** A file you write is at most 500 lines (soft) and 700 (hard). `pipeline.mjs` is 214 lines and stays under 500.
7. **No secrets, no network.** Put no token, real login, IP or account name in any file. Tests reach no network. A test that needs HTTP uses `startFakeServer` on `127.0.0.1` and closes it in `finally`. Use placeholder logins only: `fixture-maintainer`, `fixture-writer`, `fixture-outsider`, `cimmeria-factory[bot]`.
8. **Donor-derived files** (anything not `cimmeriaOwned` in `factory/upstream/manifest.json`) change only through `node factory/upstream/sync.mjs`. After a hand edit, run `node factory/upstream/sync.mjs record-local --dest <file> --id <L-id> --why "<text>"`. `node factory/upstream/sync.mjs check` must print ok before the commit. Everything under `factory/cimmeria/**` and `factory/tests/cimmeria/**` is Cimmeria-owned and needs no record.
9. **Tests first.** Write the tests, run them, and paste the failing output. Then implement. Run the file and `npm run test:factory`, and paste the totals (tests, pass, fail, skip, todo). Commit. Run the packet's revert proof yourself and paste its failing output.
10. **Goldens.** The two `factory/tests/fixtures/cimmeria/traces/` goldens must not change in wave 7. If either shows a diff, run `git checkout -- <golden>` and return `blocked`.
11. **Skips.** Add or remove no skip. No `HOST:` skip, ever.
12. **Owner decisions.** Code the default the packet states, and never widen it. Never push, open a PR, change a GitHub setting or run a workflow.
13. **Report** at `<wt>\.claude\reports\factory-replacement\FR-NN-<role>.md`. Return exactly one line: `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

**Review-2 and review-3 rules kept:**

- A test that measures requests uses `startFakeServer` and spawns the CLI, through the helpers in `factory/tests/cimmeria/review2-helpers.mjs`: `cli`, `session`, `freshState`, `fixture`, `claimComment`, `FUTURE`, `PAST`, `BOT`, `FIX`.
- `CODES` stays at 18 (R3-d).
- `policy.json` and `paths.json` stay byte-identical, because they feed `policyVersion` (R3-f).
- `record-local --id L4` replaces the whole L4 text, so pass the current text plus your clause (R3-e).
- A missing `FACTORY_PAUSED` still reads as not paused (R3-g).

**Rules added by review 5:**

- **R5-a Names.** New tests use the exact names this file gives. FR-58's `review5-index.test.mjs` asserts that each appears exactly once. No `todo`, no `skip`.
- **R5-b Red first.** Each new test that checks a behaviour change fails at the packet's base. A test for a new module fails at the base because the import is missing. That counts, but the revert proof must still turn a test red by removing logic, not the file.
- **R5-c Budgets unchanged.** No wave 7 packet changes `factory/tests/cimmeria/budgets.mjs`. If `MEASURED` or a `N1` line moves, return `blocked` with the counts. Never remove or reorder a check to fit a budget.
- **R5-d No new CLI command** (D-FR43). Do not add a key to `COMMANDS` or a class to `policy.json`. Reassessment and the stop report are library code; only `finalize` gains output.
- **R5-e Clock.** Time comes from `now()` in `factory/cimmeria/claim.mjs`. Never read `process.env.FACTORY_NOW` or call `Date.now()` in `factory/cimmeria/**` (reference-scan rule `l`). Tests may set `FACTORY_NOW`, and must restore it in `finally`.
- **R5-f Pure means pure.** `transient.mjs`, `stop-report.mjs` and `reassess` import no `node:fs`, `node:child_process` or network module. They make no model call and no request. `reassessFacts` only reads, through the client it is given.
- **R5-g Outcome vocabulary frozen.** `lib/outcome.mjs` is not edited. `outcome` keeps its meaning (D-FR38); `success` is a new field beside it (D-FR46).

## Contract (wave 7)

These add to the contracts in [work-packets.md](work-packets.md) and [packets-w6.md](packets-w6.md). Where they conflict, this file wins.

### C29. The lease is the last local check before the completing write (FR-53, D-FR42)

- `terminalCheck(gh, subject, policy, own, at = now())` keeps its signature and its first check. After `approvalRead` returns, it checks again: `if (!(Date.parse(own?.exp) > now())) return reject('DUPLICATE_EVENT', 'execution claim expired before completion')`. This check calls `now()`, never `at`. Then it returns `approvalVerdict(...)` as today.
- The completing PATCH is armed. A module-level `const completing = new Map()` in `pipeline.mjs` maps a claim comment id (a string) to `Date.parse(own.exp)`. `sendCompleting` sets the entry just before it sends `[conv.terminal]` and deletes it in `finally`.
- In `liveCheck`'s `check(write)`, after `pauseVerdict` and before the approval verdict: if `ownClaimWrite(subject, write?.op, write?.path)` is true, `completing.has(String(subject.claim.id))` is true, and `!(completing.get(String(subject.claim.id)) > now())` holds, return `reject('DUPLICATE_EVENT', 'execution claim expired before completion')`. `ownClaimWrite` is imported from `claim.mjs`.
- Both checks are local: 0 extra requests. No ownership re-read (D-FR42). The guard awaits the live hook and then sends with no await between them (`guard.mjs:118-125`), so nothing async remains between the last check and the request.

### C30. Transient classification (FR-54, D-FR45)

```js
// factory/cimmeria/transient.mjs (new; pure)
export const TRANSIENT_CLASSES = Object.freeze(['github_unavailable', 'github_rate_limited', 'claude_unavailable',
  'subscription_exhausted', 'claude_auth_expired', 'checkout_failed', 'dependency_install_failed',
  'artifact_transfer_failed', 'unknown']);
export const MAX_TRANSIENT_ATTEMPTS = 3;
export const BACKOFF_SECONDS = Object.freeze([60, 300]);
export function classifyFailure({ text = '', status = null, phase = null } = {}) // -> one TRANSIENT_CLASSES value
export function mayHaveWritten({ writes = null, publication = null } = {}) // -> boolean
export function transientDecision({ cls, attempt = 1, written = true })
// -> { cls, action, attempt, maxAttempts, retryAfterSeconds, release, modelCalls: 0 }
```

`phase` is one of `github`, `model`, `checkout`, `install`, `artifact`, or null. `classifyFailure` takes the first row that matches:

| # | Phase | Signature (case-insensitive) | Class |
|---|---|---|---|
| 1 | any | `isRateLimit({ message: text })` from `pause.mjs`, or `status === 429` | `github_rate_limited` |
| 2 | `model` | `/not logged in\|please run \/login\|login (has )?expired\|oauth token (has )?expired\|invalid api key\|authentication_error/` | `claude_auth_expired` |
| 3 | `model` | `/usage limit\|limit reached\|quota\|credit balance\|subscription/` | `subscription_exhausted` |
| 4 | `model` | `/overloaded\|\b529\b\|api error: 5\d\d\|service unavailable\|ECONNRESET\|ETIMEDOUT\|EAI_AGAIN/` | `claude_unavailable` |
| 5 | `github` or null | `/-> (500\|502\|503\|504):/`, or `status` 500 to 504, or `/ECONNRESET\|ETIMEDOUT\|EAI_AGAIN\|socket hang up/` | `github_unavailable` |
| 6 | `checkout` | `/unable to access\|could not read from remote\|early EOF\|RPC failed\|ECONNRESET\|ETIMEDOUT/` | `checkout_failed` |
| 7 | `install` | `/ECONNRESET\|ETIMEDOUT\|EAI_AGAIN\|ERR_SOCKET_TIMEOUT\|npm ERR! network\|503 Service Unavailable/` | `dependency_install_failed` |
| 8 | `artifact` | `/ECONNRESET\|ETIMEDOUT\|unable to (upload\|download) artifact\|-> 5\d\d:/` | `artifact_transfer_failed` |
| 9 | any | anything else, including empty text | `unknown` |

Rows 2 to 4 are provisional until R2 (D-FR45, E-R2-7). Keep the regexes in one exported `SIGNATURES` array so the R2 correction is a data change. Row 2 comes before row 3 so an expired login is never read as a usage limit (Borrow).

**`mayHaveWritten`** (Borrow) is the write gate's input. It returns true when both arguments are null (nothing known: assume a write), when `writes` is a non-empty array (the guard's write log), or when `publication` is set and `publication.sent !== 0` (the D-FR32 record). Otherwise it returns false.

`transientDecision` throws `TypeError` when `cls` is not in `TRANSIENT_CLASSES` or `attempt` is not an integer of 1 or more. Otherwise, with `maxAttempts: 3` and `modelCalls: 0` in every result:

- **`github_unavailable`, `claude_unavailable`:** below 3 attempts, `retry` with `BACKOFF_SECONDS[attempt - 1]`; at 3 or more, `hold`.
- **`checkout_failed`, `dependency_install_failed`, `artifact_transfer_failed`:** below 3 attempts, `retry` with the same backoff; at 3 or more, `human`.
- **`github_rate_limited`, `subscription_exhausted`, `claude_auth_expired`:** `hold` at any attempt, `retryAfterSeconds: null`.
- **`unknown`:** `human`, `retryAfterSeconds: null`.
- **Write gate (Borrow):** a `retry` becomes `human` with `retryAfterSeconds: null` unless `written === false`. The default is `true`, so a caller that knows nothing never retries.
- **`release` (Borrow):** for `hold`, `'time'` when `cls` is `github_rate_limited` and `'human'` for every other class; null for `retry` and `human`. A `'human'` hold is released only by a newer command from a person (C34, E-R3-9), never by a timer.

### C31. The stop report (FR-55, D-FR46)

```js
// factory/cimmeria/stop-report.mjs (new; pure)
export const STOP_WHERE = Object.freeze(['admission', 'pre-model', 'model', 'result', 'publication', 'completion', 'finalize']);
export const RESUME_ACTIONS = Object.freeze(['none', 'wait', 'retry', 'unpause', 'reapprove', 'recover', 'rerun', 'human']);
export function stopReport({ outcome, deferred = null, publication = null, stopReason = null, hasResult = false,
  halted = false, transient = null } = {})
// -> { success, what, where, why, automatic: { recovery, by }, evidence, resume, modelCall }
```

Inputs:

- `deferred` is the deferred reason string or null.
- `publication` is `run.json` `publication` (`{ sent, stoppedAt, reason }`) or null.
- `stopReason` is `stop.json` `reason` or null.
- `transient` is `{ cls, attempt }` or null.

The first matching rule wins:

1. **Deferred** (`deferred` is a string). `where` is `pre-model` when `stopReason` starts with `deferred:`, else `publication`. `why` is the reason. `resume` comes from the first matching substring:
   - `PAUSED` gives `unpause`.
   - `API budget exhausted` gives `wait`, with `automatic.by = transientDecision({ cls: 'github_rate_limited' })`.
   - `already completed` gives `none`.
   - `expired` or `lost to` gives `recover`.
   - `claim unreadable:` gives a lookup on `classifyFailure({ text: <rest>, phase: 'github' })` and `transientDecision({ cls, written })`: action `retry` gives `retry`, `hold` gives `wait` when `release` is `'time'` and `human` when it is `'human'`, `human` gives `human`.
   - `STALE_APPROVAL`, `UNAUTHORIZED_APPROVAL` or `NOT_OPTED_IN` gives `reapprove`.
   - Anything else (no execution claim, not found, does not match, `is withheld`, offline run refused) gives `human`.
2. **Stopped at completion** (`publication?.stoppedAt === 'completion'`). `where` is `completion`. `expired before completion` gives `recover`, `PAUSED` gives `unpause`, `unreadable` gives `wait`, and anything else gives `reapprove`.
3. **Stopped at a write** (`publication?.stoppedAt === 'write'`). `where` is `publication`, `resume` is `recover`.
4. **Halted** (`halted === true`). `where` is `admission`, `why` is `fix rounds exhausted (factory:halted)`, `resume` is `human`.
5. **By outcome** (`normalizeOutcome(outcome)` from `lib/outcome.mjs`):

   | Outcome | `where` | `resume` |
   |---|---|---|
   | `completed` | `finalize` | `none` |
   | `blocked` | `stopReason` ? `pre-model` : `model` | `human` |
   | `rejected` | `admission` | `reapprove` |
   | `stale` | `result` | `none` |
   | `cancelled` | `model` | `rerun` |
   | `agent_failed` | `model` | `rerun` |
   | `validation_failed` | `result` | `human` |
   | `publication_failed` | `publication` | `recover` |
   | `permission_denied` | `publication` | `human` |
   | `infrastructure_failed` | `pre-model` | `transient` ? the action of `transientDecision({ ...transient, written })` (`retry`; or `hold` gives `wait` when `release` is `'time'`, `human` when `'human'`; or `human`) : `human` |
   | null (unknown) | `finalize` | `human` |

**`written` (Borrow).** Every `transientDecision` call in `stopReport` passes `written`: `false` when `where` is `pre-model` (no model call and no publication have run yet), otherwise `mayHaveWritten({ publication })`. So a failure after a possible write never retries automatically. The guard's write log (`writes`) is not a `stopReport` input in R1; wiring it is E-R3-9.

The other fields:

- **`success`** is true only when rule 5 matched with outcome `completed`. Every other path gives false, including a deferred run whose outcome is `completed`.
- **`what`** is `normalizeOutcome(outcome) ?? 'unknown'`, followed by one space and `(deferred)` when rule 1 matched (for example `completed (deferred)`).
- **`why`** is passed through `sanitize()` from `lib/outcome.mjs`. When there is no reason, it is the outcome's own words from `describe(outcome).head` with the icon removed, or `unknown outcome`.
- **`automatic`** is `{ recovery: true, by: <transient decision> }` only when the resume is `retry`. Otherwise it is `{ recovery: false, by: <decision or null> }`. It is advisory: R1 runs no recovery (E-R3-9).
- **`evidence`** is `['run.json']`, plus `'stop.json'` when `stopReason` is set, plus `'result.json'` when `hasResult` is true, plus `` `publication: sent ${sent}, stopped at ${stoppedAt}` `` when `publication` is set.
- **`modelCall`** is true when `resume` is `rerun` or `reapprove`, or when `resume` is `wait`, `retry`, `unpause` or `recover` and `hasResult` is false. Otherwise it is false.

### C32. Reassessment (FR-56)

```js
// factory/cimmeria/reassess.mjs (new)
export const REASSESS_REQUESTS = Object.freeze(['continue', 'reapprove', 'rebase', 'verify', 'regenerate']);
export const REASSESS_ACTIONS = Object.freeze(['nothing', 'wait', 'unpause', 'reapprove', 'republish', 'rerun', 'unsupported']);
export function reassess(facts, request = null) // pure -> { action, why, modelCall, until, automatic }
export async function reassessFacts(gh, { subject, policy, agent, hasResult = false, at = now() })
// -> { paused, approval, state, owner, ownerExp, hasResult }
```

`reassess` takes the first matching row. `until` is null except for `wait`.

| # | When | Action | `modelCall` |
|---|---|---|---|
| 1 | `request` is `rebase`, `verify` or `regenerate` | `unsupported` (why: `pilot action (R4)`) | false |
| 2 | `request` is set and not in `REASSESS_REQUESTS` | `unsupported` (why: `unknown request`) | false |
| 3 | `request === 'reapprove'` | `reapprove` | true |
| 4 | `facts.state === 'Completed'` | `nothing` | false |
| 5 | `facts.paused` | `unpause` | false |
| 6 | `facts.approval` (a rejection) or `facts.state === 'Revoked'` | `reapprove` | true |
| 7 | `facts.state` is `Running` or `Publishing` | `wait`, `until: facts.ownerExp` | false |
| 8 | `Interrupted` and `facts.hasResult` | `republish` | false |
| 9 | `Interrupted` and no result, or `Approved` | `rerun` | true |

`republish` names a decision only. Running it is a pilot or R3 path (E-R2-4 receipts, E-R3-9).

**`automatic` (Borrow)** is true only for `nothing` and `wait`. Every other action needs a person, including `rerun`: an `Interrupted` run with no result may have dispatched work that is still running, so it is never rerun automatically (the "dispatch uncertain" state of E-R3-2).

`reassessFacts` makes 5 reads and no write:

1. `preModelCheck(gh, subject, policy)` (at most 4 reads). A rate limit throws, and the error propagates. A `PAUSED` code sets `paused: true, approval: null`. Any other rejection sets `approval`.
2. `gh.paged(\`/repos/{repo}/issues/${subject.number}/comments\`)` (1 read).
3. `claimsIn(comments, policy.botLogin, subject.generation?.id, agent)`.
4. `deriveState(claims, { current: approval?.code !== 'STALE_APPROVAL', at })`.
5. `ownerExp` is the owner claim's `exp`, or null.

### C33. Finalize writes the stop report (FR-57, D-FR46)

In `cmdFinalize` (`factory/commands/record.mjs`):

1. Before `finalizeRun`, read `const before = readIfExists(join(outDir, 'run.json'))` and `const stopped = readIfExists(join(outDir, 'stop.json'))`, each inside `try`, null on error.
2. After the existing outputs, build the report: `stopReport({ outcome, deferred, publication: before?.publication ?? null, stopReason: stopped?.reason ?? null, hasResult: existsSync(join(outDir, 'result.json')), halted: false, transient: null })`.
3. Then call `mergeRunJson(outDir, { stop_report: report })` and `setOutput('success', report.success ? 'true' : 'false')`, and add one summary line: `` `finalize: success=${report.success} resume=${report.resume} where=${report.where}` ``.
4. Wrap all of it in `try`. On error, log `finalize: stop report not written: <message>` and set `success` to `false`. Finalize never fails the job.

`outcome`, `preserve` and `disposition` are unchanged. `halted` and `transient` stay false and null in R1: their producers are E-R4-4 and E-R3-9.

## FR-53: Recheck the lease after the last read before the completing PATCH

**Host:** windows · **Agent:** packet-coder · **Depends on:** nothing (base `28f255592` or later) · **Worktree:** `fr-53` · **Branch:** `factory-replacement/FR-53-lease-recheck` · **Rules:** review-5 rules · **Default coded:** D-FR42

**Files:** `factory/cimmeria/pipeline.mjs` (`terminalCheck`, `liveCheck`, `sendCompleting`), new `factory/tests/cimmeria/review5-lease.test.mjs`. Nothing else. Both files are Cimmeria-owned: no `record-local`.

1. **Tests first.** In `review5-lease.test.mjs`:
   - Copy the `retryFake(env, { seed })` helper from `review3-terminal.test.mjs` (lines 111-125) with its imports. Do not export it from there.
   - Add a `withNow(iso, fn)` helper that sets `process.env.FACTORY_NOW` and restores the previous value in `finally`.
   - **`AR5.1 a lease that expires during the approval read refuses completion`**:
     1. `const { fake, policy, subject } = await retryFake({ FACTORY_MODE: 'triage' }, { seed: true })`.
     2. Build a counting client: `{ repo: fake.repo, req: (...a) => { n++; process.env.FACTORY_NOW = '3000-01-01T00:00:00.000Z'; return fake.req(...a); }, paged: (...a) => { n++; process.env.FACTORY_NOW = '3000-01-01T00:00:00.000Z'; return fake.paged(...a); } }`.
     3. Call `pipeline.terminalCheck(client, subject, policy, { id: subject.claim.id, exp: FUTURE })` with `FACTORY_NOW` saved and restored around it.
     4. Assert `code === 'DUPLICATE_EVENT'`, `reason === 'execution claim expired before completion'`, and `n === 3`: the 3 approval reads ran, and the refusal came after them.
   - **`AR5.1 a lease that expires during the pause read refuses the completing PATCH`**:
     1. Seed with `retryFake` as above, then take `const base = fake.log.writes.length`.
     2. Wrap `fake.req`: when `method === 'GET'`, the path ends with `/actions/variables/FACTORY_PAUSED`, and `fake.log.writes.length > base`, set `FACTORY_NOW` to `'3000-01-01T00:00:00.000Z'`, then delegate.
     3. Build the real guard: `let g; g = guard(fake, policy, { subject, live: (w) => pipeline.operationCheck(g, fake, subject, policy)(w) })`, importing `guard` from `../../cimmeria/guard.mjs`.
     4. Run `pipeline.publishEffects(g, [{ op: 'addLabels', issue: 12, labels: ['kind:bug'] }], { subject, policy, agent: 'triage' })` with the default exec.
     5. Assert that it rejects with `e.rejection?.code === 'DUPLICATE_EVENT'` (or `e.code`, whichever `deny` sets; read `guard.mjs` `deny`).
     6. Assert `fake.log.writes.length - base === 1` (only `addLabels`), and that no bot comment on issue 12 parses to `state: 'completed'`.
     7. Restore `FACTORY_NOW` in `finally`.
   - **`AR5.1 an unexpired lease still completes`**: the same setup as the second test, but the wrapper never sets the clock. `publishEffects` resolves, and exactly one bot claim is `completed`. This guards against a fix that refuses every completion.

   Run the file. The first two tests must fail at the base; paste the output. The third passes at the base: keep it as a regression test (R5-b).
2. **Implement** C29: the second lease check in `terminalCheck`, the `completing` map with set and `finally` delete in `sendCompleting`, and the armed check in `liveCheck`. Update the JSDoc of `terminalCheck` and `liveCheck` in one sentence each. Do not change `publishEffects`' signature, its retry path or `operationCheck`.
3. **Check:**
   - The full suite.
   - The `N1` lines and `MEASURED` are unchanged (R5-c); paste the `N1` lines.
   - The goldens are unchanged (rule 10).
   - `review3-terminal.test.mjs` still passes, including `AR3.4 takeover between writes`.
4. **Revert proof:**
   - Remove the check after `approvalRead`: the first test fails.
   - Restore it, then remove the armed check in `liveCheck`: the second test fails.
   - Paste both.

**Commit:** `fix(factory): recheck the claim lease after the last read before the completing write (FR-53)`

## FR-54: Deterministic transient classification

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged) · **Worktree:** `fr-54` · **Branch:** `factory-replacement/FR-54-transient` · **Rules:** review-5 rules · **Default coded:** D-FR45

**Files:** new `factory/cimmeria/transient.mjs` (about 70 lines), new `factory/tests/cimmeria/review5-transient.test.mjs`. Nothing else.

1. **Tests first.** In `review5-transient.test.mjs` (unit; import the module):
   - `AR5.2 each signature row classifies one sample`: one table-driven test with one sample per C30 row 1-8, plus a row 9 sample. The samples:
     - `'GET /x -> 403: API rate limit exceeded'`, phase github.
     - `'Not logged in · Please run /login'`, phase model.
     - `'Claude usage limit reached'`, phase model.
     - `'API Error: 529 overloaded'`, phase model.
     - `'POST /x -> 502: Bad Gateway'`, phase github.
     - `'fatal: unable to access the remote'`, phase checkout.
     - `'npm ERR! network ETIMEDOUT'`, phase install.
     - `'Unable to download artifact'`, phase artifact.
     - `'segmentation fault'`, phase model, which is `unknown`.
   - `AR5.2 a model-phase network error is a Claude outage, not a GitHub one`: `ECONNRESET` with phase `model` is `claude_unavailable`; with phase `github` it is `github_unavailable`.
   - `AR5.2 subscription exhaustion wins over an outage signature`: text containing both `usage limit` and `overloaded`, phase model, is `subscription_exhausted`.
   - `AR5.2 retryable classes retry twice, then hold or go to a human`: for every retryable class, with `written: false`, check attempts 1, 2 and 3. Attempt 1 retries after 60 seconds and attempt 2 after 300. Attempt 3 is `hold` (with `release: 'human'`) for the two outage classes and `human` for the three runner classes.
   - `AR5.2 rate limits and exhausted subscriptions hold with no retry`: attempts 1 and 5. `github_rate_limited` has `release: 'time'`; `subscription_exhausted` has `release: 'human'`.
   - `AR5.2 an expired Claude login holds until a human` (Borrow): `claude_auth_expired` at attempts 1 and 5, with `written: false`, is `hold`, `retryAfterSeconds: null`, `release: 'human'`. Text with both `Not logged in` and `usage limit`, phase model, is `claude_auth_expired`.
   - `AR5.2 no automatic retry after a possible write` (Borrow): `github_unavailable` at attempt 1 with `written` omitted, and with `written: true`, is `human` with `retryAfterSeconds: null` and `release: null`.
   - `AR5.2 a write is assumed unless nothing was sent` (Borrow): `mayHaveWritten()` and `mayHaveWritten({})` are true; `{ writes: [] }` is false; `{ writes: [{ op: 'comment' }] }` is true; `{ publication: { sent: 0, stoppedAt: 'write', reason: 'x' } }` is false; `{ publication: { sent: 2, stoppedAt: 'completion', reason: 'x' } }` is true.
   - `AR5.2 unknown goes to a human`.
   - `AR5.2 no decision spends a model call`: every class at attempts 1 to 4 has `modelCalls === 0`.
   - `AR5.2 a bad class or attempt throws`: `'nope'`, `0`, `1.5` and `'2'` all throw.
   - `AR5.2 the module is pure`: read the source with `readFileSync`. It contains none of `node:fs`, `node:child_process`, `fetch(`, `FACTORY_NOW` or `Date.now`.

   Run them; all fail on the missing import. Paste the output.
2. **Implement** C30 exactly: `SIGNATURES` as an exported frozen array of `{ cls, phases, re }`, so the provisional rows are data. Import `isRateLimit` from `./pause.mjs`.
3. **Check:** the full suite. `MEASURED` and the goldens are unchanged.
4. **Revert proofs:** reorder the `SIGNATURES` rows so the outage row (4) comes before the subscription row (3); the precedence test fails. Restore the order. Then drop the write gate (a `retry` stays `retry` whatever `written` is); the possible-write test fails. Restore. Paste both. 12 `AR5.2` tests in all.

**Commit:** `feat(factory): classify transient failures with no model call (FR-54)`

## FR-56: Reassessment decision and its read-only facts

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-53 (merged); runs beside FR-54 · **Worktree:** `fr-56` · **Branch:** `factory-replacement/FR-56-reassess` · **Rules:** review-5 rules

**Files:** new `factory/cimmeria/reassess.mjs` (about 90 lines), new `factory/tests/cimmeria/review5-reassess.test.mjs`. Nothing else.

1. **Tests first.** In `review5-reassess.test.mjs`:
   - `AR5.4 pilot requests are unsupported`: `rebase`, `verify` and `regenerate` against `Interrupted` facts give `unsupported` and `modelCall: false`.
   - `AR5.4 an unknown request is unsupported`.
   - `AR5.4 a completed generation needs nothing, even when paused`: `{ state: 'Completed', paused: true }` gives `nothing`.
   - `AR5.4 a pause comes before a stale approval`: `{ paused: true, approval: { code: 'STALE_APPROVAL' }, state: 'Interrupted' }` gives `unpause`.
   - `AR5.4 a stale approval or a revoked generation needs reapproval and a model call`.
   - `AR5.4 a running owner means wait until its lease ends`: `{ state: 'Running', ownerExp: FUTURE }` gives `wait` with `until: FUTURE`. The same holds for `Publishing`.
   - `AR5.4 interrupted work with an accepted result republishes with no model call`.
   - `AR5.4 interrupted work without a result reruns the model`: also `Approved`.
   - `AR5.4 interrupted work without a result is never rerun automatically (dispatch uncertain)` (Borrow): `{ state: 'Interrupted', hasResult: false }` gives `rerun` with `automatic: false`; `republish`, `unpause` and `reapprove` are `automatic: false`; `nothing` and `wait` are `automatic: true`.
   - **`AR5.4 reassessFacts reads 5 times and writes 0`**:
     1. Copy `retryFake` from `review3-terminal.test.mjs` (lines 111-125). Seed a claim, and take `writes = fake.log.writes.length`.
     2. Wrap the client to count `req` and `paged` calls, as in FR-53's first test, without touching the clock.
     3. Call `reassessFacts(client, { subject, policy, agent: 'triage' })`.
     4. Assert `state: 'Running'`, `owner === subject.claim.id`, `ownerExp === FUTURE`, `paused === false`, `approval === null`, 5 calls, and 0 new writes.
   - `AR5.4 reassessFacts sees a pause`: set `fake.state.variables = { FACTORY_PAUSED: '1' }`. The result has `paused: true`, and `reassess(...)` gives `unpause`.
   - `AR5.4 reassessFacts sees an expired claim as interrupted`: pass `at` as one millisecond after `FUTURE`. `state` is `Interrupted`, and with `hasResult: true` `reassess` gives `republish`.

   Run; paste the failures.
2. **Implement** C32. Import `preModelCheck` from `./pipeline.mjs`, and `claimsIn`, `deriveState` and `now` from `./claim.mjs`.
3. **Check:** the full suite. `MEASURED` and the goldens are unchanged.
4. **Revert proofs:** swap rows 5 and 6 of the table (approval before pause); the pause-first test fails. Restore them. Then make `automatic` true for `rerun`; the dispatch-uncertain test fails. Restore. Paste both. 12 `AR5.4` tests in all.

**Commit:** `feat(factory): decide how to resume stopped triage work, read-only (FR-56)`

## FR-55: The stop report and the success guard

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-54 (merged) · **Worktree:** `fr-55` · **Branch:** `factory-replacement/FR-55-stop-report` · **Rules:** review-5 rules · **Default coded:** D-FR46

**Files:** new `factory/cimmeria/stop-report.mjs` (about 120 lines), new `factory/tests/cimmeria/review5-stop-report.test.mjs`. Nothing else.

1. **Tests first.** In `review5-stop-report.test.mjs` (unit):
   - **`AR5.3 only a completed run succeeds`**: loop over `OUTCOMES` from `lib/outcome.mjs`. `success` is true for `completed` and false for the other nine.
   - **`AR5.3 a deferred run that finalized completed is not a success`**:
     - Input: `{ outcome: 'completed', deferred: 'deferred: claim 5 expired', hasResult: true }`.
     - Expect `success: false`, `what: 'completed (deferred)'`, `where: 'publication'`, `resume: 'recover'`, `modelCall: false`.
   - **`AR5.3 a publication stopped at completion is not a success`**:
     - Input: `{ outcome: 'completed', publication: { sent: 1, stoppedAt: 'completion', reason: 'execution claim expired before completion' }, hasResult: true }`.
     - Expect `success: false`, `where: 'completion'`, `resume: 'recover'`, and `evidence` containing `publication: sent 1, stopped at completion`.
   - **`AR5.3 exhausted fix rounds are never a success`**: `{ outcome: 'completed', halted: true }` gives `success: false` and `resume: 'human'`. (Borrow: the donor `routes.mjs` and `ready.mjs` asserts moved to FR-60, which pins them with an unavailable review and a failed repair as well.)
   - **`AR5.3 a budget-exhausted checkpoint is not a success`**: `{ outcome: 'blocked', stopReason: 'budget_exhausted: error_max_turns' }` gives `success: false`, `where: 'pre-model'`, `resume: 'human'`.
   - **`AR5.3 an unknown outcome is not a success`**: `'done'`, `''`, `undefined` and `'COMPLETED'` all give `success: false`, `what: 'unknown'`, `resume: 'human'`.
   - **`AR5.3 deferred reasons map to resume actions`**: one table-driven test; each input is `{ outcome: 'blocked', deferred: reason, stopReason: reason }`, so `where` is `pre-model` and nothing may have been written:

     | Reason | Resume |
     |---|---|
     | `deferred: PAUSED factory is paused (FACTORY_PAUSED variable)` | `unpause` |
     | `deferred: API budget exhausted` | `wait` |
     | `deferred: generation 7 already completed` | `none` |
     | `deferred: claim 5 lost to 2` | `recover` |
     | `deferred: claim unreadable: GET /x -> 502: Bad Gateway` | `retry` |
     | `deferred: STALE_APPROVAL issue body changed` | `reapprove` |
     | `deferred: no execution claim` | `human` |
     | `deferred: offline run refused in triage mode` | `human` |

   - **`AR5.3 a claim read that failed after a possible write does not retry`** (Borrow): `{ outcome: 'completed', deferred: 'deferred: claim unreadable: GET /x -> 502: Bad Gateway' }` (no `stopReason`, so `where` is `publication`) gives `resume: 'human'` and `automatic.recovery: false`. The same input with `publication: { sent: 0, stoppedAt: 'write', reason: 'x' }` gives `resume: 'retry'`.
   - **`AR5.3 an infrastructure failure retries only with a transient class`**:
     - `transient: { cls: 'github_unavailable', attempt: 1 }` gives `resume: 'retry'` and `automatic.recovery: true`.
     - With `transient: null` it gives `resume: 'human'` and `automatic.recovery: false`.
   - **`AR5.3 a held Claude failure waits for a human, not a timer`** (Borrow): `infrastructure_failed` with `transient: { cls: 'subscription_exhausted', attempt: 1 }` gives `resume: 'human'`; with `claude_auth_expired` it gives `human`; with `github_rate_limited` it gives `wait`.
   - **`AR5.3 modelCall follows the resume action and the saved result`**:
     - `agent_failed` gives true.
     - `publication_failed` with `hasResult: true` gives false.
     - A deferred `PAUSED` stop at pre-model with no result gives true.
   - **`AR5.3 every field is in its closed set`**: across every input above, `where` is in `STOP_WHERE` and `resume` is in `RESUME_ACTIONS`.
   - **`AR5.3 the why text is sanitized`**: a deferred reason containing `ghp_` followed by 36 letters gives a `why` with `[token]` and without the raw value.

   Run; paste the failures.
2. **Implement** C31. Import `normalizeOutcome`, `describe` and `sanitize` from `../lib/outcome.mjs`, and `classifyFailure`, `transientDecision` and `mayHaveWritten` from `./transient.mjs`. Keep the rule order as the contract lists it. Rule 1's substring table is one exported frozen array, `DEFERRED_RESUME`, which is tested through `stopReport` only.
3. **Check:** the full suite. `MEASURED` and the goldens are unchanged.
4. **Revert proofs:** make `success` return `normalizeOutcome(outcome) === 'completed'` (drop the rule check); the deferred-completed test and the stopped-at-completion test fail. Restore. Then pass `written: true` on every call; the infrastructure-failure test fails. Restore. Paste both. 13 `AR5.3` tests in all.

**Commit:** `feat(factory): a stop report whose success is never an exhausted or deferred run (FR-55)`

## FR-57: Finalize writes the stop report and the success output

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-55 and FR-56 (merged) · **Worktree:** `fr-57` · **Branch:** `factory-replacement/FR-57-finalize-report` · **Rules:** review-5 rules · **Default coded:** D-FR46

**Files:** `factory/commands/record.mjs` (L4: `cmdFinalize` only), new `factory/tests/cimmeria/review5-finalize.test.mjs`, and `factory/upstream/manifest.json` and `factory/upstream/batches/FR-15.json` (through `record-local` only).

1. **Tests first.** In `review5-finalize.test.mjs` (CLI over the loopback fake, as `review3-stop.test.mjs` does):
   - Use the same `finalize` helper: `cli(s.url, s.dir, ['finalize', '--wake', JSON.stringify(s.wake[0]), '--out', s.dir], [0, 1], { env: s.env })`.
   - Read `run.json` with `JSON.parse(readFileSync(join(s.dir, 'run.json'), 'utf8'))`.
   - **`AR5.5 finalize after a completed publication reports success`**: route, write `run.json` as `{}`, `s.apply(fixture.result)`, then finalize. The output `success` is `'true'`, `outcome` is `'completed'`, and `run.json` `stop_report` has `success: true` and `resume: 'none'`. 0 writes from finalize.
   - **`AR5.5 finalize after a deferred publication reports failure while the outcome reads completed`**: copy the body of `AR3.5 finalize after a deferred publication writes 0` from `review3-stop.test.mjs`. Assert `outcome === 'completed'` (D-FR38 is unchanged), `disposition === 'deferred'`, `success === 'false'`, and `stop_report.where === 'publication'`.
   - **`AR5.5 finalize after a completion refusal reports reapprove`**: copy `interruptedApply` (lines 22-32 of `review3-terminal.test.mjs`) with the close mutation `{ op: 'state', issue: 12, value: 'closed' }`, then finalize. Assert `success === 'false'`, `stop_report.where === 'completion'` and `stop_report.resume === 'reapprove'`.
   - **`AR5.5 finalize after a paused run reports unpause and a model call`**: copy `pausedStop` from `review3-stop.test.mjs`, with no apply, then finalize. Assert `success === 'false'`, `stop_report.resume === 'unpause'` and `stop_report.modelCall === true`.

   Run; paste the failures.
2. **Implement** C33 in `cmdFinalize`. Import `stopReport` from `../cimmeria/stop-report.mjs` and `mergeRunJson` from `./shared.mjs`; `existsSync` and `join` are already imported. Change nothing else in the file.
3. **Record** the edit with `node factory/upstream/sync.mjs record-local --dest factory/commands/record.mjs --id L4 --why "<the whole current L4 text from manifest.json>; finalize writes the stop report and the success output (FR-57)"`. Then `node factory/upstream/sync.mjs check` must print ok.
4. **Check:**
   - The full suite.
   - `MEASURED`, the `N1` lines and the goldens are unchanged.
   - `review3-stop.test.mjs` passes unchanged.
5. **Revert proof:** replace `report.success ? 'true' : 'false'` with `outcome === 'completed' ? 'true' : 'false'`. The deferred-publication test fails. Restore.

**Commit:** `feat(factory): finalize records a stop report and a success output (FR-57)`

## FR-58: The review-5 index and the Windows run at the wave 7 tip

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-61 (merged; so FR-54 to FR-57 and FR-60 to FR-66 are all in) · **Worktree:** `fr-58` · **Branch:** `factory-replacement/FR-58-review5-index` · **Rules:** review-5 rules

**Files:** new `factory/tests/cimmeria/review5-index.test.mjs`, and `docs/analysis/factory-replacement/worknotes/signoff.md` (CRLF; one new section appended at the end, nothing above it changed).

1. **Index test.** Mirror `review3-index.test.mjs`:
   - It lists every `AR5.*` test name in this file and in [packets-w7-borrow.md](packets-w7-borrow.md): 3 for FR-53, 12 for FR-54, 12 for FR-56, 13 for FR-55, 4 for FR-57, 7 for FR-60, 2 for FR-61, 11 for FR-62 (the 8 of packets-w7-borrow.md and three the fix passes added: "AR5.6 edge inputs keep a human hold closed", "AR5.6 malformed inputs fail closed", "AR5.6 absent input is tolerated"), 4 for FR-63, 3 for FR-64, 6 for FR-65 (the 4 of packets-w7-borrow.md and the two the fix pass added) and 7 for FR-66 (the 6 and the one the fix pass added), 84 in all.
   - It asserts that each appears exactly once across `factory/tests/cimmeria/review5-*.test.mjs`.
   - It fails on any `AR5.` test declaration that is not in its list.
   - If a fix pass renamed a test, the merged name wins: read the merged files, and list any difference in the report.
   - Run it, then commit it first: `test(factory): the review-5 test index (FR-58)`. That commit's SHA is the **wave 7 tested SHA**.
2. **Windows run.**
   - `node --version`.
   - `npm run test:factory 2>&1 | Out-File -Encoding utf8 <wt>\.claude\reports\factory-replacement\FR-58-win.txt`.
   - Paste the totals (tests, pass, fail, skip, todo) and the skips counted by prefix (`R3:`, `Skid-only:`, `L1:`, `L4:`, `HOST:`).
   - Paste the `N1` lines.
3. **`signoff.md`.** Append `## Wave 7 (review 5)` with:
   - the tested SHA, Node and OS;
   - the totals against FR-51's run, with every delta named (expected: only new tests, skips unchanged);
   - the `N1` counts, unchanged against `BUDGET`;
   - the line "Linux leg not run for wave 7: no production change to the checkpoint paths; FR-51's Linux run stands", unless the brief says WSL Node 22.22.0 is installed. In that case, follow FR-51 step 3 with branch `factory-replacement/FR-58-review5-index`.

   Convert the file to CRLF, then lint it with `npx --yes markdownlint-cli2 --no-globs <file>`.
4. **Revert proof:** not applicable (evidence). The report names the command behind every number.

**Commit:** `docs(factory): wave 7 sign-off (FR-58)`

## FR-59: Docs: lease recheck, stop report, reassessment, transient classes

**Host:** windows · **Agent:** documentation-writer · **Depends on:** FR-58 (merged) · **Worktree:** `fr-59` · **Branch:** `factory-replacement/FR-59-docs` · **Size:** about 38k working tokens

**Files:** `docs/architecture/factory.md`, `docs/analysis/factory-replacement/pr-body.md`, `docs/analysis/factory-replacement/README.md`, `docs/analysis/factory-replacement/RESUME.md` (all CRLF), `factory/README.md` (LF). Nothing else.

**Rules (this packet carries its own; CLAUDE.md is not read):**

- `docs/**` is CRLF and markdownlint clean (`npx --yes markdownlint-cli2 --no-globs <file>`). `factory/**` is LF. After each write to a CRLF file, read it with `[IO.File]::ReadAllText` (absolute path), replace every `\r?\n` with `\r\n`, and write it back with `[IO.File]::WriteAllText`.
- Never hand-edit a `<!-- gen:NAME -->` block. Files stay under 700 lines.
- State only what was tested. Every count comes from `signoff.md` § Wave 7. Write no real login, token or IP; use roles only.
- No code, no cargo, no push, no PR, no GitHub action. Commit by explicit paths.
- Do not decide an owner item. D-FR15, D-FR24, D-FR35, D-FR37, D-FR39 to D-FR41 and D-FR47 to D-FR49 stay owner-pending.

1. **`pr-body.md`:** Update the tested SHA to the wave 7 tested SHA. Add a wave 7 bullet: "the completing write now rechecks the claim lease after its last read (FR-53); a stop report and a `success` output say whether a run really finished and how to resume (FR-55, FR-57); transient failures and paused work have deterministic, model-free decisions that nothing runs yet, with no automatic retry after a possible write and Claude limits held until a person acts (FR-54, FR-56, FR-62); every halt or blocker label says how to resume (FR-61); remedies and a status block are ready for a later writer (FR-65, FR-66)". Link [astra-review-5.md § Entry conditions](worknotes/astra-review-5.md#entry-conditions) and [gh-aw-borrow-ruling.md](worknotes/gh-aw-borrow-ruling.md) beside the review-4 link.
2. **`docs/architecture/factory.md`:** Bump `Updated:`.
   - **Layout table:** add `transient.mjs`, `stop-report.mjs`, `reassess.mjs`, `hold.mjs`, `remedies.mjs` and `status-render.mjs`, one line each.
   - **Local changes list:** add L11 (the halt and stop texts that say how to resume, FR-61) beside L10.
   - **New section "Gaps: what is not live yet"**, after § What is tested. One bullet each, each with its entry condition or decision linked:
     - an unknown `FACTORY_MODE` value silently means `off`, with no visible stop (E-R3-1);
     - no workflow runs the finalize stop report, the status block, a hold or a retry (E-R3-3, E-R3-9);
     - the completing write has no fencing, and there is no "dispatch uncertain" claim state (E-R3-2);
     - the Claude failure signatures are provisional (E-R2-7);
     - the forbidden-credential refusal is a function that no job calls yet (E-R2-2, E-R3-3);
     - receipts need `run_attempt == 1` and a result newer than its dispatch (E-R2-4, E-R4-3);
     - no Diagnose stage, no refiling or branch maintenance, and no status-page fetch (D-FR47 to D-FR49, owner-pending).
   - **§ The pipeline, the Publish step:** after "after a local check that the run's own claim has not expired", add "and again after those reads, and once more in the live hook immediately before the completing PATCH (D-FR42). Only fencing closes the window left between that check and the write landing (E-R3-2)."
   - **New subsection "Stopped work" under § Execution claim:**
     - the seven stop-report fields plus `success` (D-FR46);
     - the rule that consumers read `success` or `disposition`, never `outcome` alone (E-R3-10);
     - the reassess table (C32);
     - the transient classes and retry counts (D-FR45, amended by the borrow ruling), with "provisional Claude signatures (E-R2-7)", the write gate and the hold release rules (C34);
     - "nothing in R1 runs a retry, a hold or a recovery (E-R3-9)".
   - **§ What is tested:** add the `review5-*.test.mjs` files and the totals from `signoff.md`.
   - **§ Activation:** add E-R2-7, E-R3-8, E-R3-9, E-R3-10 and E-R4-4 by id, linked to the ruling, and note that the borrow ruling amends E-R2-2, E-R2-4, E-R3-1 to E-R3-4, E-R3-9, E-R4-3 and E-R4-4.
3. **`factory/README.md`:** one sentence under the finalize description: "`finalize` also writes `stop_report` to `run.json` and the `success` step output; read `success` before `outcome`." Change nothing else.
4. **Ledger and `RESUME.md`:**
   - packet rows FR-53 to FR-58 and FR-60 to FR-66 Integrated, with merge SHAs from the brief;
   - FR-59 "In review";
   - the facts row for the wave 7 tested SHA;
   - `RESUME.md` says "wave 7c review next" and stays at 40 lines or fewer.
5. **Check:**
   - Lint is clean on every changed `.md` file.
   - Every relative link in `factory.md` resolves (`Test-Path` each target).
   - `git diff --stat` touches only the five files.
   - `git diff --ignore-cr-at-eol --stat` shows no line-ending churn.

**Commit:** `docs(factory): stop reports, reassessment, transient classes and the lease recheck (FR-59)`
