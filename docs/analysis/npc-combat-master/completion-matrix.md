# NPC combat master: completion matrix

> Handoff 11: a template-level matrix so that no combat NPC is silently omitted. Rows: [completion-matrix-world.md](completion-matrix-world.md) (138 templates) and [completion-matrix-debug-area.md](completion-matrix-debug-area.md) (110 templates). Ledger: [README.md](README.md).

This first version is read from the seeds only: every template row of `db/resources/Entities/Seed/entity_templates*.sql` with an NPC-like class (247 rows: 241 mobs, 4 pets, one `being`, one `spawnable` object). It is **not** an audit: nothing in it is ORIGINAL CLIENT VERIFIED yet. **Known scope gap:** the matrices name only `entity_templates.sql`, `entity_templates_dakara_e1.sql` and the `entity_templates_debug_area_*.sql` files. `entity_templates_tollana.sql` (420 `Tollana - Capt. Copplemann`, class `mob`; 421 `Tollana - Food Duplication Unit`, class `being`) matches the glob but has no row, and `entity_templates_union_omega.sql`, `entity_templates_sgc_w1_union.sql`, `entity_templates_beta_e1.sql` and `entity_templates_beta_e1_life.sql` are unchecked. NM-E01 adds the missing rows (or records a template as not NPC-like) and recounts the totals. NM-E01 revalidates it against the repository and the earlier inventories; NM-E02..E06 replace the cells with audited values family by family; NM-G01 adds automated status; NM-G04 adds live UAT status.

A template counts as complete only by handoff 16 (Definition of Done): correct appearance, no T-pose, idle and movement, hostility, role and abilities, target acquisition, facing and aiming, distance, attack animation, effects, audio where original resources exist, synchronisation, hit reactions, death, cleanup, target frame, combat log, respawn and reset, automated coverage, integrated testing and manual sign-off. Damage without recognisable presentation is not complete; an intermittent feature is not reliable; a server-only fix that needs a client patch stays incomplete.

## Columns

| Column | Handoff 11 field | Source now | Evidence class now |
|---|---|---|---|
| Tid, Template name | Template ID and display name | `entity_templates` | CURRENT CIMMERIA IMPLEMENTATION |
| (name text) | Original name evidence | `name_id` text id only; the text itself is not checked | UNRESOLVED (NM-E01) |
| Fam | NPC family | body prefix (heuristic) | STRONGLY INFERRED; NM-E01 confirms |
| Host fac | Faction and hostility | faction id; H = 10 reads HOSTILE, F = 1 or 3 FRIENDLY, N = none, ? = other (`docs/gameplay/npc-ai.md`); per-spawn overrides not read | CURRENT CIMMERIA IMPLEMENTATION |
| Lvl | Level and original statistics | level only | stats UNRESOLVED (family audit) |
| Body | Model, appearance components and BodySet | body set package | components UNRESOLVED (family audit) |
| Weapon | Equipped weapon | weapon item package | CURRENT CIMMERIA IMPLEMENTATION |
| Set: abilities | Existing ability set, individual abilities | `ability_set` rows | evidence UNRESOLVED (NM-E01 registry) |
| Ev, Pres | Event sets, sequence IDs and presentation overrides | event set id; count of `npc_ability_presentation` rows | sequences UNRESOLVED (binding packet) |
| Reach m | Attack range | `npc_melee_reach.reach_m` | CURRENT CIMMERIA IMPLEMENTATION |
| Spawns world:n | World and spawn locations | `spawnlist*` (world 1300 is the Debug Area) | CURRENT CIMMERIA IMPLEMENTATION |
| UAT PR #2100 | Live UAT status | [evidence/uat-row-reconciliation.md](evidence/uat-row-reconciliation.md): PASS, FAIL, NT counts and the spawn | Current Cimmeria runtime observed (tester) |
| Audit, bindings | Required fixes; current implementation status | the family audit packet and the binding-registry packet | - |

