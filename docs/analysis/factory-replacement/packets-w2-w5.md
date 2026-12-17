# factory-replacement: work packets (waves 2-4, 5c and close-out)

> **Type:** Reference · **Audience:** packet-coder, rust-gameserver-dev, documentation-writer, packet-reviewer · **Updated:** 2026-12-16
> **Companions:** [rules, contract, wave 1](work-packets.md), [wave 5a](packets-w5a.md), [wave 5b](packets-w5b.md), [ledger](README.md), [resume card](RESUME.md)

The dispatch rules, rules 1-10 and contract § C1-C8 are in [work-packets.md](work-packets.md). Every packet here inherits them, and the reviewer checks them. The "import steps" are the common steps at the top of wave 2.

## Wave 2: import the engine libraries (6 packets)

**Merge order:** FR-07 and FR-08 in parallel, then FR-09, then FR-10, FR-11 and FR-12 in parallel.

**Common steps for the import packets (FR-07, FR-08, FR-10, FR-11 and FR-12):**

1. Run `Set-Location <wt>; node factory/upstream/sync.mjs import --donor <donor> --batch FR-NN`.
2. Run `Set-Location <wt>; npm run test:factory` and sort each failure:
   - **(a) a donor path or helper problem:** add a T5 `replace` or a T6 split adjustment in your batch's `overrides`, then re-run `import`.
   - **(b) the case reads a deferred or dropped file** (`.github/workflows/factory*.yml`, `docs/factory.md`, `plugins/`, `scripts/`, `Source/`, `lore-manifest.json`, `factory/milestone.json`, `factory/perf-budget.json`): add a T4 `skip` with `why: "R3: reads <file>"`, or `"Skid-only: <file>"`.
   - **(c) the case asserts a donor default that L1 changes:** add a T4 `skip` with `why: "L1: <change>"`.
   - **(c2) the case spawns or imports `factory/cli.mjs`** (it arrives in FR-15/FR-16; ruling [worknotes/FR-11.md](worknotes/FR-11.md)): add a T4 `skip` with exactly `why: "CLI: spawns factory/cli.mjs; FR-27 re-enables"`, and keep the file in your batch. Never split a file under 700 lines to move one case out (D-FR4). Move the whole file instead only if it imports `cli.mjs` at top level, or if more than half its cases need the CLI: remove it from your `tests`, `overrides` and `hashes`, delete it, and append its name to the `tests` list of `factory/upstream/batches/FR-21.json`. That one append is the only edit allowed to another batch file.
   - **(c3) the case fails only on the Windows host** (ruling [worknotes/FR-14.md](worknotes/FR-14.md)). The cause must be on this closed list: (1) `EPERM` from `symlinkSync`; (2) the case sets an exec bit with `chmodSync` and asserts that git recorded a mode (`100755`, a mode change); (3) the case writes a `#!/bin/sh` shim, `chmodSync`s it and runs it, and the spawn fails on win32. Add a T5 `replace` (not a T4 skip, which skips on Linux too): `from` `test('<name>', () => {` (copy the exact case line), `to` `test('<name>', { skip: process.platform === 'win32' && 'HOST: win32 <cause>; runs on Linux CI' }, () => {`, and `why` the same `HOST: ...` text. A CRLF mismatch is never (c3): `setup.mjs` pins `core.autocrlf=false`, so a CRLF failure is (d).
   - **(d) anything else** is a real defect. Do not skip it: stop and return `blocked`, with the case name and the error.
   - **CLI pre-check:** run `Set-Location <wt>; git grep -n "cli.mjs" -- <your batch's test files>` and sort every hit that spawns or imports the CLI under (c2) before you run the suite. A comment or a string assertion that only names `cli.mjs` is not a hit. The donor scan on 2026-12-16 found CLI spawns only in `infra-wiring` (FR-09) and `review-threads` (FR-11); the FR-10, FR-12, FR-13 and FR-14 tests have none.
3. Finish with `sync.mjs check` and `npm run test:factory` both green, and no edits outside `factory/lib`, `factory/schemas`, `factory/tests` and your batch file (FR-07 and FR-08 also make the `.gitignore` edit in their section; a (c2) whole-file move also appends to `FR-21.json`; FR-14 also edits `setup.mjs` and `cimmeria/scaffold.test.mjs`).
   - Before you commit, run `Set-Location <wt>; git check-ignore -v factory/lib/<any imported lib>.mjs`. It must print nothing; an ignored lib would silently drop out of the commit.
4. In the report, give the skip count by reason and the pass count.

### FR-07: Import batch A1, the leaf libraries

**Host:** windows · **Agent:** packet-coder · **Depends on:** W1 · **Worktree:** `fr-07` · **Branch:** `factory-replacement/FR-07-import-a1` · **Rules:** 1-5, 7-9

Run the common steps for batch FR-07 (15 libs, 14 tests, the `factory-metrics` fixtures). This batch imports nothing outside itself.

- **`republish` test moved to FR-21** (ruling [worknotes/FR-07.md](worknotes/FR-07.md)). Its spawn cases need `factory/cli.mjs` (FR-15/FR-16) and one case needs `lib/routes.mjs` (FR-09). FR-07 also adds `"republish"` to the `tests` list of `factory/upstream/batches/FR-21.json`; this is the only edit to another batch file.
- **`.gitignore`:** the root rule `lib/` ignores `factory/lib/`. Add `!factory/lib/` and `!factory/lib/**` on two lines directly after `!tools/ContentEditor/ui/src/lib/**`. FR-08 adds the same two lines in the same place, so the merge is clean.
- **Expected `npm run test:factory`:** 243 tests, 237 pass, 6 skipped (R3: 6), 0 fail.

**Commit:** `feat(factory): import donor leaf libraries (FR-07)`

### FR-08: Import batch A2, the Cimmeria config and config leaves

**Host:** windows · **Agent:** packet-coder · **Depends on:** W1 · **Worktree:** `fr-08` · **Branch:** `factory-replacement/FR-08-import-a2` · **Rules:** 1-5, 7-9

1. Run the common steps for batch FR-08 (14 libs, 18 schemas, 2 tests). If `.gitignore` still lacks the `factory/lib` lines, add them exactly as FR-07 does (two lines, `!factory/lib/` and `!factory/lib/**`, directly after `!tools/ContentEditor/ui/src/lib/**`).
2. Edit `factory/lib/config.mjs` for L1, exactly as follows:

   ```js
   export function factoryBotLogin(env = process.env) {
     return env.FACTORY_BOT_LOGIN || null; // Cimmeria: no default; unset means no factory actor (D-FR5)
   }
   // in autofixUsers:
   const list = env.FACTORY_AUTOFIX_USERS?.trim() || ''; // Cimmeria: no FACTORY_REVIEWERS fallback (D-FR6)
   // and
   export const INCREMENTAL_REVIEW_ENABLED = false; // Cimmeria: full review only (D-FR7)
   ```

   Replace the incremental-review doc comment above the flag with one line: `Off in Cimmeria (D-FR7).`
