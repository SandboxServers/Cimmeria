# NPC combat master: roster owner register (audit rows)

> Type: reference. Audience: engineers and the wave E audit agents (NM-E02..E06), plus the NM-E10 coverage check. Last updated: 2026-11-30. Packet: NM-E09 (contract C13 in [work-packets.md](../work-packets.md)). Companions: [roster-owners-excluded.md](roster-owners-excluded.md), [work-packets-e3.md](../work-packets-e3.md), [completion-matrix.md](../completion-matrix.md), [README.md](../README.md).

## Rules

- **The register wins over an audit packet's template list.** An NM-E02..E06 agent audits exactly the templates this register gives it, each under a heading `### <tid> <name>`. Where a packet's list disagrees, the register is right (contract C13).
- One row per template id in `db/resources/Entities/Seed/entity_templates*.sql`, split across `roster-owners.md` (disposition `audit`) and `roster-owners-excluded.md` (every other disposition). NM-E10 reads `registry/roster-owners*.md`.
- Row format: `| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |`, the id first and bare.
- Evidence for every row is CURRENT CIMMERIA IMPLEMENTATION (read from the seeds), status `TEST ONLY / NOT TESTED LIVE`. Rows marked STRONGLY INFERRED name the part that is inferred.

### Owner map (by category)

| Category | Owner |
|---|---|
| hostile humanoids, armed and unarmed humans, Asgard | NM-E02 |
| Jaffa | NM-E03 |
| Goa'uld | NM-E04 |
| organic creatures, mechanical, bosses, stationary, turrets and deployables | NM-E05 |
| companions and pets, summoned, friendly assisters, passive variants | NM-E06 |
| not an NPC | `-` (disposition `not-npc` only) |

The category comes from the template's body family (`body_set` prefix: `BS_Human*`, `BS_Jaffa*`, `BS_Goauld*`, Asgard bodies, `NPC_Child*`, `MOB_*`) and, for rows already in the completion matrix, from the matrix section. A human body with faction 10 and an ability set is `hostile humanoids`; the owner is NM-E02 either way. Fixed owners from the review: 151, 152, 1341, 1429 and 1430 are NM-E02; every other set-390 template is on a Jaffa body and is NM-E03.

### Dispositions

- `audit`: the owner audits it. A template is `audit` when it carries an `ability_set_id`, has the hostile faction 10 (except the six `incomplete-assignment` rows named under `preserve-passive`), is a pet or deployable summon (`pet_summons.sql`, `deployables.sql`), or is a matrix row that is not passive.
- `preserve-passive`: no ability set, no hostile faction, with one exception: templates 140, 141 and 1310 to 1313 have faction 10 and no ability set. They stay `preserve-passive` and carry the sub-disposition `incomplete-assignment` (see Passive sub-dispositions) until NM-E07 proposes and NM-E08 fixes an assignment; the owner audits only that it stays passive. This holds the friendly (faction 1), neutral (7), friendly (9) and non-fighting faction 3 templates and the matrix's children and training dummies.
- `removed (D-NM12)`: the Horden templates 72 and 1558.
- `not-npc`: no combat body (terminals, crates, corpses, tent flaps, test-avatar placeholders).

Faction 3 does not fight players ([README.md](../README.md) F9: "faction 3, which players do not fight"), so the faction-3 Goa'uld-body prisoner 17 is `preserve-passive`. A template that only appears in `spawnlist` or a scripted `spawn_entity` step, with no set and no hostile faction, cannot fight and stays `preserve-passive`; it is still tagged so its owner sees it.

### Passive sub-dispositions (NM-E17)

Every `preserve-passive` row in [roster-owners-excluded.md](roster-owners-excluded.md) carries two extra cells after Evidence: `Sub-disposition` and `Sub-disposition evidence` (the latter is one line; rows with another disposition carry `-` in both). "No ability set and no hostile faction" proves a template passive today, not passive in the original game. The sub-disposition says what is known about the original.

