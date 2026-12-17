# factory-replacement: wave 5b (converge, vocabulary, paths, CI binding, command matrix), wave 5c/5d packets and the review-2 passes

> **Type:** Reference · **Audience:** packet-coder, rust-gameserver-dev, packet-reviewer · **Updated:** 2026-12-16
> **Companions:** [ledger](README.md), [rules and contract](work-packets.md), [wave 5a and the W5 rules](packets-w5a.md), [waves 2-5d](packets-w2-w5.md), [first review](worknotes/astra-review.md), [second review](worknotes/astra-review-2.md)

Every packet here follows the **W5 rules 1-13** in [packets-w5a.md](packets-w5a.md#w5-rules-every-w5a-w5b-and-w5c-packet-the-packet-carries-these-claudemd-is-not-read); the brief pastes them (they apply to W5d too). Contract sections C4a-C12 are in that file; C13-C17 are below, and C18-C20 (second review) are in [§ Review-2 passes](#review-2-passes-w5c-and-w5d).

## Wave 5b (6 packets)

**Base:** `fr-main` after FR-31. **Merge order:** FR-37, FR-33 and FR-41 in parallel (merge in that order); then FR-42 (after FR-37 and FR-41) and FR-34 (after FR-33) in parallel, FR-42 first; then FR-36 (after FR-34). Each merges no-ff into `fr-main`; one wave review of the W5b diff follows FR-36.

## Contract amendments (W5b, W5c)

### C13. Convergence and the effect key (`factory/cimmeria/converge.mjs`, FR-33)

```js
export function effectKey({ repo, subject, agent, op, ordinal }) // -> 16 hex chars of sha256(JSON.stringify([repo, subject.type, subject.number, subject.generation?.id ?? 0, agent, op, ordinal]))
export const effectMarker = (key) => `<!-- cimmeria-factory:effect=${key} -->`
export async function converge(gh, kept, { subject, policy, agent }) // -> { send, dropped }
```

- `converge` reads the live issue once and its comments once (2 GETs), then: `addLabels` keeps only labels the issue lacks (none left: dropped "converged"); `removeLabel` keeps only a label that is present **and** in `vocabulary.owned` (else dropped "converged" or "not factory-owned"); `comment` gets `effectMarker(key)` appended and is dropped "already published" when a comment **by `policy.botLogin`** already carries that marker; `close` is dropped when the issue is closed. Markers in comments by anyone else are ignored.
- `ordinal` counts effects of the same `op` within one plan (0, 1, ...). The key leaves out the result hash on purpose: two model runs for one approval generation publish once (recorded deviation from the review's wording).
- `publishEffects` (C10) runs `gateEffects`, then `converge`, then `exec(gh, send)`. A run after a partial failure re-reads, so it sends only what is still missing.
- Expected writes forwarded (triage): a fresh bug issue 2 (comment, addLabels); an issue already carrying another owned kind 3 (comment, removeLabel, addLabels); a converged replay 0.
- The donor's 6-effect plan from `planEffects` is unchanged; the donor test that asserts it stays as the parity test.

### C14. Label vocabulary and the atomic gate (`policy.json` `vocabulary`, FR-34; defaults are D-FR25)

```json
"vocabulary": {
  "kinds": ["bug", "systems", "chore"],
  "unsupportedKinds": ["content", "story"],
  "addable": ["kind:bug", "kind:systems", "kind:chore", "needs-spec"],
  "owned": ["kind:bug", "kind:systems", "kind:chore", "kind:content", "kind:story", "needs-spec"]
}
```

- **Input** (in `admit`, after NOT_OPTED_IN): a live issue with two or more `kind:` labels gives UNSUPPORTED_KIND "conflicting kinds"; a `kind:` label in `unsupportedKinds` gives UNSUPPORTED_KIND (as now).
- **Output** (in `gateEffects`, before any effect is kept): a triage result whose `kind` is not in `kinds` gives UNSUPPORTED_KIND; an `addLabels` name not in `addable` gives LABEL_NOT_ALLOWED; a `removeLabel` name not in `owned` gives LABEL_NOT_ALLOWED; a `close` gives OP_NOT_ALLOWED (triage ops stay comment, addLabels, removeLabel).
- **Atomic:** in triage and pilot, one rejection withholds the whole plan (`kept: []`, `withheld: true`); an invalid last effect means zero earlier writes. DUPLICATE_EFFECT from the donor's `existingTexts` check and every converge drop are `dropped`, never rejections.
- `policy.json` `triage.labels` becomes the anchored list of the four `addable` names. The guard also checks `removeLabel` against `owned` (C5a).

### C15. Path policy and readiness evidence (`factory/cimmeria/paths.mjs`, `paths.json`, FR-36; defaults are D-FR27)

```js
export function parseRawDiff(text) // `git diff --raw -M -z` output -> [{ status, src, dst, oldMode, newMode }]
export function checkChange(entries, policy, paths, kind) // -> rejections (PROHIBITED_PATH, INCOMPLETE_PACKET)
export function requiredEvidence(entries, paths) // -> sorted unique evidence ids
export function readEvidence(comments, botLogin, sha) // -> { items } from the newest bot comment with the marker for sha, or null
```

- `factory/cimmeria/paths.json` holds three keys: `control` (regexes for factory-control files: `^factory/`, `^\.github/`, `^\.claude/`, `^CLAUDE\.md$`, `^AGENTS\.md$`, `^package(-lock)?\.json$`, `^\.nvmrc$`, `^\.gitattributes$`, `^tools/(docs-gen|agent-skills|ci-runners|build-lane)/`, `^db/scripts/`, `^external/`, `^game/`, `^releases?/`); `ownerGated` (regexes: `^crates/(auth|mercury|wire|patch-wire|protocol-model|defs|identity|admin-api|client-[^/]+|launcher[^/]*|lab[^/]*|supervisor)/`); `allow` (per triage kind, positive globs: `bug` and `systems`: `crates/**`, `db/resources/**`, `docs/**`; `chore`: `docs/**`, `tools/**`); and `evidence` (ordered `[glob, [ids]]` rows: `crates/**` needs `lane-check` and `lane-test`; `db/resources/**` needs `live-db-test`; `crates/launcher/desktop/frontend/**` needs `repl-uat`; `**` needs `independent-review`).
- `checkChange`: every `src` and `dst` is tested. A `control` or `ownerGated` match, a mode `120000` (symlink) or `160000` (submodule), or a change between `100644` and `100755` gives PROHIBITED_PATH. A `dst` outside `allow[kind]` gives PROHIBITED_PATH. No `allow[kind]` entry gives INCOMPLETE_PACKET.
- `policy.mjs` `checkPaths(files, policy)` keeps its signature: it maps each file to `{ status: 'M', src: f, dst: f, oldMode: '100644', newMode: '100644' }` and returns only the `control` and `ownerGated` rejections (no kind needed).
- **Evidence record:** a comment by `botLogin` that holds `<!-- cimmeria-factory:evidence v=1 sha=<40 hex> -->` and one fenced `json` block `{ "items": { "<id>": "<link or log path>" } }`. A missing required id gives INCOMPLETE_PACKET "missing evidence: <ids>".
- **L7 `lib/ready.mjs`:** `announceIfReady` keeps only comments by `factoryBotLogin()` before it looks for the ready or evidence markers, and `readyPlan` returns `no('missing evidence: <ids>')` unless `readEvidence` covers `requiredEvidence(files)`.

### C16. CI binding and capabilities (FR-37, FR-40; D-FR23)

- **L1 `lib/config.mjs`:** `CI_WORKFLOW_NAME = 'ci'` (the `ci` workflow in `test.yml` fails unless `ci gate` passes); `REVIEW_BOUNDARY_PATHS` become Cimmeria's: `^factory/`, `^\.github/`, `^\.claude/`, `^CLAUDE\.md$`, `^AGENTS\.md$`, `^tools/(ci-runners|build-lane|docs-gen|agent-skills)/`, `^db/scripts/`. `PERF_PATHS`, `ORIGINALITY_PATHS` and `HARNESS_PATHS` stay donor values and are inert in R1 (their agents are unsupported); a comment above each says so.
- **Capabilities (`policy.json` `capabilities`):** `available: []`, and `needs` per agent: `windows-runner` for every `ROSTER` agent with `lane: 'windows'`; plus `unreal` for `content-builder`, `perf-sentinel` and `verify`; plus `lab` for `verify` and `playtest-analyst`; hosted agents need none. `cmdRun` (L4) refuses an agent whose needs are not all `available` with UNSUPPORTED_CAPABILITY, before any `git`, `pwsh` or `claude` spawn: stderr `factory rejected UNSUPPORTED_CAPABILITY: <agent> needs <list>`, output `rejected=UNSUPPORTED_CAPABILITY`, then `stop(...)`.
- **Failure kinds:** a `claude` spawn error (`r.error`, the binary missing) records outcome `unavailable` with 0 model calls (a dependency failure); a non-zero model exit stays `failed` with 1 model call.
- **Agent environment (FR-42):** `factory/cimmeria/agent-env.mjs` exports `agentEnv(env, agent, hop)`, which copies `env`, deletes `GH_TOKEN`, `GITHUB_TOKEN`, `GH_ENTERPRISE_TOKEN`, `ACTIONS_RUNTIME_TOKEN` and `ACTIONS_ID_TOKEN_REQUEST_TOKEN`, and sets `CIM_FACTORY_AGENT` and `CIM_FACTORY_HOP`. `run.mjs` line 295 uses it (L4).

### C17. Skip registry (`factory/upstream/skip-registry.json`, FR-35)

```json
{ "reasons": { "<prefix>": { "owner": "<role>", "release": "<condition that lifts it>", "expected": { "win32": 0, "linux": 0 } } } }
```

- Prefixes: `R3`, `Skid-only`, `L1`, `L4`, `HOST`. The owner is a role (`campaign`, `owner`), never a login.
- `factory/tests/cimmeria/skip-registry.test.mjs` counts the T4 skips per prefix across `factory/upstream/batches/*.json` (plus `HOST:` skips by platform) and asserts each equals `expected[process.platform]`; a prefix not in the registry fails; the `todo` count in `review-probes.test.mjs` must be 0.

## FR-37: Bind readiness to Cimmeria's `ci` and review boundary

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-31 · **Worktree:** `fr-37` · **Branch:** `factory-replacement/FR-37-ci-binding` · **Rules:** W5 1-13

**Files:** `factory/lib/config.mjs` (L1), `factory/tests/cimmeria/config-profile.test.mjs`, the batch files whose tests name `Factory CI`, and the tests and fixtures those batches rewrite (find them with `git grep -l "Factory CI" -- factory/tests`: 11 test files and 3 reconcile fixtures at the time of writing).

1. **Tests first.** In `config-profile.test.mjs`: `CI_WORKFLOW_NAME === 'ci'`; `REVIEW_BOUNDARY_PATHS` match `CLAUDE.md`, `.claude/hooks/x.ps1`, `tools/docs-gen/regen.py`, `factory/cli.mjs` and do not match `crates/cell/src/lib.rs`; `test.yml`'s top-level `name:` is `ci` and its `gate` job is named `ci gate` (read the file as text). Run; paste the failures.
2. **Edit `config.mjs`** per § C16 and add the inert comments; `record-local --dest factory/lib/config.mjs --id L1 --why "bind to Cimmeria's ci workflow and review boundary (FR-37)"`.
3. **Donor tests.** For each batch whose files contain `Factory CI`, add T5 `replace` entries `from: "Factory CI"` `to: "ci"` for each file (tests and fixtures), then `sync.mjs import --donor <donor> --batch <id>`. Run `npm run test:factory`. A case that still fails because it asserts donor wording around the name (for example "Factory CI passed") gets one more T5 replace for that exact string; list each. No skips.
4. **Check:** `sync.mjs check --donor <donor>` clean; `git grep -n "Factory CI" -- factory` prints only comments that explain the rename (list them).
5. **Revert proof:** set `CI_WORKFLOW_NAME` back to `'Factory CI'`; the profile case and the renamed ready tests fail.

**Commit:** `fix(factory): readiness reads Cimmeria's ci workflow and review boundary (FR-37)`

## FR-33: Converge labels and key effects per approval generation

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-31 · **Worktree:** `fr-33` · **Branch:** `factory-replacement/FR-33-converge` · **Rules:** W5 1-13

**Files:** new `factory/cimmeria/converge.mjs`, `factory/cimmeria/pipeline.mjs`, `factory/cimmeria/policy.json` (`vocabulary.owned` only, the C14 list), new `factory/tests/cimmeria/converge.test.mjs`, `factory/tests/cimmeria/trace.test.mjs`, `factory/tests/cimmeria/review-probes.test.mjs`, `factory/tests/fixtures/cimmeria/traces/{triage,shadow}-opted-in.json` (`expect.writes` only) and their goldens, new fixtures `factory/tests/fixtures/cimmeria/publish/{converge-conflict,converge-replay}.json`.

1. **Tests first.** Delete P3's `todo`. In `converge.test.mjs`: `effectKey` is stable and changes with generation; a fresh bug issue forwards 2; `converge-conflict` (issue carries `kind:chore`, result `bug`) forwards 3; `converge-replay` (same generation, `replayApply`) forwards 0; a marker comment by `fixture-outsider` does not suppress the comment; a label not in `owned` is never removed; `failwrite-recovery` (FR-31) now sends only the write that failed. Run; paste the failures.
2. **Implement** § C13 and call `converge` from `publishEffects`.
3. **Goldens** (rule 10). Expected diff, triage: the 4 `removeLabel` writes move to `dropped` with reason `converged`; the comment body gains the effect marker; `summary` attempted 2, forwarded 2, effective 2. Shadow: the same plan, attempted 2, forwarded 0, effective 0. Set `expect.writes` to 2 in both fixtures; `trace.test.mjs` "triage sends its writes" then expects 2.
4. **Check:** the donor `planEffects` test that asserts 6 effects for a triage result still passes unchanged (name it in the report).
5. **Revert proof:** make `converge` return `{ send: kept, dropped: [] }`; P3 and `converge-replay` fail.

**Commit:** `feat(factory): converge labels and key effects per approval generation (FR-33)`

## FR-41: Route side effects only in pilot; CLI equals trace

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-31, FR-32 · **Worktree:** `fr-41` · **Branch:** `factory-replacement/FR-41-route-parity` · **Rules:** W5 1-13

**Files:** `factory/commands/route.mjs` (L4), new `factory/tests/cimmeria/fake-server.mjs`, new `factory/tests/cimmeria/cli-parity.test.mjs`, `factory/upstream/batches/FR-15.json` (via `record-local`).

1. **Fake server.** `fake-server.mjs` exports `startFakeServer(state)` returning `{ url, close, fake }`: an `http.createServer` on `127.0.0.1` port 0 that turns each request into `fake.req(method, path, body)` (rewriting `/repos/<repo>/` back to `/repos/{repo}/`), `POST /graphql` into `fake.gql`, a thrown `-> 404` into status 404, any other throw into 500. Test-only; at most 150 lines.
2. **Tests first.** In `cli-parity.test.mjs`, spawn `node --import ./factory/tests/setup.mjs factory/cli.mjs route --event <e> --payload <file>` and `apply` with env `GITHUB_API_URL` and `FACTORY_TEST_ORIGIN` set to the server's `url`, `GH_TOKEN=fixture-sentinel-token`, `FACTORY_MODE=triage`, `FACTORY_BOT_LOGIN=cimmeria-factory[bot]`, `GITHUB_REPOSITORY=fixture/repo`:
   - For `triage-opted-in` and each `lifecycle/` fixture event: the writes the fake logs equal, in order, the writes `runTrace` logs for the same fixture (compare `op`, `path`, `body`).
   - An `issue_comment.created` event and a `workflow_run.completed` event in triage log 0 writes (no `routeComment`, `closeHooks`, `settleSweep` or carry statuses before the gate).
   - The server always closes in `finally`.

   Run; paste the failures.
3. **Edit `route.mjs` (L4):** run `routeComment`, `closeHooks`, `settleSweep` and the carry-status `execute` only when `loadPolicy().mode === 'pilot'` (import `loadPolicy` from `../cimmeria/policy.mjs`); in other modes the `issue_comment` branch sets `wake=[]` and `count=0` and returns. `record-local --dest factory/commands/route.mjs --id L4 --why "route writes nothing before the gate outside pilot (FR-41)"`.
4. **Check:** full suite; donor route tests that relied on a pre-gate write run in pilot (`FACTORY_MODE` unset means the donor profile, so they pass unchanged; if any fails, return `blocked` with its name).
5. **Revert proof:** remove the pilot check around `closeHooks`; the `workflow_run` case fails.

**Commit:** `fix(factory): no route side effects before the gate, and CLI equals trace (FR-41)`

## FR-42: COMMANDS matrix with separate subprocess and transport stubs

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-37, FR-41 · **Worktree:** `fr-42` · **Branch:** `factory-replacement/FR-42-commands-matrix` · **Rules:** W5 1-13

**Files:** new `factory/tests/cimmeria/stub/register.mjs`, `stub/hooks.mjs`, `stub/child-process.mjs`, new `factory/tests/cimmeria/commands-matrix.test.mjs`, new `factory/cimmeria/agent-env.mjs`, new `factory/tests/cimmeria/agent-env.test.mjs`, `factory/commands/run.mjs` (L4), batch files only for skips named in step 5.

1. **Stub loader.** `register.mjs` calls `module.register('./hooks.mjs', import.meta.url)` and replaces `globalThis.fetch` with a recorder. `hooks.mjs` `resolve` sends `node:child_process` and `child_process` to `child-process.mjs`, except when `parentURL` is `child-process.mjs` itself. `child-process.mjs` re-exports the real module, but `spawnSync`, `spawn`, `execFileSync`, `execFile` and `execSync` append one JSON line `{ kind: 'spawn', cmd, args, envKeys, sentinel }` to `process.env.FACTORY_STUB_LOG` (`sentinel` is true when `fixture-sentinel-token` appears in args or env values) and return a success with empty output (`git rev-parse HEAD` returns 40 zeros). The fetch recorder appends `{ kind: 'fetch', url }` and throws.
2. **Tests first.** `agent-env.test.mjs`: `agentEnv` strips the five token names of § C16 and keeps `PATH`. `commands-matrix.test.mjs`: for each of the 22 `COMMANDS` keys (including `finish`) and each of `off`, `paused triage` (`FACTORY_PAUSED=1`), `triage`, spawn `node --import ./factory/tests/setup.mjs --import ./factory/tests/cimmeria/stub/register.mjs factory/cli.mjs <cmd>` with `GH_TOKEN=fixture-sentinel-token`, a temp `GITHUB_OUTPUT` and a temp stub log. Assert:
   - every non-local command in `off` gives `rejected=MODE_OFF`, in `paused triage` gives `rejected=PAUSED`, and a pilot or denied command in `triage` gives `rejected=UNSUPPORTED_COMMAND`, each with exit 0, the typed stderr line, and an empty stub log;
   - the local commands log no `gh`, `claude` or `pwsh` spawn and no fetch in any mode (`git` is allowed);
   - no log line has `sentinel: true` for a `claude` spawn;
   - the class table in `policy.json` lists exactly the 22 keys.

   Run; paste the failures.
3. **`agent-env.mjs`:** per § C16. **`run.mjs` (L4):** line 295 becomes `const env = agentEnv(process.env, agent, w.hop);`. `record-local --dest factory/commands/run.mjs --id L4 --why "the model process gets no GitHub token (FR-42)"`.
4. **Check:** full suite.
5. **Skips:** a donor test that spawns a pilot-class command through the CLI and now gets UNSUPPORTED_COMMAND gets a T4 skip `L4: <command> is pilot-only (UNSUPPORTED_COMMAND); internal test in FR-35` in its batch, then a re-import. List each; FR-35 counts them.
6. **Revert proof:** make `agentEnv` keep `GH_TOKEN`; the agent-env case fails.

**Commit:** `test(factory): every command in every mode with separate subprocess and transport stubs (FR-42)`

## FR-34: Label vocabulary and the atomic gate

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-33 · **Worktree:** `fr-34` · **Branch:** `factory-replacement/FR-34-vocabulary` · **Rules:** W5 1-13 · **Default coded:** D-FR25

**Files:** `factory/cimmeria/policy.json`, `factory/cimmeria/policy.mjs`, `factory/cimmeria/guard.mjs`, `factory/tests/cimmeria/policy.test.mjs`, `factory/tests/cimmeria/guard.test.mjs`, `factory/tests/cimmeria/review-probes.test.mjs`, new fixtures `factory/tests/fixtures/cimmeria/publish/{conflicting-kinds,late-invalid}.json`.

1. **Tests first.** Delete the P4 and P5 `todo`s. Add to `policy.test.mjs`: two input `kind:` labels give UNSUPPORTED_KIND; result `kind: 'story'` and `'content'` give UNSUPPORTED_KIND and `kept: []`; `addLabels ['area:x']` gives LABEL_NOT_ALLOWED and `kept: []`; a plan whose last effect is invalid keeps nothing; a DUPLICATE_EFFECT comment is `dropped`, not a rejection, and the rest is kept. Add to `guard.test.mjs`: `removeLabel` of `area:x` is refused with LABEL_NOT_ALLOWED. Fixtures `conflicting-kinds` and `late-invalid` forward 0. Run; paste the failures.
2. **Implement** § C14 in `policy.json`, `policy.mjs` and `guard.mjs`.
3. **Goldens** must not change (the triage fixture's labels are all `addable`). If they do, return `blocked`.
4. **Revert proof:** make the gate non-atomic again (keep the valid effects); `late-invalid` and P5 fail.

**Commit:** `feat(factory): label vocabulary and an atomic effect gate (FR-34)`

## FR-36: Path policy and readiness evidence

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-34 · **Worktree:** `fr-36` · **Branch:** `factory-replacement/FR-36-paths` · **Rules:** W5 1-13 · **Default coded:** D-FR27

**Files:** new `factory/cimmeria/paths.mjs`, new `factory/cimmeria/paths.json`, `factory/cimmeria/policy.mjs` (`checkPaths` delegates), `factory/cimmeria/policy.json` (drop `prohibitedPaths`, now in `paths.json`), new `factory/tests/cimmeria/paths.test.mjs`, `factory/tests/cimmeria/policy.test.mjs`, `factory/tests/cimmeria/review-probes.test.mjs`, `factory/lib/ready.mjs` (L7), `factory/upstream/manifest.json` (add `"L7": "lib/ready.mjs: bot-authored markers only, readiness needs the evidence its paths require (FR-36)"`).

1. **Tests first.** Delete P7's `todo`. In `paths.test.mjs`, build `-z` raw-diff text in the test (fields joined by `\0`) and assert: a rename from `docs/a.md` to `CLAUDE.md` is refused (the `dst` is checked) and so is a rename out of `factory/` (the `src` is checked); a delete of `.github/workflows/test.yml` is refused; a symlink, a submodule and a `100644` to `100755` change are refused; `crates/auth/src/lib.rs` is refused as owner-gated; `crates/cell/src/lib.rs` passes for `bug` and is refused for `chore`; kind `story` gives INCOMPLETE_PACKET; `requiredEvidence` for `crates/cell/x.rs` and `db/resources/a.sql` is `independent-review, lane-check, lane-test, live-db-test`; `readEvidence` ignores a marker comment by `fixture-outsider` and one for another sha. For L7, call `readyPlan` with a fixture PR whose files are `crates/cell/x.rs`, every status green and no evidence: `ready: false`, reason starts `missing evidence`; with bot evidence covering the ids it is ready; an outsider's ready marker does not suppress the ping. Run; paste the failures.
2. **Implement** § C15 in `paths.mjs` (at most 250 lines) and `paths.json`; `checkPaths` delegates.
3. **Edit `lib/ready.mjs`:** `announceIfReady` filters `commentObjs` to `user.login === factoryBotLogin()` before reading markers; `readyPlan` gains `required` and `evidenceItems` parameters and returns `no('missing evidence: …')` when an id is missing. `record-local --dest factory/lib/ready.mjs --id L7 --why "bot-authored markers only; readiness needs path evidence (FR-36)"`.
4. **Check:** full suite. Donor ready tests that build PRs without evidence now fail: give each a T5 fix in its batch (pass an `evidenceItems` that covers its files), not a skip; list each. If more than 6 cases need it, return `blocked` with the list.
5. **Revert proof:** make `checkChange` ignore `src`; the rename-out case fails.
6. **Addendum (second review, N5; full text in [worknotes/FR-36.md](worknotes/FR-36.md)).** Export `scopeFor(kind, paths = PATHS)`, which returns `{ kind, allow }` with `allow` a sorted copy of `paths.allow[kind]`, or `null` when the kind has no entry, and has no side effects. Add test `scopeFor bounds the approved paths` (`scopeFor('bug').allow` deep-equals the sorted `allow.bug`; `scopeFor('story')` is `null`; `crates/cell/src/lib.rs` passes for `bug` and is refused for `chore`). Add rename-out cases for `.github/workflows/x.yml` to `docs/x.md` and `.claude/hooks/x.ps1` to `docs/x.ps1`, each refused on the `src`. The P7 todo count is 0. Revert proof: `scopeFor` returning `allow.bug` for every kind fails the new test. FR-36 was committed (`7a117996d`) before this addendum, so it lands as a fix pass on the same branch (`fix(factory): export the approved path scope (FR-36 addendum)`); if FR-36 has merged first, it becomes step 0 of FR-34.2.

**Commit:** `feat(factory): positive path allowlists and readiness evidence (FR-36)`

## Wave 5c and 5d new packets (FR-40, FR-35, FR-39)

The wave 5c and 5d headers, merge orders and the amended FR-23 to FR-26 are in [packets-w2-w5.md](packets-w2-w5.md#wave-5c-and-5d-review-2-passes-rejection-cases-reference-scan-capabilities-skips-docs-12-packets).

## FR-40: Capabilities and failure kinds

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-42 · **Worktree:** `fr-40` · **Branch:** `factory-replacement/FR-40-capabilities` · **Rules:** W5 1-13

**Files:** `factory/cimmeria/policy.json` (`capabilities`), `factory/cimmeria/policy.mjs` (`CODES` gains `UNSUPPORTED_CAPABILITY`; export `checkCapability(agent, policy)`), `factory/commands/run.mjs` (L4), new `factory/tests/cimmeria/capabilities.test.mjs`, `factory/tests/cimmeria/policy.test.mjs` (the CODES count becomes 18).

1. **Tests first.** In `capabilities.test.mjs`: every `ROSTER` key has a `needs` entry; `checkCapability('triage')` is null; `checkCapability('content-builder')` gives UNSUPPORTED_CAPABILITY naming `windows-runner, unreal`. Through the FR-42 stub loader, `run` for `content-builder` and `verify` wakes (offline, pilot mode) logs no `pwsh`, `git` or `claude` spawn and writes `rejected=UNSUPPORTED_CAPABILITY`; a `claude` spawn error (stub returns `{ error }` when `FACTORY_STUB_FAIL=claude`) records outcome `unavailable` with `modelCalls` 0 in `run.json`; a non-zero model exit records `failed` with 1. Run; paste the failures.
2. **Implement** § C16 capabilities and failure kinds. In `run.mjs` call `checkCapability` right after the agent is known and before line 159's client and every spawn; change line 299 to `record('unavailable', 0)`. Extend `stub/child-process.mjs` for `FACTORY_STUB_FAIL` (one line). `record-local --dest factory/commands/run.mjs --id L4 --why "missing capabilities stop a run before any spawn (FR-40)"`.
3. **Check:** full suite. A donor test that asserts outcome `failed` for a spawn error gets a T5 replace to `unavailable` (list it).
4. **Revert proof:** remove the `checkCapability` call; the `content-builder` case logs a `pwsh` spawn and fails.

**Second review:** the code is unchanged. FR-40 now merges in W5c before FR-33.2 (both record L4 hashes in `FR-15.json`), and FR-41.2 builds its pre-model check on FR-40's `run.mjs`. A paused or rate-limited run is FR-41.2's `deferred:` stop, not `unavailable`; do not add it here.

**Commit:** `feat(factory): unsupported capabilities stop a run before any subprocess (FR-40)`

## FR-35: Skip registry, internal L4 tests, behavioural defaults and the prompt golden

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-33.5 (W5d; after FR-36, FR-40 and every review-2 pass) · **Worktree:** `fr-35` · **Branch:** `factory-replacement/FR-35-skips` · **Rules:** W5 1-13

**Files:** new `factory/upstream/skip-registry.json`, new `factory/tests/cimmeria/skip-registry.test.mjs`, new `factory/tests/cimmeria/internal-commands.test.mjs`, new `factory/tests/cimmeria/review-defaults.test.mjs`, new `factory/tests/cimmeria/prompt-golden.test.mjs`, new `factory/tests/fixtures/cimmeria/prompts/triage.prompt.txt`, new `factory/tests/cimmeria/review2-index.test.mjs`.

**Second-review additions** (run with the steps below):

- **Todo count 0** across `review-probes.test.mjs` and every `factory/tests/cimmeria/review2-*.test.mjs` (the registry test reads them all). FR-36 removes the last first-review todo (P7); the review-2 passes add no todos.
- **Regression index.** `review2-index.test.mjs` reads every `factory/tests/cimmeria/review2-*.test.mjs` and `paths.test.mjs` as text and asserts every test name in the N1-N5 column of [worknotes/astra-review-2.md](worknotes/astra-review-2.md#new-findings-n1-n6) appears exactly once (copy the list into the test; a missing name fails with the finding id). The review's own offline probes were not supplied; this index is the substitute, and if those probes arrive they are a cross-check only.
- **Behavioural coverage for skipped tests:** every `L4: ... is pilot-only` skip gets its in-process test (step 2), and so do `settleSweep` and the carry statuses in pilot mode (the FR-41 ruling's F-41a): one test each that calls the function in pilot against the fake and asserts its main write.

1. **Registry.** Count the current skips by prefix on this host (`npm run test:factory` totals plus `git grep -c` on the batch reasons) and write § C17 with `expected.win32` from that count and `expected.linux` from the same count plus the HOST cases that run only on Windows (write the reasoning per prefix in the report). Owners: `R3` and `Skid-only` campaign, `L1` and `L4` campaign, `HOST` campaign; release conditions: `R3` "writer and schedule packets", `Skid-only` "never (donor features Cimmeria does not run)", `L1` "D-FR19 picks the live profile", `L4` "pilot mode enabled", `HOST` "Linux CI job green".
2. **Tests first.** `skip-registry.test.mjs` per § C17 (it passes once the registry matches; first run it against an empty registry and paste that failure). `internal-commands.test.mjs`: for each `L4: ... is pilot-only` skip, call the command function in process in pilot mode against the fake (`setTransportFactory`) with the inputs the skipped donor case used, and assert the donor case's main expectation (one test per skip, named after it). `review-defaults.test.mjs`: with the L1 defaults and no flags, a review wake's `runArgs` and plan are a full review (no incremental round) and `autofixOn` is false for a human PR. `prompt-golden.test.mjs`: `buildPrompt('triage', <fixed inputs>)` equals `triage.prompt.txt` byte for byte; the file is created by this packet (rule 10 does not apply to a new golden) and any later change to it needs a named spec.
3. **Check:** full suite; `todo` count 0.
4. **Revert proof:** raise one `expected` count by 1; the registry test fails.

**Commit:** `test(factory): skip registry, internal pilot-command tests and a triage prompt golden (FR-35)`

## FR-39: Pinned-Node sign-off run

**Host:** windows · **Agent:** packet-coder · **Depends on:** the W5d wave review (runs on the reviewed `fr-main` tip; re-run if the campaign review's fixes change code) · **Worktree:** `fr-39` · **Branch:** `factory-replacement/FR-39-signoff` · **Rules:** W5 1-13, except rule 7: the one network fetch allowed is step 1's download

**Files:** new `docs/analysis/factory-replacement/worknotes/signoff.md` (CRLF). Nothing else.

1. **Node.** Read the version from `.nvmrc` (22.22.0). Download `https://nodejs.org/dist/v22.22.0/node-v22.22.0-win-x64.zip` and `SHASUMS256.txt` from the same folder into a new empty directory under the scratch path the brief gives; check the zip's SHA-256 with `Get-FileHash` against the matching line; on a mismatch or a refused download return `blocked`. Expand it there. Run nothing from inside that directory except `node.exe` by absolute path.
2. **Runs** (each with that `node.exe`, from the worktree): `npm run test:factory` (paste totals and every skip name grouped by prefix); `node factory/upstream/sync.mjs check --donor <donor>`; `node factory/cli.mjs trace --fixture <f>` for every fixture under `traces/`, `lifecycle/` and `publish/`; the FR-41 parity file; the FR-38 workflow-guards file (print its context table).
3. **Write `signoff.md`:** local `fr-main` SHA (`git rev-parse HEAD`; the remote SHA comes after D-FR15); Node version and zip hash; totals and skips by prefix against the registry; the donor check line; one table row per fixture: attempted, forwarded, effective, rejection code; the replay and pause rows; the runner matrix; the gating checks (`ci gate` needs `factory`, and fails on a skipped `factory` job the classifier required, FR-38.2); `NOTICE.md`'s current status line quoted; the open decisions. Convert to CRLF; run markdownlint.
   - **API consumption (N1):** one row per budget flow (fresh triage, conflicting kind, completed replay, unrelated label, paused publication, rate-limited run): reads and writes before (the review's 32 requests at `358ba01cd`, quoted, and FR-33.2's measured count at its base) and after (the `N1` tests' printed counts on this run), against the D-FR29 budget.
   - **Failure injection (N4):** one row per injection point (after the model result, after the first label removal, after the label addition, after the completion marker, ambiguous response): writes on the first run, writes and model calls on recovery, final claim state.
   - **Emergency stop and approval (N2, N5):** wakes, model calls and writes for the paused-at-route, paused-before-model, paused-at-publication, closed-issue, edited-body and demoted-approver cases.
   - **CLI equals trace:** the FR-41 parity file's per-fixture write counts (FR-41 ruling).
   - **Linux:** the Linux evidence is the `factory` job in `ci`, which first runs when the campaign PR exists (D-FR15); write "not run yet" with that reason. Never claim a Linux run.
   - **Open decisions** add D-FR28, D-FR29 and the FR-34 ruling's follow-up (pilot needs `addable` and `owned` widened for blocker, halted and duplicate).
4. **Revert proof:** not applicable (no code); the report names the commands that produced each table.

**Commit:** `docs(factory): pinned-Node sign-off evidence (FR-39)`

## Review-2 passes (W5c and W5d)

The [second independent review](worknotes/astra-review-2.md) is folded in as reopened passes of the packets that own each seam. Each pass is about 40k working tokens, has its own worktree and branch from the current `fr-main` tip, and follows the W5 rules 1-13. Merge orders: [packets-w2-w5.md § Wave 5c and 5d](packets-w2-w5.md#wave-5c-and-5d-review-2-passes-rejection-cases-reference-scan-capabilities-skips-docs-12-packets). New probe tests go in `factory/tests/cimmeria/review2-probes.test.mjs` (FR-33.2 creates it) under the exact names in the reconciliation table; no `todo` options. Budgets are the D-FR29 defaults; every later pass keeps the `N1` tests green.

**Rules every review-2 pass adds to W5 1-13:**

- A test that measures requests uses `startFakeServer` (FR-41) and spawns the CLI, as `cli-parity.test.mjs` does; it counts `fake.log.reads` and `fake.log.writes`.
- Goldens change only where the pass names the diff. The publish and lifecycle fixtures have no goldens; their `expect` blocks change only where the pass says.
- `pipeline.mjs`, `converge.mjs`, `policy.mjs` and `route.mjs` must stay under 500 lines: new logic goes in the new module the pass names.
- Rate-limit, pause, approval and lost-claim stops record through the existing `stop()` with a reason starting `deferred:`; no new outcome name and no new policy code (CODES stays 18 after FR-40).
- Show the request counts (`N1 <flow> reads=<r> writes=<w>` lines) in every report.

### C18. Request meter and the operation cache (FR-33.2)

```js
// factory/cimmeria/meter.mjs (Cimmeria-owned)
export function meter(raw) // -> { client, counts: { reads, writes } }; GET, HEAD and non-mutation gql are reads, every other call a write
```

- `ghClient()` wraps the raw transport in `meter` before `guard`, and prints `::notice::factory api command=<cmd> reads=<n> writes=<m>` once at process exit. The trace summary gains `reads` (the fake's read count for the fixture).
- One `liveCheck` per `ghClient()` instance and subject: approval state (issue, events, approver permission) is read once and memoised; the pause variable is read before every write, where a pause read made since the last write in the same operation counts. `liveCheck(...).snapshot()` returns the issue it read; `publishEffects` passes it to `converge` as `issue`, which then skips its own issue GET.
- In `admit`, an `issues.labeled` or `issues.unlabeled` event whose `payload.label.name` is not `policy.optInLabel` gives UNSUPPORTED_ROUTE `label <name> is not the opt-in label` before any request.

### C19. Approval record (FR-34.2; normalisation is D-FR28)

```js
// factory/cimmeria/approval.mjs (Cimmeria-owned)
export const inputHash = (body) => /* 16 hex of sha256 of body with CRLF as LF, trailing whitespace trimmed per line, trailing blank lines dropped */
export const policyVersion = () => /* 16 hex of sha256 of policy.json bytes then paths.json bytes */
export function approvalRecord(issue, agent, policy) // -> { inputHash, policyVersion, scope: { agent, ops, addable, owned, paths } }
export function checkApproval(record, { issue, generation, current, policy, approverHolds }, write) // -> rejection or null
```

- Route stamps `subject.approval = approvalRecord(...)` on the admitted subject (entry and trace alike); `scope.ops` is `policy.triage.ops` for triage, `addable` and `owned` come from `vocabulary`, `paths` is `scopeFor(kind)?.allow ?? []` (FR-36; empty for triage).
- `checkApproval` order: issue closed gives STALE_APPROVAL `issue is closed`; generation not current gives STALE_APPROVAL; `inputHash(issue.body)` differs gives STALE_APPROVAL `issue changed since approval`; `policyVersion()` differs gives STALE_APPROVAL `policy changed since approval`; approver no longer holds an approver role gives UNAUTHORIZED_APPROVAL; a write whose op is not in `scope.ops`, an added label not in `scope.addable` or a removed label not in `scope.owned` gives OP_NOT_ALLOWED or LABEL_NOT_ALLOWED.
- `admit` also refuses a closed live issue with STALE_APPROVAL `issue is closed`, using the issue it already read.

### C20. Execution claim and publication order (FR-33.3 to FR-33.5)

```text
<!-- cimmeria-factory:claim v=1 gen=<generation id> agent=<agent> attempt=<n> run=<GITHUB_RUN_ID or local> at=<iso> exp=<iso> input=<inputHash> state=<claimed|recovering|completed|withheld|superseded> -->
```

- `factory/cimmeria/claim.mjs` (Cimmeria-owned) formats and parses the marker, lists the claims by `policy.botLogin` for a generation and agent, and derives the state: Approved (no claim), Running or Publishing (claimed or recovering, unexpired), Interrupted (claimed or recovering, expired, none completed), Completed, Revoked (generation not current). The oldest unexpired claimed or recovering claim (lowest comment id) owns the generation. Time comes from `FACTORY_NOW` (ISO, tests only) or the clock; the TTL is `policy.json` `claim.ttlMinutes` (60, D-FR29).
- **Route** posts the claim after the route gate, through the guarded client, and stamps `subject.claim = { id, attempt }` on the wake. In shadow the write is synthetic (`id: 0`) and claim logic is skipped. **Admission** gives DUPLICATE_EVENT for a completed claim or an unexpired claimed or recovering one; an Interrupted generation is admitted as a recovery (FR-33.5).
- **Publication order:** label effects first, then the plan's triage comment as a PATCH of the claim comment (triage text, hop and effect markers, `state=completed`). Without a claim, a new comment, still last. A gate rejection PATCHes the claim to `state=withheld` with the code. The guard allows `updateComment` in triage only for `subject.claim.id`.

### FR-38.2: The gate refuses a required-but-skipped `factory` job; renames are classified by both names

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-38 (merged) · **Worktree:** `fr-38-2` · **Branch:** `factory-replacement/FR-38-2-gate-skips` · **Rules:** W5 1-13; Python only through `pwsh tools/build-lane/lane.ps1 python <file>` (the tests are `unittest` scripts)

**Files:** `.github/workflows/test.yml` (the `gate` job's Python step only), `tools/ci-runners/classify_changes.py`, `tools/ci-runners/test_classify_changes.py`, `tools/ci-runners/test_workflow_policy.py`. D-FR21 (runner trust) is not touched: change no `runs-on` line.

1. **Tests first.** In `test_classify_changes.py`, `test_rename_out_of_factory_requires_factory_tests`: a PR file list whose only entry has `filename: docs/x.mjs` and `previous_filename: factory/x.mjs` sets `factory=true`; the same for a merge-group compare. In `test_workflow_policy.py`, `test_gate_rejects_skipped_factory_when_required`: extract the gate step's Python from `test.yml` and run it with `NEEDS` JSON where `changes.outputs.factory` is `"true"` and `factory.result` is `skipped` (exit 1), and where it is `"false"` (exit 0). Run both files; paste the failures.
2. **Implement.** The `--jq` filters become `.[] | .filename, (.previous_filename // empty)` and `.files[] | .filename, (.previous_filename // empty)`. The gate script adds one rule: when `needs["changes"]["outputs"].get("factory") == "true"`, `factory` must be `success`. No other job changes meaning.
3. **Check:** both test files pass; `git diff` shows no `runs-on` change.
4. **Revert proof:** drop the new gate rule; the gate test fails.

**Commit:** `fix(ci): ci gate refuses a skipped factory job the classifier required (FR-38.2)`

### FR-33.2: Request budget, meter and one live check per operation

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-40 · **Worktree:** `fr-33-2` · **Branch:** `factory-replacement/FR-33-2-request-budget` · **Rules:** W5 1-13 and the review-2 rules · **Default coded:** D-FR29

**Files:** new `factory/cimmeria/meter.mjs`, `factory/commands/shared.mjs` (L4), `factory/cimmeria/pipeline.mjs`, `factory/cimmeria/converge.mjs`, `factory/cimmeria/policy.mjs` (the C18 admit rule only), `factory/cimmeria/trace.mjs` (`summary.reads`), new `factory/tests/cimmeria/review2-probes.test.mjs`, new `factory/tests/cimmeria/meter.test.mjs`, `factory/tests/cimmeria/pipeline.test.mjs`, the two `traces/` goldens.

1. **Tests first.** Create `review2-probes.test.mjs` with the six FR-33.2 `N1` tests named in the reconciliation table. The flows spawn `route` then `apply` against one fake server (fresh bug issue; issue already carrying `kind:chore` with result `bug`; the same apply replayed; a `labeled` event for `area:x`; `variables.FACTORY_PAUSED: "1"` set before apply). Each test prints `N1 <flow> reads=<r> writes=<w>`. `meter.test.mjs`: reads and writes counted by kind. Run at the base; paste the failures and the printed counts: they are the "before" numbers.
2. **Implement** § C18. In `shared.mjs` replace the per-write `liveCheck` with one memoised per subject key inside the `ghClient()` closure; remove the comment that says the check is uncached and say why the pause read stays per write. `record-local --dest factory/commands/shared.mjs --id L4 --why "one live check per operation; request meter (FR-33.2)"`.
3. **Goldens** (rule 10). Expected diff, both `traces/` goldens: `summary` gains `reads`; nothing else.
4. **Check:** full suite; `cli-parity.test.mjs` unchanged and green; paste the "after" counts. A flow over budget returns `blocked` with its counts; never drop a safeguard to fit.
5. **Revert proof:** go back to a new `liveCheck` per write; the "reads the approval once" test fails.

**Commit:** `perf(factory): one live check per operation, a request meter and request budgets (FR-33.2)`

### FR-34.2: Approval validity at the model and at publication

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-33.2, FR-36 · **Worktree:** `fr-34-2` · **Branch:** `factory-replacement/FR-34-2-approval-validity` · **Rules:** W5 1-13 and the review-2 rules · **Default coded:** D-FR28

**Files:** new `factory/cimmeria/approval.mjs`, `factory/cimmeria/pipeline.mjs` (the approval verdict calls `checkApproval`), `factory/cimmeria/policy.mjs` (closed-issue check in `admit`; export `approverOk`), `factory/cimmeria/entry.mjs` and `factory/cimmeria/trace.mjs` (stamp `subject.approval`), `factory/cimmeria/fake-github.mjs` (mutations `permission` `{ login, permission }` and `state` `{ issue, value }`), new `factory/tests/cimmeria/approval.test.mjs`, `review2-probes.test.mjs`, new fixtures `factory/tests/fixtures/cimmeria/publish/{closed-after-route,body-edited-after-route,approver-demoted}.json`, the two `traces/` goldens.

0. **If FR-36 merged without its addendum**, apply [worknotes/FR-36.md](worknotes/FR-36.md) first.
1. **Tests first.** `approval.test.mjs`: `inputHash` ignores CRLF and trailing whitespace and changes with a word; `policyVersion` is stable; each `checkApproval` branch of § C19 in order. In `review2-probes.test.mjs`, the five FR-34.2 `N5` tests. The three fixtures mutate after route and expect 0 forwarded plan effects with STALE_APPROVAL, STALE_APPROVAL and UNAUTHORIZED_APPROVAL. A `state: closed` issue at admission gives STALE_APPROVAL with 0 writes. Run; paste the failures.
2. **Implement** § C19.
3. **Goldens** (rule 10). Expected diff: the `admit` step's subject gains `approval` (hash values, `policyVersion`, `scope`); nothing else.
4. **Check:** full suite; the `N1` budgets still pass (the approver read is already counted).
5. **Revert proof:** drop the `inputHash` comparison; `body-edited-after-route` publishes and fails.

**Commit:** `feat(factory): an approval holds only for the input, policy, approver and scope it covered (FR-34.2)`

### FR-41.2: The emergency stop stops the model, not just the writes

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-34.2, FR-40 · **Worktree:** `fr-41-2` · **Branch:** `factory-replacement/FR-41-2-pause-before-model` · **Rules:** W5 1-13 and the review-2 rules · **Default coded:** D-FR26

**Files:** new `factory/cimmeria/pause.mjs` (`pauseVerdict` moves here from `pipeline.mjs`, which re-exports it), `factory/cimmeria/policy.mjs` (`admit` calls it), `factory/cimmeria/pipeline.mjs` (export `preModelCheck(gh, subject, policy)`: pause verdict, then the approval verdict with `checkApproval`, at most 4 reads, no write), `factory/commands/run.mjs` (L4), `factory/commands/route.mjs` (L4), `factory/cimmeria/fake-github.mjs` (`rateLimited: true` makes every request throw `<VERB> <path> -> 403: API rate limit exceeded`), `factory/tests/cimmeria/stub/register.mjs` (`FACTORY_STUB_FETCH=0` keeps the real `fetch`, one line), `factory/tests/cimmeria/commands-matrix.test.mjs`, `review2-probes.test.mjs`.

1. **Tests first.** In `review2-probes.test.mjs`, the five `N2` tests, `N1 rate-limited run makes 0 model calls` and `N5 run refuses a closed, edited or demoted approval before the model`. The `run` cases spawn `run` (not `--offline`) against the fake server with `--import ./factory/tests/cimmeria/stub/register.mjs` and `FACTORY_STUB_FETCH=0`, and assert no `claude` line in the stub log, `stop.json` reason starts `deferred:`, and `rejected=<CODE>` in `GITHUB_OUTPUT`. "Pause at publication" also asserts `result.json` is still there and that apply after unpause publishes it. "Pilot start comment refused" makes the start comment's write fail the live check and asserts `wake=[]`. In `commands-matrix.test.mjs`, add the column `pause unreadable`: with no fake server (the stub's `fetch` throws), every GitHub-reaching command in triage gives `rejected=PAUSED` and no `claude` spawn. If `run` misses a fake route on its way to the check, add that route's data to the fixture state, never to the fake. Run; paste the failures.
2. **Implement.** `admit` reads the variable right after the env check when `gh` is present (unreadable is PAUSED). In `run.mjs`, after `checkCapability` and the context read and before the `claude` spawn, in triage or pilot with an issue subject: `preModelCheck`; a rejection gives `stop('deferred: <CODE> <reason>')` and `rejected=<CODE>`; a rate-limit error (`-> 403` or `-> 429` with "rate limit" in the message) gives `stop('deferred: API budget exhausted')`. In `route.mjs`, a start-comment error carrying `rejection` sets `wake=[]`, prints `rejected=<code>` and returns; other errors stay non-fatal. `record-local` both files with `--id L4 --why "pause and approval rechecked before the model; a refused start comment stops the wake (FR-41.2)"`.
3. **Goldens** must not change (the trace fixtures have no pause variable); a diff returns `blocked`.
4. **Check:** full suite; the `N1` budgets still pass (the admission pause read is in the route count).
5. **Revert proof:** remove the `preModelCheck` call; "pause after route" logs a `claude` spawn and fails.

**Commit:** `fix(factory): pause and approval are rechecked before the model runs (FR-41.2)`

### FR-33.3: Execution claim per approval generation

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-41.2 · **Worktree:** `fr-33-3` · **Branch:** `factory-replacement/FR-33-3-claim` · **Rules:** W5 1-13 and the review-2 rules · **Default coded:** D-FR29 (TTL)

**Files:** new `factory/cimmeria/claim.mjs`, `factory/cimmeria/lifecycle.mjs` (claims read from the comments admission already reads), `factory/cimmeria/policy.mjs` (the DUPLICATE_EVENT rule of § C20), `factory/cimmeria/policy.json` (`claim.ttlMinutes: 60`), `factory/cimmeria/entry.mjs` (post the claim after the route gate; seed the operation's live check with admission's state), `factory/cimmeria/pipeline.mjs` (a `seed(state)` method on the memoised check of § C18, so the claim write costs no approval re-read), `factory/cimmeria/guard.mjs` (`updateComment` in triage only for `subject.claim.id`), `factory/commands/run.mjs` (L4: second eligibility check), `factory/cimmeria/trace.mjs` (claim write in the route step), new `factory/tests/cimmeria/claim.test.mjs`, `review2-probes.test.mjs`, `review-probes.test.mjs` (P4, P5), `guard.test.mjs`, the two `traces/` goldens and their `expect.writes`.

1. **Tests first.** `claim.test.mjs`: format and parse round-trip; owner is the lowest unexpired claimed or recovering id; every derived state of § C20 with `FACTORY_NOW`. In `review2-probes.test.mjs`, the three `N3` tests; "two deliveries" seeds two unexpired claims (ids 10 and 11) for one generation and runs `run` for each: exactly one `claude` line in the stub log, and claim 11 is PATCHed to `state=superseded`. `guard.test.mjs`: `updateComment` of another comment id is refused in triage. P4 and P5 change from "forwarded 0" to "no `addLabels` or `removeLabel` write; the only write is the claim" (recorded deviation, [astra-review-2.md](worknotes/astra-review-2.md#design-rulings-for-the-passes)). Run; paste the failures.
2. **Implement** § C20's claim, admission and route parts, and in `run.mjs`, before `preModelCheck`: re-read the comments; if `subject.claim.id` is not the owner, PATCH it `state=superseded` and `stop('deferred: claim <id> lost to <owner id>')`. `record-local --dest factory/commands/run.mjs --id L4 --why "a run proceeds only while it owns the claim (FR-33.3)"`.
3. **Goldens** (rule 10). Expected diff, triage: the route step gains one write (the claim comment); `summary` forwarded and effective 3, `reads` per the new count; shadow: the same write as synthetic. Set `expect.writes` to 3 in triage.
4. **Check:** full suite; `N1` budgets pass; `cli-parity` still equal (the CLI route posts the same claim).
5. **Revert proof:** make the owner check always true; "two deliveries" logs two `claude` lines and fails.

**Commit:** `feat(factory): one execution claim per approval generation (FR-33.3)`

### FR-33.4: Labels first, completion marker last

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-33.3 · **Worktree:** `fr-33-4` · **Branch:** `factory-replacement/FR-33-4-publication-order` · **Rules:** W5 1-13 and the review-2 rules

**Files:** `factory/cimmeria/converge.mjs` (order and the claim PATCH), `factory/cimmeria/claim.mjs` (`completedBody`, `withheldBody`), `factory/cimmeria/pipeline.mjs` (gate rejection PATCHes `withheld`), `factory/cimmeria/lifecycle.mjs` (completion evidence is a completed claim; a hop-marker comment alone no longer counts), `factory/cimmeria/guard.mjs` (the own-claim predicate only, D5 of [W5c ruling 1](worknotes/W5c-ruling-1.md)), `factory/tests/cimmeria/converge.test.mjs`, `factory/tests/cimmeria/claim.test.mjs`, `factory/tests/cimmeria/guard.test.mjs`, `review2-probes.test.mjs` (if it would pass 500 lines, put the `N4` tests in a new `review2-publication.test.mjs` that imports `review2-helpers.mjs`), `review-probes.test.mjs` (P4, P5), the two `traces/` goldens.

1. **Tests first.** `N4 publication order: labels before the completion marker` and `N4 pause before labels, unpause, redelivery: the issue is not stranded` (pause set after the claim; apply forwards 0; unpause; apply again forwards labels then the PATCH; a redelivery then gives DUPLICATE_EVENT). `converge.test.mjs`: a plan of comment, removeLabel, addLabels is sent as removeLabel, addLabels, PATCH; a completed claim makes a replay forward 0; with no claim the comment is posted last. P4 and P5: the claim and its `withheld` PATCH, no plan effect (forwarded 2). Run; paste the failures.
2. **Implement** § C20's publication order. The effect key and marker (C13) are unchanged; the donor's 6-effect plan test stays green. When the comment effect is dropped (DUPLICATE_EFFECT, or converged) and a claim exists, the claim is still PATCHed to `state=completed` (body: "already published"), so a claim never stays open because its text was a duplicate; add a `converge.test.mjs` case for it. A `withheld` or `completed` PATCH refused by a pause is not retried: the claim expires with the TTL (W5c ruling 1, D1). **D5 (W5c ruling 1):** `claim.mjs` exports `ownClaimWrite(subject, op, path)`. It returns true only when `op === 'updateComment'`, `subject.claim.id` is a positive integer, and the query-stripped path matches `/issues/comments/(\d+)$` with that number. `guard.mjs` `claimPatch` keeps its `mode === 'triage'` test and calls it, and so does `pipeline.mjs` `ownClaim`; no other caller decides own-claim. Tests first: `claim.test.mjs` true for the own id, false for another id, for `/issues/comments/<id>9`, for `/repos/o/r/issues/comments/55?a=/issues/comments/<id>` (the query ends with the own id, but the path is comment 55), and for id 0; `guard.test.mjs` a PATCH of another comment id in triage is OP_NOT_ALLOWED. Revert proof: make the pipeline check `endsWith` again; a `pipeline.test.mjs` case with that query path, where the pipeline must not grant the own-claim exemption, fails.
3. **Goldens** (rule 10). Expected diff, triage: apply's writes become `addLabels` then `PATCH /issues/comments/<claim id>` (body with the triage text, markers and `state=completed`); forwarded stays 3. Shadow: the same order, synthetic.
4. **Check:** full suite; `N1` budgets and `cli-parity` green. D2 (W5c ruling 1): `N1 fresh triage` prints `reads=12 writes=3` before and after, so this pass adds 0 requests to the fresh path. If it grows, stop and return `blocked` with the counts; do not tighten 15 and do not reuse admission's pause read. The W5c `review2-claim.test.mjs` tests stay green.
5. **Revert proof:** keep plan order; the order test fails.

**Commit:** `fix(factory): publish labels first and the completion marker last (FR-33.4)`

### FR-33.5: Recovery from an interrupted publication, with failure injection

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-33.4 · **Worktree:** `fr-33-5` · **Branch:** `factory-replacement/FR-33-5-recovery` · **Rules:** W5 1-13 and the review-2 rules

**Files:** `factory/cimmeria/policy.mjs` (an Interrupted generation is admitted with `subject.recover = { claimId, attempt }`), `factory/cimmeria/entry.mjs` (a recovery posts a **new** claim, `state=recovering`, `attempt` = the generation's highest attempt + 1; `subject.claim` is the new claim; the expired claim is never PATCHed; [W5c ruling 1](worknotes/W5c-ruling-1.md)), `factory/cimmeria/claim.mjs` (`postClaim(gh, { ..., state, attempt })` options, defaults `claimed` and 1), `factory/commands/run.mjs` (L4: with `subject.recover` and a `--result <file>`, copy it to the output, `record('result', 0)` with the summary line "recovered from the preserved result", no spawn; the ownership check is unchanged and tests the new claim), `factory/commands/apply.mjs` is **not** touched (no `recovering` PATCH; FR-33.4's completing PATCH targets `subject.claim.id`, the recovery claim), `factory/cimmeria/pipeline.mjs` (after a failed write, re-run `converge` once and continue with what is still missing; a second failure throws), `factory/cimmeria/fake-github.mjs` (`ambiguousWrites [{ op, nth }]`: apply the write, then throw `-> 502`; `afterWrite [{ op, nth, mutate }]`: apply a C6a mutation after that write), `factory/cimmeria/trace.mjs` (event flag `recover: true`; event field `now`, set as `FACTORY_NOW` for that event and restored after it; the route step posts the same recovering claim as `entry.mjs`, so `cli-parity` holds; a final `reconcile` step with the claim state), `review2-probes.test.mjs`, new fixtures `factory/tests/fixtures/cimmeria/publish/interrupt-{after-result,after-first-remove,after-add,after-marker,ambiguous}.json`.

1. **Tests first.** The five remaining `N4` tests, one fixture each (start from `converge-conflict` so there is a removal): interrupt by a pause mutation in `afterWrite`, unpause, then a `recover: true` event with the preserved result. Expect on recovery: after-result publishes all three effects with 0 model calls; after-first-remove sends addLabels and the PATCH; after-add sends the PATCH only; after-marker sends nothing; ambiguous reads the issue and comments before any retry and never sends a write twice. Each fixture's `reconcile` step shows Interrupted before recovery and Completed after. No preserved result means a new attempt with one model call (assert through `run`). A `recover: true` event carries `now` past the first claim's `exp` (a recovery before expiry is DUPLICATE_EVENT by design, W5c ruling 1). Add `N4 recovery posts a new recovering claim and never edits the expired one`: after recovery the generation has two claims, the first still `claimed` with its original body, the second `completed` with `attempt=2`. Revert proof: PATCH the expired claim instead; that test fails, and so does `N2 pause after the claim: after the claim TTL a redelivery wakes once and reaches the model once`. Run; paste the failures.
2. **Implement.** `record-local` `run.mjs` only, with `--id L4` and the full combined text (FR-30: append, never replace), that is, the current `localWhy.L4` for `factory/commands/run.mjs` in `factory/upstream/batches/FR-15.json` (after the W5c fix it ends `...; the pre-model check runs in shadow too (W5c ruling 1)`), followed by `; recover an interrupted publication from the preserved result (FR-33.5)`. Read the current text from the file; do not retype it from here. In R1 the preserved result is the `--result` file; R3 stores it as a workflow artifact (write that in the report as an R3 entry condition).
3. **Goldens** must not change; the new fixtures have `expect` blocks only.
4. **Check:** full suite; `N1` budgets and `cli-parity` green. D2 (W5c ruling 1): `N1 fresh triage` prints `reads=12 writes=3` before and after (recovery adds 0 requests to the fresh path); if it grows, stop and return `blocked` with the counts. The W5c `review2-claim.test.mjs` tests stay green.
5. **Revert proof:** skip the re-converge after a failed write; the ambiguous fixture sends a write twice and fails.

**Commit:** `feat(factory): recover an interrupted publication without a second model call (FR-33.5)`
