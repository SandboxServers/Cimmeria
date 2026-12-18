# FR-51 ruling: review pass 3, the tested SHA after the reverse-check change

> **Type:** Ruling · **Audience:** orchestrator, the Sonnet packet-coder for the FR-51 fix (pass 3), packet-reviewer (wave 6c), the FR-52 writer · **Updated:** 2026-12-18
> **Inputs:** `.claude/reports/factory-replacement/FR-51-review-3.md`, `FR-51-review-2.md` and `FR-51-fix-2.md` (fr-51 worktree, HEAD `266a4cb01`), [packets-w6.md § FR-51](../packets-w6.md#fr-51-two-host-sign-off-and-the-review-3-index) and its amendment, [astra-review-4.md](astra-review-4.md#what-fr-51s-coder-must-be-told)

**Verdict.** Review 3's N1 is accepted, but not with the wording it proposes. That wording records two things FR-51 never obtained as its own evidence. First, "both hosts were re-run at that content": the coder's Linux run used an uncommitted tree (6cc06a393 plus a copied file), and the only runs at the committed `266a4cb01` are the reviewer's. The amendment says the reviewer's audit is not evidence. Second, "the test.todo, test.only and it( forms fail the same way": the coder proved only `test.skip`. The fix is therefore a new run, not a text patch. The **tested SHA moves to `266a4cb01`**, the first commit that has the final `review3-index.test.mjs`. One fix pass re-runs every leg at that SHA, re-runs the revert proofs for all forms, and rewrites the provenance lines in `signoff.md` from what it obtains. **No owner decision is new, and none blocks this pass.**

## Why the tested SHA moves

Step 1 makes the commit that carries the index the tested SHA, and step 3 requires the Linux clone to print it. `266a4cb01` changed the index file (the DECLARED regex), so `b9cb67289` no longer holds the code the sign-off describes. FR-52 copies the tested SHA into the PR body links, so it must name the commit with the final test file. `266a4cb01` also edits `signoff.md`, but the only change it makes under `factory/` is that one regex line. Keeping `b9cb67289` with a "re-run later" note would leave the PR body pointing at a test file that is no longer current.

The `b9cb67289` runs were real FR-51 runs (Linux at the matching SHA), so they may stay in the record as history. They are not the evidence.

## Notes

| Note | Ruling |
|---|---|
| Review 3 N1 (provenance of lines 7 and 78, revert proof not recorded) | **Accepted, re-specified.** In FR-51's scope. Re-run at `266a4cb01` as described below. Do not paste the reviewer's text. |
| Review 3 obs. "markdown lint not re-run" | **No change.** In FR-51's scope: the fix pass runs the lint and pastes the output in its report, and the wave 6c reviewer re-runs it. |
| Review 3 obs. "exactly once" is a substring count (passes 1-3) | **Not FR-51** (tightening it changes the spec, and it mirrors `review2-index.test.mjs`). **Moved to FR-52, as a ledger row only:** in step 4, add a follow-up row "index exactly-once checks (`review2-index`, `review3-index`) count substrings, so a name kept in a comment also counts; tighten them in a post-R1 test packet". The orchestrator adds this to FR-52's brief. FR-52 writes no code. |
| Review 2 obs. commit subject differs from the packet's | **Fixed in passing:** this pass's commit uses the packet's subject. |
| Review 2/3 obs. donor path in `signoff.md` | **No change.** The spec sets the command. |

## The FR-51 fix pass (pass 3), one Sonnet packet-coder

**Host:** both · **Worktree:** `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\fr-51`, branch `factory-replacement/FR-51-evidence-index` · **Files:** `docs/analysis/factory-replacement/worknotes/signoff.md` (CRLF) only · **Report:** `<wt>\.claude\reports\factory-replacement\FR-51-fix-3.md` · **Return:** `FR-51 <done|blocked|failed> <sha|-> <report-path>`

Rules, carried here because the coder does not read CLAUDE.md:

1. PowerShell for the Windows side, each command in the foreground as `Set-Location <dir>; <command>`. The Linux side runs as `wsl.exe -d Ubuntu -- bash -lc '<bash>'`, on a Linux-native clone, never on `/mnt/c`.
2. No cargo. Node runs directly. Use Node `v22.22.0` on both hosts: on Windows, put the full v22.22.0 distribution first on `PATH` (the default `v22.23.2` is not used); on Linux, put `~/.local/node-v22.22.0/bin` first on `PATH`. Check `node --version` before each run.
3. Edit only `signoff.md`. The worktree must stay clean apart from that file. Never change `factory/**`, never stash, push, amend, switch branches or run `git worktree prune`.
4. `signoff.md` is CRLF. After each write, run `$p='<abs path>'; $t=[IO.File]::ReadAllText($p) -replace "`r?`n","`r`n"; [IO.File]::WriteAllText($p,$t)`, then check that the CR count equals the LF count.
5. Record only what this pass obtains, with the command behind every number. The reviewer's numbers are not evidence. Do not copy a number from an earlier report.
6. If any total, skip count, `# N1` line or index result differs from the current `signoff.md`, return `blocked` with the numbers. Do not edit numbers to fit, and do not change `MEASURED` or `BUDGET` (R3-c).
7. Write no WSL user name, home path, IP or token in `signoff.md`. Redact the home path in the copied Linux log.

Steps:

1. **Check the base.** `git -C <wt> status --short` is empty. `git -C <wt> diff --name-only 266a4cb015fd17f355575e0e50ec69d8d6d2d7b5 HEAD` lists only `docs/analysis/factory-replacement/worknotes/fr-51-ruling.md`. Otherwise return `blocked`.
2. **Windows leg, in a fresh clone at the tested SHA.**
   - `git clone --branch factory-replacement/FR-51-evidence-index C:\Users\Steve\source\projects\Cimmeria $env:TEMP\fr51-r3-win; Set-Location $env:TEMP\fr51-r3-win; git checkout --detach 266a4cb015fd17f355575e0e50ec69d8d6d2d7b5; git log -1 --format=%H`. The output must be `266a4cb015fd17f355575e0e50ec69d8d6d2d7b5`.
   - `npm run test:factory 2>&1 | Out-File -Encoding utf8 <wt>\.claude\reports\factory-replacement\FR-51-r3-win.txt`. Record the exit code, the totals (tests, pass, fail, cancelled, skip, todo), the skips by prefix (`R3:`, `Skid-only:`, `L1:`, `L4:`, `HOST:`), the four `# N1` lines, the four index tests, and the nine probe-map tests.
   - In the same clone, run `python -I tools/ci-runners/test_classify_changes.py`, `python -I tools/ci-runners/test_workflow_policy.py`, and `node factory/upstream/sync.mjs check --donor C:\Users\Steve\source\projects\_donor\skid-patrol-2219`. Record the test counts, the results and the exit codes.
3. **Linux leg, in a fresh clone at the tested SHA.**
   - `rm -rf ~/fr51 && git clone --depth 10 --branch factory-replacement/FR-51-evidence-index file:///mnt/c/Users/Steve/source/projects/Cimmeria ~/fr51 && cd ~/fr51 && git checkout --detach 266a4cb015fd17f355575e0e50ec69d8d6d2d7b5 && git log -1 --format=%H`. The output must be the tested SHA.
   - `cd ~/fr51 && npm run test:factory > ~/fr51-linux.txt 2>&1; echo exit=$?; tail -n 12 ~/fr51-linux.txt`. Copy the log to `<wt>\.claude\reports\factory-replacement\FR-51-r3-linux.txt` with the home path redacted. Record what step 2 lists, including the five `cmdRun` checkpoint-resume cases and `buildPrompt: a resumed implementer ...`. Then remove `~/fr51` and `~/fr51-linux.txt`.
4. **Revert proofs, in the Windows clone from step 2 (never in the worktree).** Run `node --test --import ./factory/tests/setup.mjs factory/tests/cimmeria/review3-index.test.mjs` each time, and restore the file between runs with `git checkout -- factory/tests/cimmeria`:
   - Baseline, no change.
   - Append each of these, one at a time, to `factory/tests/cimmeria/review3-stop.test.mjs`: `test.skip('AR3.5 skipped unlisted probe', () => {});`, `test.todo('AR3.5 todo unlisted probe', () => {});`, `test.only('AR3.5 only unlisted probe', () => {});`, `it('AR3.5 it unlisted probe', () => {});`, `test('AR3.5 plain unlisted probe', () => {});`.
   - In `review3-stop.test.mjs`, rename `AR3.5 finalize after a deferred stop writes 0` to `AR3.5 finalize after a deferred stop writes zero`. This is the mapped-name proof that `signoff.md` already lists, re-run at the tested SHA.
   - With the regex at line 114 of `review3-index.test.mjs` put back to the old regex (``/\btest\(\s*(['"`])(AR3\..*?)\1/g``), append the `test.skip` line.
   - Record the `# pass` and `# fail` counts and the failure text of each run. Then delete the clone.
5. **Edit `signoff.md`, using only what steps 2-4 obtained.**
   - **Line 7:** the tested SHA becomes `266a4cb01` (`FR-51 review fixes, pass 2`), branch `factory-replacement/FR-51-evidence-index`. Add: "It is the index commit `b9cb67289` plus one regex change in `factory/tests/cimmeria/review3-index.test.mjs` (the reverse check also matches `test.skip`, `test.todo`, `test.only` and `it(`) and sign-off edits. The first run of this amendment was at `b9cb67289`, on both hosts; its totals were the same as below." Keep the branch-label sentence. Keep "The sign-off commit that carries this file changes docs only", because it is still true.
   - **Line 10:** describe the new clone (`--depth 10`, `git checkout --detach` to the tested SHA), and the full SHA it printed.
   - **Line 8, Windows:** a fresh local clone detached at the tested SHA, not the worktree.
   - **Totals table:** the step 2 and step 3 numbers. The logs become `FR-51-r3-win.txt` and `FR-51-r3-linux.txt` (local; for Linux, home path redacted).
   - **CI runner tests, upstream manifest, skip registry, checkpoint-resume, probe map:** the numbers and results from this run, with "at the tested SHA" where the text says "this run".
   - **Index section:** replace the revert-proof list with the step 4 results: baseline, the five appended forms with the new regex, the rename, and the `test.skip` line with the old regex. Write each as it was observed. If a form did not fail, write exactly what happened and return `blocked`.
   - **Line 78:** "Counts come from the `# N1` lines in both logs at the tested SHA (identical on both hosts)", only if they are identical. The table values change only if the logs differ, and a difference means `blocked` (rule 6).
   - Lint the file with `npx --yes markdownlint-cli2 --no-globs <abs path to signoff.md>` (0 issues), convert it to CRLF, and check that CR equals LF. `Select-String -Path <signoff.md> -Pattern 'b9cb67289'` must hit only the history sentence. `Select-String -Pattern '266a4cb01'` must hit the tested-SHA line at least once.
6. **Commit.** `git -C <wt> add docs/analysis/factory-replacement/worknotes/signoff.md`, one commit with the subject `docs(factory): two-host sign-off for review 3 (FR-51)` and the brief's attribution lines. Then `git -C <wt> diff --stat HEAD~1 HEAD` shows only `signoff.md`.

No `record-local` step: no donor-derived file changes. No golden or skip changes.

## Owner calls

None new. D-FR15, D-FR21, D-FR24, D-FR35 and D-FR37 stay open in `signoff.md`, unchanged. None of them blocks this fix pass. D-FR24 and D-FR15 still block shipping the campaign PR, as before.
