# Ruling: CodeRabbit review of PR 2358 (wave 1)

> **Type:** Decision record · **Audience:** The orchestrator, the fix coders and writer, the fix-check reviewer · **Updated:** 2026-12-20
> **Input:** `.claude/reports/factory-wiring/pr2358-coderabbit.md` (review 6431310333 at head `9965d42a7`, worktree `fw-main`). The finding text was read as data and each claim was checked against the code at `9965d42a7`. **Companions:** [ledger](../README.md), [packets](../packets.md), [ruling-fw06-gates.md](ruling-fw06-gates.md), [ruling-wave1-review.md](ruling-wave1-review.md), [status-comments.md](status-comments.md)

## Summary

| # | Finding | Verdict | Fix |
|---|---|---|---|
| A | Inference uploads the handoff before any credential scan (R2-13) | Valid | Item 1 (code), item 3 (docs); D-FW26 |
| B | An unknown `FACTORY_MODE` such as `shado` skips every job silently (R15-5) | Valid | Item 2 (code), item 3 (docs); D-FW25 |
| C | Owner UAT steps change variables while runs may still be queued | Valid | Item 3 |
| D | Owner UAT steps never open the PAUSED-with-`1` case | Valid | Item 3 |
| E | RESUME.md says no PR is open | Valid | Item 3 |
| F | SC-02 changes `finalize`, which no workflow calls | Invalid for wave 1; valid as an SC-02 scope note | Item 3 (note only) |
| G | `factory.md` says the fake job holds no credential; it holds `github.token` | Valid | Item 1 (workflow comment), item 3 (docs) |
| H | The campaign Markdown files are LF | Invalid | None |
| I | SC-04 and SC-05 scopes miss their delivery paths | Valid as scope notes | Item 3 (note only) |

No owner decision. Every fix applies an existing decided rule (R2-13 is owner-kept, R15-5 is architect-owned) or corrects a document.

## Verification

### A: upload before the scan (valid)

- `factory-inference.yml`: both jobs run `node factory/cli.mjs run`, then `actions/upload-artifact` with `out/` (lines 63-69 and 96-102). No step checks `out/` in between.
- The only scans are downstream: `record` (`cimmeria-factory.yml:82`) and `apply` (`factory-effects.yml:37`) run `handoff.mjs in triage` after the download. A rejection there cannot recall the stored artifact (7-day retention).
- R2-13 (activation matrix line 69): "scanned for credential shapes before any write or upload". An upload is the boundary, so the producer must scan.
- Not reachable today: the fake job is unreachable until FW-08, and the claude job until the owner sets `FACTORY_MODEL=claude`. It is still a contract defect in merged wiring, and the fix is small.

### B: unknown mode skips silently (valid; a job change, not a docs note)

- The admission gate is `vars.FACTORY_MODE == 'shadow' || vars.FACTORY_MODE == 'triage'`. GitHub compares without case (ruling-fw06-gates D2), so `SHADOW` reaches the start-up check inside admission and fails visibly. A value that differs by more than case (`shado`, `on`, `' shadow'`) passes no gate: no job starts, and the run shows nothing.
- R15-5 says an unknown mode is "a visible `invalid configuration` stop, never a silent `off`". A silent skip contradicts that row, so the skip cannot be documented as by design without reopening R15-5.
- The docs disagree with each other: `factory.md:362` says the workflows give a visible stop and E-R3-1 is closed, and `factory.md:381` says the stop is still open.
- Rejected alternative: widen the admission gate to every non-empty value except `off` and `pilot`. That mints admission's App token for a typo and rewrites four contract texts. A separate credential-free `config` job leaves every existing gate unchanged.
- Remaining silent cases, by design: `OFF`, `Off` and `Pilot` match `off` and `pilot` without case, so neither `config` nor `admission` starts. Nothing runs, which is what the lowercase values do. The code would refuse those spellings, but no job hands them to it. The docs say so.
- Out of scope here: R15-5's malformed-pause half belongs to FW-09 (wave 2), whose snapshot gives a `PAUSED` stop with the reason `malformed`.

