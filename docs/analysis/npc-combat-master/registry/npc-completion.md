# NPC combat master: per-NPC completion matrix (NM-M02)

> **Type:** reference. **Audience:** the orchestrator, the status reporter and every per-NPC audit owner. **Last updated:** 2026-12-01. **Packet:** NM-M02 (contract C17, her § 20, [work-packets-ad4c.md](../work-packets-ad4c.md)). **Result:** ledger work, not a gameplay result.

Packets are ledger work; this table is the gameplay measure.

One row per audit row of [roster-owners.md](roster-owners.md) (239 rows). The split files roster-owners-1.md and roster-owners-2.md do not exist, so no other register is read.

## Stage counts

| Stage | Cells filled (of 239 rows) |
|---|---|
| 1 Research complete | 0 |
| 2 Original asset verified | 0 |
| 3 Original behaviour statically verified | 0 |
| 4 Implementation complete | 0 |
| 5 Automated tests passed | 0 |
| 6 Offline package validation passed | 0 |
| 7 Client patch successfully loaded | 0 |
| 8 Deployed to the test environment | 0 |
| 9 Actual gameplay observed | 0 |
| 10 Manual UAT accepted | 0 |

Completion is not a percentage here: no row is complete, and a packet being Done does not change a stage count (her § 3, [addendum-4-disposition.md](../addendum-4-disposition.md)).

## How the cells are filled

- **Stage cells** hold a date and a link, or are blank (contract C17 rule 2). Stage 1 is blank for every row: the roster audits (NM-E02..E06, under [audit/](../audit/)) classify and list defects, they do not complete a template, and only a per-template dossier (`npc/README.md`) takes stage 1. The audits are TEST ONLY / NOT TESTED LIVE.
- **Stages 1 to 10 are blank for every row.** The inspected sources (the addendum, the registers, the audit files, `npc/`) hold no original-asset check, no lab result file, no release tag and no tester note for any template. Stage 8 to 10 cells must not be filled without one (M02-2).
- **Audit or dossier**: the audit file whose heading `### <id> <name>` holds the template. `npc/jaffa-family.md` (NM-D32) is the only dossier; it is a family dossier, linked on the Jaffa rows, not a per-template dossier. Rows with no audit file say `none`.
- **Observations** are the ids of [addendum § 2](../addendum-4-disposition.md). Observations 2.1 and 2.2 concern every combat NPC (timing and turning), so they are on every row. 2.4 applies to humanoid bodies, 2.5 to Jaffa, and 2.3, 2.6, 2.7 and 2.8 to the one template each names (ScavDog 76, Straegis Beacon 77, Ancient Drone 81, Twilla Tree 80). This mapping is this packet's inference (STRONGLY INFERRED), not her wording.
- **Disposition**: `open: <observation ids>` on every row, because every row has an observation id and no observation has a stage 10 acceptance. `not started` is not used (every row is covered by an observation). `complete` is not used: no row meets stages 1 to 10.
- **Evidence classes**: the template and family cells are CURRENT CIMMERIA IMPLEMENTATION (the roster register). No cell claims ORIGINAL CLIENT VERIFIED. The observation mapping is at most STRONGLY INFERRED.

## Matrix

