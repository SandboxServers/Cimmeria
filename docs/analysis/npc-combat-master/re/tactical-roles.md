# Tactical roles, cover and positioning per role (NM-B14)

Packet NM-B14 ([work-packets-ad4b.md § NM-B14](../work-packets-ad4b.md#nm-b14-tactical-roles-and-cover-per-role-research-continuation)). Research only: no seed or code change. Every gameplay result here is **Not tested** in the game.

## Summary

Review 3 § 4 and § 18 ask that a soldier, a sniper, a melee brute and a creature fight differently. This packet looked for the original role model behind that request.

The original data declares a per-mob tactical vocabulary on `SGWMob`: `roleId`, `intelligenceId`, `mobTypeId`, `minIdealRange` (default 0), `maxIdealRange` (default 35), `useCover`, `CombatStance` (cover stance, an `EStance` value), `priorStance` and `bCoverFromTarget`. The vocabulary has no values anywhere that was searched:

- No legacy Python or C++ reads any of these properties.
- No role, mob-type or intelligence enumeration exists in `enumerations.xml`.
- `entities.xml` and the client `.ini` files carry no AI template or role section.
- The seeds (`db/resources/`, a Giza reconstruction) carry only one of these properties, `use_cover`. Neither the seeds nor any enumeration has a role column.

So **no named original role was found**: the role ids existed as slots, but whatever filled them (a server-side mob table, or AI scripts) is not in any tree searched (UNRESOLVED, `not-found-by-search`). The four roles from the review are therefore described from what decides behaviour today: the ability set (melee-only, ranged-only, mixed), `use_cover` and `is_stationary`. The gap table at the end names the B packet for each role, or `none`.

## Conventions

- **C2 label.** Per the packet brief, no claim about the original game carries a C2 label above STRONGLY INFERRED. A claim about today's code or seeds carries CURRENT CIMMERIA IMPLEMENTATION, which describes Cimmeria, not the original. The *source* column still names where a fact came from (for example the legacy `.def` files, which the campaign treats as EARLIEST LEGACY DATA).
- **C18 class.** Each row also names its historical class from [contract C18](../work-packets-final.md#contract-c18-historical-evidence-classes). `db/resources/` is "Current Cimmeria implementation", not "Original server data verified".
- **Searches.** Every search carries a [C15](../work-packets-r3a.md) status and names the tree read.
- **C17.** This packet only reaches the "original evidence searched" stage for the role model. No per-NPC C17 stage column advances.
- **Status.** Every behaviour row is **Not tested** in the game; code rows are read from source, not observed at runtime.

## 1. The original role data

### 1.1 `SGWMob.def` properties

Source: `entities/defs/SGWMob.def`, the legacy entity definition. C18: Strongly inferred, for meaning drawn from names and comments. The declarations themselves come from the legacy def (EARLIEST LEGACY DATA source). C2 label for the meaning column: STRONGLY INFERRED.

| Lines | Property | Type, flags, default | Def comment | Likely meaning (STRONGLY INFERRED) |
|---|---|---|---|---|
| 26-30 | `AIState` | INT32, CELL_PUBLIC, 1 | | `EAIState` (`enumerations.xml:369-385`) |
| 44-48 | `bCoverFromTarget` | INT8, CELL_PRIVATE, 0 | "flag indicating player's cover state in relation to current target" | whether the target is covered from this mob |
| 49-53 | `lastCoverMove` | INT32 | "last time I started moving to cover" | cover-move timer |
| 54-58 | `lastCoverCheck` | INT32 | "last time I checked for cover" | cover re-check timer |
| 59-63 | `cullLOSBlockers` | INT8, 1 | | LOS query option |
| 64-68 | `CombatStance` | INT8, 0 | "whether and how I use cover" | an `EStance` value (`enumerations.xml:190-198`: Undefined 0, Defensive 1, Conservative 2, Aggressive 3) |
| 69-73 | `priorStance` | INT8, 0 | "The stance I was previously in, and need to return to" | saves the stance around a temporary override |
| 88-92 | `Aggression` | INT8, CELL_PUBLIC, 3 | | `EMobAggressionLevel` (`enumerations.xml:437-446`) |
| 94-98 | `threatXferMultpr` | INT32, 0 | | threat transfer multiplier |
| 100-104 | `minIdealRange` | INT32, CELL_PRIVATE, 0 | | inner edge of the preferred fighting band |
| 106-110 | `maxIdealRange` | INT32, CELL_PRIVATE, 35 | | outer edge of the preferred fighting band |
| 112-116 | `raceId` | INT32, CELL_PUBLIC, 0 | | race |
| 126-130 | `hearingRadius` | INT32, 0 | | perception |
| 131-135 | `intelligenceId` | INT8, 0 | | an `EMobIntel` value (`enumerations.xml:1659-1666`: Low 1, Med 2, High 3) |
| 136-140 | `useCover` | INT8, CELL_PRIVATE, 0 | | per-mob cover switch |
| 156-160 | `mobTypeId` | INT8, CELL_PUBLIC, 0 | | mob type; no enumeration found |
| 161-165 | `roleId` | INT32, CELL_PRIVATE, 0 | | tactical role; no enumeration found |
| 166-190 | `currentlyFollowing`, `followTarget`, `followMinDistance`, `followMaxDistance`, `followAngle` | | | follow formation |

Related members of the same def, already inventoried in [group-tactics.md (NM-H04a)](group-tactics.md) E1: `reservedCoverNode` (380), `grenadeDetectorID` (416), cell methods `changeStance(INT32)` (709), `onReserveCoverSlot` (713), `setNextAbility` (721), `addBehaviorSet` / `removeBehaviorSet` (735 / 739).

The defaults are the only values. All role-shaped properties are CELL_PRIVATE or CELL_PUBLIC with defaults of 0, except `maxIdealRange` 35 and `Aggression` 3. A cell-private property never reaches the client, so the client binary is not expected to hold their values either (STRONGLY INFERRED from the BigWorld cell/client split).

### 1.2 Related enumerations and GM hooks

Source: `entities/defs/enumerations.xml`, `entities/defs/SGWGmPlayer.def`. C2: STRONGLY INFERRED for meaning.

- `EMobMovementType` (`enumerations.xml:1593-1604`): Cover 0, CombatAdvance 1, Patrol 2, Follow 3, Wander 4, Leash 5, Avoid 6. Two of these are combat positioning modes: taking cover and advancing.
- `ECASPosition` (`enumerations.xml:458-467`): FRONT 0, FLANK 1, REAR 2, ABOVE 3, BELOW 4.
- `EMobRank` (`enumerations.xml:447-457`): Animal 1, Standard 2, EliteAnimal 3, StandardElite 4, NamedRare 5, Boss 6. Rank separates animals from humanoids, but it is a difficulty tier, not a tactic.
- `EArchetype` (`enumerations.xml:355-368`) lists player archetypes (Soldier, Commando, Scientist, ...). It is not a mob role.
- No `ERole`, `EMobType` or tactic enumeration exists in the file.
- GM tuning hooks: `gmSetMobStance(INT32)` (`SGWGmPlayer.def:307-310`), `regenerateCoverLinks` (656-661), `changeCoverWeight` with six weights (663-671), and `changeCoverStanceWeight(WSTRING aStanceName, ...)` (673-682). A per-stance weight set means the cover scorer was tuned per stance (STRONGLY INFERRED). The client handler names are cited in [directional-cover.md](directional-cover.md); their values are UNRESOLVED. The cell dispatch row for index 225 records "no stance-weight system" ([cell-method-dispatch-table.md](../../../protocol/cell-method-dispatch-table.md)).

Prior reading of `CombatStance`: [cover-archaeology.md](../../npc-ai-restoration/evidence/cover-archaeology.md) lines 398-414 read it as "how readily this NPC falls back to cover", with `priorStance` restoring it after an override (STRONGLY INFERRED). Ability 1451 "Cover Stance" is the buff granted in a slot (`db/resources/Abilities/Seed/abilities.sql:2077`); it is a different thing from the AI stance.

### 1.3 Seed columns today

Source: `db/resources/Entities/Tables/entity_templates.sql`. C18: Current Cimmeria implementation. C2: CURRENT CIMMERIA IMPLEMENTATION.

| `SGWMob` property | Seed column | Note |
|---|---|---|
| `useCover` | `use_cover boolean` (line 127) | NULL means the runtime default rule (§ 4.1) |
| `minIdealRange`, `maxIdealRange` | none | engagement band is computed from the ability (§ 4.3) |
| `CombatStance`, `priorStance` | none | |
| `roleId`, `intelligenceId`, `mobTypeId`, `raceId` | none | |
| `bCoverFromTarget`, `lastCoverMove`, `lastCoverCheck` | none | runtime state, not template data |
| `Aggression` | none as such | `aggro_radius` (109), `assist_radius` (117) and `faction` stand in |
| `followMinDistance`, `followMaxDistance` | `follow_min_distance`, `follow_max_distance` (80-81) | |

`use_cover` appears 348 times across 15 seed files (one table definition plus the template rows). The NA22 note at `db/resources/Entities/Seed/entity_templates.sql:8` says it is set on the Cellblock and Castle combat templates (ranged guards true, the two retrieval drones false) and left NULL elsewhere. Tally of the single-line `INSERT INTO entity_templates` rows in `db/resources/Entities/Seed/entity_templates*.sql` (568 rows): `use_cover` true 18, false 87, explicit NULL 233, column omitted (so NULL) 230. The multi-line insert at `entity_templates_tollana.sql:16` (templates 420 and 421) is not in the tally. The 348 matching lines are the table file, comments and these rows.

### 1.4 Legacy code that reads them

None found. Searched `deprecated/` (cpp, python, db-monolithic, editor) case-insensitively for `idealrange|ideal_range|usecover|use_cover|combatstance|coverfromtarget|roleid|intelligenceid|mobtypeid|raceid`: 0 hits (`not-found-by-search`). A search for `intelligence` returns only player-stat and minigame hits.

What the legacy mob Python does instead (from [group-tactics.md](group-tactics.md)):

- `deprecated/python/cell/SGWMob.py:166-196` `getTopThreateningEntity`, with a TODO at 185 to weigh "distance, cover, LOS".
- `SGWMob.py:233-269` `selectHostileAbility` takes the first usable ability; a TODO at 227 says "Check distance, LOS".
- `SGWMob.py:267` "TODO: Flee?".

C18: Current Cimmeria implementation of a legacy reconstruction (the Python is Giza-era). C2: STRONGLY INFERRED that the shipped server read these properties somewhere the repo does not hold. The legacy Python never did.

## 2. Role or archetype fields elsewhere

| Tree | What was read | Result | C15 |
|---|---|---|---|
| `entities/entities.xml` | entity registrations | `SGWMob` (12), `SGWSpawnSet` (25), `SGWCoverSet` (27); no AI template, role or archetype attribute | `absent-verified` for this file |
| `entities/` (all defs) | `roleId\|useCover\|IdealRange\|CombatStance\|intelligenceId\|mobTypeId` | only the `SGWMob.def` declarations (original server scripts not available) | `not-found-by-search` |
| `entities/defs/enumerations.xml` | role, mob type, tactic enumerations | none; only `EStance`, `EMobIntel`, `EMobRank`, `EMobMovementType`, `ECASPosition` | `absent-verified` for this file |
| Client `Working\SGWGame\Config\*.ini` (read-only copy of the client tree) | all files | stubs of 57-1858 bytes; no AI, cover or role section | `not-found-by-search` |
| Client `Working\Engine\Config\*.ini` | `cover\|stance\|role\|archetype\|sniper\|tactic\|flank\|AIController\|mobtype\|SGWMob` | editor-thumbnail "Archetype" and distance settings only | `not-found-by-search` |
| Client `SGW.exe` and `SGWGame.u` (via NM-H04a E6) | flank, roleid, intelligenceid, tactic strings | no hits; cover actors, `Event_SlashCmd_SetMobStance`, `Event_NetOut_ChangeCoverStanceWeight`, `IsPrivateBehaviorSet` present | `not-found-by-search` (NM-H04a) |
| `db/resources/` | `role\|archetype\|intelligence` | 1897 matching lines in 83 files: player archetypes (`Archetypes/`), trainer abilities, chain text, template names; no mob role column | `not-searched-exhaustively` (not refined per hit) |
| `db/resources/Entities/Tables/entity_templates.sql` | column list | `use_cover` only; no role, stance, ideal range, intelligence, mob type or rank column | `absent-verified` for this table |
| `crates/` | `roleId\|useCover\|IdealRange\|CombatStance\|intelligenceId\|mobTypeId\|bCoverFromTarget` | doc comments only (`cell-cover/.../ai_integration.rs:58-59`, `cell-world/.../spawn.rs:468`, `entity/.../entity_struct.rs:102`, `wire/.../spawn_record.rs:119`); `combat_stance.rs` hits are the `UpdateCombatStanceWeaponSet` pawn bit, not `EStance` (original server scripts not available) | `not-found-by-search` |

No Ghidra session was opened for this packet; the binary-string evidence is NM-H04a's E6 scan, cited, not repeated.

## 3. Per role: original behaviour

The original data has role slots but no named roles, so the four roles from the review are used as rows. "Original" means what the slots imply; every row is STRONGLY INFERRED at best, and every value is UNRESOLVED.

| Role | Preferred range | Cover use | Flanking or retreat | Group behaviour | C2 |
|---|---|---|---|---|---|
| Soldier (ranged humanoid, mixed kit) | a band `[minIdealRange, maxIdealRange]`; default 0-35 m, per-mob values UNRESOLVED | `useCover` per mob; `CombatStance` sets how readily (Defensive / Conservative / Aggressive) | `EMobMovementType` CombatAdvance and Cover; no flank movement type (`ECASPosition` FLANK is an ability position check, see [group-tactics.md](group-tactics.md) row 3); retreat logic absent (legacy "TODO: Flee?") | per-role data only: `mobGroup`, follow formation fields; see [group-tactics.md](group-tactics.md) rows 1-4 | STRONGLY INFERRED (slots); values UNRESOLVED |
| Sniper (long-range humanoid) | a high `minIdealRange` would express it; no value or template found | `useCover` and a Defensive stance would fit; UNRESOLVED | holds distance; no evidence of a retreat rule | [group-tactics.md](group-tactics.md) row 2 (ranged support) | UNRESOLVED |
| Melee brute (melee humanoid) | `minIdealRange` 0 and a small `maxIdealRange` would express it; no value found | `useCover` 0 (the def default) is consistent; UNRESOLVED | CombatAdvance; no flank or retreat data | [group-tactics.md](group-tactics.md) row 1 (frontline attacker) | UNRESOLVED |
| Creature (animal, `EMobRank` Animal / EliteAnimal) | no evidence beyond the 0-35 default | no evidence a creature took cover; `useCover` default 0 | no evidence | no per-role data | UNRESOLVED |

What *is* supported: the original split positioning into a cover mode and an advance mode (`EMobMovementType`), kept per-mob cover timers (`lastCoverMove`, `lastCoverCheck`), tracked whether the target was itself in cover (`bCoverFromTarget`), and tuned cover choice per stance (`changeCoverStanceWeight`). STRONGLY INFERRED from names, comments and GM hooks; no reader, no values.

## 4. What the current server does

C18: Current Cimmeria implementation. C2: CURRENT CIMMERIA IMPLEMENTATION, read from source; Not tested in the game for this packet. Paths are under `crates/cell-combat/src/cell/service/npc_ai/` unless named.

### 4.1 Who uses cover

- `crates/cell-world/src/cell/space_manager/spawn.rs:471-478` `resolve_use_cover`: a stationary NPC or a prop never takes cover; otherwise `entity_templates.use_cover` decides, and NULL means "takes cover if `faction` is the hostile faction (10)".
- `fight_cover.rs:94`: `route_via_cover` returns at once when `!use_cover || is_stationary || melee_only`.
- `ability_select.rs:93-102` `npc_is_melee_only`: every known ability is a melee swing. Such an NPC never takes cover (NA22).
- `ability_select.rs:257-265` `npc_is_ranged_only`: every known ability is ranged, or has no def.

### 4.2 Cover pick, hold and release

- `fight.rs:217-237` runs the cover step every fight tick; `fight.rs:256-264` lets a ranged-only NPC fire while walking to its slot only when it faces the target and has a shot (D-NM7, NM-B07b).
- `fight_cover.rs:104-119` asks `maintain_cover_for_npc_checked` with `CoverWeights::default()`: one weight set for every NPC, no per-stance or per-role weights.
- `fight_cover.rs:173-179` stops and grants Cover Stance at the slot; `fight_cover.rs:205-206` fires the flank triggers when a slot is lost as flanked.
- `crates/cell-cover/src/cell/cover/ai_integration.rs:73` `COVER_REPICK_COOLDOWN` 6 s and `:77` `COVER_BLIND_GRACE` 3 s; `:63` `SEEK_RETRY` 4 s. These are the runtime counterparts of `lastCoverMove` / `lastCoverCheck`; the original timer values are UNRESOLVED.

### 4.3 Preferred range

- `ability_select.rs:29-39` `effective_max_range`: a melee ability reaches the NPC's melee reach, a ranged ability its seeded `max_range`, a missing def `NPC_ATTACK_RANGE` (30 m, `crates/cell-combat/src/cell/combat/threat/aggro.rs:73`).
- `melee_reach.rs:14` `melee_reach_m`: per-template reach, else `NPC_MELEE_RANGE` 3 m (`aggro.rs:112`).
- `ability_select.rs:164-216` `choose_npc_ability_within_reach`: melee first inside reach (NC-20), else the lowest-id ability that reaches, else hold for a cooling ranged ability.
- `tactical_range.rs:14-39` `holds_for_ranged` (D-NY3, RECONSTRUCTED): beyond melee reach, an NPC whose ranged ability reaches the target waits for it rather than closing to swing.
- `crates/cell-cover/src/cell/cover/ai_integration.rs:60` `RANGED_ENGAGE_FLOOR_FRACTION` 0.5 and `:411`, `:427`: a ranged-only NPC closer than half its attack range looks for cover in its band (NM-B07a, RECONSTRUCTED; its comment cites `minIdealRange` / `maxIdealRange` as defaults only). See [owner-decisions.md](../owner-decisions.md).
- `step_back.rs:53-77`: an NPC with an ability `min_range` or a ranged-only kit steps back from a target in its face (`STEP_BACK_COMFORT` 2 m, `STEP_BACK_MARGIN` 3 m, `STEP_BACK_COOLDOWN` 3 s; NA32).

### 4.4 Roles as they fall out today

| Role | What decides it today | Range | Cover | Flank / retreat |
|---|---|---|---|---|
| Soldier (mixed kit, e.g. sets 4 and 5) | ability set with ranged and melee abilities; hostile faction | ranged `max_range` beyond melee reach, melee swing inside it (`ability_select.rs:177-195`) | yes if `use_cover` true or NULL and hostile (`spawn.rs:471`); not melee-only, so the step runs | flank release and triggers (`fight_cover.rs:205-206`); no step-back (not ranged-only, `step_back.rs:76-77` unless `min_range` > 0) |
| Sniper | no separate kind: a ranged-only NPC with a long `max_range` | ability `max_range`; floor at 0.5 x range when in cover (`ai_integration.rs:411`) | yes, band-keeping pick (NM-B07a) | steps back (`step_back.rs`); flank release |
| Melee brute | melee-only kit | `melee_reach_m` | never (`fight_cover.rs:94`) | no flank or retreat rule; chases |
| Creature | no separate kind: decided by kit and `use_cover` | as its kit | NULL + hostile faction would make a creature with a ranged ability take cover; a melee-only creature never does | as its kit |

There is no `roleId`, `intelligenceId`, `CombatStance` or ideal-range value on the server entity. No `EStance` consumer exists for mobs in `crates/`; `crates/cell-pets` has its own pet stance command (`petChangeStance`, CM 90), which is not the NPC AI stance ([group-tactics.md](group-tactics.md) row 5).

## 5. Gap table

| Role | Original behaviour | Current behaviour | B packet |
|---|---|---|---|
| Soldier | slots for a band, cover use, stance and advance mode; values UNRESOLVED | kit decides range; cover by `use_cover` / hostile default; one cover weight set | NM-B07a (band-keeping cover pick), NM-B07b (fire while walking) |
| Sniper | a high `minIdealRange` would express it; no data | ranged-only kit; floor 0.5 x range; step back | NM-B13 (ranged hold distance per family), NM-B12 (hold-distance fix) |
| Melee brute | `useCover` 0 default; CombatAdvance; no data | melee reach, no cover, chase | NM-B04 (body radius in reach and chase stop), NM-B11 (melee convergence), NM-B12 (separation) |
| Creature | no evidence of a distinct creature tactic | no distinct rule; falls out of kit and `use_cover` NULL default | none |
| Any role: stance-weighted cover (`CombatStance`, `changeCoverStanceWeight`) | per-stance cover weights existed (STRONGLY INFERRED); values UNRESOLVED | one `CoverWeights::default()` for all | none |
| Any role: per-mob ideal range (`minIdealRange` / `maxIdealRange`) | per-mob band slot, default 0-35 | computed from the ability (RECONSTRUCTED fraction) | NM-B07a (covers the band for ranged cover users only) |

## Searches (C15)

| # | Tree | Pattern | Result | C15 |
|---|---|---|---|---|
| S1 | `deprecated/` (cpp, python, db-monolithic, editor) | `idealrange\|ideal_range\|usecover\|use_cover\|combatstance\|coverfromtarget\|roleid\|intelligenceid\|mobtypeid\|raceid` (case-insensitive) | 0 hits | `not-found-by-search` |
| S2 | `deprecated/` | `intelligence` | player stat and minigame hits only | `not-found-by-search` |
| S3 | `entities/` | `roleId\|useCover\|IdealRange\|CombatStance\|intelligenceId\|mobTypeId` | `SGWMob.def` declarations only (original server scripts not available) | `not-found-by-search` |
| S4 | `entities/defs/enumerations.xml` | role, mob type, tactic enumerations | none | `absent-verified` |
| S5 | client `Working\SGWGame\Config\*.ini` | whole files | stubs, no AI content | `not-found-by-search` |
| S6 | client `Working\Engine\Config\*.ini` | `cover\|stance\|role\|archetype\|sniper\|tactic\|flank\|AIController\|mobtype\|SGWMob` | no AI content | `not-found-by-search` |
| S7 | `db/resources/` | `role\|archetype\|intelligence` | 1897 matching lines in 83 files; no mob role column | `not-searched-exhaustively` |
| S8 | `db/resources/` | `use_cover` | 348 matching lines, 15 files (14 seed files and the table); tallied in section 1.3 | `not-searched-exhaustively` (source not tallied: `entity_templates_tollana.sql:16`) |
| S9 | `crates/` | `roleId\|useCover\|IdealRange\|CombatStance\|intelligenceId\|mobTypeId\|bCoverFromTarget` | doc comments and the unrelated pawn combat-stance bit (original server scripts not available) | `not-found-by-search` |
| S10 | client binaries (NM-H04a E6) | flank, roleid, intelligenceid, tactic | no hits | `not-found-by-search` |

## Open items

- Q1. Where did the shipped server get `roleId`, `intelligenceId`, `mobTypeId`, `CombatStance` and the ideal range per mob? A server-side mob table or AI script set that is not in any tree searched. A capture of an original `SGWMob` cell state, or original server data, would settle it.
- Q2. `changeCoverStanceWeight` stance names and the six weight values per stance (UNRESOLVED; see [directional-cover.md](directional-cover.md)).
- Q3. `EMobIntel` (Low / Med / High): what it changed in the AI. No reader found.
- Q4. Whether a creature tactic existed at all, or creatures were simply `useCover` 0 mobs.
- Q5. The original timer values behind `lastCoverMove` / `lastCoverCheck`, against today's 6 s / 3 s / 4 s.
- Q6. Wiring a stance or role layer server-side would be RECONSTRUCTED and needs an owner decision; this packet proposes none.

## Status

Research complete for steps 1-5. Original role values: UNRESOLVED. Every gameplay row: Not tested.