### C and D: owner UAT sequence (valid)

- `owner-steps.md` steps 5-7 open the listed issues, delete `FACTORY_PAUSED` and open one issue, then recreate it as `1` and restore at once. Nothing waits for the runs, so a queued run can read a value that has just changed and test the wrong case.
- FW-11 step 2 lists six cases, including "PAUSED with `1`" and "PAUSED with a missing variable". With `FACTORY_MODE=shadow`, an issue opened while `FACTORY_PAUSED=1` starts `admission`, whose route stops it as `PAUSED`. The steps never open an issue in that state, so FW-12 could not grade that row.

### E: stale resume card (valid)

`RESUME.md:6` says nothing is pushed and no PR is open, and its next steps say to apply the W1 and W2 fixes and open the PR. The fix pass is done (`ee5bd136d` code, `f1c82d0d2` docs), the ruling check returned `ship` (`wave1-ruling-check.md`), and PR 2358 is open.

### F: no `finalize` caller (invalid for wave 1)

- True as a fact: no factory workflow runs `cli.mjs finalize`. The inference jobs run `run`; `record` runs only `handoff.mjs`.
- But SC-02 is a proposed wave 2 packet in a worknote, not adopted, and wave 1 adds no status work (status-comments.md § Wave placement). Nothing in wave 1 promises a preview. No wave 1 code change.
- The point does hold for SC-02's spec: as written, the FW-12 UAT would show no preview. It is recorded as a scope note for adoption.

### G: the fake job's token (valid)

`factory-inference.yml:57` passes `GH_TOKEN: ${{ github.token }}` (contents read, issues read) to the fake job. `factory.md:142` and the workflow's own header comment (lines 12-14) say the job holds no credential. It holds no secret and names no Environment, but it does hold a token.

### H: LF line endings (invalid)

- Working tree: all 11 campaign `.md` files, `ruling-wave1-review.md` and `status-comments.md` included, are CRLF only (0 bare LF each, counted byte by byte).
- Index: `git ls-files --eol` gives `i/lf w/crlf` for them. With `core.autocrlf=true` that is how this repo stores docs: 2545 of the 2711 indexed `docs/**/*.md` files are `i/lf`, for example `docs/agents/rules-and-gotchas.md` and the factory-replacement ledger. CodeRabbit reads the blob, so it sees LF.
- The CRLF rule is about the checkout. Renormalizing these files to `i/crlf` would cause the whole-file diffs the finding warns about. No change.

### I: SC-04 and SC-05 scope (valid as notes)

- SC-04: admission outputs `count` and `rejected` (`factory-admission.yml:11-17`). A refusal gives `count=0`, so `inference` is skipped, and `effects` needs `needs.inference.result == 'success'`. A renderer and effects change alone can never deliver a refusal notice.
- SC-05: the dispatcher's only trigger is `issues` (`cimmeria-factory.yml:18-20`, pinned by the trigger test). A `/factory retry` comment never reaches a parser.

## Decisions

- **D-FW25 (architect).** The dispatcher gets a `config` job that runs only when `FACTORY_MODE` is set to a value no gate knows. It runs the start-up check alone and fails the run with `invalid configuration`. It holds no credential and no Environment, and nothing needs it. R15-5.
- **D-FW26 (architect).** Each inference job runs the handoff check on `out/` before the upload. The `record` and `apply` checks stay; they guard a different boundary (what a consumer acts on). R2-13.

## Fix items, in order

