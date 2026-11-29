# PR 2100 UAT row map, part 3: Z12 reference, Horden and regression

Type: evidence interpretation (UAT row map). Audience: packet agents and the reviewer. Last updated: 2026-11-29. Part of [uat-row-reconciliation.md](uat-row-reconciliation.md).

Columns: **Raw** and **Original** are copied from the raw file without change. **English**, **Finding**, **Packet** and **Reading** are ours (interpretation). `A -> B` means "A investigates, B fixes". "NM-G02 (regression row)" means the row PASSed with no contrary comment; it is kept as a regression row in the next checklist only if a packet changes that system (handoff 18).

### Z12, NID Guard (spawn 14300, template 24)

Raw header: `Z12 – NID Guard (Spawn 14300)`. Rows: 12 (PASS 8, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Schussanimation zuverlässig" | Shot animation reliable | NF-07 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Mündungsfeuer und Projektil zuverlässig" | Muzzle flash and projectile reliable | NF-11 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Schussgeräusch zuverlässig" | Shot sound reliable | NF-10 | NM-C09 -> NM-D18 | as recorded |
| 5 | FAIL | "Einschlageffekt zuverlässig" | Impact effect reliable | NF-11 | NM-C11 -> NM-D18 | as recorded |
| 6 | FAIL | "Schuss, Sound, Effekt und Schaden synchron (Retest)" | Shot, sound, effect and damage synchronized (Retest) | NF-01 | NM-C09 -> NM-D18 | as recorded |
| 7 | PASS | "Bewegt sich flüssig zur Deckung" | Moves smoothly to cover | NF-14 | NM-B06 -> NM-B07 | uncertain |
| 8 | PASS | "Setzt Angriffe nach dem Deckungswechsel fort" | Continues attacking after changing cover | NF-14 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Keine auffällig langen Angriffspausen (Retest)" | No conspicuously long pauses between attacks (Retest) | NF-14 | NM-G02 (regression row) | as recorded |
| 10 | FAIL | "Trefferanimation zuverlässig" | Hit animation reliable | NF-08 | NM-C11 | as recorded |
| 11 | PASS | "Todesanimation zuverlässig" | Death animation reliable | NF-09 | NM-G02 (regression row) | as recorded |
| 12 | PASS | "Loot und Respawn funktionieren" | Loot and respawn work | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "nid solltre mehr abstand halten z.b. den hinteren dekcung wall nutzen,  sound kommt zu spät schuss effekt und schaden passen treffer effekter immernoch nicht zuverlässig,"

Observation (English, ours): the NID should keep more distance, e.g. use the rear cover wall; the sound comes too late; shot effect and damage match; hit effects still not reliable

### Z12, Prisoner Retrieval Unit (spawn 14301, template 4)

Raw header: `Z12 – Prisoner Retrieval Unit (Spawn 14301)`. Rows: 8 (PASS 5, FAIL 2, not tested 1).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Energiestrahl zuverlässig sichtbar" | Energy beam reliably visible | NF-11 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Strahl, Sound und Schaden synchron" | Beam, sound and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 5 | FAIL | "Eigene Körperanimation beim Angriff sichtbar (Retest)" | Own body animation visible when attacking (Retest) | NF-07 | NM-C02 -> NM-C13 | as recorded |
| 6 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11 | as recorded |
| 7 | PASS | "Name im Kampflog korrekt" | Name in the combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 8 | NOT TESTED | "Tod und Respawn funktionieren" | Death and respawn work | NF-15 | NM-G04; retest NM-G04 | not executed |

Observation (original, verbatim): "keine nahkampf animationen attakce läuft sieht man im log aber sonst nichts von der nahkampf attacke"

Observation (English, ours): no melee animations; the attack runs, you see it in the log, but nothing else of the melee attack

### Z12, ScavDog (spawn 14302, template 76)

Raw header: `Z12 – ScavDog (Spawn 14302)`. Rows: 9 (PASS 5, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | FAIL | "Beißanimation vorhanden (Retest)" | Bite animation present (Retest) | NF-07 | NM-C01, NM-C03 -> NM-C14 | as recorded |
| 2 | PASS | "Speicheleffekt vorhanden" | Saliva effect present | NF-11 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Eigenes Angriffsgeräusch vorhanden" | Own attack sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Biss, Sound und Schaden synchron (Retest)" | Bite, sound and damage synchronized (Retest) | NF-01 | NM-C01 -> NM-C14 | as recorded |
| 5 | FAIL | "Drehbewegung ohne abruptes Springen (Retest)" | Turns without abrupt snapping (Retest) | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 6 | PASS | "Keine falschen Schusswaffeneffekte" | No wrong firearm effects | NF-11 | NM-G02 (regression row) | as recorded |
| 7 | FAIL | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11 -> NM-C14 | as recorded |
| 8 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Respawn funktioniert" | Respawn works | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "name wird im log nicht angezeigt"

Observation (English, ours): the name is not shown in the log

### Z12, Praxis Jaffa Guard (spawn 14303, template 1380)

Raw header: `Z12 – Praxis Jaffa Guard (Spawn 14303)`. Rows: 14 (PASS 9, FAIL 5, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Rüstung korrekt" | Model and armour correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | FAIL | "Projektil verlässt sichtbar die Stabwaffe" | Projectile visibly leaves the staff weapon | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 3 | FAIL | "Projektil trifft den Spieler" | Projectile hits the player | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 4 | PASS | "Fernkampfanimation vorhanden" | Ranged animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Fernkampfgeräusch vorhanden" | Ranged sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 6 | FAIL | "Fernkampf und Schaden synchron (Retest)" | Ranged attack and damage synchronized (Retest) | NF-01 | NM-C08 -> NM-D10 | as recorded |
| 7 | PASS | "Nahkampfanimation vorhanden" | Melee animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 8 | PASS | "Nahkampfgeräusch vorhanden" | Melee sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Nahkampf und Schaden synchron" | Melee and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | FAIL | "Keine falschen Schusseffekte beim Nahkampfschlag" | No wrong shot effects on a melee strike | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 11 | FAIL | "Trefferanimation zuverlässig (Retest)" | Hit animation reliable (Retest) | NF-08 | NM-C11 | as recorded |
| 12 | PASS | "Todesanimation zuverlässig (Retest)" | Death animation reliable (Retest) | NF-09 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Name im Kampflog korrekt" | Name in the combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn funktioniert" | Respawn works | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z12, Praxis Jaffa Lieutenant (spawn 14304, template 1381)

Raw header: `Z12 – Praxis Jaffa Lieutenant (Spawn 14304)`. Rows: 14 (PASS 10, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell und Rüstung korrekt" | Model and armour correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | FAIL | "Projektil verlässt sichtbar die Stabwaffe" | Projectile visibly leaves the staff weapon | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 3 | FAIL | "Projektil trifft den Spieler" | Projectile hits the player | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 4 | PASS | "Fernkampfanimation vorhanden" | Ranged animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Fernkampfgeräusch vorhanden" | Ranged sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Fernkampf und Schaden synchron (Retest)" | Ranged attack and damage synchronized (Retest) | NF-01 | NM-C08 -> NM-D10 | needs-retest |
| 7 | PASS | "Nahkampfanimation vorhanden" | Melee animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 8 | PASS | "Nahkampfgeräusch vorhanden" | Melee sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Nahkampf und Schaden synchron" | Melee and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 10 | FAIL | "Keine falschen Schusseffekte beim Nahkampfschlag" | No wrong shot effects on a melee strike | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 11 | FAIL | "Trefferanimation zuverlässig (Retest)" | Hit animation reliable (Retest) | NF-08 | NM-C11 | as recorded |
| 12 | PASS | "Todesanimation zuverlässig (Retest)" | Death animation reliable (Retest) | NF-09 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Name im Kampflog korrekt" | Name in the combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Respawn funktioniert" | Respawn works | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -

### Z13, Horden (spawn 14321, template 72)

Raw header: `Z13 – Horden (Spawn 14321)`. Rows: 7 (PASS 5, FAIL 2, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell korrekt" | Model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Verfolgt den Spieler" | Pursues the player | NF-06 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Idle- und Bewegungsanimation vorhanden (Retest)" | Idle and movement animation present (Retest) | NF-07 | NM-D04 -> NM-D14 | as recorded |
| 5 | FAIL | "Angriffsanimation vorhanden (Retest)" | Attack animation present (Retest) | NF-07 | NM-D04 -> NM-D14 | as recorded |
| 6 | PASS | "Todeszustand funktioniert" | Death state works | NF-09 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Respawn nach 30 Sekunden" | Respawn after 30 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "da dergegner keine vollständigclient assetshat entfernen wir ihn ersmtal komplett"

Observation (English, ours): since this enemy has no complete client assets, we remove it completely for now

### General, General regression tests

Raw header: `Allgemein – Regressionstests`. Rows: 16 (PASS 14, FAIL 1, not tested 1).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Eigener Fernkampf funktioniert" | Own ranged combat works | NF-04 | NM-G02 (regression row) | as recorded |
| 2 | FAIL | "Eigener Nahkampf funktioniert" | Own melee works | NF-04 | NM-A03 -> NM-A11 | as recorded |
| 3 | PASS | "Eigene Angriffsanimationen funktionieren" | Own attack animations work | NF-04 | NM-A03 | uncertain |
| 4 | PASS | "Eigene Kampfgeräusche funktionieren" | Own combat sounds work | NF-04 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Normale Treffer werden korrekt angezeigt" | Normal hits are displayed correctly | NF-04 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Kritische Treffer werden korrekt angezeigt" | Critical hits are displayed correctly | NF-04 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Streifende Treffer werden korrekt angezeigt" | Glancing hits are displayed correctly | NF-04 | NM-G02 (regression row) | as recorded |
| 8 | PASS | "Kampflog funktioniert nach mehreren verschiedenen Gegnern" | Combat log works after several different enemies | NF-12 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Gegner beendet beim Weglaufen den Kampf" | Enemy ends combat when the player runs away | NF-21 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Gegner kehrt zu seinem Standort zurück" | Enemy returns to its position | NF-21 | NM-G02 (regression row) | as recorded |
| 11 | PASS | "Gegner greift danach erneut an" | Enemy attacks again afterwards | NF-21 | NM-G02 (regression row) | as recorded |
| 12 | PASS | "Ziel wird nach dem Tod des Gegners korrekt entfernt" | Target is cleared correctly after the enemy dies | NF-21 | NM-A04 (guard) | as recorded |
| 13 | PASS | "Friedliche NPCs bleiben friedlich" | Peaceful NPCs stay peaceful | NF-16 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Spielertod und Release funktionieren" | Player death and Release work | NF-21 | NM-A05 (guard) | as recorded |
| 15 | NT | "NPC wechselt korrekt zwischen zwei Spielern als Ziel" | NPC switches its target correctly between two players | NF-21 | NM-B08 | not executed |
| 16 | PASS | "Keine Abstürze, Freezes oder Verbindungsprobleme" | No crashes, freezes or connection problems | NF-21 | NM-G03 (guard) | as recorded |

Observation (original, verbatim): "generell läuft combat nocxh nicht flüssig gegner verhalten sich noch recht buggy und geh nochmal alle combat gegner test spawns durch und püasse sie beser der umgebung und deckung an z.b. das unas camp eignet suich gut für testrs oder die offene flächen oder die area links vom spawn erweitere deinen nächsten fix prompt nach unseren erkentnissen auch um einen generellen combat  npc pass also diesmal alle npcs durchgehen elche eine kampf rolle haben und generell alles weitere was damit zutun hat mach den neuen prompt narren sicher ich will das claude nochmal alles durchgeht cliejt und server seitig für jeden combat npc ich will das wir endlich animationenn korrekt haben alles synchron das es spass macht gegen gegner zu kämpfen und es alles füpr ein mmo passt"

Observation (English, ours): in general combat still does not run smoothly; enemies still behave quite buggy; go through all combat enemy test spawns again and adapt them better to the environment and cover, e.g. the Unas camp is well suited for tests, or the open areas, or the area left of the spawn; extend your next fix prompt with our findings into a general combat NPC pass, this time going through every NPC that has a combat role and everything else connected with it; make the new prompt foolproof; I want Claude to go through everything again, client and server side, for every combat NPC; I want us to finally have correct animations, everything synchronous, so that fighting enemies is fun and it all fits an MMO
