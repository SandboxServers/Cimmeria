# factory-replacement: wave 6 (review-3 correctness pass: capability profile, ownership, approval evidence, consistency boundary, metering)

> **Type:** Reference · **Audience:** packet-coder, rust-gameserver-dev, packet-reviewer, documentation-writer · **Updated:** 2026-12-17
> **Companions:** [ledger](README.md), [review-3 reconciliation and rulings](worknotes/astra-review-3.md), [wave 5a rules](packets-w5a.md), [wave 5b and the review-2 rules](packets-w5b.md), [sign-off](worknotes/signoff.md)

Wave 6 answers the [merge review](worknotes/astra-review-3.md) of `fr-main` at `59eead4c9`. It is offline only: every packet works against the fake GitHub or a loopback server. Nothing is pushed by a packet, no PR is opened, no workflow runs, and the factory stays off with pilot disabled. Decisions D-FR30 to D-FR37 are in the reconciliation note; this file inlines what each packet needs.

## Waves, merge order and review gates

All packets merge no-ff into `factory-replacement/fr-main` through `ops` (`merge-noff.ps1`), in the order below. There is no PR per packet and no PR for the wave: the campaign still ships as one PR from `fr-main`, and only after the owner decides D-FR15 and D-FR24. Each packet worktree is created from `origin/main`, and the coder's first command fast-forwards it to the `fr-main` tip named in the brief, which must already contain every packet it depends on.

| Wave | Packets | Order |
|---|---|---|
| 6a (6) | FR-43, FR-44, FR-45, FR-46, FR-47, FR-48 | FR-43 and FR-44 in parallel (merge FR-43 first). Then FR-45 and FR-48 in parallel (merge FR-45 first). Then FR-46, then FR-47. |
| 6b (2) | FR-49, FR-50 | FR-49, then FR-50 |
| 6c (2) | FR-51, FR-52 | FR-51, then FR-52 |

**Why this order.** `factory/upstream/manifest.json` and the L4 hashes in `factory/upstream/batches/FR-15.json` change in FR-43 (L10), FR-45, FR-46, FR-47, FR-49 and FR-50 (L4), so those run one at a time. `policy.mjs` changes in FR-43 and FR-48; `pipeline.mjs` and `converge.mjs` in FR-47, FR-49 and FR-50; `apply.mjs` in FR-47, FR-49 and FR-50; `review2-probes.test.mjs` and `review2-index.test.mjs` in FR-44 and FR-50. FR-44 touches none of the shared code, so it runs beside FR-43.

**Review gates.**

1. Packet loop (campaign-packet skill § 4) as soon as each coder returns `done`.
2. Wave review of 6a once all six have `ship`, on the integrated `fr-main` tip. It looks hardest at FR-46 and FR-47 sharing `ownershipVerdict`, and at FR-45's counts against FR-44's `MEASURED`.
3. Wave review of 6b on the integrated tip.
4. Campaign review (review-3 scope: everything wave 6 merged, against [astra-review-3.md](worknotes/astra-review-3.md)) before FR-51.
5. Wave review of 6c, which is also the last look before the owner reads the PR body.

## Review-3 rules (every wave 6 packet carries these; CLAUDE.md is not read)

