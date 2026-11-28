# npc-combat-v1-1 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) and [work-packets-w2-w5.md](work-packets-w2-w5.md). Kit spec: [kit-spec.md](kit-spec.md). UAT checklist: [uat-checklist.md](uat-checklist.md). **Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).**

## State (reconciled against git, 2026-11-28)

- Waves 0-3 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), head `c0fd5fc00`. That covers NX-01..09, 11, 12a, 12b, 13..17, 19 and 20; the shas are in the ledger. NX-10 is Done, and NX-18 is not needed.
- Wave 2 review: `ship` at pass 2 (it covered NX-17). **The wave 3 review (NX-16, NX-19, NX-20) has not run.**
- **The branch is not pushed** (no remote ref, no PR). It ships as one combined PR with V2 and V1.2 (D-NX12).
- NX-07F is BlockedDependency on U9.

## In flight

- None.

## Next action

1. NX-W3R: one packet-reviewer runs the wave 3 review on `npc-combat-all` and writes `.claude/reports/npc-combat-v1-1/wave3-review-1.md`. Dispatch it in round A. Fix notes go to a fresh packet-coder there, only while no merge is running.
2. Lab L1 (NX-30 + NX-31, one session): ask "may I use the lab now?" first (D-NX10).
   - The owner watches one short session (D-NX7).
   - Use that watch to settle D-NY13, the Titan's ranged band.
   - Also read U6 (pawn velocity) and, if possible, `pawn+0x3d2` (U9), which unblocks NX-07F.
   - Output: `lab-results.md`.
3. The architect cuts NX-32 from the FAIL rows.
4. NX-40 and NX-41 run with NR-50/51 and NY-60/61, as one close for the one combined PR.

## Open owner decisions

- None in V1.1 (D-NX1..8 decided). D-NY13 (V1.2 ledger) concerns the Titan: BlockedDecision, recommended "keep the hold".

## Gates

- G1 no Horden animation; G2 no Horden or Titan sound bank; G3 no lab audio; G4 the Titan kit is RECONSTRUCTED; G5 research needs the client tree.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.
