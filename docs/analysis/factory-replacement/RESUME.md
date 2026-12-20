# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign, the owner · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 8 packets](packets-w8.md), [review-6 ruling](worknotes/astra-review-6.md), [activation matrix](worknotes/activation-matrix.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 8 is merged on `fr-main` (tip `cf1de1959`: FR-67, FR-70, FR-68, FR-69, FR-71, FR-73, FR-72). PR #2356 is open. Wave review pass 1 returned fix: FR-74 (branch `factory-replacement/FR-74-wave8-fixes`, worktree `fr-74`) is the fix pass, not yet merged. The wave review and the posting of the PR body remain.** Review 6 read `9acf85d48` and found F01 (a direct `cmdRun` or `pushBundle` call spawned the model or pushed with no mode or pause check), F02 (the run gate passed a non-issue subject or any role) and D-FR37 (a missing pause variable still ran); wave 8 fixes them. The suite is green (1926 tests, 1834 pass, 0 fail, 92 skip, measured with the FR-74 fixes). Nothing is activated. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Next, in order:**

1. `ops` merges FR-74 into `fr-main` (no-ff) once it is reviewed. Then the wave review on the integrated tip; `ops` pushes `fr-main`; the orchestrator writes a scratch copy of `pr-body.md` with the CI paragraph (the line under ## CI) set to the real `ci` status at the pushed tip; `ops` posts it with `gh pr edit 2356 --body-file <scratch>`.

**Who does what:**

- **Orchestrator:** dispatch `ops` for worktree `fr-74`, then the coder. Coders never push.
- **Owner, now:** nothing until wave 8 ships; then merge #2356 once CI is green.
- **Owner actions:** close #2351 with [the note](worknotes/issue-2351-note.md); check the ruleset still requires only `ci gate`; create the App without `workflows` or bypass; register runners; create the `factory-inference` secret (`CLAUDE_CODE_OAUTH_TOKEN`, no branch limit, no Console spend limit; amended 2026-12-20, factory-wiring D-FW1, D-FW2, D-FW15); create `FACTORY_MODE` (`off`) and `FACTORY_PAUSED`: `1` pauses, `0` runs, and a missing variable is paused.
- **Re-asks (answered 2026-12-20, factory-wiring RA-1 to RA-5; wording in [§ Re-asks](worknotes/activation-matrix.md#re-asks)):** the colo pool is allowed, MCP is set per runner class, no dedicated runner class, budgets proposed from donor defaults for the owner to confirm at R2, no pilot module scope. Nothing is activated.

**After the merge:** R1.5 (a real event, a fake model, zero writes), then R2, R3 and R4 as separate campaigns. The [activation matrix](worknotes/activation-matrix.md) is the one list of entry conditions; it wins over the `E-R*` text in earlier rulings.

**Hazards:**

- R3-g was lifted by FR-70 only. `policy.json`, `paths.json`, the goldens, `MEASURED` and `CODES` (18) stay unchanged; no new CLI command; the skip count stays 92.
- New donor edits use the new ids L12 and L13 only.
- D-FR21c: a self-hosted runner may hold the key, the game install and the lab token together; the bounds rest on reviewed code.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.
