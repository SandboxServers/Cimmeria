# Jaffa roster A: armed and named templates (NM-J04a)

> Registry rows only. Nothing here changes a seed or the server. Spec: [`work-packets-ad8.md`](../work-packets-ad8.md) § 4.4. Field and category definitions: [`jaffa-master-registry.md`](jaffa-master-registry.md) § 2 (F1-F30) and § 3 (categories). Variant groups: [`npc/jaffa-family.md`](../npc/jaffa-family.md).

Scope: variants V1-V6 and V12, which are templates 34, 35, 82, 92, 159, 160, 189, 200-209, 221, 440, 442, 444, 1333, 1371, 1380, 1381 and 1406. Also any Jaffa-body template that is in no variant group V7-V15; four were found (1310-1313, § 5). The rest of the Jaffa body roster is in V7-V15 and belongs to NM-J04b.

## 1. How to read this file

Evidence labels (R8), shortened in the tables:

| Short | Label |
|---|---|
| CCI | CURRENT CIMMERIA IMPLEMENTATION (a seed value or server code today) |
| ELD | EARLIEST LEGACY DATA |
| SI | STRONGLY INFERRED |
| REC | RECONSTRUCTED |
| UNR | UNRESOLVED |
| PROP | PROPOSAL |

- Every seed value in the tables is CCI unless the row says otherwise. A seed comment that calls a value "ORIGINAL_DATA" or "INFERRED" is quoted as the seed's own claim; this file did not re-verify it against the client (R13: no client read in this packet).
- No row is ORIGINAL CLIENT VERIFIED.
- Category and rank are PROP on every row. Profile keys (`JP-*`) are PROP on every row ([`jaffa-master-registry.md`](jaffa-master-registry.md) § 5).
- Seed citations: `et:<line>` is `db/resources/Entities/Seed/entity_templates.sql`; other template files are named by their suffix (`dakara_e1:<line>` is `entity_templates_dakara_e1.sql`). Spawn citations: `sl:<line>` is `db/resources/Worlds/Seed/spawnlist.sql`; others are named by file.
- Worlds: 8 Castle, 57 Harset, 58 SGC_W1, 61 Dakara_E1, 68 Harset_CmdCenter, 1300 Debug Area.
- C17 links point at the row line in [`npc-completion.md`](npc-completion.md). Every in-scope row in §§ 3-4 has one, and each such row is owned by NM-E03, ticket SGW-H05-k, with gates 2.1, 2.2, 2.4 and 2.5 open. The four dummies in § 5 have no C17 row, so this ownership and gate status does not apply to them. A link ending `?plain=1#L<n>` opens the C17 source at that line.
- F1 is the seed `template_name`, as in C17; a `display_name` is added where the seed has one.

## 2. Shared facts (all CCI unless labelled)

