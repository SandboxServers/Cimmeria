# NPC combat V1.1: resume card

Campaign folder: `docs/analysis/npc-combat-v1-1/`. Ledger: [README.md](README.md). Kit: [kit-spec.md](kit-spec.md). Packets: [work-packets.md](work-packets.md) (waves 0-1), [work-packets-w2-w5.md](work-packets-w2-w5.md) (waves 2-5).

## State (2026-11-28, after the NX-10 gate)

- NX-01..09 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). NX-10 is done: [kit-spec.md](kit-spec.md).
- V1.1 and V2 ship as **one combined PR** from that branch (D-NX12). Every packet branches from the integration head (`ops` "branch at SHA") and merges back with `merge-noff.ps1` after its review loop returns `ship`.
- Owner decided D-NX1-8 (all recommendations taken): 983 Bite for Horden; Titan-only 3500-3503; accept "<Unknown Ability>" (NX-18 not needed); no minion, a ground point plus a delayed area hit; a damage phase at 50% HP; screenshots plus one owner watch session; loot table 40 with item 2041 on spawn 14320.
- V2 NR-03 and NR-08 are in Review. V2 NR-11 is Ready.

## Next action (wave 2, then wave 3)

1. Dispatch now: **NX-12a** (packet-coder) and **NX-14** (rust-gameserver-dev).
2. After NX-12a is in: **NX-11** and **NX-12b**.
3. After V2 NR-03 is in: **NX-17** (both edit `docs/content/debug-area.md`).
4. After NX-11, NX-17 and V2 NR-11 are in: **NX-13** (NR-11 relaxes the V1 lineup guard).
5. After NX-14: **NX-15a**; after NX-15a: **NX-15b**.
6. Wave 2 merge order: NX-12a, NX-11, NX-12b, NX-13, NX-14, NX-15a, NX-15b. Then the wave review on `npc-combat-all`.
7. Wave 3: NX-16 and NX-20 after wave 2 and NX-17; NX-19 after NX-16, NX-17 and NX-20.
8. NX-07F waits for U9. U6 (pawn velocity) goes into the next lab session.

## In flight

| Packet | Worktree | Status |
|---|---|---|
| none | | |

## Open owner decisions

- none for V1.1. V2 still has D-NR13 (the Beacon; hold fire recommended).

## Gates and lab

Gates: G1 Horden has no animation in any build; G2 neither creature has sound; G3 the lab has no audio; G4 the Titan kit was never cooked; G5 research needs the owner's client tree. Lab: wave 4 only; ask "may I use the lab now?" and wait for a yes (D-NX10).
