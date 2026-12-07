# ScavDog 76: abilities 983 and 984, original stats and the idle drool trigger (NM-D49)

> Packet NM-D49 (wave A6-2), base `b3d711a56`. Static read of the cooked client data and packages only: no client launch, no lab, no Ghidra, no x64dbg, no cargo. No client bytes left the client tree.
> Every result: `not tested`. Nothing here was run in the game (TEST ONLY / NOT TESTED LIVE does not apply: there is no test).
> Closes the research half of dossier rows W13, W14 and W15 in `design/scavdog-remaining-work.md`.

Paths: `L` = `docs/analysis/npc-combat-master/`; `F` = `docs/reverse-engineering/findings/`; `R` = `db/resources/`; `LDB` = `deprecated/db-monolithic-sql/db-deprecated/resources.sql`; `QA` = `..\SGW\Stargate Worlds-QA\Working\`; `ED` = `..\SGW\Editor-download\`; `SC` = `QA\SGWGame\SourceCache.en-us\` (the cooked data paks, ZIP archives of one XML record per id).

Short answer:

1. Abilities 983 Bite and 984 Infected Bite exist in the cooked data with full records, but **no cooked record, package or legacy row ties either one to template 76 or to `MOB_ScavDog`**. They sit in a block of player-class abilities, not a creature block. **confirmed missing from the inspected sources** (for the link).
2. No cooked data pak, package, uncompressed map or config in the client tree holds a level, health or damage value for any mob body (`SGW.exe` not searched). There is no cooked mob or creature table. The only stat-like data are the per-ability damage strings on 983, 984 and 1433. **confirmed missing from the inspected sources** (in the client); the original values were server data that no held source carries.
3. **No cooked package, map, pak or config binds `VFX-Idle1Drool` or `VFX-Idle2Drool`**: no anim notify, no AnimTree node, no Kismet node, no map reference, no cooked data string. The particle systems exist and are orphaned (compressed maps not decompressed). **available but not activated**.

## 1. Sources and method

Search terms, case-insensitive: `idle1drool`, `idle2drool`, `vfx-scavdog`, `scavdog`, `drool`, `mob_scav` (byte search of whole files and file names); `scav`, `drool`, `pitbull`, `dog`, `dogs`, `bite` (cooked pak text); ability ids `983` and `984` as whole tokens (cooked paks); animal-like ability names `bite|claw|pounce|howl|maul|snarl|growl|lunge|rend|gnaw|feral|rabid|infect|fang|savage|tackle|scaveng|beast|hound|dog|frenz`.

| Source | Path | Files | Terms | Hits | C15 class |
|---|---|---|---|---|---|
| a. Cooked data paks | `SC\*.pak` | 21 paks (every entry of every pak read) | ids `983`, `984`; text `scav\|drool\|pitbull\|dog\|bite` | Abilities `_983`, `_984`; Effects `_1092`, `_1093`, `_1758`; TextStrings `_5478`, `_5482`, `_6129`, `_6133`; unrelated id collisions (§ 2.3); `dog` only in TextStrings `_6971`, `_17097`, `_17098`; `scavdog`, `drool`, `pitbull` 0 (`scav` alone: 57 entries, all scavenger wording, none a dog) | n/a (class per finding in § 2 to § 4) |
| b. QA client tree | `QA` | 8,049 | byte and file-name search, first six terms; compressed `.umap` bodies and name tables are not visible to a byte search | 7 files: `Engine\Config\GameplayEngine.ini` (`mob_scav`), `SGWGame\Content\audio\mobs\mob_scav.fev` and `.fsb`, `CookedPC\Packages\Character\MOB_ScavDog.upk`, `VFX-ScavDog.upk`, `CookedPC\Packages\GLB_Components.upk` (`mob_scav`, `scavdog`), `CookedPC\Maps\Lucia\Lucia-00010004.umap` (`drool`) | n/a (class per finding in § 2 to § 4) |
| c. Editor-download tree | `ED` | 27,657 | as b | 9 files: the same 7 under `extracted\`, plus `extracted\SGWGame\Config\SGWEngine.ini` (`mob_scav`) and `extracted\Engine\EditorResources\FaceFX\FonixData.cdf` (`drool`, a speech-phoneme data file) | n/a (class per finding in § 2 to § 4) |
| d. Package tables | `MOB_ScavDog.upk`, `VFX-ScavDog.upk` via `python -I tools/upk_parser.py <file> --names 0 --imports 0 --exports 0` | 2 | names, imports, exports | as recorded in `F/scavdog-combat-assets.md` § 1; no new export or name | n/a (class per finding in § 2 to § 4) |
| e. Legacy DB dump | `LDB` | 1 | `ScavDog\|Scavdog`, `(<n>, 983)`, `(<n>, 984)` | template 76 at line 55286 (`ability_set_id` NULL, no `move_speed` column; today's seed row at `R\Entities\Seed\entity_templates.sql:171` has `ability_set_id` 6 and `move_speed` 0.8125); body, mesh and static-mesh rows; `event_sets_sequences (540, 983)` and `(540, 984)` (Kismet sequence ids, not abilities) | not found by the searches performed (for an ability link or stats) |
| f. Legacy Python server and other deprecated trees | `deprecated\` | all | `Infected Bite\|\bBite\b\|ScavDog\|scav_dog\|Scavdog` | only `LDB` (row e) | not found by the searches performed |
| g. Current seeds | `R\Abilities\Seed\`, `R\Entities\Seed\entity_templates.sql:171` | n/a | `983`, `984` | 983 in set 6 comment only (unassigned), set 361 Horden (NX-17), sets 380 AMBRat and 381 Carnosaur (NR-05); 984 in no set | n/a (CURRENT CIMMERIA IMPLEMENTATION) |

Not searched: `..\SGW\Client` (5.3 GB; another copy of the same build per `straegis-original-data.md` § 1 row c), the `SGW.exe` code (no Ghidra in this packet), and web archives. None of these can hold a server-side stat table; `SGW.exe` is the only one that could hold a hard-coded drool trigger (§ 4.3).

## 2. Abilities 983 and 984 (W14)

### 2.1 Cooked records

All values from `SC\CookedDataAbilities.pak` and `SC\CookedDataEffects.pak`. **ORIGINAL CLIENT VERIFIED** (cooked data, static read).

| Field | 983 Bite | 984 Infected Bite | 1433 Mob Strike (for comparison) |
|---|---|---|---|
| `AbilityTypeId` | 5 | 5 | 5 |
| `TargetTypeId` | 2 | 2 | 2 |
| `MinRange`, `MaxRange` | 0, 0 | 0, 0 | 0, 0 |
| `IsRanged`, `PassiveYN` | false, false | false, false | false, false |
| `Flags` | 1 | 1 | 261 |
| `Velocity` | 100 | 100 | 100 |
| `CooldownSeconds` | 3 | 25 | 2 |
| `WarmupSeconds` | 0 | 0 | 0 |
| `Target_Collection_Method` | 1 | 1 | 1 |
| `Threat_Level_id`, `Taunt_Adjustment`, `TrainingCost` | 0, 0, 0 | 0, 0, 0 | 0, 0, 0 |
| `IconLocation` | `set:CoreWidgets image:IconMissing` | same | same |
| `AbilityDesc` | `Melee Attack / -125F / -15H` | same | same |
| `EffectIds` | 1092 | 1758, 1093 | 1717 |
| `MonikerID` | 1470900795 | 1470900795 | 1470900795 |
| Display name text | `_5478` "Bite" | `_5482` "Infected Bite" | n/a |
| Description text | `_6129` (empty) | `_6133` (empty) | n/a |

| Effect | Name | `AbilityId` | Pulses | Description | Other |
|---|---|---|---|---|---|
| 1092 | Bite Damage | 983 | `PulseCount` 1, `PulseDuration` 0 | `-125F -15H` | `Flags` 0 |
| 1093 | Bite Damage | 984 | `PulseCount` 1, `PulseDuration` 0 | `-125F -15H` | `Flags` 0 |
| 1758 | Infected Bite Effect | 984 | `PulseCount` 4, `PulseDuration` 1 | `You are inflicted with an infection. / -25H every second for 4 seconds` | `Flags` 68, `Use_Ability_Velocity` true |

The cooked records match `R\Abilities\Seed\abilities.sql:5036` and `:5040` (spot-checked: names, cooldowns, effect ids). The description strings name damage numbers; the effect records carry no damage field, so the numbers are designer text, not a cooked formula.

### 2.2 Link to template 76 or `MOB_ScavDog`

- No cooked record names template 76, `ScavDog`, `MOB_ScavDog` or any body set. The ability and effect records have no body, template or mob field at all.
- No ability set or mob-to-ability table exists in the cooked paks (the pak list is in § 3).
- The legacy DB holds no `ability_set_abilities` row for 983 or 984; template 76 has `ability_set_id` NULL there (`LDB:55286`); today's seed gives the template set 6, which holds only 1433 (RECONSTRUCTED, NC-13).
- `MOB_ScavDog.upk` names no ability (its Kismet hooks are death and hit only, `F/scavdog-combat-assets.md` § 1).
- Neighbouring ids 962-1005 are player-class abilities (turrets 962-974, Swing 976, Shiv 979, Stab 980, Intimidation 981, Blinding Shot 982, Launch Grenade 985, dart pistols 988-1000). There is no creature id block; the only other animal-like names are Savage Blows 1732, 1786 and 2007, which are staff abilities.
- 983, 984 and 1433 share the description `Melee Attack -125F -15H` and the moniker 1470900795, which marks them as one generic designer template for mob melee, not a ScavDog kit.

Verdict: the link is **confirmed missing from the inspected sources** in the client and legacy data (sources a, b, c, d, e, f). The names "Bite" and "Infected Bite" fit a dog, but they fit AMBRat, Carnosaur and Horden equally, and the seed already gives 983 to all three. Any ScavDog assignment of 983 or 984 stays **RECONSTRUCTED** (design judgement), as `F/scavdog-combat-assets.md` § 6 and D-NC5 already record.

### 2.3 Id collisions that are not ability references

Same digits, other namespaces; none is an ability reference: CharCreation `ChoiceId` 983 and 984 (`BS_HF_Head_03`, `_04`); Dialogs `_983`, `_984`; KismetSeqEvent `_983`, `_984` (DialogVO `VolumeDuckDown`, `VolumeDuckUp`) and KismetSetEvent set 540 that lists them (the `LDB` `event_sets_sequences` rows); KismetSetEvent `_983`, `_984` (own set ids); Missions `_225` objective ids 983 and 984; InteractionSet `_4691` `DialogID` 984; TextStrings monikers 983 and 984 and texts `_16913`, `_16914`, `_22141`, `_22142`. Class: not applicable (not ability references).

## 3. Original stats (W13)

The cooked paks are: BehaviorEvents, Blueprints, CharCreation, Abilities, Containers, Dialogs, Effects, Items, KismetSeqEvent, KismetSetEvent, Missions, Stargates, Disciplines, Interactions, InteractionSet, Paradigm, Sciences, WorldInfo, ErrorStrings, SpecialWords, TextStrings. None is a mob, creature, template or NPC-stat table. Entity templates, levels, health and damage were server data (CME database), which no held source contains (`straegis-original-data.md` § 1 reaches the same conclusion for the Straegis family).

| Field | Original value | Source | Evidence class | C15 class |
|---|---|---|---|---|
| Level | not found; name-only hint 1-3 (below) | TextStrings `_6971` | STRONGLY INFERRED (hint only) | not found by the searches performed |
| Health (max) | not found | sources a-f | UNRESOLVED | confirmed missing from the inspected sources (cooked data, packages, uncompressed maps, config); `SGW.exe` not searched; not searched exhaustively (server DB: not held) |
| Focus | not found | sources a-f | UNRESOLVED | confirmed missing from the inspected sources (cooked data, packages, uncompressed maps, config); `SGW.exe` not searched; not searched exhaustively (server DB) |
| Damage per hit | not found per body; per ability only: `-125F -15H` on 983, 984 and 1433 (designer text) | § 2.1 | ORIGINAL CLIENT VERIFIED (the text); UNRESOLVED (the body value) | confirmed missing from the inspected sources (cooked data, packages, uncompressed maps, config); `SGW.exe` not searched |
| Rank | not found; name-only hint `Pvt` | TextStrings `_6971` | STRONGLY INFERRED (hint only) | not found by the searches performed |
| Test variants | none found; no second dog template in the cooked data or `LDB` | sources a, e | UNRESOLVED | not found by the searches performed |
| Faction, alignment, event set | 10, 0, 570 | `LDB:55286` (same as `R\Entities\Seed\entity_templates.sql:171`) | EARLIEST LEGACY DATA | n/a |

The name hint: TextStrings `_6971` is "Guard Dog" with `MonikerName` `DN_Mb_Castle_Guard_Dog_Pvt_1-3`. The `DN_Mb_<zone>_<name>_<rank>_<levels>` pattern elsewhere (for example `DN_Mb_Tollana_Lucian_Scavenger_5-20`) reads as a mob display name with its level band. Nothing ties text 6971 to template 76: the template's `name_id` is NULL in both `LDB` and the seed, and no cooked record carries a template id. If 6971 is the ScavDog's name, the original band was levels 1-3, rank Pvt, on a Castle map. This stays **STRONGLY INFERRED** at most, and the name itself belongs to D-NM15. Mission texts `_17097` "Collect a Pristine Wild Dog Hide" and `_17098` "Kill Elite Wild Dog" (`DO5-1` and `DO6-1_Ms_A02_Lucia_SGC_XvRipArmor_*`) name a second, elite dog on Lucia; they give no stats and no template.

PROPOSAL (not applied; seeds unchanged): if the owner accepts the 6971 hint under D-NM15, keep template 76 at level 1 (it already is) and record the 1-3 band and the Pvt rank in the dossier; no health or damage seed change follows from this packet.

## 4. Idle drool trigger (W15)

### 4.1 What exists

`VFX-ScavDog.upk` exports 322 `VFX-Idle1Drool` and 323 `VFX-Idle2Drool` are top-level `ParticleSystem`s (`F/scavdog-attack-binding.md:86`). `MOB_ScavDog.upk` has an AnimTree with an `AnimNodeRandom` `IdleRandomizer` (export 10) whose children `Idle1` and `Idle2` (exports 13 and 14) play sequences 19 and 20 (`F/scavdog-combat-assets.md` § 1). The names match one to one: `Idle1` with `VFX-Idle1Drool`, `Idle2` with `VFX-Idle2Drool`. **ORIGINAL CLIENT VERIFIED** (export tables).

### 4.2 What binds them: nothing found

| Candidate trigger | Where it would be | Found | Source |
|---|---|---|---|
| Anim notify (`AnimNotify_PlayParticleEffect` or similar) on `Idle1`/`Idle2` | `MOB_ScavDog.upk` sequence `Notifies` arrays and name table | no: no sequence has `Notifies`; no `AnimNotify*` class or particle name in the name table | `F/scavdog-combat-assets.md` § 1; source d |
| AnimTree node | `MOB_ScavDog.upk` AnimTree | no: only BlendBySpeed, BlendList, Random, Sequence and `SGWAnim_SequenceListPlayer` nodes; no particle or SkelControl node | source d |
| Body-level particle list | `BodyParticles` on the body set | no: count 0 | `F/scavdog-combat-assets.md` § 1 |
| Kismet node in the mob package | `MOB_ScavDog.upk` Kismet | no: death and hit hooks only | `F/scavdog-combat-assets.md` § 1 |
| Kismet or reference in any other package or map | every uncompressed `QA` and `ED` file | no in the uncompressed files: `VFX-ScavDog`, `idle1drool` and `idle2drool` occur only inside `VFX-ScavDog.upk` itself. The compressed `.umap` files (about 3,890 of 5,083, see beacon-map-kismet.md § 3) were not decompressed by this packet (NM-D47 decompressed them but searched Beacon terms only), so a name inside one is not excluded: `not searched exhaustively`. `GLB_Components.upk` hits only the name-table entries `BS_MOB_ScavDog` and `MOB_ScavDog`, beside the other mob body sets: the `Mission_Loot` component's body-set list (`LDB:14695`). The `Lucia-00010004.umap` `drool` hit is 5 bytes inside binary pixel data at offset 362875 (no name-table entry), a coincidence | sources b, c |
| Cooked data (sequence, event set, NVP) | `SC\*.pak` | no: no `drool` and no `scavdog` string in any pak (`scav` matches only scavenger wording) | source a |
| Config | `GameplayEngine.ini`, `SGWEngine.ini` | no: `mob_scav` lines are FMOD sound settings (already in `F/scavdog-combat-assets.md`) | sources b, c |

`VFX-ScavDog.upk` imports particle classes only and nothing outside it imports it, so no cooked object can load the drool systems by reference. A string load by name (`DynamicLoadObject` with `VFX-ScavDog.VFX-Idle1Drool`) would leave the literal string in some file; the byte search found none outside the package.

Verdict: the trigger is **available but not activated**. The assets are original and unused by any cooked binding in this build. Evidence class for the absence: **STRONGLY INFERRED** (static search; compressed maps not decompressed; a hard-coded native trigger in `SGW.exe` is not excluded, § 4.3).

### 4.3 Remaining route and what it implies

- `SGW.exe` was not searched (no Ghidra in this packet). A native hook would need the package or system name as a string in the executable or a generic "play `VFX-<sequence name>`" rule. The second is worth one check: another creature package pairs a `VFX-Idle2` particle system with its `Idle2` sequence the same way (`F/organic-creature-assets.md:92`, `:171`), so a `VFX-<sequence>` naming rule is plausible. Next source: a Ghidra string search for `VFX-` format strings in `SGW.exe`; class until then: **not searched exhaustively** (for a native name-pattern trigger).
- If no native rule exists, the drool was never wired in this build (cut or unfinished work), and any restoration is a server-sent or client-patched effect: **RECONSTRUCTED**, which is the V05-1 idle half's decision.

## 5. Dossier and register updates (for NM-D24b, not applied here)

| Row | Current text | Proposed change |
|---|---|---|
| W13 / `npc/scavdog-76.md`, Stats section | Original statistics "Not researched"; test variants "Not researched" | Original statistics: none in the client (confirmed missing from the inspected sources); level 1-3, rank Pvt is a name-only hint from text 6971 (STRONGLY INFERRED). Test variants: none found (not found by the searches performed). Cite this file § 3 |
| W14 / `npc/scavdog-76.md`, Abilities section | 983 and 984 "unassigned" | 983 and 984 cooked records listed in this file § 2.1; no original link to template 76 (confirmed missing from the inspected sources); assignment stays RECONSTRUCTED (D-NC5) |
| W15 / `npc/scavdog-76.md`, Effects section, row Idle effects | "what triggers them is not recorded in the source" | No binding exists in any cooked package, uncompressed map or data file (available but not activated, STRONGLY INFERRED); a native name-pattern rule in `SGW.exe` is the one unsearched route (§ 4.3) |
| V05-1 idle half (`design/scavdog-remaining-work.md`, NM-V05 readiness section, row V05-1) | "Drool trigger RE" | Research done; remaining step is either the `SGW.exe` string check or an owner call to restore the drool as RECONSTRUCTED |

## 6. Labels used

ORIGINAL CLIENT VERIFIED: cooked records in § 2.1, export names in § 4.1. EARLIEST LEGACY DATA: `LDB` template row. STRONGLY INFERRED: the 6971 level and rank hint; the absence of a drool binding. RECONSTRUCTED: any ScavDog use of 983 or 984; any drool restoration. UNRESOLVED: original health, focus and per-body damage. PROPOSAL: § 3 only. Not tested live.
