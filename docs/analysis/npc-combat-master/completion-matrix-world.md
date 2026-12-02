# NPC combat master: completion matrix, templates in `entity_templates.sql` and `entity_templates_dakara_e1.sql`

> Seed-derived inventory (CURRENT CIMMERIA IMPLEMENTATION, read from `db/resources/` at main 3f87b7e1f). Columns and the open fields: [completion-matrix.md](completion-matrix.md). Every column not shown here is UNRESOLVED until the packets in the last column (and the per-field packets of the legend) resolve it.

## Humans (armed and unarmed) (34)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 15 | Cellblock Guard (t6961) | human | H 10 | 1 | BS_HumanMale | WP_Pistol_1A | 1: 579 | 570 | - | - | 12:1, 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 24 | NID Guard (t7417) | human | H 10 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 12:12, 1300:3 | P8 F4 NT0 (s14300) | NM-E02, NM-C04 |
| 146 | NID Guard - Castle outside (t7417) | human | H 10 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:15 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 148 | NID Guard - Castle inside (t7417) | human | H 10 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:3 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 151 | Lucian - Blue Faction Scientist (t7912) | human | H 10 | 1 | BS_HumanMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 152 | Lucian - Slum Dweller (t7920) | human | H 10 | 1 | BS_HumanMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 169 | Castle_Romney (t6962) | human | H 10 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 170 | Castle_Muelbach (t6965) | human | H 10 | 1 | BS_HumanFemale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 171 | Castle_BravoOfficer (t6966) | human | H 10 | 1 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:3 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 174 | Castle_OpCoreSoldier (t7552) | human | F 1 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 175 | Castle_OpCoreSoldier_Wander (t7552) | human | F 1 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 178 | Castle_SgtStanton (t7036) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 181 | NID Guard - Castle inside L2 (t7417) | human | H 10 | 2 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:10 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 182 | NID Guard - Castle inside L3 (t7417) | human | H 10 | 3 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:13 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 183 | NID Guard - Castle inside L4 (t7417) | human | H 10 | 4 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:5 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 184 | NID Guard - Castle outside L2 (t7703) | human | H 10 | 2 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 185 | NID Guard - Castle outside L3 (t7703) | human | H 10 | 3 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:2 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 186 | NID Guard - Castle outside L4 (t7703) | human | H 10 | 4 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1, 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 187 | Castle_OpCoreSoldier_Standoff (t7552) | human | F 3 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:4 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 188 | Castle_SgtStanton_Standoff (t7036) | human | F 3 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 212 | Hansen (t7572) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 213 | Jacobs (t7575) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 214 | Blackstock (t7566) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 68:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 215 | Opheltes (t7068) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 68:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 216 | Lance Corporal Grogan (t25979) | human | F 1 | 36 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 217 | Dawson (t7570) | human | F 1 | 11 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 218 | NID Operative (t7581) | human | H 10 | 31 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 219 | Storage Lo'taur (t29463) | human | F 1 | 50 | BS_HumanFemale | WP_Pistol_1A | 1: 579 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 220 | Lethander's Contact (t8430) | human | F 1 | 50 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 222 | Lance Corporal Grogan (hostile) (t25979) | human | H 10 | 36 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 223 | Dawson (hostile) (t7570) | human | H 10 | 11 | BS_HumanMale | WP_SMG_1A | 3: 559 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 260 | Harset - Sgt. Kaerlia (PROVISIONAL) (t27315) | human | F 1 | 50 | BS_HumanFemale | - | 3: 559 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 419 | Castle_GuardPostSentry (t7552) | human | F 1 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |
| 425 | Castle_DefenseQ3_Giver (t7036) | human | F 3 | 4 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | 570 | - | - | 8:1 | NOT TESTED (NM-G04) | NM-E02, NM-C04 |

