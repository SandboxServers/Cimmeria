# Known-limitation audit: 33 claims checked against Lomiada's point 3 (architect, 2026-12-01)

Lomiada's point 3 (2026-12-01): exhaust original assets and alternative bindings before calling anything a known limitation. The handoff requires it: "continue searching available original builds before considering any reconstruction" (`evidence/lomiada-master-handoff-2026-11-29.txt` line 350) and a "Missing original asset inventory" deliverable (line 1064). This note checks every known-limitation or "permanent" claim in the ledger at origin/main c5aa1e51b. It is the input list for wave C4 ([work-packets-c4.md](../work-packets-c4.md)) and for the entry rule of NM-G07 and client-patch-requirements § 3 ([work-packets-r3d.md § Amendments](../work-packets-r3d.md#amendments-to-existing-packets)).

Evidence class of this note: CURRENT CIMMERIA IMPLEMENTATION (a read of the ledger and of the asset-tree file names); nothing here is live-verified.

Key: **QA** = the QA build was searched. **ED** = the Editor-download tree was searched. **Alt** = alternative binding routes were tried. **Verdict** = whether the claim is exhausted, and the missing step.

Owner answers that change the verdicts (2026-12-01): **BD-L2 YES**, the Editor-download tree counts as original evidence (provenance "community 64-bit editor distribution, source stated per use"), so an editor-tree hit closes a row as `recover`. **BD-L4 YES**, a same-function donor may be bound as RECONSTRUCTED after the original sources are exhausted, each use listed for review, so a donor hit closes a row as `rebind`. BD-L3, BD-L5 and BD-L7 stay open and keep their rows at `owner decision`.

## Sound

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 1 | CP-L1 / M7: 70 and 81 have no attack or hit sound (`client-patch-requirements.md` § 3; `audit/creatures-mechanicals.md` lines 95, 108) | NM-C09: body package, ini, FEV list | yes | no | no | **Not exhausted.** `weapAsg drone_attack_*` is present but not activated and was never evaluated for 70 and 81 (`re/sound-inventory.md` line 163). Also missing: the editor tree, the Seq-effect `sfx1` route. Owner: NM-C09b. |
| 2 | CP-L2 / M8: Straegis 77-79 have no body sound; `abil_strae` present but not activated (`client-patch-requirements.md` § 3; `creatures-mechanicals.md` line 135) | NM-C09 | yes | no | partial | **Not exhausted.** The U5 school mapping is an owner decision (BD-L3, open); editor tree unsearched; no donor body search. Owner: NM-C09b. |
| 3 | M1: no SMG hit on target for 24 and 1395 (`re/sound-inventory.md`) | NM-C09 | yes | no | no | **Not exhausted.** The generic weapon-impact banks the player SMG uses (through an `sfx` NVP) are untried, and so are the editor `weapTau` banks. Owner: NM-C09b. |
| 4 | M2: Jaffa and Goa'uld pain and death absent; human vox present but not activated (`audit/goauld.md` line 51) | NM-C09 | yes | no | no | **Not exhausted.** Player-avatar Jaffa and Goa'uld vox banks are untried, and so are the 72 editor `.fsb` (dialog banks). The human half is binding work for NM-E13 (r3d). Owner: NM-C09b. |
| 5 | M3: Ashrak blade sound present but not activated; needs an ini patch | NM-C09 | yes | no | n/a | **Correctly routed** as a client patch (NM-D15, CP-P5). Check the editor `SGWEngine.ini` for the event first. Owner: NM-C15a. |
| 6 | M4: `melee_punch` "absent" (`audit/goauld.md` line 34) | NM-C09 | yes | n/a | n/a | **Mislabelled.** The waves sit inside `melee_gen.fev`: `exists-misreferenced`. Bind it (NM-E13 r3d). |
| 7 | M5: interrupt misspelling for 4 and 77 | NM-C09 | yes | n/a | n/a | **Not a limitation.** A seed string fix (NM-E13 r3d). |
| 8 | M6: drone hit for 69 and 1396 (`creatures-mechanicals.md` line 80) | NM-C09 | yes | n/a | n/a | **Mislabelled.** Present but not activated: `exists-needs-binding`, seed binding (NM-E13 r3d). |
| 9 | M9: ScavDog 76 hit and death (`creatures-mechanicals.md` line 205) | NM-C09 | yes | n/a | n/a | **Mislabelled.** Present but not activated: seed binding (NM-E13 r3d). |
| 10 | M10: absent for 71-75 and 80 | NM-C09 | yes | no | no | **Not exhausted.** Editor tree; same-family donor banks. Owner: NM-C09b. |
| 11 | M11: Bull Jaffa 82 unarmed | NM-C09 U3 | yes | no | no | **Not exhausted.** `KD_WP-Human` `HM-Hand2Hand_*` is named as a donor but was not evaluated. Owner: NM-C09b. |
| 12 | U4 (HMn voice) and U2 (FMOD case) | NM-C09 open items | partial | no | n/a | Open items, not yet limitations. NM-C09b closes or carries them. |

