# factory-replacement: wave 5a (review hardening: harness, lifecycle, entry, publication, transport, CI)

> **Type:** Reference · **Audience:** packet-coder, rust-gameserver-dev, packet-reviewer · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [rules and contract](work-packets.md), [wave 5b](packets-w5b.md), [waves 2-5c](packets-w2-w5.md), [review reconciliation](worknotes/astra-review.md)

Waves 5a, 5b and 5c fold the independent review into R1 before the campaign review. Every packet here works offline against the fake GitHub or a loopback server; nothing is pushed and no workflow runs. The reconciliation table, and which finding each packet answers, is [worknotes/astra-review.md](worknotes/astra-review.md).

## Wave 5a (6 packets)

**Base:** `fr-main` after FR-22 merges. **Merge order:** FR-28, FR-32 and FR-38 in parallel (merge in that order), then FR-29, then FR-30, then FR-31. Each merges no-ff into `fr-main`; the campaign still ships as one PR from `fr-main` (D-FR13), and nothing is pushed (D-FR15). One wave review of the W5a diff follows FR-31.

## W5 rules (every W5a, W5b and W5c packet; the packet carries these, CLAUDE.md is not read)

1. **Host: windows.** PowerShell only, never Bash. Run each command in the foreground as `Set-Location <wt>; <command>`. Use absolute paths in every `[IO.File]` call.
2. **Worktree start.** `ops` creates the worktree from `origin/main`; your first command is `Set-Location <wt>; git merge --ff-only <fr-main tip from the brief>`. If that fails, return `blocked`.
3. **No cargo.** Python runs only as `Set-Location <wt>; pwsh tools/build-lane/lane.ps1 python ...`. Node runs directly: `npm run test:factory`, or one file with `node --test --import ./factory/tests/setup.mjs <file>`.
4. **Git.** Edit only the files the packet lists. `git add <explicit paths>`, one commit with the given subject and the brief's attribution lines. Never `git stash`, push, `git worktree prune`, switch branches or amend.
5. **Line endings.** `factory/**` and `.github/**` are LF. `docs/**/*.md` is CRLF: after writing one run `$p='<abs>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`. Other files keep their endings (`git ls-files --eol <file>`).
6. **Size caps.** A file you write is at most 500 lines (soft) and 700 (hard). If a listed file would pass 500, split along a seam and say so in the report.
7. **No secrets, no network.** No token, real login, IP or account name in any file. Tests reach no network: `setup.mjs` traps `fetch`; a test that needs HTTP starts its own server on `127.0.0.1` and closes it in `finally`. Use the placeholder logins `fixture-maintainer`, `fixture-writer`, `fixture-outsider` and `cimmeria-factory[bot]`.
8. **Donor-derived files** (anything not `cimmeriaOwned` in `factory/upstream/manifest.json`) change only through `node factory/upstream/sync.mjs`. After a hand edit run `record-local --dest <file> --id <L-id> --why "<text>"`. A skip is a T4 entry in the owning `factory/upstream/batches/FR-NN.json` followed by `sync.mjs import --donor <donor> --batch FR-NN`. `node factory/upstream/sync.mjs check` must be clean before the commit. Local ids: L1 `config.mjs`, L4 `factory/commands/*` and `cli.mjs`, L6 `lib/github.mjs`, L7 `lib/ready.mjs`.
9. **Tests first.** (a) Write the test, or delete its `todo` option in `review-probes.test.mjs`; (b) run it and paste the failing output into the report; (c) implement; (d) run the file and `npm run test:factory`, paste the totals (tests, pass, fail, skip, todo); (e) commit. Give the revert proof the packet names, run by you.
10. **Goldens.** Regenerate a golden only where the packet names the expected change, with `node factory/cli.mjs trace --fixture <f> --out <golden>`. Paste `git diff` of every golden. Any other difference: `git checkout -- <golden>` and return `blocked`. Never edit a golden by hand.
11. **Skips.** Add a skip only where the packet says, with the packet's exact reason prefix (`L1:`, `L4:`, `R3:`, `Skid-only:`, `HOST:`). Report every skip you add or remove by name.
12. **Owner decisions.** D-FR21..D-FR26 are open. Code the default each packet states; never widen it. Never push, open a PR, change a GitHub setting or run a workflow.
13. **Report** at `<wt>\.claude\reports\factory-replacement\FR-NN-<role>.md`; return exactly one line `FR-NN <done|blocked|failed> <sha|-> <report-path>`.

## Contract amendments (W5)

