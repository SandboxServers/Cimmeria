# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger and the end-to-end position: [README.md](README.md#end-to-end-position-2026-12-01-main-a659e5295). Gate specs: [work-packets-gate1.md](work-packets-gate1.md), [work-packets-gate2.md](work-packets-gate2.md), [work-packets-a12b.md](work-packets-a12b.md), [work-packets-e2.md](work-packets-e2.md), [work-packets-b2c.md](work-packets-b2c.md). Lomiada's scope points (r3d): [work-packets-r3d.md](work-packets-r3d.md), [work-packets-c4.md](work-packets-c4.md), [worknotes/known-limitation-audit.md](worknotes/known-limitation-audit.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Lessons: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md).

## State (2026-12-01, origin/main 77856b5d4)

- 175 packets: 101 Done (26 PRs, #2103..#2132), 13 Shipped-unmerged, 7 in flight (coding, review or fix), 6 Ready, 8 BlockedDecision, 1 BlockedEvidence, 36 BlockedDependency, 2 Rolling, 1 Optional. Nothing is live-verified; no campaign patch has been client-loaded.
- Waves C3 (#2132) and E1c (#2131, NM-E19) merged. Gate NM-K18 (D-NM33) is closed; U22 (client or lab load) never tested.
- Re-slices 2026-12-01: NM-E07 -> NM-E07a..f (wave E2, one PR with NM-E20, [work-packets-e2.md](work-packets-e2.md)); NM-E08 -> wave E2b (own PR, after OD-8a..c). NM-B07 -> NM-B07a, B07b (wave B2c, [work-packets-b2c.md](work-packets-b2c.md)). A12b ruling 1 added NM-A12b-1a, 1b ([worknotes/NM-A12b.md](worknotes/NM-A12b.md)).
- In flight: E07a `ship` (58772add7); E07b, E07c at review-fix pass 1; E07d, E07e in review; D07 in review (513d91f00); A12b-2 in review (68198a3eb, patch 019); B07a coding in `nm-b07`; A4 wave review pass 2 (fb6181b03).
- Owner: BD-1 yes, BD-2 K = 3, BD-5 = 019; BD-L2 and BD-L4 YES; BD-L1 asked of Lomiada (NM-E20 searches meanwhile). OD-4 open; OD-8 comes as OD-8a..c after NM-E07f.

## Next actions (in order)

1. `ops`: open the V0 PR (NM-C14a, `v0-integration` 16fab1d9c).
2. Finish wave A4 review pass 2 on `a4-integration` -> A4 PR. Then dispatch NM-A27.
3. `ops`: merge NM-B13 (c0a0d45f4) into `b2b-integration`; wave review -> B2b PR.
4. A12b: finish the A12b-2 review; merge it into `a12b-integration` (4f2e69db7); wave review; then A12b-4 lab-load (user's yes) and A12b-5.
5. D2: finish the D07 review; `ops` cuts `d2-integration`, merges D11, D09a, D07, then dispatch D10 (Y4); D2 PR after A4.
6. E2: `ops` commits work-packets-e2*.md on `e2-integration` (77856b5d4); merge E07a..e and E20 after each `ship`; dispatch E07f; wave review; E2 PR; then ask OD-8a, b, c. Dispatch NM-E20 and K06 (patch id at dispatch).
7. B2c: `ops` cuts `b2c-integration` from origin/main (not `b2-integration`); B07a finishes and merges; then cut and dispatch B07b at the integration head. Ask OD-4 for NM-B04.
8. Cut `a6-integration` and `c4-integration`; dispatch NM-A24, A26a, A26b and C15a. `ops` runs A24's colo SigNoz read into its worktree report.
9. After the V0 PR merges: ask the user's lab yes for NM-V00.
10. Cleanup list in README § Cleanup (now also `nm-e07`) goes to `ops` only with a go; never touch `nm-b06` or `nm-f07` without approval.

## Rules to remember

- Orchestrator: ask (AskUserQuestion) only when an OD, BD or BD-L gate is reached, with the recommendation from owner-decisions.md, and record the answer with its date.
- Lab only for NM-V00, V01..V04, G03 and patch lab-loads (A12b-4), each after the user's yes.
- No client bytes in the repo: names, refs, sizes, hashes only. Stock originals are read, never written.
- Before a Known limitation: QA tree, Editor-download tree and alternative bindings first (r3d entry rule).
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
- Reviewers and fix coders run the live-DB tiers locally: PR-branch CI skips the Rust jobs.
