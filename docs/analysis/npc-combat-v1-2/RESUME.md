# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2) and [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7, rules P1-P13). Gate ruling: [worknotes/NY-20.md](worknotes/NY-20.md). Cross-campaign dispatch list: [worknotes/next-dispatch-2026-11-28.md](worknotes/next-dispatch-2026-11-28.md).

## State (reconciled against git, 2026-11-28)

- **Partial PR 1 contains everything merged so far** on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). For V1.2 that covers NY-01..09, 11, 22a, 24a, 24b, 25, 26, 31, 34, 35 and wave 5's NY-40 `73b3abe29` and NY-41 `318cc4452`. The shas are in the ledger. NY-10 is Done (partial) and NY-20 is Done. Seven packets are cancelled.
- The wave 3-4 review returned `ship` at pass 3 (fixes `adb9e4be0`, `c0fd5fc00`).
- The wave 5 review returned `ship` at pass 3 (`wave5-review-3.md`). Its fix passes are `39f0d69c3` (pass 1, after `wave5-review-1.md` returned `fix`) and `da08f7cf2` (pass 2, after `wave5-review-2.md` returned `fix`).
- PR 1 of 2 is #2098 (SandboxServers/Cimmeria); everything merged to date ships there; PR 2 carries the remainder listed here (D-NY7).

## In flight

- None.

## Remaining for PR 2

- NY-50 and NY-51 (lab L2, one lease, ask first, D-NY11), now that wave 5 has shipped.
- NY-52 (BlockedDecision, D-NY8: who signs off sound and on-screen sync).
- NY-53: the architect cuts it from the FAIL rows. It uses ids 1601-1609 and 3101-3119, updates the `map.len()` pin, and merges before V2 wave 4c.
- Fix packets that the waves still owe.
- NY-60 and NY-61 with NX-40/41 and NR-50/51: one close-out for PR 2. The close-out runs `regen.py` (the generated blocks are stale).
- NX-07F (BlockedDependency on U9) and D-NY13 are open and belong to this close as well.

## Next action

1. Lab L2 (NY-50 + NY-51, one lease): ask "may I use the lab now?" first (D-NY11).
2. The architect cuts NY-53 from the FAIL rows and merges it before V2 wave 4c.
3. Run NY-60 and NY-61 with NX-40/41 and NR-50/51 as one close for PR 2.

## Open owner decisions

- D-NY8: who signs off sound and on-screen sync. NY-52 is BlockedDecision.
- D-NY13: does the Straegis Titan hold its ranged band under NY-26? BlockedDecision; recommended yes, settled at the NX-30 owner watch. It blocks no dispatch.

## Gates and rules

- G1 no lab audio; G3 a client patch needs a maintainer call; G4 refill by death.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.
- Follow-up: `fight.rs` is 590 lines (soft cap 500), so a later packet splits it.