## Animation

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 13 | PRU `Flyer_Animset` has no attack clip (`creatures-mechanicals.md` lines 22, 33; `registry/bindings-mechanical.md` lines 132, 141) | AnimSet read | yes | no | no | **Not exhausted.** Donor `Tank_Animset` `sFire` of body 1563 not evaluated; editor tree. Owner: NM-C13c. |
| 14 | 74 AMBRat has no attack clip (`creatures-mechanicals.md` line 181) | AnimSet read | yes | no | no | **Not exhausted.** Donor AnimSets unchecked; editor tree. Owner: NM-C13c. |
| 15 | Female ribbon melee has no `sMAttack`; "client-patch candidate" (`audit/goauld.md` line 64) | AnimSet read | yes | no | no | **Not exhausted.** The male ribbon AnimSet donor is unchecked. Owner: NM-C13c. |
| 16 | Burst and crit hits look for `sHitS` / `sHitC`, which no organic body has (`re/oneshot-route.md` line 66; `registry/bindings-organic.md` lines 47, 57) | RE | yes | no | no | **Not exhausted.** The server-side route is untried: send the single-shot or melee hit key for creature targets. No client patch. Owner: NM-C13c (code reading; the change goes to NM-E13b). |
| 17 | 1562 lineup bind pose (`creatures-mechanicals.md` line 239) | lineup | yes | no | no | **Not exhausted.** Mesh and AnimSet search in both trees. Owner: NM-C13c. |

## Abilities and pets

| # | Claim (file:line) | Evidence today | QA | ED | Alt | Verdict / missing step |
|---|---|---|---|---|---|---|
| 18 | 77 `<Unknown Ability>` (`creatures-mechanicals.md` line 120, D-NX4); 3500-3503 and 3510 `<Unknown Ability>`, "needs a client patch decision" (`registry/ability-evidence.md` line 285) | client table | yes | no | no | **Not exhausted.** Untried: a server-side remap to client-known ids with the same effect, no client patch; that is BD-L5 (open). Editor ability tables unsearched. NM-C13c records the candidate ids. |
| 19 | Lo'taur and Prime pet abilities have no event set, "Pets follow-up" (`ability-evidence.md` line 283; `audit/pets-dummies.md` lines 46, 86) | none | partial | no | no | **No owner packet.** NM-C13c lists candidates; ownership is BD-L7 (open). |
| 20 | Straegis pet abilities deal no damage (`ability-evidence.md` line 284) | none | n/a | n/a | n/a | **A gameplay defect, not presentation.** Routed to NM-E07's rows (r3d amendment). Not a limitation. |

## Temporary limitations with an owner

| # | Claim (file:line) | Owner | Verdict |
|---|---|---|---|
| 21 | `creatures-mechanicals.md` line 105 (81 has no attack before NM-K08) | NM-K08 | owned |
| 22 | `creatures-mechanicals.md` line 145 (Titan phases) | NM-K03, K04 | owned |
| 23 | `creatures-mechanicals.md` line 160 (row 3120) | NM-C14 | owned |
| 24 | `goauld.md` lines 56, 57 | NM-D15 | owned |
| 25 | `jaffa.md` lines 83, 237, 247 | NM-C08, D10 | owned |
| 26 | `jaffa-set390.md` line 51 (row 8); `humanoid-ranged.md` line 283 | assignment rows | **Check the owner at the NM-E07 gate** (r3d amendment). Neither line names a packet. |
| 27 | `re/titan-restoration.md` line 78 | optional, server-only Origin effect | fine |
| 28 | `re/target-frame-portrait.md` line 135 (P1-P4) | NM-A20 | owned |

## Owner-gated or tooling

| # | Claim (file:line) | Verdict / missing step |
|---|---|---|
| 29 | Twilla upper half (`worknotes/NM-D22.md`, OD-5) | Properly owner-gated. The editor tree was touched only in the NM-K18-FU15 review (report archive), not in the ledger. NM-C15a records it. |
| 30 | U15 Sockets (`worknotes/waveKV.md`) | A tooling limitation with no consumer. Fine. |
| 31 | Horden (D-NM9) | The owner decided no reconstruction. Fine. |
| 32 | NM-D19 log names (D-NM15, BlockedEvidence); BabyLenny 1557 UNRESOLVED; G4 turret model `not-found-by-search` | **Not exhausted.** Editor tree (552 extra `.umap`, `HT-Building_orig.upk`). Owner: NM-C15a, then NM-C13c. |
| 33 | `owner-decisions.md` option (c) of OD-2, "wait for another original build"; `re/ashrak-weapon.md` lines 56, 258, "another client build is the next source" | **That build may be here:** check `Wep-AG.upk` and the editor `Src` tree. Owner: NM-C15a. Its evidence class is settled by BD-L2 YES (owner 2026-12-01). |

## Summary

- 33 claims checked.
- **Exhausted or owned:** 11 (rows 5, 21-25, 27-31).
- **Owner unnamed:** 1 (row 26), checked at the NM-E07 gate.
- **Mislabelled** (bind, do not limit): 4 (rows 6-9), routed to NM-E13 (r3d).
- **Not exhausted:** 16 (rows 1-4, 10-19, 32-33), routed to NM-C15a, C09b and C13c (wave C4). Row 12 holds two open items, not limitations; it counts here because NM-C09b must close or carry them.
- **Wrongly classed as presentation:** 1 (row 20), routed to NM-E07.
- **No row had searched the Editor-download tree.**

Correction to the scope report (architect report 1, 2026-12-01): its summary gave 13 exhausted and 15 not exhausted, but its own row lists give 11 and 16 (11 + 1 + 4 + 16 + 1 = 33). The row lists are right; this note uses them.
