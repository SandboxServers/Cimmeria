# RESUME: npc-combat-master

Campaign: master NPC combat reconstruction. Ledger: [README.md](README.md). Final directive: [directive-final-disposition.md](directive-final-disposition.md), packets [work-packets-final.md](work-packets-final.md). Addendum 4: [addendum-4-disposition.md](addendum-4-disposition.md). Owner decisions: [owner-decisions.md](owner-decisions.md). Lessons: [worknotes/lessons-2026-12-01.md](worknotes/lessons-2026-12-01.md).

## State (2026-12-01, origin/main after #2183)

- Merged: J0 (Q01, H01, H04a, H04b, H02, Q02: #2147..#2152), J1 (H06a, H05, H06b, H03, T08, H01b+c+d: #2153..#2158), then #2159..#2183 (A24, M01, B14, D26, D33, D24, F08, O01, D31, D30, S01, C15a, M02, A26a, H04c, S02, A26b, O04, Q03, A30-1, C09b, C13c, A27, H03b, A31). A31 is new (D-NM46).
- Nothing in flight. Ready: NM-A25 (gate open per #2159), NM-M03, NM-C15b. The ledger (README) is current.
- Merged, not verified: nothing was tried in the game or the lab, and no per-NPC C17 row is verified.

## Next actions

1. J2 gated: S03 waits on D-NM39; A25 is dispatchable (gate open per #2159).
2. E08 (OD-8 answers).
3. V0 / C14a: needs the owner's lab yes first.
4. B2 follow-up PR (B11, B13) before D11.
5. D2 wave: D11 and D09a; D09b is BlockedEvidence.
6. Owner gates D-NM34..D-NM45 at their packets.

## Standing rules

- Every code packet runs the whole-workspace lints (sentinel_lint, target_scan) before review says ship.
- P1 autonomy: keep dispatching while a packet is Ready; ask only at a gate, on new client-patch scope, a lab or deploy action, or a serious regression.
- P6: every status report leads with the per-NPC C17 matrix (`registry/npc-completion.md`); packet completion is not gameplay completion.
- Merged is not deployed (P4); lab use needs the user's yes and a lease.
- No client bytes in the repo; status docs change once, in NM-G07.