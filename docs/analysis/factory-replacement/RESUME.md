# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator, or the owner, resuming this campaign · **Updated:** 2026-12-17
> **Companions:** [ledger](README.md), [close-out PR body draft](pr-body.md), [#2351 note](worknotes/issue-2351-note.md), [sign-off](worknotes/signoff.md), [skips](worknotes/signoff-skips.md), [first review](worknotes/astra-review.md), [second review ruling](worknotes/astra-review-2.md)
>
> The old [event-factory resume card](../event-factory/RESUME.md) is historical; nothing is dispatched from it.

**State (2026-12-17): R1 complete, awaiting owner.** Every packet is merged. `factory-replacement/fr-main` is at `8a1b7aaa3999083c95e0ad9677b74c12cecfbdfc`, pushed as a branch only: no PR, nothing merged to `main`. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`. The campaign review (pass 3) said ship. FR-26 (this close-out) is the last packet.

**Tested:** the offline engine port, 26 dry-run fixture traces and 1,739 tests. On Windows with Node 22.22.0: 1,647 pass, 0 fail, 92 skip (R3 48, HOST 18, L4 13, Skid-only 9, L1 4), 0 todo.

**Never run:** the 18 `HOST` cases (first run on Linux CI, which expects 74 skips); any live GitHub or model call; Actions wiring; the GitHub App. The pilot is disabled. Activation is owner-only.

**Nothing to dispatch.** The work left is the owner's, listed in [pr-body.md](pr-body.md#owner-only-actions-pending):

1. D-FR15: push policy and the campaign PR (blocks shipping, with D-FR24).
2. D-FR16: close #2351 (the draft comment is in [worknotes/issue-2351-note.md](worknotes/issue-2351-note.md)).
3. D-FR17 and D-FR24: licence and `NOTICE.md` text (written rights-holder permission).
4. D-FR18: the App and the bot login. D-FR19: opt-in label, approver roles, first live mode. D-FR20 and D-FR23: required-check design. D-FR28 and D-FR29: reapproval and budget values.

**Next campaign (not started):** R2 roles and plugin; R3 Actions wiring and the App (entry conditions in the [ledger](README.md#findings-and-hazards)); R4 pilot; R5 expand. Start it with the `architect` agent.

**Hazards:**

- No push, no PR, no GitHub settings, no secrets, no live workflows without the owner.
- Never write a real login, token or IP; FR-24 scans for them.
- Ported files change only through `factory/upstream/sync.mjs`.
- `factory/**` and `.github/**` are LF; `docs/**` is CRLF. Never `git worktree prune`.
