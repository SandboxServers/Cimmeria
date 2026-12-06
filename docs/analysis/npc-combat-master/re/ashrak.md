# Goa'uld Ashrak Assassin (template 211, spawn 14362): what it should wear, cast and play (NM-D01)

Status of this document: documentation only. Nothing here is live-verified. Every claim about in-game behaviour is `TEST ONLY / NOT TESTED LIVE`. No client file is copied or rehosted; names, package paths, export names and short property values are quoted only.

Scope: the five questions from the NM-D01 packet (handoff 9.6; findings NF-07, NF-11, NF-12, NF-13, NF-20). The fix list is the input to NM-D15. Test variant 1397 (NM-D11) is out of scope except where it mirrors 211.

## Evidence classes used

- ORIGINAL CLIENT VERIFIED: read from the client package (import tables, export names, `SequenceName`, property values).
- EARLIEST LEGACY DATA: cooked item or ability data read from the legacy paks.
- CURRENT CIMMERIA IMPLEMENTATION: what the seed or code does today (read from the repo).
- STRONGLY INFERRED: a reading that fits the evidence but was not checked against a second source.
- RECONSTRUCTED: a value Cimmeria invented or rebuilt (for example the Harset H11 seed set).
- UNRESOLVED: not answered by the evidence read here.

## Summary of the five answers

| # | Question | Answer | Class |
|---|---|---|---|
| 1 | Original body set and components (armour, mask); why the seed renders naked | The seed gives base body only. The client has the male `AR_G_Ashrak` armour and mask rows and the seed defines them, but template 211 does not reference them. | CURRENT CIMMERIA IMPLEMENTATION (seed rows; client package not re-read here); STRONGLY INFERRED (cause) |
| 2 | Why a hit T-poses | UNRESOLVED. The ribbon's hit Kismet exists; the male hit sequence names are not decoded in the repo. | UNRESOLVED |
| 3 | Are 584/710 the original Ashrak abilities; which cast and effect | Template 211 binds set 4 (584 Staff Auto Attack, 710 Staff Melee AA). Those are the Electricity ribbon pair. The cast and effect the Ashrak should play are STRONGLY INFERRED from that pair; the NPC binding is UNRESOLVED. | CURRENT CIMMERIA IMPLEMENTATION (set 4); EARLIEST LEGACY DATA (item pairing); STRONGLY INFERRED (cast) |
| 4 | Where the "Staff" log name comes from | UNRESOLVED whether the log uses the ability name or the weapon name. The only "Staff" names bound to 211 are abilities 584 and 710. | UNRESOLVED |
| 5 | Did the Ashrak have melee | The client has Ashrak Dagger abilities and blade components, and a male Knife AnimSet with attack sequences. No seed template uses the blade. Melee is STRONGLY INFERRED from the client package only. | STRONGLY INFERRED |

## Seed facts (template 211)

Source: `db/resources/Entities/Seed/entity_templates.sql`, the `INSERT INTO entity_templates` row for 211 (line 875).

- `body_set`: `BS_GoauldMale.BS_GoauldMale`.
- `components`: `BS_GoauldMale.BS_GM_Boots_00`, `BS_GM_Hair_03`, `BS_GM_Hands_00`, `BS_GM_Head_00`, `BS_GM_Legs_00`, `BS_GM_Torso_00`, and `WP-Goauld.WP_Ribbon_Elec_1A`.
- `weapon_item_id`: NULL. The ribbon is only a component.
- `ability_set_id`: 4. Not 5. The older note in `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` that gives set 5 for this template does not match the row. Set 5 (711, 712) appears only in the seed as a Harset H11 reconstruction (RECONSTRUCTED).
- `name_id` 7751, `template_name` 'Ashrak Assassin', `level` 43, `faction` 10, `event_set_id` 570.
- Template 1536 (DebugArea lineup, `docs/analysis/npc-combat-master/completion-matrix-debug-area.md` row 1536) mirrors 211.
- `WP-Goauld.WP_Ribbon_Elec_1A` also sits on 210, 1404, 1535, 1536 and 1545 (`goauld-and-unas-combat-evidence.md`, §1a). Every other Goa'uld template is unarmed.

## Question 1: body set, armour and mask; why the seed renders naked

