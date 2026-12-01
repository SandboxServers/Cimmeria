# NPC combat master: real-world encounter sites (NM-F08)

Purpose: the Debug Area proves single NPCs on flat ground. Combat must also be checked on real terrain, navmesh, collision and groups. This register lists one row per site, picked from the seed spawn files, for the combat validation in the lab.

Search (C15): read `db/resources/Worlds/Seed/spawnlist*.sql` excluding the `spawnlist_debug_area*` files (474 spawn rows in 9 files), the navmesh file listing under `data/spaces/`, `registry/roster-owners.md` (family owners) and §20.1 of `evidence/lomiada-addendum-2026-12-01.txt`. Scope is these files only, not a full-tree search. Evidence for seed rows: CURRENT CIMMERIA IMPLEMENTATION. Terrain and cover claims: STRONGLY INFERRED from tag names and spawn layout, not yet walked in the lab. C15 status: `not-searched-exhaustively` (not searched: scripted `spawn_entity` steps and spawn tables outside `db/resources/Worlds/Seed/`). In-game status: Not tested; no site was visited in the lab.

## Family coverage (F08-1)

| Family (owner) | Covered by | Note |
|---|---|---|
| hostile humanoids, armed and unarmed humans (NM-E02) | S1, S2, S7, S8 | group rows |
| Jaffa (NM-E03) | S3, S6, S7, S8, S9 | S9 is a single NPC |
| Goa'uld (NM-E04) | S8 | preserve-passive only; no combat site (see Note 2) |
| organic creatures (NM-E05) | none | `no world spawn` |
| mechanical, bosses, stationary, turrets (NM-E05) | S4 | mechanical retrieval units only |
| companions and pets (NM-E06) | S5 | one pet |

## Sites

Columns: `Site` (id), `World` (id, name, navmesh file under `data/spaces/`), `Spawn ids` (seed `spawn_id`), `Templates` (`entity_templates` id, family), `Why realistic`, `Lab steps`, `§20.1 scenarios` (numbers in the order of §20.1).

