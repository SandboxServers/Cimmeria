# Ashrak weapon, ability pairing and hit names (NM-D20)

Packet NM-D20 (findings NF-07, NF-12, NF-13, NF-20). This follows [ashrak.md](ashrak.md) (NM-D01) and answers its open items for the fix packet NM-D15.

**TEST ONLY / NOT TESTED LIVE.** Every result here is a static read of the original client files and the repo. No lab, no x64dbg, no running server. Client-tree files are quoted by path, export and line; nothing from the client tree is copied into the repo.

D-NR7 (ability set 4 for template 211) is not reopened. No ability is renamed because its name says "Staff".

## Subject

Template 211 "Ashrak Assassin":

- name_id 7751, level 43;
- body `BS_GoauldMale`;
- component `WP-Goauld.WP_Ribbon_Elec_1A`;
- `weapon_item_id` NULL;
- ability set 4: 584 on event set 3, and 710 on event set 300.

Template 1536 (debug-area lineup copy) mirrors it; the test variant 1397 (NM-D11) is seeded and mirrors 211 except level and template_name.

The tester's observation (Z-row map, [evidence/uat-row-map-1.md](../evidence/uat-row-map-1.md) line 188), in short:

- the Ashrak holds out his hand, with no effects and no melee;
- the combat log says he attacks "with a staff";
- when hit, he goes into a T-pose.

## Method and tools

