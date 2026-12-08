# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-07 after NM-L07. Ledger: [README.md](README.md), [addendum-7-ledger.md](addendum-7-ledger.md).

## Current wave

A7-0 (ledger intake) is done except the dossier rows (NM-L07c). A7-A1 is merged: U00, U00b, U01, U02, U04, U05, U06, U07, U09, U10, U14, U16, U16a, U18 and O06l. A player UAT of `v2026-12-07.1` (`ecb15108a`) FAILED; no lab run has graded anything. Everything merged is TEST ONLY / NOT TESTED LIVE. C17 is 0 of 239 in every stage.

## In flight

None.

## Next actions

1. NM-L07c: one "December 7 UAT (player-reported)" line per finding in each `npc/*.md` dossier; no stage promoted.
2. Wave A7-A2/A3 fixes that are not decision-gated (per [work-packets-ad7.md](work-packets-ad7.md)): NM-U03 waits on D-NM89; NM-U17 waits on D-NM91 and NM-U03.
3. Retire the stale `nm-a6-ledger-2` worktree with `rm-worktree` (never `git worktree prune`).
4. Triage the loose ends in [addendum-7-ledger.md § 4](addendum-7-ledger.md#4-loose-ends) (NM-D42 `fix`, NameBook flake, LMG no-op effect, stray `u04-ruling-1.md`).
5. Any lab step needs the owner's fresh yes (OD-9) and a lease.

## Open owner decisions

- D-NM74, D-NM75, D-NM80 (loot rotation and ownership), D-NM61 (set 792 / event 1001 provisional).
- D-NM89 (Jaffa hybrid policy), D-NM91 (per-body turn profiles), D-NM92 and D-NM93 (Ashrak appearance, Health), D-NM94 (ScavDog drool trigger), D-NM95 (music), [all in addendum-7-gate.md](addendum-7-gate.md).
- Chase option NM-D46b; E08; AD5-3 (SMG donor listening); OD-6 (sign and publish patches); OD-9 per lab run; AD5-2.4 (C2 key, maintainer).