| Tid | Name | Family | Owner packet | Audit or dossier | 1 Research complete | 2 Original asset verified | 3 Original behaviour statically verified | 4 Implementation complete | 5 Automated tests passed | 6 Offline package validation passed | 7 Client patch successfully loaded | 8 Deployed to the test environment | 9 Actual gameplay observed | 10 Manual UAT accepted | Observations (addendum § 2) | Disposition |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Prisoner retrieval unit | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 10 | Col Marsh (pet) | companions and pets | NM-E06 | [pets-dummies.md](../audit/pets-dummies.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 15 | Cellblock Guard | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 24 | NID Guard | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 34 | SGC Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 35 | SGC Ba'al Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 69 | Malfunctioning Drone | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 70 | BattleWalker | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 71 | Carnosaur | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 73 | Lenny | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 74 | AMBRat | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 75 | Rhinolion | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 76 | ScavDog | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.3 | open: 2.1, 2.2, 2.3 |
| 77 | Straegis Beacon | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.6 | open: 2.1, 2.2, 2.6 |
| 78 | Straegis Fighter | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 79 | Straegis Titan | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 80 | Twilla Tree | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.8 | open: 2.1, 2.2, 2.8 |
| 81 | Ancient Drone | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.7 | open: 2.1, 2.2, 2.7 |
| 82 | Bull Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 83 | Asian Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 84 | Cat Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 85 | Cobra Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 86 | Croc Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 87 | Demon Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 88 | Dragon Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 89 | Eagle Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 90 | Falcon Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 91 | Horse Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 92 | Hyena Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 93 | Jackal Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 94 | Mayan Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 95 | Morrigan Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 96 | Naga Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 97 | Praxis Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 98 | Praxis Jaffa 2 | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 99 | Ra Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 100 | Standard Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 101 | Savarog Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 102 | Tiki Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 105 | Unas_1 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 106 | Unas_2 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 107 | Unas_3 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 108 | Unas_4 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 109 | Unas_5 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 110 | Unas_6 | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 111 | Viking Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 112 | Asian Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 113 | Bull Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 114 | Cat Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 115 | Cobra Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 116 | Croc Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 117 | Demon Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 118 | Dragon Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 119 | Eagle Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 120 | Falcon Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 121 | Horse Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 122 | Hyena Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 123 | Jackal Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 124 | Mayan Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 125 | Morrigan Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 126 | Naga Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 127 | Praxis Jaffa 2 Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 128 | Praxis Jaffa 1 Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 129 | Standard Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 130 | Svarog Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 131 | Tiki Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 132 | Unas 1 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 133 | Unas 2 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 134 | Unas 3 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 135 | Unas 4 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 136 | Unas 5 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 137 | Unas 6 Female | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 138 | Viking Jaffa Female | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 139 | Clothed Jaffa Female 1 | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 142 | Ra Jaffa 2 | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 143 | Ra's Officer | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 144 | Ra's Jaffa | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 145 | Prisoner retrieval unit - Castle | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 146 | NID Guard - Castle outside | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 148 | NID Guard - Castle inside | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 151 | Lucian - Blue Faction Scientist | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 152 | Lucian - Slum Dweller | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 159 | Praxis Jaffa Lieuternant | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 160 | Praxis Jaffa Guard | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 169 | Castle_Romney | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 170 | Castle_Muelbach | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 171 | Castle_BravoOfficer | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 174 | Castle_OpCoreSoldier | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 175 | Castle_OpCoreSoldier_Wander | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 178 | Castle_SgtStanton | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 181 | NID Guard - Castle inside L2 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 182 | NID Guard - Castle inside L3 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 183 | NID Guard - Castle inside L4 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 184 | NID Guard - Castle outside L2 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 185 | NID Guard - Castle outside L3 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 186 | NID Guard - Castle outside L4 | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 187 | Castle_OpCoreSoldier_Standoff | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 188 | Castle_SgtStanton_Standoff | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 189 | Castle_PraxisJaffa_Standoff | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 200 | Mala'c | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 201 | Lo'rak | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 202 | Bra'hin | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 203 | Ra's Jaffa Infiltrator | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 204 | Ra's Former Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 205 | Suspicious Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 206 | Angry Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 207 | Jaffa Volunteer | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 208 | Free Jaffa Attacker | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 209 | Anat's Royal Guard | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 210 | Haughty Goa'uld | Goa'uld | NM-E04 | [goauld.md](../audit/goauld.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 211 | Ashrak Assassin | Goa'uld | NM-E04 | [goauld.md](../audit/goauld.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 212 | Hansen | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 213 | Jacobs | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 214 | Blackstock | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 215 | Opheltes | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 216 | Lance Corporal Grogan | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 217 | Dawson | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 218 | NID Operative | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 219 | Storage Lo'taur | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 220 | Lethander's Contact | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 221 | Petbe (hostile) | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 222 | Lance Corporal Grogan (hostile) | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 223 | Dawson (hostile) | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 260 | Harset - Sgt. Kaerlia (PROVISIONAL) | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 350 | Summoned Straegis Fighter | companions and pets | NM-E06 | [pets-dummies.md](../audit/pets-dummies.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 351 | Jaffa Soldier | companions and pets | NM-E06 | [pets-dummies.md](../audit/pets-dummies.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 352 | Jaffa Prime | companions and pets | NM-E06 | [pets-dummies.md](../audit/pets-dummies.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 353 | Lo'Taur Servant | companions and pets | NM-E06 | [pets-dummies.md](../audit/pets-dummies.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 400 | Deployable: Microwave Emitter | turrets and deployables | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 419 | Castle_GuardPostSentry | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 425 | Castle_DefenseQ3_Giver | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 440 | Dakara E1 - Loth'ta | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 442 | Dakara E1 - Jaffa Captain | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 444 | Dakara E1 - Free Jaffa Warrior | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1331 | DebugArea - Friendly (faction 9 Friendly_Ambient) | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1333 | DebugArea - Neutral Jaffa (faction 10, spawn pinned NEUTRAL) | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1340 | DebugArea - Patroller | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1341 | DebugArea - Wanderer | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1342 | DebugArea - Leash test | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1343 | DebugArea - Assist trio | Jaffa | NM-E03 | [jaffa-set390.md](../audit/jaffa-set390.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1370 | DebugArea Arena Op-CORE Soldier | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1371 | DebugArea Arena Praxis Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1372 | DebugArea Arena NID Guard | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1373 | DebugArea Arena Green Sniper | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1374 | DebugArea Arena Yellow Faction | armed and unarmed humans | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1375 | DebugArea Cover Rifleman | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1376 | DebugArea Death Test NID Operative | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1377 | DebugArea Respawn Timer Target | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1380 | DebugArea Ref Praxis Jaffa Guard | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1381 | DebugArea Ref Praxis Jaffa Lieutenant | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1395 | Debug Area - NR Firearm Human | hostile humanoids | NM-E02 | [humanoid-ranged.md](../audit/humanoid-ranged.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1396 | Debug Area - NR Hostile Drone | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1404 | Debug Area - Morrigan | Goa'uld | NM-E04 | [goauld.md](../audit/goauld.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1406 | Debug Area - Ra's Jaffa | Jaffa | NM-E03 | [jaffa.md](../audit/jaffa.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1410 | DebugArea Visual Lineup - Col Marsh (pet) | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1411 | DebugArea Visual Lineup - Cellblock Guard | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1412 | DebugArea Visual Lineup - NID Guard | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1426 | DebugArea Visual Lineup - NID Guard - Castle outside | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1429 | DebugArea Visual Lineup - Lucian - Blue Faction Scientist | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1430 | DebugArea Visual Lineup - Lucian - Slum Dweller | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1433 | DebugArea Visual Lineup - Castle_OpCoreSoldier | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1434 | DebugArea Visual Lineup - Castle_OpCoreSoldier_Wander | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1436 | DebugArea Visual Lineup - Castle_SgtStanton | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1438 | DebugArea Visual Lineup - Opheltes | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1448 | DebugArea Visual Lineup - Castle_Muelbach | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1450 | DebugArea Visual Lineup - Storage Lo'taur | armed and unarmed humans | NM-E02 | [humanoid-ranged-lineup.md](../audit/humanoid-ranged-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1453 | DebugArea Visual Lineup - SGC Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1455 | DebugArea Visual Lineup - Bull Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1456 | DebugArea Visual Lineup - Asian Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1457 | DebugArea Visual Lineup - Cat Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1458 | DebugArea Visual Lineup - Cobra Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1459 | DebugArea Visual Lineup - Croc Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1460 | DebugArea Visual Lineup - Demon Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1461 | DebugArea Visual Lineup - Dragon Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1462 | DebugArea Visual Lineup - Eagle Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1463 | DebugArea Visual Lineup - Falcon Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1464 | DebugArea Visual Lineup - Horse Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1465 | DebugArea Visual Lineup - Hyena Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1466 | DebugArea Visual Lineup - Jackal Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1467 | DebugArea Visual Lineup - Mayan Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1468 | DebugArea Visual Lineup - Morrigan Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1469 | DebugArea Visual Lineup - Naga Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1470 | DebugArea Visual Lineup - Praxis Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1471 | DebugArea Visual Lineup - Praxis Jaffa 2 | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1472 | DebugArea Visual Lineup - Ra Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1473 | DebugArea Visual Lineup - Standard Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1474 | DebugArea Visual Lineup - Savarog Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1475 | DebugArea Visual Lineup - Tiki Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1482 | DebugArea Visual Lineup - Viking Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1483 | DebugArea Visual Lineup - Ra Jaffa 2 | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1484 | DebugArea Visual Lineup - Ra's Officer | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1486 | DebugArea Visual Lineup - Praxis Jaffa Guard | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1488 | DebugArea Visual Lineup - Mala'c | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1489 | DebugArea Visual Lineup - Bra'hin | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1490 | DebugArea Visual Lineup - Ra's Jaffa Infiltrator | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1491 | DebugArea Visual Lineup - Angry Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1492 | DebugArea Visual Lineup - Petbe (hostile) | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1494 | DebugArea Visual Lineup - DebugArea Arena Praxis Jaffa | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1497 | DebugArea Visual Lineup - Asian Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1498 | DebugArea Visual Lineup - Bull Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1499 | DebugArea Visual Lineup - Cat Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1500 | DebugArea Visual Lineup - Cobra Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1501 | DebugArea Visual Lineup - Croc Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1502 | DebugArea Visual Lineup - Demon Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1503 | DebugArea Visual Lineup - Dragon Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1504 | DebugArea Visual Lineup - Eagle Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1505 | DebugArea Visual Lineup - Falcon Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1506 | DebugArea Visual Lineup - Horse Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1507 | DebugArea Visual Lineup - Hyena Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1508 | DebugArea Visual Lineup - Jackal Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1509 | DebugArea Visual Lineup - Mayan Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1510 | DebugArea Visual Lineup - Morrigan Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1511 | DebugArea Visual Lineup - Naga Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1512 | DebugArea Visual Lineup - Praxis Jaffa 2 Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1513 | DebugArea Visual Lineup - Praxis Jaffa 1 Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1514 | DebugArea Visual Lineup - Standard Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1515 | DebugArea Visual Lineup - Svarog Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1516 | DebugArea Visual Lineup - Tiki Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1523 | DebugArea Visual Lineup - Viking Jaffa Female | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1524 | DebugArea Visual Lineup - Clothed Jaffa Female 1 | Jaffa | NM-E03 | [jaffa-lineup.md](../audit/jaffa-lineup.md) + [jaffa-family.md](../npc/jaffa-family.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4, 2.5 | open: 2.1, 2.2, 2.4, 2.5 |
| 1535 | DebugArea Visual Lineup - Haughty Goa'uld | Goa'uld | NM-E04 | [goauld-lineup.md](../audit/goauld-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1536 | DebugArea Visual Lineup - Ashrak Assassin | Goa'uld | NM-E04 | [goauld-lineup.md](../audit/goauld-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1545 | DebugArea Visual Lineup - Debug Area - Morrigan | Goa'uld | NM-E04 | [goauld-lineup.md](../audit/goauld-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2, 2.4 | open: 2.1, 2.2, 2.4 |
| 1554 | DebugArea Visual Lineup - AMBRat | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1555 | DebugArea Visual Lineup - ScavDog | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1556 | DebugArea Visual Lineup - Lenny | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1557 | DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template) | organic creatures | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1559 | DebugArea Visual Lineup - Carnosaur | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1560 | DebugArea Visual Lineup - Rhinolion | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1561 | DebugArea Visual Lineup - Twilla Tree | organic creatures | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1562 | DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template) | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1563 | DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template) | mechanical | NM-E05 | [creatures-mechanicals.md](../audit/creatures-mechanicals.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1564 | DebugArea Visual Lineup - Prisoner retrieval unit | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1565 | DebugArea Visual Lineup - Malfunctioning Drone | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1566 | DebugArea Visual Lineup - Ancient Drone | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1567 | DebugArea Visual Lineup - Straegis Fighter | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1568 | DebugArea Visual Lineup - Straegis Beacon | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1569 | DebugArea Visual Lineup - BattleWalker | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
| 1570 | DebugArea Visual Lineup - Straegis Titan | mechanical | NM-E05 | [creatures-mechanicals-lineup.md](../audit/creatures-mechanicals-lineup.md) |  |  |  |  |  |  |  |  |  |  | 2.1, 2.2 | open: 2.1, 2.2 |
