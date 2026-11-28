# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6). Spec: [batch-spec.md](batch-spec.md). Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).

## State (2026-11-28)

- **PR 1 of 2 merged to main as #2098 (`066e4b913`).** It carries NR-01..08, NR-10..15 and wave 3 (NR-21..25, NR-34r). PR 2 carries the rest (D-NR12) and is pending.
- **Wave 4a is in flight**, cut at `066e4b913`: NR-33a (worktree `nr-33a`), NR-32a (`nr-32a`), NR-31 (`nr-31`), NR-34 (`nr-34`) and NR-36 (`nr-36`).
- **NR-20 is done.** It wrote NR-27a, NR-37 and NR-27b into [work-packets-w4-w6.md § Wave 4c](work-packets-w4-w6.md#wave-4c-creature-bindings-the-beacon-and-the-recount-4-packets-on-the-integration-branch). All three are Ready once their dependencies are in.
- D-NR13 (the Beacon attacks) becomes NR-37: new ability 3510 Straegis Beacon Pulse (effect 9180, 16H 80F, cooldown 3, presentation 1509), set 386 on 77 and 1568, and a stationary spawn 14346.

## Remaining for PR 2

- Wave 4a: the review loops for the five packets in flight, then the wave review.
- Wave 4b: NR-32b, NR-33b, NR-26a, NR-26b.
- Wave 4c: NR-27a and NR-37 in parallel, then NR-27b, then NR-35. Merge order NR-27a, NR-37, NR-27b, NR-35.
- NR-40: 2-3 lab sessions after NY-50 (BlockedDependency, lab: ask first).
- Fix packets that each wave review returns.
- The V2 campaign review and close-out (NR-50, NR-51, as one close for PR 2).
- NY-52 (BlockedDecision, D-NY8) and D-NY13 do not block V2, but they block PR 2.

## Next action

1. As each wave 4a packet returns `done`, start its review loop; then run the wave 4a review.
2. Wave 4b at the integration head after wave 4a merges.
3. Wave 4c in the order above. NR-27b's branch is cut after both NR-27a and NR-37 merge.
4. NR-40 after NY-50: ask "may I use the lab now?" before each session (D-NR11).

## Ids

- Event sets 1610-1614 and sequences 3120-3124 go to NR-27a/b; 1615-1619 and 3125-3129 stay free. NY-53 keeps 1601-1609 and 3101-3119.
- NR-37: ability 3510, effect 9180, effect NVPs 502-503, set 386. NPC test ids 340_270-275 (NR-27a/b) and 340_315 (NR-37).

## Open owner checks (not blocking)

- NR-34r Q2: Beacon Pulse damage 16H 80F and cooldown 3 are placeholders (D-NR8). Q6: fall back to presentation 1506 if 1509 reads badly in the lab.
- No V2 decision blocks a packet. The V1.2 D-NY8 and D-NY13 block PR 2 only.
