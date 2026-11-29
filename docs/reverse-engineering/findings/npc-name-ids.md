# Client name texts for the nameless NPC templates (NY-07)

> **Campaign**: [npc-combat-v1-2](../../analysis/npc-combat-v1-2/README.md), packet NY-07 (README finding F4, decision D-NY5)
> **Date**: 2026-11-28
> **Sources**: the client's shipped `TextStrings.pak` (CacheLibrary category 10, the archive `onBeingNameIDUpdate` `0x00e02980` reads), opened read-only with Python `zipfile`. The repo copy `data/cache/TextStrings.pak` is byte-identical to the client's `SGWGame/SourceCache.en-us/TextStrings.pak` (SHA-256 `E004BD6B…3BF0F0`, 29,127 entries keyed `_<id>`, each a `COOKED_TEXT` element with `Text`, `MonikerName` and `MonikerID`). The client UI Lua (`SGWGame/Content/UI/Core/ChatWindow/ChatEvents.lua`) was read in the owner's QA client, beside `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`. No Ghidra or x64dbg run: the binary path is already recovered in [npc-unknown-ability-id.md](npc-unknown-ability-id.md) §1.2. No client file was copied into the repo.
> **Related**: [npc-unknown-ability-id.md](npc-unknown-ability-id.md) (K26, the name path), [scavdog-combat-assets.md](scavdog-combat-assets.md), [horden-assets.md](horden-assets.md).

## Summary

Three of the eight templates have a client text that names them exactly: template 4 (`6968` "Prisoner Retrieval Unit"), template 207 (`8404` "Jaffa Volunteer") and template 220 (`8430` "Lethander's Contact"). The Jaffa guards 160/159 (and their Debug Area copies 1380/1381) already point at correct texts (`8917`, `8918`). Template 4's current `name_id` `7599` is a real client entry whose `Text` is empty: it is the `_SCRIPTED` twin of `6968`.

There is no client text for "Horden" (template 72) or for "ScavDog"/"Scav Dog" (template 76). The only BattleWalker text (`7480`, moniker `DN_Mb_Test_BattleWalker`) is empty, so template 70 has no usable text either. The nearest creature text to the ScavDog is `6971` "Guard Dog", a Cellblock mob moniker; it is a candidate, not evidence. Template 1569 is not nameless: it carries the Debug Area lineup label as a literal.

A literal name does reach the combat log: `unitName` reads the same `GameBeing+0x10c` string that `onBeingNameUpdate` writes. In Cimmeria the literal lives in `entity_templates.display_name`; the `name` column is never read.

## Evidence classes

Every row carries one of the six campaign classes (README § Evidence classes): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED. A text's existence and content are ORIGINAL CLIENT VERIFIED; pairing a text with a template is at best STRONGLY INFERRED, because the original server DB that held `name_id` is lost and `db/resources` is Project Giza's reconstruction.

## 1. The four named ids (question 1)

| Id | Client `Text` | Client `MonikerName` | `texts.sql` | Class |
|---|---|---|---|---|
| 7599 | `""` (empty) | `DN_Mb_Cellblock_Prisoner_Retreival_Unit_St_1-5_SCRIPTED` | line 54266, `''`, same moniker: matches | ORIGINAL CLIENT VERIFIED (text); CURRENT CIMMERIA IMPLEMENTATION (seed matches) |
| 6968 | `Prisoner Retrieval Unit` | `DN_Mb_Castle_Prisoner_Retreival_Unit_St_1-5` | line 52984, same text and moniker: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 8917 | `Praxis Jaffa Guard` | `DN_mb_Castle_PraxisJaffaGuard_30` | line 57153: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 8918 | `Praxis Jaffa Lieutenant` | `DN_mb_Castle_PraxisJaffaGuard_Lt_30` | line 57155: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |

All four have `Flags="0"` and `Language="1033"`. Each is present in the shipped archive, so `0x00cfe680` resolves it at once and never posts `elementDataRequest(10, id)` ([npc-unknown-ability-id.md](npc-unknown-ability-id.md) §1.2).