| Sub-disposition | Means | Audit |
|---|---|---|
| `passive-verified-original` | ORIGINAL CLIENT VERIFIED or EARLIEST LEGACY DATA ties this template to a non-combat role (vendor, quest giver, ambient) | none |
| `passive-current-unknown` | Passive today; the original role is unknown. The default when no evidence is found | NM-E07 revalidates |
| `incomplete-assignment` | Combat body, hostile context or legacy data, but no ability set | NM-E07 proposes, NM-E08 fixes |
| `script-controlled` | A mission or encounter script drives its combat | owner packet named |
| `summoned-friendly` | A summon, pet or friendly combat participant | NM-E06 |
| `test-only-passive` | An explicit test variant (`test-variant-of` tag) | NM-E06 |

Assignment rules, applied in this order; a row takes the first that holds, and where nothing holds it is `passive-current-unknown`.

1. `test-only-passive`: the row carries a `test-variant-of` tag. A name such as "DO NOT USE" is not enough.
2. `summoned-friendly`: the row carries a `summoned-by` tag, or `pet_summons.sql` or `deployables.sql` binds the template.
3. `script-controlled`: a `Content/Seed` chain action that drives combat (`set_aggression`, `generate_threat`, `launch_ability`, `qr_combat_damage`) targets the template's spawn tag or id. Spawning, despawning, `set_interaction_type` and `set_follow_target` are not combat.
4. `incomplete-assignment`: no ability set, and the template has the hostile faction 10 or a spawn with `aggression_override`.
5. `passive-verified-original`: needs evidence of the original pairing of this template to its role. A client text proves the text; pairing it with a template is at best STRONGLY INFERRED, because the original server database is lost and `db/resources` is a reconstruction ([npc-name-ids.md](../../../reverse-engineering/findings/npc-name-ids.md)). A role read from the seed (interaction bits, buy list, trainer list, speaker, spawn context) is CURRENT CIMMERIA IMPLEMENTATION. Neither qualifies. NM-E17 found no row that meets this rule, so the count is 0; NM-E07 may promote a row when it finds original evidence of the pairing.
6. `passive-current-unknown`: everything else.

Evidence notes: a note starting `seed:` is CURRENT CIMMERIA IMPLEMENTATION read from the seeds. A client moniker named in a note is ORIGINAL CLIENT VERIFIED as text only, and its pairing is STRONGLY INFERRED. An unplaced row is a template with no `spawnlist` row; it is not evidence of its original role.

**The coverage check proves an owner and a disposition per template, not that the disposition is right.** `tools/npc-roster/coverage_check.py` confirms each template has exactly one owner and one disposition, and (after NM-E18) that each `preserve-passive` row names one of the six sub-dispositions. It cannot tell whether `passive-current-unknown` is correct for a template the original game made hostile. Rows `passive-current-unknown` and `incomplete-assignment` are the audit queue of NM-E07.

Counts: `passive-current-unknown` 235, `incomplete-assignment` 6 (templates 140, 141, 1310 to 1313), every other sub-disposition 0. The table at the end of this file counts dispositions, not sub-dispositions.

### Tags

`set-<id>` (the ability set), `scripted-spawn` (a `spawn_entity` step under `db/resources/Content/Seed/`: 34, 47, 443), `summoned-by <ability id>` (350-353 by `pet_summons.sql`, 400 by `deployables.sql`), `test-variant-of <tid>` (1380 of 160, 1381 of 159: D-NC3 clones), `added-E09` (not in the completion matrix before this packet). The `encounter` and `mission` tags are unused: no seed field says a template is encounter- or mission-specific, and E09 does not guess.

## Counts

Per owner and disposition:

| Owner | audit | preserve-passive | removed (D-NM12) | not-npc | Total |
|---|---|---|---|---|---|
| NM-E02 | 56 | 143 | 0 | 0 | 199 |
| NM-E03 | 142 | 46 | 0 | 0 | 188 |
| NM-E04 | 6 | 37 | 0 | 0 | 43 |
| NM-E05 | 32 | 1 | 2 | 0 | 35 |
| NM-E06 | 5 | 14 | 0 | 0 | 19 |
| - | 0 | 0 | 0 | 88 | 88 |
| Total | 241 | 241 | 2 | 88 | 572 |

Per seed file (the row count equals the number of VALUES rows; the Tollana file has one INSERT with two rows):

