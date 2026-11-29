# PR 2100 UAT row map, part 1: Titan, Straegis and humanoid roster

Type: evidence interpretation (UAT row map). Audience: packet agents and the reviewer. Last updated: 2026-11-29. Part of [uat-row-reconciliation.md](uat-row-reconciliation.md).

Columns: **Raw** and **Original** are copied from the raw file without change. **English**, **Finding**, **Packet** and **Reading** are ours (interpretation). `A -> B` means "A investigates, B fixes". "NM-G02 (regression row)" means the row PASSed with no contrary comment; it is kept as a regression row in the next checklist only if a packet changes that system (handoff 18).

### Z13, Straegis Titan (spawn 14320, template 79)

Raw header: `Z13 – Straegis Titan (Spawn 14320)`. Rows: 25 (PASS 0, FAIL 0, not tested 25).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | NT | "Modell wird korrekt angezeigt" | Model is displayed correctly | NF-13 | NM-D06; retest NM-G04 | not executed |
| 2 | NT | "Porträt wird angezeigt" | Portrait is displayed | NF-02 | NM-A04, NM-A08 -> NM-A13 (Titan: NY-54a/b); retest NM-G04 | not executed |
| 3 | NT | "Health und Focus werden angezeigt" | Health and Focus are displayed | NF-02 | NM-A04, NM-A08 -> NM-A13 (Titan: NY-54a/b); retest NM-G04 | not executed |
| 4 | NT | "Titan greift auf Distanz mit Fernkampf an" | Titan attacks from range with ranged combat | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 5 | NT | "Titan bleibt während seiner Angriffspausen auf Distanz stehen" | Titan stays at range during its attack pauses | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 6 | NT | "Bei ungefähr 8 m verwendet er Fernkampf" | At about 8 m he uses ranged combat | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 7 | NT | "Bei ungefähr 7 m verwendet er Nahkampf" | At about 7 m he uses melee | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 8 | NT | "Nahkampf ist möglich, ohne in seinen Körper hineinzugehen" | Melee is possible without walking into his body | NF-06 | NM-B03 -> NM-B04; retest NM-G04 | not executed |
| 9 | NT | "Fernkampfschaden wird im Kampflog angezeigt" | Ranged damage is shown in the combat log | NF-12 | NM-D06; retest NM-G04 | not executed |
| 10 | NT | "Nahkampfschaden wird im Kampflog angezeigt" | Melee damage is shown in the combat log | NF-12 | NM-D06; retest NM-G04 | not executed |
| 11 | NT | "Fähigkeitsnamen werden im Kampflog angezeigt" | Ability names are shown in the combat log | NF-12 | NM-D06; retest NM-G04 | not executed |
| 12 | NT | "Unter 50 % Health verändert sich sein Kampfverhalten erkennbar" | Below 50 % Health his combat behaviour visibly changes | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 13 | NT | "Unter 50 % Health kommt ein zusätzlicher Explosionsangriff hinzu" | Below 50 % Health an additional explosion attack is added | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 14 | NT | "Explosionsangriff verursacht Schaden" | The explosion attack deals damage | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 15 | NT | "Idle-Animation vorhanden (Retest)" | Idle animation present (Retest) | NF-07 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 16 | NT | "Nahkampfanimation vorhanden (Retest)" | Melee animation present (Retest) | NF-07 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 17 | NT | "Fernkampfanimation vorhanden (Retest)" | Ranged animation present (Retest) | NF-07 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 18 | NT | "Energiestrahl trifft optisch den Spieler (Retest)" | Energy beam visibly hits the player (Retest) | NF-11 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 19 | NT | "Heart und Leuchteffekte vorhanden (Retest)" | Heart and glow effects present (Retest) | NF-17 | NM-D06 -> NM-D13; retest NM-G04 | not executed |
| 20 | NT | "Trefferanimation vorhanden (Retest)" | Hit animation present (Retest) | NF-08 | NM-C11; retest NM-G04 | not executed |
| 21 | NT | "Todesanimation vorhanden (Retest)" | Death animation present (Retest) | NF-09 | NM-C10; retest NM-G04 | not executed |
| 22 | NT | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-A05, NM-A09 -> NM-A12; retest NM-G04 | not executed |
| 23 | NT | "Theme Crystal als Loot vorhanden" | Theme Crystal present as loot | NF-15 | NM-D06; retest NM-G04 | not executed |
| 24 | NT | "Respawn nach 30 Sekunden" | Respawn after 30 seconds | NF-15 | NM-D06; retest NM-G04 | not executed |
| 25 | NT | "Kampflog funktioniert anschließend auch bei anderen Gegnern" | Combat log afterwards also works with other enemies | NF-12 | NM-D06; retest NM-G04 | not executed |

