# NPC combat master: aggro presentation registry, per family

> Type: reference. Audience: NM-S03 (aggro presentation implementation, gated), the owner at the NM-S03 gate, and the NM-D24 dossier. Packet: NM-S02 (Wave H2). Inputs: [re/state-transitions-aggro.md](../re/state-transitions-aggro.md) (NM-S01, closing table § 6) and [roster-owners.md](roster-owners.md) (family owner map). Last updated: 2026-12-01.

## Summary

- **Every combat family has a row in § 1.** Source is `original asset` for 3 families (Human, Jaffa, Goa'uld: an equip cue only, no alert or taunt clip), `donor` for none, and `none` for the other 14 rows. Those 14 go to the no-evidence table in § 3.
- **No family has an original alert, notice, aggro, taunt or roar clip, and no family has an original aggro sound.** The only presentation the QA build shows per NPC is the stance change (`BSF_InCombat`) and, for three families, a weapon equip cue. S01 found no per-family aggro clip in the three AnimSet trees searched by keyword only (S01 Open items).
- **D-NM39 is not decided here.** Where the original shows nothing, this registry only lists the families. Whether to reconstruct a reaction (donor one-shot, bark) or show only the stance change is an owner decision, `BlockedDecision (owner)`, to be asked at the NM-S03 gate per NPC. Nothing in this file chooses either option.
- **Peaceful NPCs are listed in § 2** from the seed `interaction_type` bits and the `aggression_override` values. The NM-D05 guard test covers only templates 69 and 63861.

## Labels and search status

Evidence classes follow contract C2 and contract C18 (C18 rows say which historical class sits behind a claim). No row here carries a C2 label above STRONGLY INFERRED. The searches are those of NM-S01: the three client AnimSet trees (names and lengths), the FMOD sound inventory ([re/sound-inventory.md](../re/sound-inventory.md)), and the Kismet event names, each by keyword (`Alert`, `Notice`, `Aggro`, `Taunt`, `Roar`, `Draw`, `Equip`). Their C15 status is `not searched exhaustively` or `not found by the searches performed`, as S01 § 6 records per row. The seed and code facts in §§ 2 and 3 are read from `db/resources/` and `crates/` in this packet (C15: searched by file and grep; not exhaustive over every spawn).

Status for every row: `TEST ONLY / NOT TESTED LIVE`. No aggro presentation has been observed in the game by this packet.

## 1. Entering-combat presentation, one row per family

Columns: family (templates, as in S01 § 6); entering-combat presentation (clip, sound, effect, bark, stance); source (`original asset`, `donor` (name), `none`); trigger; replicated how; evidence class (C2 label and C18 class where a historical source is involved); C17 stage reached (stage 1 = research complete for the row; stage 2 = original asset verified, reached only where a row has an original asset; stages 3-10 not reached here). Each Evidence-class cell names the C18 class first, then the C2 label, then the C15 status copied from S01 § 6.

Shared facts for every row, so the rows do not repeat them: the stance is `BSF_InCombat`, set by `crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs` when the NPC enters Fighting (CURRENT CIMMERIA IMPLEMENTATION). It reaches the client as a state-field update, and the client reaches `UpdateCombatStanceWeaponSet` 0x00e7b4c0 in `onStateFieldUpdate` (ORIGINAL CLIENT VERIFIED for the function, as S01 § 2 cites it). The server-chosen Engage Music cues 5005 and 5012 are bound in data but not sent by the current server, and their original send is UNRESOLVED (S01 § 6).

| Family (templates) | Entering-combat presentation | Source | Trigger | Replicated how | Evidence class | C17 stage |
|---|---|---|---|---|---|---|
| Human (24 NID Guard and similar) | stance re-key; weapon equip cue `HM-Equip_*`; no alert clip (`xShout` avatar clip not bound per S01) | `original asset` (equip cue only) | state change to Fighting (stance); weapon set on the stance update | stance field update, then `UpdateCombatStanceWeaponSet` (client side) | Original client asset verified (equip cue `HM-Equip_*`) and Original executable behaviour statically verified (stance edge): ORIGINAL CLIENT VERIFIED; alert clip: Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not searched exhaustively` | 2 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Jaffa | stance re-key; `JF-Equip_*` | `original asset` (equip cue only) | state change to Fighting | as above | Original client asset verified (equip cue `JF-Equip_*`) and Original executable behaviour statically verified (stance edge): ORIGINAL CLIENT VERIFIED; alert clip: Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 2 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Unas (105-110, 132-137) | `BSF_InCombat` edge only; body rig not traced | `none` | state change to Fighting | stance field update | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed`; body rig: Unresolved | not reached (open: body rig not traced) |
| Goa'uld (210, 1404, 1545) | stance re-key; ribbon weapon `GA-Equip_Ribbon_*`; ribbon `arm` sound through the weapon KD | `original asset` (equip cue and sound) | state change to Fighting; ribbon cue on the weapon set | as above | Original client asset verified (equip cue, C15 `confirmed original asset`) and Original executable behaviour statically verified (stance edge): ORIGINAL CLIENT VERIFIED; alert clip: Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 2 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Ashrak (211) | stance re-key; blade weapon | `none` | state change to Fighting | stance field update | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence of an alert clip), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| DroneTank / retrieval unit (4, 145, 1563) | state bit only | `none` | state change to Fighting | stance field update | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence, `MOB_CA_DroneTank` has no alert clip), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Malfunctioning Drone (69, 1396) | state bit only | `none` | state change to Fighting (1396 is the hostile variant; 69 is peaceful, § 2) | stance field update | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence; `mob_caDroneFlyer` has idle and hover, no alert), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Ancient Drone (81) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence; no FMOD bank), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| BattleWalker (70) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence; no FMOD bank), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Straegis Beacon (77) | wake clips exist, untriggered (`Activate`, `Wakeup_*`, not aggro-named; [mechanical-unfold.md](../re/mechanical-unfold.md)) | `none` (for aggro) | not applicable | not applicable | Original client asset verified (clips present, not aggro-named): ORIGINAL CLIENT VERIFIED; C15 `available but not activated` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Straegis Fighter (78), Titan (79) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence; no FMOD bank), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Carnosaur (71) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Lenny (73, 1557) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| AMBRat (74), Rhinolion (75), Twilla Tree (80) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| ScavDog (76) | none; `mob_scav` has attack, breathe and shake, no alert | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Android (1562) | none; `MOB_AN_Android` holds no sequences | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Microwave Emitter deployable (400) | none | `none` | not applicable | not applicable | Not implemented in the inspected original build (QA `Working\SGWGame`): ORIGINAL CLIENT VERIFIED (absence), C15 `not searched exhaustively` | not reached (open: C15 not searched exhaustively) |
| Pets and summons (10, 350-353) | stance re-key where humanoid | `none` | state change to Fighting | stance field update | Current Cimmeria implementation (stance); Not implemented in the inspected original build (QA `Working\SGWGame`) (clip): ORIGINAL CLIENT VERIFIED (absence), C15 `not found by the searches performed` | 1 (2026-12-01, [state-transitions-aggro.md § 6](../re/state-transitions-aggro.md)) |
| Asgard (no audit row in roster-owners) | not in S01 § 6 | `none` | not applicable | not applicable | Unresolved: UNRESOLVED (not researched; preserve passive per S01 § 6) | not reached |

Notes for the table:

- **Source `donor`** is empty. No family has a donor reaction chosen; a donor is a reconstruction, which D-NM39 decides (owner).
- **Trigger** for every row is the state change to Fighting. "First target" and "first damage" are not verified for any family, so they are not used.
- **Replicated how** names the property or path only. Whether the client plays the equip cue on the stance update or on the weapon set is not traced beyond S01 § 2.
- **Stage 2** means the original asset is verified for the equip cue. It does not mean an aggro reaction is verified. Stage 2 is not reached for any alert, notice or taunt clip, because none was found.

## 2. Must stay peaceful

Every NPC class below must never be presented as aggressive. The seed `interaction_type` bits (`crates/entity/src/interaction_flags.rs`) mark a service; faction 1 means not hostile (`HOSTILE_FACTION` is 10 in `crates/cell-world/src/cell/combat/faction_reaction.rs:30`; the aggression levels are `MobAggression` in `crates/entity/src/cell_entity/aggression.rs`: `Hostile = 1`, `Neutral = 3`, `Friendly = 4`, and `Default = 5` is treated as not hostile). Every row below has faction 1 in its seed row, except where a note says otherwise; the normal-loot rows have no faction (NULL). Evidence for all rows: CURRENT CIMMERIA IMPLEMENTATION (`db/resources/Entities/Seed/`); the line numbers are the template INSERT line.

| Class | Bit (name, value) | Templates (file:line) | Note |
|---|---|---|---|
| Vendor, general | `INT_VENDOR_GENERAL` 65536 | 300 (`entity_templates.sql:1089`), 314 (`:1205`), 415 (`:1177`) | none |
| Vendor, armour or weapons or consumables or craft | 8192, 16384, 32768, 262144, 524288, 1048576, 2097152 | 1302 (49152: weapons and armour, `entity_templates_debug_area_plaza.sql:43`); 1610-1616 (49152, `entity_templates_debug_area_armory.sql:3-9`); 63812-63828 and 63831-63854 (`entity_templates_union_omega.sql:29-32, 37-40, 45-48, 54-57, 63-74, 79, 107-110, 115-122`; every row faction 1, no ability set) | union omega rows are RECONSTRUCTED shapes per their seed comments; the bit is CURRENT CIMMERIA IMPLEMENTATION |
| Organisation registrar | `INT_ORGANIZATION` 64 | 330 (`entity_templates.sql:1349`), 331 (`:1350`), 63811 (`union_omega.sql:24`), 63830 (`:25`) | none |
| Trainer | `INT_TRAINER` 128 | 301 (`entity_templates.sql:1097`), 360 (`:1274`), 1300, 1301 (`debug_area_plaza.sql:24, 33`), 1590-1595 (`debug_area_lineup.sql:475-485`), 63804-63808 (`entity_templates_union_omega.sql:84-88`), 63829 (`:98`), 63809 (`:106`) | 360 is the pet trainer. Template 360 has spawn 450 in the debug hub (seed comment, `entity_templates.sql:1263`) |
| Banker | `INT_BANKER` 2 | 370 (`entity_templates.sql:1292`), 371 (`:1310`), 372 (`:1311`), 63810 (`union_omega.sql:23`) | `spawn.rs` maps `INT_BANKER` to a `Banker` service (`crates/cell-world/src/cell/space_manager/spawn.rs:455`); `INT_AUCTION` maps to an `Auctioneer` in the same function |
| Auction | `INT_AUCTION` 4 | 305 (`entity_templates.sql:1369`) | none |
| Quest giver (non-story mission available) | `INT_NON_A_STORY_MISSION_AVAILABLE` 134217728 | 260 (`entity_templates.sql:1064`, ability set 3), 302 (`:1106`), 390 (`:1327`), 63855 (`union_omega.sql:93`) | 260 (Sgt. Kaerlia) carries ability set 3, and the seed comment says "she never fights" (`:1060-1061`). This is the one service template with a set; it is kept peaceful by the seed comment only, not by a test |
| Mission world object | `INT_MISSION_WORLD_OBJECT` 1073741824 | 19 templates: 445-448 (`entity_templates_dakara_e1.sql:129, 132, 135, 138`) and 2320-2326, 2328-2335 (`entity_templates_beta_e1.sql:100, 105, 110, 115, 120, 125, 130, 135, 140, 146, 151, 156, 164, 169, 177`); all faction 1 | not a talking NPC; listed so NM-S03 can exclude them. faction 1 on all 19 |
| Normal loot (corpse bit, not a service) | `INT_NORMAL_LOOT` 4611686018427387904 | 304 (`entity_templates.sql:1125`), 410 (`:1155`), 416 (`:1179`); faction NULL, not 1 | not a service. Listed so the bit is not mistaken for a quest bit |

Spawn-level overrides. `aggression_override` is the spawn-row override (`spawnlist.aggression_override`, NA13). The value 3 is `Neutral`, which fights back only when attacked. 105 spawns set override 3, all on faction-10 templates: 101 in `spawnlist_debug_area_npcs.sql` (first at the `Yard` and roster blocks; the header comment is at line 15), 2 in `spawnlist_debug_area_combat.sql`, and 2 in `spawnlist.sql:84` (spawn 20, template 15) and `spawnlist.sql:97` (spawn 10, template 4), so the override is a debug-area device, not a peaceful marker (`spawnlist_debug_area_npcs.sql` has 118 lines that name the override; a comment there, at `spawnlist_debug_area_npcs.sql:15`, says "aggression_override 3 (NEUTRAL) so walking the line pulls nothing"). Spawn 360 (template 260, `spawnlist.sql:1074`) sets no `aggression_override` (its 30 is `respawn_secs`); its peace is the seed comment only (see the note on 260).

Peaceful guard. The NM-D05 test (`crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/peaceful_guard.rs`) pins templates 69 (drone, faction 1, set 373) and 63861 (ambient Free Jaffa Warrior, faction 1, no set) as peaceful. It covers no service template above. TEST ONLY / NOT TESTED LIVE.

## 3. No evidence (families with source `none`)

These families have source `none` in § 1. Each goes to D-NM39 at the NM-S03 gate. This packet makes no choice for any of them.

| Family (templates) | Searched in | Owner decision needed |
|---|---|---|
| Unas (105-110, 132-137) | S01 § 6 | D-NM39, per NPC or per family |
| Ashrak (211) | S01 § 6 | D-NM39 |
| DroneTank / retrieval unit (4, 145, 1563) | S01 § 6 | D-NM39 |
| Malfunctioning Drone (69, 1396) | S01 § 6; 69 is peaceful (§ 2), so the question is only for 1396 | D-NM39 for 1396; none for 69 |
| Ancient Drone (81) | S01 § 6 | D-NM39 |
| BattleWalker (70) | S01 § 6 | D-NM39 |
| Straegis Beacon (77) | S01 § 6 (wake clips exist, not aggro-named) | D-NM39 |
| Straegis Fighter (78), Titan (79) | S01 § 6 | D-NM39 |
| Carnosaur (71) | S01 § 6 | D-NM39 |
| Lenny (73, 1557) | S01 § 6 | D-NM39 |
| AMBRat (74), Rhinolion (75), Twilla Tree (80) | S01 § 6 | D-NM39 |
| ScavDog (76) | S01 § 6 | D-NM39 (first candidate for the dossier, NM-D24) |
| Android (1562) | S01 § 6 | D-NM39 |
| Microwave Emitter deployable (400) | S01 § 6 (`not searched exhaustively`) | D-NM39 |
| Pets and summons (10, 350-353) | S01 § 6 (stance only) | D-NM39 |
| Asgard | not in S01 § 6 | D-NM39, after an audit row exists |

D-NM39 is listed in [README.md](../README.md) as `BlockedDecision (owner)`, asked at the NM-S03 gate per listed NPC. This registry records the evidence; the owner records the decision.

## Open items

- **Equip-cue answer (NM-S03a, 2026-12-05).** The documented body of `UpdateCombatStanceWeaponSet` (`0x00e7b4c0`) swaps AnimSets and re-resolves the AnimTree and calls no weapon Kismet cue; its callees `0x00e79fc0` and `0x00608320` were decompiled by a read-only headless Ghidra run on 2026-12-05: no Kismet or sequence call in either body (answer no; `0x00608320` makes an unresolved virtual call). So the families are not `own` with route `already sent`: STRONGLY INFERRED, not verified. See [aggro-donors.md § 2](aggro-donors.md#2-the-equip-cue-question-s01--2-open-item).
- **Equip cue class.** Whether `HM-Equip_*`, `JF-Equip_*` and `GA-Equip_Ribbon_*` count as an aggro reaction is not decided here; the owner decides at the NM-S03 gate. They are listed as equip cues only.
- **Engage Music cues 5005 and 5012.** Bound in data, not sent by the current server; original send UNRESOLVED (S01 § 6, Open items).
- **Asgard.** No audit row in [roster-owners.md](roster-owners.md); no family row beyond "not reached".
- **Kaerlia (260).** Her peace rests on a seed comment and her ability set; no test pins it. NM-S03 should decide whether she needs a guard.
- **Spawn-level coverage.** The 844 `INSERT INTO spawnlist` statements of `db/resources/Worlds/Seed/spawnlist*.sql` were joined to templates; the join is by template id, not by world.
