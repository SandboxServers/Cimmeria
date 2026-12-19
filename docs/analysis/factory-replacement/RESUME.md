# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [wave 7b ruling](worknotes/wave7b-ruling.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [fifth review](worknotes/astra-review-5.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7b half merged; one fix pass ruled.** FR-53 (`396e5575c`), FR-54, FR-56 and FR-55 are on `fr-main` at `91752ee5e`. Wave 7b pass 1 shipped FR-54 and FR-56, and returned a decision on FR-55. The [ruling](worknotes/wave7b-ruling.md) gives one fix pass. N1, N2 and D2 are fixed, D2 as a C31 amendment. D1 keeps both behaviours and defines the fields. D3 is already pinned. No new test name, no budget change and no new owner decision. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. **Wave 7b, rest:** FR-w7b-fix (spec in the ruling, base `91752ee5e`), FR-60, FR-64 and FR-62 in parallel. Merge them in that order. FR-60, FR-64 and FR-62 keep their specs in [packets-w7-borrow.md](packets-w7-borrow.md).
2. **Wave 7b review pass 2** over `396e5575c..<tip>`: the ruling's checklist, plus FR-62's class names, `written` and `release` against FR-54 and FR-55, and FR-60 and FR-64 against their specs.
3. **Wave 7c (7):** FR-57, FR-63, FR-65 and FR-66 in parallel (merge in that order), then FR-61 alone (L11), then FR-58 (81 names; one merged name differs and three FR-62 names are added, see the review 2 report), then FR-59 (docs; it cites the ruling's field meanings and amendments). Wave review, then the campaign review of wave 7.
4. Each brief carries the worktree, the `fr-main` tip, the packet section path, the report path and the attribution lines.
5. If the owner decides D-FR15 and D-FR24 before 7c ends, follow D-FR44: ship from the first tip with FR-53, and dispatch FR-59 step 1 (`pr-body.md`) alone.

**Agents:** the packet coders for FR-w7b-fix, FR-60, FR-64 and FR-62. All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once it is merged (fr-53 to fr-56 are merged).

**Open decisions (BlockedDecision; none blocks wave 7 coding):**

- D-FR15 and D-FR24 block shipping;
- D-FR39 (model runtime) and D-FR40 (approved context) block the start of R2;
- D-FR47 status-page fetch, D-FR48 Diagnose budget, D-FR49 refile and branch-maintenance scope (defaults are today's behaviour);
- D-FR35 budgets; D-FR37 pause variable (R3); D-FR41 upstream contributions;
- D-FR16, D-FR18, D-FR19, D-FR21 to D-FR23, D-FR25 to D-FR29.

D-FR42 to D-FR46 are architect decisions. The borrow ruling amended D-FR45, and the wave 7b ruling amended C31 and C32 inside D-FR46.

**Hazards:**

- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18 (R5-a to R5-g).
- FR-61 is the only wave 7 packet besides FR-57 that writes donor files or `manifest.json`: keep it serial.
- Nothing is copied from gh-aw or newer Skid. Lost-push recovery, the docs pass and screenshots are backlog.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7b boundary (pass 2 ship).