| Fact | Class |
|---|---|
| `6968` and `7599` share the moniker stem `DN_Mb_*_Prisoner_Retreival_Unit_St_1-5` (the misspelling "Retreival" included). `7599` differs only by the `Cellblock` zone tag and the `_SCRIPTED` suffix, and its text is empty. `Castle` is the Cellblock zone's map family: world 12 is `Castle_CellBlock` (`db/resources/Worlds/Seed/worlds.sql:237`), and the Cellblock guards' monikers 8917/8918 use `Castle` too | ORIGINAL CLIENT VERIFIED (monikers); CURRENT CIMMERIA IMPLEMENTATION (world row) |
| Template 4 (`Prisoner retrieval unit`, level 1, ability set 2) spawns in world 12 with tag `ArmYourself_PrisonerRetrievalUnit` (`spawnlist.sql`) and in the Debug Area (`DebugArea_Gallery_4`, `DebugArea_Ref_PRU`) | CURRENT CIMMERIA IMPLEMENTATION |
| Template 4 should carry `name_id` 6968. The `_SCRIPTED` 7599 was probably a scripted-encounter variant whose text was never filled in | STRONGLY INFERRED (pairing); the `_SCRIPTED` intent is UNRESOLVED |
| `7484` `DN_Mb_Castle_Prisoner_Retrival_Unit_Test_St_1-5` has Text "Prisoner Retrival Unit" (misspelled, a `_Test_` moniker). It is a test variant and not the proposed id; 6968 stays the proposal | ORIGINAL CLIENT VERIFIED (text); STRONGLY INFERRED (test variant) |
| Templates 160, 159, 1380 and 1381 already carry 8917 / 8918, whose texts match their template names. No change | ORIGINAL CLIENT VERIFIED (texts); CURRENT CIMMERIA IMPLEMENTATION (seeds `entity_templates.sql:383,394`, `entity_templates_debug_area_reference.sql:12-13`) |

## 2. Client texts for each noun (question 2)

The search covered every entry's `Text` and `MonikerName`, case-insensitive. Creature names use the `DN_Mb_` prefix (277 entries); `DN_NPC_`/`DN_Npc_` is used for non-combat NPCs.

| Template | Noun searched | Matching display-name entries | Class |
|---|---|---|---|
| 70 `BattleWalker` (`MOB_BattleWalker.BS_MOB_BattleWalker`) | `battle.?walker`, `walker` | `7480` `DN_Mb_Test_BattleWalker`, `Text=""`. No other entry | ORIGINAL CLIENT VERIFIED (only an empty test text exists) |
| 1569 lineup BattleWalker | same | as 70 | ORIGINAL CLIENT VERIFIED |
| 72 `Horden` (`MOB_Horden.BS_MOB_Horden`) | `horden`, `horde` | none. `horde` hits only two mission texts about "the Straegis horde" (`25648`, `25652`) | ORIGINAL CLIENT VERIFIED (absence) |
| 76 `ScavDog` (`MOB_ScavDog.BS_MOB_ScavDog`) | `scav`, `\bdog` | no "Scav Dog" or "ScavDog" text. `scav` hits only Lucian Scavenger humans: `7514` `DN_Mb_Tollana_Lucian_Scavenger_5-20` "Lucian Scavenger", `7220` "Talkative Scavenger", `7221` "Bribeable Scavenger", the item `7595` "Scavanged Ion Cannon", and mission and item descriptions. The one creature dog text is `6971` `DN_Mb_Castle_Guard_Dog_Pvt_1-3` "Guard Dog"; the other `dog` hits are dog tags, a dog collar and the Lucia "Wild Dog" mission objectives (`17097`, `17098`). A second dog creature moniker, `7281` `DN_Mb_vRip_JunkyardDog_Pvt_Lucia_19-21` (Lucia, level 19-21), has empty text. | ORIGINAL CLIENT VERIFIED (texts and the absence of a ScavDog text) |
| 207 `Jaffa Volunteer` | `volunteer` | `8404` `DN_NPC_Mg_JaffaVolunteer_HarsetStorageRm_18Transplant_fac` "Jaffa Volunteer" (the other hit, `10319` "(cut) Burtonol Volunteers", is a cut mission title) | ORIGINAL CLIENT VERIFIED |
| 220 `Lethander's Contact` | `lethander` | `8430` `DN_NPC_MG_LethandersContact_Harset_Marketplace_05Symbiote_op` "Lethander's Contact". The rest name Lethander himself (`7158` "Lethander", `7030` "Prisoner 329", and blank Lethander monikers `7576`, `7708`, `20204`), his hideout respawner (`8372`) or missions | ORIGINAL CLIENT VERIFIED |