- **Body (F8).** Every template in this file uses body set `BS_JaffaMale.BS_JaffaMale`, so all are male (F1 gender, CCI). Armour lines: `AR_J_Standard`, `AR_J_Praxis`, `AR_J_Ra`, `AR_J_Bull`, `AR_J_Hyena`.
- **Class and flags.** Every row: class `mob`, flags 0, interaction_type 0, event set 570 ("Players default event set").
- **Ability set 4** "Jaffa staff ability set" (`Abilities/Seed/ability_sets.sql:39`) holds 584 Staff Auto Attack and 710 Staff Melee AA (`ability_set_abilities.sql:40,49`). The set row is ELD; which template carries it is SI or REC per [`audit/jaffa.md`](../audit/jaffa.md) § Shared facts.
- **Ability set 390** "NPC V2 B7 unarmed hostile humanoids" holds 733 Fists Melee AA (`ability_sets_npc_v2.sql:46-47`).
- **No set.** A template with no ability set knows no ability and does not fall back to 592 Pistol Shot (NR-15, D-NR5; seed header of `entity_templates_debug_area_npcs.sql`).
- **F13 specials.** No template in scope carries a special: sets 4 and 390 hold only basic attacks. F13 = "none seeded" on every row. Whether the original gave any of them a special is UNR. Recorded per row in § 4 and § 5.
- **F14 Health and Focus.** Not a template column. UNR on every row. Recorded per row in § 4 and § 5.
- **F16 move speed.** Every row has `move_speed` NULL, so the spawner uses `COALESCE(t.move_speed, 0.6)`: 0.6 world units per 100 ms tick (`crates/cell-catalog/src/cell/spawner/npcs.rs:31-60`). CCI. Recorded per row in § 4 and § 5.
- **F26 loot.** No template in scope has a `loot_table_id`, and no spawn in scope sets one; the spawner reads `COALESCE(s.loot_table_id, t.loot_table_id)`, so loot is none. CCI. Whether the original dropped loot is UNR. Recorded per row in § 4 and § 5.
- **F26 respawn.** The spawner reads `COALESCE(s.respawn_secs, t.respawn_secs)`, so a spawn value overrides the template; `normalize_respawn_secs` (`npcs.rs:217`) turns NULL or a value at or below 0 into no value. CCI.
- **Faction 1.** The Dakara seed header (`dakara_e1:43-45`) describes faction 1 as "World Object": a player cannot attack it and it is friendly to every faction. So no faction-1 row in this file fights today, whatever its kit. CCI. Faction 3 behaviour toward a player is UNR (NM-E14). Faction 10 rows aggro by default. Spawns 13206 and 13207 of 1333 carry `aggression_override` 3 (Neutral), so they do not aggro on sight (§ 3 notes; `spawnlist_debug_area_npcs.sql:36-37`).

## 3. Identity rows (F1-F6, category, spawns, C17)

F3 is the System Lord the template serves. It is SI when the name or a seed comment names him, UNR otherwise.

