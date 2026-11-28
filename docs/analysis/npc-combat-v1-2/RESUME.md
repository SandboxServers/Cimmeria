# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2) and [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7, rules P1-P13). Gate ruling: [worknotes/NY-20.md](worknotes/NY-20.md). **Cross-campaign dispatch list: [worknotes/next-dispatch-2026-11-28.md](worknotes/next-dispatch-2026-11-28.md).**

## State (reconciled against git, 2026-11-28)

- Waves 1-4 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), head `346958789`. That covers NY-01..09, 11, 22a, 24a, 24b, 25, 26, 31, 34 and 35; the shas are in the ledger. NY-10 is Done (partial) and NY-20 is Done. Seven packets are cancelled.
- The wave 3-4 review returned `ship` at pass 3 (fixes `adb9e4be0`, `c0fd5fc00`).
- **The branch is not pushed** (no remote ref, no PR). It ships as one combined PR with V1.1 and V2 (D-NY7).
- Wave 5 integrated (NY-40 `73b3abe29`, NY-41 `318cc4452`); wave 5 review next, then NY-50 and NY-51 (ask first, D-NY11).

## In flight

- None.

## Next action

1. Wave 5 review on `npc-combat-all`: fix pass 1 is `wave5-fix-1` (review fixes for NY-40 and NY-41).
2. Then NY-50 and NY-51 once the review ships.
3. NY-50 + NY-51 (lab L2, one lease): ask "may I use the lab now?" first (D-NY11).
4. The architect cuts NY-53 from the FAIL rows. NY-53 uses ids 1601-1609 and 3101-3119, updates the `map.len()` pin, and merges before V2 wave 4c.
5. NY-60 and NY-61 run with NX-40/41 and NR-50/51. The close-out runs `regen.py` (the generated blocks are stale).

## Open owner decisions

- D-NY8: who signs off sound and on-screen sync. NY-52 is BlockedDecision.
- D-NY13: does the Straegis Titan hold its ranged band under NY-26? BlockedDecision; recommended yes, settled at the NX-30 owner watch. It blocks no dispatch.

## Gates and rules

- G1 no lab audio; G3 a client patch needs a maintainer call; G4 refill by death.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.
- Follow-up: `fight.rs` is 590 lines (soft cap 500), so a later packet splits it.