3. Run `node factory/upstream/sync.mjs record-local --dest factory/lib/config.mjs --id L1 --why "bot login fails closed; no reviewer autofix fallback; incremental review off"`.
4. Write `factory/tests/cimmeria/config-profile.test.mjs`. It asserts:
   - `factoryBotLogin({})` is `null`;
   - `autofixUsers({ FACTORY_REVIEWERS: 'a' })` is `[]`;
   - `INCREMENTAL_REVIEW_ENABLED` is `false`;
   - `MAX_HOPS` is 5 and `MAX_FIX_ROUNDS` is 7.

   Reverting L1 fails the first three.

**Commit:** `feat(factory): import config leaves with the Cimmeria config profile (FR-08)`

### FR-09: Import batch B1, the core libraries and the effects split

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-07, FR-08 · **Worktree:** `fr-09` · **Branch:** `factory-replacement/FR-09-import-b1` · **Rules:** 1-5, 7-9

1. Run the common steps for batch FR-09.
2. **The effects split (L2).** `effects.mjs` imports at 726 lines.
   - Move the declarations from the top of the file through `pushTarget` (donor lines 1-99: loreRecord, signed, IMPLEMENTER_FOR, nextSteps, allowedLabels, isFactoryBranch, IMPLEMENTERS, pushMode, pushPlan, pushTarget), with their imports, into `factory/lib/effects-common.mjs`.
   - `effects.mjs` imports what it uses and re-exports every moved export: `export { ... } from './effects-common.mjs';`.
   - Both files must end up at most 700 lines, with no behavior change.
3. Run `record-local --dest factory/lib/effects.mjs --dest factory/lib/effects-common.mjs --id L2 --why "split over the 700-line cap"`. Then check that `exports` holds every donor export name of `effects.mjs`; the export-parity test enforces it.
4. If the `github.mjs` and `effects.mjs` import cycle misbehaves after the split, keep the donor's import order. Do not restructure.

**Commit:** `feat(factory): import core libraries; split effects (FR-09)`

### FR-10: Import batch B2, decompose and the core tests

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-09 · **Worktree:** `fr-10` · **Branch:** `factory-replacement/FR-10-import-b2` · **Rules:** 1-5, 7-9

Run the common steps for batch FR-10 (1 lib, 7 tests, the `dependency-55` fixture). The T7 login rewrite affects `decompose` and `route-decompose`. If an assertion compares a login literally, it now reads `fixture-maintainer` on both sides, so fix nothing by hand.

- **CLI pre-check (rule c2):** none of the 7 tests spawns the CLI (`dependency-55` only names it in a comment). Coded at fa7ff15f6 before the ruling, and unaffected; a fix pass that re-imports runs the pre-check again.

**Commit:** `feat(factory): import decompose and core route tests (FR-10)`

### FR-11: Import batch C1, the GitHub-side libraries

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-09 · **Worktree:** `fr-11` · **Branch:** `factory-replacement/FR-11-import-c1` · **Rules:** 1-5, 7-9

Run the common steps for batch FR-11 (5 libs, 5 tests). `review-threads` is about 550 lines and stays whole (rule 5).

- **CLI case (rule c2, ruling [worknotes/FR-11.md](worknotes/FR-11.md)):** in `overrides["factory/tests/review-threads.test.mjs"]`, add a `skip` for `apply --dry-run lists a reviewer\'s thread work from --threads without touching GitHub` with `why: "CLI: spawns factory/cli.mjs; FR-27 re-enables"`. T4 matches the source text, so the JSON value keeps the backslash: `reviewer\\'s`. Do not edit `FR-21.json`.
- **Expected `npm run test:factory`:** 594 tests, 563 pass, 31 skipped, 0 fail. FR-11's own skips: R3: 1, CLI: 1.

**Commit:** `feat(factory): import ready, merge-only, verify-gh and evidence (FR-11)`

### FR-12: Import batch C2, scorecard, finalize and review wiring

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-09 · **Worktree:** `fr-12` · **Branch:** `factory-replacement/FR-12-import-c2` · **Rules:** 1-5, 7-9

Run the common steps for batch FR-12 (4 libs, 3 tests). `review-wiring` has no test here; its test needs the CLI and is in FR-20.

- **CLI pre-check (rule c2):** `finalize`, `report-files` and `scorecard-gh` do not reference `cli.mjs`. Coded at a59d6f5ab before the ruling, and unaffected; its review goes on unchanged.

**Commit:** `feat(factory): import scorecard-gh, finalize, report-files, review-wiring (FR-12)`

## Wave 3: remaining libraries, CLI split, policy and guard (6 packets)

**Merge order:** FR-13 and FR-14 in parallel. FR-15, then FR-16. FR-17, then FR-18. The three chains are independent.

**Interim cap exception:** `factory/cli.mjs` may be over 700 lines on `fr-main` between FR-15 and FR-16. FR-16 must end that.

### FR-13: Import batch D1, reconcile

**Host:** windows · **Agent:** packet-coder · **Depends on:** W2 · **Worktree:** `fr-13` · **Branch:** `factory-replacement/FR-13-import-d1` · **Rules:** 1-5, 7-9

Run the import steps for batch FR-13 (2 libs, 3 tests, the `reconcile` fixtures).

- **Milestone cases:** `reconcile-gh` reads `factory/milestone.json`, which is dropped. Skip any case that needs that file with `why: "Skid-only: factory/milestone.json"`. Do not create the file.

**Commit:** `feat(factory): import reconcile (FR-13)`

### FR-14: Import batch D2, checkpoints

**Host:** windows · **Agent:** packet-coder · **Depends on:** W2 · **Worktree:** `fr-14` · **Branch:** `factory-replacement/FR-14-import-d2` · **Rules:** 1-5, 7-9

Run the import steps for batch FR-14 (5 libs, 6 tests).

- **Host failures (ruling [worknotes/FR-14.md](worknotes/FR-14.md)):** the 2 CRLF cases in `checkpoint-restore` are fixed by pinning `core.autocrlf=false` in `factory/tests/setup.mjs`, guarded by a new case in `factory/tests/cimmeria/scaffold.test.mjs`. The symlink case and the 2 file-mode cases in `checkpoint-resolve` get (c3) T5 entries. The worknote gives the exact code and JSON. These two Cimmeria-owned files are FR-14's only edits outside the import.
- **Expected `npm run test:factory`:** 800 tests, 760 pass, 40 skipped, 0 fail. FR-14's own skips: R3 1, HOST 3.
- **Live contract test:** `checkpoint-live-contract` must make no network call. If it tries one, the setup `fetch` throws. Skip such a case with `why: "R3: live GitHub"`.

**Commit:** `feat(factory): import checkpoint libraries (FR-14)`

### FR-15: Import the donor CLI and split it, part 1

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** W2 · **Worktree:** `fr-15` · **Branch:** `factory-replacement/FR-15-cli-split-1` · **Rules:** 1-5, 7-9

1. Run `sync.mjs import --donor <donor> --batch FR-15`. This copies the transformed `cli.mjs` (2157 lines) into `factory/cli.mjs`.
2. **Line ranges.** The ranges below refer to the donor file at the pin. Move each block to the nearest top-level declaration boundary; never cut inside a function.
3. **Create `factory/commands/shared.mjs`.** Move these into it, exported:
   - **Helpers:** `args`, `setOutput`, `summary`, `readJson` and `parseWake`.
   - **Root path:** `ROOT`, recomputed two levels up as `resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')`.
   - **Small helpers:** `tryClient`, `runUrlOf`, the git helpers (donor lines about 1450-1475) and `recordFailure` / `recordingFailures`.
   - **The client seam:**

     ```js
     let factory = () => client();
     export function setClientFactory(fn) { factory = fn || (() => client()); }
     export function ghClient() { return factory(); }
     ```

     Replace every `client()` call in the moved code, and in the code that stays, with `ghClient()`. Afterwards `client(` appears only in `shared.mjs`. Check with `git grep -n "client()" -- factory/commands factory/cli.mjs`.
4. **Split the command code into three modules:**

   | File | Donor lines |
   |---|---|
   | `factory/commands/route-context.mjs` | about 103-291 and 506-627 (route context builders) |
   | `factory/commands/route.mjs` | about 292-505 (`cmdRoute` and helpers) |
   | `factory/commands/run.mjs` | about 628-1022 (`cmdRun`, perf preflight, result handling) |

   - **Imports and re-exports:** each module imports exactly what it uses, and `cli.mjs` re-exports their exports.
   - **perfPreflight:** it reads `factory/perf-budget.json`, which is dropped. Keep the code, and make it treat a missing file as "no budget": add a T5 `replace` only if the donor throws. Record it under L3.
5. **Record the hand split:** run `sync.mjs record-local --dest factory/cli.mjs --dest factory/commands/shared.mjs --dest factory/commands/route-context.mjs --dest factory/commands/route.mjs --dest factory/commands/run.mjs --id L3 --why "split over the 700-line cap; client() behind ghClient()"`. The batch `exports` for `factory/cli.mjs` must list all 30 donor exports.
6. **Test:** write `factory/tests/cimmeria/cli-exports.test.mjs`. It imports `factory/cli.mjs`, asserts that the 30 names exist, and asserts that `setClientFactory(() => fake)` makes `ghClient()` return `fake`.
7. **Check:** `npm run test:factory` is green, and every new file is at most 500 lines.

**Commit:** `refactor(factory): import the donor CLI; split shared, route and run (FR-15)`

### FR-16: CLI split, part 2

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-15 · **Worktree:** `fr-16` · **Branch:** `factory-replacement/FR-16-cli-split-2` · **Rules:** 1-5, 7-9

1. **Move the remaining command code**, keeping the boundary rule of FR-15:

   | File | Donor lines |
   |---|---|
   | `factory/commands/record.mjs` | 1023-1298 (checkpoint, record, scorecard, finalize) |
   | `factory/commands/apply.mjs` | 1299-1449 (apply) |
   | `factory/commands/branch.mjs` | 1482-1660 (bundle, push, dispatch, labels) |
   | `factory/commands/misc.mjs` | 1677-1821 (scope, ready, finish, dependency-probe) |
   | `factory/commands/republish.mjs` | 1863-2093 (republish, checkpoint-resolve, reconcile) |
   | `factory/commands/infra-escape.mjs` | 2094-2148 (infra, escape) |

   - **Leftover lines:** any lines not in a listed range (about 1476-1481 and 1661-1676) go to `shared.mjs` if they are helpers, else to the module that uses them.
2. **Drop the capture commands:** delete the 4 `capture-*` commands (about 1822-1862) and their imports of dropped libs, and remove them from `COMMANDS`.
3. **`factory/cli.mjs`** ends up at most 120 lines. It holds:
   - the imports;
   - `export * from` each command module (or named re-exports where a name would clash);
   - `COMMANDS`;
   - the donor entry block, unchanged except for the moved names.
4. **Record the move:** add every new destination to L3 with `record-local` (several `--dest`).
5. **Extend `cli-exports.test.mjs`:**
   - `COMMANDS` has exactly the donor keys minus the 4 `capture-*` keys.
   - Spawning `node factory/cli.mjs nosuch` exits non-zero. Use `execFileSync(process.execPath, ['--import', './factory/tests/setup.mjs', 'factory/cli.mjs', 'nosuch'])`.
6. **Check:** `npm run test:factory` and `sync.mjs check` are green, and no file under `factory/` is over 700 lines. Check with `Set-Location <wt>; Get-ChildItem factory -Recurse -File -Filter *.mjs | Where-Object { (Get-Content $_.FullName).Count -gt 700 }`, which must be empty.

**Commit:** `refactor(factory): finish the CLI split into command modules (FR-16)`

### FR-17: Cimmeria policy module

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-08 (in W2) · **Worktree:** `fr-17` · **Branch:** `factory-replacement/FR-17-policy` · **Rules:** 1-5, 7, 9

1. **Write `factory/cimmeria/policy.json`** with the defaults in § C4.
2. **Write `factory/cimmeria/policy.mjs`** exactly to § C4, in at most 400 lines.
   - It imports `policy.json` with `readFileSync`; do not use JSON import attributes.
   - It must not import `lib/github.mjs`.
3. **Write `factory/tests/cimmeria/policy.test.mjs`.** It needs at least one case per code, plus:
   - mode parsing, including `pilot` without `enabled` falling back to `off`;
   - the admit order (a bot sender on an un-opted issue gives BOT_LOOP, not NOT_OPTED_IN);
   - MODE_OFF making no gh call (a stub gh that throws on any call);
   - an approval lookup failure counting as UNAUTHORIZED_APPROVAL;
   - every `prohibitedPaths` entry rejecting a sample path, and `crates/x.rs` passing;
   - triage `gateEffects` keeping comment and `kind:bug`, and rejecting `close`, the label `factory:ready`, a comment on another issue, and a repeated hop marker;
   - shadow keeping everything.
