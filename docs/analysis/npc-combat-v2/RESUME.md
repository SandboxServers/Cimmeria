# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6). Spec: [batch-spec.md](batch-spec.md). Cross-campaign dispatch list: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).

## State (2026-11-28)

- **PR 1 of 2 merged to main as #2098 (`066e4b913`).** PR 2 is the integration branch `npc-combat-all/pr2-integration` at `494424c96`: not pushed, no PR yet.
- **Waves 4a, 4b and 4c are integrated** into that branch (NR-31, 32a, 32b, 33a, 33b, 34, 35, 36, 26a, 26b, 27a, 27b, 37). TEST ONLY / NOT TESTED LIVE.
- The wave 4c review (`wave4c-review-1`) returned `fix`; its notes and the wave 4a ruling-check N1 are applied in the wave 4c fix pass 1 (report `wave4c-fix-1`).
- D-NR13 (the Beacon attacks) is NR-37: ability 3510 Straegis Beacon Pulse (effect 9180, presentation 1509), set 386 seeded on 77 and 1568, spawn 14346.

## Remaining for PR 2, in order

1. Wave 4c review pass 2 and the ruling check. Then NR-38: convert the 29 remaining `file.sql:NNN` registry cites to id form (spec in worknotes/wave4a.md § NR-38).
2. Round E: NR-40 lab sessions (ask the user first; gate NY-50). NX-32 and NY-53 fixes. NY-52 is blocked on D-NY8. D-NY13 is open.
3. Round F: campaign reviews NX-40, NR-50 and NY-60; one documentation-writer pass; close-outs; status docs once; regen.py once; open PR 2 with full-ci added BEFORE the push.

## Next action

1. Start the wave 4c review pass 2 and the ruling check at the fix-pass head.
2. Run NR-38 after the wave 4c review passes return `ship`.
3. Ask "may I use the lab now?" before each NR-40 session (D-NR11).

## Ids

- Event sets 1610-1614 and sequences 3120-3124 go to NR-27a/b; 1615-1619 and 3125-3129 stay free. NY-53 keeps 1601-1609 and 3101-3119.
- NR-37: ability 3510, effect 9180, effect NVPs 502-503, set 386. NPC test ids 340_270-275 (NR-27a/b) and 340_315 (NR-37).

## Open owner checks (not blocking)

- NR-34r Q2: Beacon Pulse damage 16H 80F and cooldown 3 are placeholders (D-NR8). Q6: fall back to presentation 1506 if 1509 reads badly in the lab.
- No V2 decision blocks a packet. D-NY8 (NY-52) and D-NY13 block PR 2 only.
