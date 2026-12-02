# Straegis Titan and Fighter: original identity, stats and timing (NM-D34-79d)

> Packet NM-D34-79d (wave TF2), base `49b2258e6`. Docs and offline search only: no client launch, no Ghidra, no x64dbg, no cargo.
> Label cap: STRONGLY INFERRED for anything read from the client or the census; legacy Python and legacy DB data never above EARLIEST LEGACY DATA; seed values, current or historical, are CURRENT CIMMERIA IMPLEMENTATION or RECONSTRUCTED; C18 recollections raise no label.
> Every result: `not tested`. Nothing here was run in the game.

Paths: `L` = `docs/analysis/npc-combat-master/`; `S` = `C:\Users\Steve\source\projects\SGW\`; `F` = `docs/reverse-engineering/findings/`; `R` = `db/resources/`; `LDB` = `deprecated/db-monolithic-sql/db-deprecated/resources.sql`.

Short answer: no original 2009 (CME) value was found for either creature. The legacy (Giza-era) DB dump carries templates 79 and 78 with the same identity columns as today's seed and no kit, stats or spawn. The legacy Python server carries one generic NPC selection rule, not a Straegis one. Everything else stays UNRESOLVED, and the seeds stay RECONSTRUCTED (D-NX3).

## 1. Sources and method

Search terms (spec step 2): `StraegisTitan`, `Straegis Titan`, `StraegisFighter`, `Straegis Fighter`, `Straegis`; template ids `79` and `78` in an id column only; name ids `7135` (Titan), `8090` (Fighter) and `6979` (Beacon, family check) from `F/npc-name-ids.md:121-123`; `Melee`, `Ranged Attack`, `Create Tasker`, `Energy Shock` only in a file that also has a Straegis hit. Case-insensitive unless noted.

| Source | Path | Files | Terms | Hits | C15 class |
|---|---|---|---|---|---|
| a. Legacy Python server | `deprecated/python/` (git) | 167 | `straegis\|titan\|7135\|8090\|\b6979\b` (git grep -i -E) | 3 lines in 2 files: `Atrea/enums.py:427` (`FACTION_Straegis = 9`), `cell/commands/Entity.py:495`, `:520` (GM faction names `Straegis` 10, `Straegis_Prime` 35). NPC-term files opened (C15b § 1.3 list): `cell/SGWMob.py`, `cell/AbilityManager.py`, `cell/SGWBeing.py`, `cell/SGWSpawnableEntity.py`, `common/defs/EntityTemplate.py`, `common/defs/Ability.py`, `common/defs/AbilitySet.py`. No AI script, stat table or timing table names a Straegis creature | not found by the searches performed |
| a+. Legacy DB dump | `LDB` (23,227,513 B; moved into `deprecated/` by `46df5bc96`) and `deprecated/db-monolithic-sql/db-deprecated/sgw.sql` | 2 | `straegis` (Select-String), then `titan`, template ids in `entity_templates`, `spawnlist`, `respawners`, `ability_set_abilities` | 1,151 `straegis` lines (texts 420, dialog_screens 404, mission_steps 72, dialog_set_maps 59, items 53, missions 27, event_sets 23, sequences_nvp 23, abilities 13, body tables, entity_templates 3). Templates 79 at line 55289 and 78 at line 55295. No 78 or 79 in `spawnlist` (167 rows) or `respawners` (7 rows) | not found by the searches performed (for stats, timing, rank, spawn) |
| a++. Other deprecated trees | `deprecated/cpp` 207, `cpp-config` 4, `cpp-tools` 65, `data-scripts` 30, `cpp-build` 15, `cpp-deps` 2, `entities-editor` 3 | 326 | `straegis\|StraegisTitan\|StraegisFighter\|7135\|8090` (git grep -i -E) | 0, except `entities-editor/editor/enumerations.xml:653`, `:1844`, `:1869` (faction enum and faction-relation rows for factions 9/10/35) | not found by the searches performed |
| b. Editor-side source | `S\Src` | 4,229 (3,922 text: `*.uc *.uci *.ini *.int *.txt *.py *.xml *.lua *.cs *.cpp *.h *.inl *.sql *.xaml`) | file names: `straegis\|titan`; contents: `Straegis` (SimpleMatch), then `\btitan\|\bStraegis\|\b7135\b\|\b8090\b\|Boss_Anima` | 0 name hits; 0 `Straegis` hits; 1 `titan` hit, `SwordGame\Classes\SwordPlayer.uc:1941`, a comment in a non-SGW sample game. The tree is engine and tool source with no SGW content data | not found by the searches performed |
| c. Other `S\` folders | `S\Client` 6,114; `S\Editor-download` 27,657; `S\map-backups` 226; `S\Stargate Worlds-QA` 8,123 | 42,120 | file names: `straegis\|titan\|7135\|8090` | 6, 7, 0, 7 name hits; every one is a cooked `.upk` (`MOB_StraegisTitan`, `MOB_StraegisFighter`, `MOB_StraegisBeacon`, `Straegis`, `Straegis-VFX`, `KIS-abilities_straegis`, `Cine-Marsh_Straegis`). No text file matched, so none was opened. The packages are the assets already read by NX-04, NR-08 and 79b/79c | not found by the searches performed (for server data); the packages are confirmed original assets read elsewhere |
| d. `external/` | `external\_downloads` (main checkout and worktree, same 12 names) | 12 | names only | none is a game SQL or DB dump (7-Zip, BigWorld 1.9.1, boost, openssl, postgresql, python, qt, recast x2, SDL, soci). not-searched: no game DB dump (C15b § 1.4) | not searched exhaustively |
| e. Seed history | `git log --all -S` over `R` | n/a | `StraegisTitan`, `Straegis Titan`, `StraegisFighter` (`Straegis Fighter` gives the same earliest commit) | earliest commit `4b8dea9f2` (2026-03-02, "331 files split from two monoliths"): rows 79 and 78 in `R/Entities/Seed/entity_templates.sql` are identical to the `LDB` rows (ability set NULL). Titan kit file first added by `21179e061` (2026-11-28, NX-11) | n/a (CURRENT CIMMERIA IMPLEMENTATION (historical)) |
| f. Betaarchive and Naquadah | C15b § 1.6 | n/a | n/a | not-searched: web source, no web access in this packet | not searched exhaustively |

The 2009 CME server database is in none of these. C15b § 1.4 already records that no game DB dump is held; that is the source an original value would come from.

## 2. Titan 79

| Field | Original value | Source | C2 class | C15 class |
|---|---|---|---|---|
| Identity: template id and name | Original CME template id: UNRESOLVED. Legacy: template 79, `template_name` `Straegis Titan`, name_id 7135, body set `MOB_StraegisTitan.BS_MOB_StraegisTitan`, faction 10, alignment 0, event set 570, `ability_set_id` NULL. The current seed row matches it except for set 360 | `LDB:55289`; seed history `4b8dea9f2`; `R/Entities/Seed/entity_templates.sql:179` | EARLIEST LEGACY DATA (the legacy row); the name text 7135 is STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED text, `F/npc-name-ids.md:123`) | not found by the searches performed (sources a-f) |
| Rank (boss or not) | UNRESOLVED. No rank column in the legacy `entity_templates` table. The text key `DN_Mb_Straegis_Titan_Boss_Anima_40-42` reads as boss; a reading of a name only. Legacy dialog calls it a creature "unlike any other Straegis" that must be killed for its crystal (`LDB:25545`, dialog 934): flavour, not a rank | `F/npc-name-ids.md:123`; `LDB:25545` | STRONGLY INFERRED (boss, from the key name only) | not found by the searches performed |
| Level | UNRESOLVED. Legacy level 1, the same placeholder as every legacy NPC row; the key suffix "40-42" reads as a level band (name only) | `LDB:55289`; `F/npc-name-ids.md:123` | EARLIEST LEGACY DATA (level 1); STRONGLY INFERRED (40-42, name only) | not found by the searches performed |
| Health | UNRESOLVED. The legacy template table has no health column | `LDB:55289` | UNRESOLVED | not found by the searches performed |
| Focus | UNRESOLVED (as Health) | `LDB:55289` | UNRESOLVED | not found by the searches performed |
| Armour and defences | UNRESOLVED. No armour column. SGW-H05-h2 (a joke that hits would not hurt it) is a C18 recollection and gives no value | `L/registry/historical-evidence.md:143` | UNRESOLVED | not found by the searches performed |
| Damage | UNRESOLVED. No legacy ability set; none of the 13 legacy Straegis-named abilities is bound to 79 | `LDB` `ability_set_abilities`; `abilities` grep `straegis` | UNRESOLVED | not found by the searches performed |
| 3500 Titan Melee: preparation, recovery, hit, crit | UNRESOLVED. 3500-3503 are Cimmeria ids (NX-11); no legacy or cooked row | `R/Abilities/Seed/abilities_straegis_titan.sql:7`; `F/combat-log-missing-ability.md:53` | UNRESOLVED (seed RECONSTRUCTED) | not found by the searches performed |
| 3501 Titan Ranged Attack: same | UNRESOLVED | as 3500, `:9` | UNRESOLVED | not found by the searches performed |
| 3502 Create Tasker: same | UNRESOLVED. The client particle timeline (about 4.6 s) is the only timing; it is not an ability value | `L/re/titan-restoration.md:35`; `:11` | UNRESOLVED | not found by the searches performed |
| 3503 Detonate Tasker: same | UNRESOLVED. Particle timeline about 3.3 s only | as 3502, `:13` | UNRESOLVED | not found by the searches performed |
| Hit and crit rule | No Titan rule. The legacy server rolls every hit through one generic QR table (`resultCodeFromQR`), not per creature | `deprecated/python/cell/AbilityManager.py:171-186` | EARLIEST LEGACY DATA (generic, not Titan-specific) | not found by the searches performed (Titan rule) |
| Selection rule | Original: UNRESOLVED. Legacy generic rule, every mob: keep hostile `TCM_Single` abilities that are off cooldown and have ammo; cast the first in set order (the code's own TODO asks for weighting); reload when ammo is short; when nothing is usable, retry after 0.5 s. Target is the top-threat entity | `deprecated/python/cell/SGWMob.py:233-268`, `:271-292`, `:115` | EARLIEST LEGACY DATA (generic, not Titan-specific) | not found by the searches performed (Titan rule) |
| Priority | Original: UNRESOLVED. Legacy: set order, no weighting | `deprecated/python/cell/SGWMob.py:233-268` | EARLIEST LEGACY DATA (generic) | not found by the searches performed |
| Placement (spawn data) | UNRESOLVED. No legacy spawn row for 79 (`spawnlist` 167 rows, `respawners` 7 rows); no cooked map names it (79b) | `LDB` `spawnlist`, `respawners`; `L/re/titan-client-data-scan.md` § 3 | UNRESOLVED | not found by the searches performed (legacy); confirmed missing from the inspected sources (maps, per 79b) |

Legacy content that names Titans without binding to 79: dialog 557 ("Bring me a crystal off one of the Straegis titans", `LDB` dialog_screens), dialog 934 (`LDB:25545`), dialog-set map 1252 topic "Straegis Titan" (dialog 1490, `LDB:39365`), topics "Titan Theme Crystal" 1138 and 1140 (`LDB:39261`, `:39263`), item text 4177 "Theme crystal from a Straegis Titan". These support the crystal-drop reading behind loot table 40 (D-NX8); they give no stat.

## 3. Fighter 78

| Field | Original value | Source | C2 class | C15 class |
|---|---|---|---|---|
| Identity: template id and name | Original CME template id: UNRESOLVED. Legacy: template 78, `template_name` `Straegis Fighter`, name_id 8090 (`DN_Mb_Agnos_Straegis_Fighter_Matter_36-50`), body set `MOB_StraegisFighter.BS_MOB_StraegisFighter`, faction 10, alignment 0, event set 570, `ability_set_id` NULL. The current seed matches except for set 385 | `LDB:55295`; seed history `4b8dea9f2`; `R/Entities/Seed/entity_templates.sql:197`; `F/npc-name-ids.md:122` | EARLIEST LEGACY DATA (the legacy row); STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED text) for 8090 | not found by the searches performed (sources a-f) |
| Rank (boss or not) | UNRESOLVED. No rank column; the key has no `Boss` part. A second key, text 6986 `DN_Mb_StraFight_M_Pvt*_Agnos_34-36`, reads as a private-rank variant (name only, not bound to 78) | `F/npc-name-ids.md:122`; `LDB` texts 6986 | STRONGLY INFERRED (not a boss, name only) | not found by the searches performed |
| Level | UNRESOLVED. Legacy level 1 (placeholder); key suffix "36-50" reads as a band (name only) | `LDB:55295`; `F/npc-name-ids.md:122` | EARLIEST LEGACY DATA (level 1); STRONGLY INFERRED (36-50, name only) | not found by the searches performed |
| Health | UNRESOLVED (no column) | `LDB:55295` | UNRESOLVED | not found by the searches performed |
| Focus | UNRESOLVED (no column) | `LDB:55295` | UNRESOLVED | not found by the searches performed |
| Armour and defences | UNRESOLVED (no column; SGW-H05-h2 is C18 only) | `L/registry/historical-evidence.md:143` | UNRESOLVED | not found by the searches performed |
| Damage | UNRESOLVED for the original. Current kit is ability 221 `Energy Shock` ("80F 16H", cooldown 2, warmup 0, effect 264, event set 802) through set 385. Legacy binds 221 only to set 2 "Prisoner retrieval unit ability set", never to 78 | `R/Abilities/Seed/ability_sets_npc_v2_straegis.sql:5-6`; `R/Abilities/Seed/abilities.sql:5077-5078`; `LDB` `ability_set_abilities` (set 2, 221) | EARLIEST LEGACY DATA (the 221 row itself, per `L/registry/ability-evidence.md:105`); RECONSTRUCTED (the 78 binding, NR-31) | not found by the searches performed (original Fighter kit) |
| 221 Energy Shock: preparation, recovery, hit, crit | UNRESOLVED as Fighter values. Legacy 221 row: cooldown 2, warmup 0, `TCM_Single`, `THREAT_LEVEL_Undefined`; no recovery column; hit and crit through the generic QR roll | `LDB` abilities 221; `deprecated/python/cell/AbilityManager.py:171-186` | EARLIEST LEGACY DATA (the ability row, not a Fighter binding) | not found by the searches performed |
| Selection rule | Original: UNRESOLVED. The legacy generic rule in § 2 applies to every mob | `deprecated/python/cell/SGWMob.py:233-268` | EARLIEST LEGACY DATA (generic) | not found by the searches performed |
| Priority | Original: UNRESOLVED; one-ability set, so order does not arise today | `R/Abilities/Seed/ability_sets_npc_v2_straegis.sql:5-6` | UNRESOLVED | not found by the searches performed |
| Placement (spawn data) | UNRESOLVED. No legacy spawn row for 78. Legacy mission step 4567 (mission 305 "The Mystery of the Straegis") reads "Defeat the Summoned Straegis Fighter" and dialog 2847 names a "Straegis Fighter perimeter" at a genetics lab: content intent, no spawn row and no template binding | `LDB` `spawnlist`, `mission_steps` 4567, `dialog_screens` (dialog 2847) | EARLIEST LEGACY DATA (the mission text); UNRESOLVED (placement) | not found by the searches performed |

Legacy Straegis-family abilities, none bound to 78 or 79: 1156 `Straegis: Disengage` (knockdown, cooldown 15), 1240 `Straegis Explode`, 2847 `Straegis: Dissonance` (pulsing area), 2101 `The Straegis Connection`, 2388 and 2834 summon scripts, 2826 and 3491-3497 `Summon Straegis`, 3472 the Beacon hook (NR-34r). Legacy event sets 1497-1522 carry Straegis source and target names (emit aura, gravity, beacon, death, ground crystal, frost, sky summon); sequences 2852-2856 are `KIS-abilities_straegis.KIS-SA_Beam_Source`. These are inputs for NM-D34b (Fighter kit), not values.

## 4. For the dossiers

Titan dossier (`L/npc/straegis-titan-79.md`), rows changed here:

- § 1 Original template identity: legacy identity row added (EARLIEST LEGACY DATA); original CME id stays UNRESOLVED; searched by NM-D34-79d.
- § 1 Rank: stays UNRESOLVED; searched by NM-D34-79d.
- § 4.1 Preparation time, Recovery, Hit and critical behaviour: stay UNRESOLVED; the legacy generic QR roll noted for hit and crit.
- § 4.2 Original AI selection logic, Current selection, Ability priority, Behaviour when an ability cannot run: the legacy generic rule added as EARLIEST LEGACY DATA (not Titan-specific); the original stays UNRESOLVED.
- § 7 UNRESOLVED original cells: searched by NM-D34-79d; Level notes the legacy placeholder 1.
- § 10 T79-20, T79-22, T79-23 and § 13 T79-20, T79-22, T79-23, Rank, Original template identity: `excluded: not found in sources a-e`.
- Original placement: unchanged (no server spawn value found).

Fighter rows (for NM-D34b F4 or a later sync; this packet does not edit the Fighter files): identity (legacy row `LDB:55295`), rank (not a boss, name only), level (legacy placeholder 1), the 221 binding being RECONSTRUCTED with legacy 221 bound only to set 2, the mission 305 and dialog 2847 content intent, and the Straegis-family ability list above.

## 5. Open items

- No original value was found, so no seed-change packet is proposed. Seeds stay RECONSTRUCTED (D-NX3).
- The original CME server data (templates, stats, ability sets, spawns) is the missing source. If a game DB dump turns up, re-run § 2 and § 3 against it (C15b § 1.4).
- Source f (Betaarchive, Naquadah) was not searched: no web access in this packet.
- NM-D34b may want the legacy Straegis abilities 1156, 1240 and 2847 as candidate Fighter kit inputs; they are legacy data, not a Fighter binding.
- `S\Src` holds engine and tool source only; further searches there for SGW content are not worth repeating.