4. **Revert proof:** flip the default `mode` fallback to `shadow` and show the MODE_OFF case failing.

**Commit:** `feat(factory): Cimmeria policy and rejection codes (FR-17)`

### FR-18: GitHub guard and fake GitHub

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-17, FR-09 · **Worktree:** `fr-18` · **Branch:** `factory-replacement/FR-18-guard-fake` · **Rules:** 1-5, 7, 9

1. **Read the client shape first.** Read the transformed `factory/lib/github.mjs`: the `client()` return shape (`repo`, `req`, `paged`, `upload`, `gql`) and the paths `execute` uses for each op. Every path `execute` can write must classify in `WRITE_ROUTES`; list the mapping in the report.
2. **Write `factory/cimmeria/guard.mjs`** per § C5, in at most 300 lines.
3. **Write `factory/cimmeria/fake-github.mjs`** per § C6, in at most 400 lines.
4. **Write `factory/tests/cimmeria/guard.test.mjs`:**
   - every `WRITE_ROUTES` row classifies, in both `{repo}` and `owner/name` path forms;
   - an unknown write throws OP_NOT_ALLOWED;
   - shadow records and does not forward;
   - triage forwards a comment on the subject and refuses another issue, a disallowed label and `upload`;
   - a GraphQL mutation is refused in triage.
5. **Write `factory/tests/cimmeria/fake-github.test.mjs`:**
   - each GET route;
   - FakeGitHubMiss on an unknown GET;
   - writes applied with deterministic ids.
   - **Execute coverage:** run donor `execute(guard(fake, shadowPolicy), effects)` over one effect of every op `execute` supports. The test is that no write escapes as unclassified.
6. **Revert proof:** remove one row from `WRITE_ROUTES` and show the coverage case failing.

**Commit:** `feat(factory): GitHub write guard and offline fake (FR-18)`

## Wave 4: CLI-dependent tests and policy wiring (5 packets)

**Merge order:** FR-19, FR-20, FR-21 and FR-27 in parallel, then FR-22. FR-19..21 each edit only their own batch file; FR-27 edits `FR-09.json`, `FR-11.json` and `manifest.json`, which no other W4 packet touches. FR-22 needs FR-16, FR-18 and FR-27.

**Common steps for FR-19, FR-20 and FR-21:**

1. Run the import steps for the batch.
2. **CLI paths:** these tests import `../cli.mjs` and some spawn `factory/cli.mjs`. If a case reaches `client()` without an injected gh, it gets the setup environment (no token, `CI=1`) and must fail closed. Fix it with a T5 `replace` that injects the test's fake gh, or via `setClientFactory`. Never let it reach the network.
3. **T6 splits:** pre-filled in FR-06. If a part fails with a ReferenceError, copy the missing helper into that part's header with T5.
4. **Host failures:** `review-run` (FR-20) and `checkpoint-resume-run` (FR-21) run a `claudeShim` (`#!/bin/sh` and `chmodSync`). If a case fails on win32 because the shim cannot run, sort it under (c3) cause 3, not (d). In a T6 part, the T5 `from` is the case line in that part.

### FR-19: Import CLI tests, part 1

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-16 · **Worktree:** `fr-19` · **Branch:** `factory-replacement/FR-19-cli-tests-1` · **Rules:** 1-5, 7-9

Batch FR-19: `factory` (3 parts), `amendments` (2 parts, the `amend-85` fixture), `work-package`, `run-queued`, `escape`, `infra` and `ready-job-isolation`.

- **Mid-file import:** `amendments` has an `import` at about line 854. Move it to the header with T5 before splitting.
- **The `escape` spawn test** runs `node factory/cli.mjs escape`. After T3 the path resolves from the repo root; keep it.

**Commit:** `test(factory): import CLI tests, part 1 (FR-19)`

### FR-20: Import CLI tests, part 2

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-16 · **Worktree:** `fr-20` · **Branch:** `factory-replacement/FR-20-cli-tests-2` · **Rules:** 1-5, 7-9

Batch FR-20: `verify` (2 parts), `review-wiring`, `review-audit`, `review-incremental`, `review-rerun`, `review-run` and `scorecard-recording`.

- **Incremental-review cases:** `review-incremental` cases that need `INCREMENTAL_REVIEW_ENABLED === true` are skipped with `why: "L1: incremental review off (D-FR7)"`. Count them in the report.
- **Verify cases:** `VERIFY_ENABLED` is false in the donor too, so expect no L1 skips there.

**Commit:** `test(factory): import CLI tests, part 2 (FR-20)`

### FR-21: Import CLI tests, part 3

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-16, FR-14 · **Worktree:** `fr-21` · **Branch:** `factory-replacement/FR-21-cli-tests-3` · **Rules:** 1-5, 7-9

Batch FR-21 (6 tests): `docs-pr-race`, `docs-batch`, `checkpoint-resume-run`, `checkpoint-pointer`, `infra-midrun` and `republish` (moved from FR-07; `FR-21.json` already lists it).

- **Spawn tests:** `checkpoint-pointer` and `infra-midrun` spawn the CLI. Add `--import ./factory/tests/setup.mjs` to their spawn args with T5 so the child process is network-free too.
- **`republish`:** 7 cases spawn `factory/cli.mjs republish` with `cwd` set to a temp dir, so a relative `--import` path fails there. Add these three T5 `replace` entries to `overrides["factory/tests/republish.test.mjs"]`, all with a `why`:
  1. `from` `const CLI = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'factory', 'cli.mjs');` `to` the same line with `'..', '..', 'factory', 'cli.mjs'` (T3 covers only a trailing `, '..')`).
  2. `from` `import { fileURLToPath } from 'node:url';` `to` `import { fileURLToPath, pathToFileURL } from 'node:url';`.
  3. `from` `[CLI, 'republish', ...args]` `to` `['--import', pathToFileURL(join(dirname(CLI), 'tests', 'setup.mjs')).href, CLI, 'republish', ...args]`.

  All 12 `republish` cases must pass here, with no skip. FR-22 later skips the 7 spawn cases with reason L4.

**Commit:** `test(factory): import CLI tests, part 3 (FR-21)`

### FR-27: Re-enable the CLI-skipped donor cases

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-16 · **Worktree:** `fr-27` · **Branch:** `factory-replacement/FR-27-cli-reenable` · **Rules:** 1-5, 7-9

W2 skipped donor cases that spawn `factory/cli.mjs` because the CLI did not exist yet (rule c2, ruling [worknotes/FR-11.md](worknotes/FR-11.md)). Now it does. Edit only `factory/upstream/batches/FR-09.json`, `factory/upstream/batches/FR-11.json`, `factory/upstream/manifest.json` and the two test files the imports rewrite.

