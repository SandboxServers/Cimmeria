# PR 2100 live UAT: row reconciliation

Type: evidence interpretation. Audience: the orchestrator, packet agents, the reviewer and the tester. Last updated: 2026-11-29.

This file and its three parts interpret the raw UAT. The raw evidence is [PR2100_Live_UAT_Raw_2026-11-29.txt](PR2100_Live_UAT_Raw_2026-11-29.txt) and is not edited, normalized or converted (it stays LF). Every PASS, FAIL and NT below is copied from it; every translation, finding, packet and reading is ours and is labelled as such.

## 1. Provenance

| Item | Value |
|---|---|
| Raw file | `evidence/PR2100_Live_UAT_Raw_2026-11-29.txt` |
| SHA-256 | `95f7046c8d3eef7161c347aaf88b7d4dd90034428eae2e05ee8a9ee8f9618511` |
| Size and line endings | 18422 bytes, LF only |
| Tester and language | Lomiada, German (the original is quoted verbatim; the English is our translation) |
| Server under test | the raw header says "Serverstand: 3f87b7e1" (main after PR #2100); the host (local build or colo) is not stated (D-NM21) |
| Companion handoff | [lomiada-master-handoff-2026-11-29.txt](lomiada-master-handoff-2026-11-29.txt) (scope of this campaign) |

## 2. Count check

Counted by parsing every `N. [STATUS]` row of the raw file (22 sections).

| Measure | Handoff says | Counted | Match |
|---|---|---|---|
| Rows | 334 | 334 | yes |
| PASS | 215 | 215 | yes |
| FAIL | 92 | 92 | yes |
| Not tested | 27 | 27 (`[NT]` 26, `[NOT TESTED]` 1) | yes |
| Titan rows not tested | 25 | 25 | yes |
| Executed rows | - | 307 | - |
| Pass rate of executed rows | "about 70 %" | 70.0 % (215 / 307) | yes |
| Rows marked `(Retest)` | - | 47 | - |

Discrepancies (stated, not corrected):

1. The raw footer reports 333 of 334 rows rated. Only 307 rows were executed: 27 are not tested (25 Titan rows, PRU row 8 and regression row 15). The footer likely counts a row with any marker as rated, `[NT]` included, and misses the one row spelled `[NOT TESTED]`. Reading: the footer is a tally artefact; the counts above are authoritative.
2. Two spellings mean "not tested": `[NT]` (26 rows) and `[NOT TESTED]` (PRU row 8). Both count as not tested.
3. The handoff rounds the pass rate to "about 70 %"; the exact figure is 70.0 %.
4. Several rows combine criteria that the handoff wants judged apart, for example "Portrait, Health and Focus visible" (one row). The next checklist splits them (NM-G02; handoff 6, last line).

## 3. Reading rules

- A raw status is never changed. A contrary comment adds a **Reading**: `intermittent` (the comment says it sometimes works), `uncertain` (the comment doubts what was judged) or `needs-retest` (the row cannot stand as written). `as recorded` means we found no contrary comment. `not executed` means NT.
- An intermittent feature is not reliably working (handoff 16). A row read `intermittent` counts as open in the completion matrix even though its raw status is PASS.
- A Titan NT row is neither pass nor fail. The earlier Titan findings stay open until NM-G04 retests them (handoff 2).
- Findings NF-01..NF-22 are defined in the [ledger](../README.md#findings). Packets are in the [work packets](../work-packets.md).

## 4. PASS rows a written comment contradicts

Both sides quoted. Original first, then our English.

| Spawn, row | Raw row | Comment (original) | Our reading | Label | Packet |
|---|---|---|---|---|---|
| 14346, 7 | [PASS] "Angriffsanimation vorhanden" | "...bin mir nicht sicher ob es wirklich angriffs anmationen gibt..." | the observation doubts that an attack animation exists at all | uncertain | NM-C02 -> NM-D08 |
| 14346, 9 | [PASS] "Angriffseffekt und Schaden synchron" | "...gegnere generell sop buggy das er definitiv nicht als fertig gelten darf..." | the observation calls the Beacon too buggy to count as finished, and the beam stays after its death | needs-retest | NM-A05, NM-A09 -> NM-A12, NM-D08 |
| 14360, 7 | [PASS] "Drehbewegungen flüssig" | "...kein korrektesanvieren bzw nicht immer gegner sollte erst schiessen wenn auf mich gerichtet..." | turning PASSed, but the observation says it does not aim correctly, or not always (aiming has no row of its own) | needs-retest | NM-A02 -> NM-A10, NM-D09 |
| 14360, 9 | [PASS] "Schussanimation vorhanden" | "...manchmsaal wird noch geschossen ohne schuss animation aber mit effekten..." | it sometimes still shoots without a shot animation but with effects | intermittent | NM-A02 -> NM-D09 |
| 14360, 17 | [PASS] "Trefferanimation vorhanden" | "...manchmal treffer animation manchgmal nicht..." | sometimes a hit animation, sometimes not | intermittent | NM-C11 -> NM-D09 |
| 14362, 9 | [PASS] "Fernkampfanimation passt zum Ribbon Device" | "...wenn das die animation sein soll..." | "holds his hand out, if that is supposed to be the animation" | uncertain | NM-D01 -> NM-D15 |
| 14362, 19 | [PASS] "Todesanimation vorhanden" | "...das ich ihn nicht töten..." | the tester could not kill him ("so much health that I cannot kill him"); handoff 9.6 asks for clarification | needs-retest | NM-D11 |
| 14362, 20 | [PASS] "Respawn nach 20 Sekunden" | "...das ich ihn nicht töten..." | as row 19: respawn after a death the tester could not cause | needs-retest | NM-D11 |
| 14363, 4 | [PASS] "Porträt, Health und Focus sichtbar" | "...manchmal zeigt es an manchmal nicht..." | "sometimes it shows, sometimes not" (portrait, Health, Focus) | intermittent | NM-A04, NM-A08 -> NM-A13 |
| 14363, 15 | [PASS] "Trefferanimation vorhanden" | "...treffer animation auch nicht bei jedem treffer..." | "the hit animation is also not on every hit" | intermittent | NM-C11 |
| 14348, 9 | [PASS] "Kampflog zeigt Angriffe" | "...name nicht richtigb dargestellt im combat log..." | the log shows the attacks, but the observation says the name is not shown correctly | uncertain | NM-D02 -> NM-D19 |

Tensions without a direct contradiction (a reading is still recorded):

| Spawn, row | Raw row | Why it is not plain | Label | Packet |
|---|---|---|---|---|
| 14346, 14 | [PASS] "Todesanimation vorhanden" | the death animation itself is not disputed; the beam after death is row 15 (FAIL) and NF-03 | as recorded | NM-A05 -> NM-A12 |
| 14360, 10 | [PASS] "Mündungsfeuer und Projektil sichtbar" | muzzle flash and projectile were seen, also when no shot animation played (row 9) | as recorded | NM-A02 -> NM-D09 |
| 14361, 9 | [PASS] "Fernkampfanimation vorhanden" | the ranged animation is present, but animation, sound and damage are not synchronous and no projectile is seen (rows 10, 11, 16 FAIL) | uncertain | NM-C08 -> NM-D10 |
| 14361, 12 | [PASS] "Fernkampfgeräusch korrekt" | the sound is present; its timing is row 16 (FAIL) | as recorded | NM-C09 -> NM-D10 |
| 14344, 9 | [PASS] "Angriffe und Schaden synchron" | attacks and damage PASS while the upper half only idles; the row does not say which half was judged | uncertain | NM-D12 |
| 14348, 8 | [PASS] "Angriffe und Schaden synchron" | sync PASS while attack animation, effect and sound all FAIL (rows 5-7): it is unclear what was synchronized | needs-retest | NM-C02 -> NM-C13 |
| 14349, 8 | [PASS] "Angriffe und Schaden synchron" | sync PASS while attack animation, effect and sound all FAIL (rows 5-7) | needs-retest | NM-C02 -> NM-D17 |
| 14300, 7 | [PASS] "Bewegt sich flüssig zur Deckung" | moving to cover PASSed, but the observation wants more distance and the rear cover wall | uncertain | NM-B06 -> NM-B07 |
| 14304, 6 | [PASS] "Fernkampf und Schaden synchron (Retest)" | the Lieutenant PASSed ranged sync, the Guard (14303 row 6) FAILed the same row; no comment explains it | needs-retest | NM-C08 -> NM-D10 |
| 0, 3 | [PASS] "Eigene Angriffsanimationen funktionieren" | own attack animations PASS while own melee FAILs (row 2); the PASS may cover ranged only | uncertain | NM-A03 |

## 5. Observations no row covers

| Spawn | Observation (original excerpt) | Our reading | Packet |
|---|---|---|---|
| 14346 | "...rote kreise spawnen wo ichinlanach dem irgendiwe eingefen nach todes mimation..." | red circles appear at the player's positions after the Beacon dies: effect owner unknown | NM-A05, NM-A09 -> NM-A12 |
| 14360 | "...gegner sollte erst schiessen wenn auf mich gerichtet soweit das möglich ist  wenn im nahkampf..." | fires before it faces the player (no aiming row) | NM-A02, NM-A07 -> NM-A10 |
| 14302 | "...name wird im log nicht angezeigt..." | ScavDog attacker name missing from the combat log (no row asks) | NM-D02 -> NM-D19 (D-NM15) |
| 14301 | "...attakce läuft sieht man im log aber sonst nichts von..." | a melee attack appears in the log with no presentation; PRU has only 221 (claim, not proof) | NM-D03 |
| 14362 | "...combat log sagt ashrak gfreift mit stab an wen getroffen geht er in tpose hat sovie..." | the log names a staff attack for a Ribbon Device wielder | NM-D01 -> NM-D15 |
| 14362 | "...wen getroffen geht er in tpose hat sovie healrth das ich ihn nicht töten..." | T-pose when hit | NM-D01 -> NM-D15 |
| 14300 | "...sound kommt zu spät schuss effekt und schaden passen treffer..." | shot sound late against the shot effect and damage | NM-C09, NM-A07 -> NM-D18 |
| 14344 | "...dreht sich immernoch..." | the upper half still turns (also after death, row 15) | NM-D12, NM-B01 |
| regression | "...generell läuft combat nocxh nicht flüssig gegner verhalten..." | combat as a whole not smooth | NM-A01, NM-A02, NM-A07 |
| regression | "...test spawns durch und püasse sie beser der umgebung und deckung..." | redo the test spawns for terrain and cover (Unas camp, open areas, area left of the arrival) | NM-F01..NM-F06 (D-NM19) |

## 6. Per-section summary

| Zone | NPC | Spawn | Template | PASS | FAIL | NT | PASS rows with a reading (section 4) | Row map |
|---|---|---|---|---|---|---|---|---|
| Z13 | Straegis Titan | 14320 | 79 | 0 | 0 | 25 | 0 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Straegis Fighter | 14345 | 78 | 8 | 7 | 0 | 0 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Straegis Beacon | 14346 | 77 | 12 | 4 | 0 | 3 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Armed human (new) | 14360 | 1395 | 18 | 2 | 0 | 4 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Jaffa with staff weapon (new) | 14361 | 34 | 16 | 5 | 0 | 2 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Goa'uld Ashrak Assassin (new) | 14362 | 211 | 9 | 11 | 0 | 3 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Unarmed Bull Jaffa (new) | 14363 | 82 | 17 | 1 | 0 | 2 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | Hostile Malfunctioning Drone (new) | 14364 | 1396 | 10 | 7 | 0 | 0 | [uat-row-map-1.md](uat-row-map-1.md) |
| Z14 | AMBRat | 14340 | 74 | 10 | 4 | 0 | 0 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Carnosaur | 14341 | 71 | 10 | 4 | 0 | 0 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Rhinolion | 14342 | 75 | 9 | 5 | 0 | 0 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Lenny | 14343 | 73 | 10 | 4 | 0 | 0 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Twilla Tree | 14344 | 80 | 10 | 7 | 0 | 1 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | BattleWalker | 14348 | 70 | 9 | 4 | 0 | 2 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Ancient Drone | 14349 | 81 | 8 | 5 | 0 | 1 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z14 | Peaceful Malfunctioning Drone | 14347 | 69 | 3 | 0 | 0 | 0 | [uat-row-map-2.md](uat-row-map-2.md) |
| Z12 | NID Guard | 14300 | 24 | 8 | 4 | 0 | 1 | [uat-row-map-3.md](uat-row-map-3.md) |
| Z12 | Prisoner Retrieval Unit | 14301 | 4 | 5 | 2 | 1 | 0 | [uat-row-map-3.md](uat-row-map-3.md) |
| Z12 | ScavDog | 14302 | 76 | 5 | 4 | 0 | 0 | [uat-row-map-3.md](uat-row-map-3.md) |
| Z12 | Praxis Jaffa Guard | 14303 | 1380 | 9 | 5 | 0 | 0 | [uat-row-map-3.md](uat-row-map-3.md) |
| Z12 | Praxis Jaffa Lieutenant | 14304 | 1381 | 10 | 4 | 0 | 1 | [uat-row-map-3.md](uat-row-map-3.md) |
| Z13 | Horden | 14321 | 72 | 5 | 2 | 0 | 0 | [uat-row-map-3.md](uat-row-map-3.md) |
| General | General regression tests | - | - | 14 | 1 | 1 | 1 | [uat-row-map-3.md](uat-row-map-3.md) |

## 7. Rows per finding

| Finding | PASS | FAIL | NT |
|---|---|---|---|
| NF-01 | 13 | 8 | 0 |
| NF-02 | 7 | 4 | 2 |
| NF-03 | 12 | 1 | 1 |
| NF-04 | 6 | 1 | 0 |
| NF-05 | 4 | 7 | 0 |
| NF-06 | 11 | 4 | 1 |
| NF-07 | 23 | 12 | 3 |
| NF-08 | 2 | 17 | 1 |
| NF-09 | 16 | 3 | 1 |
| NF-10 | 10 | 9 | 0 |
| NF-11 | 12 | 16 | 1 |
| NF-12 | 16 | 1 | 4 |
| NF-13 | 20 | 1 | 1 |
| NF-14 | 33 | 1 | 0 |
| NF-15 | 19 | 0 | 3 |
| NF-16 | 4 | 0 | 0 |
| NF-17 | 0 | 0 | 8 |
| NF-19 | 0 | 4 | 0 |
| NF-20 | 1 | 3 | 0 |
| NF-21 | 6 | 0 | 1 |

Findings with no UAT row: NF-18 (Horden: its rows map to NF-07/NF-14 by text; the section maps to NM-D04 -> NM-D14) and NF-22 (test layout: regression observation only).