All in worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fw-main`, on `factory-wiring/fw-main` (the PR 2358 branch). One commit per item, in this order; each starts from the previous item's commit. Nothing is pushed until the fix check passes.

Rules every item carries:

1. `Host: windows`. PowerShell 7 only, never Bash. Begin every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fw-main;`. No `cargo`; no Rust is touched.
2. Edit only the files the item names. If another file must change, return `blocked reason=scope <file>`.
3. `factory/**` and `.github/**` are LF. `docs/**/*.md` are CRLF in the working tree; keep each file's endings.
4. Files: soft cap 500 lines, hard cap 700.
5. Tests are `node:test` files under `factory/tests/cimmeria/`. One file: `node --test --import ./factory/tests/setup.mjs <file>`. Suite: `npm run test:factory`. The suite stays at 0 failures. Tests never reach the network.
6. A behaviour change needs a test that fails when the change is reverted. Name that assertion in the commit body.
7. Workflow rules: `runs-on: ubuntu-latest` as a literal, actions pinned to the SHAs already in the file, `persist-credentials: false` on every checkout, no `${{ }}` in a `run:` line (values go through `env:`), no status function or `fromJSON` in a job `if:`.
8. Never change a GitHub setting, variable, label, secret or Environment. No `gh` write command. Never `git stash`, never `git worktree prune`.
9. Commit trailers: the ones the orchestrator's brief gives.

### Item 1: packet-coder, producer-side handoff check (A, G)

Files: `.github/workflows/factory-inference.yml`, `factory/tests/cimmeria/wiring-inference.test.mjs`.

1. In job `fake` and in job `claude`, insert this step between the step that runs `node factory/cli.mjs run` and the `actions/upload-artifact` step. No `env:` and no `if:` on it:

   ```yaml
         - name: check the handoff before upload
           run: node factory/cimmeria/handoff.mjs out triage
   ```

2. Header comment, the `fake:` paragraph (lines 12-14): replace its first sentence and its ending with this text, keeping the FW-08 line after it unchanged:

   ```text
   # fake: the fake job names no Environment and holds no secret. Its one
   # credential is the read-only github.token (contents read, issues read),
   # passed as GH_TOKEN. It runs the fake model (FACTORY_FAKE_MODEL is 1) for
   # one turn, so no model service is reached (D-FW8, C3).
   ```

3. Header comment: add this paragraph before the pause-snapshot paragraph:

   ```text
   # Each job runs the handoff check on out/ before it uploads, so a
   # credential-shaped or malformed handoff is never stored (R2-13, D-FW26).
   # The record and apply jobs check it again after the download.
   ```

4. Test, new, in `wiring-inference.test.mjs`: `each job checks the handoff after run and before the upload`. For each of the `fake` and `claude` job texts: the index of `node factory/cli.mjs run`, then of `run: node factory/cimmeria/handoff.mjs out triage`, then of `actions/upload-artifact@` are all found and strictly increasing, and the text between the check and the upload contains no `if:`. On revert (step removed) the check index is -1 and the test fails.
5. Checks, in order: `python -c "import sys,yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" .github/workflows/factory-inference.yml`; the single test file; `npm run test:factory`; `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`.
6. Commit: `fix(factory): check the handoff before inference uploads it (R2-13)`.

### Item 2: packet-coder, the `config` job (B)

Files: `.github/workflows/cimmeria-factory.yml`, `factory/cimmeria/startup.mjs`, `factory/tests/cimmeria/startup.test.mjs`, `factory/tests/cimmeria/wiring-dispatcher.test.mjs`.

1. `startup.mjs`: add a runnable entry at the end, following `handoff.mjs` lines 78-83 (imports: `realpathSync` from `node:fs`, `resolve` from `node:path`, `fileURLToPath` from `node:url`). Under the main guard: `const refusal = startupRefusal('config', process.env);` on a refusal print `factory: refused: ${refusal}` to stderr and exit 1; otherwise print `factory: configuration ok` and exit 0. Add one header line: `Run it as node factory/cimmeria/startup.mjs to check only the configuration (the dispatcher's config job, D-FW25).` Do not change `startupRefusal` or `MODEL_CREDENTIALS`.
2. `cimmeria-factory.yml`: add this job as the first entry under `jobs:`, before `admission`. The `if:` is one line, byte for byte. No `needs:`, no `environment:`, no secret; no other job gets `needs: config`:

   ```yaml
     config:
       if: vars.FACTORY_MODE != '' && vars.FACTORY_MODE != 'off' && vars.FACTORY_MODE != 'shadow' && vars.FACTORY_MODE != 'triage' && vars.FACTORY_MODE != 'pilot'
       runs-on: ubuntu-latest
       timeout-minutes: 5
       permissions:
         contents: read
       steps:
         - name: Check out the repository
           uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
           with:
             persist-credentials: false

         - name: Set up Node
           uses: actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7.1.0
           with:
             node-version-file: .nvmrc

         - name: Refuse an invalid FACTORY_MODE
           env:
             FACTORY_MODE: ${{ vars.FACTORY_MODE }}
           run: node factory/cimmeria/startup.mjs
   ```

