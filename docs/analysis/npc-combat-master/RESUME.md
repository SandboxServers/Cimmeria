# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md); review 3 [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md), follow-up [work-packets-r3c.md](work-packets-r3c.md); real-copy gate [work-packets-k18.md](work-packets-k18.md). Owner decisions, one list: [owner-decisions.md](owner-decisions.md). Patcher reference (campaign-neutral): [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md).

## State (2026-11-30)

- Design: 139 packets, 37 waves plus the reserved fix wave KVF (the NM-K11 ruling added NM-K16, the wave K0 ruling D1 added NM-K17, Lomiada's real-copy request added wave KV, NM-K18a..g; waves R2 and R3 added NM-A23, NM-D22 and NM-D23). Review 3 (main 0c2a641ec, after PR #2105) added 18 packets (K0, V0, R1, E0b, NM-F07, NM-A20); Lomiada's follow-up added NM-B11, B12, B13 (B2) and wave G0 (NM-G08). Every point §§ 1-18 has a disposition: [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md), sub-points in [worknotes/lomiada-review-3-subpoints.md](worknotes/lomiada-review-3-subpoints.md). Nothing is live-verified.
- Wave K0 merged as #2111 (81de4087b) before the review fixes; the fixes (pass 1b, S1-S3, passes 2 and 3) merged as PR #2114 (d033bc49a); the review ruling is in [worknotes/waveK0.md § PR 2111 review ruling](worknotes/waveK0.md#pr-2111-review-ruling-2026-11-30). The review-3 amendment merged as #2106; #2112 (Debug Area wave F) and #2113 (NM-D23) are also on main.
- **Gate NM-K18 (D-NM33, Lomiada 2026-11-30):** the patcher runs on copies of three stock packages (Twilla, AMBRat, CellBlock) before any Titan, Drone, Twilla or other `.upk` patch is built. Offline only, never the lab, no client install edit. NM-K02, K03, K04, K05, K07, K08 and `.upk` K09 cuts wait on it.
- Kept in scope (Lomiada 2026-11-30): the remaining encounter improvements and suitable terrain beyond the Debug Area test positions (handoff § 12); cut after F2 and NM-G01 (README Deliverables).
- NM-K01 is on main (#2105). NM-C01's route stays STRONGLY INFERRED until NM-V00 or C14 verifies it (Lomiada accepted 2026-11-30). Other packet states: the README packet table.
- Attribution: the Haiku trailers on NM-A04 (1bf76beda, 4c10bc727) and NM-B06 (b8384ed6d, 2078684b8) are truthful; never reword them.

## Decisions (see owner-decisions.md)

- Answered: D-NM5..11, 15, 19..22, 24..26; 2026-11-30 **D-NM28** APPROVED, **D-NM29** YES. D-NM33 (architect, Lomiada's request): the NM-K18 gate.
- D-NM27 (architect): ruled per operation after NM-K11 and NM-K13 (OD-1); the KV results feed it.
- Conditional, BlockedDecision when their gate is reached: OD-2 Ashrak armour tier (NM-D15), OD-3 D-NM31 NPC-to-NPC separation (NM-B12), OD-4 large-body radius source (NM-B04). Per item: OD-5..OD-8. Lab yes per run (OD-9, user).

## Next actions

1. `ops`: branch `npc-combat-master/kv-integration` exists (cut from main d033bc49a, carrying the NM-K18 ledger commit). Push it. The ship vehicle for the ledger commit (its own docs PR before any packet worktree is cut, or inside the one KV PR per D-NM18) is the orchestrator's call; confirm it before dispatching K18a or K18d.
2. Dispatch NM-K18a and K18d (worktrees `nm-k18a`, `nm-k18d`). After K18a merges into KV: K18b, K18c, K18f together; after K18d: K18e; then K18g. Each packet's review loop as usual.
3. A K18a report with U1 `failed` on a package: send it to the architect before dispatching the slices that use that package.
4. Wave boundary: any `failed` row goes to the architect for `worknotes/waveKV.md`, which cuts `NM-K18-F<op>` packets (wave KVF) or rules a Known limitation; then the KV PR ships.
5. Record the gate closure here and in work-packets-k18.md; only then cut K1b, K2 and NM-K05.
6. After NM-C01 merges (C1): cut `v0-integration`, dispatch NM-C14a; NM-V00 once C14a merges and the user says yes.
7. After wave B1 merges: cut `b2-integration`; NM-B11 and B13 run with B02 and B09. NM-B12 goes to the architect at its gate.
8. After wave E0 merges: cut `e0b-integration`, dispatch NM-E16. `ops`: confirm the Desktop Launcher rerun on main after #2105 (review 3 § 16). Rule 12 breaks ties. Amended packets' briefs cite their r3b or r3c row.

## Rules to remember

- Orchestrator: nothing is open for the owner; ask (AskUserQuestion) only when an OD gate is reached, with the recommendation from owner-decisions.md, and record the answer with its date.
- Lab only for NM-V00, V01..V04, G03 and patch lab-loads, each after the user's yes; wave KV never uses it. Each lab run also grades the § 15 smoke rows.
- No client bytes in the repo: names, refs, sizes, hashes only. Stock originals are read, never written.
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
