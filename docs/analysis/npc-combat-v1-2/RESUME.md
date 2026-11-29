# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7, rules P1-P13) and the UAT reconcile [worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md) (§ 3: waves R1-R3, rules Q1-Q10; § 4: lab L3; § 5: owner decisions).

## State (2026-11-28)

- PR 1 is #2098 (`066e4b913`, merged). PR 2 is `npc-combat-all/pr2-integration` (worktree `npc-pr2`, head `94356af75`), not pushed.
- V1.2 waves 1-5 are integrated; the wave 5 review returned `ship` at pass 3. NY-10 and NY-20 are Done; seven packets are cancelled.
- Lomiada's PR #2098 UAT follow-up is reconciled: 15 new packets across NX, NY and NR (the note's § 3).
- **Open owner decision: D-NY15** (BlockedDecision; gates NY-53j). The owner decided D-NY8, D-NY13, D-NY14 and V1.1 D-NX13 on 2026-11-28 (§ 5).

## Ready now

- Wave R1 (docs only) is merged: NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c. Its wave review is in progress.
- Wave R2, alongside R1, merging after it: NR-41a (packet-coder), NY-53c and NY-53e (npc-ai-spawn-advisor).
- V1.1 NX-32c (packet-coder): Titan reach 7.2 m from NX-04; merges after R2.

## Blocked

- V1.1 NX-32b (rust-gameserver-dev): Ready after NX-32a merges and holds the hypothesis.
- NY-53b lab L3: R2 merged, then ask "may I use the lab now?" (D-NY11). It runs NY-50/51.
- Wave F2: NR-41d (NX-32c, NR-41e, NX-32d), NY-53d-a/b (L3-R), NY-53i-d (NY-53i-c shows C5), NY-53j (D-NY15 = B).
- NY-52: Lomiada's audio and sync sign-off (D-NY8 decided); waits for L3 and the fixes.
- NY-53i-c lab death beat rides L3-Z. NY-53h is cut (R3, worknotes/ny-53a-ruling.md); NY-53l and NY-53m are Ready after R1.

## Next action

1. `ops` cuts the ten Ready branches at the integration head; one agent per packet.
2. One packet-reviewer per wave (R1, then R2) at the boundary; NX-32c gets its own loop.
3. After R2 merges, ask for the lab and run L3 per § 4 (log level and packet tap there).
4. Close: NY-60/61 with NX-40/41 and NR-50/51; `regen.py` once; status docs once.

## Rules

- G1 no lab audio (the lab never grades a sound or sync row PASS); G3 a client patch needs a maintainer call; D-NY2 no generic substitution.
- Docs are CRLF; seeds only under `db/resources/`; `fight.rs` (590) and `death/mod.rs` (686) take no new logic.