| id | F1 name | Category (PROP) | F2 faction | F3 System Lord | F4 world and encounter | F5 level | F6 rank (PROP) | Placed spawns | C17 |
|---|---|---|---|---|---|---|---|---|---|
| 34 | SGC Jaffa (`et:81`) | Hostile enemy | 10 | UNR | 58, Union tactics chains 3088 (`sgc_w1_union_tactics_chains.sql:102-103`) and 3092 (relog; `:181-182`) | 1 | soldier | 4: world 58 x2 (57, 58, `sl:125,127`); world 1300 x2 (13338, 14361) | [`47`](npc-completion.md?plain=1#L47) |
| 35 | SGC Ba'al Jaffa (`et:46`) | Hostile enemy | 10 | Ba'al, SI (name) | 58, Clear, Groom and JaffaBomb placements | 1 | soldier | 13: world 58 x11 (59-63, 65-67, 69, 71, 77; `sl:129-171`); world 1300 x2 (13210, 13339) | [`48`](npc-completion.md?plain=1#L48) |
| 82 | Bull Jaffa (`et:155`) | Hostile enemy | 10 | UNR | none outside the Debug Area | 1 | soldier | 2: world 1300 (13340, 14363) | [`61`](npc-completion.md?plain=1#L61) |
| 92 | Hyena Jaffa (`et:208`) | Hostile enemy | 10 | UNR | none outside the Debug Area | 1 | soldier | 1: world 1300 (13350) | [`71`](npc-completion.md?plain=1#L71) |
| 159 | Praxis Jaffa Lieuternant (`et:396`, typo kept) | Friendly combatant; never fights today (faction 1) | 1 | UNR | 8 Castle; 57 Harset | 50 | lieutenant | 5: world 8 x1 (119, `sl:274`); world 57 x4 (232, 233, 235, 236; `sl:318-338`) | [`125`](npc-completion.md?plain=1#L125) |
| 160 | Praxis Jaffa Guard (`et:385`) | Friendly combatant; never fights today (faction 1) | 1 | UNR | 8 Castle guards and wounded Jaffa; 57 Harset | 50 | guard | 12: world 8 x4 (121, 123, 124, 212; `sl:270-278,671`); world 57 x8 (225-231, 234; `sl:412-426`) | [`126`](npc-completion.md?plain=1#L126) |
| 189 | Castle_PraxisJaffa_Standoff (`et:662`) | Hostile enemy, pending faction 3 (NM-E14) | 3 | UNR | 8 Castle standoff | 4 | soldier | 3: world 8 (209-211, `sl:668-670`) | [`141`](npc-completion.md?plain=1#L141) |
| 200 | Mala'c (`et:745`) | Named story character; note Quest (ritual opponent, mission 1325, `et:723`) | 10 | UNR | 57 mission 1325 (seed comment); placed only in world 1300 | 15 | named | 1: world 1300 (13333) | [`142`](npc-completion.md?plain=1#L142) |
| 201 | Lo'rak (`et:757`) | Quest character (talk-only, missions 1244, 1245, 1347, `et:747-748`) | 1 | UNR | 57 bazaar | 50 | named | 1: world 57 (302, `sl:970`) | [`143`](npc-completion.md?plain=1#L143) |
| 202 | Bra'hin (`et:764`) | Named story character; note Quest (kill target, missions 1371, 1322, `et:759-760`) | 10 | Ra, SI (`et:759` "Ra's former-Jaffa leader") | 57 missions; placed only in world 1300 | 25 | named | 1: world 1300 (13335) | [`144`](npc-completion.md?plain=1#L144) |
| 203 | Ra's Jaffa Infiltrator (`et:773`) | Hostile enemy; note Quest (kill wave, mission 1343, `et:766`) | 10 | Ra, SI (name) | 57 instance wave; placed only in world 1300 | 24 | soldier | 1: world 1300 (13334) | [`145`](npc-completion.md?plain=1#L145) |
| 204 | Ra's Former Jaffa (`et:785`) | Quest character (talk NPC, missions 1326, 1371, `et:775-776`) | 1 | Ra (former), SI (name) | 57 Jaffa Zone | 50 | soldier | 2: world 57 (303, 304, `sl:981-982`) | [`146`](npc-completion.md?plain=1#L146) |
| 205 | Suspicious Jaffa (`et:796`) | Quest character (arrest choice, missions 1322 step 3939, 1371, `et:787`) | 1 | UNR | 57 | 50 | soldier | 1: world 57 (305, `sl:992`) | [`147`](npc-completion.md?plain=1#L147) |
| 206 | Angry Jaffa (`et:807`) | Quest character (social check, mission 1374, D-H12, `et:798`) | 1 | none, SI (Free Jaffa look, `dakara_e1:69-70`) | 57 Storage Room (seed comment) | 50 | soldier | 0 | [`148`](npc-completion.md?plain=1#L148) |
| 207 | Jaffa Volunteer (`et:819`) | Quest character (symbiote implant recipient, mission 1353 step 4713, `et:809`) | 1 | UNR | 57 (seed comment) | 50 | soldier | 0 | [`149`](npc-completion.md?plain=1#L149) |
| 208 | Free Jaffa Attacker (`et:829`) | Hostile enemy; note Quest (Marketplace assault waves, mission 1348, `et:821`) | 10 | none, SI (name "Free Jaffa") | 57 Marketplace waves; placed only in world 1300 | 38 (seed says INFERRED, `et:822`) | soldier | 1: world 1300 (13336) | [`150`](npc-completion.md?plain=1#L150) |
| 209 | Anat's Royal Guard (`et:838`) | Quest character (convince check, mission 1200, `et:831,836`) | 1 | Anat, SI (name) | 68 Command Center | 32 | guard | 1: world 68 (341, `sl:817`) | [`151`](npc-completion.md?plain=1#L151) |
| 221 | Petbe (hostile) (`et:853`) | Named story character; note Quest (Storage ambush, mission 1245, `et:840`) | 10 | UNR | 57 Storage instance; placed only in world 1300 | 42 (seed says INFERRED, `et:850`) | named | 1: world 1300 (13337) | [`163`](npc-completion.md?plain=1#L163) |
| 440 | Dakara E1 - Loth'ta; display name Loth'ta (`dakara_e1:73`) | Named story character; note Quest (missions 1570, 1645, 1648; speaker 781) | 1 | none, SI (Free Jaffa look) | 61 Naquadah Repository camp | 50 (REC per seed) | named | 1: world 61 (8007, `spawnlist_dakara_e1.sql:26`) | [`174`](npc-completion.md?plain=1#L174) |
| 442 | Dakara E1 - Jaffa Captain; display name Jaffa Captain (`dakara_e1:92`) | Quest character (Western Gate, mission 1647; speaker 2959) | 1 | none, SI (Free Jaffa look) | 61 Western Gate (seed comment) | 50 (REC per seed) | captain | 0 | [`175`](npc-completion.md?plain=1#L175) |
| 444 | Dakara E1 - Free Jaffa Warrior (`dakara_e1:110`) | Friendly combatant (moniker `..._Escort`, `dakara_e1:105`); never fights today | 1 | none, SI (name) | 61 escort (seed comment) | 5 (REC per seed) | soldier | 0 | [`176`](npc-completion.md?plain=1#L176) |
| 1333 | DebugArea - Neutral Jaffa (faction 10, spawn pinned NEUTRAL) (`debug_area_npcs:32`) | Debug clone | 10 | UNR | 1300 yard | 1 | soldier | 2: world 1300 (13206, 13207, `spawnlist_debug_area_npcs.sql:36-37`) | [`178`](npc-completion.md?plain=1#L178) |
| 1371 | DebugArea Arena Praxis Jaffa (`debug_area_combat:28`) | Debug clone | 3 | UNR | 1300 arena | 5 | soldier | 1: world 1300 (13601, `spawnlist_debug_area_combat.sql:42`) | [`184`](npc-completion.md?plain=1#L184) |
| 1380 | DebugArea Ref Praxis Jaffa Guard (`debug_area_reference:12`) | Debug clone (test twin of 160) | 10 | UNR | 1300 reference row | 5 | guard | 1: world 1300 (14303, `spawnlist_debug_area_reference.sql:20`) | [`191`](npc-completion.md?plain=1#L191) |
| 1381 | DebugArea Ref Praxis Jaffa Lieutenant (`debug_area_reference:14`) | Debug clone (test twin of 159) | 10 | UNR | 1300 reference row | 5 | lieutenant | 1: world 1300 (14304, `spawnlist_debug_area_reference.sql:21`) | [`192`](npc-completion.md?plain=1#L192) |
| 1406 | Debug Area - Ra's Jaffa (`debug_area_lords:32`) | Debug clone | 1 | Ra, SI (name) | 1300 Lords row | 30 | soldier | 1: world 1300 (13856, `spawnlist_debug_area_lords.sql:28`) | [`197`](npc-completion.md?plain=1#L197) |

Notes on spawns:
- World 1300 Gallery spawns (13333-13340, 13350) carry `aggression_override` 3 and respawn 20; 1333's yard spawns also carry `aggression_override` 3 (respawn 30). These spawns do not aggro until attacked (D-DA9, per [`audit/jaffa.md`](../audit/jaffa.md) 35-4). CCI.
- The Harset (57, 68) and Dakara (61) spawns in scope are stationary with respawn 30, except 204's two spawns (303, 304), which are not stationary. CCI.
- The Castle standoff spawns 209-211 have respawn 120. CCI.

## 4. Combat rows (F7, F8, F12, F13, F14, F16, F26, profile)

F7 is the kit plus `use_cover`; it is CCI. F12 is the ability set's rows. F13, F14, F16 and F26 loot are columns in this table; § 2 gives the source for each. Respawn is the template value, then the in-scope spawn values in brackets.

| id | F7 combat role | Armour and weapon (not F8; F8 is the body set, § 2) | F12 basic attacks | F13 specials | F14 Health and Focus | F16 move speed | F26 loot | F26 respawn | Profile key (PROP) |
|---|---|---|---|---|---|---|---|---|---|
| 34 | staff, ranged and melee; `use_cover` NULL | AR_J_Standard; WP_Staff_Plasma_4A; ammo Bullet_Default | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (world 58 spawns NULL; Debug Area spawns 20) | JP-staff-male |
| 35 | staff; `use_cover` NULL | AR_J_Standard; staff; ammo Bullet_Default | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (13210: 30; 13339: 20) | JP-staff-male |
| 82 | unarmed melee | AR_J_Bull; no weapon | set 390: 733 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (20) | JP-unarmed-male |
| 92 | unarmed melee | AR_J_Hyena; WP-Human.WP_HandToHand_1A | set 390: 733 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (20) | JP-unarmed-male |
| 159 | staff; no fight today (faction 1) | AR_J_Praxis, lieutenant torso; staff (from NC-22, D-NC3) | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (Harset 30) | JP-staff-male |
| 160 | staff; no fight today (faction 1) | AR_J_Praxis; staff (from NC-22, D-NC3) | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (Harset 30) | JP-staff-male |
| 189 | set 4 with **no weapon**; `use_cover` true; aggro_radius 30 | AR_J_Praxis; no weapon | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (120) | JP-staff-noweapon |
| 200 | staff | AR_J_Praxis, lieutenant torso; staff; speaker 957 | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (20) | JP-staff-male |
| 201 | staff; no fight today (faction 1) | AR_J_Praxis, lieutenant torso; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (30) | JP-staff-male |
| 202 | staff | AR_J_Ra; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (20) | JP-staff-male; JP-ra if Ra presentation differs |
| 203 | staff | AR_J_Ra; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (20) | JP-staff-male; JP-ra candidate |
| 204 | staff; no fight today (faction 1) | AR_J_Ra; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (30) | JP-staff-male; JP-ra candidate |
| 205 | staff; no fight today (faction 1) | AR_J_Ra; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (30) | JP-staff-male; JP-ra candidate |
| 206 | staff; no fight today (faction 1) | AR_J_Standard; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (no spawn) | JP-staff-male |
| 207 | staff; no fight today (faction 1) | AR_J_Standard; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (no spawn) | JP-staff-male |
| 208 | staff | AR_J_Standard; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (20) | JP-staff-male |
| 209 | staff; no fight today (faction 1) | AR_J_Praxis, lieutenant torso; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (30) | JP-staff-male |
| 221 | staff | AR_J_Praxis with face hair, face paint, head 08; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (20) | JP-staff-male |
| 440 | staff; no fight today (faction 1; `dakara_e1:71-72` "He never fights") | AR_J_Standard (copied from 206, REC); staff; speaker 781 | set 4: 584, 710 (REC) | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (30) | JP-staff-male |
| 442 | staff; no fight today (faction 1) | AR_J_Standard (copied from 206, REC); staff; speaker 2959 | set 4: 584, 710 (REC) | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (no spawn) | JP-staff-male |
| 444 | staff; no fight today (faction 1) | AR_J_Standard (copied from 206, REC); staff | set 4: 584, 710 (REC) | none seeded | UNR | 0.6 default (move_speed NULL) | none | 300 (no spawn) | JP-staff-male |
| 1333 | none: no ability set, so it holds fire | AR_J_Standard; no weapon | none | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (30) | JP-neutral |
| 1371 | staff; `use_cover` false; aggro_radius 28 | AR_J_Praxis; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 30 (spawn NULL, so 30) | JP-staff-male |
| 1380 | staff; `use_cover` false; aggro_radius 28 | AR_J_Praxis; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 20 | JP-staff-male |
| 1381 | staff; `use_cover` false; aggro_radius 28 | AR_J_Praxis, lieutenant torso; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | 20 | JP-staff-male |
| 1406 | staff; `use_cover` false; training_dummy false; no fight today (faction 1) | AR_J_Ra; staff | set 4: 584, 710 | none seeded | UNR | 0.6 default (move_speed NULL) | none | NULL (spawn NULL) | JP-staff-male; JP-ra candidate |

Per-template presentation rows that sit outside `entity_templates` (CCI):
- `npc_melee_reach`: template 34, reach_m 2.89, body_radius_m 0.34.
- `npc_aggro_presentation`: templates 34, 35, 82, 92, 200, 202, 203, 208, 221, 1380 and 1381 map to event set 792, event 1001.
- `npc_ability_presentation`: templates 34, 1380 and 1381 map ability 584 to event set 1644 (`npc_ability_presentation.sql:45-47`). No other in-scope template has a row, so the other staff rows have no 584 presentation override.

## 5. New, ungrouped: training dummies 1310-1313

Four Jaffa-body templates are in no variant group V1-V15 in [`npc/jaffa-family.md`](../npc/jaffa-family.md). Each carries the note **new, ungrouped**.

| id | F1 name | Category (PROP) | F2 faction | F5 level | Armour and weapon (not F8) | F12 | F26 respawn | Spawn | C17 | Profile key | F13 specials | F14 Health and Focus | F16 move speed | F26 loot |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1310 | Debug Area - Training Dummy L1 | Debug clone | 10 | 1 | AR_J_Standard; no weapon | none | 30 | 13100, world 1300 | no C17 row | none proposed | none seeded | UNR | 0.6 default (move_speed NULL) | none |
| 1311 | Debug Area - Training Dummy L10 | Debug clone | 10 | 10 | as 1310 | none | 30 | 13101, world 1300 | no C17 row | none proposed | none seeded | UNR | 0.6 default (move_speed NULL) | none |
| 1312 | Debug Area - Training Dummy L25 | Debug clone | 10 | 25 | as 1310 | none | 30 | 13102, world 1300 | no C17 row | none proposed | none seeded | UNR | 0.6 default (move_speed NULL) | none |
| 1313 | Debug Area - Training Dummy L50 | Debug clone | 10 | 50 | as 1310 | none | 30 | 13103, world 1300 | no C17 row | none proposed | none seeded | UNR | 0.6 default (move_speed NULL) | none |

- Seed: `entity_templates_debug_area_plaza.sql:55-58`; spawns `spawnlist_debug_area_plaza.sql:69-72`, all stationary. CCI.
- Every row: name_id 8168 (the same as 34 SGC Jaffa), ammo Bullet_Default, `use_cover` false, `training_dummy` true, no ability set. CCI.
- They are audited as passive in [`audit/pets-dummies-passive-1.md`](../audit/pets-dummies-passive-1.md) (1310-1313 headings). They have no row in `npc-completion.md`.
- F3, F4 beyond the plaza, F6, F14: UNR. A profile key is not proposed: a dummy has no combat profile, and whether it should share JP-neutral is left to NM-J04b or the registry owner.

## 6. Open items

1. **Stale seed comment.** `et:7` says "34/35 stay NULL: set 4 brings 710's zero-damage melee, an owner decision." Rows 34 (`et:81`) and 35 (`et:46`) carry `ability_set_id` 4. Either the comment or the rows are wrong; which one the owner decision meant is UNR. The comment should be reconciled by whoever owns the seed (not this packet).
2. **Audit line drift.** [`audit/jaffa.md`](../audit/jaffa.md) cites several `entity_templates.sql` rows two lines early (159 as `:394`, 206 as `:805`, 200 as `:743`; the INSERT lines are `:396`, `:807`, `:745`). This file uses the INSERT lines.
3. **189 holds set 4 with no weapon.** A staff kit with no staff component. Already raised as an equipment defect for NM-E07 / NM-E11 in [`audit/jaffa.md`](../audit/jaffa.md); still open.
4. **Faction 3 rows (189, 1371).** What faction 3 does to a player is UNR (NM-E14). The category for 189 depends on it.
5. **Faction 1 rows carry a full staff kit they never use.** 159, 160, 201, 204-207, 209, 440, 442, 444 and 1406 hold set 4 but cannot fight today. Whether any of them fought in the original (for example, 160's guards or 444's escort) is UNR. No seed spawn gives them a hostile `aggression_override`.
6. **Unspawned templates (206, 207, 442, 444).** They have no spawn row. 206 and 207 are tied to Harset missions 1374 and 1353 by seed comments; 442 and 444 to the Dakara arc. They are classed Quest character or Friendly combatant, not Unused or obsolete, because a seed comment names a mission or role. Whether a mission spawns them at run time was not checked in this packet; UNR.
7. **Rank (F6).** Every rank is PROP from the name. Whether the original had ranks (soldier, guard, lieutenant, captain) as a combat distinction is UNR.
8. **F14 Health and Focus and F13 specials.** Not in the seeds; UNR on every row.
9. **Dummies 1310-1313.** New, ungrouped; no C17 row; no profile key. The registry owner decides whether they join a variant group.
10. **Shared name ids.** 203 and 1406 share 7455; 208 and 444 share 26723; 1310-1313 share 8168 with 34; 160, 189, 1371 and 1380 share 8917; 159 and 1381 share 8918. CCI. Whether the client names any of these differently is UNR (no client read here).
