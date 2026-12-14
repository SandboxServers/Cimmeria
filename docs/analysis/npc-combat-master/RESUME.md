# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-12, Addendum 8 J3-J8 planned (origin/main `3e480fb7f`). Ledgers: [README.md](README.md) (decisions), [addendum-8-ledger.md](addendum-8-ledger.md) (every NM-J packet), [addendum-7-ledger.md](addendum-7-ledger.md). Packets: [J0/J1](work-packets-ad8.md), [J2](work-packets-ad8-j2.md), [J3](work-packets-ad8-j3.md), [J4-J8](work-packets-ad8-j4.md). Gate: [addendum-8-gate.md](addendum-8-gate.md).

## Current wave: J3, the first runtime checkpoint (owner P2)

J0 docs, J1a, J1b and J2 merged except **#2331 (NM-J26)**, open (J23 merged as #2329). No lab run has graded anything; C17 is 0 of 239.

Owner order (2026-12-12): P0 runtime infrastructure, P1 J22-J27, P2 V16 plus J3 slice, P3 J4, P4 J5, P5 J6, P6 J7/J8. Reports stay short (completed functionality, runtime results, defects, C17, blockers). J01: wireclient run 47985323336 not reproduced (5 of 5), J01b not needed. NM-J03 done.

## Dispatch now

1. **NM-J31** (seeds: female Staff Jaffa 1382 at 14305, cover Staff Jaffa 1383 at 14306; D-NM112) and **NM-J38** (game-archaeology: pawn address recipe), in parallel. One PR each.
2. The docs-only J5/J6 research **NM-J52, J55, J56, J61, J62**; none changes runtime behaviour.
3. Merge #2331 (review loop), then **NM-J33** (walk-fire behind `CIMMERIA_HYBRID_WALK_FIRE`, default off; D-NM113).
4. **NM-J32** stacks on J31 (player stops; lines go into spawn-registry.md).

## Then the lab (NM-J34, V17)

**Status 2026-12-14:** S1 ran (1380 and 1382); results in [lab/nm-v17-results.md](lab/nm-v17-results.md): no PASS row (L04 and L05 are server-only, PARTIAL). S2 and S3 not run; the owner ended the lab session. NM-J35 done for S1; C17 untouched (0 of 239). Next: rerun S1 gaps per results § 8, then S2, S3, each on a fresh owner yes.

- Needs the user's yes and a lab lease per session (OD-9); only the Haiku lab-driver drives; workers never drive. Server built from main after J31-J33 merge; build identity per J3 § 5.2.
- Sessions: S1 rows L00-L08, L10, L11, L15 (1380, 1382); S2 cover (34, 1381); S3 switch on: L12 walk-fire, L13 Bull rally, L14 V16 carried rows.
- Then NM-J35 (results, C17 cells under D-NM114), NM-J36-&lt;row&gt; fixes, NM-J37 (switch default on after L12 PASS). J4 starts only after the checkpoint.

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