1. **Find them:** `Set-Location <wt>; Select-String -Path factory/upstream/batches/*.json -Pattern '"CLI: spawns'`. Expect 1 (FR-11). FR-09's 3 `the infra CLI ...` cases in `infra-wiring` are the same kind under an older reason (L5, step 3). Any other hit: treat it like step 2, in its own batch file.
2. **FR-11, `review-threads`** (no local changes, so no `--force`):
   - In `overrides["factory/tests/review-threads.test.mjs"]` remove the `CLI:` skip and add this `replace`: `from` `join(ROOT, 'factory', 'cli.mjs'), 'apply',` `to` `'--import', new URL('./setup.mjs', import.meta.url).href, join(ROOT, 'factory', 'cli.mjs'), 'apply',` with `why: "CLI: preload setup.mjs so the spawned CLI is network-free"`.
   - Run `Set-Location <wt>; node factory/upstream/sync.mjs import --donor <donor> --batch FR-11`.
3. **FR-09, `infra-wiring`** (FR-09 holds the L2 split of `effects.mjs`, so the import needs `--force`, and `--force` overwrites `effects.mjs` with the unsplit donor file):
   - In `overrides["factory/tests/infra-wiring.test.mjs"]` remove the 3 skips whose `test` starts with `the infra CLI`, and remove that override's `local` and `localWhy` keys. Add this `replace`: `from` `spawnSync('node', [cli, 'infra',` `to` `spawnSync('node', ['--import', new URL('./setup.mjs', import.meta.url).href, cli, 'infra',` with the same `why` (T5 replaces all 7 occurrences).
   - In `manifest.json` remove the `L5` key from `localChanges`.
   - Run `Set-Location <wt>; node factory/upstream/sync.mjs import --donor <donor> --batch FR-09 --force`.
   - Then restore the split at once: `Set-Location <wt>; git checkout -- factory/lib/effects.mjs; node factory/upstream/sync.mjs record-local --dest factory/lib/effects.mjs --id L2 --why "split over the 700-line cap"`.
   - **Gate:** `git diff --stat` lists only the 3 JSON files and the 2 test files, and `git diff factory/upstream/batches/FR-09.json` changes only the `infra-wiring` override and its `hashes` entry. If not, `git checkout --` those files and return `blocked`.
4. **Check:** `sync.mjs check` and `npm run test:factory` green; the 4 re-enabled cases pass with no skip, and the suite's skip count drops by exactly 4.
5. **Report:** the 4 case names with pass status, the before and after skip counts, and the gate output.

**Test type:** tooling unit (the re-enabled donor cases are the tests). **Commit:** `test(factory): re-enable the CLI-skipped donor cases (FR-27)`

### FR-22: Wire policy and guard into the CLI; trace command

**Host:** windows · **Agent:** rust-gameserver-dev · **Depends on:** FR-16, FR-18, FR-27 · **Worktree:** `fr-22` · **Branch:** `factory-replacement/FR-22-wiring-trace` · **Rules:** 1-5, 7-9

1. **`ghClient()` in `shared.mjs`** follows § C5. Default factory:
   - `loadPolicy()`.
   - In mode off, throw `PolicyRejection(MODE_OFF)`; `client()` is never called.
   - Otherwise `guard(client(), policy, { subject: currentSubject(), onWrite: logWrite })`.
   - `onWrite` prints one `::notice::factory write <op> <method> <path> sent=<bool>` line, with no body.
   - `setClientFactory` still overrides everything (the test seam).
2. **The `cli.mjs` entry:**
   - Before dispatch, call `enforceEntry(command, loadPolicy())`. On a rejection, print `factory rejected <code>: <reason>`, set the output `rejected=<code>` and exit 0. A rejection is a decision, not a crash.
   - `route` in mode off sets `wake=[]` and `count=0` and exits 0 without reading the event file.
   - Every other mode passes the route's wake list through `filterWake` before `setOutput`.
3. **Trace runner.** Write `factory/cimmeria/trace.mjs` with `export async function runTrace(fixture)`, implementing § C7. It runs these steps, using the fixture's `env` (not `process.env`):
   - `enforceEntry(fixture.command || 'route')`;
   - `admit`;
   - donor `route()`;
   - `gateDecision` and `filterWake`;
   - `acceptResult` on `fixture.result` for the first kept wake (if the result is null, stop after route);
   - `planEffects`;
   - `gateEffects`;
   - donor `execute(guard(createFakeGitHub(state), policy, { subject, onWrite }), kept)`.

   Sort keys recursively. In at most 300 lines.
4. **Trace command.** Write `factory/commands/trace.mjs` (`cimmeriaOwned`), adding `trace` to `COMMANDS`. Usage: `node factory/cli.mjs trace --fixture <path> [--out <path>]`. It prints the JSON, or writes it with LF.
5. **Goldens.** Write the fixtures `factory/tests/fixtures/cimmeria/traces/triage-opted-in.json` and `shadow-opted-in.json`. Both are maintainer-labelled issue 12 with a complete body; their triage result adds `kind:bug` and posts a comment.
   - Generate their `.trace.json` goldens with the command.
   - Check the goldens by hand against § C7: triage has 2 writes with `sent: true`, shadow has 2 with `sent: false`.
6. **Write `factory/tests/cimmeria/trace.test.mjs`:**
   - each golden is reproduced byte-for-byte;
   - `FACTORY_MODE` unset makes the `route` entry print `wake=[]`;
   - `ghClient()` in mode off throws MODE_OFF and never calls `client()`, proved with a `client` spy installed via module mock or an env trap. A `GH_TOKEN` getter that throws if read is acceptable.
   - Spawning `node --import ./factory/tests/setup.mjs factory/cli.mjs push` gives `rejected=UNSUPPORTED_COMMAND`, and so does `republish`.
7. **Record the wiring:** run `record-local` for `shared.mjs` and `cli.mjs` with id L4.
   - **Donor cases that L4 breaks:** `republish` is in `deniedCommands`, so the 7 spawn cases in `factory/tests/republish.test.mjs` (every case whose name starts with `refuses`) now exit 0 with `rejected=UNSUPPORTED_COMMAND`. Add a T4 `skip` for each in `factory/upstream/batches/FR-21.json` with `why: "L4: republish is a denied command (UNSUPPORTED_COMMAND)"`, then re-run `sync.mjs import --donor <donor> --batch FR-21`. The other 5 `republish` cases must still pass.
   - Apply the same rule to any other donor spawn case whose command is in `deniedCommands`, in the batch file that owns it. Any other new failure is a real defect: stop and return `blocked`.
   - The 4 cases FR-27 re-enabled (`infra` x3 in `infra-wiring`, `apply --dry-run` in `review-threads`) run commands that are not denied and are offline, so they must still pass after the wiring (§ C4: mode off is enforced at `ghClient`).
   - Report the L4 skip count.