These amend the contract in [work-packets.md](work-packets.md). Where they conflict, this file wins.

### C4a. Policy (FR-29, FR-30, FR-34, FR-36, FR-40)

- `CODES` gains `DUPLICATE_EVENT` (FR-29) and `UNSUPPORTED_CAPABILITY` (FR-40): 18 codes.
- The `Policy` object gains `commands` (FR-30), `trustedOrigins` (FR-32), `vocabulary` (FR-34), `paths` (FR-36) and `capabilities` (FR-40).
- `loadPolicy`: `botLogin` null forces `mode: 'off'` with `offReason: 'FACTORY_BOT_LOGIN is not set'` (FR-30). A missing login enables nothing.
- `admit` (FR-29) reads the **live** issue, not the payload, for labels, body and title; replaces steps 6-8 with § C9; adds step 7b DUPLICATE_EVENT; `subject` becomes `{ type: 'issue', number, generation }`. With `gh` null (`--offline`) it still rejects UNAUTHORIZED_APPROVAL (FR-22 r2 D2).
- `gateEffects` (FR-34) is **atomic** in triage and pilot: one rejection withholds every effect (`kept: []`, `withheld: true`). Converged or duplicate effects are `dropped`, not rejections.
- `enforceEntry` (FR-30) follows § C12.

### C5a. Guard and the client seam (FR-30, FR-31, FR-32, FR-34)

- `setClientFactory` is replaced by `setTransportFactory(fn)`. `fn()` returns a raw client (`{ repo, req, paged, upload, gql }`). `ghClient()` always runs `loadPolicy()`, throws MODE_OFF in mode off before `fn` or `client()` runs, and returns `guard(fn ? fn() : client(), policy, { subject, onWrite, live })`. No code path returns an unguarded client.
- `guard` refuses every write in triage and pilot when `policy.paused` (PAUSED), before `live` runs.
- `guard` option `live: async ({ op, method, path, body }) => rejection | null` runs before each forwarded write in triage and pilot; a rejection throws `PolicyRejection` and the write is not sent (FR-31).
- `guard` validates `removeLabel` names against `vocabulary.owned` (FR-34).

### C6a. Fake GitHub (FR-28)

- Issue `events[]` get defaults `id` (index + 1) and `created_at` (`2026-01-01T00:00:SSZ`, SS = index). Comments may carry `created_at` and `user.type`.
- `GET /repos/{repo}/actions/variables/{name}` serves `state.variables[name]` as `{ name, value }`; a missing name throws `GET <path> -> 404: Not Found`; `state.variablesError: true` throws `GET <path> -> 500: fixture failure`.
- `state.failWrites: [{ op, nth }]`: the `nth` (1-based) write of `op` throws `<METHOD> <path> -> 502: fixture failure` and changes nothing.
- Each logged write gains `effective`: `addLabels` true if any label was absent; `removeLabel` true if it was present; any other op true. Writes are stamped `2026-01-01T01:00:SSZ` (SS = write ordinal), after every event.
- `export function applyMutation(state, m)`, with `m` one of `{ op: 'label', issue, name, actor, history = true }` (adds the label and, if `history`, a `labeled` event), `{ op: 'unlabel', issue, name, actor }` (removes it, adds an `unlabeled` event), `{ op: 'variable', name, value }` (`value: null` deletes), `{ op: 'body', issue, body }`, `{ op: 'comment', issue, login, type, body }`.

### C7a. Trace (FR-28, FR-31)

- A fixture may give `events: [{ name, payload, result?, before?, mutate?, replayApply? }]` instead of `event`. Each event runs the whole pipeline on the **same** fake state: `before` mutations apply before `admit`; `mutate` applies after the route step and before publication; `replayApply: true` re-runs plan, gate and publish for that event's wake and result once more, recorded as a `replay` step.
- Multi-event output: `{ fixture, mode, donorSha, runs: [{ event, steps, summary }], summary }`. Single-event output keeps its shape.
- `summary` gains `attempted` (non-GET calls that reached the guard, counted by a wrapper in `trace.mjs`), `forwarded` (writes the fake received) and `effective` (forwarded writes with `effective: true`).
- From FR-31, the trace publishes through `publishEffects` (§ C10), the same function `cmdApply` uses.

### C9. Approval lifecycle (`factory/cimmeria/lifecycle.mjs`, FR-29; semantics are D-FR25 defaults)

```js
export async function approvalState(gh, number, policy) // -> { issue, labelPresent, generation: { id, createdAt, actor } | null }
export function routeInput({ event, payload }, state, policy) // -> { event, payload } for the donor route()
```

