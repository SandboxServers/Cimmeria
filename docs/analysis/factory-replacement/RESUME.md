# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-18
> **Companions:** [ledger](README.md), [wave 6 packets](packets-w6.md), [third review](worknotes/astra-review-3.md), [fourth review](worknotes/astra-review-4.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-18): wave 6 review fixes.** `fr-main` is at `8ff39faff` (FR-43 to FR-52 merged). FR-51's two-host run is recorded at tested SHA `266a4cb01`: 1813 tests on Windows and on Linux (WSL), 0 fail. The fourth review found no code defect in the offline scope. Everything stays offline: no PR, no merge to `main`, no activation. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. The campaign review of wave 6 has a report (`campaign-review-w6-1.md`, verdict fix at `8ff39faff`), and so does the wave 6c review (`wave6c-review-1.md`, verdict fix). The fix pass `fr-w6c-fix` applies their fix notes; then run review pass 2 on it ([packets-w6.md](packets-w6.md#waves-merge-order-and-review-gates)).
2. The owner reads [pr-body.md](pr-body.md) and decides D-FR15 and D-FR24 before any PR. The PR is opened only on that call; `ops` already pushes the branch.
3. Not owed here: the hosted Linux `factory` job runs only once a PR exists; the owner verifies the live ruleset (ruleset 24891672: `ci gate` only, with the merge queue) at D-FR15 (D-FR23).

**Agents:** none open; the fix pass `fr-w6c-fix` awaits this review. All merges go no-ff into `fr-main` through `ops`, which also pushes the branch. Coders never push.

**Open decisions (BlockedDecision; none blocks coding):**

- D-FR15 and D-FR24 block shipping;
- D-FR35 budgets (20/22 coded, 18/20 measured; 30/32 coded, 26/28 measured);
- D-FR37 pause variable (R3); D-FR39 model runtime and D-FR40 approved context (block R2); D-FR41 upstream contributions (backlog);
- D-FR16, D-FR18, D-FR19, D-FR21 to D-FR23, D-FR25 to D-FR29.

**Hazards:**

- No push by workers, no PR, no GitHub settings, no secrets, no live workflows. Never write a real login, token or IP.
- No port of newer donor changes (backlog S-1). Donor files change only through `sync.mjs`.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. Retire `fr-52` if it is still present.

**Next ledger update:** at the pass 2 or close-out.
