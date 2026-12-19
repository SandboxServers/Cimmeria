# FR-72 review 1 ruling: FR-73 makes the factory suite green

> **Type:** Reference · **Audience:** orchestrator, ops, packet-coder, packet-reviewer · **Updated:** 2026-12-19
> **Companions:** [wave 8 packets](../packets-w8.md), [FR-73 packet](../packets-w8.md#fr-73-the-factory-suite-is-green-at-the-wave-8-tip-fr-72-review-1-ruling), [ledger](../README.md)

FR-72 review pass 1 (over `3dba0c781..9c3993ffd`) returned `decision`. Its first "Not fixed" item is outside FR-72's one file: at the `fr-main` tip `3dba0c781` (FR-67 to FR-71 merged), `npm run test:factory` on Windows, Node 22.22.0, gives 1925 tests, 1831 pass, 2 fail, 92 skip. The `factory` job in `ci` runs that suite, so `ci gate` fails on PR #2356. Both failures are FR-71 leftovers: its reviewers checked the doc alone, and its fix passes landed after the suite ran.

**Ruling: re-slice.** A new packet, FR-73, fixes both tests from `fr-main`, and merges before FR-72. FR-72 keeps its commit `9c3993ffd`; its fix pass runs after FR-73 (below). No owner decision is needed.

## Ruling 1: the PAUSED remedy follows the doc

`AR5.11 why text is the factory.md Raised-when cell` reads the `factory.md` § Rejection codes table and compares each cell, backticks removed, with `REMEDIES[code].why`. The doc is the oracle by design (the `remedies.mjs` header says `why` is that cell), and the test pins no literal of its own.

- FR-71 corrected the `PAUSED` cell to what C42 and `policy.mjs` enforce: the variable is `1`, missing or malformed, the environment variable is `1`, `policy.json` `paused` is true, or the state cannot be read. The old `remedies.mjs` text ("The pause variable or env var is set") omits the missing and malformed cases that FR-70 made pausing (D-FR37).
- Rewording the doc back to the code text would undo an F11 correction. Changing the test oracle would break the one donor-independent check that keeps the remedy and the doc together.
- So FR-73 changes only `remedies.mjs` line 15 to the cell text without backticks. The new text was checked against the cell at `3dba0c781`: equal, 139 characters, no forbidden character. No golden, fixture or other test contains either text (searched the whole tree).

## Ruling 2: the doc names no retired path; the scan stays absolute

Reference-scan rule `e` forbids the retired path names anywhere in tracked files outside the two campaign analysis folders. `factory.md` line 276 names two of them in the "Never run live" bullet. An allowlist row would make `docs/architecture/` a place where retired names are allowed, and rule `e` would then stop catching a stale link there. FR-73 rewords the clause to "deletes the old factory check workflow and the old factory directory under `.github/`", which matches no rule. A scan run at `3dba0c781` gives exactly these two findings, so nothing else is needed.

## Ruling 3: the duplicate AR6 names are fixed in FR-73

FR-71 review 1 noted duplicate test names. At `3dba0c781` they are: AR6.7 and AR6.8 in both `review6-boundary.test.mjs` (FR-67, the packet names) and `review6-pause.test.mjs` (added later by the [FR-70 ruling](fr-70-ruling.md)), and AR6.18 twice in `review6-run-gate.test.mjs` (the second added in FR-69's review fix). No index test guards review-6 names, but reviewers and reports cite tests by name, and reviews 3 and 5 require unique names. The fix costs three one-word edits and changes no count, so it rides in FR-73: the later additions get new numbers, AR6.21 and AR6.22 (pause) and AR6.23 (pilot role). The spec text in `packets-w8.md` and the FR-67 and FR-70 rulings keep the old numbers as history; this note is the mapping. No review-6 index test is added: it would change the totals for no gain now.

## Ruling 4: the committed packet report leaves the PR

`.claude/reports/factory-replacement/FR-33-3-impl.md` is in the campaign diff against the rollback SHA (committed in `a754a563d`, edited in `08755af08`). It is a packet report, not a deliverable, and nothing links to it. FR-73's second commit deletes it with `git rm`. History is not rewritten; the campaign merges as one squash commit, so the file never reaches `main`. After that commit, `git diff --name-only 9a02a3691..HEAD -- .claude` prints nothing.

## Ruling 5: FR-72 after FR-73

1. FR-73 merges no-ff into `fr-main` (`ops`, `merge-noff.ps1`) after its packet review returns `ship`. Call the new tip T.
2. `ops` merges T into the `factory-replacement/FR-72-pr-body` branch in the `fr-72` worktree with `git merge --no-ff`. It is conflict-free: FR-73 does not touch `pr-body.md`, and no test reads `pr-body.md`.
3. A fresh packet-coder runs FR-72 review fix, pass 1 of 3, in `fr-72`. It applies review 1's notes as follows. All touch only `docs/analysis/factory-replacement/pr-body.md`:

   | Note | Lines | After FR-73 |
|---|---|---|
   | N1 | 52 | As written (FR-73 changes no workflow) |
   | N2 | 62-65 | As written |
   | N3 | 49-54 | As written; the report file is no longer in the diff, and the new bullet does not name it |
   | N4 | 14 | Re-specified: replace "Wave 8 closes the review-6 findings F01, F02 and F11 in code and docs" with "Wave 8 addresses the review-6 findings F01, F02 and F11 in code and docs; the wave review has not yet run" (keep the link and the colon). Verify: the sentence has neither "closes" nor "failing" |
   | N5 | 10, 58 | As written |
   | N6 | 47 | As written |
   | N7 | 16 | As written |
   | N8 | 19 | As written |

   Then it re-measures `npm run test:factory` in `fr-72` (Windows, Node 22.22.0) and rewrites: line 8 (the tip before the body refresh becomes T), line 24 (the measured SHA becomes T), line 28 (the Windows row; expected 1925, 1833, 0, 92, 0, but write what the run prints), lines 31-34 (the two-failures paragraph: delete it, or if any test still fails, name it), and the `# N1` request table only if its numbers differ. Commit `FR-72 review fixes, pass 1`. Then a fresh packet-reviewer runs pass 2 over `9c3993ffd..<fix sha>`, excluding the merge of T.
4. The CI paragraph (pr-body.md line 71, under ## CI) stays as spec step 2 wrote it in the committed file. It describes an old tip, and nothing verifies "a rerun is pending". When posting, after `ops` pushes `fr-main`: the orchestrator writes a scratch copy of `pr-body.md` with the CI paragraph (line 71) replaced by the real `ci` status at the pushed tip (from `gh pr checks 2356`, read by `ops`). It names the tip and, if anything fails, the job names. `ops` posts that copy with `gh pr edit 2356 --body-file <scratch path>`. Never write "green" without that read.
5. The wave review then runs on the integrated tip, as `packets-w8.md` § Review gates says.

## Not changed by this ruling

`policy.json`, `paths.json`, the allowlist, the scan rules, the goldens, `MEASURED`, `CODES` (18), the skip registry (92) and the CLI command list all stay as they are. FR-72's scope is still `pr-body.md` only.