Observation (original, verbatim): "dieser gegner mussrichitg funktionieren mit animationen sounds etc"

Observation (English, ours): this enemy must work properly, with animations, sounds etc.

### Z14, Straegis Fighter (spawn 14345, template 78)

Raw header: `Z14 – Straegis Fighter (Spawn 14345)`. Rows: 15 (PASS 8, FAIL 7, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell korrekt" | Model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 3 | FAIL | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-A04, NM-A08 -> NM-A13 | as recorded |
| 4 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Energy Shock verursacht Schaden" | Energy Shock deals damage | NF-14 | NM-G02 (regression row) | as recorded |
| 6 | FAIL | "Angriffsanimation vorhanden" | Attack animation present | NF-07 | NM-C02 -> NM-D07 | as recorded |
| 7 | FAIL | "Energieeffekt sichtbar" | Energy effect visible | NF-11 | NM-C02 -> NM-D07 | as recorded |
| 8 | FAIL | "Energieeffekt trifft den Spieler" | Energy effect hits the player | NF-11 | NM-C02 -> NM-D07 | as recorded |
| 9 | FAIL | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-C09 -> NM-D07 | as recorded |
| 10 | FAIL | "Angriff, Effekt, Sound und Schaden synchron" | Attack, effect, sound and damage synchronized | NF-01 | NM-C02 -> NM-D07 | as recorded |
| 11 | PASS | "Kampflog zeigt Angreifer und Fähigkeit" | Combat log shows attacker and ability | NF-12 | NM-G02 (regression row) | as recorded |
| 12 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C05, NM-C11 | as recorded |
| 13 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 15 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "keine sounds keine kampf animationen"

Observation (English, ours): no sounds, no combat animations

### Z14, Straegis Beacon (spawn 14346, template 77)

Raw header: `Z14 – Straegis Beacon (Spawn 14346)`. Rows: 16 (PASS 12, FAIL 4, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Modell korrekt" | Model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | FAIL | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-A04, NM-A08 -> NM-A13 | as recorded |
| 3 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Beacon Pulse verursacht Schaden" | Beacon Pulse deals damage | NF-14 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Energiesäule bzw. Angriffseffekt erscheint am Spieler" | Energy column or attack effect appears on the player | NF-11 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Angriffe werden regelmäßig wiederholt" | Attacks are repeated regularly | NF-14 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Angriffsanimation vorhanden" | Attack animation present | NF-07 | NM-C02 -> NM-D08 | uncertain |
| 8 | FAIL | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-C09 -> NM-D08 | as recorded |
| 9 | PASS | "Angriffseffekt und Schaden synchron" | Attack effect and damage synchronized | NF-01 | NM-A05, NM-A09 -> NM-A12, NM-D08 | needs-retest |
| 10 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 11 | PASS | "Bleibt stationär" | Stays stationary | NF-14 | NM-G02 (regression row) | as recorded |
| 12 | PASS | "Leuchteffekt vorhanden" | Glow effect present | NF-11 | NM-G02 (regression row) | as recorded |
| 13 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 14 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-A05 -> NM-A12 | as recorded |
| 15 | FAIL | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-A05, NM-A09 -> NM-A12 | as recorded |
| 16 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "ei rot weier strahl ist auf mir und rote kreise spawnen wo ichinlanach dem irgendiwe eingefen nach todes mimation und der stral ging nicht weg bin mir nicht sicher ob es wirklich angriffs anmationen gibt sctreffer animatio es nicht gegnere generell sop buggy das er definitiv nicht als fertig gelten darf"

Observation (English, ours): a red-white beam is on me and red circles spawn where I [walk; garbled], somehow after the death animation, and the beam did not go away; I am not sure there really are attack animations; [hit animations: garbled, read as "there are none"]; the enemy is so buggy in general that it must definitely not count as finished

### Z14, Armed human (new) (spawn 14360, template 1395)

Raw header: `Z14 – Bewaffneter Mensch – NEU (Spawn 14360)`. Rows: 20 (PASS 18, FAIL 2, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "NPC vorhanden und Modell korrekt" | NPC present and model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "SMG wird korrekt angezeigt" | SMG is displayed correctly | NF-13 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Geh- und Laufanimationen funktionieren" | Walk and run animations work | NF-07 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Drehbewegungen flüssig" | Turning movements are smooth | NF-05 | NM-A02 -> NM-A10, NM-D09 | needs-retest |
| 8 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Schussanimation vorhanden" | Shot animation present | NF-07 | NM-A02 -> NM-D09 | intermittent |
| 10 | PASS | "Mündungsfeuer und Projektil sichtbar" | Muzzle flash and projectile visible | NF-11 | NM-A02 -> NM-D09 | as recorded |
| 11 | FAIL | "Schussgeräusch korrekt" | Shot sound correct | NF-10 | NM-C09 -> NM-D09 | as recorded |
| 12 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Nahkampfanimation mit der Waffe vorhanden" | Melee animation with the weapon present | NF-07 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Nahkampfgeräusch korrekt" | Melee sound correct | NF-10 | NM-G02 (regression row) | as recorded |
| 15 | FAIL | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-A02 -> NM-D09 | as recorded |
| 16 | PASS | "Kampflog korrekt" | Combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 17 | PASS | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 -> NM-D09 | intermittent |
| 18 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 19 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 20 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "Aud, Animation sowie schaden nicht synchrion, manchmal treffer animation manchgmal nicht kein korrektesanvieren bzw nicht immer gegner sollte erst schiessen wenn auf mich gerichtet soweit das möglich ist  wenn im nahkampf animation sound attacke korrekt aber manchmsaal wird noch geschossen ohne schuss animation aber mit effekten"

Observation (English, ours): audio, animation and damage not synchronous; sometimes a hit animation, sometimes not; no correct aiming, or not always; the enemy should only shoot once it is aimed at me, as far as possible; in melee, animation, sound and attack are correct, but sometimes it still shoots without a shot animation but with effects

### Z14, Jaffa with staff weapon (new) (spawn 14361, template 34)

Raw header: `Z14 – Jaffa mit Stabwaffe – NEU (Spawn 14361)`. Rows: 21 (PASS 16, FAIL 5, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "NPC vorhanden und Modell korrekt" | NPC present and model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Stabwaffe korrekt dargestellt" | Staff weapon displayed correctly | NF-13 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-A04, NM-A08 -> NM-A13 | as recorded |
| 5 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Geh- und Laufanimationen funktionieren" | Walk and run animations work | NF-07 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Drehbewegungen flüssig" | Turning movements are smooth | NF-05 | NM-G02 (regression row) | as recorded |
| 8 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Fernkampfanimation vorhanden" | Ranged animation present | NF-07 | NM-C08 -> NM-D10 | uncertain |
| 10 | FAIL | "Projektil kommt aus der Stabwaffe" | Projectile comes out of the staff weapon | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 11 | FAIL | "Projektil trifft den Spieler" | Projectile hits the player | NF-11 | NM-C08 -> NM-D10 | as recorded |
| 12 | PASS | "Fernkampfgeräusch korrekt" | Ranged sound correct | NF-10 | NM-C09 -> NM-D10 | as recorded |
| 13 | PASS | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Stabwaffen-Nahkampfanimation vorhanden" | Staff melee animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 15 | PASS | "Nahkampfgeräusch korrekt" | Melee sound correct | NF-10 | NM-G02 (regression row) | as recorded |
| 16 | FAIL | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-C08 -> NM-D10 | as recorded |
| 17 | PASS | "Kampflog korrekt" | Combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 18 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 19 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 20 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 21 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "animation sound on schaden nicht synchron, kein projektil zu sehen, treffe animationen  gar nicht vorhanden,"

Observation (English, ours): animation, sound and damage not synchronous; no projectile to be seen; hit animations not present at all

### Z14, Goa'uld Ashrak Assassin (new) (spawn 14362, template 211)

Raw header: `Z14 – Goa'uld Ashrak Assassin – NEU (Spawn 14362)`. Rows: 20 (PASS 9, FAIL 11, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | FAIL | "NPC vorhanden und Modell korrekt" | NPC present and model correct | NF-13 | NM-D01 -> NM-D15 | as recorded |
| 2 | PASS | "Ribbon Device korrekt dargestellt" | Ribbon Device displayed correctly | NF-13 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 4 | FAIL | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-A04, NM-A08 -> NM-A13 | as recorded |
| 5 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Geh- und Laufanimationen funktionieren" | Walk and run animations work | NF-07 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Drehbewegungen flüssig" | Turning movements are smooth | NF-05 | NM-G02 (regression row) | as recorded |
| 8 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 9 | PASS | "Fernkampfanimation passt zum Ribbon Device" | Ranged animation fits the Ribbon Device | NF-20 | NM-D01 -> NM-D15 | uncertain |
| 10 | FAIL | "Fernkampfeffekt passt zum Ribbon Device" | Ranged effect fits the Ribbon Device | NF-20 | NM-D01 -> NM-D15 | as recorded |
| 11 | FAIL | "Fernkampfgeräusch vorhanden" | Ranged sound present | NF-10 | NM-D01 -> NM-D15 | as recorded |
| 12 | FAIL | "Nahkampfschaden vorhanden" | Melee damage present | NF-14 | NM-D01, NM-D11 | as recorded |
| 13 | FAIL | "Nahkampfanimation passt zur ausgerüsteten Waffe" | Melee animation fits the equipped weapon | NF-20 | NM-D01 -> NM-D15 | as recorded |
| 14 | FAIL | "Nahkampfgeräusch vorhanden" | Melee sound present | NF-10 | NM-D01 -> NM-D15 | as recorded |
| 15 | FAIL | "Keine unpassenden Stabwaffenanimationen" | No unsuitable staff-weapon animations | NF-20 | NM-D01 -> NM-D15 | as recorded |
| 16 | FAIL | "Angriffe und Schaden synchron" | Attacks and damage synchronized | NF-01 | NM-A02 -> NM-A10 | as recorded |
| 17 | FAIL | "Kampflog korrekt" | Combat log correct | NF-12 | NM-D01 -> NM-D15 | as recorded |
| 18 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 19 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-D11 | needs-retest |
| 20 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-D11 | needs-retest |

Observation (original, verbatim): "nackt mit hand device, hält seine hand raus wenn das die animation sein soll aber sonst nichts keine effekte keine meelee und combat log sagt ashrak gfreift mit stab an wen getroffen geht er in tpose hat sovie healrth das ich ihn nicht töten kann"

Observation (English, ours): naked with the hand device; holds his hand out, if that is supposed to be the animation, but otherwise nothing: no effects, no melee, and the combat log says Ashrak attacks with a staff; when hit he goes into a T-pose; has so much health that I cannot kill him

### Z14, Unarmed Bull Jaffa (new) (spawn 14363, template 82)

Raw header: `Z14 – Unbewaffneter Bull Jaffa – NEU (Spawn 14363)`. Rows: 18 (PASS 17, FAIL 1, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "NPC vorhanden und Modell korrekt" | NPC present and model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Keine Waffe ausgerüstet" | No weapon equipped | NF-13 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-A04, NM-A08 -> NM-A13 | intermittent |
| 5 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 6 | PASS | "Läuft zum Spieler" | Runs to the player | NF-06 | NM-G02 (regression row) | as recorded |
| 7 | PASS | "Drehbewegungen flüssig" | Turning movements are smooth | NF-05 | NM-G02 (regression row) | as recorded |
| 8 | FAIL | "Bleibt in sinnvoller Nahkampfentfernung stehen" | Stops at a sensible melee distance | NF-06 | NM-B05 -> NM-B04 | as recorded |
| 9 | PASS | "Faustangriffe verursachen Schaden" | Fist attacks deal damage | NF-14 | NM-G02 (regression row) | as recorded |
| 10 | PASS | "Faustkampfanimation vorhanden" | Fist-fighting animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 11 | PASS | "Faustkampfgeräusch vorhanden" | Fist-fighting sound present | NF-10 | NM-G02 (regression row) | as recorded |
| 12 | PASS | "Keine Schusswaffenanimationen oder Schusseffekte" | No firearm animations or shot effects | NF-11 | NM-G02 (regression row) | as recorded |
| 13 | PASS | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-G02 (regression row) | as recorded |
| 14 | PASS | "Kampflog zeigt den Angriff" | Combat log shows the attack | NF-12 | NM-G02 (regression row) | as recorded |
| 15 | PASS | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | intermittent |
| 16 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 17 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 18 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "da stimmt genberell was mit portrait health focus ui nicht manchmal zeigt es an manchmal nicht guck da mal generell nach evtl ein client fix, treffer animation auch nicht bei jedem treffer"

Observation (English, ours): something is wrong with the portrait / health / focus UI in general: sometimes it shows, sometimes not; look into it in general, possibly a client fix; the hit animation is also not on every hit

### Z14, Hostile Malfunctioning Drone (new) (spawn 14364, template 1396)

Raw header: `Z14 – Feindliche Malfunctioning Drone – NEU (Spawn 14364)`. Rows: 17 (PASS 10, FAIL 7, not tested 0).

| # | Raw | Original (German, verbatim) | English (ours) | Finding | Packet | Reading |
|---|---|---|---|---|---|---|
| 1 | PASS | "Neue Drone vorhanden und Modell korrekt" | New drone present and model correct | NF-13 | NM-G02 (regression row) | as recorded |
| 2 | PASS | "Idle-Animation vorhanden" | Idle animation present | NF-07 | NM-G02 (regression row) | as recorded |
| 3 | PASS | "Porträt, Health und Focus sichtbar" | Portrait, Health and Focus visible | NF-02 | NM-G02 (regression row) | as recorded |
| 4 | PASS | "Greift selbstständig an" | Attacks on its own | NF-14 | NM-G02 (regression row) | as recorded |
| 5 | PASS | "Bewegungsanimation funktioniert" | Movement animation works | NF-07 | NM-G02 (regression row) | as recorded |
| 6 | FAIL | "Drehbewegungen flüssig" | Turning movements are smooth | NF-05 | NM-B01 -> NM-B02 | as recorded |
| 7 | PASS | "Fernkampfschaden vorhanden" | Ranged damage present | NF-14 | NM-G02 (regression row) | as recorded |
| 8 | FAIL | "Fernkampfanimation vorhanden" | Ranged animation present | NF-07 | NM-C02 -> NM-C13 | as recorded |
| 9 | FAIL | "Angriffseffekt sichtbar" | Attack effect visible | NF-11 | NM-C02 -> NM-C13 | as recorded |
| 10 | FAIL | "Angriffseffekt trifft den Spieler" | Attack effect hits the player | NF-11 | NM-C02 -> NM-C13 | as recorded |
| 11 | FAIL | "Angriffsgeräusch vorhanden" | Attack sound present | NF-10 | NM-C09 -> NM-C13 | as recorded |
| 12 | FAIL | "Angriff und Schaden synchron" | Attack and damage synchronized | NF-01 | NM-C02 -> NM-C13 | as recorded |
| 13 | PASS | "Kampflog korrekt" | Combat log correct | NF-12 | NM-G02 (regression row) | as recorded |
| 14 | FAIL | "Trefferanimation vorhanden" | Hit animation present | NF-08 | NM-C11 | as recorded |
| 15 | PASS | "Todesanimation vorhanden" | Death animation present | NF-09 | NM-G02 (regression row) | as recorded |
| 16 | PASS | "Nach dem Tod keine weiteren Angriffe" | No further attacks after death | NF-03 | NM-G02 (regression row) | as recorded |
| 17 | PASS | "Respawn nach 20 Sekunden" | Respawn after 20 seconds | NF-15 | NM-G02 (regression row) | as recorded |

Observation (original, verbatim): "-"

Observation (English, ours): -