| Seed file | Rows | INSERT statements |
|---|---|---|
| entity_templates.sql | 244 | 244 |
| entity_templates_beta_e1.sql | 22 | 22 |
| entity_templates_beta_e1_life.sql | 2 | 2 |
| entity_templates_dakara_e1.sql | 24 | 24 |
| entity_templates_debug_area_armory.sql | 7 | 7 |
| entity_templates_debug_area_combat.sql | 8 | 8 |
| entity_templates_debug_area_lineup.sql | 167 | 167 |
| entity_templates_debug_area_lords.sql | 7 | 7 |
| entity_templates_debug_area_minigames.sql | 6 | 6 |
| entity_templates_debug_area_npcs.sql | 8 | 8 |
| entity_templates_debug_area_plaza.sql | 8 | 8 |
| entity_templates_debug_area_reference.sql | 4 | 4 |
| entity_templates_debug_area_roster.sql | 2 | 2 |
| entity_templates_sgc_w1_union.sql | 3 | 3 |
| entity_templates_tollana.sql | 2 | 1 |
| entity_templates_union_omega.sql | 58 | 58 |
| Total | 572 | 571 |

## Where the register overrides an audit packet's list

- NM-E05 names `1331-1343 except 1341`. Owners by the register: 1331 NM-E02, 1332 NM-E02, 1333 NM-E03, 1340 NM-E03, 1341 NM-E02, 1342 NM-E03, 1343 NM-E03. Only the human and Jaffa rows that fight are `audit`.
- NM-E06 names the lineup `1410-1570 except 1429 and 1430`. By the register those 159 ids split as NM-E02 audit 10, NM-E02 preserve-passive 33, NM-E03 audit 54, NM-E03 preserve-passive 20, NM-E04 audit 3, NM-E04 preserve-passive 17, NM-E05 audit 16, NM-E05 removed (D-NM12) 1, NM-E06 preserve-passive 5. The set-390 Jaffa lineup templates (1455-1524) are NM-E03's by the fixed-owner rule; the lineup humans, Goa'uld and Asgard follow their body family.
- The matrix gave the DHD (template 1) to NM-E06. The register marks it `not-npc`.
- Template 400 (the Microwave Emitter deployable) had no matrix row. It is `audit` for NM-E05 and now has one (see [completion-matrix-world.md](../completion-matrix-world.md)).

Reconciled sources: the completion matrix (247 rows), [placeholder-inventory.md](../../npc-combat-reference/placeholder-inventory.md) (its tables list 506 template ids; its summary counts 566 templates, 506 with a NULL set at NC-15), [roster-followup.md](../../npc-combat-reference/roster-followup.md) and [evidence-registry.md](../../npc-combat-reference/evidence-registry.md). Seeds hold 570 templates (569 INSERT statements; the Tollana INSERT carries two rows); the 4 beyond the inventory's 566 were added after NC-15. Templates 420 and 421 are two: each has a NULL set and no inventory row. The other two are UNRESOLVED, see the NM-E09 report.

## Rows with disposition `audit`