- **Generation:** the latest `labeled` event for `optInLabel` with no later `unlabeled` event for it. Removing then re-adding the label starts a new generation.
- **Admission (replaces C4 steps 6-8):** 6 NOT_OPTED_IN if the live issue lacks the label (payload labels are ignored). 7 UNAUTHORIZED_APPROVAL "approval not yet visible" if `generation` is null (missing or delayed history); else the generation's `actor` (never the event sender) must hold an `approverRoles` role. 7b DUPLICATE_EVENT if a comment by `botLogin` carrying `<!-- cimmeria-factory:hop=` and `agent=triage` was created at or after `generation.createdAt` (this generation is already triaged). 8 STALE_APPROVAL for `issues.edited` with `changes.body`.
- **Normalisation:** an admitted `issues.labeled` whose label is `optInLabel` is handed to `route()` as `issues.opened` with the live issue, so exactly one triage wake follows. Any other `labeled` event passes through unchanged (the route gate then decides). `issues.reopened` and `issues.edited` without a body change reach the route unchanged and wake nothing.
- An earlier delivery can never revive a revoked approval: every check reads live state, so a delayed `labeled` event after an `unlabeled` gives NOT_OPTED_IN.

### C10. Publication pipeline (`factory/cimmeria/pipeline.mjs`, FR-31; extended by FR-33 and FR-34)

```js
export async function publishEffects(gh, effects, { subject, policy, existingTexts = [] }, exec = execute)
// -> { kept, rejected, dropped, withheld, sent }
export function liveCheck(gh, subject, policy) // -> async ({ op }) => rejection | null, the guard's `live` hook
```

- `publishEffects` runs `gateEffects`, then (FR-33) convergence, then `exec(gh, kept)`. It is the only path from a plan to GitHub for `apply` and `trace`.
- `liveCheck`, before every forwarded write, in order: (1) `GET /repos/{repo}/actions/variables/FACTORY_PAUSED`: value `1` gives PAUSED; 404 means not paused; any other error gives PAUSED "pause state unreadable" (fail closed). (2) `process.env.FACTORY_PAUSED === '1'` gives PAUSED. (3) `approvalState`: label absent gives NOT_OPTED_IN; a generation id other than `subject.generation.id` gives STALE_APPROVAL; the issue carries `factory:halted` gives PAUSED; a read failure gives STALE_APPROVAL "approval unreadable". The result is cached for the rest of one `publishEffects` call only.

### C11. Trusted origin (`factory/cimmeria/origin.mjs`, FR-32; L6 on `lib/github.mjs`; origins are D-FR22)

```js
export function apiOrigin(env = process.env, policy = POLICY_JSON) // -> 'https://api.github.com' or a trusted origin; throws otherwise
export function resolveUrl(origin, repo, path)                     // -> absolute URL on origin; throws otherwise
```

- Allowed: exactly `https://api.github.com`, or an entry of `policy.json` `trustedOrigins` (default `[]`). `GITHUB_API_URL` unset means `https://api.github.com`. Rejected: `http:`, userinfo, any port, a path other than `/`, a query or a fragment, and anything not in the list.
- **Test-only loopback:** when `env.FACTORY_TEST_ORIGIN` is set, equals `env.GITHUB_API_URL` and matches `^http://127\.0\.0\.1:\d{1,5}$`, that origin is allowed. Workflows never set it (FR-24 scans for it).
- `resolveUrl`: a path starting `/` resolves on `origin` with `{repo}` replaced. An absolute URL is allowed only if its origin equals `origin` exactly. Anything else throws `untrusted origin: <origin only>` (never the path or query).
- `client()` computes the origin **before** it reads a token. The token comes only from `GH_TOKEN` or `GITHUB_TOKEN`; the `gh auth token` fallback is removed. Every `fetch` sets `redirect: 'manual'`; a 3xx response throws `redirect refused`. `paged` and `gql` go through `req`. `upload` throws `upload is disabled` before any fetch.

### C12. Command classes (`factory/cimmeria/policy.json` `commands`, FR-30; matrix FR-42)

| Class | Commands | Allowed in |
|---|---|---|
| local | `trace`, `scope`, `escape`, `infra`, `--commands` (handled before dispatch), and `apply` with `--dry-run` | every mode, paused or not; they never build a GitHub client or spawn `gh`, `claude` or `pwsh` |
| triage | `route`, `run`, `apply`, `finalize`, `finish` | shadow, triage, pilot |
| pilot | `decompose`, `checkpoint`, `checkpoint-pointer`, `bundle`, `dispatch`, `labels`, `scorecard`, `ready`, `reconcile` | pilot only |
| denied | `push`, `republish`, `checkpoint-resolve`, `dependency-probe` | never (UNSUPPORTED_COMMAND) |