| Site | World | Spawn ids | Templates | Why realistic | Lab steps | §20.1 scenarios |
|---|---|---|---|---|---|---|
| S1 Castle outside guard group | 8 Castle, `castle.nav` | 93-97, 99-102, 104-105, 107-110 (tags `Castle_NidGuard2`..`16`, 15 rows) | 146 NID Guard outside (E02), n=15 | 15 humanoids on the outdoor ground; a group large enough for multi-attacker fights. Cover and slopes: STRONGLY INFERRED | `/gmgotolocation Castle 0 0 0`, then walk to the outside courtyard | 1, 2, 4, 5, 6, 7, 8, 11, 12, 17, 24, 25, 26, 27, 28, 29, 31, 32, 33 |
| S2 Castle inside hall guards | 8 Castle, `castle.nav` | 247-253, 255-258, 260-274, 281, 282 (templates 181-183, 28 rows; tags `Castle_Pop_HallPost_*`, `HallPatrol*`, `IntBlock_*`, `Symbiote_1`..`2`, `CommsDoor_*`, `Trans*`, `Throne_*`, `BunkerTunnel_*`) | 181, 182, 183 NID Guard inside L2-L4 (E02), (145 PRU, E05, appears only as 254 and 259 and is counted in S4) | Hall posts, patrols and transit corridors give narrow paths and doors. Narrow paths and doors: STRONGLY INFERRED from tag names | `/gmgotolocation Castle 0 0 0`, then walk into the hall | 4, 5, 8, 9, 10, 14, 17, 23, 24, 25, 27, 32, 34 |
| S3 Castle Praxis Jaffa guards | 8 Castle, `castle.nav` | 121, 123, 124 (tags `Castle_PrJaffaGuard1`..`3`), 212 (`Castle_Pop_Alpha_WoundedJaffa`) | 160 Praxis Jaffa Guard (E03), n=4 | Four Jaffa in world 8: three guard-tagged and one tagged WoundedJaffa (212, may not be a standing guard). Their position inside the Castle is not read from the tags | `/gmgotolocation Castle 0 0 0`, then find the `Castle_PrJaffaGuard*` tags with the lab-server `entity_query` tool | 1, 10, 11, 12, 13, 21, 25, 30 |
| S4 Castle retrieval units | 8 Castle, `castle.nav` | 90, 98, 106, 111, 114, 254, 259, 278 (tags `Castle_PRU1`..`5`, `Castle_Pop_HallPRU_1` (254), `Castle_Pop_Symbiote_3` (259), `Castle_Pop_FieldW_4` (278)) | 145 Prisoner retrieval unit - Castle (E05 mechanical), n=8 | Mechanical group of eight, spread over the outer PRU posts, the hall, a symbiote room and a field post (from tag names: STRONGLY INFERRED). Tests a non-organic group. | `/gmgotolocation Castle 0 0 0` | 4, 5, 9, 16, 22, 33 |
| S5 Castle Col Marsh pet | 8 Castle, `castle.nav` | 118 (tag `Castle_ColMarsh`) | 10 Col Marsh (pet) (E06), n=1 | A single companion; checks summoned or friendly assister behaviour beside S1-S3 | `/gmgotolocation Castle 0 0 0` | 1, 6, 26, 29 |
| S6 SGC Jaffa group | 58 SGC_W1, `sgc_w1.nav` | 57-58 (`SGC_W1_TacticsJaffa1`..`2`); 59-63 (`ClearJaffa1`..`5`), 65-67 (`GroomJaffa1`..`3`), 69 (`JaffaBomb`), 71 and 77 (untagged) | 34 SGC Jaffa (E03), n=2; 35 SGC Ba'al Jaffa (E03), n=11 | A group of 13 Jaffa in one base; the tactics pair is scripted-spawn, the 11 SGC Ba'al Jaffa rows are set-4; check what `JaffaBomb` (69) is before using it. Group size and cover: STRONGLY INFERRED | `/gmgotolocation SGC_W1 0 0 0` | 1, 10, 11, 12, 13, 14, 16, 21, 25, 26, 27, 29, 30 |
| S7 Harset ring and storage | 57 Harset, `harset.nav` | 225-231 and 234 (template 160), 300 (Hansen), 301 (Jacobs), 302 (Lo'rak), 314 (Storage Lo'taur) | 160 Praxis Jaffa (E03) n=8; 201 Lo'rak (E03); 212 Hansen (E02); 213 Jacobs (E02); 219 Storage Lo'taur (E02) | Mixed humans and Jaffa on the ring level; spawn 314 (Storage Lo'taur) is the storage-room row, and `harset_storagerm.nav` belongs to world 70, which has no spawn row. Ring level is the open ground of the Harset world. Mixed-family group: CURRENT CIMMERIA IMPLEMENTATION; terrain STRONGLY INFERRED. All listed rows are `is_stationary = true` in the seed: they hold position and fire, so this site does not exercise chase pathing | `/gmgotolocation Harset 0 0 0`, then the ring | 1, 2, 9, 10, 11, 12, 24, 25, 26, 27, 29, 30 |
| S8 Harset command centre | 68 Harset_CmdCenter, `harset_cmdcenter.nav` | 340 (Ba'al, 42), 222 (Anat, 43), 349 (Athena, 44), 341 (Anat's Royal Guard, 209), 346 (Blackstock, 214), 348 (Opheltes, 215) | 214 Blackstock, 215 Opheltes (E02); 209 Royal Guard (E03); 42, 43, 44 Goa'uld (E04, passive) | Command room with human and Jaffa guards and a senior group. Only the E02 and E03 rows are combat rows; the Goa'uld rows are passive | `/gmgotolocation Harset_CmdCenter 0 0 0` | 1, 2, 7, 9, 10, 20, 25, 26, 27, 29, 30, 31 (E02 and E03 rows only) |
| S9 Dakara E1 single guard | 61 Dakara_E1, `dakara_e1.nav` | 8007 (`Dakara_E1_Lothta`) | 440 Dakara E1 Loth'ta (E03) | Single Jaffa officer; a one-NPC check on the Dakara navmesh. The other world-61 rows are props or not-NPC rows, except Rak'nor (441, preserve-passive), so 8007 is the only world-61 combat NPC | `/gmgotolocation Dakara_E1 0 0 0` | 1, 2, 4, 6, 10, 11, 29 |

## Notes

1. Spawn ids and templates are read from the seed files; no coordinates are copied. The seed x, y, z values stay in the seed files and in the lab tool.
2. E04 Goa'uld has a world spawn (Harset command centre), but all three rows are passive, so the family has no combat site yet. Combat use needs an assignment packet first. The family is not marked `no world spawn`.
3. E05 organic creatures: `no world spawn`. No organic-creature template appears in any world spawn in the non-debug seed set.
4. Worlds not used as combat sites. Little or no audit-disposition spawn rows: Menfa_Dark (77), Lucia (15), Tollana (19), Beta_Site_Evo_1 (23). Omega_Site (18) and Omega_Site_CmdCenter (80) hold mostly preserve-passive trainers and vendors. Audit rows but not listed as a site: Castle_CellBlock (12, `castle_cellblock.nav`) has 12 NID Guard rows (template 24) and templates 15, 4 and 10; it is not a listed site because S1-S5 already cover families E02, E03, E05 and E06. Add it as a site if a second navmesh for the NID Guard family is wanted.
5. The `Lab steps` use `/gmgotolocation <WorldName> 0 0 0` from `../../../commands.md`. That command takes a world name, not a player name, so `.goto` does not apply. The `0 0 0` entry point may not be the spawn area, so walk from it to the site tag area.
6. The §20.1 scenario numbers follow the order of the list in `../evidence/lomiada-addendum-2026-12-01.txt`. Which scenario a site can exercise is STRONGLY INFERRED from the site type; each scenario still needs a lab run per NPC (§20.2).