| Pairing | Class |
|---|---|
| Template 207 ↔ `8404`: the only text with the template's exact noun; a Harset `NPC_Mg` moniker. The template is a level-50 `mob` with ability set 4, the Praxis Jaffa set | STRONGLY INFERRED |
| Template 220 ↔ `8430`: the only text with the exact noun, a Harset Marketplace `NPC_MG` moniker | STRONGLY INFERRED |
| Neither 207 nor 220 has a spawn row in any `db/resources/Worlds/Seed/spawn*.sql` file, so naming them changes nothing on screen today | CURRENT CIMMERIA IMPLEMENTATION |
| Template 76 ↔ `6971` "Guard Dog": `MOB_ScavDog.upk` is the only dog body in the client (`Packages/Character` holds no other `*Dog*` package), and the moniker is a Cellblock (`Castle`) mob in the level band 1-3, which fits template 76's level 1. But no evidence ties the text to this body, and the noun differs. It is a candidate for the owner, not a pairing | RECONSTRUCTED if used; the original ScavDog name is UNRESOLVED |
| Templates 70 and 72 have no usable client text. A literal would be RECONSTRUCTED | UNRESOLVED (original name) |

## 3. A literal name in the combat log (question 3)

| Fact | Class |
|---|---|
| `CHAT_onUnitCombat` builds the attacker as `Format.makePossesive(unitName(Unit.EffectSource))`. An NPC hitting the player takes the `Chatter_DamageToPlayer` branch at `SGWGame/Content/UI/Core/ChatWindow/ChatEvents.lua:83`; an NPC hitting someone else, `Chatter_AbilityUse` at line 101. Lines 34, 39 and 54 use `unitName(Unit.EffectSource)` for the other effect messages. For template 4 this is the reported "'s Energy Shock": 7599 resolves to empty text, so GameBeing+0x10c stays empty and makePossesive("") gives "'s". | ORIGINAL CLIENT VERIFIED (the Lua path); STRONGLY INFERRED (that this is what the W4 lab showed for template 4) |
| `unitName` (`0x00ab9bb0` → `0x00aec4d0`) returns the wide string at `GameBeing+0x10c`. `GameBeing::onBeingNameUpdate` (`0x00e01a20`) sets that same field through `0x00e005f0`; the name-id path writes it too, from the text (`0x00e00670`) | ORIGINAL CLIENT VERIFIED ([npc-unknown-ability-id.md](npc-unknown-ability-id.md) §1.2) |
| So yes: a literal `onBeingNameUpdate` name is what `unitName` returns, and it shows in the combat log as "<Name>'s <Ability> …" | ORIGINAL CLIENT VERIFIED (static path) |
| A literal has been seen on nameplates (the Debug Area lineup, lab 2026-10-05, `crates/wire/src/mercury/aoi/create.rs:231-234`), but no lab run has yet shown one in a combat-log line | UNRESOLVED (on-screen; NY-10 / NY-50 can confirm) |
| Cimmeria sends the literal from `entity_templates.display_name` (`crates/cell-catalog/src/cell/spawner/templates.rs:92,277`; `crates/wire/src/mercury/aoi/create.rs:230,250-259`). The `entity_templates.name` column is not in the loader query, so a value there never reaches the client. When `display_name` is set, the server does not send `name_id` (`crates/wire/src/mercury/aoi/create.rs:235`), because the client's nameplate would draw the `name_id` text over the literal | CURRENT CIMMERIA IMPLEMENTATION |

## 4. Unresolved

| Question | What would settle it | Class |
|---|---|---|
| The original names of templates 70, 72 and 76 | The original server's template rows, or a 2009 capture of a spawn of each | UNRESOLVED |
| Whether `6971` "Guard Dog" was the ScavDog's name in the Cellblock | An original Cellblock spawn list or a 2009 screenshot | UNRESOLVED |
| What the `_SCRIPTED` 7599 PRU was for | The original Cellblock scripted encounter (the "Arm Yourself" mission content) | UNRESOLVED |
| A literal name in a combat-log line on screen | A lab hit from a template with `display_name` set | UNRESOLVED |