`enforceEntry(command, policy, argv)` order: denied gives UNSUPPORTED_COMMAND; local proceeds; mode off gives MODE_OFF; paused gives PAUSED; a class not allowed in the mode gives UNSUPPORTED_COMMAND; else proceed. Every one of the 22 `COMMANDS` keys is in exactly one class (a test enumerates them). The denial is typed: stderr `factory rejected <CODE>: <reason>`, output `rejected=<CODE>`, exit 0.

## FR-28: Harness for lifecycle and publication tests

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-22 · **Worktree:** `fr-28` · **Branch:** `factory-replacement/FR-28-harness` · **Rules:** W5 1-13

**Files:** `factory/cimmeria/fake-github.mjs`, `factory/cimmeria/trace.mjs`, `factory/tests/cimmeria/fake-github.test.mjs`, `factory/tests/cimmeria/trace.test.mjs`, new `factory/tests/cimmeria/review-probes.test.mjs`, and the two goldens `factory/tests/fixtures/cimmeria/traces/{triage,shadow}-opted-in.trace.json`. All are `cimmeriaOwned`.

1. **Tests first** (rule 9). In `fake-github.test.mjs` add one case per § C6a bullet: event defaults; variable present, missing (404 text) and `variablesError` (500 text); `failWrites` throws and leaves `state` unchanged; `effective` for an absent and a present label; each `applyMutation` op, including `label` with `history: false` (label present, no event). In `trace.test.mjs` add: a two-event fixture written inline gives `runs.length === 2` and the state carries over; `replayApply` adds a `replay` step; the summary has `attempted`, `forwarded`, `effective`. Run; paste the failures.
2. **Fake:** implement § C6a in `fake-github.mjs`; export `applyMutation`.
3. **Trace:** implement § C7a in `trace.mjs` (still at most 300 lines). Wrap the guarded client to count `attempted`. Keep single-event output byte-identical apart from the three summary keys.
4. **Review probes.** Write `review-probes.test.mjs` with these 7 cases, each asserting the **desired** behaviour and carrying `{ todo: '<packet>: <one line>' }`, so they run, fail, and do not fail the suite. The packet that fixes each one deletes its `todo` as its first test step.
   - P1 `todo: 'FR-29'`: issue 12 created with labels `[]` and no events; event 1 `issues.opened` gives 0 wakes; event 2, after `before: [{ op: 'label', issue: 12, name: 'factory:opt-in', actor: 'fixture-maintainer' }]`, is `issues.labeled` (label `factory:opt-in`, sender `fixture-maintainer`) and gives exactly 1 `triage` wake.
   - P2 `todo: 'FR-31'`: `guard(createFakeGitHub(s), loadPolicy({ FACTORY_MODE: 'triage', FACTORY_PAUSED: '1', FACTORY_BOT_LOGIN: 'cimmeria-factory[bot]' }), { subject: { type: 'issue', number: 12 } }).req('POST', '/repos/{repo}/issues/12/comments', { body: 'x' })` rejects with code PAUSED and the fake logs 0 writes.
   - P3 `todo: 'FR-33'`: `triage-opted-in` with `replayApply: true`: the `replay` step forwards 0 writes.
   - P4 `todo: 'FR-34'`: issue labels `["factory:opt-in", "kind:bug"]`, result `kind: "story"`: forwarded 0, `kind:bug` still on the issue, a rejection with code UNSUPPORTED_KIND.
   - P5 `todo: 'FR-34'`: result `duplicate_of: 3`: forwarded 0 and a rejection with code OP_NOT_ALLOWED (the `close`).
   - P6 `todo: 'FR-32'`: with `globalThis.fetch` replaced by a recorder (restored in `finally`), `client({ token: 't', repo: 'o/r' }).req('GET', 'https://untrusted.example/x')` rejects with `/untrusted origin/` and the recorder saw 0 calls.
   - P7 `todo: 'FR-36'`: `checkPaths(['CLAUDE.md', 'AGENTS.md', '.claude/hooks/x.ps1', 'package.json', 'tools/docs-gen/regen.py', 'crates/auth/src/lib.rs'], policy)` returns 6 PROHIBITED_PATH rejections.
