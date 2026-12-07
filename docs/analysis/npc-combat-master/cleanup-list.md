# Cleanup list (listed only; nothing was removed)

Moved from the `## Cleanup` section of [README.md](README.md) on 2026-12-06 with no change to the text.

Each item goes to `ops` with the user's or orchestrator's go; retire with `rm-worktree.ps1`, never `git worktree prune`. **Do not touch `nm-b06` or `nm-f07` without approval.**

- Worktrees whose work is merged and not retired: `c1-integration`, `c2b-integration`, `int-a2`, `k0-integration`, `nm-a11`, `nm-a12a`, `nm-a14`, `nm-c03`, `nm-c06a`, `nm-c07`, `nm-c09`, `nm-c10`, `nm-d16`, `nm-d23`, `nm-e01`, `nm-gate-specs` (detached at 4a2a98e99), and since #2131 and #2132 `nm-c13a`, `nm-c13b`, `nm-c3-int` and `nm-e19`.
- Retire after their PRs merge: `nm-c14a`, `v0-integration` (V0); `nm-a15`, `nm-a16`, `nm-a17`, `a4-integration` (A4); `nm-b11`, `nm-b13`, `b2b-integration` (B2b); `nm-d11`, `nm-d09a` (D2); `a12b-integration`, `nm-a12b1`, `nm-a12b1a`, `nm-a12b1b`, `nm-a12b2`, `nm-a12b3` (A12b); `e2-integration`, `nm-e07a`..`nm-e07f` and `nm-e20` with their branches (E2); `nm-b07` and later `nm-b07b` (B2c); `nm-d07` (D2); this ledger worktree `nm-ledger3` after its commit ships (`nm-ledger2` too, if #2133's worktree is still registered; unverified).
- Retire now (superseded by the E07 re-slice): worktree `nm-e07` and its local branch `npc-combat-master/e07-npc-e07` (at 77856b5d4, clean, no commits), with `ops` rm-worktree on the user's go.
- Folders under `.claude/worktrees/` that git does not list: `a3-integration`, `nm-f03` (unverified whether they hold anything).
- Local branches with no open work: `b2-integration-6ac8c4a5a`, `nm-d05f1-sync-main`, `ops-origin-main-sync`, `npc-combat-master/e0-integration`, `npc-combat-master/k18b-scalar-name-string-writes`, `npc-combat-master/k18c-array-struct-tail-writes`.
- Remote branches of merged waves: `origin/kvf-integration`, `origin/npc-combat-master/kv2-integration`, `origin/npc-combat-master/wave1-integration`, `origin/npc-combat-master/c12-client-patch-register`, `origin/npc-combat-master/e1-integration`.
- Worker reports committed on main (should have been dropped before their PRs): `.claude/reports/npc-combat-master/NM-A10c-coder.md`, `NM-D05-F1-queuefix.md`, `NM-E10-ruling-1.md`, `NM-K16-coder.md`.
