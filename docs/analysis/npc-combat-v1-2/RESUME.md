# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (rules, contract, waves 1-2) and [work-packets-w3-w7.md](work-packets-w3-w7.md) (gate NY-20, waves 3-7).

## State (2026-11-28)

- Campaign designed from Lomiada's manual Z12 UAT of V1. Nothing dispatched yet.
- 32 packets in 7 waves, plus the NY-20 gate. Ships in the one combined PR with NX and NR from `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`).
- Packet branches `npc-combat-v1-2/NY-xx-<slug>`, worktrees `ny-xx`. `ops` merges each into the integration branch with `merge-noff.ps1` in the wave's merge order.

## Next action

1. Check for a live peer on NX-16, NX-20 and NR-15 (README § Coordination); they share files with NY-40 and NY-41 only.
2. Dispatch waves 1 and 2 together (they are all research or independent): NY-01, NY-02, NY-03, NY-04, NY-05, NY-06, NY-07, NY-08, NY-09.
3. NY-11 starts when NY-01 is merged into the integration branch.
4. NY-10 is a lab probe: ask the owner "may I use the lab now?" first (D-NY11, D-NC7). No packet drives the lab.
5. When NY-03..NY-10 are integrated, dispatch the architect for gate NY-20.

## In flight

- None.

## Open owner decisions (ask before the dependent packets)

- D-NY3 tactical range rule -> NY-26.
- D-NY4 `npc_ability_presentation` table -> NY-24, then NY-31.
- D-NY5 literal names for templates with no client text -> NY-25.
- D-NY8 who signs off sound and on-screen sync -> NY-52.

## Gates

- G1 the lab has no audio; G2 RE packets need the client tree; G3 a client patch needs a maintainer call; G4 `/gmsethealth` is missing (refill by death).

## Rules to remember

- Shared runtime first (D-NY12): wave 4 waits for NY-11, NY-21 and NY-22.
- Reviewers review only the packet's own commits. Docs are CRLF. Seeds only under `db/resources/`.
