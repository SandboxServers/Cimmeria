# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 8 packets](packets-w8.md), [review-6 ruling](worknotes/astra-review-6.md), [activation matrix](worknotes/activation-matrix.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 8 code is merged on `fr-main` (tip `3dba0c781`: FR-67, FR-70, FR-68, FR-69, FR-71); FR-73 and FR-72 remain. PR #2356 is open and holds for them.** Review 6 read `9acf85d48` and found F01 (a direct `cmdRun` or `pushBundle` call spawned the model or pushed with no mode or pause check), F02 (the run gate passed a non-issue subject or any role) and D-FR37 (a missing pause variable still ran); wave 8 fixes them. At `3dba0c781` two factory tests fail (FR-71 leftovers), so `ci gate` fails: the [FR-73 ruling](worknotes/fr-73-ruling.md) adds FR-73. Nothing is activated. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Next, in order:**

1. `ops` creates worktree `fr-73` (branch `factory-replacement/FR-73-suite-green`); a packet-coder runs [FR-73](packets-w8.md#fr-73-the-factory-suite-is-green-at-the-wave-8-tip-fr-72-review-1-ruling); one packet-review loop; `ops` merges it no-ff into `fr-main` (tip T).
2. `ops` merges T into the `fr-72` branch (no-ff). A fresh packet-coder runs FR-72 review fix pass 1 of 3: review 1's N1 to N8, N4 as the ruling re-specifies it, and the re-measured tip and test lines. Then review pass 2.
3. The wave review on the integrated tip; `ops` pushes `fr-main`; the orchestrator writes a scratch copy of `pr-body.md` with line 73 set to the real `ci` status at the pushed tip; `ops` posts it with `gh pr edit 2356 --body-file <scratch>`.
**Who does what:**

- **Orchestrator:** dispatch `ops` for worktree `fr-73`, then the coder. Coders never push.
- **Owner, now:** nothing until wave 8 ships; then merge #2356 once CI is green.
- **Owner actions:** close #2351 with [the note](worknotes/issue-2351-note.md); check the ruleset still requires only `ci gate`; create the App without `workflows` or bypass; register runners; create the `factory-inference` secret and a spend-limited Console workspace; create `FACTORY_MODE` (`off`) and `FACTORY_PAUSED`: `1` pauses, `0` runs, and a missing variable is paused.
- **Re-asks (BlockedDecision; the orchestrator asks, wording in [§ Re-asks](worknotes/activation-matrix.md#re-asks)):** RA-1 the colo pool, RA-2 MCP per role, RA-3 a dedicated runner class, RA-4 the D-FR35 budgets (blocks every paid turn), RA-5 a pilot module scope. None blocks wave 8.

**After the merge:** R1.5 (a real event, a fake model, zero writes), then R2, R3 and R4 as separate campaigns. The [activation matrix](worknotes/activation-matrix.md) is the one list of entry conditions; it wins over the `E-R*` text in earlier rulings.

**Hazards:**

- R3-g was lifted by FR-70 only. `policy.json`, `paths.json`, the goldens, `MEASURED` and `CODES` (18) stay unchanged; no new CLI command; the skip count stays 92.
- New donor edits use the new ids L12 and L13 only.
- D-FR21c: a self-hosted runner may hold the key, the game install and the lab token together; the bounds rest on reviewed code.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.
