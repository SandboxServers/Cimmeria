# NPC combat V2: resume card

Campaign folder: `docs/analysis/npc-combat-v2/`. Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 0-1, NR-10), [work-packets-batches.md](work-packets-batches.md) (waves 2-6). Owner questions: [../npc-combat-v1-1/worknotes/owner-questions.md](../npc-combat-v1-1/worknotes/owner-questions.md).

## State (2026-11-28, wave boundary)

- NR-01, 02 and 04-07 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), each reviewed `ship`. Wave 0 passed its wave review.
- V2 ships inside **one combined PR** with V1.1 (D-NR12). Every later packet branches from the integration head (`ops` "branch at SHA") and merges back with `merge-noff.ps1`. There are no more `nr-w2`, `nr-w3` or `nr-w4` branches.
- Owner decided on 2026-11-28:
  - D-NR1: Unas hold fire. NR-07 found no Unas attack of their own.
  - D-NR2: one ability set per creature.
  - D-NR3: Lenny's baby (1557) stays NULL.
  - D-NR5: retire the 592 placeholder after B1.
- Effect 1092 (983 Bite) is now V1.1 NX-17's edit. A V2 packet that uses 983 reuses it and waits for NX-17.

## Next action

1. Dispatch **NR-03** (rust-gameserver-dev) and **NR-08** (game-archaeology-specialist) now. V1.1 NX-03, NX-04 and NX-05 are already on the branch. Merge NR-03 before V1.1 NX-17, because both edit `docs/content/debug-area.md`.
2. Ask the owner D-NR6, D-NR7 and D-NR10 (in owner-questions.md), together with V1.1's D-NX4-8.
3. Dispatch the **NR-10** architect gate (`batch-spec.md`). Its dependencies are met. Run it after the three answers, or now with the options carried and marked.
4. Waves 2-4 run on the integration branch in wave order, after NR-10. NR-31 also needs NR-08.

## In flight

| Packet | Worktree | Status |
|---|---|---|
| none | | |

## Open owner decisions (all BlockedDecision)

- D-NR6: recommend 733 Fists for the B7 hostiles (STRONGLY INFERRED), checked in the lab.
- D-NR7: recommend 710/584 for the six Elec-ribbon Goa'uld, as the client binds them.
- D-NR10: recommend a RECONSTRUCTED stationary Twilla set (1433 plus one ranged ability).

## Gates and lab

Gates: A1 the Android has no animation of its own (empty AnimSet stub, borrowed Relaxed stance); A2 the only audio banks are drones and ScavDog; A3 the lab has no audio; A4 research needs the client tree; A5 new ability ids need V1.1 D-NX4. Lab: wave 5 only, 2-3 sessions; ask first each time (D-NR11).