5. **Goldens** (rule 10). Expected diff: only `summary.attempted`, `summary.forwarded`, `summary.effective` are added; triage 6, 6, 2; shadow 6, 0, 0.
6. **Revert proof:** make `effective` always true; the fake-github `effective` case fails.

**Report:** the 7 probe outputs (each must show as a failing `todo`), the golden diffs, the totals. **Commit:** `test(factory): fake GitHub lifecycle state, multi-event traces and review probes (FR-28)`

## FR-32: Trusted-origin transport

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-22 · **Worktree:** `fr-32` · **Branch:** `factory-replacement/FR-32-origin` · **Rules:** W5 1-13

**Files:** new `factory/cimmeria/origin.mjs`, new `factory/tests/cimmeria/origin.test.mjs`, `factory/cimmeria/policy.json` (add `"trustedOrigins": []` only), `factory/lib/github.mjs` (L6), `factory/upstream/manifest.json` (add `"L6": "lib/github.mjs: exact API origin before credentials, no gh token fallback, no redirects, uploads off (FR-32)"`), and, only if a case fails in step 5, `factory/upstream/batches/FR-20.json`, `FR-21.json` and the test files they rewrite.

1. **Tests first.** In `origin.test.mjs` (fetch replaced by a recorder in each case, restored in `finally`):
   - `apiOrigin`: unset gives `https://api.github.com`; rejects `http://api.github.com`, `https://api.github.com:8443`, `https://u:p@api.github.com`, `https://api.github.com/x`, `https://api.github.com?x=1`, `https://untrusted.example`; the loopback exception holds only when all three conditions of § C11 hold (test each one missing).
   - `client()` with an untrusted `GITHUB_API_URL` throws before reading the token (a `GH_TOKEN` getter that throws proves it).
   - `req` to an absolute URL on another origin rejects with 0 fetches; on the same origin it fetches once with `redirect: 'manual'`.
   - A 302 response rejects `redirect refused`; `paged` page 2 and `gql` use the same origin; `upload` rejects `upload is disabled` with 0 fetches.
   - The source of `lib/github.mjs` contains no `'auth', 'token'` (a `readFileSync` check).
   - Delete the `todo` on P6 in `review-probes.test.mjs`.

   Run; paste the failures.
2. **Implement** § C11 in `origin.mjs` (at most 120 lines), reading `trustedOrigins` from `policy.json` with a JSON import.
3. **Edit `lib/github.mjs`:** delete `localToken`; change `client` to `client({ api = apiOrigin(), token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '', repo = process.env.GITHUB_REPOSITORY || localRepo() } = {})`, validating an explicit `api` the same way; build every URL with `resolveUrl(api, repo, path)`; add `redirect: 'manual'` and throw `redirect refused` on 3xx; make `upload` throw first. Then `record-local --dest factory/lib/github.mjs --id L6 --why "exact API origin before credentials (FR-32)"`.
4. **Run `npm run test:factory`.** Donor cases that use a loopback `GITHUB_API_URL` now throw `untrusted origin`. For each failing file, add T5 `replace` entries in its batch file that add `FACTORY_TEST_ORIGIN` beside `GITHUB_API_URL`, then re-import that batch:
   - `checkpoint-pointer` (FR-21): `from` `GITHUB_API_URL: apiUrl,` `to` `GITHUB_API_URL: apiUrl, FACTORY_TEST_ORIGIN: apiUrl,`.
   - `review-run` (FR-20) and `checkpoint-resume-run` (FR-21): `from` `GITHUB_API_URL: 'http://127.0.0.1:9'` `to` `GITHUB_API_URL: 'http://127.0.0.1:9', FACTORY_TEST_ORIGIN: 'http://127.0.0.1:9'`; if the file lists env keys in a `RUN_ENV` array, add `'FACTORY_TEST_ORIGIN'` there with a second replace.
   - Any other new failure is a defect: stop and return `blocked`. No skips.
5. **Check:** `sync.mjs check --donor <donor>` clean; full suite green with no new skip.
6. **Revert proof:** restore the `path.startsWith('http') ? path :` branch in `req`; the cross-origin case fails.

**Commit:** `fix(factory): exact trusted API origin before credentials (FR-32)`

## FR-38: CI job inside `ci gate` and the trigger matrix

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-22 · **Worktree:** `fr-38` · **Branch:** `factory-replacement/FR-38-ci-matrix` · **Rules:** W5 1-13 · **Default coded:** D-FR23 option B, D-FR21 default