## Seed for NY-25

`display_name` is the literal column (§3). A row with "no" needs no D-NY5 decision because a client text exists for it; the pairing class is given.

| Template | Current name_id or name | Proposed name_id or literal | Class | Needs D-NY5 |
|---|---|---|---|---|
| 4 Prisoner retrieval unit | name_id 7599 (empty text) | name_id 6968 "Prisoner Retrieval Unit" | ORIGINAL CLIENT VERIFIED text; STRONGLY INFERRED pairing | no |
| 160 Praxis Jaffa Guard | name_id 8917 | keep 8917 | ORIGINAL CLIENT VERIFIED text | no |
| 159 Praxis Jaffa Lieutenant | name_id 8918 | keep 8918 | ORIGINAL CLIENT VERIFIED text | no |
| 1380 DebugArea Ref Praxis Jaffa Guard | name_id 8917 | keep 8917 | ORIGINAL CLIENT VERIFIED text | no |
| 1381 DebugArea Ref Praxis Jaffa Lieutenant | name_id 8918 | keep 8918 | ORIGINAL CLIENT VERIFIED text | no |
| 207 Jaffa Volunteer | none | name_id 8404 "Jaffa Volunteer" | ORIGINAL CLIENT VERIFIED text; STRONGLY INFERRED pairing | no |
| 220 Lethander's Contact | none | name_id 8430 "Lethander's Contact" | ORIGINAL CLIENT VERIFIED text; STRONGLY INFERRED pairing | no |
| 70 BattleWalker | none | UNRESOLVED: owner's literal (D-NY5); not 7480, its text is empty | RECONSTRUCTED | yes |
| 72 Horden | none | UNRESOLVED: owner's literal (D-NY5) | RECONSTRUCTED | yes |
| 76 ScavDog | none | UNRESOLVED: owner's literal (D-NY5), or name_id 6971 "Guard Dog" as a non-evidenced candidate (section 2) | RECONSTRUCTED (either way) | yes |
| 1569 DebugArea Visual Lineup - BattleWalker | `display_name` 'BattleWalker #70 BS_MOB_BattleWalker' (lineup label) | keep: the lineup label is the lineup's design | CURRENT CIMMERIA IMPLEMENTATION | no |

## NY-53f: the Z14 roster and Titan templates (2026-11-28)

> **Packet**: NY-53f, [reconcile § 3](../../analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) (Lomiada point 5b: ScavDog, Rhinolion and BattleWalker attacker names missing or wrong; Titan has no useful combat log)
> **Sources**: the same NY-07 method. The client's `SGWGame/SourceCache.en-us/TextStrings.pak` (SHA-256 `E004BD6B…3BF0F0`, 29,127 entries, byte-identical to `data/cache/TextStrings.pak`) opened read-only with Python `zipfile`; every other `SourceCache.en-us/*.pak` scanned for the three nouns; the client tree's `*.ini`, `*.int`, `*.lua`, `*.xml` and `*.txt` files searched for them. Templates read from `db/resources/Entities/Seed/entity_templates.sql`, spawns from `spawnlist_debug_area_roster.sql` and `spawnlist_debug_area_*.sql`, server texts from `db/resources/Texts/Seed/texts.sql`. No Ghidra or x64dbg run: the name path is §3 above. No client file was copied into the repo, and no seed was edited.

### Why the names are missing