**W5 rules 1-13** ([packets-w5a.md § W5 rules](packets-w5a.md#w5-rules-every-w5a-w5b-and-w5c-packet-the-packet-carries-these-claudemd-is-not-read)), restated:

1. **Host: windows.** PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. **Worktree start.** `ops` creates the worktree from `origin/main`; your first command is `Set-Location <wt>; git merge --ff-only <fr-main tip from the brief>`. If that fails, return `blocked`.
3. **No cargo.** Node runs directly: `npm run test:factory`, or one file with `node --test --import ./factory/tests/setup.mjs <file>`.
4. **Git.** Edit only the files the packet lists. `git add <explicit paths>`, one commit with the given subject and the brief's attribution lines. Never `git stash`, push, `git worktree prune`, switch branches or amend.
5. **Line endings.** `factory/**` and `.github/**` are LF. `docs/**/*.md` is CRLF: after writing one run `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`.
6. **Size caps.** A file you write is at most 500 lines (soft) and 700 (hard). If a listed file would pass 500, split along a seam and say so in the report.
7. **No secrets, no network.** No token, real login, IP or account name in any file. Tests reach no network; a test that needs HTTP uses `startFakeServer` on `127.0.0.1` and closes it in `finally`. Placeholder logins only: `fixture-maintainer`, `fixture-writer`, `fixture-outsider`, `cimmeria-factory[bot]`.
8. **Donor-derived files** (anything not `cimmeriaOwned` in `factory/upstream/manifest.json`) change only through `node factory/upstream/sync.mjs`. After a hand edit run `node factory/upstream/sync.mjs record-local --dest <file> --id <L-id> --why "<text>"`. `node factory/upstream/sync.mjs check` must be clean before the commit.
9. **Tests first.** Write the tests, run them, paste the failing output; implement; run the file and `npm run test:factory`, paste the totals (tests, pass, fail, skip, todo); commit. Run the packet's revert proof yourself and paste its failing output.
10. **Goldens.** The two `factory/tests/fixtures/cimmeria/traces/` goldens must not change in wave 6. Any diff: `git checkout -- <golden>` and return `blocked`.
11. **Skips.** Add or remove no skip. No `HOST:` skip, ever.
12. **Owner decisions.** Code the default the packet states; never widen it. Never push, open a PR, change a GitHub setting or run a workflow.
13. **Report** at `<wt>\.claude\reports\factory-replacement\FR-NN-<role>.md`; return exactly one line `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

**Review-2 rules kept:** a test that measures requests uses `startFakeServer` and spawns the CLI (the helpers in `factory/tests/cimmeria/review2-helpers.mjs`: `cli`, `flow`, `session`, `freshState`, `claimComment`, `FUTURE`, `PAST`, `generationId`, `fixtureInput`); `pipeline.mjs`, `converge.mjs`, `policy.mjs` and `route.mjs` stay under 500 lines; every report shows the `N1 <flow> reads=<r> writes=<w>` lines.

**Rules added by review 3:**

- **R3-a Names.** New tests use the exact names this file gives. FR-51's `review3-index.test.mjs` asserts each appears exactly once. No `todo`, no `skip`.
- **R3-b Red first.** Each new test fails at the packet's base. A test that already passes at the base is kept as a regression test: say so in the report by name, and make sure the packet's revert proof still turns at least one test red.
- **R3-c Budgets.** From FR-44 on, the numbers live only in `factory/tests/cimmeria/budgets.mjs`. Only FR-50 changes `MEASURED`. Any other packet whose measured counts change returns `blocked` with the counts. Never remove or reorder a check to fit a budget.
- **R3-d Codes.** `CODES` stays at 18. Ownership, offline and history refusals before any write are stops or returns with a reason starting `deferred:`. Refusals after a write use existing codes (`STALE_APPROVAL`, `UNAUTHORIZED_APPROVAL`, `PAUSED`, `DUPLICATE_EVENT`).
- **R3-e L4 text.** `record-local --id L4` replaces the whole L4 text. Pass `--why "<the current L4 text from manifest.json>; <your clause>"`.
- **R3-f Defaults stay off.** `factory/cimmeria/policy.json` and `paths.json` stay byte-identical (they feed `policyVersion`). `capabilities.available` stays `[]`, the default mode stays off, pilot stays disabled.
- **R3-g Pause 404 unchanged.** A missing `FACTORY_PAUSED` still reads as not paused in wave 6, and the fake still answers 404 for it. The gate is an R3 entry condition (D-FR37).

## Contract (wave 6)

These add to the contract in [work-packets.md](work-packets.md) and the amendments in [packets-w5a.md](packets-w5a.md) and [packets-w5b.md](packets-w5b.md). Where they conflict, this file wins.

### C21. Test capability profile (FR-43, D-FR36)

```js
// factory/cimmeria/policy.mjs
export async function withCapabilities(list, fn) // runs fn with capabilities.available = list in this process; restores in finally; returns fn's value
```

- `checkCapability` reads the override when one is set, else `policy.capabilities.available`. Nothing else reads it.
- Reference-scan rule `n`: `/\bwithCapabilities\b/g` is allowed only in `factory/cimmeria/policy.mjs` and tests.

### C22. Budgets (FR-44, D-FR35)

```js
// factory/tests/cimmeria/budgets.mjs
export const BUDGET = { routeApply: { fresh: 20, conflict: 22 }, fullFlow: { fresh: 30, conflict: 32 } };
export const MEASURED = { routeApply: { fresh: { reads, writes }, conflict: { reads, writes } }, fullFlow: { fresh: { reads, writes }, conflict: { reads, writes } } };
```

- A budget test asserts `reads + writes <= BUDGET...` and `deepEqual({ reads, writes }, MEASURED...)`. The second assertion is what makes a count change visible.
- `BUDGET` values are the owner's (D-FR35, BlockedDecision); these are the coded defaults.

### C23. Physical metering (FR-45, D-FR34)

```js
// factory/cimmeria/meter.mjs
export function meter(raw, { pageSize = 100, maxPages = 50 } = {}) // -> { client, counts: { reads, writes, core, graphql } }
```

- `client.paged(path)` no longer calls `raw.paged`. It loops `page = 1..maxPages`, calling the metered `req('GET', path + sep + 'per_page=' + pageSize + '&page=' + page)` (where `sep` is `&` if `path` has `?`, else `?`), and stops at the first page shorter than `pageSize`. If page `maxPages` is still full, it throws `incomplete history: <path> exceeds <maxPages> pages`.
- `core` counts every REST request (each page, each `req`, each `upload`); `graphql` counts each `gql` call. `reads` and `writes` keep their meaning.
- The exit notice becomes `::notice::factory api command=<cmd> reads=<n> writes=<m> core=<c> graphql=<g> token=<GH_TOKEN|GITHUB_TOKEN|none>`. It names the variable the token came from, never its value.
- Fake GitHub: a list GET whose query has `per_page` and `page` returns that slice; without them it returns the whole list, as before. `state.rateLimitOnPage: <n>` makes any GET whose query has `page=<n>` throw `GET <path> -> 403: API rate limit exceeded`.

### C24. Ownership verdict and run gate (FR-46, D-FR31; A1)

```js
// factory/cimmeria/ownership.mjs (Cimmeria-owned)
export function ownershipVerdict(comments, subject, policy, agent, at = now())
// -> null | { reason: 'deferred: …', completed?: true, by?: <comment id>, supersede?: true }

// factory/cimmeria/run-gate.mjs (Cimmeria-owned)
export async function runGate({ offline, gh, subject, agent, policy }) // -> null | { reason, rejected? }
```

`ownershipVerdict` checks, in order (the first failure wins):

1. `subject.claim.id` is not a positive integer: `deferred: no execution claim`.
2. No claim by `policy.botLogin` for the generation and agent has that id: `deferred: claim <id> not found`.
3. Any claim for the generation is `completed`: `{ reason: 'deferred: generation <gen> already completed', completed: true, by: <that claim's id> }`.
4. The own claim's state is not `claimed` or `recovering`: `deferred: claim <id> is <state>`.
5. The own claim's `input` differs from `subject.approval.inputHash`, or its `attempt` from `subject.claim.attempt ?? 1`: `deferred: claim <id> does not match this run`.
6. The own claim's `exp` is at or before `at`: `deferred: claim <id> expired`.
7. `deriveState(claims, { at }).owner` is not the own id: `{ reason: 'deferred: claim <id> lost to <owner or none>', supersede: <own state is claimed> }`.

It applies only when `policy.mode === 'triage'` and `subject.type === 'issue'`. Shadow (synthetic id 0), off and pilot are untouched; pilot ownership is an R4 entry condition.

`runGate` replaces `run.mjs` lines 306-342:

- `offline` and `policy.mode !== 'off'`: `{ reason: 'deferred: offline run refused in <mode> mode' }` (A1).
- Triage with an issue subject: the comments are read once (`gh.paged`). A rate limit gives `deferred: API budget exhausted`; any other error, `incomplete history` included, gives `deferred: claim unreadable: <message>`. Then `ownershipVerdict`, where `supersede` PATCHes the own claim to `supersedeBody` (best effort, as today). A claim-less wake is refused before any read.
- Then, in shadow, triage and pilot with an issue subject, `preModelCheck` exactly as today. A rejection gives `{ reason: 'deferred: <CODE> <reason>', rejected: <CODE> }`; a rate limit gives `deferred: API budget exhausted`; any other error gives `{ reason: 'deferred: PAUSED pre-model check failed: <message>', rejected: 'PAUSED' }`.

### C25. Ownership at publication (FR-47, D-FR31)

- `publishEffects` in triage, for an issue subject, reads the comments once, first, before the withheld PATCH, and runs `ownershipVerdict`. A verdict returns `{ deferred: <reason>, kept: [], rejected: [], dropped: [], withheld: false, sent: [] }` with 0 writes. This holds for every caller: plans, the withheld PATCH and stop notices (`claim: false` too).
- `converge` gains the option `comments` (a list). When it is given, converge skips its own comments GET. `publishEffects` passes the list it read.
- On the ambiguous retry, `publishEffects` re-reads the comments and runs `ownershipVerdict` again. A `completed` verdict whose `by` is the subject's own claim means the ambiguous write was the completion: return as published, with 0 more writes. Any other verdict returns `{ deferred, sent }`.
- `apply` with `out.deferred`: `setOutput('disposition', 'deferred')`; `mergeRunJson(outDir, { disposition: 'deferred', deferred_reason })`; a summary line; exit 0.

### C26. Approval evidence (FR-48, D-FR30)

```js
// factory/cimmeria/approval.mjs
export function approvalEvidence({ event, payload, claims, policy }) // -> { inputHash, source: 'claim' | 'labeled' | 'opened' } | null
```

- In order: (1) the first entry of `claims` (already for this generation and agent, lowest id first, any state) whose `input` is 16 lowercase hex; (2) `event === 'issues'`, `payload.action === 'labeled'` and `payload.label.name === policy.optInLabel`: `inputHash(payload.issue.body)`; (3) `payload.action === 'opened'` and the payload issue's labels include `policy.optInLabel`: `inputHash(payload.issue.body)`; otherwise null.
- `admit`, after `approvalRecord` (line 172), replaces the recovery-only input check (lines 173-176): null gives `UNAUTHORIZED_APPROVAL` `approval-time input not established; re-apply the opt-in label`; a different hash gives `STALE_APPROVAL` `issue changed since approval`. The `changes.body` rule (line 157) stays where it is.

### C27. Deferred stops and notice identity (FR-49, D-FR33)

- `apply`, stop branch: when `stop.json` `reason` starts with `deferred:`, return before `ghClient()`: `mergeRunJson(outDir, { disposition: 'deferred', stop_reason })`, `setOutput('disposition', 'deferred')`, a summary line, 0 requests.
- A non-deferred stop's comment effects are tagged `notice: true` in `apply.mjs`. `converge` keys a notice with `op: 'notice'` in `effectKey`, so its marker never equals a result comment's marker.

### C28. Terminal check and the publication record (FR-50, D-FR32)

```js
// factory/cimmeria/pipeline.mjs
export async function terminalCheck(gh, subject, policy, own, at = now()) // -> rejection | null
```

- `converge` returns `{ send, terminal, dropped }`. `terminal` is the completing claim PATCH, or null; it is no longer the last entry of `send`.
- `publishEffects` sends `send`, then calls `terminalCheck`, then sends `[terminal]`. `terminalCheck`: when `own.exp` is at or before `at`, it returns `DUPLICATE_EVENT` `execution claim expired before completion`. Otherwise it does a fresh `approvalRead` (not memoised: issue, events and permission, 3 reads) and returns `approvalVerdict(subject, policy, read, null)`. A refusal throws `PolicyRejection` with `stoppedAt: 'completion'`. The pause is read before the PATCH by the guard, as for every write.
- The ambiguous retry also calls `terminalCheck` before it re-plans.
- `executeRecording` in `apply.mjs` accumulates `sent` over every exec call. On any error it also records `publication: { sent: <landed count>, stoppedAt: e.stoppedAt ?? 'write', reason: e.rejection?.reason ?? e.message }`.

## FR-43: Test capability profile and the checkpoint tests

**Host:** windows · **Agent:** packet-coder · **Depends on:** none (base `59eead4c9`) · **Worktree:** `fr-43` · **Branch:** `factory-replacement/FR-43-capability-profile` · **Rules:** review-3 rules · **Default coded:** D-FR36

**Files:** `factory/cimmeria/policy.mjs` (C21 only), `factory/cimmeria/reference-scan.mjs` (rule `n` after rule `m`, lines 26-42, same shape as rule `l`), `factory/tests/cimmeria/reference-scan.test.mjs`, `factory/tests/checkpoint-resume-run.test.mjs` (donor-derived, batch `FR-21.json`), `factory/upstream/manifest.json` (add `"L10"` to `localChanges`), new `factory/tests/cimmeria/review3-checkpoint.test.mjs`. If `upstream.test.mjs` pins the list of local ids, update it too and say so.

1. **Tests first.** In `review3-checkpoint.test.mjs` (mirror the wake, `--out` and transcript setup of `runImplementer` in `checkpoint-resume-run.test.mjs` lines 134-153; call `cmdRun` in-process, `offline: true`, mode off, and set `process.env.CLAUDE_BIN` to a path that does not exist, restoring it in `finally`):
   - `AR3.1 the test capability profile lets cpp-implementer reach the claude spawn`: inside `withCapabilities(['windows-runner'], …)`, `cmdRun` rejects (ENOENT), there is no `stop.json`, and `run.json` has outcome `unavailable`. This proves the capability gate passed, and it runs on Windows.
   - `AR3.1 the default policy refuses cpp-implementer with zero spawns`: no override. `stop.json` reason contains `cpp-implementer needs windows-runner`, and `run.json` outcome is `stopped`, never `unavailable`.
   - `AR3.1 withCapabilities restores the default after the callback throws`: `withCapabilities(['windows-runner'], () => { throw … })` rejects, then `checkCapability('cpp-implementer')` returns `UNSUPPORTED_CAPABILITY`.

   In `reference-scan.test.mjs`, add `AR3.1 reference scan refuses withCapabilities outside tests`, in that file's existing style for rule `l`: a source outside `policy.mjs` and tests that names `withCapabilities` is reported under rule `n`. Run the tests and paste the failures.
2. **Implement** C21 and rule `n`. In `checkpoint-resume-run.test.mjs` `runImplementer`: wrap the `cmdRun` call in `withCapabilities(['windows-runner'], …)`. Keep the catch for the shim's non-result, but after it, if `stop.json` exists in the out dir, throw `new Error('run stopped: ' + reason)`. Add to `manifest.json` `localChanges`: `"L10": "tests/checkpoint-resume-run.test.mjs: runImplementer grants the test capability profile and fails on a capability stop instead of swallowing it (FR-43, D-FR36)"`. Then `node factory/upstream/sync.mjs record-local --dest factory/tests/checkpoint-resume-run.test.mjs --id L10 --why "<same text>"`, and `sync.mjs check`.
3. **Check:** the full suite. The 5 checkpoint tests stay `HOST:` skipped on Windows (no skip change). `git diff --stat` shows `policy.json` untouched.
4. **Revert proof:** make `checkCapability` ignore the override. The profile test fails (it gets `stopped`, not `unavailable`).

**Commit:** `test(factory): a test-only capability profile lets the checkpoint tests reach the model spawn (FR-43)`

## FR-44: Full-flow request counters and budget constants

**Host:** windows · **Agent:** packet-coder · **Depends on:** none (base `59eead4c9`) · **Worktree:** `fr-44` · **Branch:** `factory-replacement/FR-44-budgets` · **Rules:** review-3 rules · **Default coded:** D-FR35 (tests only; no production file changes)

**Files:** new `factory/tests/cimmeria/budgets.mjs`, new `factory/tests/cimmeria/review3-budget.test.mjs`, `factory/tests/cimmeria/review2-probes.test.mjs` (two N1 tests renamed and re-asserted), `factory/tests/cimmeria/review2-index.test.mjs` (the same two names).

1. **Measure first.** Use `session(freshState(), {})` from `review2-helpers.mjs`: `route()`, `run()`, then `apply(<the fixture result>)`. Read `s.fake.log.reads.length` and `s.fake.log.writes.length` after each step. Do the same for the conflicting-kind state that `N1 conflicting kind` uses. Paste the per-step counts. Expected at the base: fresh route 6 reads and 1 write, run 8 reads, apply 6 reads and 2 writes (route plus apply 12 and 3, full flow 20 and 3 = 23); conflicting full flow 25. If fresh differs from these numbers, return `blocked` with the counts.
2. **Write** `budgets.mjs` per C22, with `MEASURED` set to the counts you measured.
3. **Tests.** In `review3-budget.test.mjs`: `AR3.6 full flow fresh triage stays within the full-flow budget` and `AR3.6 full flow conflicting kind stays within the full-flow budget`. Each prints `N1 full-flow <flow> reads=<r> writes=<w>`, then asserts the budget and `MEASURED`. In `review2-probes.test.mjs`, rename `N1 fresh triage: route and apply stay within 15 requests` to `N1 fresh triage: route and apply stay within the fresh budget`, and `N1 conflicting kind: route and apply stay within 20 requests` to `N1 conflicting kind: route and apply stay within the conflict budget`. Replace their literal numbers with `BUDGET.routeApply.*` plus a `deepEqual` against `MEASURED.routeApply.*`. Change both names in `review2-index.test.mjs`. These tests pass at the base by design (R3-b); they are the instrument for the later packets.
4. **Check:** the full suite.
5. **Revert proof:** set `BUDGET.fullFlow.fresh` to 22. The fresh full-flow test fails at 23. Restore it.

**Commit:** `test(factory): full-flow request counters and named budget constants (FR-44)`

## FR-45: Physical request metering and complete history

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-43 (merged; `manifest.json`) · **Worktree:** `fr-45` · **Branch:** `factory-replacement/FR-45-metering` · **Rules:** review-3 rules · **Default coded:** D-FR34

**Files:** `factory/cimmeria/meter.mjs`, `factory/cimmeria/fake-github.mjs` (C23 pagination and `rateLimitOnPage`), `factory/commands/shared.mjs` (L4: `reportRequests` sums the new counts and prints the C23 notice), `factory/tests/cimmeria/meter.test.mjs`, new `factory/tests/cimmeria/review3-meter.test.mjs`, `factory/upstream/manifest.json` and `factory/upstream/batches/FR-15.json` (through `record-local` only).

1. **Tests first.** In `meter.test.mjs`, unit tests against a stub raw transport:
   - a 250-item list with `pageSize` 100 is 3 reads, 3 `core`;
   - `gql` counts `graphql` and not `core`;
   - `AR3.6 exhausted comment history refuses admission`: build `meter(fakeClient, { pageSize: 1, maxPages: 1 })` over a fake state whose issue has 2 comments; `paged` throws `incomplete history`; then `admit` with that client returns `UNAUTHORIZED_APPROVAL` `approval unreadable` (it already catches the comment read).

   In `review3-meter.test.mjs` (CLI, `startFakeServer`; the fixture issue gets 150 non-bot comments from `fixture-writer`):
   - `AR3.6 a multi-page comment list counts one read per page`: route, and the fake's read log for the comments path has 2 GETs, `page=1` and `page=2`;
   - `AR3.6 a rate limit on page 2 defers the run with 0 model calls`: `session` route, then set `state.rateLimitOnPage = 2`, then `run()`. `stop` is `deferred: API budget exhausted` and `models` is 0;
   - `AR3.6 the request notice names its counts and token source`: the apply stderr matches `/::notice::factory api command=apply reads=\d+ writes=\d+ core=\d+ graphql=\d+ token=GH_TOKEN\b/` and does not contain `fixture-sentinel-token`.

   Run them and paste the failures.
2. **Implement** C23. `lib/github.mjs` (L6) is not touched. In `shared.mjs`, `reportRequests` sums `core` and `graphql` like `reads`. Then `record-local --dest factory/commands/shared.mjs --id L4 --why "<current L4 text>; the request notice counts REST and GraphQL requests and names the token variable (FR-45)"`, and `sync.mjs check`.
3. **Check:** the full suite. `MEASURED` is unchanged (no fixture has 100 comments); `N1` and `AR3.6 full flow` tests are green. Paste the counts.
4. **Revert proof:** restore `paged: (path, ...rest) => { read(); return raw.paged(path, ...rest); }`. The multi-page test fails.

**Commit:** `fix(factory): meter every page, refuse incomplete history and report REST and GraphQL counts (FR-45)`

## FR-46: Ownership verdict and the run gate

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-45 (merged; L4 serial) · **Worktree:** `fr-46` · **Branch:** `factory-replacement/FR-46-run-gate` · **Rules:** review-3 rules · **Default coded:** D-FR31, A1

**Files:** new `factory/cimmeria/ownership.mjs`, new `factory/cimmeria/run-gate.mjs`, `factory/commands/run.mjs` (L4: lines 306-342 become one `runGate` call), new `factory/tests/cimmeria/ownership.test.mjs`, new `factory/tests/cimmeria/review3-run-gate.test.mjs`, `factory/tests/cimmeria/capabilities.test.mjs` (`runWake` gains a `mode` argument), `manifest.json` and `FR-15.json` (through `record-local`).

1. **Tests first.**
   - `ownership.test.mjs`: one test per C24 step, in order, with `FACTORY_NOW` and `claimComment`, plus `ownershipVerdict returns null for the owning claim`.
   - `review3-run-gate.test.mjs` (CLI `run`, not offline, with the spawn stub, as `session().run()` does):
     - `AR3.2 a claim-less triage run stops before the model`: a wake with `subject.claim` deleted. `stop` is `deferred: no execution claim` and `models` is 0.
     - `AR3.2 an offline run in triage mode stops before the model`: `run --offline` in triage. `stop` is `deferred: offline run refused in triage mode` and `models` is 0.
     - `AR3.6 exhausted history in the run's claim check stops deferred`: unit, `runGate` with a `gh` whose `paged` throws `incomplete history: x exceeds 50 pages`. The reason starts `deferred: claim unreadable: incomplete history`.

   Run them and paste the failures.
2. **Implement** C24. `run.mjs` keeps `stop()`, `setOutput` and `record`:

   ```js
   const gate = await runGate({ offline: a.offline === true, gh, subject: w.subject, agent, policy: loadPolicy() });
   if (gate) { if (gate.rejected) setOutput('rejected', gate.rejected); return stop(gate.reason); }
   ```

   The FR-33.3 and FR-41.2 comments move to `run-gate.mjs`. In `capabilities.test.mjs`, the two tests that expect a claude spawn (`a claude spawn error records unavailable with 0 model calls` and `a non-zero claude exit records failed with 1 model call`) pass `mode: 'off'`. Assertions are unchanged.

   Any existing test that builds a triage wake with no claim and expects a later stop gets a claim seeded with `claimComment`, never a weaker assertion. List each one in the report.

   Then `record-local --dest factory/commands/run.mjs --id L4 --why "<current L4 text>; the run gate refuses an offline run outside mode off and a claim-less or non-owning triage run before the model (FR-46)"`.
3. **Check:** the full suite. `MEASURED` is unchanged; paste the `N1` and full-flow counts. `run.mjs` gets shorter.
4. **Revert proof:** make step 1 of `ownershipVerdict` return null. The claim-less run test logs a model call and fails.

**Commit:** `fix(factory): a triage run needs its own live claim, and offline runs only in mode off (FR-46)`

## FR-47: Ownership at publication

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-46 (merged) · **Worktree:** `fr-47` · **Branch:** `factory-replacement/FR-47-publication-ownership` · **Rules:** review-3 rules · **Default coded:** D-FR31

**Files:** `factory/cimmeria/pipeline.mjs` (C25 in `publishEffects`), `factory/cimmeria/converge.mjs` (the `comments` option), `factory/commands/apply.mjs` (L4: `out.deferred` handling at the `executeRecording` call, line 328; import `setOutput` from `./shared.mjs`), new `factory/tests/cimmeria/review3-ownership.test.mjs`, `factory/tests/cimmeria/pipeline.test.mjs` and `converge.test.mjs` (only where a call shape changes), `manifest.json` and `FR-15.json` (through `record-local`).

1. **Tests first.** In `review3-ownership.test.mjs` (CLI `route` and `apply` against one fake server, `FACTORY_NOW` set per step through `s.env`):
   - `AR3.2 an apply after the claim expired writes 0`: route at `2026-01-01T00:00:00Z`, apply at `2026-01-01T02:00:00Z`. 0 writes, `disposition=deferred`, `run.json` `deferred_reason` starts `deferred: claim`.
   - `AR3.2 a claim-less triage apply writes 0`: the apply wake has no `subject.claim`. 0 writes.
   - `AR3.2 a completed generation writes 0 for a different result`: a fresh flow with a `bug` result, then apply again with `kind: 'chore'`. The second apply has 0 writes.
   - `AR3.2 takeover: B recovers after expiry and A's late apply writes 0`: route A at T0; at T0+2h, redeliver and route B, which is admitted as a recovery with a `recovering` claim. A's apply at T0+2h writes 0. B's apply publishes, and exactly one claim ends `completed`.
   - `AR3.2 a lost claim's withheld PATCH is not sent`: a result the gate refuses, with the own claim expired. 0 writes, where the base sends a withheld PATCH.
   - `AR3.2 the ambiguous retry re-reads ownership`: `ambiguousWrites` on `addLabels`, and `afterWrite` posts a completed claim by the bot for the same generation with another id. The retry sends nothing more.

   Run them and paste the failures; the base's write counts are the evidence.
2. **Implement** C25. Keep `publishEffects` one function under 500 lines in `pipeline.mjs`. The comments read goes before the gate's withheld branch. Pass `comments` to `converge`; the retry passes `comments: null` and `issue: null` and re-runs the verdict on the list it re-reads. In `apply.mjs`, after `executeRecording`:

   ```js
   if (out?.deferred) { setOutput('disposition', 'deferred'); mergeRunJson(outDir, { disposition: 'deferred', deferred_reason: out.deferred }); summary(`${agent}: publication deferred: ${out.deferred}`); return; }
   ```

   Then `record-local --dest factory/commands/apply.mjs --id L4 --why "<current L4 text>; a triage publication needs its own live claim and a completed generation writes nothing (FR-47)"`.
3. **Check:** the full suite. `MEASURED` is unchanged (the comments read moved, it was not added); paste the counts. The `review2-claim` and `N3`/`N4` tests stay green.
4. **Revert proof:** remove the verdict call in `publishEffects`. The expired-apply test sends `addLabels` and fails.

**Commit:** `fix(factory): every triage publication write needs the publisher's own live claim (FR-47)`

## FR-48: Approval evidence

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-43 (merged; `policy.mjs`) · **Worktree:** `fr-48` · **Branch:** `factory-replacement/FR-48-approval-evidence` · **Rules:** review-3 rules · **Default coded:** D-FR30

**Files:** `factory/cimmeria/approval.mjs` (`approvalEvidence`), `factory/cimmeria/policy.mjs` (C26 in `admit`; import it), new `factory/tests/cimmeria/review3-approval.test.mjs`, `factory/tests/cimmeria/approval.test.mjs`, `factory/tests/cimmeria/lifecycle.test.mjs` (the `edit-reopen` case, lines 61 and 63 only).

1. **Tests first.**
   - `approval.test.mjs`: `approvalEvidence` picks the earliest claim over the payload; uses a labeled opt-in payload; uses an opened payload carrying the label; returns null for `edited`, `reopened`, an opened payload without the label, and a labeled delivery for another label.
   - `review3-approval.test.mjs`. CLI `route` against the fake, with the live issue body changed to B2 in state and the delivery carrying B1, unless a case says otherwise. Assert `wake=[]`, 0 writes and `rejected=`:
     - `AR3.3 a late labeled delivery after a live body change wakes nothing`: no claim. `STALE_APPROVAL`.
     - `AR3.3 a late edited delivery after a live body change wakes nothing`: `changes` names only `title`, no claim. `UNAUTHORIZED_APPROVAL`.
     - `AR3.3 a reopened delivery without a claim is refused until the opt-in is re-applied`: `UNAUTHORIZED_APPROVAL`, reason contains `re-apply the opt-in label`.
     - `AR3.3 an interrupted recovery is refused when the body differs from the earliest claim`: two expired claims, `input` H(B1) (lower id) and H(B2); live B2. `STALE_APPROVAL`.

     Unit cases with `admit` and a fake client:
     - `AR3.3 a title-only edit of an interrupted generation recovers with the claim's input`: one expired claim with H(live). `ok`, `subject.recover` set.
     - `AR3.3 a reordered opened delivery after a claim uses the claim's input`: expired claim H(live); payload body B0. `ok` with `recover`.
     - `AR3.3 remove and re-add uses the new labeled payload`: generation 2, a completed claim for generation 1 with another input, labeled payload body equal to live. `ok`.

   Run them and paste the failures.
2. **Implement** C26. The only allowed changes to existing tests:
   - `lifecycle.test.mjs` `edit-reopen`: `admitCode(out.runs[0])` and `admitCode(out.runs[1])` become `'UNAUTHORIZED_APPROVAL'`; wakes stay 0.
   - Any CLI test whose synthetic payload lacked the opt-in label or carried a body unlike the live one gets a payload that carries approval-time evidence. List each by name.

   Any other change to a test or fixture expectation: return `blocked`.
3. **Check:** the full suite. 0 new requests: `MEASURED` is unchanged; paste the counts. Goldens unchanged.
4. **Revert proof:** remove the evidence comparison in `admit`. The late labeled delivery test wakes triage and fails.

**Commit:** `fix(factory): an approval's input is fixed by approval-time evidence, not by a later delivery (FR-48)`

## FR-49: Deferred stops write nothing; diagnostic notices have their own identity

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-47 (merged; `apply.mjs`, `converge.mjs`) · **Worktree:** `fr-49` · **Branch:** `factory-replacement/FR-49-deferred-stops` · **Rules:** review-3 rules · **Default coded:** D-FR33

**Files:** `factory/commands/apply.mjs` (L4: the stop branch, lines 273-284), `factory/cimmeria/converge.mjs` (the notice key, line 69), new `factory/tests/cimmeria/review3-stop.test.mjs`, `manifest.json` and `FR-15.json` (through `record-local`).

1. **Tests first.** In `review3-stop.test.mjs` (`session` and `cli`; compute markers with `effectMarker(effectKey({ repo, subject, agent: 'triage', op, ordinal: 0 }))`):
   - `AR3.5 a deferred stop's apply writes 0 and records disposition deferred`: route; set `FACTORY_PAUSED=1`; run (stop `deferred: PAUSED …`); clear the variable; apply. 0 reads and 0 writes for the apply step, `disposition=deferred`, and `run.json` `stop_reason` starts `deferred:`.
   - `AR3.5 pause, stop, unpause, apply, TTL, recovery publishes one summary and one completed claim`: as above, then `FACTORY_NOW` 2 h later, redeliver, route (recovery), run, apply with the fixture result. Exactly one claim is `completed`, its body contains the result summary, and no comment says `Factory execution already published.`
   - `AR3.5 an existing notice marker does not suppress the summary`: seed a bot comment carrying the `notice` marker; route, run, apply. The completed claim carries the summary.
   - `AR3.5 a non-deferred stop notice carries the notice key`: a valid claim; `stop.json` `{ "reason": "model run failed" }`. Apply posts one comment with the `notice` marker, not the `comment` marker.
   - `AR3.5 a claim-less non-deferred stop in triage writes 0`: the same with no `subject.claim`. 0 writes (FR-47's verdict).

   Run them and paste the failures.
2. **Implement** C27. In the stop branch, read `stop.json` first; a `deferred:` reason returns as C27 says, before `ghClient()`. Otherwise tag each kept comment effect `{ ...e, notice: true }`. In `converge.mjs`, `op: effect.notice ? 'notice' : 'comment'` in the key; the ordinal counter is unchanged. `effects.mjs` is not touched. Then `record-local --dest factory/commands/apply.mjs --id L4 --why "<current L4 text>; a deferred stop publishes nothing and a stop notice has its own effect key (FR-49)"`.
3. **Check:** the full suite; `MEASURED` is unchanged; paste the counts.
4. **Revert proof:** remove the `deferred:` early return. The deferred-stop test sees a comment POST and fails.

**Commit:** `fix(factory): deferred stops publish nothing and stop notices cannot hide a result (FR-49)`

## FR-50: Terminal consistency check before completion

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-49 and FR-44 (merged) · **Worktree:** `fr-50` · **Branch:** `factory-replacement/FR-50-terminal-check` · **Rules:** review-3 rules · **Default coded:** D-FR32

**Files:** `factory/cimmeria/pipeline.mjs` (`terminalCheck`, the send split, the retry), `factory/cimmeria/converge.mjs` (return `terminal`), `factory/commands/apply.mjs` (L4: `executeRecording` per C28), `factory/tests/cimmeria/budgets.mjs` (`MEASURED`: +3 apply reads on every flow that completes), `factory/tests/cimmeria/review2-probes.test.mjs` and `review2-index.test.mjs` (one rename), new `factory/tests/cimmeria/review3-terminal.test.mjs`, `converge.test.mjs` (the return shape), `manifest.json` and `FR-15.json` (through `record-local`).

1. **Tests first.** In `review3-terminal.test.mjs` (CLI apply; the fake's `afterWrite` applies a mutation after the `addLabels` write):
   - `AR3.4 an issue closed after the label write gets no completion PATCH`: mutation `state closed`. No PATCH of the claim; apply exits 1 with `rejected=STALE_APPROVAL`; `run.json` `publication` is `{ sent: 1, stoppedAt: 'completion', reason: 'issue is closed' }`.
   - `AR3.4 opt-out between writes: no completion PATCH`: mutation `unlabel` the opt-in label.
   - `AR3.4 demotion between writes: no completion PATCH`: mutation `permission` to `read`.
   - `AR3.4 pause between writes: no completion PATCH`: the guard's pause read already refuses this at the base; keep it as a regression test (R3-b).
   - `AR3.4 takeover between writes: terminalCheck refuses an expired own claim`: unit, `terminalCheck` with `at` 1 ms after `own.exp`. `DUPLICATE_EVENT`, 0 reads.
   - `AR3.4 the ambiguous retry re-reads the approval`: `ambiguousWrites` on `addLabels` plus the close mutation. No completion PATCH.

   Rename `N1 one apply reads the approval once and the pause variable before every write` to `N1 one apply reads the approval at the start and before completion, and the pause variable before every write`. Its `issueReads` becomes 2; change the name in `review2-index.test.mjs` too. Run; paste the failures.
2. **Implement** C28. Then `record-local --dest factory/commands/apply.mjs --id L4 --why "<current L4 text>; publication records partial progress when the completion check refuses (FR-50)"`.
3. **Measure and update** `MEASURED`. Expected: fresh route plus apply goes from 12 to 15 reads with 3 writes (18); the fresh full flow is 26; conflict goes up by 3. Every value must stay within `BUDGET`; if one does not, return `blocked` with the counts. Paste before and after.
4. **Check:** the full suite. Goldens unchanged: the trace path also goes through `publishEffects`, so if a golden's `reads` changes, return `blocked` with the diff.
5. **Revert proof:** skip the `terminalCheck` call. The mid-close test sees the completion PATCH and fails.

**Commit:** `fix(factory): re-check approval and the claim lease before the completing write (FR-50)`

## FR-51: Two-host sign-off and the review-3 index

**Host:** both · **Agent:** packet-coder · **Depends on:** the campaign review of wave 6 returned `ship` · **Worktree:** `fr-51` · **Branch:** `factory-replacement/FR-51-signoff` · **Rules:** review-3 rules (rule 1 applies to the Windows leg) · **Entry:** `ops` has installed Node 22.22.0 in WSL Ubuntu. Without it, the Linux leg is not run; see step 3.

**Files:** new `factory/tests/cimmeria/review3-index.test.mjs`, `docs/analysis/factory-replacement/worknotes/signoff.md` (CRLF).

The Linux leg runs inside WSL from the same PowerShell session, as `wsl.exe -d Ubuntu -- bash -lc '<bash command>'`. It uses a Linux-native shallow clone, never the `/mnt/c` worktree itself (drvfs breaks `chmod` and shebangs, and the worktree's `.git` file holds a Windows path).

1. **Index test.** `review3-index.test.mjs` lists every `AR3.*` test name in [packets-w6.md](packets-w6.md) and asserts each appears exactly once across `factory/tests/cimmeria/review3-*.test.mjs`, `meter.test.mjs`, `reference-scan.test.mjs` and `ownership.test.mjs`. Mirror `review2-index.test.mjs`. Commit it first: `test(factory): the review-3 test index (FR-51)`. That commit's SHA is the **tested SHA**.
2. **Windows leg.**
   - `pwsh: Set-Location <wt>; node --version` must print `v22.22.0`.
   - `pwsh: Set-Location <wt>; npm run test:factory 2>&1 | Out-File -Encoding utf8 <wt>\.claude\reports\factory-replacement\FR-51-win.txt`.
   - Paste the totals (tests, pass, fail, skip, todo) and the skips counted by prefix (`R3:`, `Skid-only:`, `L1:`, `L4:`, `HOST:`).
3. **Linux leg.**
   - `bash: node --version` must print `v22.22.0`. If it does not, write "Linux leg not run: <reason>" in `signoff.md`, keep the five checkpoint tests' Linux proof as an R3 entry condition, and continue to step 4. Never claim a Linux result you did not get.
   - `bash: rm -rf ~/fr51 && git clone --depth 1 --branch factory-replacement/FR-51-signoff file:///mnt/c/Users/Steve/source/projects/Cimmeria ~/fr51 && cd ~/fr51 && git log -1 --format=%H`: the SHA must equal the tested SHA.
   - `bash: cd ~/fr51 && npm run test:factory > ~/fr51-linux.txt 2>&1; tail -n 12 ~/fr51-linux.txt`.
   - Copy the log out with `pwsh: wsl.exe -d Ubuntu -- bash -lc 'cat ~/fr51-linux.txt' | Out-File -Encoding utf8 <wt>\.claude\reports\factory-replacement\FR-51-linux.txt`.
   - Paste the totals and the skips by prefix. The 5 `checkpoint-resume-run` cases must pass on Linux (item 1); a failure there returns `blocked` with the output.
4. **Refresh `signoff.md`.** Tested SHA; Node and OS per host; totals per host; the skip registry as a table of prefix × host against the `7634c7849` sign-off (R3 48/48, Skid-only 9/9, L1 4/4, L4 13/13, HOST 18/0), with every delta named (expected: none); the `N1` and full-flow counts against `BUDGET` (D-FR35 pending); the 9 probe lines of [astra-review-3.md](worknotes/astra-review-3.md#probe-map-the-nine-failed-expectations), each with its test and result; open decisions D-FR15, D-FR21, D-FR24 (licence, owner-pending), D-FR35 and D-FR37. Convert to CRLF and lint with `npx --yes markdownlint-cli2 --no-globs <file>`.
5. **Revert proof:** not applicable (evidence). The report names the command behind every number.

**Commit:** `docs(factory): two-host sign-off for review 3 (FR-51)`

## FR-52: PR body, architecture doc and factory README

**Host:** windows · **Agent:** documentation-writer · **Depends on:** FR-51 (merged) · **Worktree:** `fr-52` · **Branch:** `factory-replacement/FR-52-docs` · **Rules:** review-3 rules; docs are CRLF and markdownlint clean (`npx --yes markdownlint-cli2 --no-globs <file>`); never hand-edit a `<!-- gen:NAME -->` block

**Files:** `docs/analysis/factory-replacement/pr-body.md`, `docs/architecture/factory.md`, `factory/README.md` (LF).

1. **`pr-body.md`.**
   - Replace `8a1b7aaa3` (line 12) and every other SHA claim with the tested SHA from FR-51's `signoff.md`.
   - Every repository link becomes an absolute URL that resolves once `ops` pushes: `https://github.com/SandboxServers/Cimmeria/blob/<tested SHA>/<path>`.
   - Remove the internal session links (lines 89-91) and any other `claude.ai` link.
   - Show D-FR24 (licence basis) as owner-pending and blocking the merge, and D-FR15 as the owner's push and PR call.
   - Summarise wave 6 in two to four bullets, with the tested-versus-untested line from `signoff.md` (Linux run or "not run").
2. **`docs/architecture/factory.md`.**
   - § Pause (line 67): state that "404 means not paused" is unchanged offline and is an R3 entry condition (D-FR37).
   - § Approval (line 84): approval evidence (D-FR30).
   - § Execution claim (line 103): the ownership verdict for run and publication, deferred stops, notices (D-FR31, D-FR33), and the consistency boundary (D-FR32). Make no atomicity claim.
   - § Request budgets (line 137): replace the D-FR29 table with route-plus-apply and full-flow rows from `budgets.mjs`, marked owner-pending (D-FR35); physical metering and incomplete history (D-FR34).
   - § What is tested (line 229): the review-3 tests by file.
   - § Activation (line 244): the R2-R5 entry conditions from [astra-review-3.md § Live activation gates](worknotes/astra-review-3.md#live-activation-gates).
3. **`factory/README.md`:** change only lines that describe offline runs, budgets or claims, to match.
4. **Check:** lint clean; every relative link in `factory.md` resolves (`Test-Path` each target); `git diff --stat` touches only the three files.

**Commit:** `docs(factory): PR body, architecture and README for review 3 (FR-52)`