3. `cimmeria-factory.yml` header comment: add this paragraph after the "The factory is off" paragraph:

   ```text
   # The config job runs only when FACTORY_MODE is set to a value no gate
   # knows (not off, shadow, triage or pilot). It runs the start-up check,
   # which fails the run with `invalid configuration`, so a typo is a red run,
   # not a silent off (R15-5, D-FW25). It holds no credential and nothing
   # needs it. GitHub compares without case, so OFF and Pilot skip it and
   # behave like off and pilot.
   ```

4. `wiring-dispatcher.test.mjs`:
   - Add `config` to `CONTRACT` with the exact `if:` text above. The existing contract test then covers it.
   - New test `gates: config runs only for a set mode no gate knows`. True for `shado`, `on`, `pilots` and `' shadow'` (leading space). False for `''`, absent `FACTORY_MODE` (`absent: ['FACTORY_MODE']`), explicit `null`, `off`, `shadow`, `triage`, `pilot`, and the mis-cased `SHADOW`, `Triage`, `OFF` and `Pilot`, with a comment that GitHub compares without case: `SHADOW` and `Triage` go to admission, `OFF` and `Pilot` mean off and pilot.
   - New test `gate code agrees: no refused mode is silent`. For each of `shado`, `on`, `' shadow'`, `pilots`, `SHADOW` and `Triage`: `gate('admission', { mode }) || gate('config', { mode })` is true, and `startupRefusal('config', { FACTORY_MODE: mode })` starts with `invalid configuration`. For each of the four modes in lowercase: `gate('config', { mode })` is false and `startupRefusal` returns null. Import `startup.mjs` the way the existing agreement test does. On revert (job removed) `shado` passes neither gate and the test fails.
   - New test `config: no needs, nothing needs it, no Environment, no secret`. Use `jobBlock('config')`: no `needs:`, no `environment:`, no `secrets.`; it holds `runs-on: ubuntu-latest`, `contents: read`, `FACTORY_MODE: ${{ vars.FACTORY_MODE }}` and `run: node factory/cimmeria/startup.mjs`. No line in the file matches `/needs:.*\bconfig\b/`.
   - If an existing assertion in this file pins the job set or counts `runs-on:` or checkout lines, update it for the new job and name it in the commit body. Do not edit any other test file.
5. `startup.test.mjs`, new test: `spawnSync(process.execPath, ['factory/cimmeria/startup.mjs'], ...)` with `cwd` at the repo root and a child env copied from `process.env` without `GITHUB_ACTIONS`, `CLAUDE_CODE_OAUTH_TOKEN`, `ANTHROPIC_API_KEY` and `FACTORY_APP_PRIVATE_KEY`. With `FACTORY_MODE='shado'`: status 1 and stderr contains `factory: refused: invalid configuration`. With `FACTORY_MODE='shadow'`: status 0 and stdout contains `factory: configuration ok`. On revert (entry removed) `shado` exits 0 and the test fails.
6. Checks, in order: the YAML check (item 1 step 5) on `cimmeria-factory.yml`; `startup.test.mjs`; `wiring-dispatcher.test.mjs`; `npm run test:factory`; `python -m unittest discover -s tools/ci-runners -p "test_workflow_policy.py"`.
7. Commit: `fix(factory): stop the run on an unknown FACTORY_MODE (R15-5)`.

### Item 3: documentation-writer, docs for A to I