## Jaffa (78)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 34 | SGC Jaffa (t8168) | jaffa | H 10 | 1 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:2, 58:2 | P16 F5 NT0 (s14361) | NM-E03, NM-C04 |
| 35 | SGC Ba'al Jaffa (t8221) | jaffa | H 10 | 1 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:2, 58:11 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 82 | Bull Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:2 | P17 F1 NT0 (s14363) | NM-E03, NM-C04 |
| 83 | Asian Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 84 | Cat Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 85 | Cobra Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 86 | Croc Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 87 | Demon Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 88 | Dragon Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 89 | Eagle Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 90 | Falcon Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 91 | Horse Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 92 | Hyena Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | WP_HandToHand_1A | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 93 | Jackal Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 94 | Mayan Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 95 | Morrigan Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 96 | Naga Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 97 | Praxis Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 98 | Praxis Jaffa 2 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 99 | Ra Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 100 | Standard Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 101 | Savarog Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 102 | Tiki Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 105 | Unas_1 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 106 | Unas_2 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 107 | Unas_3 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 108 | Unas_4 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 109 | Unas_5 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 110 | Unas_6 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 111 | Viking Jaffa (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 112 | Asian Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 113 | Bull Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 114 | Cat Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 115 | Cobra Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 116 | Croc Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 117 | Demon Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 118 | Dragon Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 119 | Eagle Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 120 | Falcon Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 121 | Horse Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 122 | Hyena Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 123 | Jackal Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 124 | Mayan Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 125 | Morrigan Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 126 | Naga Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 127 | Praxis Jaffa 2 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 128 | Praxis Jaffa 1 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 129 | Standard Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 130 | Svarog Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 131 | Tiki Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 132 | Unas 1 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 133 | Unas 2 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 134 | Unas 3 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 135 | Unas 4 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 136 | Unas 5 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 137 | Unas 6 Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | no set: none | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 138 | Viking Jaffa Female (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 139 | Clothed Jaffa Female 1 (no text) | jaffa | H 10 | 1 | BS_JaffaFemale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 142 | Ra Jaffa 2 (no text) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 143 | Ra's Officer (t8920) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 144 | Ra's Jaffa (t7455) | jaffa | H 10 | 1 | BS_JaffaMale | - | 390: 733 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 159 | Praxis Jaffa Lieuternant (t8918) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 57:4, 8:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 160 | Praxis Jaffa Guard (t8917) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 57:8, 8:4 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 189 | Castle_PraxisJaffa_Standoff (t8917) | jaffa | F 3 | 4 | BS_JaffaMale | - | 4: 584, 710 | 570 | - | - | 8:3 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 200 | Mala'c (t7590) | jaffa | H 10 | 15 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 201 | Lo'rak (t8249) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 202 | Bra'hin (t8356) | jaffa | H 10 | 25 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 203 | Ra's Jaffa Infiltrator (t7455) | jaffa | H 10 | 24 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 204 | Ra's Former Jaffa (t7673) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 57:2 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 205 | Suspicious Jaffa (t8357) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 57:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 206 | Angry Jaffa (t8457) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 207 | Jaffa Volunteer (t8404) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 208 | Free Jaffa Attacker (t26723) | jaffa | H 10 | 38 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 209 | Anat's Royal Guard (t7562) | jaffa | F 1 | 32 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 68:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 221 | Petbe (hostile) (t7586) | jaffa | H 10 | 42 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 1300:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 440 | Dakara E1 - Loth'ta (t26721) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | 61:1 | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 442 | Dakara E1 - Jaffa Captain (t26722) | jaffa | F 1 | 50 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E03, NM-C04 |
| 444 | Dakara E1 - Free Jaffa Warrior (t26723) | jaffa | F 1 | 5 | BS_JaffaMale | WP_Staff_Plasma_4A | 4: 584, 710 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E03, NM-C04 |

## Goa'uld and lords (2)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 210 | Haughty Goa'uld (t8461) | goauld | F 1 | 50 | BS_GoauldMale | WP_Ribbon_Elec_1A | 4: 584, 710 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E04, NM-C04 |
| 211 | Ashrak Assassin (t7751) | goauld | H 10 | 43 | BS_GoauldMale | WP_Ribbon_Elec_1A | 4: 584, 710 | 570 | - | - | 1300:2 | P9 F11 NT0 (s14362) | NM-E04, NM-C04 |

## Mechanical (8)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Prisoner retrieval unit (t6968) | mech | H 10 | 1 | MOB_CA_DroneTank | - | 2: 221 | 570 | - | - | 12:1, 1300:2 | P5 F2 NT1 (s14301) | NM-E05, NM-C02 |
| 69 | Malfunctioning Drone (t7438) | mech | F 1 | 1 | MOB_Goauld_Drone | - | 373: 1216 | 570 | - | - | 1300:1 | P3 F0 NT0 (s14347) | NM-E05, NM-C02 |
| 70 | BattleWalker (no text) | mech | H 10 | 1 | MOB_BattleWalker | - | 375: 1216, 1186 | 570 | - | - | 1300:2 | P9 F4 NT0 (s14348) | NM-E05, NM-C02 |
| 77 | Straegis Beacon (t6979) | mech | H 10 | 1 | MOB_StraegisBeacon | - | 386: 3510 | 570 | - | - | 1300:2 | P12 F4 NT0 (s14346) | NM-E05, NM-C02 |
| 78 | Straegis Fighter (t8090) | mech | H 10 | 1 | MOB_StraegisFighter | - | 385: 221 | 570 | - | - | 1300:3 | P8 F7 NT0 (s14345) | NM-E05, NM-C02 |
| 79 | Straegis Titan (t7135) | mech | H 10 | 1 | MOB_StraegisTitan | - | 360: 3500, 3501, 3502, 3503 | 570 | - | 7.2 | 1300:2 | P0 F0 NT25 (s14320) | NM-E05, NM-C02 |
| 81 | Ancient Drone (t8128) | mech | H 10 | 1 | MOB_AncientDrone | - | 374: 1216, 1209 | 570 | - | - | 1300:2 | P8 F5 NT0 (s14349) | NM-E05, NM-C02 |
| 145 | Prisoner retrieval unit - Castle (t6968) | mech | H 10 | 1 | MOB_CA_DroneTank | - | 2: 221 | 570 | - | - | 1300:1, 8:8 | NOT TESTED (NM-G04) | NM-E05, NM-C02 |

## Organic creatures (7)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 71 | Carnosaur (t26846) | organic | H 10 | 1 | MOB_Carnosaur | - | 381: 983 | 570 | 1 | - | 1300:2 | P10 F4 NT0 (s14341) | NM-E05, NM-C03 |
| 72 | Horden (no text) | organic | H 10 | 1 | MOB_Horden | - | 361: 983 | 570 | - | - | no spawn | P5 F2 NT0 (s14321) | NM-E05, NM-C03 (14321, 13310 removed, D-NM12) |
| 73 | Lenny (t7485) | organic | H 10 | 1 | MOB_Lenny | - | 383: 1433 | 570 | 1 | - | 1300:2 | P10 F4 NT0 (s14343) | NM-E05, NM-C03 |
| 74 | AMBRat (t7940) | organic | H 10 | 1 | MOB_AMBRat | - | 380: 983 | 570 | - | - | 1300:2 | P10 F4 NT0 (s14340) | NM-E05, NM-C03 |
| 75 | Rhinolion (no text) | organic | H 10 | 1 | MOB_Rhinolion | - | 382: 1433 | 570 | 1 | - | 1300:2 | P9 F5 NT0 (s14342) | NM-E05, NM-C03 |
| 76 | ScavDog (no text) | organic | H 10 | 1 | MOB_ScavDog | - | 6: 1433 | 570 | 1 | - | 1300:2 | P5 F4 NT0 (s14302) | NM-E05, NM-C03 |
| 80 | Twilla Tree (t26844) | organic | H 10 | 1 | MOB_TwillaTree | - | 384: 1433, 1216 | 570 | 2 | - | 1300:2 | P10 F7 NT0 (s14344) | NM-E05, NM-C03 |

## Pets and companions (5)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | Col Marsh (pet) (t7569) | pet | F 3 | 30 | BS_HumanMale | WP_SMG_1A | 366: 559, 595 | - | - | - | 12:1, 68:1, 8:1 | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 350 | Summoned Straegis Fighter (t27377) | pet | F 1 | 1 | MOB_StraegisFighter | - | 350: 221, 1156 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 351 | Jaffa Soldier (t8087) | pet | F 1 | 1 | BS_JaffaMale | - | 351: 584, 710, 1652 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 352 | Jaffa Prime (t28892) | pet | F 1 | 1 | BS_JaffaMale | - | 352: 584, 710, 1654 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 353 | Lo'Taur Servant (t28891) | pet | F 1 | 1 | BS_GoauldMale | - | 353: 1653, 3326, 3327, 3328, 3329 | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |

## Children and training dummies (2)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 140 | NPC Child 1 (no text) | dummy | H 10 | 1 | NPC_Child | - | no set: none | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |
| 141 | NPC Child 2 (no text) | dummy | H 10 | 1 | NPC_Child | - | no set: none | 570 | - | - | no spawn | NOT TESTED (NM-G04) | NM-E06, NM-C04 |

## Objects (not combat; listed so nothing is omitted) (1)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | DHD (no text) | object | N - | - | GLB_Components | - | no set: none | - | - | - | 1300:1, 15:1, 18:1, 19:1, 23:1, 57:1, 61:1, 72:1, 73:1, 77:1 | NOT TESTED (NM-G04) | -, - |

## Turrets and deployables (1)

| Tid | Template name (name text) | Fam | Host fac | Lvl | Body | Weapon | Set: abilities | Ev | Pres | Reach m | Spawns world:n | UAT PR #2100 | Audit, bindings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 400 | Deployable: Microwave Emitter (no text) | deploy | F 1 | 1 | WP-Human.BS_DeployableLow | - | no set: none | - | - | - | none | NOT TESTED (NM-G04) | NM-E05, UNRESOLVED (NM-E05) |