| Fact | Class |
|---|---|
| Templates 70 BattleWalker (spawn 14348), 75 Rhinolion (spawn 14342) and 76 ScavDog (spawn 14302) had `name_id` NULL and no `display_name` in their INSERT when NY-53f was written (the column defaults to NULL; NY-53g has since given template 75 `display_name` 'Rhinolion', see § Seed for NY-53g) (`entity_templates.sql:112`, `:173`, `:169`). The `name` column is NULL too and is never read (§3) | CURRENT CIMMERIA IMPLEMENTATION |
| With both NULL, `crates/wire/src/mercury/aoi/create.rs:229-260` sends neither `onBeingNameIDUpdate` nor `onBeingNameUpdate`, so `GameBeing+0x10c` stays empty and `CHAT_onUnitCombat` prints `makePossesive("")`, "'s <Ability>" (§3). That was the "missing" attacker name for all three at NY-53f; template 75 now sends `onBeingNameUpdate` 'Rhinolion' (NY-53g) | CURRENT CIMMERIA IMPLEMENTATION (server); ORIGINAL CLIENT VERIFIED (client path, §3) |
| What "wrong" means in his report is not known: an empty name renders as a bare "'s", which may be what he read as wrong. L3-Z captures the exact log text | UNRESOLVED |
| The Titan (template 79, spawn 14320) is not a name problem: `name_id` 7135 is in the shipped archive with `Text` "Straegis Titan". Its missing combat text is the category-2 definition refusal for 3500-3503 ([reconcile § 2](../../analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md)), owned by NX-32a and NX-32b | ORIGINAL CLIENT VERIFIED (text); STRONGLY INFERRED (cause, § 2 hypothesis) |

### Client texts for the Z14 templates

Every id below is present in the shipped archive, so `0x00cfe680` resolves it without an `elementDataRequest(10, id)` (§1). Each matches its `texts.sql` row (text and moniker). The pairing is the current seed's, not re-derived here: the original server DB is lost.

| Template (spawn) | Current name_id | Client `Text` | Client `MonikerName` | `texts.sql` | Class |
|---|---|---|---|---|---|
| 69 Malfunctioning Drone (14347) | 7438 | `Malfunctioning Drone` | `DN_Ob_G_Human_BetaE1_MalfunctioningDrone` | line 53942: matches | ORIGINAL CLIENT VERIFIED (text); CURRENT CIMMERIA IMPLEMENTATION (pairing) |
| 71 Carnosaur (14341) | 26846 | `Carnosaur` | `DN_Mb_Carnosaur` | line 36305: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 73 Lenny (14343) | 7485 | `Lenny` | `DN_Mb_Test_Lenny` | line 54036: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 74 AMBRat (14340) | 7940 | `Rat` | `DN_Mb_Ambient_Rat` | line 54960: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 77 Straegis Beacon (14346) | 6979 | `Straegis Beacon` | `DN_Mb_StraBeacon_Pvt*_Agnos_34-36` | line 53006: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 78 Straegis Fighter (14345) | 8090 | `Straegis Fighter` | `DN_Mb_Agnos_Straegis_Fighter_Matter_36-50` | line 55294: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 79 Straegis Titan (14320) | 7135 | `Straegis Titan` | `DN_Mb_Straegis_Titan_Boss_Anima_40-42` | line 53324: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 80 Twilla Tree (14344) | 26844 | `Twilla Vines` | `DN_Mb_Twilla_Vines` | line 36301: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |
| 81 Ancient Drone (14349) | 8128 | `Agnos Drone` | `DN_Mb_Agnos_Drone_St_36-50` | line 55378: matches | ORIGINAL CLIENT VERIFIED; CURRENT CIMMERIA IMPLEMENTATION |