Status: Strongly inferred. The cause (components missing from the 211 row) is read from the seed; no runtime observation and no client read.

Findings.

- The 211 component list holds only the base body parts and the ribbon. No `AR_G_Ashrak.*` component appears in the row, so no armour or mask is requested.
- The client package `AR_G_Ashrak` has male rows (CURRENT CIMMERIA IMPLEMENTATION: seed rows; the client package itself was not read in this pass). The seed `db/resources/Visuals/Seed/body_component_visuals.sql` already carries the male rows that matter, each with `BS_GoauldMale.BS_GoauldMale` in `body_sets` at index 0:
  - `AR_G_Ashrak.AR_GM_AL2_AL200`, slot `LegsPants`, mesh `GM_Ashrak_Leg100` (line 115).
  - `AR_G_Ashrak.AR_GM_AT2_AT200` (line 141) and `AR_G_Ashrak.AR_GM_AT3_AT300` (line 211), slots empty.
  - `AR_G_Ashrak.AR_GM_AH1_AH100`, slot `FaceMask`, mesh `GM_Ashrak_Head100` (line 335). This is the mask.
  - The seed holds 25 male Ashrak rows: five slots (AB boots, AG hands, AH head, AL legs, AT torso) in five tiers (1-5), each with BS_GoauldMale at index 0 (CURRENT CIMMERIA IMPLEMENTATION, body_component_visuals.sql). The five tiers match the pet-research note docs/analysis/pets/research/content-inventory.md:170 (Medium confidence, for the Ashrak pet 2825, not template 211).
