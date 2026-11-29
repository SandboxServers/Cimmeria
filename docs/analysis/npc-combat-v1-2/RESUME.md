# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7). Reconciles: [lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md), [sync-hiccup-packets-2026-11-29.md](worknotes/sync-hiccup-packets-2026-11-29.md) (NY-53n/o/p) and [lomiada-handoff-2026-11-29-reconcile.md](worknotes/lomiada-handoff-2026-11-29-reconcile.md) (NY-54a-p).

## State (2026-11-29)
- PR 1 is #2098 (`066e4b913`, merged). PR 2 is `npc-combat-all/pr2-integration` (worktree `npc-pr2`), not pushed. Everything in PR 2 is TEST ONLY / NOT TESTED LIVE.
- V1.2 waves 1-5, R1-R3, F1, S1, H1 and H2 are integrated (head `7f528e53d`); NY-10 and NY-20 are Done; eight packets are cancelled (NY-53j, D-NY15 = A).
- The lab run (L3) was SKIPPED for PR 2 by owner decision; every lab row goes to a follow-up PR.

## Ready, not in PR 2
- NY-53h, NY-53l, NY-53m (R3) and NX-32e (V1.1).

## Lab-gated, unrun (ask first, D-NY11)
- NY-53b (L3 with the handoff § 3 rows), NY-53p (same lease), NY-53i-c, NY-53d-a/b (L3-R), NY-53i-d, NY-50, NY-51, NX-30/31, NR-40.
- NY-52 (Lomiada: sound and sync stay hers, D-NY8) after L3 and the fixes.

## Gated and held
- NY-54k (architect gate) after L3. Owes the wave H1+H2 review items D1 (NY-54l contract: `COMBINED_RADII + h` against `reach + radius`), D2 (ids 54n 1615/3125, 54o 1616-1617/3126-3127, 54p 1618-1619/3128-3129), D3 (NY-54j finding 3) and D4 (only the NY-54e report is tracked). NY-54l-p are reserved.
- NR-41d: Held (ship at bbdef6815, NOT merged); superseded by NY-54l.

## Open decisions (none decided)
- D-NY16 (BlockedDecision): delay ranged hits by projectile travel time; NY-53n O4 is pinned server-side, NY-53p M6 remains.
- D-NY18 (BlockedDecision): signed client patch for the Titan animation. Default: known limitation.
- D-NY19 (BlockedDecision, not blocking): client-side Horden reconstruction. Default: tracked incomplete.
- NR-34r Q2 (V2): Beacon Pulse placeholder damage. D-NY17 is a fact for the owner relay, not a decision.

## Next action
1. Push PR 2 with full-ci (ops; `regen.py` first). 2. Dispatch NY-53h, NY-53l, NY-53m, NX-32e. 3. Ask "may I use the lab now?" and run L3 in the follow-up PR; then the NY-54k gate.

## Rules
- G1 no lab audio; G3 a client patch needs a maintainer call; D-NY2 no generic substitution.
- Docs are CRLF; seeds only under `db/resources/`; `fight.rs` (590) and `death/mod.rs` (686) take no new logic.
