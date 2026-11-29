# npc-combat-v1-1 resume card

Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md), [work-packets-w2-w5.md](work-packets-w2-w5.md) and, for PR 2, [../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md](../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 3 (NX-32a-d, rules Q1-Q10). Kit spec: [kit-spec.md](kit-spec.md). UAT checklist: [uat-checklist.md](uat-checklist.md).

## State (2026-11-29)

- PR 1 is #2098 (`066e4b913`, merged): NX-01..09, 11, 12a, 12b, 13..17, 19 and 20. NX-10 Done; NX-18 not needed.
- PR 2 is `npc-combat-all/pr2-integration` (worktree `npc-pr2`), not pushed.
- Wave reviews: wave 2 `ship` at pass 2; wave 3 `ship` at pass 3.
- **Owner decisions 2026-11-28:** D-NX13 amends D-NX4 (serve category-2 definitions for 3500-3503 and 3510, NX-32b, after the NX-32a trace confirms). V1.2 D-NY13: the Titan keeps its ranged band and gets a creature-specific melee reach (NX-32c). No V1.1 decision is open.

## Ready now

- NX-32a and NX-32d (R1) are merged; NX-32e (address-map rows, memory note, game-archaeology-specialist) is Ready but not in PR 2; its findings-index part landed in the PR 2 close-out. Brief addition: skip `regen.py`; ops runs it once after the close-out.

## Blocked

- NX-30/31 (Titan and Horden lab): L1 ran in part (`.claude/reports/npc-combat-all/l1-titan-server-evidence.md`, local report, not in git); the ledger rows read UATPending. The lab run was SKIPPED for PR 2 by owner decision (follow-up PR after L3). The Titan rows still owed run as L3-T in lab L3 (V1.2 NY-53b): ask "may I use the lab now?" (D-NX10). TEST ONLY / NOT TESTED LIVE.
- NX-07F: BlockedDependency on U9 (`pawn+0x3d2`, a lab read or a decompile).

## Next action

1. Dispatch NX-32e (V1.2 RESUME) in the follow-up PR.
2. After the PR 2 close-out: lab L3 (follow-up PR; NX-30/31, NX-32f and the L3-T/L3-B rows run there).

## Gates

- G1 no Horden animation; G2 no Horden or Titan sound bank; G3 no lab audio; G4 the Titan kit is RECONSTRUCTED; G5 research needs the client tree.
- Docs are CRLF; seeds only under `db/resources/`; reviewers review only the packet's own commits.
