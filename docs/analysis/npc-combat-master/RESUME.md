# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md).

## State (2026-11-29)

- Design: 105 packets, 29 waves (the NM-D05 ruling added NM-D05-F1 to D1). Nothing is live-verified; no PR #2100 UAT defect is fixed on `main` yet.
- Docs PR #2102 (branch `npc-combat-master/docs-2`, worktree `npc-master`) carries the amendment, its review fixes and these owner answers. Docs branch `npc-combat-master/docs-3` (worktree `npc-master3`) carries the rule-11 respec of NM-C01, C02 and D06 (2026-11-29).
- First wave: all 17 packets closed their packet loop (Reviewed-ship): NM-A01, A03, A04, A05, A06, B01, B03, B05, B06, B08, C05, C06, D03, D04, D05, F01, F02.
- Integration branches `a1`/`a2`/`b1`/`c1`/`d1`/`f1-integration` sit at 4ab549d29; `ops` is filling them in the worktrees `int-a1`, `int-a2`, `int-b1`, `int-c1`, `int-d1`, `int-f1` (a `nm-int1` worktree also exists).
- Attribution: the Haiku trailers on NM-A04 (1bf76beda, 4c10bc727) and NM-B06 (b8384ed6d, 2078684b8) are truthful; never reword them.

## Decisions (see README Decisions)

- Owner 2026-11-29: D-NM5..D-NM11, D-NM15, D-NM19..D-NM21 as recorded.
- Owner 2026-11-29: D-NM24 YES (D-NM8 widened to the whole Titan animation patch: K02, K03); D-NM25 YES (lab checkpoints V01..V04; each run still needs the user's yes); D-NM26 point 5 PRE-APPROVED (the release flow does the colo DEVELOPER_MODE step at each wave boundary without asking).
- D-NM22, D-NM26 points 1-4 (user): PR, repo release and colo release per wave boundary; Daniel Jackson posts each release; owner signs any client manifest (NM-K10).
- D-NM27 (architect, pending): K01 node-export creation vs a Known limitation for the Ancient Drone 81 and Titan one-shots; ruled when NM-C02 and NM-D06 return `none fits: needs a new export`. NM-K02, K03 and K08 gates wait on it.
- No owner decision is open. NM-K10 (per-patch signing) and spec-at-gate calls stay with the owner.

## Next actions

1. `ops`: merge the Reviewed-ship packets into their integration branches in each wave's merge order (A1: NM-A06 first); mark each row Integrated on its report.
2. Then dispatch: NM-C06a once NM-C06 is in `c1-integration`; NM-D05-F1 once NM-D05 is in `d1-integration`; NM-B09 once `b2-integration` is cut (NM-B04 waits on B09 and B05).
3. Still Ready with no commit yet: NM-A02, A07, A09, C04, D01, D02, D12, E09, K01. Rule-11 review done: NM-A08 is ready as written; NM-C01, C02 and D06 were respecified and are Ready. Their briefs name the existing branches `npc-combat-master/NM-<id>` and worktrees `nm-<id>` (at 4ab549d29), and tell the agent to read its section from `origin/main` once docs-3 merges, since the integration branches hold the older text.
4. When a wave's packets are all in: wave review loop, then the wave PR and release (D-NM22, D-NM26); DEVELOPER_MODE needs no question.
5. NM-K02, K03 and V01..V04 left BlockedDecision; they are BlockedDependency now and dispatch when their waves merge. Ask the user "may I use the lab now?" before each V run.

## Rules to remember

- Lab only for NM-V01..V04, NM-G03 and patch lab-loads, each after the user's yes. New opcodes, wire crypto and client UI beyond D-NM8/10/11/24 need their own decision.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