**Files:** `tools/ci-runners/classify_changes.py`, `tools/ci-runners/test_classify_changes.py`, `tools/ci-runners/test_workflow_policy.py`, `.github/workflows/test.yml`, delete `.github/workflows/factory-tests.yml`, `factory/tests/cimmeria/workflow-guards.test.mjs`, `factory/tests/cimmeria/scaffold.test.mjs` (only if it names `factory-tests.yml`).

1. **Tests first.**
   - `test_classify_changes.py`: `classify(["factory/lib/x.mjs"], cap).factory` is true; so are `package.json`, `package-lock.json`, `.nvmrc`, `.gitattributes` and `.github/workflows/test.yml`; `["docs/a.md"]` gives false; `None`, `[]` and a capped list give true. `main()` writes `factory=` to `GITHUB_OUTPUT`.
   - `test_workflow_policy.py`, new `test_factory_job_is_hosted_and_gating`: job `factory` exists with `needs: changes`, `if: needs.changes.outputs.factory == 'true'`, literal `runs-on: ubuntu-latest`, `permissions: { contents: read }`, a checkout step with `persist-credentials: false`, `actions/setup-node` with `node-version-file: .nvmrc`, and a run step `npm run test:factory`; `factory` is in `gate.needs` and `nightly-report.needs`; `changes.outputs.factory` is `${{ steps.filter.outputs.factory }}`; `.github/workflows/factory-tests.yml` does not exist. Run the real gate body with `factory: failure` and expect exit 1 (copy the loop in `test_contracts_run_in_parallel_and_remain_gating`).
   - `workflow-guards.test.mjs`: add contexts `PR synchronize` (self-hosted), `fr-main integration PR` (`head_ref: 'factory-replacement/fr-main'`, self-hosted: a human branch, D-FR21), `workflow_dispatch on main` (self-hosted) and `schedule` (self-hosted); keep `merge queue` self-hosted with the message `D-FR21: queue admission is a human trust act`. Add: no workflow under `.github/workflows/` has a `workflow_run` or `pull_request_target` trigger (if one exists, list it in an `EXEMPT_TRIGGERS` map with a reason and show it runs no factory code). Add: the `factory` job's `runs-on` is `ubuntu-latest` in every context.

   Run Python with `pwsh tools/build-lane/lane.ps1 python -m unittest discover -s tools/ci-runners -p "test_*.py"` and the node file; paste the failures.
2. **`classify_changes.py`:** add `FACTORY_INPUTS = re.compile(r"^factory/|^package(-lock)?\.json$|^\.nvmrc$|^\.gitattributes$|^\.github/workflows/")`; add `factory: bool = True` as the **last** `Decision` field; set it in every `classify` return (true on doubt); write `factory=<bool>` in `main`.
3. **`test.yml`:** add output `factory: ${{ steps.filter.outputs.factory }}` to `changes`; add the job below after `contracts` (the two `uses:` pins are the ones in `factory-tests.yml` today; copy them from there before step 4); add `factory` to `gate.needs` and `nightly-report.needs`. Keep the file under 700 lines.

   ```yaml
     factory:
       name: factory tests
       needs: changes
       if: needs.changes.outputs.factory == 'true'
       runs-on: ubuntu-latest
       permissions:
         contents: read
       timeout-minutes: 10
       steps:
         - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
           with:
             persist-credentials: false
         - uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
           with:
             node-version-file: .nvmrc
         - run: npm run test:factory
   ```

4. **Delete** `.github/workflows/factory-tests.yml` with `git rm`.
5. **Check:** the whole `tools/ci-runners` suite (including `test_parallel_gating_jobs.py` and the hard-cap test) and `npm run test:factory` pass. If a policy test refuses a literal `ubuntu-latest`, return `blocked` with its message.
6. **Revert proof:** remove `factory` from `gate.needs`; the new policy test fails.

**Commit:** `ci(factory): factory tests inside ci gate with merge-group coverage (FR-38)`

## FR-29: Approval lifecycle and real opt-in

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-28 · **Worktree:** `fr-29` · **Branch:** `factory-replacement/FR-29-lifecycle` · **Rules:** W5 1-13 · **Default coded:** D-FR25

**Files:** new `factory/cimmeria/lifecycle.mjs`, `factory/cimmeria/policy.mjs`, `factory/cimmeria/entry.mjs`, `factory/cimmeria/trace.mjs`, `factory/commands/route.mjs` (L4), new `factory/tests/cimmeria/lifecycle.test.mjs`, `factory/tests/cimmeria/policy.test.mjs`, `factory/tests/cimmeria/review-probes.test.mjs`, new fixtures under `factory/tests/fixtures/cimmeria/lifecycle/`, the two goldens, `factory/upstream/batches/FR-15.json` (hash refresh by `record-local`).