- Female rows (`BS_GoauldFemale`) sit beside the male ones and are not used by 211.
- The 211 row therefore never asks for the Ashrak parts. Its base body is the only thing drawn. That is the naked render (CURRENT CIMMERIA IMPLEMENTATION).
- There is no hand-device (kara'kesh) asset in `WP-Goauld` or `NPC_Goauld` (findings, §1a). The "hand device" the handoff describes is most likely the `WP_Ribbon_Elec_1A` ribbon held in the hand. That reading is STRONGLY INFERRED.

Answer. The original Ashrak body is the male Goa'uld body with the `AR_G_Ashrak` armour parts (one tier of AB, AG, AL and AT) and an AH head or mask row (AH1 is the `FaceMask` slot; tier UNRESOLVED). The seed renders naked because template 211 does not list those components. Whether the original NPC wore every part is STRONGLY INFERRED from the package; that the parts belong to the Ashrak rather than a player armour set is not proven here.

## Question 2: why a hit T-poses

Status: Unresolved.

Facts read.

- `BS_GoauldMale` imports `GM_Animation` and its sets `Generic`, `Hand2Hand`, `Knife`, `OneHanded`, `Relaxed`, `RibbonDevice` and `StaffShared` (ORIGINAL CLIENT VERIFIED, `docs/reverse-engineering/findings/death-kismet-graph.md`, "Anim packages").
- `BS_GoauldMale` imports 9 AnimSets from `GM_Animation` (`goauld-and-unas-combat-evidence.md`, file table row `BS_GoauldMale.upk`); `death-kismet-graph.md` line 166 names seven of them and gives `GM_Animation.upk` as 732 AnimSequences. Every AnimSet carries hit sequences (findings doc, "every AnimSet also carries idle, locomotion, hit, knockdown, death and loot sequences"), but the hit names are not listed in any note in the repo.
- The ribbon hit Kismet exists: `KD_WP-Goauld` holds per-variant `GA-Hit_Ribbon_Elec_1A`, `GA-HitCrit_Ribbon_Elec_1A`, `GA-HitCrit2x_*`, `GA-HitGlance_*` and `GA-HitMiss_*` (ORIGINAL CLIENT VERIFIED import list).
- The NM-C05 hit-sequence note (`docs/analysis/npc-combat-master/re/hit-sequence-names.md`) covers bodies 74, 78 and 81 only. It does not cover the Goa'uld male body.
- Female `GF_Animation.RibbonDevice` has no attack and no `sAimIdle` (findings, §3.1 table). That is a separate gap and does not explain the male T-pose.

Hypotheses (not tested).

- The male hit sequence the ribbon Kismet plays is missing from the set the body uses, so the pose holds the bind pose.
- The Kismet hit hook does not fire for a template with `weapon_item_id` NULL. This is a seed-side question for NM-D15, not a client fact.

Decision. Not answered. The next step is a decode of the `SequenceName` values for the `GM_Animation` sets `RibbonDevice`, `Generic` and `Knife` (hit, HitCrit, HitGlance names), done through the Ghidra MCP or the upk tool, not by the lab.

## Question 3: abilities 584 and 710; cast animation and effect

Status: Strongly inferred (cast and effect); Unresolved (NPC binding). Classes: set 4 CURRENT CIMMERIA IMPLEMENTATION; item pairing EARLIEST LEGACY DATA.

Facts.

- Template 211 `ability_set_id` is 4 (see seed facts above).
- Ability names from `db/resources/Abilities/Seed/abilities.sql`: 584 is "Staff Auto Attack" and 710 is "Staff Melee AA" (CURRENT CIMMERIA IMPLEMENTATION).
- The cooked item data (findings, §1e and §3.1) binds the Electricity ribbon items (27 items) to 710 on EventID 6 and to 584 on EventID 7. The non-electric ribbon items bind 711 (EventID 6) and 712 (EventID 7). EARLIEST LEGACY DATA.
- Seed ability set 5 (711, 712) is a Harset H11 reconstruction and matches the non-electric items, not the Elec ribbon the seed uses (RECONSTRUCTED).
- Ribbon attack and beam names are on abilities 1623, 1624, 1627, 1628, 1639, 1949, 2775, 2846 and MS019/MS020 variants. None names an NPC (findings, §2).
- The male `RibbonDevice` set has `sMAttack1`, `sMAttack2` and an aim grid, with `sAimIdle` (findings, §3.1).
- Seed event sets (CURRENT CIMMERIA IMPLEMENTATION, abilities.sql): 584 is on event set 3 ("Generic single-shot weapon use") and 710 is on event set 300 ("Generic melee weapon source"); the client keys no animation to an ability ([ability-animation-links.md](../../../reverse-engineering/findings/ability-animation-links.md) lines 18-37). Which sequence an NPC with weapon_item_id NULL resolves from those sets is UNRESOLVED.

Answer.

- The 584/710 pair is the Electricity ribbon pair, so it fits a ribbon Ashrak. It is not proven that they are the original Ashrak abilities; the item pairing is the only evidence. The pair is a decided ruling (D-NR7), so the open question is only whether the original Ashrak used it.
- The cast and effect the Ashrak should play: the male `RibbonDevice` attack sequences (`sMAttack1`/`2`) and the aim grid, with the Elec ribbon beam effect. The beam effect names (`WFX-*`) come from the ribbon Kismet, not from 584/710 directly. STRONGLY INFERRED.
- How 584/710 reach the NPC: set 4 binds them to 211 (CURRENT CIMMERIA IMPLEMENTATION); the animation each plays comes from event sets 3 and 300, not from the ability. Which sequence 211 plays from them is UNRESOLVED.

## Question 4: where the "Staff" log name comes from

Status: Unresolved.

Facts.

- The combat-log name test helper is `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/names.rs`. It pins template `name_id` values for Z12 templates (NY-25). It does not pin ability names and does not cover 211. NM-D02 pins 211 to "Ashrak Assassin" for the server and client unit name ([worknotes/nm-d02-log-names.md](../worknotes/nm-d02-log-names.md) section 2), so the unit name is not the "Staff" source; of the sources bound to 211 only the ability names remain.
- Template 211 has `name_id` 7751 and `template_name` 'Ashrak Assassin'. The text behind 7751 was not read in this pass.
- The only "Staff" strings bound to 211 are the ability names 584 "Staff Auto Attack" and 710 "Staff Melee AA".
- Ability set 4 is described as 'Jaffa staff ability set' (ability_sets.sql), and 211 has weapon_item_id NULL, so the ability name is the only server-side "Staff" text on 211 (CURRENT CIMMERIA IMPLEMENTATION).

Answer. The log most likely shows the ability name (584 "Staff Auto Attack" or 710 "Staff Melee AA"), because 211 has no weapon item (STRONGLY INFERRED; the client or server log path was not read, so a weapon-name path is not excluded). Which one the combat log reads is not verified. A check of the log code path that reads the ability name versus the item name is needed before NM-D15 changes a row.

## Question 5: melee

Status: Strongly inferred (melee exists in the package); Unresolved (blade-to-ability mapping).

Facts.

- The client has five Ashrak blade components `WP-Goauld.WP_AshrakBlade_1A..5A` (ORIGINAL CLIENT VERIFIED names; findings doc, file table row `WP-Goauld.upk`).
- The client has Ashrak Dagger abilities: 1613 "Ashrak Dagger: Back Slash", 1620 "Ashrak Dagger: Onslaught", 1621 "Ashrak Dagger: Paralyze", and the 2857, 2375 to 2379 and MS019/MS020 variants (abilities table names; the 2857 and 2375 to 2379 names were not re-read in this pass).
- The male `GM_Animation` has a `Knife` AnimSet with `sMAttack1` and `sMAttack2` (findings, §3.1 table). That is a melee attack set the body can use.
- No seed template uses `WP_AshrakBlade_*` (findings doc, "No template uses the Ashrak blade"). Template 211 carries the ribbon, not a blade.

Answer. The client package supports a dagger melee for the Ashrak. Whether the original Ashrak used the dagger in melee is STRONGLY INFERRED from the package only. Which blade component maps to which dagger ability is UNRESOLVED.

## Fix list for NM-D15

Each row names the id, the evidence class and the owner. Nothing is applied in this packet.

| Id | Fix | Class | Evidence | Finding |
|---|---|---|---|---|
| D15-F1 | Add the male `AR_G_Ashrak` armour rows (one tier only: one row each of AB, AG, AH, AL and AT with the same tier digit; which tier is UNRESOLVED and needs an architect or owner pick; never all 25) to the 211 `components` list, and mirror onto 1397 and 1536 in the same change | server-row-possible once the tier is chosen | component names ORIGINAL CLIENT VERIFIED; seed rows present; Ashrak wear STRONGLY INFERRED | NF-13 |
| D15-F2 | Ribbon ability pair for 211: no change. D-NR7 (owner, 2026-11-28, docs/analysis/npc-combat-v2/README.md:71) decided set 4 (584/710); set 5 stays seeded and unused | none | EARLIEST LEGACY DATA (item pairing); set 5 RECONSTRUCTED | NF-11 |
| D15-F3 | Log name: change the name the log reads ("Staff") once the source is known (NM-D02: the unit name is "Ashrak Assassin", not "Staff") (ability 584/710 text or item name). Do not rename 584 or 710 in place; they are shared with Jaffa and player Staff users. | server-row-possible if the source is an ability or template row; UNRESOLVED which | source UNRESOLVED | NF-12 |
| D15-F4 | Hit T-pose: supply or bind the male hit sequences (`RibbonDevice`, `Generic`) | UNRESOLVED until the male hit SequenceNames are decoded: server-row-possible if the sequence exists and only the event or binding row is missing; client-patch (route to NM-C12, then K09) only if the sequence or hook is absent | hit names UNRESOLVED | NF-07, NF-20 |
| D15-F5 | Melee: bind a blade component (`WP_AshrakBlade_*`) to 211 and map a dagger ability | server-row-possible for the component; mapping UNRESOLVED | component names ORIGINAL CLIENT VERIFIED; mapping UNRESOLVED | NF-07, NF-20 |
| D15-F6 | Hand device: no client asset found; either the ribbon stands in or a client asset is needed | client-patch if a device is wanted; otherwise no fix | no kara'kesh asset found (findings §1a) | NF-13 |
| D15-F7 | No cast animation or effect: decide how 211 gets a ribbon sequence from event sets 3 and 300 with weapon_item_id NULL | UNRESOLVED (server-row-possible only if a sequence resolves; else client-patch) | event sets from abilities.sql (CURRENT CIMMERIA IMPLEMENTATION); sequence UNRESOLVED | NF-11 |

Out of scope for D15 and this packet: "cannot be killed" (the test variant 1397 and NM-D11 own it).

## Dispositions (NM-D15, 2026-12-05)

NM-D15 closes the fix list with no server row: no fix has evidence for a server change the owner has allowed. The disposition grammar is NM-D34's. Docs only: nothing was changed, so TEST ONLY does not apply; NOT TESTED LIVE: no lab run was made for this section.

| Id | Disposition | Reason | Class of the deciding evidence |
|---|---|---|---|
| D15-F1 | excluded | OD-2 (owner, answered): keep the Ashrak's look. This is also F-S4 in [target-frame-causes.md](target-frame-causes.md); the armour tier stays UNRESOLVED and unpicked | owner decision |
| D15-F2 | none | D-NR7 (owner): set 4 (584/710) | owner decision |
| D15-F3 | excluded | "Staff Auto Attack" / "Staff Melee AA" is the shipped client AbilityName ([ashrak-weapon.md](ashrak-weapon.md)); renaming would deviate from the original client | ORIGINAL CLIENT VERIFIED |
| D15-F4 | blocked | no server route established; one for the second candidate cause depends on the pawn weapon byte, UNRESOLVED ([ashrak-weapon.md](ashrak-weapon.md) Step 3); next an NM-V04 lab look, then OD-5 per client patch | UNRESOLVED |
| D15-F5 | blocked | the `WP_AshrakBlade_*` component exists; the dagger-ability mapping does not | UNRESOLVED |
| D15-F6 | excluded | no kara'kesh client asset was found in `WP-Goauld` or `NPC_Goauld`; that the ribbon stands in for it is STRONGLY INFERRED | no asset found (searched, [ashrak.md](ashrak.md) Missing-resource list item 3); STRONGLY INFERRED for the stand-in |
| D15-F7 | blocked | as D15-F4: needs a sequence that resolves, or a client patch under OD-5 | UNRESOLVED |

- **weapon_item_id 4476 is not filled.** It is the candidate item (STRONGLY INFERRED, [ashrak-weapon.md](ashrak-weapon.md)), but no runtime path reads it for the Ashrak, and the lineup test `live_db_debug_area_lineup.rs` (line 229) pins it NULL for the display copies in templates 1410 to 1589, which include 1536; 211 and 1397 are outside that range and no test pins them. Filling it would have to be mirrored onto 1536 and 1397 ([ashrak-weapon.md](ashrak-weapon.md), Guidance for NM-D15), would fail that test for 1536 until the test is changed, and changes no runtime behaviour.
- **1397** carries the same dispositions; NM-D11 owns its "cannot be killed" behaviour.
- **The appearance checks** NM-D44 and NM-D44b found no evidence for a change ([ashrak-appearance.md](ashrak-appearance.md)).
- **Supersedes earlier answers.** [ashrak-weapon.md](ashrak-weapon.md) Step 4 (NM-D20) answers Question 4: the log shows the shipped client ability name, so the UNRESOLVED in Summary row 4 and Question 4 is closed for D15-F3. The Question 2 hit-sequence text and the Fix list rows above are not edited; the table above is the NM-D15 disposition.

## Missing-resource list

Each entry records where it was looked for.

1. Male hit sequence names in `GM_Animation` sets `RibbonDevice`, `Generic` and `Knife`. Looked in: `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md`, `docs/reverse-engineering/findings/death-kismet-graph.md`, `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (covers 74, 78, 81 only), `.claude/agent-memory/game-archaeology-specialist/goauld-unas-combat-evidence-nr07.md`. Not found.
2. Which sequence and effect event sets 3 and 300 give an NPC that has no weapon item (weapon_item_id NULL). Looked in: ability-animation-links.md, abilities.sql. Not found.
3. Hand-device (kara'kesh) asset. Looked in: `WP-Goauld`, `NPC_Goauld` (findings §1a). Not found.
4. Blade-to-ability mapping for `WP_AshrakBlade_1A..5A`. Not found in seed or findings.
5. Text behind name_id 7751. Not read here.
6. Ghidra decode of the `GM_Animation` `SequenceName` values. Not run in this pass (headless recipe in the agent memory; not started).

## Checks

- CRLF: `git ls-files --eol docs/analysis/npc-combat-master/re/ashrak.md` shows `w/crlf`.
- No lab, no x64dbg, no live client, no Ghidra run in this pass.
