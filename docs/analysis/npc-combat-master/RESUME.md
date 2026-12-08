# NPC combat master: resume card

> **Type:** how-to (resume). **Updated:** 2026-12-08 after the owner answered D-NM89, D-NM91 and D-NM95. Ledger: [README.md](README.md), [addendum-7-ledger.md](addendum-7-ledger.md); decisions and gate: [addendum-7-gate.md](addendum-7-gate.md); packets: [work-packets-ad7.md](work-packets-ad7.md); wave table: [waves.md](waves.md); owner decisions: [owner-decisions.md](owner-decisions.md).

## Current wave

A7-A1 and A7-A2 are merged. A7-0 is done except the NM-L07b remainder and NM-L07c. A player UAT of `v2026-12-07.1` (`ecb15108a`) FAILED. No lab run has graded anything. Everything merged is TEST ONLY / NOT TESTED LIVE, and C17 is 0 of 239 in every stage.

The README ledger is unchanged at 322 rows (Done 258, Ready 14, BlockedDecision 13, BlockedDependency 25, others 12); the A7 packets add no rows to it. Nothing is in flight.

## Next actions

1. **NM-U03** (Ready, wave A7-A3, ships alone): a Jaffa in melee reach waits for its melee swing. The spec is [work-packets-ad7.md § 4.14](work-packets-ad7.md#414-nm-u03-a-jaffa-in-melee-reach-waits-for-its-melee-swing-d-nm89). Worktree `nm-u03`; packet-coder.
2. **NM-U63** (BlockedDecision, D-NM98 (d)): engagement music completion. It has no spec and is not dispatchable. The architect writes § 4.15 after the owner answers D-NM98 (d). The default flip is NM-U63a (D-NM98).
3. **NM-U17** after NM-U03 merges: the architect re-specs it with the per-body values (D-NM91).
4. Other wave A7-A3 fixes, each at its gate after an architect re-spec: NM-U08, U19, U22, U13 (ruling first), U15.
5. NM-L07b remainder, then NM-L07c.
6. Wave A6-6 on idle slots (O06j, O06i, S04c, S04d, B16c, then O06k), and the NM-S04e ruling.
7. Lab runs (V15, V16, V05-3, V06, V14) only with the owner's fresh yes (OD-9) and a lease.
8. Loose ends: [addendum-7-ledger.md § 4](addendum-7-ledger.md#4-loose-ends). Retire `nm-a6-ledger-2` with `rm-worktree` (never `git worktree prune`).

## Answered 2026-12-08 (OWNER DECISION)

- **D-NM89:** melee only inside reach for Jaffa; this amends D-NC4. The projectile is kept at range. The ARCHITECT RULING scopes it to Jaffa body sets, with no cooldown bypass.
- **D-NM91:** per-body turn values from the U16/U16a rows, with no global constant change.
- **D-NM95:** the original engagement music in the next test build, default on, with a setting that turns it off. **This conflicts with D-NM44 and with Lomiada's "default off"; the owner's answer stands.**

## Open owner decisions

- **New:** D-NM98, the music configuration: which off setting, where default on applies, whether V15 runs first, and whether later events are on (part (d) also blocks NM-U63).
- **Addendum 7:** D-NM92 and D-NM93 (Ashrak), D-NM94 (drool).
- **Earlier:** D-NM74, D-NM75, D-NM80, D-NM61, NM-D46b, E08, AD5-3, OD-6 and OD-9 per run, and AD5-2.4 (maintainer).

## Standing rules

- Every status report leads with the C17 matrix. A packet being complete does not make the gameplay complete.
- Docs are CRLF. No hand edits in `gen:` blocks. No lab, signing, publishing or deploy authority comes from any addendum.