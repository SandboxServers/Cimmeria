# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6). Spec: [batch-spec.md](batch-spec.md). **Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).**

## State (reconciled against git, 2026-11-28)

- Waves 0-2 are integrated on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), head `c0fd5fc00`. That covers NR-01..08 and NR-11..15; the shas are in the ledger. NR-10 is Done.
- Wave 2 ended `fix` at pass 3. The ruling ([worknotes/wave2.md](worknotes/wave2.md)) was applied at `27c6c9eb5`, and the ruling check returned `ship`.
- **The branch is not pushed** (no remote ref, no PR). It ships as one combined PR (D-NR12).
- **D-NR13 is decided: the Beacon attacks.** The reconcile added NR-34r (research), NR-20 (architect step), wave 4c (NR-27a/b creature bindings, NR-37 Beacon set 386, and NR-35 moved here), and removed 77 and 1568 from NR-31, NR-34 and NR-35.
- **Current wave: 3** (Ready): NR-21, NR-22, NR-23, NR-24, NR-25, plus NR-34r (wave 3r) in parallel.

## In flight

- None.

## Next action

1. `ops`: create worktrees `nr-21`..`nr-25` and `nr-34r` at the integration head. Dispatch them in one message with NY-40, NY-41 and the V1.1 wave 3 review.
2. Merge with `merge-noff.ps1` in the order NR-21, NR-22, NR-23, NR-24, NR-25. They share `entity_templates.sql`, so the coders anchor on the template id, not the line number. Then run the wave 3 review.
3. Wave 4a (NR-33a, NR-32a, NR-31, NR-34, NR-36) and the NR-20 architect step, in parallel.
4. Wave 4b: NR-32b, NR-33b, NR-26a, NR-26b. Then wave 4c: NR-27a and NR-37, then NR-27b, then NR-35. Each wave gets its own review.
5. NR-40: 2-3 lab sessions after NY-50. Ask "may I use the lab now?" before each one (D-NR11).

## Ids

- Set 386 is the Beacon's (NR-37). The creature bindings use event sets 1610-1619 and sequences **3120-3129**; NY-53 keeps 3101-3119.

## Open owner decisions

- None in V2. The V1.2 D-NY8 and D-NY13 do not block V2.