| Fact | Class |
|---|---|
| Three texts differ from the template's `template_name`: 74 shows "Rat", 80 "Twilla Vines", 81 "Agnos Drone". Each is the client's own text for its moniker; no client text reads "AMBRat", "Twilla Tree" or "Ancient Drone" (search of every entry's `Text` and `MonikerName`) | ORIGINAL CLIENT VERIFIED |
| 26844 (`DN_Mb_Twilla_Vines`) and 26846 (`DN_Mb_Carnosaur`) carry zone-less monikers | ORIGINAL CLIENT VERIFIED |

### Rhinolion (template 75)

| Fact | Class |
|---|---|
| No display-name entry for the Rhinolion exists: no `DN_Mb_` (or any other) moniker contains `rhin` or `lion`, and no entry's `Text` is "Rhinolion". The only `rhin` text hit is the crafting item `9093` "Mimic Rhinovirus" | ORIGINAL CLIENT VERIFIED (absence) |
| The species noun is the client's own: `21662` `DN_DS_Ms_B03_Anm_GotoAndFriendsLS_TT1292` reads "These Oranians have been trampled by Rhinolions.", the same topic text is on interactions `1292` and `1294` in `CookedInteractionSet.pak`, and dialog `580` in `CookedDataDialogs.pak` says "trampled to death by Rhinolions". The `B03_Anm` moniker places them on Anima | ORIGINAL CLIENT VERIFIED |
| So a literal "Rhinolion" is better grounded than the literals for 70, 72 and 76 (no client noun at all), but it is still a literal, not a client display-name text | STRONGLY INFERRED (noun); RECONSTRUCTED (as a nameplate) |
| No other cooked pak and no client `*.ini`, `*.int`, `*.lua`, `*.xml` or `*.txt` file names the Rhinolion, the BattleWalker or the ScavDog | ORIGINAL CLIENT VERIFIED (absence) |

### BattleWalker and ScavDog (D-NY5, not revisited)

| Fact | Class |
|---|---|
| The full-archive rescan agrees with §2: `7480` `DN_Mb_Test_BattleWalker` is the only BattleWalker entry and its `Text` is empty; no entry names the ScavDog. D-NY5 keeps 70 and 76 nameless | ORIGINAL CLIENT VERIFIED (texts); owner decision D-NY5 |

### Seed for NY-53g

Same shape as "Seed for NY-25". Nothing here needs a `name_id` change. The one candidate edit is a literal, gated on the owner.

| Template | Current name_id or name | Proposed name_id or literal | Class | Needs D-NY5 |
|---|---|---|---|---|
| 69 Malfunctioning Drone | name_id 7438 | keep 7438 | ORIGINAL CLIENT VERIFIED text | no |
| 71 Carnosaur | name_id 26846 | keep 26846 | ORIGINAL CLIENT VERIFIED text | no |
| 73 Lenny | name_id 7485 | keep 7485 | ORIGINAL CLIENT VERIFIED text | no |
| 74 AMBRat | name_id 7940 "Rat" | keep 7940 | ORIGINAL CLIENT VERIFIED text | no |
| 77 Straegis Beacon | name_id 6979 | keep 6979 | ORIGINAL CLIENT VERIFIED text | no |
| 78 Straegis Fighter | name_id 8090 | keep 8090 | ORIGINAL CLIENT VERIFIED text | no |
| 79 Straegis Titan | name_id 7135 | keep 7135; the Titan's log is NX-32b's | ORIGINAL CLIENT VERIFIED text | no |
| 80 Twilla Tree | name_id 26844 "Twilla Vines" | keep 26844 | ORIGINAL CLIENT VERIFIED text | no |
| 81 Ancient Drone | name_id 8128 "Agnos Drone" | keep 8128 | ORIGINAL CLIENT VERIFIED text | no |
| 75 Rhinolion | none | UNRESOLVED: no client text. If the owner approves a literal: append `, use_cover, respawn_secs, display_name` to the column list of the template 75 INSERT (`entity_templates.sql:173`) and the matching values, with `'Rhinolion'` last (copy the `use_cover` and `respawn_secs` values from the neighbouring rows that use that shape, line 1116), `name_id` left NULL, comment `-- STRONGLY INFERRED (NY-53f): no client display text; the noun is the client's (text 21662, dialog 580)` | RECONSTRUCTED (literal) | yes (a D-NY5-style owner call) |
| 70 BattleWalker | none | not revisited (D-NY5) | UNRESOLVED | decided: nameless |
| 76 ScavDog | none | not revisited (D-NY5) | UNRESOLVED | decided: nameless |

Applied by NY-53g (owner decision D-NY14, 2026-11-28): display_name 'Rhinolion', RECONSTRUCTED; name_id stays NULL.

### Open questions

| Question | What would settle it | Class |
|---|---|---|
| The original nameplate of the Rhinolion | The original server's template rows, or a 2009 Anima capture or screenshot of one | UNRESOLVED |
| What "wrong" names Lomiada saw | L3-Z's exact combat-log lines for 14342, 14348 and 14302 | UNRESOLVED |
| Whether 81's body (`MOB_AncientDrone`) was the Agnos Drone of `8128` | An original Agnos spawn list | UNRESOLVED (pairing kept as the seed has it) |
