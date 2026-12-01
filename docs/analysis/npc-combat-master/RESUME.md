# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction (handoff `evidence/lomiada-master-handoff-2026-11-29.txt`, UAT of PR #2100). Ledger and the end-to-end position: [README.md](README.md#end-to-end-position-2026-12-01-main-a659e5295). Gate specs: [work-packets-gate1.md](work-packets-gate1.md), [work-packets-gate2.md](work-packets-gate2.md), [work-packets-a12b.md](work-packets-a12b.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Lessons and follow-ups: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md).

## State (2026-12-01, origin/main a659e5295)

- 158 packets: 98 Done (24 PRs, #2103..#2130), 9 Shipped-unmerged, 3 in review, 4 Ready, 9 BlockedDecision, 1 BlockedEvidence, 31 BlockedDependency, 2 Rolling, 1 Optional. Nothing is live-verified; no campaign patch has been client-loaded.
- Gate NM-K18 (D-NM33) is closed: #2119 (K18a..g) and #2122 (KVF FU2, FU6, FU10, FU12, FU14, FU15, K18h). U15 Sockets is a Known limitation (never clone a SkeletalMesh); f-actor checks need `--expect`; U22 (client or lab load) never tested.
- OD-10 answered 2026-12-01 ("Approved for client patch"): wave A12b. The chosen write is `EmitterLoops = 3` on 8 exports of `Straegis-VFX.upk`, not OD-10's literal stop node: BD-1 asks the owner to confirm.
- NM-A11 correction ([worknotes/waveR1.md](worknotes/waveR1.md#correction-architect-2026-12-01)): items 55 and 21 fire RANGED; melee-only items are 2699 and 3325.

## Next actions (in order)

1. `ops`: open the V0 PR (NM-C14a, `v0-integration` 16fab1d9c) and the E1c PR (NM-E19, `e19-lineup-passive-headings` 7faa1ae18).
2. Wave C3 review 2 on `c3-integration` f9a72f426 (fix pass 1 applied); `ship` -> C3 PR.
3. Wave A4 review on `a4-integration` bc66d073e (A15, A16, A17 merged in) -> A4 PR.
4. `ops`: merge NM-B13 (c0a0d45f4) into `b2b-integration`; wave review -> B2b PR.
5. Architect ruling on NM-A12b-1 (34148564f): `verify` check 5 reads the floats of a `RawDistributionFloat` as object refs (fails on the stock copy too), and the patched copy grew by 3,025,781 bytes (UNRESOLVED). Then ask BD-1, BD-2, BD-5. Dispatch NM-A12b-3 now.
6. After the C3 PR is on main: cut `d2-integration`, merge D11 and D09a, dispatch D07, then D10 (Y4); D2 PR after A4.
7. Dispatch NM-E07 and NM-K06 (patch id at dispatch); spec NM-B07 at its gate; ask OD-4 for NM-B04.
8. After the V0 PR merges: ask the user's lab yes for NM-V00 (V00-3/4 need agreed non-freezing x64dbg breakpoints).
9. Cleanup list in README § Cleanup goes to `ops` only with a go; never touch `nm-b06` or `nm-f07` without approval.

## Rules to remember

- Orchestrator: ask (AskUserQuestion) only when an OD or BD gate is reached, with the recommendation from owner-decisions.md or work-packets-a12b.md, and record the answer with its date.
- Lab only for NM-V00, V01..V04, G03 and patch lab-loads (A12b-4), each after the user's yes.
- No client bytes in the repo: names, refs, sizes, hashes only. Stock originals are read, never written.
- Every result records server commit, client build and patch versions (C14); merged is not deployed.
- Status docs change once, in NM-G07. Spec-at-gate and rule-11 packets go back to the architect first.
- Reviewers and fix coders run the live-DB tiers locally: PR-branch CI skips the Rust jobs; only the merge queue runs them.
