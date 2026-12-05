# NM-E21b: the appearances workbook against the roster (body sets, ordered components, weapons)

> Type: reference (count and column reconciliation). Audience: the owner and the orchestrator (the § 7 question), the NM-E22a..c and NM-D44b readers. Packet: NM-E21b (wave X5, addendum 5 § 7). Companion: [roster-312-reconciliation.md](roster-312-reconciliation.md) (NM-E21, the count), [historical-evidence.md § 10](historical-evidence.md) (the package members, row H11b-5), [assignment-proposals-jaffa.md](assignment-proposals-jaffa.md), [assignment-proposals-humanoid-goauld.md](assignment-proposals-humanoid-goauld.md) and [assignment-proposals-creatures-pets.md](assignment-proposals-creatures-pets.md) (the OD-8 batches). Evidence: the workbook is third-party research, **STRONGLY INFERRED** (C18); the seeds at origin/main are CURRENT CIMMERIA IMPLEMENTATION. Status: `TEST ONLY / NOT TESTED LIVE`. Docs only: nothing here edits a seed, a register row, the roster or an OD-8 answer. NM-C01 stays STRONGLY INFERRED.

## 1. Result

The workbook's "312 = 134 + 178" is a **grouping of the workbook, not the roster rule**. The workbook lists 312 templates (134 `Legacy baseline (2026-03-02)` plus 178 `Cimmeria-added (post-baseline)`). The roster rule (mob class, event set not null; see NM-E21) gives 313 at origin/main. The two sets overlap in **302** templates:

313 (roster) - 11 (roster templates the workbook does not list) + 10 (workbook templates outside the roster) = 312.

On the 302 shared templates the workbook and the seed agree on **body set for all 302**, on **ordered components for 300** (same names, same order), and on **weapon components for 300**. The two exceptions (159 and 160) are the repository moving on after the workbook date; both are explained in section 5. **Weapon item id** agrees for every template on the legacy sheet that is in the roster (5 non-null ids; see section 5). Nothing here changes a roster count, a register row or a proposal.

## 2. Method

- **Workbook.** `SGW_NPC_Appearances_Legacy_plus_Cimmeria_2026-11-15.xlsx` (413,696 bytes; SHA-256 `EE919655034BAC28A120736DB6CEEDB3D455F0B56B5509F65A667AB525F11363`, matching [row H11b-5](historical-evidence.md)), read as data from a scratchpad extraction with `python -I` and `openpyxl` (read-only, values only). Nothing was run from the package and nothing from it is copied into git beyond template ids, class and tier labels, part counts, body-set and weapon-component names (each also present in the seeds or the OD-8 proposals) and counts. Sheets used: `All NPC Looks` (312 rows, columns `Template ID`, `Body set`, `Ordered components (exact)`, `Weapon components (exact)`, `Data tier`), `NPC Templates` (the 134 legacy rows, with `Weapon item ID` and `Ability set ID`) and `Display Lineup`. The other sheets were listed, not compared.
- **Seeds.** A throwaway parser (outside the repo) reads every `db/resources/Entities/Seed/entity_templates*.sql` at origin/main, single-row and multi-row inserts both. It finds 571 templates and a roster of 313 (mob class, event set not null), which reproduces NM-E21.
- **Comparison.** Per template id: body set string equal; the `components` array equal to the ordered list, in order; weapon components equal as sets (a component whose name starts with `WP`); weapon item id equal after treating NULL, `0`, blank and `None` as the same.
- **Not compared.** Tints, levels, factions, spawns, names and the workbook's own mapping-status columns. Its `Data Checks` observations are the compiler's reading, not read here.

## 3. The two sets

| Set | Count | Ids |
|---|---|---|
| Roster at origin/main (NM-E21) | 313 | see NM-E21 section 4 |
| Workbook `All NPC Looks` | 312 | 134 legacy + 178 Cimmeria-added |
| In both | 302 | 129 legacy-tier + 173 Cimmeria-tier |
| Roster only | 11 | 1380, 1381, 1395, 1396, 1397, 1590 to 1595 |
| Workbook only | 10 | 10, 17, 26, 28, 163, 350, 351, 352, 353, 2333 |

### 3.1 Roster only (11)

- **1380, 1381, 1395, 1396** were added to the seeds on 2026-11-27 (1380, 1381) and 2026-11-29 (1395, 1396), after the workbook's 2026-11-15 date (first-commit dates by `git log -S`). **1397** is the Ashrak test variant of 211, added on 2026-12-02 in commit `b08ae0c82` (#2190, NM-D11), which agrees with NM-E21 section 5 R1 (after 2026-11-30). All five are therefore missing because the workbook is older, not because it disagrees.
- **1590 to 1595** (the Lineup Attendant set, NM-E21 category "lineup copy") are in the workbook, but on the `Display Lineup` and `Cimmeria Spawns` sheets only, not in `All NPC Looks`. The workbook treats them as display and test rows.

### 3.2 Workbook only (10)

| Template | Workbook class and tier | Seed at origin/main | Why it is outside the roster |
|---|---|---|---|
| 10 Col Marsh (pet) | being, legacy | class `being`, no event set | not a mob (it is an OD-8 template, see section 6) |
| 17 Prisoner 329 | mob, legacy | class `mob`, no event set | event set null |
| 26 TestAvatar | mob, legacy | class `mob`, no event set | event set null |
| 28 test avatar set - DO NOT USE | being, legacy | class `being`, no event set | not a mob |
| 163 Petbe | mob, legacy | class `mob`, no event set | event set null |
| 350 Summoned Straegis Fighter | pet, Cimmeria-added | class `pet`, event set 570 | class `pet`, not `mob` |
| 351 Jaffa Soldier | pet, Cimmeria-added | class `pet`, event set 570 | class `pet` |
| 352 Jaffa Prime | pet, Cimmeria-added | class `pet`, event set 570 | class `pet` |
| 353 Lo'Taur Servant | pet, Cimmeria-added | class `pet`, event set 570 | class `pet` |
| 2333 Beta E1 - Disabled Malfunctioning Drone | being, Cimmeria-added | class `being`, no event set | not a mob |

