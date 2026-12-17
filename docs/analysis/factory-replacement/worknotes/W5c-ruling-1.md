# W5c ruling 1: the claim left behind by a deferred stop, and the wave fix

> **Type:** Ruling · **Audience:** orchestrator, packet-coder for the W5c fix, packet-reviewer (W5c pass 2), the FR-33.4 and FR-33.5 implementers · **Updated:** 2026-12-16
> **Inputs:** `.claude/reports/factory-replacement/wave5c-review-1.md` (fr-main `0940466336af5af61f7a14a76c5479b7956aee82`), [packets-w5b.md § Review-2 passes](../packets-w5b.md#review-2-passes-w5c-and-w5d) (C18-C20), [astra-review-2.md](astra-review-2.md) N2 and N3, [FR-41-2.md](FR-41-2.md), [FR-33-2.md](FR-33-2.md), D-FR28, D-FR29

**Verdict.** FR-41.2 and FR-33.3 ship as merged, with no production change to the claim logic. D1 is decided by the architect: option (b), the claim TTL bounds the wait, with tests that pin both sides of that bound. One W5c fix packet carries N1, those tests, the shadow pre-model check (D9 / FR-41.2 F1) and three doc edits. FR-33.4 takes D5. FR-33.5 gets a precise recovery-claim rule so that D1 stays closed after it lands. No authorization safeguard is relaxed. **No new owner decision is needed.** The length of the wait is the claim TTL, which is already D-FR29 (owner, default 60 minutes).

## D1: a claim left `claimed` after a deferred stop (FR-41.2 x FR-33.3)

**Ruling: option (b).** A deferred stop writes nothing. The stopped run's claim stays `claimed` until it expires. Until then, a redelivery gets DUPLICATE_EVENT. After expiry, the generation is Interrupted and a redelivery wakes once. An approver who wants an immediate retry re-applies the opt-in label: that starts a new generation, and the old claim does not match it. The N2 acceptance wording is corrected to say this. No code changes; the W5c fix adds regression tests that pin the behaviour.

Why the other options are refused:

| Option | Why refused |
|---|---|
| (a) PATCH the own claim to `withheld` or `superseded` on a deferred stop | In every deferred case the release write is refused or cannot be sent. A pause refuses it twice: the guard's env check (`guard.mjs` `policy.paused`) and the live check's `pauseVerdict`. A rate limit fails the request itself. A stale or demoted approval refuses it too: `approvalVerdict`'s own-claim exemption drops only the write-scope check, so `checkApproval`'s closed, generation, input, policy and approver checks still run. The release works only if it is exempted from the pause, and that trades away "a paused factory writes nothing" (C5a, FR-31, the N1 `paused publication 0 writes` budget). Refused under the brief's rule. |
| (c) `blocksAdmission` ignores a `claimed` claim whose run is known to have stopped | Admission cannot learn that a run stopped unless something is written. Reading the Actions run named by `run=` would add a read path, and `run=local` has nothing to read. The C20 owner rule in `deriveState` would also need the same signal, or the new run would lose to the stale claim. This changes C20, ties R1 to the R3 workflow layout, and adds reads. Refused. |
| Move the claim write from route to `run` (after `preModelCheck`) | It would remove D1 and D6 for pre-model stops. But it re-slices the merged FR-33.3, puts a write into `run` (the astra-review-2 budget says `run` makes "no write", part of the D-FR29 default table), changes both goldens and cli-parity, and breaks how the claim id reaches `apply` (FR-33.4 PATCHes `subject.claim.id` from the route wake). Too large for the benefit. Refused. |

Why (b) is acceptable: the wait fails safe (no second model call, no write), and it is bounded by the TTL, which the owner controls (D-FR29). It also matches the causes. A GitHub rate-limit window resets within the hour. A stale or demoted approval usually needs a new generation anyway (D-FR28), and a new generation is not blocked. A pause that lands in the seconds between route and the pre-model check is rare. Re-applying the label is a manual escape that needs no code.

**Spec text replaced** (the packet-reviewer grades against this; the W5c fix writes it into astra-review-2.md, doc edit 1 below). N2 acceptance, last sentence:

> After unpause, a redelivery wakes once. When the pause (or a rate-limit or approval stop) landed after route posted the execution claim, a redelivery is DUPLICATE_EVENT until that claim expires (claim TTL, D-FR29) and then wakes once. A re-applied opt-in label (a new generation) wakes at once. No claim release is written under a pause (W5c ruling 1).

**FR-33.5 must keep this true.** Under FR-33.5 an expired, uncompleted claim is Interrupted and admitted as a recovery. The FR-33.5 spec had `apply` PATCH the old claim to `recovering`. That leaves open which claim `run`'s ownership check tests: an expired claim never owns, so the recovery run would stop as lost. It could also leave two live claims. The rule now in packets-w5b.md § FR-33.5: route posts a **new** claim with `state=recovering` and `attempt` = the generation's highest attempt + 1. The expired claim is never PATCHed. `apply` makes no `recovering` PATCH. The lowest unexpired id still arbitrates between concurrent recoveries.

## Fix notes and other items

| Item | Ruling | Carried by |
|---|---|---|
| N1 (`listClaims` dead, header wrong) | Accepted. Delete `listClaims` and its doc comment (`claim.mjs` lines 48-52). Line 3 becomes exactly `// The marker, the derived state and the owner are pure; only postClaim touches GitHub (one guarded POST).` `lostClaim` takes the comment list and is pure; `postClaim` is the only export that calls `gh` once `listClaims` is gone. | W5c fix, step 1 |
| D2 (fresh triage at 15 of 15) | Accepted as a W5d constraint. FR-33.4 and FR-33.5 add 0 requests to the fresh path: `N1 fresh triage` must still print `reads=12 writes=3`, or the packet returns `blocked` with its counts. Do not reuse admission's pause read for the claim write (FR-41.2 F3) to make room without a new ruling. That reuse is contract-legal under C18, but it narrows the pause check on one write. The 15 limit itself is not tightened (FR-33.2 ruling, D2). | FR-33.4, FR-33.5 (check lines added) |
| D3 (`paged` counted as one read) | No change. Telemetry only. Already in the FR-33.2 ruling's FR-39 follow-up. | FR-39 |
| D4 (`approvalRecord(issue, 'triage')` hard-coded; non-triage scope empty) | No change in R1: pilot is off and cannot be enabled. This stays the R4 entry condition from the FR-34 ruling's follow-up. | R4 ledger |
| D5 (own claim decided twice) | Consolidate in FR-33.4. That packet makes the claim PATCH carry the published triage text, so the exemption matters there. `claim.mjs` exports one predicate, and both `guard.mjs` and `pipeline.mjs` call it. Spec in packets-w5b.md § FR-33.4, step 2b. | FR-33.4 |
| D6 (claim orphaned when `cmdRoute` drops the wake) | Accepted, no change. Bounded by the TTL, the same as D1. The drops (`hop === null` halt, `gateViolation`) are deterministic, so a redelivery inside the TTL would be dropped again anyway: the orphan blocks nothing that would have run. Pilot posts no claim. | - |
| D7 (loser's `superseded` PATCH refused under pause or stale approval) | Accepted, no change. The lowest id owns. If the owner also stopped, both claims expire with the TTL. | - |
| D8 | No action. | - |
| D9 (FR-41.2 F1: no pre-model check in shadow) | Ruled now, in the W5c fix. Shadow runs the model, so after a pause the model still runs (and costs money) until the next admission. Add `shadow` to the `run.mjs` pre-model guard. The claim ownership check stays triage-only: a shadow claim has id 0. FR-41.2 F2 (an end-to-end pilot test) stays a follow-up. | W5c fix, step 4 |

## The W5c fix packet

**Host:** windows · **Agent:** packet-coder · **Worktree:** `fr-w5c-fix` (new, at fr-main `0940466336af5af61f7a14a76c5479b7956aee82`) · **Branch:** `factory-replacement/w5c-wave-fix` · **Size:** about 35k working tokens · **Merges:** no-ff into `factory-replacement/fr-main`, then W5c wave review pass 2 over the fix range, then W5d.

**Rules (inlined; packet-coder skips CLAUDE.md):**

1. PowerShell only. Run each command as `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-w5c-fix; <cmd>`, in the foreground.
2. No cargo and no build lane. Node runs directly. The suite is `npm run test:factory`; a single file is `node --test --import ./factory/tests/setup.mjs <file>`.
3. Edit only the files listed below. Files under `factory/**` are LF; files under `docs/**` are CRLF (check that there is no bare LF after each doc edit).
4. Files stay under 500 lines. Paste `(Get-Content <f>).Count` for every file you touch.
5. No network and fixture logins only. Restore every env change in `finally`. `pilot.enabled` stays false. No new policy code (CODES stays 18), no seam, no mode bypass. Deferred stops go through `stop()` with a `deferred:` reason.
6. Run each test-first step and paste the failures (or, for a guard test, the pass) before you change production code.
7. Use an explicit `git add` per file and one new commit. Never amend, stash, push or run `git worktree prune`.
8. Paste every `N1 <flow> reads= writes=` line. They must equal the review's numbers: fresh triage 12+3, conflicting kind 13+4, completed replay 0 writes, unrelated label 0+0, paused publication 0 writes.

**Files:** `factory/cimmeria/claim.mjs`, `factory/commands/run.mjs` (L4), `factory/upstream/batches/FR-15.json` (through `record-local` only), new `factory/tests/cimmeria/review2-helpers.mjs`, `factory/tests/cimmeria/review2-probes.test.mjs`, new `factory/tests/cimmeria/review2-claim.test.mjs`, `docs/analysis/factory-replacement/worknotes/astra-review-2.md`, `docs/analysis/factory-replacement/packets-w5b.md` (the FR-35 bullets only).

**Steps:**

1. **N1.** In `claim.mjs`, delete lines 48-52 (`listClaims` and its doc comment) and replace line 3 with the exact text in the table above. Check: searching `factory/` for `listClaims` finds nothing.
2. **Move the shared test helpers (no behaviour change).** `review2-probes.test.mjs` is 421 lines, and the new tests would push it past 500. Move these out of it, unchanged, into the new `review2-helpers.mjs`, exported: `ROOT`, `FIX`, `BOT`, `fixture`, `load`, `applyStep`, `freshState`, `cli`, `flow`, `isClaudeLine`, `session`, `claimComment`, `FUTURE`, `PAST` and `generationId`. Move their imports with them. `review2-probes.test.mjs` imports them back, and every test name and body stays the same. The `.mjs` name without `.test` keeps the module out of the `factory/tests/**/*.test.mjs` glob. Then make two helper changes:
   - `cli(url, dir, args, exitOk = [0], { stub = false, env: extra = {} } = {})` applies `Object.assign(env, extra)` after the stub block.
   - `session(state, env = {})` stores `s.env = env` and passes `{ env: s.env }` from `route` and `apply` and `{ stub: true, env: s.env }` from `run`. A test changes `s.env` between calls.

   Run the suite: still 1665 tests, 1573 pass, 92 skip, 0 fail.
3. **Tests first, in the new `review2-claim.test.mjs`** (exact names; each appears once in the repo). Every call in tests a-c runs with `s.env = { FACTORY_NOW: <time> }`, `run` included, because the ownership check reads the clock. Use T0 = `2026-12-16T10:00:00.000Z`. A shared setup, `pausedAfterClaim()`, does the following: session over `freshState()` with `FACTORY_NOW` = T0; route (assert 1 wake and 1 claim comment); set `variables.FACTORY_PAUSED = '1'`; record the write count; run; assert 0 model calls, a stop matching `/^deferred: PAUSED/`, **no write from the run** (the write count is unchanged), and the claim's parsed `state` still `claimed`; then delete the variable.
   - a. `N2 pause after the claim: redelivery is a duplicate until the claim expires`: after `pausedAfterClaim()`, route again at `2026-12-16T10:59:00.000Z`. Assert `rejected=DUPLICATE_EVENT`, `wake=[]` and 0 new writes.
   - b. `N2 pause after the claim: after the claim TTL a redelivery wakes once and reaches the model once`: after `pausedAfterClaim()`, route again at `2026-12-16T11:01:00.000Z`. Assert 1 wake and exactly one new claim comment for the generation; assert its state only through the `LIVE` meaning (`claimed` or `recovering`), so FR-33.5's recovering claim keeps this test green. Then run at the same time: exactly 1 model call in the stub log, and no `stop.json` reason starting `deferred: claim`.
   - c. `N2 pause after the claim: a re-applied opt-in label wakes at once`: after `pausedAfterClaim()`, push onto `s.fake.state.issues['12'].events`, in order, `{ id: 990001, event: 'unlabeled', label: { name: <policy opt-in label> }, actor: { login: 'fixture-maintainer' }, created_at: '2026-12-16T10:04:00.000Z' }` and the same object with `id: 990002` and `event: 'labeled'`. Do not use `applyMutation` (it pushes events with no `id`). Route at `2026-12-16T10:05:00.000Z`. Assert 1 wake, the wake's `subject.generation.id` equal to `990002`, and the first claim still `claimed` and untouched.
   - d. `N2 shadow: pause after route stops the run before the model`: session with `s.env = { FACTORY_MODE: 'shadow' }`; route (1 wake, claim id 0); set the variable; run. Assert 0 model calls, a stop matching `/^deferred: PAUSED/` and `rejected=PAUSED`.

   Run the file and paste the result. Tests a-c pass at the base: they are guards, and the revert proofs show they are sensitive. Test d fails at the base (the model is called).
4. **D9.** In `run.mjs`, the guard of the FR-41.2 pre-model check, `['triage', 'pilot'].includes(loadPolicy().mode)`, becomes `['shadow', 'triage', 'pilot'].includes(loadPolicy().mode)`. Add `Shadow runs the model too, so it is rechecked as well.` to the comment above it. Change nothing else. Test d now passes. Then record L4, passing the full text (the FR-30 rule: append, never replace):

   ```powershell
   node factory/upstream/sync.mjs record-local --dest factory/commands/run.mjs --id L4 --why "the model process gets no GitHub token (FR-42); missing capabilities stop a run before any spawn, a route-skipped verify needs none, and a claude spawn error is unavailable (FR-40); pause and approval rechecked before the model (FR-41.2); a run proceeds only while it owns the claim (FR-33.3); the pre-model check runs in shadow too (W5c ruling 1)"
   node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219
   ```

   The check must print `upstream manifest: ok`. If the current `localWhy.L4` for `factory/commands/run.mjs` in `factory/upstream/batches/FR-15.json` is not the text quoted before `; the pre-model check`, stop and return `blocked` with the text you found.
5. **Doc edits (CRLF).**
   - 1. In `worknotes/astra-review-2.md`, row N2, Acceptance column: replace `After unpause, a redelivery wakes once |` with the replaced text from § D1 above, followed by ` |`. In the same row's test column, replace `` `N2 unpause and redelivery wakes once`; plus `` with `` `N2 unpause and redelivery wakes once`; `N2 pause after the claim: redelivery is a duplicate until the claim expires`; `N2 pause after the claim: after the claim TTL a redelivery wakes once and reaches the model once`; `N2 pause after the claim: a re-applied opt-in label wakes at once`; `N2 shadow: pause after route stops the run before the model`; plus ``.
   - 2. In the same file, § Design rulings, **Recovery (FR-33.5)**: replace `recovery PATCHes the claim to `recovering` with `attempt+1`, then publishes the preserved result.` with `recovery posts a new claim with `state=recovering` and `attempt` one above the generation's highest, then publishes the preserved result; the expired claim is never PATCHed, so the lowest unexpired id still arbitrates (W5c ruling 1).`
   - 3. In `packets-w5b.md` § FR-35, the "Todo count 0" bullet: replace `across `review-probes.test.mjs` and `review2-probes.test.mjs` (the registry test reads both)` with `across `review-probes.test.mjs` and every `factory/tests/cimmeria/review2-*.test.mjs` (the registry test reads them all)`. In the "Regression index" bullet, replace `reads `review2-probes.test.mjs` and `paths.test.mjs` as text` with `reads every `factory/tests/cimmeria/review2-*.test.mjs` and `paths.test.mjs` as text`.
6. **Check.** Run `npm run test:factory`: **1669 tests, 1577 pass, 92 skip, 0 fail** (the base 1665 / 1573 / 92 plus tests a-d). Paste the skip reasons; they must match the review's (R3 48, HOST 18, L4 13, Skid-only 9, L1 4). `git diff 0940466336 -- factory/tests/fixtures/` must be empty: **no golden or fixture changes**. `cli-parity.test.mjs` is untouched and green. Then the sync check from step 4.
7. **Revert proofs** (run each, paste the failing names, restore before the next):

| Revert | Must fail |
|---|---|
| `claim.mjs` `blocksAdmission`: drop `&& Date.parse(c.exp) > at` | b; `N3 expired claim without completion is interrupted, not duplicate` |
| `claim.mjs` `deriveState`: `const owner = live[0] ?? null;` | b (the run stops `deferred: claim <new> lost to <old>`, 0 model calls) |
| `claim.mjs` `blocksAdmission`: only `c.state === 'completed'` blocks | a |
| `claim.mjs` `claimsIn`: drop `c.gen === String(generation) &&` | c |
| `run.mjs`: remove `'shadow'` from the pre-model guard | d |

8. **Commit:** `fix(factory): W5c wave fixes: pin the claim TTL bound, pre-model check in shadow, drop listClaims`. Paste `git show --stat HEAD`.

**Reviewer checklist (W5c pass 2):** no production change in `claim.mjs` beyond N1; `run.mjs` changes by one guard and one comment line; no release write anywhere on a deferred stop; the helper move is a move (no copies left behind, test names unchanged); goldens untouched; the counts and skips as in step 6; the three doc edits are CRLF.

## Absorbed by W5d (packets-w5b.md updated)

- **FR-33.4:** D5 (step 2b: one own-claim predicate), the D2 check line, and the note that a `withheld` PATCH refused by a pause is not retried (the claim expires, D1). It also gets an overflow file for its N4 tests if `review2-probes.test.mjs` would pass 500 lines.
- **FR-33.5:** the recovery-claim rule (D1 follow-through), so `apply.mjs` leaves the file list and only `run.mjs` is recorded at L4. Recovery events run with `FACTORY_NOW` past the first claim's `exp`. It also gets the D2 check line, and the W5c tests a-c stay green.
- **Worktree note for the orchestrator:** `fr-33d` (`factory-replacement/FR-33-4-publication-order`) exists at `9a02a3691`, an older ancestor of fr-main, with no commits of its own. Recreate it or move it to the fr-main tip after the W5c fix merges, before FR-33.4 starts.

## Owner decisions

None new, and nothing here is blocked. The wait after a deferred stop equals the claim TTL. If the owner wants a shorter wait, the lever is D-FR29 (`policy.json` `claim.ttlMinutes`, default 60). Mention this when D-FR29 is put to the owner.
