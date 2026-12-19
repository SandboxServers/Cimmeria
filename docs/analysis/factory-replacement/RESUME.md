# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [fifth review](worknotes/astra-review-5.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7 extended; FR-53 being coded.** Wave 6 closed at `28f255592`. The fifth review found that a claim lease expiring during the last approval or pause read still completes; the R1 PR waits for FR-53 (D-FR44). The gh-aw borrow ruling amended FR-54 to FR-59 and added FR-60 to FR-66: wave 7 is now 14 offline packets. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. **Wave 7a:** FR-53 alone (dispatched; spec unchanged). Packet loop only.
2. **Wave 7b (6):** FR-54, FR-56, FR-60 and FR-64 in parallel (merge in that order), then FR-55 and FR-62 in parallel (FR-55 first). Wave review.
3. **Wave 7c (7):** FR-57, FR-63, FR-65 and FR-66 in parallel (merge in that order), then FR-61 alone (L11: `route.mjs`, `effects.mjs`, `manifest.json`), then FR-58 (index of 78 names, Windows run), then FR-59 (docs, incl. the Gaps section). Wave review, then a campaign review of wave 7.
4. FR-53 to FR-59 specs are in [packets-w7.md](packets-w7.md); FR-60 to FR-66 are in [packets-w7-borrow.md](packets-w7-borrow.md). Each brief carries the worktree, the `fr-main` tip, the packet section path, the report path and the attribution lines.
5. If the owner decides D-FR15 and D-FR24 before 7c ends, follow D-FR44: ship from the first tip with FR-53, and dispatch FR-59 step 1 (`pr-body.md`) alone.

**Agents:** FR-53's coder (if still open). All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once merged.

**Open decisions (BlockedDecision; none blocks wave 7 coding):**

- D-FR15 and D-FR24 block shipping;
- D-FR39 (model runtime) and D-FR40 (approved context) block the start of R2;
- D-FR47 status-page fetch, D-FR48 Diagnose budget, D-FR49 refile and branch-maintenance scope (new; defaults are today's behaviour);
- D-FR35 budgets; D-FR37 pause variable (R3); D-FR41 upstream contributions;
- D-FR16, D-FR18, D-FR19, D-FR21 to D-FR23, D-FR25 to D-FR29.

D-FR42 to D-FR46 are architect decisions; D-FR45 was amended by the borrow ruling. The owner may change its counts.

**Hazards:**

- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18 (R5-a to R5-g).
- FR-61 is the only wave 7 packet besides FR-57 that writes donor files or `manifest.json`: keep it serial.
- Nothing copied from gh-aw or newer Skid. Lost-push recovery, docs pass and screenshots are backlog.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7a boundary (FR-53 merged).
