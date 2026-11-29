# npc-combat-v2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-batches.md](work-packets-batches.md) (waves 2-3 and the shared rules), [work-packets-w4-w6.md](work-packets-w4-w6.md) (§ Wave 3r and waves 4a-6) and, for PR 2, [../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md](../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 3 (NR-41a-d, rules Q1-Q10). Spec: [batch-spec.md](batch-spec.md).

## State (2026-11-29)

- **PR 1 of 2 merged to main as #2098 (`066e4b913`).** PR 2 is the integration branch `npc-combat-all/pr2-integration` (worktree `npc-pr2`): not pushed, no PR yet.
- **Waves 4a, 4b and 4c are integrated**, NR-38 included (`a250beae9`). TEST ONLY / NOT TESTED LIVE.
- D-NR13 (the Beacon attacks) is NR-37: ability 3510 Straegis Beacon Pulse (effect 9180, presentation 1509), set 386 on 77 and 1568, spawn 14346.
- V1.1 D-NX13 (owner, 2026-11-28): NX-32b also serves 3510's category-2 definition (integrated `1a22268e9`).
- Integrated on the branch: NR-41a (8d0befd37), NR-41b (aad40876c), NR-41c (22a50bd39), NR-41e (merge 0fba284df, packet 03e414771, fixes bde92c313). Wave H1+H2 review fixes: 836308ee2, 7f528e53d. Head `7f528e53d`. The lab run was SKIPPED for PR 2 by owner decision; NR-40 and every lab row go to a follow-up PR after L3. TEST ONLY / NOT TESTED LIVE.

## Held

- NR-41d (F2) is Held: reviewed ship at bbdef6815 on branch npc-combat-v2/nr-41d-large-creature-reach, NOT merged; superseded by NY-54l (NY-54d/e have landed; the NY-54k gate decides after L3) (NR-41e integrated at `0fba284df`; NR-41b, NR-41c and NR-41a are merged).

## Blocked

- NR-40 lab UAT: folds into lab L3 (V1.2 NY-53b, L3-B and L3-Z); ask "may I use the lab now?" first (D-NR11).
- NR-50 review pass 1 filed (`.claude/reports/npc-combat-all/nr-50-campaign-review-1.md`); NR-51 close-out docs landed in PR 2. `regen.py` is run by ops after; open PR 2 with full-ci added BEFORE the push.

## Ids

- Event sets 1610-1614 and sequences 3120-3124 belong to NR-27a/b; 1615-1619 and 3125-3129 are reserved for V1.2 NY-54n/o/p (V1.2 README, Id split). NY-53 keeps 1601-1609 and 3101-3119.
- NR-37: ability 3510, effect 9180, effect NVPs 502-503, set 386. NPC test ids 340_270-275 (NR-27a/b), 340_315 (NR-37) and 340_364 (NR-41a).
- NR-41a: template 1396, spawn 14364.

## Open owner checks (not blocking)

- NR-34r Q2 (still open): Beacon Pulse damage 16H 80F and cooldown 3 are placeholders (D-NR8).
- Q6 (fall back to presentation 1506) is withdrawn: NR-41c researches the Beacon's original assets, and no fallback is chosen without its evidence.
- No V2 decision blocks a packet; the V1.2 and V1.1 owner calls (D-NY8, D-NY13, D-NX13) were decided 2026-11-28.
