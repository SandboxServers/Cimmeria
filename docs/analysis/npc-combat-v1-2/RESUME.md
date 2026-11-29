# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7, rules P1-P13) and the UAT reconcile [worknotes/lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md) (§ 3: waves R1-R3, rules Q1-Q10; § 4: lab L3; § 5: owner decisions).

## State (2026-11-28)

- PR 1 is #2098 (`066e4b913`, merged). PR 2 is `npc-combat-all/pr2-integration` (worktree `npc-pr2`), not pushed.
- V1.2 waves 1-5 are integrated; the wave 5 review returned `ship` at pass 3. NY-10 and NY-20 are Done; seven packets are cancelled.
- Lomiada's PR #2098 UAT follow-up is reconciled: 15 new packets across NX, NY and NR (the note's § 3).
- **Open owner decision: D-NY15** (BlockedDecision; gates NY-53j). The owner decided D-NY8, D-NY13, D-NY14 and V1.1 D-NX13 on 2026-11-28 (§ 5).

## Ready now

- Waves R1 and R2 are merged (R1: NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c; R2: NR-41a, NY-53c, NY-53e) and the wave review fixes are in. Ready now: NY-53g, NY-53i-a, NY-53i-b, NY-53h, NY-53l, NY-53m, NR-41e, NX-32e.
- V1.1 NX-32b (rust-gameserver-dev; serves 3500-3503 and 3510, brief additions in worknotes/followup-packets-2026-11-28.md § 5) and NX-32c (packet-coder; Titan reach 7.2 m from NX-04).

## Blocked

- NY-53b lab L3: R2 merged, then ask "may I use the lab now?" (D-NY11). It runs NY-50/51.
- Wave F2: NR-41d (NX-32c, NR-41e, NX-32d), NY-53d-a/b (L3-R), NY-53i-d (NY-53i-c shows C5), NY-53j (D-NY15 = B).
- NY-52: Lomiada's audio and sync sign-off (D-NY8 decided); waits for L3 and the fixes.
- NY-53i-c lab death beat rides L3-Z. NY-53h, NY-53l and NY-53m are Ready (listed above; NY-53h's spec is worknotes/ny-53a-ruling.md).

## Next action

1. `ops` cuts the Ready branches at the integration head; one agent per packet.
2. One packet-reviewer per wave at the boundary (R1 and R2 are reviewed); NX-32c gets its own loop.
3. R2 has merged: ask for the lab and run L3 per § 4 (log level and packet tap there).
4. Close: NY-60/61 with NX-40/41 and NR-50/51; `regen.py` once; status docs once.

## Rules

- G1 no lab audio (the lab never grades a sound or sync row PASS); G3 a client patch needs a maintainer call; D-NY2 no generic substitution.
- Docs are CRLF; seeds only under `db/resources/`; `fight.rs` (590) and `death/mod.rs` (686) take no new logic.
