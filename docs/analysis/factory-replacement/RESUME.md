# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [fifth review](worknotes/astra-review-5.md), [wave 6 packets](packets-w6.md), [fourth review](worknotes/astra-review-4.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7 designed; nothing dispatched.** Wave 6 closed at `28f255592` (all reviews ended in ship). The fifth review found one real defect: a claim lease that expires during the final approval or pause read still completes. It reproduces at `28f255592`, so the R1 PR now waits for FR-53 (D-FR44). Wave 7 has 7 offline packets. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. **Wave 7a:** FR-53 alone (packet-coder, worktree `fr-53`, base `fr-main` tip). Packet loop only.
2. **Wave 7b:** FR-54 and FR-56 in parallel (merge FR-54 first), then FR-55. Wave review.
3. **Wave 7c:** FR-57 (L4: `record.mjs`), then FR-58 (index and Windows run), then FR-59 (docs). Wave review, then a campaign review of wave 7.
4. Each brief carries the worktree, the `fr-main` tip to fast-forward to, the packet section path in [packets-w7.md](packets-w7.md), the report path inside the worktree, and the attribution lines.
5. If the owner decides D-FR15 and D-FR24 before 7c ends, follow D-FR44: ship from the first tip with FR-53, and dispatch FR-59 step 1 (`pr-body.md`) alone.

**Agents:** none open. All merges go no-ff into `fr-main` through `ops` (`merge-noff.ps1`). Coders never push. Retire each packet worktree once it is merged into `fr-main`.

**Open decisions (BlockedDecision; none blocks wave 7 coding):**

- D-FR15 and D-FR24 block shipping;
- D-FR39 (model runtime) and D-FR40 (approved context) block the start of R2;
- D-FR35 budgets; D-FR37 pause variable (R3); D-FR41 upstream contributions;
- D-FR16, D-FR18, D-FR19, D-FR21 to D-FR23, D-FR25 to D-FR29.

D-FR42 to D-FR46 were decided by the architect; the owner may change D-FR45's counts.

**Hazards:**

- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18 (R5-a to R5-g).
- No port from newer Skid (S-1); nothing copied from gh-aw. CI Doctor, lost-push recovery, docs pass and screenshots are backlog.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7a boundary (FR-53 merged).
