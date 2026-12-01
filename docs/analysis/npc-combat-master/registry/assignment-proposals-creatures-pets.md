# NPC combat master: ability assignment proposals, creatures, mechanicals and pets

Type: registry (analysis). Packet NM-E07e. Sources: [creatures-mechanicals.md](../audit/creatures-mechanicals.md) and [pets-dummies.md](../audit/pets-dummies.md). Contract: [C13 roster ownership register](../work-packets.md#c13-roster-ownership-register-nm-e09-nm-e10), amended by [C13a (defect registers, amends C13)](../work-packets-e2.md#contract-c13a-defect-registers-amends-c13). Evidence classes and status labels are copied from the cited audit lines; TEST ONLY / NOT TESTED LIVE.

OD-8 batch OD-8c.

## Proposals

| Tid | Name | Family | Current set | Proposed set | Evidence | Source | Placed in | Decision |
|---|---|---|---|---|---|---|---|---|
| 10 | Col Marsh (pet) | BS_HumanMale / set 366 | set 366 | none named | `audit/pets-dummies.md:98`; STRONGLY INFERRED (set 366, NR-12); UNRESOLVED (NM-D09); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/pets-dummies.md:98` | spawnlist.sql | BlockedDecision (OD-8c Ge1) |
| 400 | Deployable: Microwave Emitter | BS_DeployableLow / set none | none | none named | `audit/creatures-mechanicals.md:249`; UNRESOLVED (NM-E05, NM-E07); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:249` | deployables.sql | BlockedDecision (OD-8c Ge2) |
| 1557 | DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template) | BS_MOB_LennyBaby / set none | none | none named | `audit/creatures-mechanicals.md:226`; ORIGINAL CLIENT VERIFIED (LennyBabyAnim); UNRESOLVED (D-NR3); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:226` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge3) |
| 1562 | DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template) | BS_AN_Android / set none | none | none named | `audit/creatures-mechanicals.md:239`; ORIGINAL CLIENT VERIFIED (empty AnimSet stub); Known limitation; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:239` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge4) |
| 1563 | DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template) | BS_MOB_DroneTank / set none | none | none named | `audit/creatures-mechanicals.md:50`; UNRESOLVED (NR-06 found no source); Unresolved; TEST ONLY / NOT TESTED LIVE | `audit/creatures-mechanicals.md:50` | spawnlist_debug_area_lineup.sql | BlockedDecision (OD-8c Ge5) |