1. **Tests first.** Delete P1's `todo`. Write 6 multi-event fixtures (§ C7a form, base copied from `traces/triage-opted-in.json`) and assert them in `lifecycle.test.mjs` through `runTrace`:
   - `optin-sequence`: opened without the label (0 wakes); maintainer adds it (1 triage wake, triage result published); a duplicate `labeled` delivery of the same label (DUPLICATE_EVENT, 0 writes); an unrelated `labeled` `area:x` by the maintainer (0 wakes, 0 writes).
   - `prelabeled-history-delayed`: opened with the label but `history: false`: UNAUTHORIZED_APPROVAL "approval not yet visible"; then the `labeled` event arrives with its history: 1 wake.
   - `revoked-delayed`: label added, then removed (`unlabel`), then the stale `labeled` delivery: NOT_OPTED_IN, 0 writes.
   - `readd-new-generation`: triaged once; label removed and re-added: exactly 1 new wake (a new generation), then a duplicate delivery: DUPLICATE_EVENT.
   - `edit-reopen`: title edit, reopen: 0 wakes each; body edit: STALE_APPROVAL.
   - `bot-own-events`: after one triage run, replay the run's own effects as events (the bot's `issue_comment.created` and `issues.labeled kind:bug`, sender `cimmeria-factory[bot]`, type `Bot`): BOT_LOOP each, 0 wakes, 0 writes.

   In `policy.test.mjs`: the approver is the generation's actor (a `fixture-writer` sender with a maintainer generation is admitted; the reverse is UNAUTHORIZED_APPROVAL); payload labels are ignored. Run; paste the failures.
2. **Implement** § C9 in `lifecycle.mjs` (at most 200 lines) and use it from `admit`; add `DUPLICATE_EVENT` to `CODES`; set `subject.generation`.
3. **Route input.** `admit` also returns `input` (from `routeInput`). In `entry.mjs` pass it as `a.routeInput`. In `commands/route.mjs` (L4) use `a.routeInput?.event ?? event` and `a.routeInput?.payload ?? payload` right after reading the payload; `record-local --dest factory/commands/route.mjs --id L4 --why "route the admitted, normalised input (FR-29)"`. `trace.mjs` passes the same `input` to the donor `route()`.
4. **Goldens** (rule 10). Expected diff: `subject` in the `admit` step gains `generation` (`id` 1, `createdAt` `2026-01-01T00:00:00Z`, `actor` `fixture-maintainer`). Nothing else.
5. **Check:** `sync.mjs check --donor <donor>` clean; full suite green.
6. **Revert proof:** make `routeInput` return its input unchanged; `optin-sequence` and P1 fail.

**Commit:** `feat(factory): approval generations and a real opt-in route (FR-29)`

## FR-30: One entry pipeline for every command

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-29, FR-32 · **Worktree:** `fr-30` · **Branch:** `factory-replacement/FR-30-entry` · **Rules:** W5 1-13

**Files:** `factory/cimmeria/policy.json`, `factory/cimmeria/policy.mjs`, `factory/cimmeria/entry.mjs`, `factory/commands/shared.mjs` (L4), `factory/tests/cimmeria/policy.test.mjs`, `factory/tests/cimmeria/trace.test.mjs`, `factory/tests/cimmeria/cli-exports.test.mjs`, new `factory/tests/cimmeria/entry.test.mjs`, `factory/upstream/batches/FR-15.json` (via `record-local`).

1. **Tests first.** In `entry.test.mjs` (in-process `runEntry` with `GITHUB_OUTPUT` pointed at a temp file, restored in `finally`):
   - Every `COMMANDS` key is in exactly one § C12 class; the class list has exactly the 22 keys.
   - Off: `route`, `run`, `apply`, `finalize`, `ready` give `rejected=MODE_OFF` and the command function is never called (pass a spy as `cmd`); `trace`, `scope`, `escape`, `infra` and `apply --dry-run` run.
   - Paused triage: the same set gives `rejected=PAUSED`; the local set runs.
   - Triage: `ready` gives `rejected=UNSUPPORTED_COMMAND`; `route` proceeds.
   - `FACTORY_MODE=triage` with `FACTORY_BOT_LOGIN` unset behaves as off (MODE_OFF), and stderr names the missing login.
   - `ghClient()` with `setTransportFactory(() => fake)` in triage returns a guarded client: a write to an issue other than the subject is refused and the fake logs nothing. In mode off it throws MODE_OFF and the factory is never called.

   Update `cli-exports.test.mjs` and `trace.test.mjs` cases that use `setClientFactory` to `setTransportFactory`, asserting the new guarded behaviour. Run; paste the failures.
