# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger and the end-to-end position: [README.md](README.md#end-to-end-position-2026-12-01-main-a659e5295). Gate specs: [work-packets-gate1.md](work-packets-gate1.md), [work-packets-gate2.md](work-packets-gate2.md), [work-packets-a12b.md](work-packets-a12b.md). Lomiada's scope points (r3d): [work-packets-r3d.md](work-packets-r3d.md), [work-packets-c4.md](work-packets-c4.md), [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Lessons: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md).

## State (2026-12-01, origin/main 77856b5d4)

- 167 packets: 101 Done (26 PRs, #2103..#2132), 8 Shipped-unmerged, 1 in review (A12b-1), 10 Ready, 9 BlockedDecision, 1 BlockedEvidence, 34 BlockedDependency, 2 Rolling, 1 Optional. Nothing is live-verified; no campaign patch has been client-loaded.
- Waves C3 (#2132) and E1c (#2131) merged. Gate NM-K18 (D-NM33) is closed; U22 (client or lab load) never tested.
- r3d added NM-E20 (wave E2), wave A6 (NM-A24..A27, `a6-integration`) and wave C4 (NM-C15a, C09b, C13c, `c4-integration`; C3 is the merged wave). The 33-claim audit found 16 limitations not exhausted and 4 mislabelled.
- Owner 2026-12-01: BD-L2 YES (Editor-download tree is original evidence), BD-L4 YES (same-function donors, RECONSTRUCTED, listed). BD-L1: the owner is asking Lomiada; NM-E20 searches meanwhile. BD-L3, L5, L6, L7 conditional.
- OD-10 answered ("Approved for client patch"): wave A12b; BD-1 asks the owner to confirm `EmitterLoops = 3` instead of the literal stop node.

## Next actions (in order)

1. `ops`: open the V0 PR (NM-C14a, `v0-integration` 16fab1d9c).
2. Wave A4 review on `a4-integration` bc66d073e -> A4 PR. Then dispatch NM-A27.
3. `ops`: merge NM-B13 (c0a0d45f4) into `b2b-integration`; wave review -> B2b PR.
4. Architect ruling on NM-A12b-1 (34148564f); then ask BD-1, BD-2, BD-5. Dispatch NM-A12b-3 now.
5. `ops`: cut `d2-integration` (C3 is on main); merge D11 and D09a, dispatch D07, then D10 (Y4); D2 PR after A4.
6. Dispatch NM-E07, K06 (patch id at dispatch) and E20; ask OD-4 for NM-B04; spec NM-B07 at its gate.
7. Cut `a6-integration` and `c4-integration`; dispatch NM-A24, A26a, A26b and C15a. `ops` runs A24's colo SigNoz read into its worktree report.
8. After the V0 PR merges: ask the user's lab yes for NM-V00.
9. Cleanup list in README § Cleanup goes to `ops` only with a go; never touch `nm-b06` or `nm-f07` without approval.

## Rules to remember

- Orchestrator: ask (AskUserQuestion) only when an OD, BD or BD-L gate is reached, with the recommendation from owner-decisions.md, and record the answer with its date.
- Lab only for NM-V00, V01..V04, G03 and patch lab-loads (A12b-4), each after the user's yes.
- No client bytes in the repo: names, refs, sizes, hashes only. Stock originals are read, never written.
- Before a Known limitation: QA tree, Editor-download tree and alternative bindings first (r3d entry rule).
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
- Reviewers and fix coders run the live-DB tiers locally: PR-branch CI skips the Rust jobs.