8. **Revert proof:** remove the `filterWake` call and show a golden diff, or the entry test, failing.

**Commit:** `feat(factory): wire policy and guard into the CLI; offline trace (FR-22)`

## Wave 5c and 5d: review-2 passes, rejection cases, reference scan, capabilities, skips, docs (12 packets)

> **Amended 2026-12-16** after the first independent review ([worknotes/astra-review.md](worknotes/astra-review.md)), and again after the second ([worknotes/astra-review-2.md](worknotes/astra-review-2.md)). The original wave 5 (FR-23, FR-24, FR-25) runs after waves 5a and 5b, with the new packets FR-40, FR-35 and FR-39 and the review-2 passes FR-38.2, FR-33.2, FR-34.2, FR-41.2 and FR-33.3 to FR-33.5, whose specs are in [packets-w5b.md](packets-w5b.md#review-2-passes-w5c-and-w5d). Every packet follows the [W5 rules 1-13](packets-w5a.md#w5-rules-every-w5a-w5b-and-w5c-packet-the-packet-carries-these-claudemd-is-not-read); the brief pastes them, so the per-packet "Rules" lines below name W5 rules.

**W5c (6). Base:** `fr-main` after FR-36 (with its addendum) and the W5b wave review. **Merge order:** FR-38.2 and FR-40 in parallel (merge in that order); then FR-33.2 (after FR-40: both record L4 hashes in `FR-15.json`); then FR-34.2; then FR-41.2; then FR-33.3. FR-38.2 touches no factory file and may merge at any point in the wave. One wave review of the W5c diff follows.

**W5d (6). Base:** `fr-main` after the W5c wave review. **Merge order:** FR-33.4; then FR-33.5; then FR-24, FR-23 and FR-35 in parallel (merge in that order); then FR-25. One wave review of the W5d diff follows.

**Sign-off:** FR-39 on the reviewed tip; then the campaign review (brief below); then FR-26. If the campaign review's fixes change code, FR-39 runs again before FR-26.

**Delivery:** every wave integrates on `fr-main` with no-ff merges; no per-packet PRs. The campaign ships as one PR from `fr-main` after D-FR15 and D-FR24 (D-FR13).

**Campaign review brief, amended:** besides the whole `fr-main` diff against the rollback SHA, the reviewer (1) reads every change to `policy.json`, `paths.json`, `skip-registry.json`, a batch file's T4 or T5 entries, or `manifest.json` `localChanges` together with the commit that made it; (2) for each local-change id L1, L4, L6 and L7 checks that the recorded diff matches the behaviour test that names it (the packet's revert proof). A hash match or an L-id alone is not accepted as proof of equivalence; and (3) for every row of [astra-review-2.md](worknotes/astra-review-2.md) checks that its regression tests exist under the exact names, pass, and that at least one per finding fails when its pass's revert proof is applied (N1 to N6).

### FR-23: Rejection fixtures

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-33.5 (W5d) · **Worktree:** `fr-23` · **Branch:** `factory-replacement/FR-23-rejections` · **Rules:** W5 1-13

> **Amended 2026-12-17** by the [FR-23 ruling](worknotes/FR-23.md) after the dry run on fr-main `483d4dc89`: `malformed_result` forwards 1, `op_not_allowed` yields two codes, `duplicate_effect` uses the plan's real markers and the trace lists gate drops, and the claimed-duplicate row takes its clock from the event's `now`.

