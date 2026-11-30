# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger: [README.md](README.md). Packets: [work-packets.md](work-packets.md); review-3 amendment [work-packets-r3a.md](work-packets-r3a.md), [work-packets-r3b.md](work-packets-r3b.md).

## State (2026-11-30)

- Design: 123 packets, 33 waves. Lomiada's review 3 (main 0c2a641ec, after PR #2105) added waves K0, V0, R1, E0b, NM-F07 (F1) and NM-A20 (K3): 18 packets; answer in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md) (D-NM30). Nothing is live-verified.
- The amendment sits on branch `npc-combat-master/lomiada-review-3` (worktree `nm-review3`), committed, not pushed.
- NM-K01 is on main (#2105). NM-C01 is under its architect re-spec ruling (`worknotes/NM-C01.md`). Other packet states: the README packet table.
- Attribution: the Haiku trailers on NM-A04 (1bf76beda, 4c10bc727) and NM-B06 (b8384ed6d, 2078684b8) are truthful; never reword them.

## Decisions (see README Decisions)

- Owner 2026-11-29: D-NM5..D-NM11, D-NM15, D-NM19..D-NM21, D-NM24, D-NM25, D-NM26 point 5. User: D-NM22, D-NM26 points 1-4.
- D-NM27 (architect): Open and widened; ruled per operation after NM-K11 and NM-K13 (r3a § D-NM27 ruling rule).
- Owner decisions answered 2026-11-30: **D-NM28** APPROVED (extra NM-V00 lab probe; each run still needs the user's yes) and **D-NM29** YES (target-frame fixes beyond D-NM11 as separate, versioned, reversible patches, each reported to the owner before shipping). Conditional: the Ashrak armour tier at the NM-D15 gate if NM-D20 finds no evidence.

## Next actions

1. `ops`: push `npc-combat-master/lomiada-review-3` and open the docs PR; a fresh `packet-reviewer` reviews it first.
2. Orchestrator: D-NM28 and D-NM29 are answered (2026-11-30); ask the owner (AskUserQuestion) only for a new decision, and record any answer with the date.
3. `ops`: confirm the Desktop Launcher workflow rerun on main after #2105 passed (review 3 § 16); record the run id in the wave report.
4. After the amendment merges: cut `k0-integration` and `r1-integration`; dispatch NM-K11, K12, K14 and all six R1 packets, and NM-F07 into `f1-integration`. Dispatch rule 12 breaks ties.
5. After NM-C01 merges (wave C1): cut `v0-integration`, dispatch NM-C14a; NM-V00 only once NM-C14a is merged (D-NM28 approved 2026-11-30) and the user says yes to the lab.
6. After wave E0 merges: cut `e0b-integration`, dispatch NM-E16.
7. Carry on with the existing waves; any amended packet's brief cites its r3b amendment row.

## Rules to remember

- Lab only for NM-V00 (D-NM28 approved), NM-V01..V04, NM-G03 and patch lab-loads, each after the user's yes.
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