Files: `docs/architecture/factory.md`, `docs/analysis/factory-wiring/packets.md`, `docs/analysis/factory-wiring/README.md`, `docs/analysis/factory-replacement/worknotes/activation-matrix.md`, `docs/analysis/factory-wiring/worknotes/owner-steps.md`, `docs/analysis/factory-wiring/worknotes/status-comments.md`, `docs/analysis/factory-wiring/RESUME.md`. Read items 1 and 2's commits first (`git log -3 --stat`). Plain English, active voice, no new jargon.

1. `factory.md`:
   - § Credentials and Environments (line 142): replace "The `fake` job names no Environment and holds no credential." with "The `fake` job names no Environment and holds no secret; its one credential is the read-only `github.token`, passed as `GH_TOKEN` (contents read, issues read)." (G)
   - The gate table (lines 122-127): add a first row, `config` with "`FACTORY_MODE` is set and is not `off`, `shadow`, `triage` or `pilot`". After the mis-cased `FACTORY_MODE` bullet (line 131), add a bullet: a value no gate knows, such as `shado`, starts only the `config` job, which runs the start-up check: a red run with `invalid configuration`, no token and no write (R15-5, D-FW25). `OFF` and `Pilot` match `off` and `pilot` without case, so nothing runs, as with the lowercase values. (B)
   - § The handoff check (line 154): the first sentence says each inference job runs `node factory/cimmeria/handoff.mjs out triage` before it uploads `out/` as `factory-handoff`, so a credential-shaped or malformed handoff is never stored, and a failed check fails the job with nothing uploaded (R2-13, D-FW26). Keep the `apply` and `record` sentences, worded as a second check after the download. (A)
   - § The start-up check (line 158): add that the dispatcher's `config` job runs the same check alone (`node factory/cimmeria/startup.mjs`) when no gate knows the mode. (B)
   - § Gaps (line 362): in the code (`loadPolicy`) an unset or unknown `FACTORY_MODE` still means `off`. In the workflows a set value that is not a mode is a visible stop: a mis-cased mode reaches the start-up check in `admission`, and any other value starts the `config` job. Both are static-tested only and have never run live. The gates read `OFF` and `Pilot` as `off` and `pilot`. Drop "E-R3-1 is closed there". (B)
   - § What is not ported, R3 bullet (line 381): replace "a visible stop for an unknown `FACTORY_MODE` is still open" with "the visible stop for an unknown `FACTORY_MODE` is wired (D-FW25) but has never run live". (B)
2. `packets.md` § Contract: add the `config` row as the first row of the gate table, with the exact `if:` text from item 2. After the table, one sentence: `config` runs the start-up check alone when no gate knows the mode, and nothing needs it (D-FW25). § Reusable workflow interfaces, inference bullet: each job runs `node factory/cimmeria/handoff.mjs out triage` before it uploads (D-FW26). § Job permissions: `config` gets `contents: read`. § Job environment: one sentence below the table, the `config` step sets only `FACTORY_MODE: ${{ vars.FACTORY_MODE }}`. § Code contract, the `startup.mjs` comment: add `runnable: node factory/cimmeria/startup.mjs (the config check; exit 1 on a refusal)`.
3. `README.md` § Decisions: add the rows D-FW25 and D-FW26 with the text of this note's § Decisions. Status `Decided (architect)`, reasons R15-5 and R2-13, evidence `[ruling-coderabbit-2358.md](worknotes/ruling-coderabbit-2358.md)`, and the companion line gains that link.
4. `activation-matrix.md` row R15-5: replace "Today an unknown mode maps to `off` silently; the stop is added by the wiring campaign (amended 2026-12-20, factory-wiring D-FW10)." with "In the code an unknown mode still maps to `off` (`loadPolicy`). The CLI start-up check refuses it (D-FW11), and the dispatcher's `config` job runs that check for any value no gate knows (D-FW25). Static-tested, never run live (amended 2026-12-20, factory-wiring D-FW10 and D-FW25)." Leave the other cells.
5. `owner-steps.md` § Before FW-12: keep steps 1-4. Add a sentence before the list: a queued or running run can read a variable you have just changed, so each step below waits for its runs to finish first. Replace steps 5-7 with these four steps (C, D):
   - 5: Open the test issues that FW-12 lists (`worknotes/r15-expected.md`), except the two PAUSED cases, as an admin, and add the label to the issues that need it. Wait until every `factory` run for them has finished (the Actions tab, workflow `factory`: none queued or in progress) before you change a variable.
   - 6: Missing variable: delete `FACTORY_PAUSED`, open the "PAUSED with a missing variable" issue, and wait until its runs have finished.
   - 7: Paused with `1`: create `FACTORY_PAUSED` = `1`, open the "PAUSED with `1`" issue, and wait until its runs have finished.
   - 8: Restore: set `FACTORY_MODE` = `off` (`FACTORY_PAUSED` is already `1`) and delete `FACTORY_MODEL`.