| Tid | Name | Seed file | Category | Owner | Disposition | Tags | Evidence |
|---|---|---|---|---|---|---|---|
| 4 | Prisoner retrieval unit | entity_templates.sql | mechanical | NM-E05 | audit | set-2 | CURRENT CIMMERIA IMPLEMENTATION |
| 10 | Col Marsh (pet) | entity_templates.sql | companions and pets | NM-E06 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 15 | Cellblock Guard | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 24 | NID Guard | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 34 | SGC Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-4, scripted-spawn | CURRENT CIMMERIA IMPLEMENTATION |
| 35 | SGC Ba'al Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 69 | Malfunctioning Drone | entity_templates.sql | mechanical | NM-E05 | audit | set-373 | CURRENT CIMMERIA IMPLEMENTATION |
| 70 | BattleWalker | entity_templates.sql | mechanical | NM-E05 | audit | set-375 | CURRENT CIMMERIA IMPLEMENTATION |
| 71 | Carnosaur | entity_templates.sql | organic creatures | NM-E05 | audit | set-381 | CURRENT CIMMERIA IMPLEMENTATION |
| 73 | Lenny | entity_templates.sql | organic creatures | NM-E05 | audit | set-383 | CURRENT CIMMERIA IMPLEMENTATION |
| 74 | AMBRat | entity_templates.sql | organic creatures | NM-E05 | audit | set-380 | CURRENT CIMMERIA IMPLEMENTATION |
| 75 | Rhinolion | entity_templates.sql | organic creatures | NM-E05 | audit | set-382 | CURRENT CIMMERIA IMPLEMENTATION |
| 76 | ScavDog | entity_templates.sql | organic creatures | NM-E05 | audit | set-6 | CURRENT CIMMERIA IMPLEMENTATION |
| 77 | Straegis Beacon | entity_templates.sql | mechanical | NM-E05 | audit | set-386 | CURRENT CIMMERIA IMPLEMENTATION |
| 78 | Straegis Fighter | entity_templates.sql | mechanical | NM-E05 | audit | set-385 | CURRENT CIMMERIA IMPLEMENTATION |
| 79 | Straegis Titan | entity_templates.sql | mechanical | NM-E05 | audit | set-360 | CURRENT CIMMERIA IMPLEMENTATION |
| 80 | Twilla Tree | entity_templates.sql | organic creatures | NM-E05 | audit | set-384 | CURRENT CIMMERIA IMPLEMENTATION |
| 81 | Ancient Drone | entity_templates.sql | mechanical | NM-E05 | audit | set-374 | CURRENT CIMMERIA IMPLEMENTATION |
| 82 | Bull Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 83 | Asian Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 84 | Cat Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 85 | Cobra Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 86 | Croc Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 87 | Demon Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 88 | Dragon Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 89 | Eagle Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 90 | Falcon Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 91 | Horse Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 92 | Hyena Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 93 | Jackal Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 94 | Mayan Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 95 | Morrigan Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 96 | Naga Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 97 | Praxis Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 98 | Praxis Jaffa 2 | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 99 | Ra Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 100 | Standard Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 101 | Savarog Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 102 | Tiki Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 105 | Unas_1 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 106 | Unas_2 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 107 | Unas_3 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 108 | Unas_4 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 109 | Unas_5 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 110 | Unas_6 | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 111 | Viking Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 112 | Asian Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 113 | Bull Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 114 | Cat Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 115 | Cobra Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 116 | Croc Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 117 | Demon Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 118 | Dragon Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 119 | Eagle Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 120 | Falcon Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 121 | Horse Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 122 | Hyena Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 123 | Jackal Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 124 | Mayan Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 125 | Morrigan Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 126 | Naga Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 127 | Praxis Jaffa 2 Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 128 | Praxis Jaffa 1 Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 129 | Standard Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 130 | Svarog Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 131 | Tiki Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 132 | Unas 1 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 133 | Unas 2 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 134 | Unas 3 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 135 | Unas 4 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 136 | Unas 5 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 137 | Unas 6 Female | entity_templates.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 138 | Viking Jaffa Female | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 139 | Clothed Jaffa Female 1 | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 142 | Ra Jaffa 2 | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 143 | Ra's Officer | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 144 | Ra's Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 145 | Prisoner retrieval unit - Castle | entity_templates.sql | mechanical | NM-E05 | audit | set-2 | CURRENT CIMMERIA IMPLEMENTATION |
| 146 | NID Guard - Castle outside | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 148 | NID Guard - Castle inside | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 151 | Lucian - Blue Faction Scientist | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 152 | Lucian - Slum Dweller | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 159 | Praxis Jaffa Lieuternant | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 160 | Praxis Jaffa Guard | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 169 | Castle_Romney | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 170 | Castle_Muelbach | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 171 | Castle_BravoOfficer | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 174 | Castle_OpCoreSoldier | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 175 | Castle_OpCoreSoldier_Wander | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 178 | Castle_SgtStanton | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 181 | NID Guard - Castle inside L2 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 182 | NID Guard - Castle inside L3 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 183 | NID Guard - Castle inside L4 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 184 | NID Guard - Castle outside L2 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 185 | NID Guard - Castle outside L3 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 186 | NID Guard - Castle outside L4 | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 187 | Castle_OpCoreSoldier_Standoff | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 188 | Castle_SgtStanton_Standoff | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 189 | Castle_PraxisJaffa_Standoff | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 200 | Mala'c | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 201 | Lo'rak | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 202 | Bra'hin | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 203 | Ra's Jaffa Infiltrator | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 204 | Ra's Former Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 205 | Suspicious Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 206 | Angry Jaffa | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 207 | Jaffa Volunteer | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 208 | Free Jaffa Attacker | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 209 | Anat's Royal Guard | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 210 | Haughty Goa'uld | entity_templates.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 211 | Ashrak Assassin | entity_templates.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 212 | Hansen | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 213 | Jacobs | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 214 | Blackstock | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 215 | Opheltes | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 216 | Lance Corporal Grogan | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 217 | Dawson | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 218 | NID Operative | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 219 | Storage Lo'taur | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 220 | Lethander's Contact | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 221 | Petbe (hostile) | entity_templates.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 222 | Lance Corporal Grogan (hostile) | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 223 | Dawson (hostile) | entity_templates.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 260 | Harset - Sgt. Kaerlia (PROVISIONAL) | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 350 | Summoned Straegis Fighter | entity_templates.sql | companions and pets | NM-E06 | audit | set-350, summoned-by 2826 | CURRENT CIMMERIA IMPLEMENTATION |
| 351 | Jaffa Soldier | entity_templates.sql | companions and pets | NM-E06 | audit | set-351, summoned-by 1643 | CURRENT CIMMERIA IMPLEMENTATION |
| 352 | Jaffa Prime | entity_templates.sql | companions and pets | NM-E06 | audit | set-352, summoned-by 1645 | CURRENT CIMMERIA IMPLEMENTATION |
| 353 | Lo'Taur Servant | entity_templates.sql | companions and pets | NM-E06 | audit | set-353, summoned-by 1644 | CURRENT CIMMERIA IMPLEMENTATION |
| 400 | Deployable: Microwave Emitter | entity_templates.sql | turrets and deployables | NM-E05 | audit | added-E09, summoned-by 1012 | CURRENT CIMMERIA IMPLEMENTATION |
| 419 | Castle_GuardPostSentry | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 425 | Castle_DefenseQ3_Giver | entity_templates.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 440 | Dakara E1 - Loth'ta | entity_templates_dakara_e1.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 442 | Dakara E1 - Jaffa Captain | entity_templates_dakara_e1.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 444 | Dakara E1 - Free Jaffa Warrior | entity_templates_dakara_e1.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1331 | DebugArea - Friendly (faction 9 Friendly_Ambient) | entity_templates_debug_area_npcs.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1333 | DebugArea - Neutral Jaffa (faction 10, spawn pinned NEUTRAL) | entity_templates_debug_area_npcs.sql | Jaffa | NM-E03 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 1340 | DebugArea - Patroller | entity_templates_debug_area_npcs.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1341 | DebugArea - Wanderer | entity_templates_debug_area_npcs.sql | hostile humanoids | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1342 | DebugArea - Leash test | entity_templates_debug_area_npcs.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1343 | DebugArea - Assist trio | entity_templates_debug_area_npcs.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1370 | DebugArea Arena Op-CORE Soldier | entity_templates_debug_area_combat.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1371 | DebugArea Arena Praxis Jaffa | entity_templates_debug_area_combat.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1372 | DebugArea Arena NID Guard | entity_templates_debug_area_combat.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1373 | DebugArea Arena Green Sniper | entity_templates_debug_area_combat.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1374 | DebugArea Arena Yellow Faction | entity_templates_debug_area_combat.sql | armed and unarmed humans | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 1375 | DebugArea Cover Rifleman | entity_templates_debug_area_combat.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1376 | DebugArea Death Test NID Operative | entity_templates_debug_area_combat.sql | hostile humanoids | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1377 | DebugArea Respawn Timer Target | entity_templates_debug_area_combat.sql | hostile humanoids | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 1380 | DebugArea Ref Praxis Jaffa Guard | entity_templates_debug_area_reference.sql | Jaffa | NM-E03 | audit | set-4, test-variant-of 160 | CURRENT CIMMERIA IMPLEMENTATION |
| 1381 | DebugArea Ref Praxis Jaffa Lieutenant | entity_templates_debug_area_reference.sql | Jaffa | NM-E03 | audit | set-4, test-variant-of 159 | CURRENT CIMMERIA IMPLEMENTATION |
| 1382 | DebugArea J3 TEST Staff Jaffa Female | entity_templates_debug_area_reference.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1383 | DebugArea J3 TEST Staff Jaffa Cover | entity_templates_debug_area_reference.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1395 | Debug Area - NR Firearm Human | entity_templates_debug_area_roster.sql | hostile humanoids | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1396 | Debug Area - NR Hostile Drone | entity_templates_debug_area_roster.sql | mechanical | NM-E05 | audit | set-373 | CURRENT CIMMERIA IMPLEMENTATION |
| 1397 | Ashrak test variant of 211 | entity_templates.sql | Goa'uld | NM-E04 | audit | test-variant-of 211 | CURRENT CIMMERIA IMPLEMENTATION |
| 1404 | Debug Area - Morrigan | entity_templates_debug_area_lords.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1406 | Debug Area - Ra's Jaffa | entity_templates_debug_area_lords.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1410 | DebugArea Visual Lineup - Col Marsh (pet) | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1411 | DebugArea Visual Lineup - Cellblock Guard | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 1412 | DebugArea Visual Lineup - NID Guard | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1426 | DebugArea Visual Lineup - NID Guard - Castle outside | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1429 | DebugArea Visual Lineup - Lucian - Blue Faction Scientist | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1430 | DebugArea Visual Lineup - Lucian - Slum Dweller | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1433 | DebugArea Visual Lineup - Castle_OpCoreSoldier | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1434 | DebugArea Visual Lineup - Castle_OpCoreSoldier_Wander | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1436 | DebugArea Visual Lineup - Castle_SgtStanton | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-366 | CURRENT CIMMERIA IMPLEMENTATION |
| 1438 | DebugArea Visual Lineup - Opheltes | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1448 | DebugArea Visual Lineup - Castle_Muelbach | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-3 | CURRENT CIMMERIA IMPLEMENTATION |
| 1450 | DebugArea Visual Lineup - Storage Lo'taur | entity_templates_debug_area_lineup.sql | armed and unarmed humans | NM-E02 | audit | set-1 | CURRENT CIMMERIA IMPLEMENTATION |
| 1453 | DebugArea Visual Lineup - SGC Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1455 | DebugArea Visual Lineup - Bull Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1456 | DebugArea Visual Lineup - Asian Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1457 | DebugArea Visual Lineup - Cat Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1458 | DebugArea Visual Lineup - Cobra Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1459 | DebugArea Visual Lineup - Croc Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1460 | DebugArea Visual Lineup - Demon Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1461 | DebugArea Visual Lineup - Dragon Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1462 | DebugArea Visual Lineup - Eagle Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1463 | DebugArea Visual Lineup - Falcon Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1464 | DebugArea Visual Lineup - Horse Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1465 | DebugArea Visual Lineup - Hyena Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1466 | DebugArea Visual Lineup - Jackal Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1467 | DebugArea Visual Lineup - Mayan Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1468 | DebugArea Visual Lineup - Morrigan Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1469 | DebugArea Visual Lineup - Naga Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1470 | DebugArea Visual Lineup - Praxis Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1471 | DebugArea Visual Lineup - Praxis Jaffa 2 | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1472 | DebugArea Visual Lineup - Ra Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1473 | DebugArea Visual Lineup - Standard Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1474 | DebugArea Visual Lineup - Savarog Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1475 | DebugArea Visual Lineup - Tiki Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1482 | DebugArea Visual Lineup - Viking Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1483 | DebugArea Visual Lineup - Ra Jaffa 2 | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1484 | DebugArea Visual Lineup - Ra's Officer | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1486 | DebugArea Visual Lineup - Praxis Jaffa Guard | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1488 | DebugArea Visual Lineup - Mala'c | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1489 | DebugArea Visual Lineup - Bra'hin | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1490 | DebugArea Visual Lineup - Ra's Jaffa Infiltrator | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1491 | DebugArea Visual Lineup - Angry Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1492 | DebugArea Visual Lineup - Petbe (hostile) | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1494 | DebugArea Visual Lineup - DebugArea Arena Praxis Jaffa | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1497 | DebugArea Visual Lineup - Asian Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1498 | DebugArea Visual Lineup - Bull Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1499 | DebugArea Visual Lineup - Cat Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1500 | DebugArea Visual Lineup - Cobra Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1501 | DebugArea Visual Lineup - Croc Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1502 | DebugArea Visual Lineup - Demon Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1503 | DebugArea Visual Lineup - Dragon Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1504 | DebugArea Visual Lineup - Eagle Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1505 | DebugArea Visual Lineup - Falcon Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1506 | DebugArea Visual Lineup - Horse Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1507 | DebugArea Visual Lineup - Hyena Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1508 | DebugArea Visual Lineup - Jackal Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1509 | DebugArea Visual Lineup - Mayan Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1510 | DebugArea Visual Lineup - Morrigan Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1511 | DebugArea Visual Lineup - Naga Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1512 | DebugArea Visual Lineup - Praxis Jaffa 2 Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1513 | DebugArea Visual Lineup - Praxis Jaffa 1 Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1514 | DebugArea Visual Lineup - Standard Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1515 | DebugArea Visual Lineup - Svarog Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1516 | DebugArea Visual Lineup - Tiki Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1523 | DebugArea Visual Lineup - Viking Jaffa Female | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1524 | DebugArea Visual Lineup - Clothed Jaffa Female 1 | entity_templates_debug_area_lineup.sql | Jaffa | NM-E03 | audit | set-390 | CURRENT CIMMERIA IMPLEMENTATION |
| 1535 | DebugArea Visual Lineup - Haughty Goa'uld | entity_templates_debug_area_lineup.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1536 | DebugArea Visual Lineup - Ashrak Assassin | entity_templates_debug_area_lineup.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1545 | DebugArea Visual Lineup - Debug Area - Morrigan | entity_templates_debug_area_lineup.sql | Goa'uld | NM-E04 | audit | set-4 | CURRENT CIMMERIA IMPLEMENTATION |
| 1554 | DebugArea Visual Lineup - AMBRat | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-380 | CURRENT CIMMERIA IMPLEMENTATION |
| 1555 | DebugArea Visual Lineup - ScavDog | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-6 | CURRENT CIMMERIA IMPLEMENTATION |
| 1556 | DebugArea Visual Lineup - Lenny | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-383 | CURRENT CIMMERIA IMPLEMENTATION |
| 1557 | DebugArea Visual Lineup - MOB_Lenny.BS_MOB_LennyBaby (no template) | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 1559 | DebugArea Visual Lineup - Carnosaur | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-381 | CURRENT CIMMERIA IMPLEMENTATION |
| 1560 | DebugArea Visual Lineup - Rhinolion | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-382 | CURRENT CIMMERIA IMPLEMENTATION |
| 1561 | DebugArea Visual Lineup - Twilla Tree | entity_templates_debug_area_lineup.sql | organic creatures | NM-E05 | audit | set-384 | CURRENT CIMMERIA IMPLEMENTATION |
| 1562 | DebugArea Visual Lineup - MOB_AN_Android.BS_AN_Android (no template) | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 1563 | DebugArea Visual Lineup - MOB_CA_DroneTank.BS_MOB_DroneTank (no template) | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit |  | CURRENT CIMMERIA IMPLEMENTATION |
| 1564 | DebugArea Visual Lineup - Prisoner retrieval unit | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-2 | CURRENT CIMMERIA IMPLEMENTATION |
| 1565 | DebugArea Visual Lineup - Malfunctioning Drone | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-373 | CURRENT CIMMERIA IMPLEMENTATION |
| 1566 | DebugArea Visual Lineup - Ancient Drone | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-374 | CURRENT CIMMERIA IMPLEMENTATION |
| 1567 | DebugArea Visual Lineup - Straegis Fighter | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-385 | CURRENT CIMMERIA IMPLEMENTATION |
| 1568 | DebugArea Visual Lineup - Straegis Beacon | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-386 | CURRENT CIMMERIA IMPLEMENTATION |
| 1569 | DebugArea Visual Lineup - BattleWalker | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-375 | CURRENT CIMMERIA IMPLEMENTATION |
| 1570 | DebugArea Visual Lineup - Straegis Titan | entity_templates_debug_area_lineup.sql | mechanical | NM-E05 | audit | set-360 | CURRENT CIMMERIA IMPLEMENTATION |
