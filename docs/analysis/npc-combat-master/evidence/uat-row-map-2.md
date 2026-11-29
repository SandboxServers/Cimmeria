# PR 2100 UAT row map, part 2: Z14 creatures and mechanicals

Type: evidence interpretation (UAT row map). Audience: packet agents and the reviewer. Last updated: 2026-11-29. Part of [uat-row-reconciliation.md](uat-row-reconciliation.md).

Columns: **Raw** and **Original** are copied from the raw file without change. **English**, **Finding**, **Packet** and **Reading** are ours (interpretation). `A -> B` means "A investigates, B fixes". "NM-G02 (regression row)" means the row PASSed with no contrary comment; it is kept as a regression row in the next checklist only if a packet changes that system (handoff 18).

### Z14, AMBRat (spawn 14340, template 74)

Raw header: `Z14 – AMBRat (Spawn 14340)`. Rows: 14 (PASS 10, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle weiterhin korrekt" | Model and idle still correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Kreatur läuft zum Spieler" | Creature runs to the player | NF-06 | NM-G02 (regression row) | as recorded |
| 3 | FAIL | "Drehbewegungen flüssig (Retest)" | Turning movements are smooth (Retest) | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 4 | PASS | "Kreatur bleibt vor dem Spieler stehen" | Creature stops in front of the player | NF-06 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Spieler steht nicht innerhalb des Körpers (Retest)" | Player does not stand inside the body (Retest) | NF-06 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | FAIL | "Eigene Angriffsanimation vorhanden (Retest)" | Own attack animation present (Retest) | NF-07 | NM-C01, NM-C03 -> NM-C14 | as recorded |
| 8 | PASS | "Keine unpassenden Schusswaffeneffekte" | No unsuitable firearm effects | NF-11 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 11 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C05, NM-C11 | as recorded |
| 12 | FAIL | "Todesanimation vorhanden (Retest)" | Death animation present (Retest) | NF-09 | NM-C10 -> NM-C14 | as recorded |
| 13 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z14, Carnosaur (spawn 14341, template 71)

Raw header: `Z14 – Carnosaur (Spawn 14341)`. Rows: 14 (PASS 10, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle weiterhin korrekt" | Model and idle still correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Kreatur läuft zum Spieler" | Creature runs to the player | NF-06 | NM-G02 (regression row) | as recorded |
| 3 | FAIL | "Drehbewegungen flüssig (Retest)" | Turning movements are smooth (Retest) | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 4 | PASS | "Kreatur bleibt vor dem Spieler stehen" | Creature stops in front of the player | NF-06 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Spieler steht nicht innerhalb des Körpers (Retest)" | Player does not stand inside the body (Retest) | NF-06 | NM-B03 -> NM-B04 | as recorded |
| 6 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | FAIL | "Eigene Angriffsanimation vorhanden (Retest)" | Own attack animation present (Retest) | NF-07 | NM-C01, NM-C03 -> NM-C14 | as recorded |
| 8 | PASS | "Keine unpassenden Schusswaffeneffekte" | No unsuitable firearm effects | NF-11 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 11 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11 -> NM-C14 | as recorded |
| 12 | PASS | "Todesanimation vorhanden (Retest)" | Death animation present (Retest) | NF-09 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z14, Rhinolion (spawn 14342, template 75)

Raw header: `Z14 – Rhinolion (Spawn 14342)`. Rows: 14 (PASS 9, FAIL 5, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle weiterhin korrekt" | Model and idle still correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Kreatur läuft zum Spieler" | Creature runs to the player | NF-06 | NM-G02 (regression row) | as recorded |
| 3 | FAIL | "Drehbewegungen flüssig (Retest)" | Turning movements are smooth (Retest) | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 4 | PASS | "Kreatur bleibt vor dem Spieler stehen" | Creature stops in front of the player | NF-06 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Spieler steht nicht innerhalb des Körpers (Retest)" | Player does not stand inside the body (Retest) | NF-06 | NM-B03 -> NM-B04 | as recorded |
| 6 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | FAIL | "Eigene Angriffsanimation vorhanden (Retest)" | Own attack animation present (Retest) | NF-07 | NM-C01, NM-C03 -> NM-C14 | as recorded |
| 8 | PASS | "Keine unpassenden Schusswaffeneffekte" | No unsuitable firearm effects | NF-11 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 11 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11 -> NM-C14 | as recorded |
| 12 | FAIL | "Todesanimation vorhanden (Retest)" | Death animation present (Retest) | NF-09 | NM-C10 -> NM-C14 | as recorded |
| 13 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z14, Lenny (spawn 14343, template 73)

Raw header: `Z14 – Lenny (Spawn 14343)`. Rows: 14 (PASS 10, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle weiterhin korrekt" | Model and idle still correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Kreatur läuft zum Spieler" | Creature runs to the player | NF-06 | NM-G02 (regression row) | as recorded |
| 3 | FAIL | "Drehbewegungen flüssig (Retest)" | Turning movements are smooth (Retest) | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 4 | PASS | "Kreatur bleibt vor dem Spieler stehen" | Creature stops in front of the player | NF-06 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Spieler steht nicht innerhalb des Körpers (Retest)" | Player does not stand inside the body (Retest) | NF-06 | NM-B03 -> NM-B04 | as recorded |
| 6 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | FAIL | "Eigene Angriffsanimation vorhanden (Retest)" | Own attack animation present (Retest) | NF-07 | NM-C01, NM-C03 -> NM-C14 | as recorded |
| 8 | PASS | "Keine unpassenden Schusswaffeneffekte" | No unsuitable firearm effects | NF-11 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 11 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11 -> NM-C14 | as recorded |
| 12 | PASS | "Todesanimation vorhanden (Retest)" | Death animation present (Retest) | NF-09 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z14, Twilla Tree (spawn 14344, template 80)

Raw header: `Z14 – Twilla Tree (Spawn 14344)`. Rows: 17 (PASS 10, FAIL 7, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Beide Körperhälften korrekt dargestellt" | Both body halves displayed correctly | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Fernkampfschaden auf Distanz" | Ranged damage at range | NF-14 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Fernkampfanimation der unteren Hälfte" | Ranged animation of the lower half | NF-07 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Fernkampfanimation der oberen Hälfte (Retest)" | Ranged animation of the upper half (Retest) | NF-19 | NM-D12 | as recorded |
| 5 | FAIL | "Fernkampfeffekt sichtbar" | Ranged effect visible | NF-11 | NM-D12 | as recorded |
| 6 | PASS | "Nahkampfschaden auf kurzer Distanz" | Melee damage at short range | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Nahkampfanimation der unteren Hälfte" | Melee animation of the lower half | NF-07 | NM-G02 (regression row) | as recorded |
| 8 | FAIL | "Nahkampfanimation der oberen Hälfte (Retest)" | Melee animation of the upper half (Retest) | NF-19 | NM-D12 | as recorded |
| 9 | PASS | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-D12 | uncertain |
| 10 | PASS | "Bleibt stationär" | Stays stationary | NF-14 | NM-G02 (regression row) | as recorded |
| 11 | FAIL | "Drehbewegungen flüssig (Retest)" | Turning movements are smooth (Retest) | NF-05 | NM-B01 -> NM-B02, NM-D12 | as recorded |
| 12 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 13 | PASS | "Untere Hälfte spielt Todesanimation" | Lower half plays its death animation | NF-09 | NM-G02 (regression row) | as recorded |
| 14 | FAIL | "Obere Hälfte spielt Todesanimation (Retest)" | Upper half plays its death animation (Retest) | NF-19 | NM-D12 | as recorded |
| 15 | FAIL | "Obere Hälfte bewegt sich 10 Sekunden nach dem Tod nicht mehr" | Upper half no longer moves 10 seconds after death | NF-19 | NM-D12 | as recorded |
| 16 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 17 | PASS | "Vollständiger Respawn nach 20 Sekunden" | Complete respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "ich denke die obere hälste macht neben der idle animation nicht  dreht sich immernoch"

Observation (English, ours): I think the upper half does nothing besides the idle animation; it still turns

### Z14, BattleWalker (spawn 14348, template 70)

Raw header: `Z14 – BattleWalker (Spawn 14348)`. Rows: 13 (PASS 9, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle korrekt" | Model and idle correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Zweiter unterscheidbarer Angriff vorhanden" | A second, distinguishable attack is present | NF-14 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Angriffsanimation vorhanden" | Attack animation present | NF-07 | NM-C02 -> NM-C13 | as recorded |
| 6 | FAIL | "Angriffseffekt sichtbar" | Attack effect visible | NF-11 | NM-C02 -> NM-C13 | as recorded |
| 7 | FAIL | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-C09 -> NM-C13 | as recorded |
| 8 | PASS | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-C02 -> NM-C13 | needs-retest |
| 9 | PASS | "Kampflog zeigt Angriffe" | Combat log shows the attacks | NF-12 | NM-D02 -> NM-D19 | uncertain |
| 10 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 11 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 12 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "name nicht richtigb dargestellt im combat log"

Observation (English, ours): name not displayed correctly in the combat log

### Z14, Ancient Drone (spawn 14349, template 81)

Raw header: `Z14 – Ancient Drone (Spawn 14349)`. Rows: 13 (PASS 8, FAIL 5, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Idle korrekt" | Model and idle correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Zweiter unterscheidbarer Angriff vorhanden" | A second, distinguishable attack is present | NF-14 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Angriffsanimation vorhanden" | Attack animation present | NF-07 | NM-C02 -> NM-D17 | as recorded |
| 6 | FAIL | "Angriffseffekt sichtbar" | Attack effect visible | NF-11 | NM-C02 -> NM-D17 | as recorded |
| 7 | FAIL | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-C09 -> NM-D17 | as recorded |
| 8 | PASS | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-C02 -> NM-D17 | needs-retest |
| 9 | PASS | "Kampflog zeigt Angriffe" | Combat log shows the attacks | NF-12 | NM-G02 (regression row) | as recorded |
| 10 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C05, NM-C11 | as recorded |
| 11 | FAIL | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-C10 -> NM-D17 | as recorded |
| 12 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z14, Peaceful Malfunctioning Drone (spawn 14347, template 69)

Raw header: `Z14 – Friedliche Malfunctioning Drone (Spawn 14347)`. Rows: 3 (PASS 3, FAIL 0, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Ursprüngliche Drone weiterhin vorhanden" | Original drone still present | NF-16 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Drone bleibt friedlich" | Drone stays peaceful | NF-16 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Drone greift nicht selbstständig an" | Drone does not attack on its own | NF-16 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -
