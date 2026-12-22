# Factory wiring: R3 follow-up packets

Type: work packets. Ledger: [README.md](README.md). Evidence: [R3 results](worknotes/r3-results.md). Earlier wave: [packets-r3.md](packets-r3.md).

The owner closed R3 on 2026-12-21 and asked for fixes to two flaws found in it:

1. The triage comment offers `needs-spec`, or promises spec-writer, although `FACTORY_MODE=triage` refuses every agent but triage.
2. A short GitHub 5xx leaves a claimed issue with no retry and no visible stop.

A third flaw, the label re-add that bypasses a live claim, was assessed and **left out** ([§ Label re-add](#label-re-add-left-out)).

**Status of this plan:** designed from the code at `5a9053dd0`. None of the new code exists or has been run. Measured there on Windows: `npm run test:factory` gave 2345 tests, 2252 pass, 0 fail, 93 skipped, in 51 s; `sync.mjs check` printed `upstream manifest: ok`.

## What goes wrong today

| # | Finding | Where |
|---|---|---|
| 1 | The `triage` case writes "spec-writer writes the design brief next" or "Add `needs-spec` if you want the factory to write one". In `triage` mode both are false. | `factory/lib/effects.mjs`, `planEffectsRaw` |
| 2 | The stop notice says "`blocker` is set. Remove it when resolved". Outside pilot, `apply` drops the label effect and posts only the comment, so the label is never set. | `factory/lib/effects.mjs`, `stopEffectsRaw`; `factory/commands/apply.mjs`, the stop path |
| 3 | The GitHub client sends each request once. A non-JSON 5xx body throws a `SyntaxError` that hides the status. | `factory/lib/github.mjs`, `req` |
| 4 | In the #2402 soak run the read in the inference job got a 503, and 38 s later the first read in `effects / apply` got one too. The claim comment still says "Factory execution claimed." | run 50909608771 |
| 5 | A 5xx at the pre-model check becomes a `deferred:` stop. `apply` publishes nothing for it and stays green, so the issue is just as silent. | `factory/cimmeria/run-gate.mjs`; `factory/commands/apply.mjs` |
| 6 | A failed approval read is reported as a `STALE_APPROVAL` rejection ("approval unreadable: ..."), and the live check keeps that failed read for the rest of the job. | `factory/cimmeria/pipeline.mjs`, `approvalVerdict`, `liveCheck` |

## Design

**Reads are retried. Writes are never re-sent by the client.**

| Call | On a 5xx or a dropped connection |
|---|---|
| `GET`, `HEAD` | Retried after 2, 8, 20, 40 and 60 s (130 s for one read), with at most 180 s of waiting per process |
| `POST`, `PATCH`, `PUT`, `DELETE`, and GraphQL (a `POST`) | One attempt. A 5xx on a write is ambiguous: it may have landed |
| A failed publication write | Unchanged: `publishEffects` re-plans once from live state and sends only what is missing (FR-33.5) |
| The stop note (R3F-03) | A `PATCH` of the run's own claim comment with a fixed body, so sending it twice gives the same comment |
| 403 or 429 rate limit | Not retried. It keeps its `deferred:` path |

The 180 s fits every job: the shortest limit is 5 minutes (`notice`), and `effects` has 15. The stop note waits at most another 180 s.

**The stop note keeps the claim's state and lease.** It replaces the text above the claim marker and leaves the marker as it was. The claim still expires at its TTL (D1, FR-33.5), and re-adding the opt-in label still works at once.

**What stays uncovered:**

- An outage longer than about 6 minutes in `effects` leaves only the red run.
- A 5xx in checkout, the App token step or the artifact download in `effects` happens before `apply` starts.
- A red inference job never starts `effects`.
- A claim `POST` that returns 5xx but landed leaves a claim with no run behind it.

The middle two need a job that runs after a failure. That needs `failure()` or `always()` in an `if:`, which D-SC7 bans. It is an owner call ([§ Owner calls](#owner-calls)), not part of these packets.

## Label re-add, left out

Not small and safe, so no packet:

- It is documented behaviour: "re-applying the opt-in label retries at once" ([factory.md § Malformed model result and § What the pause writes](../../architecture/factory.md)). The stop note and the new stop text both send people to it.
- It was the recovery that worked for #2402. Refusing it while an older claim is live would block recovery for up to 60 minutes.
- The harm looks small. From reading the code, not from a test: runs for one issue are serialised by the `factory-inference-issue-<n>` concurrency group, and the older run's writes fail the generation check. The cost is one extra triage run.

Recorded as D-FW69.

## Dispatch rules

- **Integration branch:** `factory-wiring/r3-followups` (worktree `r3-followups`, from `main` `5a9053dd0`). `ops` commits this plan there first.
- **Order, strictly one at a time:** R3F-01, R3F-02, R3F-03, R3F-05, then the wave review, then **one PR**. R3F-01 and R3F-02 both edit `manifest.json` and `FR-09.json`; R3F-03 imports R3F-02's module.
- **R3F-04 ships as its own small PR**, after this PR **and** IT-13b are on `main`, because IT-13b edits the same donor file and the same batch record.
- Each worktree starts from the integration tip after the previous packet has merged into it: `pwsh tools/build-lane/mk-worktree.ps1 factory-wiring/<packet>-<slug> <name>`. Root: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\`.
- `FACTORY_MODE=triage` is live, so a merge to `main` reaches the next opted-in issue.
- Before the PR, `ops` merges `origin/main` in. If `factory/upstream/**` conflicts, see [§ Overlap](#overlap-with-the-issue-template-campaign).

### Rules every packet carries

1. Edit only the files the packet names. Anything else: stop with `blocked reason=scope <file>`.
2. PowerShell only. Start each call with `Set-Location <worktree>;`. Run checks in the foreground. No cargo is needed.
3. `factory/**` files are LF and `docs/**` files are CRLF. Soft cap 500 lines, hard cap 700. `lib/effects.mjs` is at 657: add at most 3 lines to it.
4. **Donor files** (`factory/lib/**`, and `factory/commands/*.mjs` except `trace.mjs`) need a parity record after the last edit: add the new id to `localChanges` in `factory/upstream/manifest.json`, run the packet's `record-local` command, then `node factory/upstream/sync.mjs check`. It must print `upstream manifest: ok`. Never hand-edit `factory/upstream/batches/*.json`. If you edit the donor file again, run `record-local` again.
5. `factory/cimmeria/**`, `factory/tests/cimmeria/**` and `factory/tests/setup.mjs` are ours and need no parity record.
6. Tests are `node:test` files under `factory/tests/cimmeria/`. Restore every env var and global in `finally`. Nothing reaches the network, and no test really sleeps.
7. The reference scan fails on: the text `client(` in a new file with no exact-count row in `factory/cimmeria/reference-allowlist.json`; the word `authorization` outside `lib/github.mjs` and tests; `FACTORY_TEST_ORIGIN` outside `origin.mjs` and tests; the claim marker text outside `claim.mjs` and tests.
8. Do not change `policy.json`, the rejection `CODES`, a workflow or a trace golden. Never run a `gh` write or change a GitHub setting, variable, label or secret.
9. `npm run test:factory` must end with 0 failures. If a test the packet does not name fails and the fix is not obvious from the packet, stop with `blocked reason=conflict <test>`.
10. Commit by explicit path, with the test that fails on revert named in the body, then the attribution lines from the brief. No push, no `git stash`, no `git worktree prune`.

## R3F-01: honest next-step text outside pilot

- **Host:** windows. **Agent:** packet-coder. **Size:** small.
- **Branch / worktree:** `factory-wiring/r3f-01-footer`, `r3f-01`.
- **Files:** `factory/cimmeria/next-steps.mjs` (new), `factory/lib/effects.mjs` (**donor**), `factory/cimmeria/trace.mjs`, `factory/upstream/manifest.json`, `factory/upstream/batches/FR-09.json` (through `record-local`), `factory/tests/cimmeria/next-steps.test.mjs` (new).

**Steps**

1. Create `factory/cimmeria/next-steps.mjs`:

   ```js
   // Next-step text for the modes that run triage only (D-FW66). The donor text names spec-writer, `needs-spec` and
   // `blocker`; outside pilot none of them does anything, so a comment must not offer them.
   import POLICY from './policy.json' with { type: 'json' };

   const TRIAGE_ONLY = new Set(['shadow', 'triage']);
   const human = (t) => `👤 **Needs you:** ${t}`;
   const triageOnly = (mode) => TRIAGE_ONLY.has(mode ?? process.env.FACTORY_MODE);

   /** triageNext: the line under a triage comment when the factory only triages, else null (the donor text applies). */
   export function triageNext(needsSpec, mode) {
     if (!triageOnly(mode)) return null;
     return needsSpec
       ? human('this issue needs a design brief, and a person writes it. The factory only triages for now, so no other agent starts.')
       : 'Nothing further from the factory: it only triages for now, so no other agent starts.';
   }

   /** stopNext: how to resume after a stop when the factory only triages, else null (the donor text applies). */
   export function stopNext(mode) {
     if (!triageOnly(mode)) return null;
     return human(`fix what stopped the run, then remove \`${POLICY.optInLabel}\` and add it again to retry.`);
   }
   ```

   It reads the mode from the env, not through `loadPolicy`: importing `policy.mjs` here could create an import cycle through `paths.mjs` and `review-round.mjs`.
2. In `factory/lib/effects.mjs`:
   - Import `triageNext` and `stopNext` from `'../cimmeria/next-steps.mjs'`.
   - In the `triage` case (not the `duplicate_of` branch), put `triageNext(out.needs_spec, ctx.mode) ?? (<the existing ternary, unchanged>)` as the second argument of `say`.
   - In `stopEffectsRaw`, put `stopNext(ctx.mode) ?? human(<the existing text, unchanged>)` inside the `nextSteps([...])` array. Keep `human(` within four lines of the `addLabels` line: `review5-halt-audit.test.mjs` scans for it.
   - Change nothing else. The `needs-spec` label is still added, and the donor strings stay for `pilot` and `off`.
3. In `factory/cimmeria/trace.mjs`, add `mode: policy.mode` to the context object of the one `planEffects(...)` call. A trace takes its mode from the fixture, not the env, and `cli-parity.test.mjs` compares comment bodies between trace and CLI.
4. In `manifest.json`, insert this line **directly after the `L11` line**, not at the end of the block (IT-13b adds `L16` at the end):

   ```json
   "L17": "lib/effects.mjs: in shadow and triage the triage footer and the stop notice take their next step from cimmeria/next-steps.mjs, so they never offer an agent or a label that mode refuses (D-FW66)",
   ```

5. Record parity: `node factory/upstream/sync.mjs record-local --dest factory/lib/effects.mjs --id L17 --why "next-step text outside pilot comes from cimmeria/next-steps.mjs (D-FW66)"`.

**Test** (`next-steps.test.mjs`; set and restore `FACTORY_MODE`; the result is `{ kind: 'bug', summary: 's', labels: [], needs_spec: <bool> }`, the context `{ hop: 1, round: 0, subject: { type: 'issue', number: 9 } }`)

- In `triage` and in `shadow`, with `needs_spec` true and false: the comment body does not match `/spec-writer|needs-spec|Automatic:/` and does match `/only triages for now/`.
- With `needs_spec` true in `triage`: the `addLabels` effect still includes `needs-spec`.
- `stopEffects('triage', { reason: 'x' }, ...)` in `triage`: the body matches `/Needs you:/` and names `factory:opt-in`, and does not contain `LABELS.blocker`.
- With the mode unset: both donor texts are unchanged (match `/spec-writer writes the design brief next/` and `LABELS.blocker`).
- `ctx.mode: 'pilot'` wins over `FACTORY_MODE=triage`: the donor text comes back.

**Revert proof:** put the donor ternary back in the `triage` case; the first test fails. Put the donor text back in `stopEffectsRaw`; the third fails. Remove `mode` from the `trace.mjs` call and run `cli-parity.test.mjs`; it should fail. If it passes, say so in the report. Restore each time.

**Commands**

```powershell
node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/next-steps.test.mjs factory/tests/cimmeria/review5-halt-audit.test.mjs factory/tests/cimmeria/cli-parity.test.mjs
npm run test:factory
node factory/upstream/sync.mjs check
```

**Commit:** `fix(factory): triage comments offer only what triage mode does (R3F-01)`

## R3F-02: retry GitHub reads on a 5xx

- **Host:** windows. **Agent:** packet-coder. **Size:** small. **Depends:** R3F-01 merged into the integration branch.
- **Branch / worktree:** `factory-wiring/r3f-02-read-retry`, `r3f-02`.
- **Files:** `factory/cimmeria/outage.mjs` (new), `factory/lib/github.mjs` (**donor**), `factory/tests/setup.mjs`, `factory/upstream/manifest.json`, `factory/upstream/batches/FR-09.json` (through `record-local`), `factory/cimmeria/reference-allowlist.json` (one row), `factory/tests/cimmeria/outage.test.mjs` (new).

**Steps**

1. Create `factory/cimmeria/outage.mjs`:

   ```js
   // GitHub outages (D-FW67): what counts as one, and the bounded retry of a read. Only GET and HEAD are retried. A
   // write is never re-sent here: a 5xx on a write is ambiguous, because GitHub may have applied it.
   import { apiOrigin } from './origin.mjs';

   const STATUSES = new Set([500, 502, 503, 504]);
   const CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT']);
   const TEXT = /-> 50[0234]\b|fetch failed|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/;
   export const READ_WAITS = Object.freeze([2, 8, 20, 40, 60]);
   export const READ_BUDGET_SECONDS = 180;

   let waiter = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });
   let spent = 0;

   /** setWaiter (tests): replaces the real sleep and zeroes the spent budget; returns the previous waiter. */
   export function setWaiter(fn) { const previous = waiter; waiter = fn; spent = 0; return previous; }

   /** waitSeconds: sleeps, except against the loopback test origin, where child-process tests must not wait. */
   export async function waitSeconds(seconds) {
     if (seconds <= 0 || apiOrigin().startsWith('http://127.0.0.1:')) return;
     await waiter(seconds);
   }

   /** isOutage: true for a 5xx or a dropped connection. A known HTTP status decides alone; a rejection is read by its reason. */
   export function isOutage(e) {
     if (Number.isInteger(e?.status)) return STATUSES.has(e.status);
     if (CODES.has(e?.cause?.code) || CODES.has(e?.code)) return true;
     return TEXT.test(`${e?.rejection?.reason ?? ''} ${e?.message ?? ''}`);
   }

   /** retryRead: runs `send`, again after each READ_WAITS step while a GET or HEAD meets an outage and the process has budget left. */
   export async function retryRead(method, send) {
     const read = ['GET', 'HEAD'].includes(String(method).toUpperCase());
     for (let attempt = 0; ; attempt++) {
       try {
         return await send();
       } catch (e) {
         const wait = READ_WAITS[attempt];
         if (!read || !isOutage(e) || wait === undefined || spent + wait > READ_BUDGET_SECONDS) throw e;
         spent += wait;
         console.error(`factory: GitHub read failed, retry ${attempt + 1} of ${READ_WAITS.length} in ${wait} s`);
         await waitSeconds(wait);
       }
     }
   }
   ```

2. In `factory/lib/github.mjs`, inside `client()`:
   - Rename the existing `async function req(method, path, body)` to `send`. Above it add `const req = (method, path, body) => retryRead(method, () => send(method, path, body));` and import `retryRead` from `'../cimmeria/outage.mjs'`. `paged`, `gql` and the returned object keep using `req`.
   - In `send`, replace the `JSON.parse` line and the `!res.ok` line with:

     ```js
     let data = null;
     let detail = text;
     try { data = text ? JSON.parse(text) : null; } catch (e) { if (res.ok) throw e; detail = 'no JSON in the error body'; }
     if (!res.ok) throw Object.assign(new Error(`${method} ${path} -> ${res.status}: ${errorText(data, detail)}`), { status: res.status });
     ```

   - Leave the redirect refusal, headers, token and origin code as they are.
3. In `factory/tests/setup.mjs`, import `setWaiter` from `'../cimmeria/outage.mjs'` and call `setWaiter(async () => {});` beside `setModelExecutor(...)`, with a one-line comment.
4. In `manifest.json`, insert **directly after the `L6` line**:

   ```json
   "L18": "lib/github.mjs: a GET that meets a 5xx or a dropped connection is retried with a bounded wait through cimmeria/outage.mjs, no write is ever re-sent, and a non-JSON error body still reports its status (D-FW67)",
   ```

5. Record parity: `node factory/upstream/sync.mjs record-local --dest factory/lib/github.mjs --id L18 --why "bounded retry of reads only, and the status of a non-JSON error (D-FW67)"`.
6. In the test, build the client in **one** helper, so the text `client(` appears an exact number of times. Add a row to `reference-allowlist.json` in the shape of the `origin.test.mjs` row, with that count and the `why` "builds the real client under test with a stubbed fetch".

**Test** (`outage.test.mjs`; stub `globalThis.fetch` with a recorder that returns `new Response(...)`; record waits through `setWaiter`; restore both, `setWaiter(async () => {})`, in `finally`; `GITHUB_API_URL` unset, token `'t'`, repo `'o/r'`)

- GET 503, 503, then 200: resolves with the 200 body, 3 fetches, waits `[2, 8]`.
- `paged`: a 503 on page 1, then a short page, returns that page's items.
- **`POST`, `PATCH`, `PUT`, `DELETE` and `gql` with a 503: exactly 1 fetch each, no wait, and the call rejects.**
- GET 503 for ever: rejects after 6 fetches with waits `[2, 8, 20, 40, 60]`. A second endless GET in the same process, without resetting the waiter, waits `[2, 8, 20]` and then rejects, because 130 + 30 + 40 is over 180.
- GET 403 and 429 whose message says "rate limit", and GET 404: 1 fetch each.
- GET 503 with an HTML body: once retries run out, the error has `status === 503`, its message contains `-> 503`, and the HTML is not in it.
- `fetch` throwing `Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } })` once, then 200: resolves.
- `isOutage` is true for `{ rejection: { reason: 'approval unreadable: GET /x -> 503: y' } }` and false for `{ rejection: { reason: 'issue lacks factory:opt-in' } }`.

**Revert proof:** make `req` call `send` directly; the first test fails. Change `if (!read || ...)` to ignore `read`; the write test fails. Restore each time.

**Commands**

```powershell
node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/outage.test.mjs factory/tests/cimmeria/origin.test.mjs factory/tests/cimmeria/reference-scan.test.mjs
npm run test:factory
node factory/upstream/sync.mjs check
```

Compare the suite's `duration_ms` with the 51 s baseline. If it grows by more than 20 s, a child process is really sleeping: find it and report it.

**Commit:** `fix(factory): retry GitHub reads through a short outage, never writes (R3F-02)`

## R3F-03: a visible stop on the claim comment

- **Host:** windows. **Agent:** packet-coder. **Size:** small. **Depends:** R3F-02 merged into the integration branch.
- **Branch / worktree:** `factory-wiring/r3f-03-stop-note`, `r3f-03`.
- **Files:** `factory/cimmeria/stop-note.mjs` (new), `factory/cimmeria/pipeline.mjs`, `factory/tests/cimmeria/stop-note.test.mjs` (new). No donor file.

**Contract**

- From R3F-02's `outage.mjs`: `isOutage(e)`, `waitSeconds(seconds)`, `setWaiter(fn)`.
- From `claim.mjs`: `claimsIn(comments, botLogin, generation, agent)` returns `{ id, ...marker fields }`; `formatClaim(fields)`; `ownClaimId(subject, policy)` is the claim id in `triage`, else null.
- The guard already lets a triage run `PATCH` its own claim comment, after the live pause and approval checks.

**Steps**

1. Create `factory/cimmeria/stop-note.mjs`:

   ```js
   // The stop note (D-FW68): when a publication fails, the run's own claim comment says so. Only the text changes: the
   // marker keeps its state and its lease, so the claim still expires at its TTL (D1, FR-33.5). The body is fixed for
   // one failure, so sending the PATCH twice gives the same comment.
   import { claimsIn, formatClaim, ownClaimId } from './claim.mjs';
   import { isOutage, waitSeconds } from './outage.mjs';

   export const NOTE_WAITS = Object.freeze([0, 60, 120]);
   const LIVE = ['claimed', 'recovering'];

   function runLink() {
     const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: id } = process.env;
     return server && repo && id ? `\n\n[Run log](${server}/${repo}/actions/runs/${id})` : '';
   }

   function noteBody(own, e, policy) {
     const because = isOutage(e) ? 'because GitHub was unavailable' : 'because of an unexpected error';
     return `**Factory run stopped** ${because}. The triage was not finished; some labels may already be set.\n\n`
       + `👤 **Needs you:** remove \`${policy.optInLabel}\` and add it again to retry.${runLink()}\n${formatClaim(own)}`;
   }

   /**
    * leaveStopNote: writes the note after failure `e`, or does nothing: for a policy refusal, outside triage, and when the
    * own claim is no longer live. Returns true when written. It never throws, so the caller's error stays the one reported.
    * `refresh` drops the live check's stored approval read, which may be the read that failed.
    */
   export async function leaveStopNote(gh, e, { subject, policy, agent, refresh = () => {} }) {
     const id = ownClaimId(subject, policy);
     if (id === null || (e?.rejection && !isOutage(e))) return false;
     for (const wait of NOTE_WAITS) {
       try {
         await waitSeconds(wait);
         refresh();
         const comments = await gh.paged(`/repos/{repo}/issues/${subject.number}/comments`);
         const own = claimsIn(comments, policy.botLogin, subject.generation?.id, agent).find((c) => c.id === id);
         if (!own || !LIVE.includes(own.state)) return false;
         await gh.req('PATCH', `/repos/{repo}/issues/comments/${id}`, { body: noteBody(own, e, policy) });
         return true;
       } catch (err) {
         console.error(`factory: stop note not written: ${String(err?.message).split('\n')[0]}`);
         if (!isOutage(err)) return false;
       }
     }
     return false;
   }
   ```

2. In `factory/cimmeria/pipeline.mjs`:
   - In `liveCheck`, before `return check;`, add `check.refresh = () => { pending = null; };` with a one-line comment: the next check reads the approval again (D-FW68).
   - Add and export:

     ```js
     /** noteStop: the stop note for a failed publication (D-FW68), with the approval read again before its PATCH. */
     export const noteStop = (gh, e, { subject, policy, agent }) => leaveStopNote(gh, e, {
       subject, policy, agent, refresh: () => operationCheck(gh, gh, subject, policy).refresh(),
     });
     ```

   - Rename the existing `export async function publishEffects(...)` to `async function publishPlan(...)`, body unchanged. Keep its doc comment on a new exported wrapper:

     ```js
     export async function publishEffects(gh, effects, options, exec = execute) {
       try {
         return await publishPlan(gh, effects, options, exec);
       } catch (e) {
         await noteStop(gh, e, { ...options, agent: options.agent ?? null });
         throw e;
       }
     }
     ```

   - The note uses `gh.req`, not `exec`, so it never appears in `run.json`'s list of failed or landed effects.

**Test** (`stop-note.test.mjs`; `createFakeGitHub` from `../../cimmeria/fake-github.mjs`; copy the shapes of `recorderOver`, `seedClaim`, `withTriageEnv` and `runApply` from `pipeline.test.mjs`; record waits with `setWaiter`, and restore `setWaiter(async () => {})`)

- `addLabels` fails twice (`failWrites` nth 1 and 2) in a `cmdApply` run: the call still rejects; the last write is a `PATCH` of the own claim; its body matches `/GitHub was unavailable/` and names `factory:opt-in`; its parsed claim is deep-equal to the claim before the run (same `state`, `at`, `exp`).
- The comments read throws `GET x -> 503: y` on its first call and works afterwards: nothing is published, the call rejects, and the note is written.
- The comments read always fails: the call rejects with the original error, waits are `[60, 120]`, and there are 0 writes.
- The approval read fails once with a 503: the run rejects and the note is still written. This is what `refresh` is for.
- A policy refusal writes no note: `FACTORY_PAUSED=1`, and an opt-in label removed after admission.
- The own claim already reads `completed`, called through `leaveStopNote`: returns false, 0 writes.
- The note's `PATCH` fails once with a 502 **after** the fake applied it: it is sent again, and the comment ends with the same body and exactly one claim marker.
- After the note, `publishEffects` with the same subject still completes the claim: the note did not end it.

**Revert proof:** remove the `noteStop` call; the first two tests fail. Make `refresh` a no-op; the approval test fails. Restore each time.

**Commands**

```powershell
node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/stop-note.test.mjs factory/tests/cimmeria/pipeline.test.mjs factory/tests/cimmeria/converge.test.mjs
npm run test:factory
node factory/upstream/sync.mjs check
```

**Commit:** `fix(factory): a failed publication says so on its claim comment (R3F-03)`

## R3F-04: a visible stop when an outage defers the run

- **Host:** windows. **Agent:** packet-coder. **Size:** small. **Depends:** the R3F PR **and IT-13b** on `main` (BlockedDependency).
- **Branch / worktree:** `factory-wiring/r3f-04-deferred-note`, `r3f-04`, from `origin/main`.
- **Files:** `factory/commands/apply.mjs` (**donor**), `factory/upstream/manifest.json`, `factory/upstream/batches/FR-15.json` (through `record-local`), `factory/tests/cimmeria/stop-note.test.mjs`, `docs/architecture/factory.md` (one sentence).

**Why:** the pre-model check turns an unreadable claim, pause or approval into a `deferred:` stop, and `apply` writes nothing for a `deferred:` stop (C27). For a pause or a removed label that is right. For an outage the issue stays claimed with no word on it. This amends C27 for outages only.

**Steps**

1. In `apply.mjs`, add `noteStop` to the existing import from `'../cimmeria/pipeline.mjs'`, and import `isOutage` from `'../cimmeria/outage.mjs'`.
2. In the `stop.reason.startsWith('deferred:')` branch, before its `mergeRunJson`:

   ```js
   // D-FW68: an outage is not a policy refusal, and nothing retries it, so the claim comment says the run stopped.
   if (!dry && isOutage({ message: stop.reason })) await noteStop(given ?? ghClient(), { message: stop.reason }, { subject: w.subject, policy: loadPolicy(), agent });
   ```

   The rest of the branch stays. The run is still `deferred` and the job still green.
3. In `manifest.json`, insert directly after the `L13` line. If `L19` is taken by then, use the next free id:

   ```json
   "L19": "commands/apply.mjs: a stop deferred by a GitHub outage leaves a note on the run's own claim comment; every other deferred stop still writes nothing (D-FW68)",
   ```

4. Record parity: `node factory/upstream/sync.mjs record-local --dest factory/commands/apply.mjs --id L19 --why "a stop deferred by a GitHub outage leaves the stop note (D-FW68)"`.
5. In `docs/architecture/factory.md`, the paragraph **What the pause, a rate limit or an approval stop writes**: add at its end "A stop deferred by a GitHub outage is the exception: it leaves the stop note on the claim comment and nothing else (D-FW68)."

**Test** (add to `stop-note.test.mjs`)

- `stop.json` with `deferred: claim unreadable: GET /x -> 503: y`: exactly one write, the claim `PATCH`; the claim state is still `claimed`; the disposition is `deferred`; the call resolves.
- `deferred: STALE_APPROVAL approval unreadable: GET /x -> 503: y`: the same.
- `deferred: API budget exhausted`, `deferred: PAUSED FACTORY_PAUSED is set` and `deferred: claim 5 expired`: 0 writes.
- An outage reason while `FACTORY_PAUSED=1`: 0 writes, because the guard refuses the note.

**Revert proof:** remove the added line; the first two tests fail. Restore.

**Commands:** the R3F-03 commands without `converge.test.mjs`.

**Commit:** `fix(factory): a run deferred by a GitHub outage says so on the issue (R3F-04)`

## R3F-05: docs

- **Host:** windows. **Agent:** packet-coder. **Size:** small. **Depends:** R3F-03 merged into the integration branch.
- **Branch / worktree:** `factory-wiring/r3f-05-docs`, `r3f-05`.
- **Files:** `docs/architecture/factory.md` (CRLF).

**Steps**

1. Module table: add rows for `next-steps.mjs` (the next-step text outside pilot, D-FW66), `outage.mjs` (what counts as a GitHub outage, and the bounded retry of reads, D-FW67) and `stop-note.mjs` (the note on the claim comment after a failed publication, D-FW68).
2. After the paragraph **What the pause, a rate limit or an approval stop writes**, add a paragraph **GitHub outages (D-FW67, D-FW68).** It says:
   - A read that meets a 5xx or a dropped connection is retried after 2, 8, 20, 40 and 60 s, with at most 180 s of waiting per process.
   - No write is re-sent by the client. A failed publication write is re-planned once from live state.
   - If publishing still fails, the run's own claim comment says so. The claim keeps its state and lease, so re-applying the opt-in label retries at once.
   - Not covered: the four cases in [§ Design](#design). Copy them.
   - Covered by offline tests only; never seen live.
3. In the origin paragraph that names local change L6, add that L18 adds the read retry.
4. The line "No workflow runs the finalize stop report, the status block, a hold or a retry": keep it, and add "The GitHub client's own read retry is separate (D-FW67)."
5. Read `lib/github.mjs`, `outage.mjs` and `stop-note.mjs` first. If the code differs from this text, write what the code does and report the difference.

**Test:** none (docs only). **Checks:** every relative link in the file resolves; `git diff --stat` shows only the lines you changed, which proves CRLF was kept; `npm run test:factory` ends with 0 failures.

**Commit:** `docs(factory): outage retry, stop note and honest triage footer (R3F-05)`

**Doc-update-map row for the PR body:** the Node factory row. `factory/README.md` (the CLI), the `factory-replacement` ledger and `pre-pr-checks.md` need no change: no command, and no change to the CI job.

## Overlap with the issue-template campaign

State read on 2026-12-21. `origin/main` is `5a9053dd0`; that campaign's wave 3 is on branches, not merged.

| Their packet | State | Shared file | Ours | What to do |
|---|---|---|---|---|
| Theirs: IT-13b | Committed on its branch (`b8acfb773`) | `factory/commands/apply.mjs`, `batches/FR-15.json` | R3F-04 | R3F-04 waits until it is on `main` |
| Theirs: IT-13b | same | `factory/upstream/manifest.json` (adds `L16` at the end) | R3F-01, 02, 04 | Different lines, by the insert positions above. Ids `L17` to `L19` are ours |
| Theirs: IT-13b | same | `factory/cimmeria/trace.mjs` (the `acceptResult` call) | R3F-01 (the `planEffects` call, about 10 lines lower) | Keep both edits |
| Theirs: IT-14b | Not started | `factory/cimmeria/pipeline.mjs` (first line of `publishEffects`), `trace.mjs` | R3F-03 | After ours lands, their line goes into `publishPlan`, not the wrapper. **Tell that session** |
| Theirs: IT-13a, IT-14a, IT-15, IT-16, IT-17, IT-23 | Mixed | none | - | None |
| PR #2412 (merged) | On `main` | none of our edits | - | None |

- IT-13b sets `needs_spec` whenever a form has gaps, so the false spec-writer promise would show more often. R3F-01 should reach `main` before it, or soon after.
- After any merge that touches a donor file, run `node factory/upstream/sync.mjs check`. If a hash is wrong, rerun that packet's `record-local` command. Never edit the hash by hand.
- Worktree `r4-plan` (branch `factory-wiring/r4-plan`) had no commits when read. It will probably edit this ledger and `RESUME.md`. **D-FW65 to D-FW69 are taken here**; its decisions start at D-FW70.

## Owner calls

None blocks a packet. The first four are architect defaults the owner may veto; the last is open.

| Call | Default |
|---|---|
| Wording of the footer and the stop text (D-FW66) | As written in R3F-01 |
| Read retry of up to 180 s per job (D-FW67) | Accept |
| The note edits the claim comment, not a new comment (D-FW68) | Accept: one comment, and no `POST` that could double |
| Re-adding the label still starts a run at once (D-FW69) | Keep |
| **Open:** add a job that comments when `effects` or `inference` dies before `apply`. It reverses D-SC7's ban on `failure()` and `always()`. | Not built. Recommended: wait and see whether it happens again |

## Seen, not in scope

- A triage result with `duplicate_of` plans a `close` and a `duplicate` label. Neither is allowed in `triage` mode and the gate is atomic, so the whole plan would be withheld and the verdict never reach the issue. Read from the code (`policy.json` `triage.ops`, `gateEffects`), not seen live. It may be the first real case of C11.
- `docs/architecture/factory.md` says the `claude` job has a 120-minute limit; `factory-inference.yml` says 45.
