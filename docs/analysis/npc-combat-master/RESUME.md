# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md); review 3 [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md), follow-up [work-packets-r3c.md](work-packets-r3c.md). Owner decisions, one list: [owner-decisions.md](owner-decisions.md). Patcher reference (campaign-neutral): [docs/engine/upk-patcher-capabilities.md](../../engine/upk-patcher-capabilities.md).

## State (2026-11-30)

- Design: 129 packets, 34 waves (the NM-K11 ruling added NM-K16, the wave K0 ruling D1 added NM-K17). Review 3 (main 0c2a641ec, after PR #2105) added 18 packets (K0, V0, R1, E0b, NM-F07, NM-A20); Lomiada's follow-up added NM-B11, B12, B13 (B2) and wave G0 (NM-G08). Every point §§ 1-18 has a disposition: [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md), sub-points in [worknotes/lomiada-review-3-subpoints.md](worknotes/lomiada-review-3-subpoints.md). Nothing is live-verified.
- The amendment and follow-up sit on branch `npc-combat-master/lomiada-review-3` (worktree `nm-review3`), committed, not pushed.
- Wave K0 is PR #2111 (`k0-integration`). Review pass 1 was ruled "fix in this PR" ([worknotes/waveK0.md § PR 2111 review ruling](worknotes/waveK0.md#pr-2111-review-ruling-2026-11-30)): fix pass 1b, slices S1, S2 and S3 and the review pass 2 doc fixes are committed on the branch; review pass 3 is the last gate before `ops` pushes, and the PR does not merge until it is clean.
- NM-K01 is on main (#2105). NM-C01's route stays STRONGLY INFERRED until NM-V00 or C14 verifies it (Lomiada accepted 2026-11-30). Other packet states: the README packet table.
- Attribution: the Haiku trailers on NM-A04 (1bf76beda, 4c10bc727) and NM-B06 (b8384ed6d, 2078684b8) are truthful; never reword them.

## Decisions (see owner-decisions.md)

- Answered: D-NM5..11, 15, 19..22, 24..26; 2026-11-30 **D-NM28** APPROVED, **D-NM29** YES.
- D-NM27 (architect): ruled per operation after NM-K11 and NM-K13 (OD-1).
- Conditional, BlockedDecision when their gate is reached: OD-2 Ashrak armour tier (NM-D15), OD-3 D-NM31 NPC-to-NPC separation (NM-B12), OD-4 large-body radius source (NM-B04). Per item: OD-5..OD-8. Lab yes per run (OD-9, user).

## Next actions

1. `ops`: push `npc-combat-master/lomiada-review-3` and open the docs PR; a fresh `packet-reviewer` reviews it first.
2. Orchestrator: nothing open for the owner now; ask (AskUserQuestion) only when an OD gate is reached, with the recommendation from owner-decisions.md; record answers with the date.
3. `ops`: confirm the Desktop Launcher workflow rerun on main after #2105 passed (review 3 § 16); record the run id.
4. After the PR merges: cut `g0-integration`, dispatch NM-G08; cut `k0-integration` and `r1-integration`, dispatch NM-K11, K12, K14 and the six R1 packets; NM-F07 into `f1-integration`. Rule 12 breaks ties.
5. After NM-C01 merges (C1): cut `v0-integration`, dispatch NM-C14a; NM-V00 once C14a merges and the user says yes.
6. After wave B1 merges: cut `b2-integration`; NM-B11 and B13 run with B02 and B09. NM-B12 goes to the architect at its gate.
7. After wave E0 merges: cut `e0b-integration`, dispatch NM-E16. Amended packets' briefs cite their r3b or r3c row.

## Rules to remember

- Lab only for NM-V00, V01..V04, G03 and patch lab-loads, each after the user's yes; each run also grades the § 15 smoke rows.
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