2. **`policy.json`:** add `"commands"` with the four classes of § C12. **`policy.mjs`:** `loadPolicy` loads `commands` and applies the missing-login rule; `enforceEntry(command, policy, argv)` follows § C12 (the `--dry-run` flag makes `apply` local).
3. **`entry.mjs`:** call `enforceEntry(name, policy, a)` before anything else; keep the existing route branch.
4. **`shared.mjs` (L4):** replace `setClientFactory` with `setTransportFactory` per § C5a; `record-local --dest factory/commands/shared.mjs --id L4 --why "the test seam sits under the guard (FR-30)"`.
5. **Check:** full suite. A donor spawn case that now gets `rejected=UNSUPPORTED_COMMAND` or `MODE_OFF` for a pilot-class command gets a T4 skip `L4: <command> is pilot-only (UNSUPPORTED_COMMAND); internal test in FR-35` in its batch file; list each. Any other failure: return `blocked`.
6. **Revert proof:** make `enforceEntry` return `proceed: true` for every non-denied command; the off and paused cases fail.

**Commit:** `feat(factory): command classes and one guarded entry for every command (FR-30)`

## FR-31: Publication pipeline with live pause and approval checks

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-30 · **Worktree:** `fr-31` · **Branch:** `factory-replacement/FR-31-publish` · **Rules:** W5 1-13 · **Default coded:** D-FR26 (pause source)

**Files:** new `factory/cimmeria/pipeline.mjs`, `factory/cimmeria/guard.mjs`, `factory/cimmeria/trace.mjs`, `factory/commands/shared.mjs` (L4), `factory/commands/apply.mjs` (L4), new `factory/tests/cimmeria/pipeline.test.mjs`, `factory/tests/cimmeria/guard.test.mjs`, `factory/tests/cimmeria/review-probes.test.mjs`, new fixtures under `factory/tests/fixtures/cimmeria/publish/`, `factory/upstream/batches/FR-15.json` and `FR-16.json` (via `record-local`).

1. **Tests first.** Delete P2's `todo`. In `guard.test.mjs`: paused triage refuses every write before `live` runs; a `live` rejection stops the write. Write 6 fixtures and assert them in `pipeline.test.mjs` through `runTrace`:
   - `publish-paused-after-route`: `mutate: [{ op: 'variable', name: 'FACTORY_PAUSED', value: '1' }]`: PAUSED, forwarded 0.
   - `publish-optin-removed`: `mutate` unlabels the opt-in: NOT_OPTED_IN, forwarded 0.
   - `publish-regenerated`: `mutate` unlabels and relabels: STALE_APPROVAL, forwarded 0.
   - `publish-pause-unreadable`: `state.variablesError: true`: PAUSED "pause state unreadable", forwarded 0.
   - `replay`: `replayApply: true` after a variable pause: the replay forwards 0.
   - `failwrite-recovery`: `failWrites: [{ op: 'addLabels', nth: 1 }]`, then a second event with `replayApply`: the recovery run passes `liveCheck` again before each write.

   One more case: `cmdApply` in triage (in process, `setTransportFactory` to the fake, a wake file and a result file in a temp dir) sends exactly the writes `runTrace` sends for the same fixture, and refuses when paused. Run; paste the failures.
2. **`pipeline.mjs`:** implement § C10 (at most 250 lines).
3. **`guard.mjs`:** the static `paused` refusal and the `live` option (§ C5a).
4. **`shared.mjs` (L4):** `ghClient()` passes `live: liveCheck(transport, subject, policy)` when the mode is triage or pilot. Re-record L4.
5. **`apply.mjs` (L4):** route the stop path, the stale path and the main path through `publishEffects`; in shadow and triage return right after publishing (the round record, audit, package, scorecard and verify steps run in pilot only). `record-local --dest factory/commands/apply.mjs --id L4 --why "apply publishes through the Cimmeria pipeline (FR-31)"`.
6. **`trace.mjs`:** publish through `publishEffects`. Goldens must not change; if they do, return `blocked`.
7. **Revert proof:** make `liveCheck` return null; `publish-paused-after-route` and P2 fail.

**Commit:** `feat(factory): one publication pipeline with live pause and approval checks (FR-31)`