6. `status-comments.md`: after the paragraph that follows the Proposed packets table (line 110), add `## Scope notes for adoption` with three bullets, and append "(see Scope notes)" to the Scope cells of SC-02, SC-04 and SC-05 (F, I):
   - SC-02: no workflow calls `finalize` today; the inference jobs run `run`, and `record` runs only the handoff check. SC-02 adds the caller: one step in each inference job after `run` and before the handoff check, because `finalize` can rewrite `run.json` and the check must see the final files (D-FW26). The step's env holds no credential, it makes no GitHub write, and a static wiring test pins the order. The SC-02 spec decides whether it also runs after a failed `run`. Not a wave 1 change: wave 1 adds no status work.
   - SC-04: a refusal leaves admission with `count=0`, so `inference` is skipped, and `effects` needs a successful inference, so it never runs. SC-04 adds a rejection path: a job gated on admission's `rejected` output that holds the issues-write App token and no model credential, with a test that it runs with no inference artifact.
   - SC-05: the dispatcher triggers on `issues` only, so a `/factory retry` comment never reaches the parser. SC-05 adds the `issue_comment` trigger (type `created`, issues only, not pull requests) and its admission path. That changes D-FW7 and the trigger test in `wiring-dispatcher.test.mjs`, so it needs an architect ruling when R3 adopts it.
7. `RESUME.md`, last, at most 40 lines (E):
   - State: wave 1 PR 2358 is open on `factory-wiring/fw-main`. Fix pass 1 is done (`ee5bd136d` code, `f1c82d0d2` docs) and the ruling check returned `ship`. CodeRabbit reviewed `9965d42a7`; the ruling is [ruling-coderabbit-2358.md](worknotes/ruling-coderabbit-2358.md), and its fixes are items 1 and 2 (name their SHAs) plus this docs commit. Nothing new is pushed yet. The factory is off.
   - Next: (1) one fresh packet-reviewer checks `9965d42a7..<this commit>` against the ruling, report `.claude/reports/factory-wiring/pr2358-fix-check.md`; anything but `ship` goes back to the architect. (2) Run `actionlint` on the four factory workflows where it is installed. (3) `ops` pushes fw-main; CI must pass, then merge per the ship-pr skill. (4) After the merge: rebuild fw-main on `origin/main`, then wave 2 (FW-08 to FW-10 in parallel, then FW-11). SC-01 and SC-02 join it if adopted, with their scope notes. (5) FW-12 only after the user says go (D-FW18).
   - Keep the BlockedDecision, Deferred and Hazards blocks. Add to Hazards: docs are CRLF in the checkout and LF in the index (`core.autocrlf`); never renormalize them.
8. Checks: `npx markdownlint-cli2 --no-globs <each changed file>` (0 errors); `python tools/docs-gen/regen.py --check --skip-crate-graph`; `python -m unittest discover -s tools/agent-skills -p "test_ledgers.py"`; `npm run test:factory` (some factory tests read docs). Count bare LF in each changed file and confirm 0.
9. Commit: `docs(factory-wiring): apply the PR 2358 CodeRabbit ruling`.

### After item 3 (orchestrator)

One fresh packet-reviewer runs the fix check named in item 3 step 7. Then `ops` pushes, and the PR reply to CodeRabbit names this ruling: A, B, C, D, E and G fixed; F and I recorded as scope notes for wave 2 and R3; H declined with the index and working-tree evidence above.
