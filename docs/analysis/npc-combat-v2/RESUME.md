# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6). Spec: [batch-spec.md](batch-spec.md). Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).

## State (reconciled against git, 2026-11-28)

- **Partial PR 1 contains everything merged so far** on `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). For V2 that covers NR-01..08, NR-11..15, and wave 3 (NR-21, NR-22, NR-23, NR-24, NR-25 and NR-34r). The shas are in the ledger. NR-10 is Done.
- Wave 2 ended `fix` at pass 3. The ruling ([worknotes/wave2.md](worknotes/wave2.md)) was applied at `27c6c9eb5`, and the ruling check returned `ship`.
- Wave 3 ran and shipped at pass 2 (`wave3-review-2.md`, ship). Its fix pass 1 is `e6cf95722`, after `wave3-review-1.md` returned `fix`.
- Integrated wave 3 merges: NR-21 `7b9269be9`, NR-22 `212ab7f82`, NR-23 `346958789`, NR-24 `aa2c33420`, NR-25 `2a6d32e45`, NR-34r `52e9ac57d`.
- PR 1 of 2 is #2098 (SandboxServers/Cimmeria); everything merged to date ships there; PR 2 carries the remainder listed here (D-NR12).
- **D-NR13 is decided: the Beacon attacks.** The reconcile added NR-34r (research, now integrated), NR-20 (architect step), wave 4c (NR-27a/b creature bindings, NR-37 Beacon set 386, and NR-35 moved here), and removed 77 and 1568 from NR-31, NR-34 and NR-35.

## Remaining for PR 2

- Wave 4a: NR-33a, NR-32a, NR-31, NR-34, NR-36, and the NR-20 architect step (NR-27a/b and NR-37 specs).
- Wave 4b: NR-32b, NR-33b, NR-26a, NR-26b.
- Wave 4c: NR-27a and NR-37, then NR-27b, then NR-35.
- NR-40: 2-3 lab sessions after NY-50 (BlockedDependency, lab: ask first).
- Fix packets that each wave review returns.
- The V2 campaign review and close-out (NR-50, NR-51, as one close for PR 2).
- NY-52 (BlockedDecision, D-NY8) and D-NY13 do not block V2, but they block PR 2.

## Next action

1. Dispatch wave 4a (NR-33a, NR-32a, NR-31, NR-34, NR-36) and the NR-20 architect step, in parallel, at the integration head. Each wave gets its own review.
2. Wave 4b, then wave 4c in the order above.
3. NR-40 after NY-50: ask "may I use the lab now?" before each session (D-NR11).

## Ids

- Set 386 is the Beacon's (NR-37). The creature bindings use event sets 1610-1619 and sequences **3120-3129**; NY-53 keeps 3101-3119.

## Open owner decisions

- None in V2. The V1.2 D-NY8 and D-NY13 do not block V2 but do block PR 2.