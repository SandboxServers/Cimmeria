# Praxis Jaffa Guard and Lieutenant (NY-08)

> **Campaign**: [npc-combat-v1-2](../../analysis/npc-combat-v1-2/README.md), packet NY-08
> **Date**: 2026-11-28
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only: `SGWGame\CookedPC\Packages\Character\AR_J_Praxis.upk`, the cooked data paks `SGWGame\SourceCache.en-us\*.pak`, and `binaries\SGW.exe` (string search only). No client file was copied into the repo. Repo sources: `db/resources/` seeds, `deprecated/db-monolithic-sql/db-deprecated/resources.sql` (the earliest legacy SQL), `deprecated/python/`, `deprecated/entities-editor/`.
> **Tools**: `tools/upk_parser.py` `PackageReader` plus a throwaway tagged-property decoder (struct arrays and object refs); a throwaway zip walker over the paks (each pak is a plain zip, one entry `_<id>` per XML record). Neither throwaway script is committed.
> **Related**: [organic-creature-assets.md](organic-creature-assets.md), [goauld-and-unas-combat-evidence.md](goauld-and-unas-combat-evidence.md) (Jaffa staff and fist bindings), [npc-combat-reference evidence registry](../../analysis/npc-combat-reference/evidence-registry.md).

Evidence classes, one on every row: **ORIGINAL CLIENT VERIFIED** (read from the shipped client), **EARLIEST LEGACY DATA** (the legacy SQL dump or the legacy Python), **CURRENT CIMMERIA IMPLEMENTATION** (today's seeds), **STRONGLY INFERRED**, **RECONSTRUCTED** (a Cimmeria choice with no original source), **UNRESOLVED**.

## Summary

The client knows the Praxis Jaffa Guard and the Praxis Jaffa Lieutenant as two **names** and two **looks**, and nothing else. The names are texts 8917 and 8918. The Lieutenant's torso part `AR_JM_PT1_PT100PT101PC100PS100` exists in `AR_J_Praxis.upk` and adds two things to the Guard's torso `AR_JM_PT1_PT100`: a shoulder-armour mesh (`JM_Praxis_Shoulders`) and a cape (`JM_Praxis_Cape`) hung on the `Item` socket. The client has no cooked NPC-type table, so it holds no level, faction, ability, weapon, AI or rank for either NPC.

The earliest legacy data has the two templates, 160 (Guard) and 159 (Lieutenant), identical in every gameplay column: level 50 (the importer's unknown-level sentinel), faction 1, event set 570, no ability set, no weapon. Only the name and the torso part differ. Nothing in the legacy Python, the missions or the dialogs gives the Lieutenant a perk. The spawn data places one Lieutenant with three Guards on Castle (a squad) and four Lieutenants (two pairs, about 200 u from the Guards) and eight Guards on Harset.

So the only evidence-backed differences for the Debug Area reference Lieutenant (template 1381) are its name and its torso. Every other difference has no evidence (§ Seed for NY-34).

## Reproduce

1. Texts: open `SourceCache.en-us\TextStrings.pak` as a zip and read entries `_8917` and `_8918`.
2. Torso parts: `pkg = PackageReader("<QA tree>\SGWGame\CookedPC\Packages\Character\AR_J_Praxis.upk"); pkg.parse()`. Decode the tagged properties of exports 18-22 (0-based; property list starts at byte 8 of the serial data). `CompositeMeshes` and `BodySockets` are struct arrays; `CompositeMaterials` holds object refs.
3. Absence checks: grep every pak entry for `Praxis`, `Lieutenant`, `AR_J_Praxis`, and grep `SGW.exe` for `MOBRANK`, `MobRank`, `EMobRank`, `Lieutenant` and `PrJaffa` in ASCII and UTF-16LE.

Check: export 21 decodes to two `CompositeMeshes` entries (`JM_Praxis_TorsoArmor` in slot `TorsoArmor`, `JM_Praxis_Shoulders` in slot `Shoulders`) and one `BodySockets` entry (`Accessory`, `Item`, `JM_Praxis_Cape`).

## 1. Client texts 8917 and 8918

| Field | Value | Class | Source |
|---|---|---|---|
| Text 8917 | "Praxis Jaffa Guard", MonikerName `DN_mb_Castle_PraxisJaffaGuard_30` | ORIGINAL CLIENT VERIFIED | `TextStrings.pak` entry `_8917` |
| Text 8918 | "Praxis Jaffa Lieutenant", MonikerName `DN_mb_Castle_PraxisJaffaGuard_Lt_30` | ORIGINAL CLIENT VERIFIED | `TextStrings.pak` entry `_8918` |
| Seed copies | Same strings | CURRENT CIMMERIA IMPLEMENTATION | `db/resources/Texts/Seed/texts.sql:57153`, `:57155` |
| Legacy copies | Same strings | EARLIEST LEGACY DATA | `resources.sql:123297-123298` |
| Description or tooltip texts | None. These are the only "Praxis Jaffa" texts in the seed and in every pak; "Jaffa Lieutenant" appears nowhere else | ORIGINAL CLIENT VERIFIED | pak grep; `texts.sql` grep |
| Moniker prefix `DN_mb_Castle_` | Display name, mob, Castle zone | STRONGLY INFERRED | sibling Castle monikers, for example 8119 `DN_MB_Castle_NID_Lieutenant_St_4-5`; [H11 worknote](../../analysis/harset-rebuild/worknotes/H11.md) lines 107-109 |
| `_Lt_` | Rank tag in the name only | STRONGLY INFERRED | moniker text |
| `_30` suffix | Probably a level hint (level 30). Conflicts with the seeded level 50, which is the importer's sentinel, not a source value | STRONGLY INFERRED (meaning); the level itself UNRESOLVED | moniker text; sibling `_4-5`, `_4` suffixes |
| CookedDataItems `_8917`, `_8918` | Unrelated items (Nine Peaks Plague Cure, Crystal Key); a separate id space | ORIGINAL CLIENT VERIFIED | `CookedDataItems` pak |

## 2. The Lieutenant torso in `AR_J_Praxis.upk`

All five torso-family BodyComponents exist. The part codes decode as PT100 torso armour, PT101 shirt, PC100 cape, PS100 shoulders (STRONGLY INFERRED from the contents below).

| Export (0-based) | Name | CompositeMeshes (mesh / slot) | CompositeMaterials | BodySockets | Class |
|---|---|---|---|---|---|
| 19 | `AR_JM_PT1_PT100` (Guard) | `JM_Praxis_TorsoArmor` / `TorsoArmor` | `TorsoShirt` → `Praxis_TorsoShirt00_MI` | none | ORIGINAL CLIENT VERIFIED |
| 21 | `AR_JM_PT1_PT100PT101PC100PS100` (Lieutenant) | `JM_Praxis_TorsoArmor` / `TorsoArmor`; **`JM_Praxis_Shoulders` / `Shoulders`** | `TorsoShirt` → `Praxis_TorsoShirt00_MI` | **BodySlot `Accessory`, SocketName `Item`, `JM_Praxis_Cape`, bShareParentAnimTree 1** | ORIGINAL CLIENT VERIFIED |
| 20 | `AR_JM_PT1_PT100PT101PC100` | `JM_Praxis_TorsoArmor` / `TorsoArmor` | shirt | cape on `Item` | ORIGINAL CLIENT VERIFIED |
| 22 | `AR_JM_PT1_PT101` | none | shirt only | none | ORIGINAL CLIENT VERIFIED |
| 18 | `AR_JM_PT1_PC100` | none | none | BodySlot `Cape`, `Item`, `JM_Praxis_Cape` | ORIGINAL CLIENT VERIFIED |

| Field | Value | Class | Source |
|---|---|---|---|
| Supporting assets | SkeletalMeshes `JM_Praxis_Shoulders` (22,466 B) and `JM_Praxis_Cape` (16,527 B); MICs `Praxis_shoulder00_MI`, `Praxis_Cape00_MI`; textures `Praxis_shoulder00_D/N/S`, `Praxis_Cape00_D/N/S/T` | ORIGINAL CLIENT VERIFIED | `AR_J_Praxis.upk` export table |
| Which MIC each new mesh binds | `Praxis_shoulder00_MI` on the shoulders, `Praxis_Cape00_MI` on the cape | STRONGLY INFERRED (by name; the binding is in native mesh serial data that was not parsed) | export names |
| Visual difference | The Lieutenant adds shoulder armour and a cape. Head, hands, belt, legs, base body parts and colours are the same | ORIGINAL CLIENT VERIFIED (parts); the rendered look was not checked in a client | exports above; §3 component lists |
| Legacy look | `body_component_visuals` lists slots {TorsoArmor, Shoulders}, meshes {JM_Praxis_TorsoArmor, JM_Praxis_Shoulders} | EARLIEST LEGACY DATA | `resources.sql:13519`; `body_components` at `:15585`, `:15596` |
| Female variant | Legacy also lists a BS_JaffaFemale index for this part; only the male BodySet was parsed | UNRESOLVED | `resources.sql:15585-15596` |

## 3. Level, faction, weapon, ability, AI and rank

| Field | Guard 160 | Lieutenant 159 | Class | Source |
|---|---|---|---|---|
| Template name | 'Praxis Jaffa Guard' | 'Praxis Jaffa Lieuternant' (sic) | EARLIEST LEGACY DATA | `resources.sql:55360`, `:55361` |
| name_id | 8917 | 8918 | EARLIEST LEGACY DATA | same |
| Torso component | `AR_JM_PT1_PT100` | `AR_JM_PT1_PT100PT101PC100PS100` | EARLIEST LEGACY DATA | same |
| Other components, body set | identical (`BS_JaffaMale`, PB1_PH101, PG1_PG100PB100, PH1_PH100, PL1_PL101, BS_JM base parts) | identical | EARLIEST LEGACY DATA | same |
| Level | 50 | 50 | EARLIEST LEGACY DATA; 50 is the importer's unknown-level sentinel, so the original level is UNRESOLVED | same; [npc-ai-spawn-advisor memory](../../../.claude/agent-memory/npc-ai-spawn-advisor/level-is-hp-and-xp.md) |
| Faction, alignment | 1, 0 | 1, 0 | EARLIEST LEGACY DATA | same |
| event_set_id | 570 | 570 | EARLIEST LEGACY DATA | same |
| ability_set_id | NULL | NULL | EARLIEST LEGACY DATA | same |
| ability_set_id today | 4 | 4 | CURRENT CIMMERIA IMPLEMENTATION (set by H11, `H11.md:175`) | `entity_templates.sql:324`, `:335` |
| Weapon component today | `WP-Jaffa.WP_Staff_Plasma_4A` | same | RECONSTRUCTED (NC-22; not in the legacy rows) | `entity_templates.sql:324`, `:335`; [evidence registry](../../analysis/npc-combat-reference/evidence-registry.md) lines 60-62 |
| weapon_item_id | NULL | NULL | EARLIEST LEGACY DATA and CURRENT CIMMERIA IMPLEMENTATION | same |
| Rank column | none: no template table, legacy or current, has a rank column | same | EARLIEST LEGACY DATA | `resources.sql` and `entity_templates.sql` column lists |
| `EMobRank` enum | Animal 1, Standard 2, EliteAnimal 3, StandardElite 4, NamedRare 5, Boss 6. Defined, but referenced by no table column and no `.def` property | same | EARLIEST LEGACY DATA (enum exists); its use for these NPCs UNRESOLVED | `deprecated/entities-editor/editor/enumerations.xml:455-465`; `db/resources/AI/Types/EMobRank.sql` |
| Rank or Lieutenant logic in legacy Python | none: no hit for Lieutenant, Praxis template ids or `AR_JM_PT1`; Praxis appears only as an alignment and faction-reaction label | same | EARLIEST LEGACY DATA | `deprecated/python/` grep; `cell/commands/Entity.py:466`, `:488` |
| Client NPC-type data | none: no cooked pak lists NPC types (paks are Behavior, Blueprints, CharCreation, Abilities, Containers, Dialogs, Effects, Items, KismetSeq/SetEvent, Missions, Stargates, Disciplines, Interactions, InteractionSet, Paradigm, Sciences, WorldInfo, ErrorStrings, SpecialWords, TextStrings). `AR_J_Praxis` is in no pak | n/a (client-wide) | ORIGINAL CLIENT VERIFIED | pak listing and grep |
| Rank strings in the executable | `MOBRANK`, `MobRank`, `EMobRank`, `Lieutenant`, `PrJaffa`: zero hits, ASCII or UTF-16LE | n/a (client-wide) | ORIGINAL CLIENT VERIFIED | `binaries\SGW.exe` byte search |
| Original level, faction, ability, weapon, AI, HP of either NPC | not recoverable from the client or the legacy data | not recoverable | UNRESOLVED | all of the above |

### Missions and dialogs

| Field | Value | Class | Source |
|---|---|---|---|
| Missions naming either template or text 8917/8918 | none, in the seed or the cooked Missions pak | ORIGINAL CLIENT VERIFIED (pak); CURRENT CIMMERIA IMPLEMENTATION (seed) | pak grep; `db/resources/` grep |
| Generic "Jaffa guard" mentions | missions 1528 'Secure Ba'al's Escape' (objective 5251), 1578 'Temple of Ammit' (steps 4666, 4668; objective 5396), 543 'Investigate Experiments' (step 1890); none is a Castle or Harset Praxis mission | CURRENT CIMMERIA IMPLEMENTATION | mission seeds |
| Generic "Praxis members" | Harset missions 1363 "Prudence" ("Tag Praxis members with the Miniature Dart Gun") and 1375 "Moles" ("Speak to Praxis Members"); neither names a Guard or Lieutenant | ORIGINAL CLIENT VERIFIED | cooked Missions pak |
| "Ra's Jaffa lieutenants" | dialogs 1061, 1253; unrelated to Praxis | ORIGINAL CLIENT VERIFIED | cooked Dialogs pak |
| Interaction | the Lieutenant has no static interaction type; a 2026-09-18 playtest recorded 4 interact attempts with none | CURRENT CIMMERIA IMPLEMENTATION | `docs/analysis/playtests/2026-09-18-colo-castle/appendix-session-timeline.md:111` |

### Other templates that wear the Lieutenant torso

| Template | Name | Class | Source |
|---|---|---|---|
| 97 | 'Praxis Jaffa' (faction 10, level 1, no weapon) | EARLIEST LEGACY DATA | `resources.sql:55301`; `entity_templates.sql:191` |
| 128 | 'Praxis Jaffa 1 Female' | EARLIEST LEGACY DATA | `resources.sql:55332`; `entity_templates.sql:253` |
| 163 | 'Petbe' (with PB1_PH100) | EARLIEST LEGACY DATA | `resources.sql:55368`; `entity_templates.sql:372` |
| 200, 201, 209 | H11 Harset clones (Mala'c, Anat's Royal Guard) | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql:684`, `:696`, `:776` |
| 221 | 'Petbe (hostile)' | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql:791` |
| 352 | Prime pet (class 'pet', name_id 28892) | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates.sql:1182` |
| 1470, 1487, 1488, 1492, 1513 | Debug Area visual lineup | CURRENT CIMMERIA IMPLEMENTATION | `entity_templates_debug_area_lineup.sql:180-267` |

The Lieutenant torso is a shared Praxis officer look, not a part unique to template 159 (EARLIEST LEGACY DATA, rows above).

## 4. World spawns of 159 and 160

The client maps hold no spawn actors; the spawn rows come from the external `Spawn List(1).xls` ([external-data-analysis.md](../../content/external-data-analysis.md) lines 244-249). The legacy SQL rows at `resources.sql:87903-87979` carry the same coordinates as today's seed.

| Spawn | World | Template | Position (x, y, z) | Role | Class | Source |
|---|---|---|---|---|---|---|
| 121 'Castle_PrJaffaGuard1' | 8 Castle | 160 | 786.97, 55.30, 517.01 | squad member | EARLIEST LEGACY DATA (role STRONGLY INFERRED) | `spawnlist.sql:269` |
| 119 'Castle_PrJaffaLieuternant' | 8 Castle | 159 | 809.02, 55.21, 514.41, heading 0.3 | squad leader: one Lieutenant within about 22 u of three Guards | EARLIEST LEGACY DATA (role STRONGLY INFERRED) | `spawnlist.sql:273`; navmesh component 116 per [CS-04bD2a](../../analysis/castle-continuation/worknotes/CS-04bD2a.md) line 217 |
| 123 'Castle_PrJaffaGuard2' | 8 Castle | 160 | near 119 | squad member | EARLIEST LEGACY DATA | `spawnlist.sql:275` |
| 124 'Castle_PrJaffaGuard3' | 8 Castle | 160 | near 119 | squad member | EARLIEST LEGACY DATA | `spawnlist.sql:277` |
| 212 'Castle_Pop_Alpha_WoundedJaffa' | 8 Castle | 160 | Cimmeria placement | narrative-only wounded Jaffa | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist.sql:660-670` |
| 232, 233 | 57 Harset | 159 | z ≈ -188 | side-by-side pair (x +4.7 and -5.1, same heading) | EARLIEST LEGACY DATA (coordinates); role STRONGLY INFERRED | `spawnlist.sql:317`, `:325` |
| 235, 236 | 57 Harset | 159 | z ≈ -231, headings π/2 and 3π/2 | pair facing each other (x -4.4 and 4.3) | EARLIEST LEGACY DATA (coordinates); role STRONGLY INFERRED | `spawnlist.sql:335`, `:337` |
| 225-231, 234 | 57 Harset | 160 | z 11-22 | eight Guards | EARLIEST LEGACY DATA | `spawnlist.sql:411-425` |
| Harset `is_stationary true`, `respawn_secs 30` | 57 Harset | 159, 160 | | | CURRENT CIMMERIA IMPLEMENTATION (H13; the legacy rows have no tags) | `spawnlist.sql` Harset rows |
| 14303 'DebugArea_Ref_JaffaGuard' | 1300 Debug Area | 1380 | x 40, respawn 20 | reference range | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql:16` |
| 14304 'DebugArea_Ref_JaffaLieutenant' | 1300 Debug Area | 1381 | x 40, respawn 20 | reference range | CURRENT CIMMERIA IMPLEMENTATION | `spawnlist_debug_area_reference.sql:17` |

No spawn row, tag or patrol gives the Lieutenant a behaviour of its own (EARLIEST LEGACY DATA). That it leads the Guards around it is a reading of the placement only (STRONGLY INFERRED); no data links the squad.

## 5. What is left open

| Question | Class | What would settle it |
|---|---|---|
| Original level of either NPC (`_30` hint versus sentinel 50) | UNRESOLVED | a server-side data dump, or a 2009 capture of `onLevelUpdate` for these entities |
| Whether the Lieutenant had a rank (`EMobRank` StandardElite or similar), extra HP or extra abilities | UNRESOLVED | the original server's mob table; nothing client-side carries it |
| Female Lieutenant look | UNRESOLVED | decode the BS_JaffaFemale parts of `AR_J_Praxis.upk` |
| Which MIC each new mesh binds | STRONGLY INFERRED | parse the SkeletalMesh native serial data |
| Rendered look in the client | not checked | a lab screenshot of templates 160 and 159 side by side |

## Seed for NY-34

Template 1381 today (`db/resources/Entities/Seed/entity_templates_debug_area_reference.sql:13`, CURRENT CIMMERIA IMPLEMENTATION) is template 1380 with name_id 8918 and template_name 'DebugArea Ref Praxis Jaffa Lieutenant'. It wears the Guard torso `AR_J_Praxis.AR_JM_PT1_PT100`.

| Column | Value for 1381 | Class | Source |
|---|---|---|---|
| `components` torso entry | `AR_J_Praxis.AR_JM_PT1_PT100PT101PC100PS100` in place of `AR_J_Praxis.AR_JM_PT1_PT100`; every other entry unchanged | ORIGINAL CLIENT VERIFIED (part exists, adds shoulders and cape) and EARLIEST LEGACY DATA (159 wears it) | `AR_J_Praxis.upk` export 21; `resources.sql:55361` |
| `name_id` | 8918 (already set) | ORIGINAL CLIENT VERIFIED | `TextStrings.pak` `_8918` |
| `level` | no evidence: legacy 159 and 160 are both 50 (the sentinel) | UNRESOLVED | `resources.sql:55360-55361` |
| `faction`, `alignment` | no evidence of a difference | EARLIEST LEGACY DATA (identical) | same |
| `ability_set_id` | no evidence of a difference | EARLIEST LEGACY DATA (both NULL) | same |
| weapon component, `weapon_item_id` | no evidence of a difference | EARLIEST LEGACY DATA (identical) | same |
| `event_set_id` | no evidence of a difference | EARLIEST LEGACY DATA (both 570) | same |
| AI, aggro, move speed, respawn, HP, rank | no evidence | UNRESOLVED | §3 |

Per D-NY6, NY-34 should change only the torso entry. Any further Lieutenant difference would be RECONSTRUCTED and needs its own decision; this packet proposes none.
