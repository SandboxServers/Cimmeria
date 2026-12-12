# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-12, Addendum 8 (Jaffa faction master) planned in NM-J0. Ledger: [README.md](README.md), [addendum-7-ledger.md](addendum-7-ledger.md). Addendum 8: [disposition](addendum-8-disposition.md), [gate](addendum-8-gate.md), packets [J0/J1](work-packets-ad8.md) and [J2](work-packets-ad8-j2.md), [registry skeleton](registry/jaffa-master-registry.md). Addendum 7: [gate](addendum-7-gate.md), [packets](work-packets-ad7.md).

## Current wave

NM-U03 (D-NM89) merged as #2317, TEST ONLY / NOT TESTED LIVE. Addendum 8 is planned; nothing of it is in flight. No lab run has graded anything. C17 is 0 of 239 in every stage; every Jaffa row is stage 0. Main CI green; wireclient run 47985323336 failed `script_session_live_db_sees_the_arrival_dialog` (NM-J01 triages). Lab, lab-server and SigNoz MCPs were down at planning time.

## Dispatch now (Addendum 8)

1. **NM-J01** (ops): wireclient triage; NM-J01b only on its verdict.
2. **NM-J02, J04a, J04b** (J0, docs); then NM-J03 (ledger rows) last.
3. **Wave J1a** (J11, J12, J13, J14, J17, J19) on integration branch `npc-combat-master/j1a-research`; **J1b** (J15, J16, J18) on `j1b-research`. Local client copy only, read-only, hashes recorded (R13).
4. **Wave J2** code, one PR each: **NM-J21 first**, then J22 on it, then J23, J25, J27 on J22; **NM-J24** any time. NM-J26 waits on NM-J11.

## Open owner decisions (BlockedDecision; batches in [addendum-8-gate.md § 4](addendum-8-gate.md))

- **Batch 1:** answered 2026-12-12 (D-NM98 (d), NM-D46b, D-NM92, D-NM93); nothing to ask.
- **Batch 2 now:** D-NM104 (Jaffa group rules from D-NM45; J4 waits on it).
- **Batch 3 after J1a and each item's evidence (D-NM102: a J3 lab row; D-NM111: a player re-test; D-NM103: waits for a non-Jaffa staff inventory, no packet assigned):** D-NM102 (hybrid fire while walking), D-NM103 (D-NM89 scope), D-NM110 (189, 143, 144), D-NM111 (Bull rally cue).
- **Batch 4 after J1b and J17 (J17 is in J1a):** D-NM105 (role kits), D-NM106 (Zat, Cannon), D-NM107 (armour), D-NM108 (no voice bank).
- **Batch 5 only if needed:** D-NM109 (cover posture client correction).
- **Earlier, still open:** D-NM94, D-NM74, D-NM75, D-NM80, D-NM61, E08, AD5-3, OD-6, OD-9 per run, AD5-2.4.
- Architect rulings made: D-NM99 (tactical intent), D-NM100 (absorption; NM-U17 superseded by J24), D-NM101 (method 22 for NPCs).

## Still open from Addendum 7

- NM-U63 (D-NM98 (d) answered 2026-12-12: all verified original music events on by default, with an off switch; unblocked once its spec is written); NM-D46b and D-NM92/93 answered 2026-12-12 (ScavDog speed to the run reference and stale route goal; Ashrak investigated and fixed where the data proves it); NM-U08, U19, U22, U13, U15 at their gates; NM-L07b remainder, NM-L07c.
- Wave A6-6 on idle slots (O06j, O06i, S04c, S04d, B16c, O06k) and the NM-S04e ruling.
- Lab rows (V15, V16, V05-3, V06, V14, and every J3/J7 row) only with the owner's fresh yes (OD-9) and a lease.
- D-NM95 (music default on) conflicts with D-NM44 and Lomiada's "default off"; the owner's answer stands.

## Standing rules

- Every status report leads with the C17 matrix. A packet being complete does not make the gameplay complete.
- Docs are CRLF. No hand edits in `gen:` blocks. No lab, signing, publishing or deploy authority comes from any addendum.
