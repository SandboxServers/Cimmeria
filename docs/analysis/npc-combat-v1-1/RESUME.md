# npc-combat-v1-1 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) and [work-packets-w2-w5.md](work-packets-w2-w5.md). Kit spec: [kit-spec.md](kit-spec.md). UAT checklist: [uat-checklist.md](uat-checklist.md). Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).

## State (reconciled against git, 2026-11-28)

- **Partial PR 1 contains everything merged so far** on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). That covers NX-01..09, 11, 12a, 12b, 13..17, 19 and 20, plus the V2 and V1.2 packets merged there (see the ledgers). NX-10 is Done; NX-18 is not needed.
- Wave 2 review: `ship` at pass 2 (it covered NX-17).
- Wave 3 review (NX-16, NX-19, NX-20) ran and shipped at pass 3: `wave3-review-1.md` (fix), `wave3-review-2.md` (fix), `wave3-review-3.md` (ship). Fixes are `8a8bcc281` (pass 1) and `98dc96e6f` (pass 2).
- PR 1 of 2 is #2098 (SandboxServers/Cimmeria); everything merged to date ships there; PR 2 carries the remainder listed here (D-NX12).
- NX-07F is BlockedDependency on U9.

## Remaining for PR 2

- V2 wave 4a, 4b and 4c; NR-20 (architect step, NR-27a/b and NR-37).
- Labs L1 (NX-30 + NX-31), L2 and NR-40. Each needs "may I use the lab now?" first (D-NX10); the owner watches one short session (D-NX7).
- Fix packets that the waves still owe.
- NY-52 (BlockedDecision, D-NY8).
- NX-07F (U9, `pawn+0x3d2`, read in the lab).
- D-NY13 (the Titan's ranged band, BlockedDecision; recommended "keep the hold").
- The three campaign reviews and close-outs (NX-40 and NX-41, NR-50/51, NY-60/61), as one close for PR 2.

## Next action

1. Lab L1 (NX-30 + NX-31, one session): ask "may I use the lab now?" first (D-NX10). Read U6 (pawn velocity) and, if possible, `pawn+0x3d2` (U9), which unblocks NX-07F. Output: `lab-results.md`.
2. The architect cuts NX-32 from the FAIL rows.
3. Run V2 wave 4a/4b/4c and NR-20 when their dependencies are in.
4. Run the three campaign reviews and the close-outs once the labs and fix packets are in.

## Open owner decisions

- None in V1.1 (D-NX1..8 decided). D-NY13 (V1.2 ledger) concerns the Titan: BlockedDecision.

## Gates

- G1 no Horden animation; G2 no Horden or Titan sound bank; G3 no lab audio; G4 the Titan kit is RECONSTRUCTED; G5 research needs the client tree.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.