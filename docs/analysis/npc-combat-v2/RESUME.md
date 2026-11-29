# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6) and, for PR 2, [../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md](../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 3 (NR-41a-d, rules Q1-Q10). Spec: [batch-spec.md](batch-spec.md).

## State (2026-11-28)

- **PR 1 of 2 merged to main as #2098 (`066e4b913`).** PR 2 is the integration branch `npc-combat-all/pr2-integration` (worktree `npc-pr2`, head `6db223876`): not pushed, no PR yet.
- **Waves 4a, 4b and 4c are integrated**, NR-38 included (`a250beae9`). TEST ONLY / NOT TESTED LIVE.
- D-NR13 (the Beacon attacks) is NR-37: ability 3510 Straegis Beacon Pulse (effect 9180, presentation 1509), set 386 on 77 and 1568, spawn 14346.
- V1.1 D-NX13 (owner, 2026-11-28): NX-32b also serves 3510's category-2 definition, after NX-32a confirms.

## Ready now

- Wave R1 (game-archaeology-specialist): NR-41b (PRU and ScavDog attack anims, creature radii, RotationRate), NR-41c (Beacon glow, attack and hit assets).
- Wave R2 (packet-coder): NR-41a (hostile drone template 1396, spawn 14364).

## Blocked

- NR-41d: NX-32c merged, NR-41b and NX-32d radii.
- NR-40 lab UAT: folds into lab L3 (V1.2 NY-53b, L3-B and L3-Z); ask "may I use the lab now?" first (D-NR11).
- NR-50/51: with NX-40/41 and NY-60/61 as one close; status docs once; `regen.py` once; open PR 2 with full-ci added BEFORE the push.

## Ids

- Event sets 1610-1614 and sequences 3120-3124 belong to NR-27a/b; 1615-1619 and 3125-3129 stay free. NY-53 keeps 1601-1609 and 3101-3119.
- NR-37: ability 3510, effect 9180, effect NVPs 502-503, set 386. NPC test ids 340_270-275 (NR-27a/b), 340_315 (NR-37) and 340_364 (NR-41a).
- NR-41a: template 1396, spawn 14364.

## Open owner checks (not blocking)

- NR-34r Q2: Beacon Pulse damage 16H 80F and cooldown 3 are placeholders (D-NR8).
- Q6 (fall back to presentation 1506) is withdrawn: NR-41c researches the Beacon's original assets, and no fallback is chosen without its evidence.
- No V2 decision blocks a packet; the V1.2 and V1.1 owner calls (D-NY8, D-NY13, D-NX13) were decided 2026-11-28.