This settles part of NM-E21 residue R4 ("pet or deployable: 0"): the four seed templates of class `pet` (350 to 353) exist and carry event set 570, and the workbook lists them, but the roster rule excludes them by class. They are not in the 313 and were not reclassified. Whether a pet belongs in the owner's "roster" is the owner's call (the § 7 question); this packet only states the fact.

## 4. Body sets

All 302 shared templates have the same `body_set` string in the workbook and the seed. The roster uses 22 distinct body sets across them. No template has a body set the workbook calls out as different. (The workbook's own `Data Checks` sheet flags some body sets as "not explicitly listed" in its component catalogue; that is about its catalogue, not a mismatch with the seed.)

## 5. Ordered components and weapons

300 of 302 shared templates have the identical ordered component list (same names, same order). The roster has 80 templates whose components include a `WP` weapon component; 76 of them are in the shared set and the workbook records 74 of those as carrying a weapon component.

| Template | Seed components | Workbook | Reading |
|---|---|---|---|
| 159 | 11, the last is `WP-Jaffa.WP_Staff_Plasma_4A` | 10, the same ten without the weapon | the seed gained the staff component in commit `086fc2710` (2026-11-28, the NC Wave 3 reference fixes), after the workbook's 2026-11-15 date and after `21329df89`. Not a disagreement about the original data. |
| 160 | 11, the last is `WP-Jaffa.WP_Staff_Plasma_4A` | 10, without the weapon | same commit and reading as 159 |

The weapon item id (`weapon_item_id`) agrees for every template on the workbook's legacy sheet that is in the roster (129 templates; 5 of them carry a non-null id and 124 are null on both sides). The other 20 roster templates with a non-null id are Cimmeria-added; the legacy sheet has no weapon item id for them, so they were not compared (UNVERIFIED). The workbook's legacy `Ability set ID` column is blank for all but three rows, while the seed sets one on 72 of the 129 legacy-tier roster templates (4, 15, 24, 34, 35, 69 to 102, 111 to 131 and others up to 160); the workbook's three filled rows were not read, so how many of the 72 the workbook leaves blank is UNVERIFIED: that is the older snapshot, as [intake-add5.md](../intake-add5.md) already records for 69, 70 and 71, and it is not a column NM-E21b was asked to reconcile. It is noted so no later packet reads the blank as "no ability set".

## 6. The OD-8 templates

The OD-8 proposals (NM-E22a to c) state appearance and weapon facts from the seeds. The workbook agrees with every one it covers:

| Group | Templates | Workbook check |
|---|---|---|
| Unas male | 105 to 110 | `BS_JaffaMale`, 10 parts, no weapon component; same as the proposals |
| Unas female | 132 to 137 | `BS_JaffaFemale`, 9 parts (132) and 10 parts (133 to 137), no weapon component; the workbook lists the same ordered parts as the seed (section 5), so it carries the same male parts on the female body set; that repeats the seed fact and is not independent evidence for or against the proposals' possible-defect claim (NM-E11) |
| Neutral Jaffa | 1333 | `BS_JaffaMale`, 10 parts, no weapon component |
| Humanoid | 260 | `BS_HumanFemale`, 7 parts, no weapon component |
| Humanoid | 425 | `BS_HumanMale`, 10 parts, `WP-Human.WP_SMG_1A` |
| Creatures and pets | 10 | `BS_HumanMale`, 5 parts, `WP-Human.WP_SMG_1A` (workbook only; see section 3.2) |
| Deployable | 400 | not in `All NPC Looks`; the workbook does not list it |
| Lineup, no template | 1557, 1562, 1563 | on `Display Lineup` with the body sets and first components the proposals name (`MOB_Lenny.BS_MOB_LennyBaby`, `MOB_AN_Android.BS_AN_Android`, `MOB_CA_DroneTank.BS_MOB_DroneTank`) |

The workbook is third-party research (STRONGLY INFERRED), and it was compiled from the same repository, so agreement is **not independent evidence**: it cannot raise any OD-8 claim above CURRENT CIMMERIA IMPLEMENTATION. No proposal needs to change, and none was edited. OD-8 is per template and waits for the owner's answers; nothing is applied to the roster.

## 7. What is still unverified

- The outer package zip was not found on disk by NM-H11b; its hash is the intake's (UNVERIFIED). The member hash for the workbook was recomputed here and matches.
- The workbook has 18 sheets, not the 21 in the intake (open item NM-H11b-OI-1); this packet did not settle that.
- Colours, spawn rows, names, `Data Checks` and `Cimmeria Component Map` were not compared.
- The second workbook (`SGW_NPC_Combat_Abilities_Full_Reaudit_2026-11-24.xlsx`) is NM-D44b's and was not read here.
- Nothing in the workbook was checked against the original client. Its "Legacy baseline (2026-03-02)" tier is the repository's first per-object seed, not the 2009 client.

## 8. Acceptance

- E21b-1: body sets, ordered components and weapons compared per shared template: sections 4 and 5.
- E21b-2: both difference sets (11 and 10) listed with reasons: section 3.
- E21b-3: nothing applied to the roster, a register row or an OD-8 answer; no package data copied into git.
- E21b-4: the npc-roster unit tests and both checkers are run on this branch (the coder's report).
