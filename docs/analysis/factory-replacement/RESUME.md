# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-18
> **Companions:** [ledger](README.md), [wave 6 packets](packets-w6.md), [third review](worknotes/astra-review-3.md), [fourth review](worknotes/astra-review-4.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-18): wave 6c in progress.** `fr-main` is at `c30f59dae`. FR-43 to FR-50 are merged, and the wave 6a review (pass 2) and the wave 6b review (pass 3) returned ship. The fourth review (pre-live checklist) found no code defect in the offline scope and added no packet. Everything stays offline: no PR, no merge to `main`, no activation. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here:**

1. FR-51 is running in worktree `fr-51`. Relay to its coder the four points in [astra-review-4.md § FR-51](worknotes/astra-review-4.md#what-fr-51s-coder-must-be-told): an index of 49 names, not 44; the 1,809 baseline with no total hard-coded; the two CI Python tests; only our own Linux run counts.
2. Packet loop on FR-51, then `ops` merges it no-ff into `fr-main`.
3. A campaign review of wave 6 was gated before FR-51 ([packets-w6.md](packets-w6.md#waves-merge-order-and-review-gates)), but no report of one exists. Run it before the wave 6c review, or record a waiver in the ledger.
4. FR-52 (documentation-writer, worktree `fr-52`, Step 0 fast-forwards to the post-FR-51 tip), with the amended scope: PR body, `factory.md`, `factory/README.md`, ledger and this card.
5. Wave 6c review, then the owner reads the PR body. The owner decides D-FR15 and D-FR24 before any PR.

**Agents:** FR-51 packet-coder; FR-52 documentation-writer. All merges go no-ff into `fr-main` through `ops`, which also pushes the branch. Coders never push.

**Open decisions (BlockedDecision; none blocks coding):**

- D-FR15 and D-FR24 block shipping;
- D-FR35 budgets (20/22 coded, 18/20 measured; 30/32 coded, 26/28 measured);
- D-FR37 the pause variable must exist (R3), with the proposed malformed-value extension;
- D-FR39 the R2 model runtime and D-FR40 approved context (both block the start of R2);
- D-FR41 upstream contributions (backlog);
- D-FR16, D-FR18, D-FR19, D-FR21 to D-FR23, D-FR25 to D-FR29.

**Hazards:**

- No push by workers, no PR, no GitHub settings, no secrets, no live workflows. Never write a real login, token or IP.
- No port of newer donor changes in this campaign (backlog S-1). Donor files change only through `sync.mjs`.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`. Retire `fr-51` and `fr-52` once merged.

**Next ledger update:** at the wave 6c boundary (FR-52 does it).
