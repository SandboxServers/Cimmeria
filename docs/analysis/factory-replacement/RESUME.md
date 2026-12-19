# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-19
> **Companions:** [ledger](README.md), [wave 7 packets](packets-w7.md), [wave 7 extension](packets-w7-borrow.md), [owner answers 2026-12-19](worknotes/owner-answers-2026-12-19.md), [wave 7b ruling](worknotes/wave7b-ruling.md), [gh-aw borrow ruling](worknotes/gh-aw-borrow-ruling.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-19): wave 7b merged; wave 7c in progress.** `fr-main` is at `e17b4cf3f`. FR-w7b-fix (with pass 2 fixes `027bbea36`), FR-60, FR-64, FR-62 and FR-57 are merged. FR-63, FR-65 and FR-66 are in review. The owner answered twelve decisions; the [owner-answers note](worknotes/owner-answers-2026-12-19.md) records them and adds R2, R3 and R4 entry conditions, none in wave 7. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. Finish the FR-63, FR-65 and FR-66 loops. Merge them in that order.
2. FR-61 alone (L11, donor files and `manifest.json`), then FR-58, then FR-59. Give FR-59's coder the [brief addendum](worknotes/owner-answers-2026-12-19.md#fr-59-brief-addendum): D-FR15 and D-FR24 are decided, the Gaps bullet changes, and `factory/upstream/NOTICE.md` joins its files.
3. Wave 7c review, then the campaign review of wave 7.
4. After the campaign review ships, `ops` opens the campaign PR from `fr-main`; the owner merges (D-FR15). D-FR44's early path is gone.
5. Ask the owner the open decisions using the [owner brief](worknotes/owner-answers-2026-12-19.md#owner-brief-the-decisions-still-open). None blocks wave 7.

**Agents:** packet coders and reviewers for FR-63, FR-65 and FR-66; later FR-61, FR-58 and FR-59 (documentation-writer). All merges go no-ff into `fr-main` through `ops`. Coders never push. Retire each packet worktree once merged.

**Decided by the owner (2026-12-19):** D-FR15, D-FR18, D-FR19, D-FR24, D-FR37, D-FR39, D-FR40, D-FR41, D-FR47, D-FR48, D-FR49. D-FR35 (budgets) is deferred: no paid turn in R2 or R3 until it is set.

**Open (BlockedDecision; none blocks wave 7):**

- D-FR40a whose comments and which PR text (blocks R2); D-FR47a which status page (R3);
- D-FR16 close #2351; D-FR21 runner trust; D-FR22 token origins; D-FR23 required check (owner checks the ruleset at merge);
- D-FR25 labels; D-FR26 handoffs; D-FR27 path policy (R4); D-FR28 reapproval (R2, title); D-FR29 claim lifetime.

**Hazards:**

- D-FR39 plus D-FR40 put an API key and file reads in one process: no paid turn before E-R2-1, E-R2-2, E-R2-8 and E-R2-9.
- No new CLI command, no `policy.json` change, no golden or `MEASURED` change, `CODES` 18. FR-61 stays serial.
- Nothing is copied from gh-aw or newer Skid. `factory/**` is LF; `docs/**` is CRLF.
- Never `git worktree prune`. No real login, token or IP.

**Next ledger update:** at the wave 7c boundary.
