# npc-combat-v1-2 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md) (waves 1-2), [work-packets-w3-w7.md](work-packets-w3-w7.md) (waves 3-7). Reconciles: [lomiada-uat-2026-11-28-reconcile.md](worknotes/lomiada-uat-2026-11-28-reconcile.md), [sync-hiccup-packets-2026-11-29.md](worknotes/sync-hiccup-packets-2026-11-29.md) (NY-53n/o/p) and [lomiada-handoff-2026-11-29-reconcile.md](worknotes/lomiada-handoff-2026-11-29-reconcile.md) (NY-54a-p).

## State (2026-11-29)
- PR 1 is #2098 (`066e4b913`, merged). PR 2 is `npc-combat-all/pr2-integration` (worktree `npc-pr2`), not pushed.
- V1.2 waves 1-5 are integrated; NY-10 and NY-20 are Done; eight packets are cancelled (NY-53j on 2026-11-29, D-NY15 = A).
- The owner decided D-NY8, D-NY13, D-NY14 and D-NY15 = A. Open decisions are listed below.

## Ready now
- NY-53n and NY-53o (wave S1; in review or running; merge NY-53o first). NY-53p waits for the lab lease.
- NY-54a-j: wave H1 (a-f) and wave H2 (g-j); no lab; merge in id order, one wave review each.
- NY-53h, NY-53l, NY-53m (R3) and NX-32e (V1.1).

## Lab-gated (ask first, D-NY11)
- NY-53b (L3, with the handoff § 3 rows T-PH to X4), then NY-53p in the same lease once NY-53n is merged.
- NY-53i-c, NY-53d-a/b (L3-R), NY-53i-d, NX-30/31, NR-40. NY-52 (Lomiada) after the fixes.

## Gated and held
- NY-54k (architect gate) after NY-54a-j and L3; NY-54l-p are reserved and cut only on their conditions.
- NR-41d: Held: reviewed ship at bbdef6815 on branch npc-combat-v2/nr-41d-large-creature-reach, NOT merged; superseded by NY-54l once NY-54d/e land.

## Open decisions
- D-NY16 (sync, BlockedDecision): delay ranged hits by projectile travel time. Raised only if NY-53n O4 and NY-53p M6 confirm H4.
- D-NY18 (handoff, BlockedDecision): signed client patch for the Straegis Titan animation. Default: known limitation.
- D-NY19 (handoff, BlockedDecision, not blocking): client-side Horden animation reconstruction. Default: tracked incomplete.
- NR-34r Q2 (V2, open): Beacon Pulse placeholder damage.
- D-NY17 is a fact, not a decision: which server Lomiada's 2026-11-28 UAT ran on. It decides whether NY-53p step 0 runs.

## Next action
1. Ask `ops` for worktrees `ny-54a` to `ny-54j`; cut the Ready branches at the integration head, one agent per packet.
2. Merge NY-53o, then NY-53n, into PR 2 with `merge-noff.ps1` once each packet review says ship.
3. Relay D-NY17 to the owner. Then ask "may I use the lab now?" and run NY-53b (L3 with § 3) and NY-53p in one lease.
4. After NY-54a-j and L3, run the NY-54k gate; cut only the fixes its evidence supports.
5. Close: NY-60/61 with NX-40/41 and NR-50/51; `regen.py` once; status docs once.

## Rules
- G1 no lab audio (the lab never grades a sound or sync row PASS); G3 a client patch needs a maintainer call; D-NY2 no generic substitution.
- Docs are CRLF; seeds only under `db/resources/`; `fight.rs` (590) and `death/mod.rs` (686) take no new logic.
