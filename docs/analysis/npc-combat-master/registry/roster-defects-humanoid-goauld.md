# NPC combat master: roster defects, humanoid ranged and Goa'uld

Type: registry (analysis). Packet NM-E07d. Source audits: [humanoid-ranged.md](../audit/humanoid-ranged.md) and [goauld.md](../audit/goauld.md). Contract C13a (defect registers, amends C13) is in the NM-E07 re-slice; its work-packets-e2 file is not on main, so it is named here as plain text. Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

## Defects

| Tid | Family | Category | Defect | Evidence | Original asset (C15) | Alternative binding | Fix packet |
|---|---|---|---|---|---|---|---|
| 1404 | BS_GoauldFemale / set 4 | sound | Melee punch sound project not registered | `audit/goauld.md:34`; ORIGINAL CLIENT VERIFIED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 1404 | BS_GoauldFemale / set 4 | equipment | Weapon slot reach to stance is unresolved | `audit/goauld.md:35`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 1404 | BS_GoauldFemale / set 4 | ability | Effective collision radius unresolved; category by default | `audit/goauld.md:37`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1404 | BS_GoauldFemale / set 4 | client only | No melee swing clip in the female ribbon animset | `audit/goauld.md:64`; UNRESOLVED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | none-found (GF_Animation.RibbonDevice, bindings-humanoid.md line 56) | NM-K09 |
| 210 | BS_GoauldMale / set 4 | sound | Melee punch sound project not registered | `audit/goauld.md:34`; ORIGINAL CLIENT VERIFIED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 210 | BS_GoauldMale / set 4 | equipment | Weapon slot reach to stance is unresolved | `audit/goauld.md:35`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 210 | BS_GoauldMale / set 4 | ability | Effective collision radius unresolved; category by default | `audit/goauld.md:37`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 211 | BS_GoauldMale / set 4 | sound | No pain or death audio in the client | `audit/goauld.md:51`; ORIGINAL CLIENT VERIFIED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | none-found (sound-inventory.md M2) | NM-E13 |
| 211 | BS_GoauldMale / set 4 | sound | Melee punch sound project not registered | `audit/goauld.md:34`; ORIGINAL CLIENT VERIFIED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 211 | BS_GoauldMale / set 4 | equipment | Weapon slot reach to stance is unresolved | `audit/goauld.md:35`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 211 | BS_GoauldMale / set 4 | ability | Effective collision radius unresolved; category by default | `audit/goauld.md:37`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 211 | BS_GoauldMale / set 4 | appearance | Armour and mask tier unresolved; base body until OD-2 decides | `audit/goauld.md:51`; `audit/goauld.md:59`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 211 | BS_GoauldMale / set 4 | ability | Blade ability mapping unresolved; blade components exist; UAT saw no melee | `audit/goauld.md:51`; `audit/goauld.md:53`; ORIGINAL CLIENT VERIFIED for components, UNRESOLVED for mapping; Current Cimmeria runtime observed (53); Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 211 | BS_GoauldMale / set 4 | lifecycle | Death presentation unresolved | `audit/goauld.md:51`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E15 |
| 211 | BS_GoauldMale / set 4 | animation | Hit gives a T-pose, not the expected flinch | `audit/goauld.md:53`; `audit/goauld.md:57`; STRONGLY INFERRED; Current Cimmeria runtime observed; Known limitation (57); TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E12 |
| 211 | BS_GoauldMale / set 4 | effect | Ranged attack shows no beam or effect | `audit/goauld.md:53`; `audit/goauld.md:56`; UNRESOLVED; Known limitation (56); TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 219 | BS_HumanFemale / set 1 | ability | Pistol shot and stance sequences unresolved; category by default | `audit/humanoid-ranged.md:45`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1374 | BS_HumanFemale / set 1 | ability | Pistol shot and stance sequences unresolved; category by default | `audit/humanoid-ranged.md:45`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 260 | BS_HumanFemale / set 3 | equipment | Provisional placeholder carries an SMG set but holds no weapon | `audit/humanoid-ranged.md:283`; RECONSTRUCTED; Known limitation; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E11 |
| 15 | BS_HumanMale / set 1 | ability | Pistol shot and stance sequences unresolved; category by default | `audit/humanoid-ranged.md:45`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1377 | BS_HumanMale / set 1 | ability | Pistol shot and stance sequences unresolved; category by default | `audit/humanoid-ranged.md:45`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 24 | BS_HumanMale / set 3 | ability | SMG attack sequence and stance set unresolved; category by default | `audit/humanoid-ranged.md:89`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 24 | BS_HumanMale / set 3 | effect | Sound, sync and impact failures recorded on the NID guard | `audit/humanoid-ranged.md:90`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E13 |
| 24 | BS_HumanMale / set 3 | ability | Hit reaction intermittent or failing; category by default | `audit/humanoid-ranged.md:34`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 175 | BS_HumanMale / set 366 | movement | Named wander but no patrol in template or spawns | `audit/humanoid-ranged.md:351`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 |
| 425 | BS_HumanMale / set 366 | ability | Quest giver has no interaction set; category by default | `audit/humanoid-ranged.md:391`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1395 | BS_HumanMale / set 366 | ability | SMG attack sequence and stance set unresolved; category by default | `audit/humanoid-ranged.md:89`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1395 | BS_HumanMale / set 366 | ability | Hit reaction intermittent on NPCs; category by default | `audit/humanoid-ranged.md:34`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 1341 | BS_HumanMale / set 390 | ability | Wander movement question unresolved; category by default | `audit/humanoid-ranged.md:442`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 |
| 15 | section: all templates in the file | lifecycle | Section-wide, 44 templates (lines 41-446): human death on screen unresolved; death binding row open | `audit/humanoid-ranged.md:33`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E15 (audit names NM-C10 follow-up) |
| 15 | section: all templates in the file | movement | Section-wide, 44 templates (lines 41-446): `use_cover` is a seed value only | `audit/humanoid-ranged.md:39`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E14 (audit names NM-B06 -> NM-B07) |
| 212 | section: Set 3: Harset and Command Center humans | ability | Section-wide, 11 templates (lines 197-289): SMG sequences unresolved; category by default | `audit/humanoid-ranged.md:199`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 (audit names NM-D18) |
| 174 | section: Set 366: Op-CORE soldiers | ability | Section-wide, 9 templates (lines 334-416): SMG sequences unresolved; category by default | `audit/humanoid-ranged.md:340`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | owed | NM-E08 (audit names NM-D09) |
| 151 | section: Set 390: unarmed humans | animation | Section-wide, 3 templates (lines 417-446): human unarmed animation unresolved | `audit/humanoid-ranged.md:421`; UNRESOLVED; Unresolved; TEST ONLY / NOT TESTED LIVE | not-searched-exhaustively | `KD_WP-Human` `HM-Hand2Hand_Melee_*` (candidate, unconfirmed) | NM-E12 (audit names NM-C04 follow-up) |

## Flagged lines that are not defects

| Audit line | Kind | Note |
|---|---|---|
| `audit/goauld.md:18` | narrative | Fields legend: an unprovable field is `UNRESOLVED (<packet>)` |
| `audit/goauld.md:19` | narrative | Assignment rule: a missing assignment is a proposal for NM-E07 |
| `audit/goauld.md:23` | narrative | Evidence class and status label legend |
| `audit/goauld.md:74` | narrative | Proposals section: no missing assignment on this page |
| `audit/humanoid-ranged.md:3` | narrative | Type line naming NM-E07 and NM-E19 |
| `audit/humanoid-ranged.md:12` | narrative | Scope: a missing assignment is a proposal for NM-E07 |
| `audit/humanoid-ranged.md:19` | narrative | Fields legend: an unprovable field is `UNRESOLVED (<packet>)` |
| `audit/humanoid-ranged.md:25` | narrative | Evidence class and status label legend |
