# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md).

## State (2026-11-29)

- Design done: 101 packets, 27 waves. Nothing dispatched. Base main 3f87b7e1f. Nothing is live-verified; no PR #2100 UAT defect is fixed yet.
- PR #2101 (docs, head 8ef8c69b0) is in the merge queue. Lomiada's review of it is answered on branch `npc-combat-master/docs-2` in worktree `npc-master` (D-NM23): new waves A4, E0, E3, K1, K2, V1-V4; 25 new packets.

## Decisions (see README Decisions)

- Owner 2026-11-29: D-NM5 per-ability timing (NM-A15); D-NM6 projectile travel (NM-A16, A17); D-NM7 fire while repositioning only when facing; D-NM8, D-NM10, D-NM11 client patches approved (built by NM-K04..K08, K06).
- D-NM9 Horden: disable after the audit, no reconstruction. D-NM15 names: RE first, else UNRESOLVED. D-NM19 Debug Area move pre-approved. D-NM20 no fallback ability without evidence. D-NM21: the UAT ran on the colo at 3f87b7e1.
- D-NM23 (architect): the seven review points and the packets that answer them.

## Open (owner; the orchestrator asks)

- D-NM24: widen D-NM8 to the whole Titan animation patch. Blocks NM-K02, K03.
- D-NM25: approve the lab checkpoints NM-V01..V04. Blocks them; each run also needs the user's yes. If refused, the architect drops V01..V04 from NM-G03's dependencies.

## Standing rule (D-NM22)

At each wave boundary: PR with the full-ci label from the wave's integration branch, then /release via PowerShell after merge. The next wave starts at once. Waves in flight together ship as one PR and one release.

## Next actions

1. `ops`: after PR #2101 merges, push `npc-combat-master/docs-2` and open its docs PR (full-ci). Never touch #2101's branch while it is queued.
2. `ops`: cut each integration branch from merged `origin/main` once its start condition holds (work-packets.md § Waves and shipping), then one worktree per Ready packet.
3. Dispatch the Ready packets of A1, A2, B1, C1, D1, F1, plus NM-E09 (E0) and NM-K01 (K1), in one message. A1 merges NM-A06 first. K packets coordinate with Cadacious (work-packets-k1.md § The K track).
4. Ask the owner D-NM24 and D-NM25 before K02, K03 or any V packet.

## In flight

None.

## Rules to remember

- Lab only for NM-V01..V04 (after D-NM25) and NM-G03, each after the user's yes. New opcodes, wire crypto and client UI beyond D-NM8/10/11 need their own decision.
- Status docs change once, in NM-G07. Wave report: `worknotes/wave-<W>-report.md`. Gated packets ("spec at gate") go back to the architect first.
