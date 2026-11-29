# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md).

## State (2026-11-29)

- Design done: 76 packets, 18 waves (A1..G3). Nothing dispatched. Base main 3f87b7e1f.
- Campaign docs sit uncommitted in worktree `npc-master` (branch `npc-combat-master/docs`). The two evidence files (`*Raw*`, `lomiada-*`) are LF and committed as received.
- Nothing is live-verified. No PR #2100 UAT defect is fixed yet.

## Next action

1. `ops`: commit this folder (explicit paths), open the campaign docs PR, merge it.
2. Ask the owner the open decisions below (AskUserQuestion), record answers in README § Decisions.
3. `ops`: cut integration branches for A1, A2, B1, C1, D1, F1 from origin/main (worktrees `nm-<w>-int`), then one packet worktree per Ready packet of those waves.
4. Dispatch the Ready packets of A1, A2, B1, C1, D1, F1 in one message (brief per work-packets.md § Dispatch rules 3). A1 merges NM-A06 first.

## Open decisions (11)

- Owner: D-NM5 (AI cadence), D-NM6 (projectile delay), D-NM7 (fire while walking to cover), D-NM9 (Horden reconstruction), D-NM15 (nameless log names), D-NM19 (Debug Area layout, after NM-F03), D-NM20 (PRU 592 fallback, after NM-D03), D-NM21 (UAT build and host, open fact).
- Maintainer: D-NM8 (Titan Heart client patch), D-NM10 (creature CachedNodeNames patch), D-NM11 (target-frame pcall patch).

## In flight

None.

## Rules to remember

- Lab only for NM-G03 and only after the user's yes. No client patches; they go to the NM-C12 register.
- Status docs change once, in NM-G07. Wave report per wave: `worknotes/wave-<W>-report.md`.
- Gated packets ("Spec at gate") go back to the architect with their dependency reports before dispatch.
