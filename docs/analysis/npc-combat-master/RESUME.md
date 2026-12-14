# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-14, V17 S1 results recorded (origin/main 702d1ef8f). Ledgers: [README.md](README.md) (decisions), [addendum-8-ledger.md](addendum-8-ledger.md) (every NM-J packet), [addendum-7-ledger.md](addendum-7-ledger.md). Packets: [J0/J1](work-packets-ad8.md), [J2](work-packets-ad8-j2.md), [J3](work-packets-ad8-j3.md), [J4-J8](work-packets-ad8-j4.md). Gate: [addendum-8-gate.md](addendum-8-gate.md).

## Current wave: J3, the first runtime checkpoint (owner P2)

J0 docs, J1a, J1b and J2 merged including #2331 (NM-J26); J31, J32 and J33 merged (#2340, #2347, #2348). The S1 lab run graded no row; C17 is 0 of 239.

Owner order (2026-12-12): P0 runtime infrastructure, P1 J22-J27, P2 V16 plus J3 slice, P3 J4, P4 J5, P5 J6, P6 J7/J8. Reports stay short (completed functionality, runtime results, defects, C17, blockers). J01: wireclient run 47985323336 not reproduced (5 of 5), J01b not needed. NM-J03 done.

## Dispatch now

1. NM-J39 (rerun stops, Ready, one PR), then the S1 rerun, S2 and S3 per [work-packets-ad8-j36.md § 4](work-packets-ad8-j36.md) (teleport-only drivers), each on a fresh owner yes. D-NM118: no S1 defect, no NM-J36 cut.

## Then the lab (NM-J34, V17)

**Status 2026-12-14:** S1 ran (1380 and 1382); results in [lab/nm-v17-results.md](lab/nm-v17-results.md): no PASS row (L04 and L05 are server-only, PARTIAL). S2 started, not finished; S3 not run; the owner ended the lab session. NM-J35 done for S1; C17 untouched (0 of 239). Next: rerun S1 gaps per results § 8, then finish S2, then S3, each on a fresh owner yes. **S2 interim (2026-12-14):** template 34 only, stopped by an owner lab hold; no PASS row, A5-A7 and B-D not run ([lab/nm-v17-s2-results.md](lab/nm-v17-s2-results.md)).

- Needs the user's yes and a lab lease per session (OD-9); only the Haiku lab-driver drives; workers never drive. Server built from main after J31-J33 merge; build identity per J3 § 5.2.
- Sessions: S1 rows L00-L08, L10, L11, L15 (1380, 1382); S2 cover (34, 1381); S3 switch on: L12 walk-fire, L13 Bull rally, L14 V16 carried rows.
- Then NM-J36-&lt;row&gt; fixes (one per FAIL row; none from S1; conditional CB-1..CB-4 in work-packets-ad8-j36.md § 5), NM-J37 (switch default on after L12 PASS). J4 starts only after the checkpoint.

## Owner decisions

- Answered 2026-12-12: D-NM102..D-NM111 (README § Decisions); D-NM98 (d), NM-D46b, D-NM92, D-NM93.
- Architect rulings 2026-12-12: D-NM112 (J3 fixtures), D-NM113 (walk-fire switch), D-NM114 (J3 C17 cells), D-NM115 (`spawn_mob_group` table).
- Next owner batch (after NM-J55, J56, J61, J62): kits, Zat, armour, sounds for the J63 seed cuts (D-NM105..D-NM108 follow-ups). D-NM109 only if the J3 cover session shows the need.
- Earlier, still open: D-NM94, D-NM74, D-NM75, D-NM80, D-NM61, E08, AD5-3, OD-6, OD-9 per run, AD5-2.4, D-NM98 (a)-(c).

## Still open from Addendum 7

- NM-U63 unblocked once specced; NM-U08, U19, U22, U13, U15 at their gates; NM-L07b remainder, NM-L07c; wave A6-6 idle slots and the NM-S04e ruling.
- Lab rows (V15, V05-3, V06, V14, and every J3/J7 row) only with the owner's fresh yes (OD-9) and a lease.

## Standing rules

- Every status report leads with the C17 matrix; a packet being complete does not make the gameplay complete.
- Docs are CRLF. No hand edits in `gen:` blocks. No lab, signing, publishing or deploy authority comes from any addendum or plan.
