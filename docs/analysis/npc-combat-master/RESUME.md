# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md).

## State (2026-11-29)

- Design done: 76 packets, 18 waves (A1..G3). Nothing dispatched. Base main 3f87b7e1f.
- Docs sit in worktree `npc-master` (branch `npc-combat-master/docs`). Nothing is live-verified; no PR #2100 UAT defect is fixed yet.

## Decisions answered (owner, 2026-11-29; see README Decisions)

- D-NM5 per-ability AI timing (no blind tick bump); D-NM6 per-projectile travel delay; D-NM7 fire while repositioning only when facing the target.
- D-NM8, D-NM10, D-NM11 client patches approved for build and distribution (separate, versioned, reversible).
- D-NM9 Horden: disable after the audit, no reconstruction. D-NM15 names: RE first, else UNRESOLVED. D-NM19 Debug Area move pre-approved. D-NM20 no fallback ability without evidence.

## Open

No open decisions. D-NM21: the UAT ran on the colo at 3f87b7e1 (telemetry in colo SigNoz; never point lab-server MCP at the colo).

## Standing rule (D-NM22)

At each wave boundary: PR with full-ci label from the wave's integration branch, then /release via PowerShell (never Git Bash) after merge. The next wave starts at once, never waiting on the PR or CI. Waves in flight together ship as one PR and one release.

## Next actions

1. `ops`: push this branch and open the docs PR with the full-ci label.
2. `ops`: after the docs PR merges, cut each integration branch (nm-a1-int etc.) from the merged `origin/main` once its start condition holds (work-packets.md § Waves and shipping), then one packet worktree per Ready packet. Never cut from this branch head: later review edits to the packet contracts would be missed.
3. Dispatch the Ready packets A1, A2, B1, C1, D1, F1 in one message (work-packets.md § Dispatch rules 3). A1 merges NM-A06 first.
4. Now BlockedDependency, no longer BlockedDecision: NM-B07, C14, D17, D19, F04 (after their listed packets merge).

## In flight

None.

## Rules to remember

- Lab only for NM-G03 and only after the user's yes. Client patches are allowed as a parallel track (NM-C12 register); new opcodes and wire crypto still need their own decision.
- Status docs change once, in NM-G07. Wave report per wave: `worknotes/wave-<W>-report.md`.
- Gated packets ("Spec at gate") go back to the architect with their dependency reports before dispatch.