**Files:** 22 new fixtures under `factory/tests/fixtures/cimmeria/rejections/`, new `factory/tests/cimmeria/rejections.test.mjs`, `factory/cimmeria/trace.mjs` (the gate step's `dropped` key only, step 3).

1. **Write 22 fixtures** in `factory/tests/fixtures/cimmeria/rejections/<code-lower>[-variant].json`, per § C6 and § C6a. Start each one from a copy of `traces/triage-opted-in.json` (which carries the opt-in label's `labeled` event since FR-29) and change only what the row says. Each sets `expect.rejections: ["<CODE>"]`, or the codes the row names. **`expect.writes` comes from the fixture's own trace**, never copied from the base: run `node factory/cli.mjs trace --fixture <file>` and use its `summary.forwarded`. Expected counts: an **admission** rejection (every row from `mode_off` to `unsupported_kind-conflicting`, and `unsupported_command`) forwards 0. A **gate** rejection (`op_not_allowed`, `label_not_allowed`) forwards exactly 2: the claim comment and its `state=withheld` PATCH, with no `addLabels` or `removeLabel` (C20). `malformed_result` is refused at the result step, before the plan and the gate. It forwards exactly 1, the claim comment, which stays `claimed` until its TTL: a run that ends without a valid result never completes or withholds the claim (W5c ruling 1 D1, FR-23 ruling item 1). `duplicate_effect` forwards 3. Any other count returns `blocked` with the trace.

   | File | Change from the base |
   |---|---|
   | mode_off | `FACTORY_MODE` removed |
   | paused | `FACTORY_PAUSED: "1"` |
   | bot_loop-sender | sender `type: "Bot"` |
   | bot_loop-marker | event `issue_comment.created` with a human sender; body contains `<!-- cimmeria-factory:hop=1 agent=triage round=0 -->` |
   | untrusted_actor | event `pull_request.opened`, `head.repo.fork: true` |
   | unsupported_route | event `pull_request.opened`, same-repo |
   | not_opted_in | labels `[]` and no `labeled` event |
   | unauthorized_approval | the opt-in `labeled` event's actor is `fixture-writer` (permission `write`) |
   | stale_approval | `issues.edited` with `changes.body.from` |
   | paused-variable | `state.variables.FACTORY_PAUSED: "1"` (the live variable, not the env; the trace reads exactly 1 request) |
   | unsupported_route-label | event `issues.labeled` for `area:x`; `summary.reads` is 0 (C18) |
   | stale_approval-closed | the live issue's `state: "closed"` (C19) |
   | duplicate_event | an existing comment by `cimmeria-factory[bot]` holds a claim marker (C20) for the current generation with `state=completed` |
   | duplicate_event-claimed | the same claim with `state=claimed`, `at=2026-12-16T09:00:00.000Z` and `exp=2026-12-16T10:00:00.000Z`; the fixture's `event` gains `"now": "2026-12-16T09:30:00.000Z"`. The trace reads the claim clock from the event's `now`, never from `env`, so the fixture has no `FACTORY_NOW` |
   | incomplete_packet | body `"todo"` |
   | unsupported_kind | adds label `kind:content` |
   | unsupported_kind-conflicting | adds labels `kind:bug` and `kind:chore` |
   | malformed_result | `result` without `summary` (a required field of the triage schema); the fixture's `event` gains `"now": "2026-12-16T10:00:00.000Z"` and `"reconcile": true` |
   | op_not_allowed | `result` `duplicate_of: 3`. The plan emits `addLabels ["duplicate"]` and `close`, and the atomic gate reports both: `expect.rejections: ["LABEL_NOT_ALLOWED", "OP_NOT_ALLOWED"]`, in that order |
   | label_not_allowed | `result` label `area:x` (not in `vocabulary.addable`) |
   | unsupported_command | `"command": "push"` |
   | duplicate_effect | an existing comment (id 2) by `cimmeria-factory[bot]` whose body is `Earlier triage.` followed by the two markers the plan's triage comment carries, each on its own line: `<!-- cimmeria-factory:hop=1 agent=triage -->` and `<!-- cimmeria-factory:effect=9572b9a209f7cf4f -->` (exact text, no `round=`; if the completing PATCH of your base trace carries a different effect marker, use that one and say so in the report). This is a **drop**, not a rejection, since FR-34: `expect.rejections: []`, `expect.dropped: ["DUPLICATE_EFFECT"]`, writes from its own trace (3: the claim, `addLabels`, the completing PATCH) |

2. **Write `factory/tests/cimmeria/rejections.test.mjs`.** For each file, `runTrace` gives exactly `expect.rejections` and, where set, `expect.dropped`. Compare both as arrays in trace order, and check that `summary.forwarded` equals `expect.writes`.
   - Rejection codes are collected in step order from: the `entry` or `admit` step's `rejection`; the `route` step's `rejected[]` and its `claim.error`; the `result` step's `rejection`; the `gate` step's `rejected[]`, in index order; and an `apply` or `replay` step's `error` other than `WRITE_FAILED`. Dropped codes come from the `gate` step's `dropped[]`. The forwarded ops are the `route` step's `claim.writes`, then the `apply` step's `writes`.
   - **Gate rows:** for the two gate rows the forwarded ops are `comment`, then `updateComment`.
   - **`malformed_result`:** the forwarded ops are exactly `comment`; no `plan`, `gate` or `apply` step exists; and the `reconcile` step has `state: "Running"` and one claim with `attempt: 1` and `state: "claimed"`.
   - **`duplicate_effect`:** through `runTrace(fixture, { onFake })`, the last write is the claim PATCH, and its body starts with `Factory execution already published.`.
   - **Coverage:** the files cover every `CODES` entry (18), counting both `expect.rejections` and `expect.dropped`, except PROHIBITED_PATH (covered by `paths.test.mjs`, FR-36) and UNSUPPORTED_CAPABILITY (covered by `capabilities.test.mjs`, FR-40). Name both in the assertion message.
3. **Expose the gate's drops in the trace** (`factory/cimmeria/trace.mjs`; the only production change, FR-23 ruling item 3). In `publish`, the `gateStep` object gains, after `rejected`: `...(gate.dropped.length ? { dropped: gate.dropped.map((d) => ({ index: d.index, ...rej(d.rejection) })) } : {})`. Use `rej`, not `reject`, because a drop does not count in `summary.rejections`. Change nothing else in the file.
   - Neither golden has a gate drop, so both must stay byte-identical: `git diff -- factory/tests/fixtures/cimmeria/traces/` must be empty, else return `blocked` (rule 10).
   - Paste `(Get-Content factory/cimmeria/trace.mjs).Count`.
4. **Check:** run `npm run test:factory` and paste the totals: 0 fail and no new skip. `cli-parity.test.mjs` is green. `N1 fresh triage` still prints `reads=12 writes=3`.
5. **Revert proofs** (run each, paste the failing names, restore before the next):
   - Remove the BOT_LOOP marker check in `policy.mjs`: `bot_loop-marker` fails.
   - Remove the `dropped` spread from `trace.mjs`: `duplicate_effect` fails.

**Commit:** `test(factory): rejection fixtures for every policy code (FR-23)`

### FR-24: Reference scan

**Host:** windows · **Agent:** packet-coder · **Depends on:** FR-33.5 (W5d; the scan's exact counts need the code to stop moving) · **Worktree:** `fr-24` · **Branch:** `factory-replacement/FR-24-reference-scan` · **Rules:** W5 1-13

1. **Write `factory/cimmeria/reference-allowlist.json`** as `[{ "path", "pattern", "count", "why" }]`, with one row per allowed hit.
   - Start empty, run the scan, then add a row for each legitimate hit with a reason. Examples: `gh` spawns inside `branch.mjs` push code, which the deny list makes unreachable; the `RUNNER_LABELS` in `routes.mjs`, which are inert.
2. **Write `factory/cimmeria/reference-scan.mjs`.** It exports `scan(root)`, which returns findings; at most 300 lines. Rules:
   - (a) no word under `factory/` whose lowercase sha256 is in the manifest `loginHashes`;
   - (b) `client(` only in `factory/commands/shared.mjs` and `factory/lib/github.mjs`;
   - (c) no `execFileSync|spawnSync|spawn|exec` of `gh`, `git push`, `pwsh` or `claude` outside the allowlist;
   - (d) no `skid-patrol`, `skid-factory` or `SKID_` under `factory/`, except `factory/upstream/` and the manifest;
   - (e) repo-wide, `git ls-files` content outside `docs/analysis/event-factory/` and `docs/analysis/factory-replacement/` contains no `tools/factory`, `.github/factory` or `factory-checks`;
   - (f) every allowlist row still matches exactly `count` hits, so stale rows fail;
   - (g) the string `authorization` (any case) appears under `factory/` only in `factory/lib/github.mjs` and tests;
   - (h) no `req(` or `fetch(` call under `factory/` (tests excepted) whose first URL argument is a string literal starting `http`;
   - (i) `setTransportFactory(` appears only in `factory/commands/shared.mjs` and under `factory/tests/`;
   - (j) `FACTORY_TEST_ORIGIN` never appears under `.github/`, and under `factory/` only in `factory/cimmeria/origin.mjs` and tests;
   - (k) no `.github/workflows/*.yml` has a `workflow_run` or `pull_request_target` trigger (the same check FR-38 tests, kept here so the scan alone proves it);
   - (l) `FACTORY_NOW` (the claim clock seam, C20) and `FACTORY_STUB_FETCH` never appear under `.github/`, and under `factory/` only in `factory/cimmeria/claim.mjs`, `factory/tests/cimmeria/stub/` and tests;
   - (m) the claim marker prefix `cimmeria-factory:claim` is formatted only in `factory/cimmeria/claim.mjs` (tests and fixtures excepted).
3. **Write `factory/tests/cimmeria/reference-scan.test.mjs`:** `scan()` on the tree finds nothing, and a temp tree with one planted hit per rule finds each one.
4. **Revert proof:** delete one allowlist row and show the rule (c) failure.

**Commit:** `test(factory): reference scan for logins, clients, origins and stale paths (FR-24)`

### FR-25: Factory documentation

**Host:** windows · **Agent:** documentation-writer · **Depends on:** FR-23, FR-24, FR-35 (W5d, merges last) · **Worktree:** `fr-25` · **Branch:** `factory-replacement/FR-25-docs` · **Rules:** W5 1-6, 8, 12, 13; lint with `npx --yes markdownlint-cli2 --no-globs <files>`

1. **Write `docs/architecture/factory.md`** (CRLF, at most 400 lines, with the standard `> **Type:**` header). Its sections:
   - what it is (a port of the Skid Patrol factory, pinned to the donor SHA);
   - the modes and why the default is off; a missing bot login forces off;
   - the § C1 layout, plus the W5 files (`lifecycle`, `pipeline`, `converge`, `origin`, `paths`, `agent-env`);
   - the pipeline: entry (command classes, § C12), admit (approval generations, § C9), route (no side effects before the gate outside pilot), gate, plan, atomic gate, converge, publish (live checks before every write, § C10);
   - **pause:** `FACTORY_PAUSED` (repo variable, failing closed; the env var is a second source) is checked at three points: admission, before the model runs (FR-41.2: a paused, closed, edited or demoted approval makes 0 model calls and records `deferred:`), and before every write, including replays and recovery runs; `FACTORY_MODE=off` stays the hard stop. This replaces FR-22 r2's "stops new routes only" line;
   - **approval record** (§ C19, D-FR28): what `inputHash`, `policyVersion` and the approved scope cover, what makes an approval stale, and that a new opt-in event is the reapproval;
   - **execution claim and publication** (§ C20): the claim marker, the persisted and derived states (Approved, Running or Publishing, Interrupted, Completed, Revoked, withheld, superseded), the TTL (D-FR29), labels first and the completion marker last, and recovery from the preserved result without a second model call (R3 keeps the result as an artifact);
   - **API budgets** (D-FR29): the per-flow limits, the operation cache boundary (approval once per operation, pause before every write), the `::notice::factory api` line each command prints, and the `deferred: API budget exhausted` stop;
   - the trusted origin (§ C11): only `https://api.github.com` by default, no token fallback, no redirects, uploads off;
   - the rejection codes table (18), from § C4 and § C4a;
   - the label vocabulary and path policy defaults (D-FR25, D-FR27), with readiness evidence;
   - required checks: the `factory` job inside the `ci` workflow, which `ci gate` needs (D-FR23); there is no separate factory workflow;
   - upstream sync (how to bump the pin, the transform list, local changes L1, L2, L3, L4, L6, L7 and the skip registry);
   - testing (`npm run test:factory`, traces and goldens, lifecycle and publish fixtures, the command matrix, the skip registry); `route --offline` in shadow or triage always rejects UNAUTHORIZED_APPROVAL, so use `trace --fixture` (FR-22 r2 D2);
   - what is not ported, and the deferrals with their entry conditions: R2 (role prompts carry docs-first, seeds-not-migrations, one worktree and test database per agent, the build lane); R3 (writer and schedule, a named App identity and a transition table for bot handoffs, per-issue concurrency);
   - "Activation is owner-only" with the open decisions D-FR18, D-FR19, D-FR21 to D-FR29.

   Use plain language and the present tense. State what is tested and what has never run live: nothing has run live.
2. **`docs/agents/doc-update-map.md`:** add a row for `factory/**` pointing to `docs/architecture/factory.md` and `factory/README.md`, and extend the `.github/workflows/test.yml` row (or add one) to say its `factory` job runs the factory suite. Remove any event-factory row.
3. **The CI workflow list:** find it with `git grep -n "markdownlint.yml" -- docs`, and add one line under the `test.yml` (`ci`) entry naming the `factory` job. Do not list `factory-tests.yml` (deleted in FR-38).
4. **Regenerate (rule 6)** if `docs/architecture/` has a generated index.
5. **Lint** every touched file.

**Tests:** none (docs). List the doc-update-map rows you touched in the report.

**Commit:** `docs(factory): architecture doc and doc-map rows for the Node factory (FR-25)`

## Close-out

### FR-26: Close out the campaign

**Host:** windows · **Agent:** documentation-writer · **Depends on:** W5c, W5d, FR-39 and a passed campaign review · **Worktree:** `fr-26` · **Branch:** `factory-replacement/FR-26-close-out` · **Rules:** W5 1-6, 12, 13; lint as in FR-25

1. **The ledger `README.md`:** set every packet's final status and record the `fr-main` head SHA, the test count and the skip counts by reason, owner and release condition (from `factory/upstream/skip-registry.json` and FR-39's `worknotes/signoff.md`). Mark every row of `worknotes/astra-review-2.md` resolved with its commit. Fold the FR-22 errata into the ledger (6 donor plan writes, 2 after FR-33, 3 with the claim after FR-33.3; the 8 L4 skips and their FR-35 internal tests; the route-decision gate; the D2 line; D3 superseded). Set the resume card state to "R1 complete, awaiting owner".
2. **`docs/project-status.md`:** one line, done once per campaign: the event factory was retired and the Node factory was ported, with tests, inert.
3. **Write `worknotes/issue-2351-note.md`:** a draft comment for #2351 saying which safeguards were carried (FR-03, FR-04, FR-38's trigger matrix), which were not, and why (D-FR11). It is not posted: D-FR16 is the owner's call.
4. **Write `worknotes/pr-body.md`:** a draft campaign PR body. It covers:
   - a summary;
   - tested vs never run live: the Node 22.22.0 sign-off run (FR-39), and the `HOST:` cases, which were never run on the Windows dev host; the PR's `factory` job in `ci` on Linux is their first run;
   - the sign-off table from `worknotes/signoff.md` (totals, skips by reason, attempted, forwarded and effective per fixture, replay and pause rows, the runner matrix);
   - the gating checks: `ci gate` needs `factory`; no new required check (D-FR23);
   - the doc-update-map rows;
   - the open decisions D-FR15 to D-FR29, with D-FR15 and D-FR24 marked as blocking the ship;
   - the request counts per flow before and after (FR-39) against the D-FR29 budgets, and the failure-injection rows;
   - the local and (after D-FR15) remote `fr-main` SHA, and the rollback SHA;
   - the attribution footer from the brief.

   It is not opened: D-FR15.
5. **CRLF and lint** all four files.

**Commit:** `docs(factory-replacement): close out R1 (FR-26)`
