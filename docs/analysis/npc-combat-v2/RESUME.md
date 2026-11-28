# NPC combat V2: resume card

Campaign folder: `docs/analysis/npc-combat-v2/`. Ledger: [README.md](README.md). Spec: [batch-spec.md](batch-spec.md). Packets: [work-packets.md](work-packets.md) (waves 0-1), [work-packets-batches.md](work-packets-batches.md) (waves 2-3), [work-packets-w4-w6.md](work-packets-w4-w6.md) (waves 4a-6).

## State (2026-11-28, after the NR-10 gate)

- NR-01, 02 and 04-07 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). NR-10 is done: [batch-spec.md](batch-spec.md).
- **NR-03** (`nr-03`) and **NR-08** (`nr-08`) are in Review.
- V2 ships inside **one combined PR** with V1.1 (D-NR12). Every packet branches from the integration head (`ops` "branch at SHA") and merges back with `merge-noff.ps1`.
- Owner decided D-NR6 (733 Fists for B7), D-NR7 (set 4 for the six Elec-ribbon Goa'uld, EARLIEST LEGACY DATA) and D-NR10 (a RECONSTRUCTED stationary Twilla).
- Mirror rule (S9): a lineup row merges with its source or after it.

## Next action

1. Dispatch **NR-11** now (packet-coder). V1.1 NX-13 waits for it.
2. Merge **NR-03** before V1.1 NX-17 (both edit `docs/content/debug-area.md`).
3. Wave 2: NR-12 and NR-13 after NR-11 and NR-03; NR-14 after NX-17 too; NR-15 after NR-12. Merge order NR-11, NR-12, NR-13, NR-14, NR-15.
4. Wave 3: NR-21 to NR-25 after wave 2 ([work-packets-batches.md](work-packets-batches.md)).
5. Wave 4a after wave 3: merge order NR-33a, NR-32a, NR-31, NR-34, NR-36. NR-31 also needs NR-08.
6. Wave 4b: merge order NR-32b, NR-33b, NR-26a, NR-26b, NR-35 (NR-35 last).
7. Wave 5 lab (NR-40, NR-41), then wave 6 (NR-50, NR-51).

## In flight

| Packet | Worktree | Status |
|---|---|---|
| NR-03 | `nr-03` | Review |
| NR-08 | `nr-08` | Review |

## Open owner decisions

- **D-NR13** (BlockedDecision): the Straegis Beacon (77, lineup 1568). Recommend hold fire; NR-34 pins it NULL meanwhile.

## Gates and lab

Gates: A1 the Android has no animation of its own; A2 the only audio banks are drones and ScavDog; A3 the lab has no audio; A4 research needs the client tree. Lab: wave 5 only; ask first each time (D-NR11).
