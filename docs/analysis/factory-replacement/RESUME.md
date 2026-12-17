# factory-replacement: resume card

> **Type:** Reference · **Audience:** The orchestrator resuming this campaign · **Updated:** 2026-12-17
> **Companions:** [ledger](README.md), [wave 6 packets](packets-w6.md), [third review ruling](worknotes/astra-review-3.md), [sign-off](worknotes/signoff.md), [PR body draft](pr-body.md)

**State (2026-12-17): R1 reopened for wave 6.** The merge review of `fr-main` at `59eead4c93a278b9fecea31bfb9920ed679ecfcd` confirmed six items, plus A1 (offline runs skip every check). Wave 6 is designed and nothing is dispatched. Everything stays offline: no PR, no merge to `main`, no activation. Rollback SHA `9a02a3691335915716bf019af0dd923fab144376`.

**Start here (packet-loop review after each packet; worktrees from `origin/main`, Step 0 fast-forwards to the brief's `fr-main` tip):**

1. 6a, now: FR-43 and FR-44 in parallel. Merge FR-43 first.
2. 6a, after FR-43 is merged: FR-45 and FR-48 in parallel. Merge FR-45 first.
3. 6a: FR-46 after FR-45, then FR-47 after FR-46. Then the wave 6a review.
4. 6b: FR-49, then FR-50. Then the wave 6b review.
5. Campaign review of wave 6 against [astra-review-3.md](worknotes/astra-review-3.md).
6. 6c: FR-51, the two-host sign-off. `ops` installs Node 22.22.0 in WSL Ubuntu first; without it, the Linux leg is recorded as not run. Then FR-52 (PR body, docs). Then the wave 6c review.

**Agents:** packet-coder for FR-43, 44, 45, 48, 49 and 51; rust-gameserver-dev for FR-46, 47 and 50; documentation-writer for FR-52. All merges are no-ff into `fr-main` through `ops`, which also pushes the branch; coders never push.

**Serial files:** `manifest.json` and the L4 hashes (FR-43, 45, 46, 47, 49, 50); `pipeline.mjs`, `converge.mjs` and `apply.mjs` (FR-47, 49, 50). On a merge conflict, a packet-coder merges `fr-main` into the later packet, re-runs `record-local` and runs `sync.mjs check`. Nobody hand-merges hashes.

**Open decisions (BlockedDecision; none blocks coding):**

- D-FR35 budget values (20/22 route plus apply, 30/32 full flow);
- D-FR37 the pause variable must exist (R3);
- D-FR30 (decided; the owner may ask for claim-only evidence);
- D-FR21, D-FR15 and D-FR24 (the last two block shipping);
- D-FR16, D-FR18, D-FR19, D-FR22, D-FR23, D-FR25 to D-FR29.

**Hazards:**

- No push by workers, no PR, no GitHub settings, no secrets, no live workflows. Never write a real login, token or IP.
- No HOST skip is added. `policy.json` and `paths.json` stay byte-identical. Pilot stays disabled; mode stays off by default.
- Only FR-50 changes the measured request counts. The traces goldens do not change in wave 6.
- `factory/**` is LF; `docs/**` is CRLF. Never `git worktree prune`.

**Next ledger update:** at the wave 6a boundary.