Fields not shown as columns, and the packet that resolves each:

| Handoff 11 field | Resolved by |
|---|---|
| Combat role; ranged and melee behaviour; movement policy; cover behaviour | family audit (NM-E02..E06), using NM-B04, B06 |
| Mission and script dependencies | NM-E01 (seeds), then the family audit |
| Original evidence for the abilities | NM-E01 (`registry/ability-evidence.md`), NM-E07 proposals |
| Available attack animations; hit and death animations | binding packet (NM-C02, C03, C04), NM-C05, C10 |
| Effects and sounds | binding packet; NM-C08, C09 |
| Client compatibility and missing resources | NM-C12 (`client-patch-requirements.md`), NM-C09 missing list |
| Evidence classification | every packet, per field (C2) |
| Automated test status | NM-G01 (`test-coverage-matrix.md`) |
| Live UAT status after the fixes | NM-G04 |

## Families

| Family | Templates | Audit | Bindings |
|---|---|---|---|
| Humans (armed and unarmed) | 56 | NM-E02 | NM-C04 |
| Jaffa | 140 | NM-E03 | NM-C04 |
| Goa'uld and lords | 6 | NM-E04 | NM-C04 |
| Mechanical | 18 | NM-E05 | NM-C02 |
| Organic creatures | 15 | NM-E05 | NM-C03 |
| Pets and companions | 5 | NM-E06 | NM-C04 |
| Children and training dummies | 6 | NM-E06 | NM-C04 |
| Objects (not combat; listed so nothing is omitted) | 1 | NM-E06 | - |

A shared family pipeline does not prove a template: each template keeps its own row and its own acceptance criteria (handoff 11).

## The tested roster

The 22 NPCs of the PR #2100 UAT with their row counts. Each row's finding and packet: [evidence/uat-row-map-1.md](evidence/uat-row-map-1.md), [-2](evidence/uat-row-map-2.md), [-3](evidence/uat-row-map-3.md).

| Spawn | NPC | Template | UAT | Status |
|---|---|---|---|---|
| 14320 | Straegis Titan | 79 | P0 F0 NT25 | Not tested |
| 14345 | Straegis Fighter | 78 | P8 F7 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14346 | Straegis Beacon | 77 | P12 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14360 | Bewaffneter Mensch – NEU | 1395 | P18 F2 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14361 | Jaffa mit Stabwaffe – NEU | 34 | P16 F5 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14362 | Goa'uld Ashrak Assassin – NEU | 211 | P9 F11 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14363 | Unbewaffneter Bull Jaffa – NEU | 82 | P17 F1 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14364 | Feindliche Malfunctioning Drone – NEU | 1396 | P10 F7 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14340 | AMBRat | 74 | P10 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14341 | Carnosaur | 71 | P10 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14342 | Rhinolion | 75 | P9 F5 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14343 | Lenny | 73 | P10 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14344 | Twilla Tree | 80 | P10 F7 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14348 | BattleWalker | 70 | P9 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14349 | Ancient Drone | 81 | P8 F5 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14347 | Friedliche Malfunctioning Drone | 69 | P3 F0 NT0 | Current Cimmeria runtime observed: no FAIL; needs NM-G04 after waves A-D |
| 14300 | NID Guard | 24 | P8 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14301 | Prisoner Retrieval Unit | 4 | P5 F2 NT1 | Current Cimmeria runtime observed: FAILs open |
| 14302 | ScavDog | 76 | P5 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14303 | Praxis Jaffa Guard | 1380 | P9 F5 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14304 | Praxis Jaffa Lieutenant | 1381 | P10 F4 NT0 | Current Cimmeria runtime observed: FAILs open |
| 14321 | Horden | 72 | P5 F2 NT0 | removed (D-NM12, NM-D14); was: Current Cimmeria runtime observed: FAILs open |

No template is complete: every tested NPC either has FAIL rows or was rated before the shared fixes of waves A-C (handoff 9: no NPC is marked complete until fully verified).
