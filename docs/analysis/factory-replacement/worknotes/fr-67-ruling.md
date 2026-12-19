# FR-67 ruling: the executor's refusal text and the L12 manifest key

> **Type:** Ruling · **Audience:** orchestrator, the FR-67 continuation packet-coder, the FR-67 packet reviewer, the FR-68 coder, the wave 8 reviewer · **Updated:** 2026-12-19
> **Inputs:** `.claude/reports/factory-replacement/FR-67-coder.md` (fr-67 worktree, HEAD `2528ff563`, 9 uncommitted paths), [packets-w8.md § C39](../packets-w8.md#c39-the-model-executor-fr-67-f01) and [§ FR-67](../packets-w8.md#fr-67-the-model-spawn-boundary-c39-f01)

**Verdict.** Continue on the same uncommitted state with a fresh packet-coder, **continuation 1 of 3**, with no fast-forward. The coder stopped correctly: the packet listed "the reference scan needs a rule change" as a block. The blocker is a spec defect in C39, not a code defect. Ruling type: **re-spec.** C39's fourth refusal reason changes from `'no run-gate authorization'` to `'no run-gate grant'`. Rule `g` and the allowlist stay as they are. The coder's hand-added L12 key is accepted, and FR-68 now states the same step for L13. **No owner decision.**

## What I checked

- **The only finding.** On the uncommitted state, `scan(root)` from `factory/cimmeria/reference-scan.mjs` returns exactly one finding: rule `g`, `factory/cimmeria/executor.mjs` line 29, text `authorization`. This matches the coder's single failure in `reference-scan.test.mjs` (tests 1908, pass 1815, fail 1, skipped 92).
- **Where the string lives.** `no run-gate authorization` appears in three places: `executor.mjs` line 29, `factory/tests/cimmeria/review6-boundary.test.mjs` line 65 (AR6.9), and C39 step 4 in `packets-w8.md`. No other packet, worknote, `factory.md` or `pr-body.md` quotes it. FR-68 (C40) and FR-69 (C41) never use the word: `UNAUTHORIZED_APPROVAL` does not match `/authorization/i`.
- **Every other text already says "grant".** The executor's header comment, the boundary test's header, the L12 text in `manifest.json` and `batches/FR-15.json`, the allowlist row's `why`, and C39 itself (`grantModelRun`, "the grant set", "a grant is single use") all say "run-gate grant". The reason text was the only exception.

## Ruling 1: reword the reason (option a), not an allowlist row (option b)

| | (a) Reword to `'no run-gate grant'` | (b) Allowlist row for `executor.mjs` |
|---|---|---|
| Rule `g` | Stays absolute: the word appears only in `lib/github.mjs` (the one `authorization: Bearer` header) and tests. | Gets its first non-test exception, in the module that spawns the agent binary and builds its environment. A token leak there would matter most. |
| Strength | Any future `authorization` text in `executor.mjs` is a finding. | Count-pinned and case-exact, so a second hit or an `Authorization` header still shows. But reviewers would learn that a row for this word is routine. |
| Edits | Two lines of code (`executor.mjs` line 29, the AR6.9 assertion on line 65) and one contract line. | One JSON row, plus a `why` arguing that a word is harmless. |
| Meaning | Better: the refusal is about the missing single-use grant, which is what the code checks. | Unchanged. |

Option (a) costs the same as (b), keeps rule `g` meaningful, and makes the text match the code's vocabulary. The code stays `UNAUTHORIZED_APPROVAL` (R3-d, `CODES` stays at 18). `run.mjs` prints `${code}: ${reason}`, so a refused run now stops with `UNAUTHORIZED_APPROVAL: no run-gate grant`. No existing test asserts that full stop text: AR6.7 and AR6.8 assert `MODE_OFF:`, and AR6.10 asserts only the code.

New contract rule (C39 and every later wave 8 packet): **no reason, message or comment in `factory/**` outside `factory/lib/github.mjs` and `factory/tests/**` may contain the word "authorization".** Use "grant", "approval" or "permission".

## Ruling 2: the hand-added L12 key is accepted

- `recordLocal` in `factory/upstream/sync.mjs` (line 177) throws unless the id is already a key in `manifest.localChanges`. It records hashes and per-file `localWhy` text. It never creates the manifest-wide entry. Creating the entry is a hand step by design.
- That is the established pattern. FR-43 added `L10` this way ([packets-w6.md](../packets-w6.md), "add `"L10"` to `localChanges`"), and FR-61 added `L11` the same way ([packets-w7-borrow.md](../packets-w7-borrow.md), "Add to `manifest.json` `localChanges`, after `L10`"). FR-67's file list named `manifest.json` but left the step out. That is a spec omission, now fixed in [§ FR-67](../packets-w8.md#fr-67-the-model-spawn-boundary-c39-f01).
- The coder's entry has the right form. It comes after `L11`, follows `L11`'s shape ("files: what (packet, finding)"), and leaves `L1` to `L11` unchanged, including the `L4` text. `record-local` then wrote the `run.mjs` hash and the `L12` `localWhy` in `batches/FR-15.json`. `sync.mjs check` printed ok. Keep it byte for byte.
- `manifest.json` is not donor-derived, so rule 8's "only through `sync.mjs`" applies to the donor files, not to adding a `localChanges` key.
- **FR-68 needs the same step for L13.** [§ FR-68](../packets-w8.md#fr-68-the-push-boundary-c40-f01) now gives the exact entry. The coder adds it after `L12`, before running `record-local`.

## Ruling 3: the AR6.8 deviation is accepted, and the revert proof names AR6.9

- **AR6.8.** On win32 the coder's `#!/bin/sh` shim cannot run, so a check on the marker alone would pass even under the revert. AR6.8 therefore makes the same assertions as AR6.7 (stop `MODE_OFF:`, `model_calls` 0, no marker), and those fail under the revert. This is accepted, with one limit the wave reviewer should know: with `FACTORY_MODE` unset, C39 step 1 (mode off) fires before step 3 (paused). So AR6.8 proves that a paused direct run spawns nothing, not that the pause itself is what refuses it. AR6.9 covers the pause refusal (`PAUSED` `'factory is paused'`) as a unit case. In a child process, a live mode cannot reach the executor without passing the run gate, so no cheap test can cover that path. No change.
- **Revert proof.** With `modelRefusal` forced to return `null`, AR6.9 fails too, because it unit-tests that function. The step now expects AR6.7 to AR6.10 to fail, and AR6.11 and AR6.12 to pass.

## The uncommitted edits: keep all of them

All 9 paths stay exactly as they are, except two lines:

| Path | Action |
|---|---|
| `factory/cimmeria/executor.mjs` | Line 29: `reason: 'no run-gate authorization'` becomes `reason: 'no run-gate grant'`. Nothing else. |
| `factory/tests/cimmeria/review6-boundary.test.mjs` | Line 65 (AR6.9): the same text change in the expected object. Nothing else. |
| `factory/cimmeria/run-gate.mjs`, `factory/commands/run.mjs`, `factory/tests/setup.mjs`, `factory/cimmeria/reference-allowlist.json`, `factory/upstream/manifest.json`, `factory/upstream/batches/FR-15.json`, `factory/tests/fixtures/cimmeria/review6/direct-run.mjs` | Unchanged. |

Do not touch `reference-scan.mjs` or `reference-scan.test.mjs`, and add no allowlist row. `run.mjs` is not re-edited, so its recorded hash still matches and `record-local` is not rerun.

## Continuation steps (fresh packet-coder, continuation 1 of 3)

Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-67`, HEAD `2528ff563`. Run each command in the foreground as `Set-Location <wt>; <command>`. PowerShell only. `factory/**` is LF.

1. **State check, no fast-forward.** Run `git rev-parse --short HEAD` (expect `2528ff563`) and `git status --short` (expect exactly the 9 paths in the table above: 6 modified, plus `executor.mjs`, `review6-boundary.test.mjs` and the `review6/` fixture folder untracked). If either differs, return `blocked`. Do not run `git merge`, `reset`, `stash` or `checkout` on these paths. `fr-main` moved to `b5fdf2803` with docs only, and `ops` merges the packet no-ff.
2. **Edit two lines** per the table above. Then run `Select-String -Path factory\cimmeria\executor.mjs -Pattern authorization`; it must print nothing.
3. **Boundary file:** `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review6-boundary.test.mjs` gives 6 of 6 pass. Paste the output.
4. **Scan:** `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/reference-scan.test.mjs` gives 0 fail. Paste the output.
5. **Manifest:** `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219` prints `upstream manifest: ok`.
6. **Suite:** run `npm run test:factory` and paste the totals. Expect tests 1908, pass 1816, fail 0, skipped 92. `capabilities.test.mjs` ("a claude spawn error records unavailable"), `agent-env.test.mjs` and `review3-checkpoint.test.mjs` must pass. The two `*.trace.json` goldens must show no diff.
7. **Hygiene:** `git diff --check` is clean. No CR bytes in any changed `factory/**` file: for each one, `[IO.File]::ReadAllText('<abs>').Contains("`r")` is `False`. Every new file is at most 500 lines.
8. **Commit.** Stage the 9 paths explicitly with `git add factory/cimmeria/executor.mjs factory/cimmeria/run-gate.mjs factory/commands/run.mjs factory/cimmeria/reference-allowlist.json factory/upstream/manifest.json factory/upstream/batches/FR-15.json factory/tests/setup.mjs factory/tests/cimmeria/review6-boundary.test.mjs factory/tests/fixtures/cimmeria/review6/direct-run.mjs`. Make one commit with the subject `factory: the model runs only through an executor that refuses off, paused and ungranted runs (FR-67)` and the brief's attribution lines. Do not push or amend.
9. **Revert proof**, after the commit: make `modelRefusal` return `null`, then run the boundary file. AR6.7, AR6.8, AR6.9 and AR6.10 fail; AR6.11 and AR6.12 pass. Paste the output, then run `git checkout -- factory/cimmeria/executor.mjs` and confirm `git status --short` is clean.
10. **Report** at the path the brief gives, and return the one line from rule 13.

**Blocked if:** a test other than AR6.9 pins the old text, `sync.mjs check` is not ok, or any file outside the 9 paths needs a change.