- `upk_info` (crate `cimmeria-upk`, built through the lane: `cargo build -p cimmeria-upk --bin upk_info`, status ok). Export numbers below are 0-based, as in [hit-sequence-names.md](hit-sequence-names.md).
- Throwaway Python decoders in the session scratchpad (not committed) for property blobs `upk_info` leaves raw: AnimSet `Sequences`, BodySet `CachedNodeNames` and `BodyStances`, and the `WP_Ribbon_Elec_1A` BodyComponent.
- Cooked XML in `CookedDataAbilities.pak` and `CookedDataItems.pak`. The client copy (`SourceCache.en-us`) and the repo copy `data/cache/CookedDataAbilities.pak` are byte-identical (SHA-256 `9B67E8FD…1DF7`).
- Client Lua under `Content\UI\Core\ChatWindow\`.

The client root is `Stargate Worlds-QA\Working\SGWGame`, shortened to `<client>`.

## Step 1: Ribbon Device item ids, and `weapon_item_id`

### Answer

- The Electricity ribbon devices (27 items) bind 584 and 710. So do about 177 Staff weapon items, so 584 and 710 are the Staff abilities that the Electricity ribbons share.
- The level-43 item that best fits is 4476 "Surge Ribbon Device". This is a candidate only, not a recovered fact.
- No ribbon NPC in the seeds sets `weapon_item_id`, and no server code reads it at runtime. Setting it is optional and changes nothing visible. Whether retail set it is UNRESOLVED.

### Evidence

| Claim | Evidence class | Status |
|---|---|---|
| The Electricity ribbon items 4458-4461, 4463-4480 and 8339-8341 (plus 4506 Sun and 4571 Serpent) carry `ItemEventSet` AbilityID 584 EventID 7 and AbilityID 710 EventID 6. Example: `_4458` "Discharge Ribbon Device (Electricity Damage)", TechComp 5, Tier 1. `MeleeRanges` max 2, `RangeRanges` max 30. Count: 204 items bind 584 EventID 7 (27 ribbon devices, 177 Staff weapons). | ORIGINAL CLIENT VERIFIED (`CookedDataItems.pak`) | Original asset verified |
| Non-Electricity ribbon items bind 711 "Ribbon Device Melee AA" and 712 "Ribbon Device Auto Attack" instead. | ORIGINAL CLIENT VERIFIED ([goauld-and-unas-combat-evidence.md](../../../reverse-engineering/findings/goauld-and-unas-combat-evidence.md) line 17; cooked abilities `_711`, `_712`) | Original asset verified |
| `_4476` "Surge Ribbon Device" is TechComp 43, Tier 3: the only Electricity ribbon whose level matches template 211's level 43. | ORIGINAL CLIENT VERIFIED (item fields); the pick is STRONGLY INFERRED | Strongly inferred |
| Only the human guards (items 21 and 55) set `weapon_item_id`. Ribbon templates 210, 211, 1404, 1535, 1536 and 1545 all have `weapon_item_id` NULL and ability set 4. | CURRENT CIMMERIA IMPLEMENTATION (`entity_templates` seed) | Not tested (seed read) |
| `weapon_item_id` has no runtime consumer under `crates/`. The only readers are tests: `crates/cell-catalog/src/cell/spawner/tests/npc_ability_animation.rs` (lines 199-253) and a NULL assertion in `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup.rs` line 229. Neither is runtime code. | CURRENT CIMMERIA IMPLEMENTATION (`crates/cell-combat/src/cell/combat/threat/aggro.rs` lines 106-112 comment, plus a grep) | Not tested (code read) |
| What the visible weapon actually is: the BodyComponent `WP-Goauld.WP_Ribbon_Elec_1A` on the template, not an item. | CURRENT CIMMERIA IMPLEMENTATION | Not tested (seed read) |
| Whether the retail server gave the Ashrak a `weapon_item_id`, and which. | UNRESOLVED | Unresolved |

C15 status of the retail `weapon_item_id`: `not-searched-exhaustively`. The cooked item and ability paks and the seeds were searched. The next sources are retail spawn data or packet captures, if any are found, and another client build.

### Guidance for NM-D15

- If NM-D15 wants the column filled for clarity, 4476 is the evidenced candidate. Label it STRONGLY INFERRED, and mirror it onto 1536, and onto 1397 once NM-D11 seeds it.
- It changes no runtime behaviour today.

`pets/research/content-inventory.md` line 170 says "ability set 5" for template 211. The seed has set 4, the set NM-D20 and D-NR7 use. The inventory line is stale and was not edited here.

## Step 2: How 584 and 710 reach the presentation

### Answer

- **584 "Staff Auto Attack" (ranged).** It plays event set 3, the ranged single-shot template `KIS-abilities_human.KIS-SA_Sing_Source`.
- **710 "Staff Melee AA" (melee).** It plays event set 300, `KIS-SA_Melee_Source`.
- **Neither template knows the ability.** Both read the attacker's equipped weapon BodyComponent through `ComponentSlotData` (slot `Weapon`) and get everything weapon-specific from its Kismet-data entries in `KD_WP-Goauld`.
- **The body's arm motion comes from the stance table.** The ribbon component declares weapon type 7, which matches stance 5, the `RibbonDevice` AnimSet. Whether that byte reaches the pawn is UNRESOLVED (see below).

### Event set to Kismet chain

The seed rows are `db/resources/Events/Seed/event_sets_sequences.sql` lines 1495-1509, with `sequences.sql`.

| Event set | Sequence | Event | Kismet template | Extra |
|---|---|---|---|---|
| 3 | 2182, 2617, 2618, 2619 | 1000, 1004, 1007, 1006 | `KIS-abilities_human.KIS-SA_Sing_Source` | |
| 3 | 3 | 1001 (Ability_End) | `KIS-SA_Sing_Source` | |
| 3 | 2969 | 1002 | `KIS-SA_Effect_Source` | nvp sfx1 `abil_hum/statecast/interupt` |
| 300 | 346 | 1001 | `KIS-SA_Melee_Source` | |
| 300 | 2959 | 1002 | `KIS-SA_Effect_Source` | sfx interupt |

Evidence class: CURRENT CIMMERIA IMPLEMENTATION (seed). The mapping of melee to 300 and ranged single-shot to 3 is the shipped rule in [ability-animation-links.md](../../../reverse-engineering/findings/ability-animation-links.md) (STRONGLY INFERRED, Tier 2). Status: Strongly inferred.

### What the weapon component supplies

All entries below are ORIGINAL CLIENT VERIFIED. Status: Original asset verified.

The weapon component, `<client>\CookedPC\Packages\Character\WP-Goauld.upk` export 5, BodyComponent `WP_Ribbon_Elec_1A`:

- Its tagged properties start with `Weapon = 7` (ByteProperty).
- Next is `BodyVisuals`, an array of one element.
- `upk_info --properties 5` cannot decode the blob (it prints only `AnimTreeName = Raw`). The values were read with a raw tagged-property walk.

Its Kismet-data entries, in `<client>\CookedPC\Packages\Character\KD_WP-Goauld.upk`:

| Export | Entry | SequenceEvent | KeyName | Strings and names |
|---|---|---|---|---|
| 288 | `GA-Sing_Ribbon_Elec_1A` | 2 | `singBeam` | `ribbon_elec_1a/atk/sing`, socket `Muzzle` |
| 5 | `GA-BurstASR_Ribbon_Elec_1A` | 2 | `singBeamContinued` | `ribbon_elec_1a/atk/burstASR`, `Muzzle` |
| 40 | `GA-Equip_Ribbon_Elec_1A` | 24 | `equip` | `ribbon_elec_1a/hand/arm`, `cRXtoRD`, `sRXtoRD` |
| 324 | `GA-Unequip_Ribbon_Elec_1A` | 25 | `unequip` | `ribbon_elec_1a/hand/away`, `cRDtoRX`, `sRDtoRX` |
| 81 / 163 / 123 | `GA-Hit` / `HitCrit` / `HitCrit2x_Ribbon_Elec_1A` | 7 / 8 / 9 | `Hit` | `ribbon_elec_1a/atk/hit[Crit]`, flinch `xShocked` / `xShocked` |
| 204 | `GA-HitGlance_Ribbon_Elec_1A` | 10 | `Hit` | `ribbon_elec_1a/atk/hitGlance`, no flinch name |
| 245 | `GA-HitMiss_Ribbon_Elec_1A` | 11 | `Hit` | none |
| 280 | `GA-Ribbon_Melee_01` | 2 | `Melee1` | `melee_punch/atk/hit`, anim `sMAttack1` |
| 281 | `GA-Ribbon_Melee_Info` | 2 | `MeleeInfo` | `melee_punch/atk/hit`, socket `Top` |

Notes:

- The ranged template's key is `singBeam`, a beam, not a projectile. The Elec ribbon's visible attack is a beam from socket `Muzzle` plus the `ribbon_elec_1a/atk/sing` sound.
- The melee template reads `Melee1` and gets `sMAttack1` plus the `melee_punch` sound. The Ashrak's melee is a punch-style ribbon strike, not a staff swing.

### Stance selection

From `<client>\CookedPC\Packages\Character\BS_GoauldMale.upk`, BodySet export 51, `BodyStances`. ByteProperty values were decoded raw. Evidence class: ORIGINAL CLIENT VERIFIED. Status: Original asset verified.

| Stance | AnimSet (`GM_Animation`) | Combat | MeleeDist | Weapon |
|---|---|---|---|---|
| 0 | Generic | 0 | 0 | 0 |
| 1 | Relaxed | 2 | 0 | 0 |
| 2 | OneHanded | 0 | 0 | 1 |
| 3 | StaffMelee | 0 | 1 | 3 |
| 4 | StaffRanged | 0 | 2 | 3 |
| 5 | RibbonDevice | 0 | 0 | 7 |
| 6 | StaffShared | 0 | 0 | 3 |
| 7 | Hand2Hand | 1 | 0 | 4 |
| 8 | Knife | 0 | 0 | 5 |

How the client picks from this table:

- The client does not pick one stance. `FUN_00e7b4c0` loads the union of the AnimSets of every row whose keys match the pawn's three bytes, with 0 as a wildcard on either side.
  - The bytes are `pawn+0x3d0` (combat: 1 if `BSF_InCombat`, else 2), `+0x3d1` (melee distance) and `+0x3d2` (weapon).
  - Source: [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md). ORIGINAL CLIENT VERIFIED (static Ghidra).
- `pawn+0x3d2` is written from appearance proxy `+0x34`, default 4. Whether it carries the component's `Weapon` byte is UNRESOLVED (that doc's U9).

What that means for the Ashrak:

- **`WP_Ribbon_Elec_1A` declares `Weapon = 7`.** If the pawn byte is 7, the union is Generic + `RibbonDevice`, plus `Relaxed` while not in combat.
  - `RibbonDevice` is `GM_Animation.upk` export 1469, 141 sequences. It holds `sMAttack1`/`sMAttack2` and the aim grid.
- **If the byte stays at the default 4,** the union is Generic + `Hand2Hand` in combat (`Hand2Hand` has Combat 1, so it matches only `BSF_InCombat`), and Generic + `Relaxed` out of combat (Combat byte 2). `Hand2Hand` has `sMAttack*`-style fist attacks.
- **Evidence class for both readings.** The row bytes are ORIGINAL CLIENT VERIFIED. That the component byte reaches `+0x3d2` is STRONGLY INFERRED at best.
- **No staff AnimSet loads in either case.** Staff stances 3, 4 and 6 need weapon byte 3.

### Other ribbon NPCs

| Who | Weapon source | Abilities | Evidence class |
|---|---|---|---|
| Templates 210, 211, 1404, 1535, 1536, 1545 | component `WP_Ribbon_Elec_1A`, no item | set 4 (584 / 710) | CURRENT CIMMERIA IMPLEMENTATION |
| Player Elec ribbon items | item | 584 / 710 | ORIGINAL CLIENT VERIFIED |
| Player non-Elec ribbon items | item | 712 / 711 (set 300) | ORIGINAL CLIENT VERIFIED (items); set link STRONGLY INFERRED ([ability-animation-links.md](../../../reverse-engineering/findings/ability-animation-links.md)) |

### Reading against the observation

"Holds his hand out, no effects":

- The hand-out pose fits `RibbonDevice` aiming. STRONGLY INFERRED.
- The missing beam is consistent with the Sing chain not completing its `ComponentSlotData` reads. That chain needs a component in slot `Weapon` ([npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md) line 42). It is also consistent with the beam never being started.
- Which of the two is the case is UNRESOLVED statically. Next source: an NM-V lab probe of the Sing chain on 211 (C15 `not-searched-exhaustively`).
- The NPC phase sequences carry `getAmmoType=false` (same file, line 71), which rules out the ammo lookup as the blocker for this body. STRONGLY INFERRED.

## Step 3: Male Goa'uld hit names, and why a hit T-poses

### Which name plays

- The flinch name is chosen by the attacker's weapon, not by the target.
- `Sing_Target` reads the Source's `Weapon` slot, key `Hit`, and gets `cHit`/`sHit`. A burst reads `HitBurst` and gets `cHitS`/`sHitS`.
- The name is then played on the target body's current stance AnimSet.
- Sources: [player-hit-slot.md](player-hit-slot.md) and [hit-reaction-pipeline.md](../../../reverse-engineering/findings/hit-reaction-pipeline.md). ORIGINAL CLIENT VERIFIED for the Kismet wiring; STRONGLY INFERRED that the AnimSet is the current stance's.
- So when a player hits the Ashrak, the name comes from the player's weapon KD, and the Ashrak's stance AnimSet must contain it.

### Hit names per male Goa'uld AnimSet

Package `<client>\CookedPC\Packages\Character\GM_Animation.upk`, exports 1464-1472. Read from `Sequences` and each `AnimSequence.SequenceName`. Evidence class: ORIGINAL CLIENT VERIFIED. Status: Original asset verified.

| AnimSet | Export | Seqs | `sHit`/`cHit` | `sHitC`/`cHitC` | `sHitS`/`cHitS` | `sHitKD_*` | Stunned |
|---|---|---|---|---|---|---|---|
| Generic | 1464 | 49 | no | no | no | no | no |
| Hand2Hand | 1465 | 79 | yes | yes | `cHitS` only | yes | yes |
| Knife | 1466 | 79 | yes | yes | `cHitS` only | yes | yes |
| OneHanded | 1467 | 143 | yes | yes | yes | yes | yes |
| Relaxed | 1468 | 74 | yes | yes | yes | yes | yes |
| RibbonDevice | 1469 | 141 | yes | yes | `cHitS` only | yes | yes |
| StaffMelee | 1470 | 27 | yes | yes | no | yes | no |
| StaffRanged | 1471 | 91 | yes | yes | no | yes | no |
| StaffShared | 1472 | 49 | no | no | yes | no | yes |

- Name-table indices: `cHit` 104, `cHitC` 105, `cHitS` 109, `sHit` 216, `sHitC` 217, `sHitS` 221.
- Every set has 65 track bones.
- The preview skeleton for `RibbonDevice`, `Hand2Hand` and `Knife` is `BS_HumanMale.HM_RefSkelMesh`. The others use `BS_GoauldMale.GM_RefSkelMesh`, and `Generic` uses `MOB_AN_Android.AN_Android`. This is the editor preview field only; it does not prove a skeleton mismatch.

### The three candidate causes

| Cause | Finding | Evidence class | Status |
|---|---|---|---|
| Missing `CachedNodeNames` | Ruled out. `BS_GoauldMale` BodySet export 51 lists 12 names, identical to `BS_HumanMale`: Playback, sRecoilPlayer, MaskChooser, RecoilBlend, TorsoBlender, cRecoilPlayer, sRecoilBlend, cRecoilBlend, PlaybackChooser, StationaryChooser, cPlayback, MaskStyleChooser. Its tree `SGWAnimTrees.GoauldAnimTree` (export 254 in `SGWAnimTrees.upk`) has players `sRecoilPlayer`, `Playback`, `cRecoilPlayer` and `cPlayback` (exports 567-570), matching `AvatarAnimTree` 563-566. | ORIGINAL CLIENT VERIFIED | Original asset verified |
| Wrong slot | Unlikely to explain `sHit`. With weapon byte 7 or the default 4, the in-combat union (Generic + `RibbonDevice`, or Generic + `Hand2Hand`) has `sHit`/`cHit`/`sHitC`. | ORIGINAL CLIENT VERIFIED (bytes, clip lists); union rule ORIGINAL CLIENT VERIFIED (static); the pawn's actual byte UNRESOLVED (U9) | Strongly inferred |
| Missing clip | Leading cause. (a) A burst hit asks for `sHitS`. In combat (`BSF_InCombat` set, so `Relaxed` with Combat 2 drops out), neither union has `sHitS`. Out of combat, `Relaxed` supplies it. (b) If the pawn's weapon byte matches no row (any value other than 0, 1, 3, 4, 5 or 7), in combat only `Generic` loads, and every hit name is missing. | ORIGINAL CLIENT VERIFIED (clip lists); that a missing name gives the reference pose is UE3 behaviour, STRONGLY INFERRED, not read in the binary | Strongly inferred |

Which of (a) and (b) the tester saw is UNRESOLVED statically. (a) is the better fit: the NPC combat-flag fix in [npc-attack-presentation.md](../../../reverse-engineering/findings/npc-attack-presentation.md) sets `BSF_InCombat` on a fighting NPC, which drops `Relaxed` from the union.

The cheapest discriminator is the tester's weapon:

- a burst weapon (SMG, assault rifle) fits (a);
- a single-shot or melee weapon that still T-poses points to (b).

Failing that, the next source is an NM-V lab probe that reads `pawn+0x3d0..0x3d2` and the mesh AnimSets on the Ashrak when it is hit. C15 status for the T-pose cause: `not-searched-exhaustively`.

Fix routes for NM-D15 (the choice is the architect's):

- server-side: none established. Setting `BSF_InCombat` does not restore `sHitS` for candidate (a): it only removes `Relaxed` from the union, and the in-combat sets for weapon bytes 4 and 7 lack `sHitS`. A server route for candidate (b) would depend on the pawn weapon byte (U9), UNRESOLVED;
- client-side: an AnimSet with `sHitS` added to `RibbonDevice`. This would be a new client patch outside the approved set, so it needs OD-5 (owner-decisions.md) before NM-D15 may cut it.

Neither is decided here.

## Step 4: The combat-log name source

### Answer

- **The ability text is client-side.** The words "Staff Auto Attack" and "Staff Melee AA" come from the client's own cooked ability resource, not from the server.
- **The name is shipped data.** The log saying "staff" is the shipped name of 584 and 710, which the Electricity ribbons share with the Staff weapons.
- **Not renamed.** Per the packet rule, the abilities are not renamed.

### Evidence

| Claim | Evidence class | Status |
|---|---|---|
| `CookedDataAbilities.pak` `_584`: `AbilityName="Staff Auto Attack"`, `IsRanged=true`, `CooldownSeconds=3`, `Flags=21`, EffectIds 646, description "Ranged Single Target Attack -250F -25H". `_710`: `AbilityName="Staff Melee AA"`, `IsRanged=false`, cooldown 2, `Flags=277`, EffectIds 736. | ORIGINAL CLIENT VERIFIED | Original asset verified |
| `<client>\Content\UI\Core\ChatWindow\ChatEvents.lua` line 63 `CHAT_onUnitCombat( window, abilityId, hitType, statList )`; line 65 `getAbilityInfo(abilityId)`; line 66 `abilityInfo and abilityInfo.name or Constants_Error.UnknownAbility`; line 204 subscribes `Events.UnitCombat`. | ORIGINAL CLIENT VERIFIED | Original behavior verified (static read) |
| `ChatWindow.int` line 59 `Chatter_AbilityUse = "{PossesiveSourceName} {AbilityName} {HitVerb} {TargetName} for {Damage}."`; line 62 `Chatter_DamageToPlayer` the same with "you". | ORIGINAL CLIENT VERIFIED | Original asset verified |
| `getAbilityInfo` reads the cooked ability resource, not a server row. Server ability additions skip any id the pak already ships (`crates/resources/src/base/resources/apply_ability_additions.rs`), so `db/resources` ability names cannot override 584/710. | STRONGLY INFERRED (Lua plus server code read) | Strongly inferred |
| The source name "Ashrak Assassin" is the server's name_id 7751 ([nm-d02-log-names.md](../worknotes/nm-d02-log-names.md)). | CURRENT CIMMERIA IMPLEMENTATION | Not tested (seed read) |

C15 status of a non-"Staff" ribbon ability name for 584/710: `absent-verified` for this client build. Both cooked paks were searched; the ribbon-named abilities are 711 and 712, which the Electricity items do not bind. Using 711/712 instead would change D-NR7, which this packet does not reopen.

## Step 5: The armour tier for D15-F1

### Answer: UNRESOLVED

No source read here ties template 211, or any Ashrak NPC, to one armour tier. **OD-2 applies.** Per acceptance D20-2, the NM-D15 gate must raise OD-2 as a BlockedDecision for the owner ([owner-decisions.md](../owner-decisions.md) § OD-2). No tier is invented (D-NY2).

### Sources searched

| Source | Terms | Result |
|---|---|---|
| Worktree, all files | `AR_G_Ashrak`, `AR_GM_Ashrak`, `Ashrak.*Tier` | Only `body_component_visuals.sql` rows (all five tiers of AB, AG, AH, AL, AT for both bodies; about 25 male rows) and `texts.sql` line 40626 `DN_Pet_Ashrak_Tier_1` (empty text) |
| `entity_templates` seed | ribbon templates 210, 211, 1404, 1535, 1536, 1545 | No `AR_G_Ashrak` component on any |
| Pets inventory ([content-inventory.md](../../pets/research/content-inventory.md) line 170) | Summon Ashrak 2825 | Lists the `AR_G_Ashrak` package with five tiers and says "no template uses it"; no tier is named for the NPC |
| Texts | 15596/15597 (mission 1573, disabled); blade names 6951-6955 | No armour tier |
| `CookedDataItems.pak` | Ashrak armour items | No item binds an Ashrak tier to an NPC |
| [ashrak.md](ashrak.md) D15-F1 | | Tier already listed as UNRESOLVED |

C15 status: `not-searched-exhaustively`. Sources not searched:

- another original client build (OD-2 option c);
- retail spawn data or captures, if any are found;
- the map packages that place Ashrak NPCs in Kismet, which were not read for component overrides.

### Owner options

From OD-2:

- (a) keep today's appearance as UNRESOLVED (recommended there);
- (b) pick the closest tier, labelled RECONSTRUCTED;
- (c) wait for another build.

A level-43 NPC next to the Tier 3 item 4476 is a weak hint for tier 3 under option (b). It is STRONGLY INFERRED at best and is not a recovery.

## Aside, not in scope

`BS_GoauldFemale`'s `CachedNodeNames` ends in `None` where the male list has `MaskStyleChooser`.

- ORIGINAL CLIENT VERIFIED (BodySet read).
- It may matter for female Goa'uld hit or mask reactions. Not investigated.
- C15 `not-searched-exhaustively`.

## Summary per step

| Step | Answer | Evidence class | Status |
|---|---|---|---|
| 1 | Electricity ribbon items bind 584/710; 4476 is the level-43 candidate; `weapon_item_id` has no runtime effect; retail value unknown | ORIGINAL CLIENT VERIFIED / STRONGLY INFERRED / UNRESOLVED | Strongly inferred |
| 2 | 584 → set 3 `KIS-SA_Sing_Source` (`singBeam`); 710 → set 300 `KIS-SA_Melee_Source` (`Melee1`, `sMAttack1`); the component declares `Weapon = 7`, which would load `RibbonDevice` (pawn byte UNRESOLVED, U9) | ORIGINAL CLIENT VERIFIED (assets); STRONGLY INFERRED (chain) | Strongly inferred |
| 3 | Hit names tabled; `CachedNodeNames` ruled out; leading cause is a missing clip (`sHitS` absent from the in-combat AnimSet union, or only `Generic` loaded) | ORIGINAL CLIENT VERIFIED / STRONGLY INFERRED | Strongly inferred |
| 4 | Client cooked `AbilityName` through `getAbilityInfo` → `CHAT_onUnitCombat`; "Staff" is shipped | ORIGINAL CLIENT VERIFIED | Original behavior verified (static) |
| 5 | No tier source found | UNRESOLVED | Unresolved; OD-2 BlockedDecision at the NM-D15 gate |
