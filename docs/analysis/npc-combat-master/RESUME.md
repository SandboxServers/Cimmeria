# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md). Latest amendment: [addendum-5-disposition.md](addendum-5-disposition.md) (2026-12-05), packets [work-packets-add5a.md](work-packets-add5a.md) and [work-packets-add5b.md](work-packets-add5b.md), intake [intake-add5.md](intake-add5.md), [worldforge-crosswalk.md](worldforge-crosswalk.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Earlier: [addendum-4-disposition.md](addendum-4-disposition.md), [directive-final-disposition.md](directive-final-disposition.md).

## State (2026-12-05, origin/main 10823816f)

- Merged since the last RESUME: #2184..#2203, including #2201 (K04 Titan patch, not lab-loaded), #2202 (ledger) and #2203 (lab session 1: 019 `pass-with-gaps`, 020 `unresolved`, client logs 0 bytes).
- Shipped-unmerged: A12b-1, 1a, 1b, 2, 3 in `a12b-integration` (df3668402); C14a and the V00 results in `v0-integration` (208100c0a).
- Addendum 5 answered 20 decisions (see the disposition § 3); after the X6 cut, 278 packets: 182 Done, 25 Ready, 11 BlockedDecision, 4 BlockedEvidence, 43 BlockedDependency, 6 Rolling, 6 Shipped-unmerged, 1 Optional.
- Tested live: only the lab session 1 rows its results file grades. No C17 stage advanced; none is filled without acceptance evidence.

## Next actions (dispatch order)

1. X1: NM-V08 first (publish V00), then M04, Q05, C16, V09 and the Q02 run 2026-12-05; Q04 after V08.
2. X2: D36, D38 now on `npc-combat-master/x2-integration` (`nm-x2-int`); D37 after D36 lands there; one PR, merge order D36, D37, D38. D39 is its own docs PR.
3. X3: B15, D40, D41, E24, D43 now; E23 after E24.
4. X4: H07, H08, H09, H10, H11a, D44 now. H11b, E21b, D44b: the Evidence Package arrived 2026-12-05 (NM-C16); the orchestrator decides the unblock.
5. X5: E21, A32, D34-78a now; E22a..c after E21. E21b waits on the workbooks.
6. X6 (cut 2026-12-05, [work-packets-x6.md](work-packets-x6.md)): X6a now, one PR each: T06a (runtime), D27a (runtime), D27b, O02, S03a (docs); merge D27a before D27b. X6b: T06b after T06a; S03b after S03a lists a `send` row, then S03c. D-NM56 (Beacon loses set 386) may be vetoed before D27a is dispatched.
7. Lab (ask the user first, one run at a time): V10, V11, V12 (after X2), V13 (after H08), the V00 rerun, the V07 baseline.

## Owner batch (ask once, at the gates)

AD5-1 ownership sub-decisions = D-NM63 (after O02); D-NM58 ScavDog foot sliding, D-NM59 Drone clips, D-NM60 Beacon rotation (ask now); D-NM61 aggro patch rows (after S03a); D-NM62 Beacon proposals, gates D28 (after D27b); OD-8a..c per template (after E22a..c); AD5-2 ownership UI and patch (after O05); AD5-3 SMG listening pick (after H09); OD-6 signature for 019 (after V10) and 020 (after V11); OD-9 lab yes per run; AD5-4 closed: the Evidence Package arrived (NM-C16).

## Standing rules

- Every code packet runs sentinel_lint and target_scan before review says ship; doc-adding packets update `registry/npc-completion.md` and run the npc-roster unittest.
- P1 autonomy: dispatch while a packet is Ready; ask only at a gate, on new client-patch scope, a lab or deploy action, or a serious regression.
- P6: every status report leads with the C17 matrix; packet completion is not gameplay completion.
- Merged is not deployed; lab use needs the user's yes and a lease; the addendum granted no lab, signing or deploy authority.
- No client bytes or third-party images in git; status docs change once, in NM-G07.

## Owner answers (2026-12-06)
- 2026-12-06 owner answers: D-NM63 batch (all as recommended except item 15 = NPC holds until a player hits), D-NM58 speed change, D-NM59/60 no change, one batched lab session. Cut: .claude/reports-scratch/cut-nm-owner-answers.md.
- Next: B12 merges -> ledger edits (cut § 8) -> worktrees nm-o03 and nm-d45 -> O03a and D45a in parallel.
- NM-O03 = a..h on npc-combat-master/o03-packet; wave O1 (a-d, behaviour-neutral) PR, then wave O2 (e-h) PR.
- NM-D45 = a, b on npc-combat-master/d45-packet; one PR after B12.
- Lab session (granted): V00 rerun, V07, V11, V10 (019 unsigned), V13, S03c G3, V02 (+B12 V02-C after B12); V12 only if X2 merges. Not granted: V05-3, V06.
- Open: AD5-2 (ownership display) still owner; D-NM29 report before patch 019 signing.
