# Group tactics and encounter coordination (NM-H04a)

> **Diataxis type**: reference (evidence record)
> **Audience**: the NM-H04c gate (D-NM45), NM-B14 (per-role data), the NPC AI advisor, and whoever designs group behaviour after the gate
> **Scope**: static reads only. The repo's `entities/` tree, the legacy Python emulator under `deprecated/python/`, the seeds under `db/resources/`, the current server under `crates/`, and a string and RTTI scan of a scratchpad copy of the shipped `SGW.exe` and `SGWGame.u`. Nothing was run on a live client or server. Every result is `Not tested` in the game.
> **Campaign**: [npc-combat-master](../README.md). Packet: [NM-H04a](../work-packets-final.md#nm-h04a-group-tactics-and-encounter-coordination-re) (docs only, no code, seed, wire or client change).

## Summary

- **The original server declared coordination interfaces.** `SGWMob.def` carries a mob group (`mobGroup`, `mobJoinGroup`), a group-mate combat alert (`onGroupMateEnteredCombat`, commented "Called by a group member to inform his friends that he entered combat"), a group threat transfer (`onGroupMateThreatTransfer`, `threatXferMultpr`), hearing (`hearingRadius`, `onNoise`), a shared point of interest (`POI`, "something I need to check out or tell other mobs about"), heal requests (`healRequests`), a role and an intelligence level (`roleId`, `intelligenceId`), and swappable behaviour sets (`addBehaviorSet`, `removeBehaviorSet`). `SGWCoverSet.def` reserves cover slots in a public, per-entity table. EARLIEST LEGACY DATA.
- **No implementation of any of them survives.** The legacy Python cell code never reads or calls a single one of these names (zero hits, table in [Searches](#searches)). The CME C++/Python server is not available. So the declarations prove *intent to coordinate*, not *how* the original coordinated. C15 `not-found-by-search` for every behaviour body.
- **The client knows nothing about NPC tactics.** The shipped `SGW.exe` has no AI-squad, flank, assist, group-mate or tactic class or string. It has the cover node actors (`ASGWSpecCoverNode`, `ACoverSlotMarker`, `USGWCoverNodeComponent`), the GM `SetMobStance` and `ChangeCoverStanceWeight` events and the base `AAIController`. Every hit about "squad" or "leader" is the *player* squad. ORIGINAL CLIENT VERIFIED (absence by string and RTTI scan). This is expected: in BigWorld, NPC decisions run on the cell, and the client only renders the result.
- **Flanking in the data is a positional ability condition, not a movement.** `ECASPosition` (`CAS_POSITION_FLANK` = 1) and `CONDITION_FEEDBACK_PositionCheckFlank` gate abilities on where the caster stands relative to the target. Nothing in any tree moves an NPC to a flank.
- **The current server is independent per NPC**, with one deliberate exception: same-room assist (`assist.rs`, NA14, D-NA04), which recruits by faction and radius, only against a player, and never chains. It is not the original `mobGroup` mechanism. The other shared state is the cover-slot reservation (`crates/cell-cover/src/cell/cover/reservation.rs`), which keeps two NPCs off one slot and does nothing more.
- **Verdict:** of the fourteen behaviours, assist and group aggro, coordinated group behaviour, and the heal-request part of ranged support have original *interface* data for coordination. Cover denial has an original shared reservation table. The rest have no coordination data (per-NPC in the current server). No behaviour has original *behaviour* data. The developer recollections (SGW-H01 1:47:20 and SGW-H02 1:11:06) cap at STRONGLY INFERRED under C18 and set no numbers. Everything beyond the declared interfaces is RECONSTRUCTED and waits for D-NM45 at the NM-H04c gate. UNRESOLVED: whether the original NPCs flanked.

## Evidence inventory

Labels follow C2 (evidence class) and C15 (asset status). `entities/defs/*.def` and `deprecated/python/` are EARLIEST LEGACY DATA (campaign precedent: [remote-yaw-filter.md](remote-yaw-filter.md), [player-melee-path.md](player-melee-path.md)). `db/resources/` is Project Giza's reconstruction and is cited only as current seed data.

### E1. `entities/defs/SGWMob.def`, coordination-shaped members (EARLIEST LEGACY DATA)

| Line | Member | Type or args | What it says |
|---|---|---|---|
| 31 | `POI` | property | "point of interest, something I need to check out or tell other mobs about" |
| 44 | `bCoverFromTarget` | property | "player's cover state in relation to current target" (NM-B14 owns it) |
| 64, 69 | `CombatStance`, `priorStance` | property | "whether and how I use cover"; the stance to return to (NM-B14 owns `CombatStance`) |
| 88 | `Aggression` | property | maps to `EMobAggressionLevel` |
| 94 | `threatXferMultpr` | INT32 | a multiplier for threat transfer; no default comment |
| 122 | `mobGroup` | PYTHON, CELL_PRIVATE | a runtime Python object, so the group is built at run time, not stored |
| 126 | `hearingRadius` | INT32, default 0 | hearing range; 0 = deaf by default |
| 131 | `intelligenceId` | INT8, default 0 | maps to `EMobIntel` (Low 1, Med 2, High 3) by name |
| 136 | `useCover` | property | NM-B14 owns it |
| 161 | `roleId` | INT32, default 0 | no `ERole` enumeration exists (see [Searches](#searches)) |
| 171 | `followTarget` (with `currentlyFollowing`, `followMin/MaxDistance`, `followAngle`) | properties | follow a leader at an angle: the only formation-like data |
| 361 | `healRequests` | PYTHON, default `{}` | a table of pending heal requests from others |
| 380 | `reservedCoverNode` | property | the slot this mob holds |
| 416 | `grenadeDetectorID` | property | a controller id: something detects grenades for this mob |
| 422, 428 | `threatSystemEnabled`, `threatenedMobsWhenDisabled` | INT8 default 1; ARRAY of INT32 | threat can be switched off; who threatened it meanwhile is kept |
| 540 | `targetOverride` (+ `targetOverrideTimer`) | INT32, CONTROLLER_ID | a forced target for a time |
| 566-570 | `onGroupMateEnteredCombat(MAILBOX groupmate, MAILBOX enemy)` | CellMethod | "Called by a group member to inform his friends that he entered combat" |
| 573-577 | `onGroupMateThreatTransfer(MAILBOX groupmate, MAILBOX causer, INT32 threat)` | CellMethod | a group member passes threat on |
| 612 | `addHealToThreatList` (with `addBuffToThreatList`) | CellMethod | healers and buffers draw threat |
| 674 | `overrideAggression` | CellMethod | change aggression at run time |
| 709 | `changeStance(INT32)` | CellMethod | switch `EStance` at run time |
| 713 | `onReserveCoverSlot` | CellMethod | the cover set's answer to a reservation |
| 721 | `setNextAbility` | CellMethod | force the next ability (scripted) |
| 735, 739 | `addBehaviorSet`, `removeBehaviorSet` | CellMethod | swap behaviour at run time |
| 743-749 | `onNoise(MAILBOX, FLOAT propagation range, FLOAT distance, INT32 event, INT32 info)` | CellMethod | heard a noise |
| 759-760 | `mobJoinGroup()` | CellMethod, no args | join a group; no argument says which |

The squad members at 214-245 (`squadDamageList`, `tappedSquad`, `tappedSquadMembers`) are the *player* squad that tapped the mob, for loot. They are not mob coordination.

### E2. `entities/defs/SGWCoverSet.def` and the registered group entities (EARLIEST LEGACY DATA)

- `reservedCoverNodes` (36-40) and a public `ARRAY<PublicCoverNodeReservationData>` (42-44): reservations are visible to every entity in the set.
- `reserveCoverSlot` (62-66), commented at 61 "requests a cover slot to be reserved, this will automatically release any slots already reserved by entity"; `releaseCoverSlot` (68-72).
- `entities/entities.xml:27` registers `SGWCoverSet` as "an entity to contain cover node objects". `entities.xml:21` `SGWPlayerGroupAuthority` manages *player* distribution groups. The only registered mob collection is `SGWSpawnSet` (`entities.xml:25`; `SGWSpawnSet.def:5-7` implements `GroupAuthority`; `MyMobBaseIDList` :34, `BeingDeath` :172, `BeingDespawn` :176; `SGWSpawnableEntity.def:16` `SpawnSetID`), and `SGWEntity.def:6` gives every mob `DistributionGroupMember`. The legacy `deprecated/python/{base,cell}/SGWSpawnSet.py` are empty `__init__` stubs. EARLIEST LEGACY DATA. That `mobGroup` or `mobJoinGroup` meant a spawn set is STRONGLY INFERRED from the shared name and the group-wire-formats note, not shown.

### E3. `entities/defs/SGWGmPlayer.def` (EARLIEST LEGACY DATA)

- `gmSetMobStance` (307-310); `regenerateCoverLinks` (656-661); `changeCoverWeight` (663-671: distance, defensive-cover, offensive-cover and cover weights); `changeCoverStanceWeight` (673-682, per stance). Cover scoring was tunable per stance by a GM; nothing here is per group.
- The client side of two of them is ORIGINAL CLIENT VERIFIED by RTTI in `SGW.exe`: `Event_SlashCmd_SetMobStance`, `Event_NetOut_SetMobStance`, `Event_SlashCmd_ChangeCoverStanceWeight`, `Event_NetOut_ChangeCoverStanceWeight`.

### E4. `entities/defs/enumerations.xml` (client enumeration data, EARLIEST LEGACY DATA)

| Lines | Enumeration | Values |
|---|---|---|
| 189-197 | `EStance` | Undefined 0, Defensive 1, Conservative 2, Aggressive 3 |
| 369 | `EAIState` | Spawning, Idle, Investigating, Fighting, Leashing, Dead, Despawning, Follow, Patrol, Wander, Submit, Error (0-11; legacy `Atrea/enums.py:228-239`) |
| 437, 447-457 | `EMobAggressionLevel`, `EMobRank` | rank Animal 1 .. Boss 6 |
| 458-466 | `ECASPosition` | FRONT 0, FLANK 1, REAR 2, ABOVE 3, BELOW 4 |
| 569 | `ECombatantState` | `PLAYER_STATE_Suppression` = 2048 |
| 591, 595, 601 | `EUnitType` (Kismet roles) | `BehaviorMob` 6, `BehaviorEventInvoker` 10, `BehaviorEventMobTarget` 16 |
| 684 | `ETimerType` | `MobBehavior` 1 |
| 1586-1591 | `EBehaviorEventFlags` | `PetCommand` 1 only |
| 1593-1603 | `EMobMovementType` | Cover 0, CombatAdvance 1, Patrol 2, Follow 3, Wander 4, Leash 5, Avoid 6 |
| 1659-1665 | `EMobIntel` | Low 1, Med 2, High 3 |

No enumeration names a role, a squad role, a formation, a tactic or a group type for mobs. `EMobMovementType` has no Flank, Retreat or Suppress member.

### E5. Legacy Python emulator, `deprecated/python/` (EARLIEST LEGACY DATA)

- `cell/SGWMob.py` (396 lines) is per-mob: `threatGenerated` (72-87) adds threat and starts combat; `onAttacked` (106-115) converts damage to threat; `getTopThreateningEntity` (166-196) picks the top, with "TODO: Add other factors into target selection (distance, cover, LOS, ...)" at 185; `selectHostileAbility` (233-269) takes the first usable ability, with "TODO: Flee?" at 267; `doAiAction` (308-322) handles Fighting and Spawning only, "TODO: Add other states here!" at 322.
- Flanking: `Atrea/enums.py:289-293` (`CAS_POSITION_*`), `cell/SGWSpawnableEntity.py:352` (returns `CAS_POSITION_FLANK` from the facing test), `cell/AbilityManager.py:497` (maps it to `CONDITION_FEEDBACK_PositionCheckFlank`), `cell/commands/Entity.py:147` (a debug label), `common/defs/Ability.py:62`. All are ability position checks.
- "Squad" and "leader" hits are the player squad and chat (`base/Chat.py`, `base/SGWPlayer.py`, `cell/SGWPlayer.py`, `cell/AbilityManager.py:611,631` TODOs about squad members seeing cooldowns).

### E6. Shipped client, `SGW.exe` and `SGWGame.u` (ORIGINAL CLIENT VERIFIED, absence)

String and RTTI scan of scratchpad copies (ASCII and UTF-16), never the client tree. Build: `SGW.exe` of 31,228,448 bytes, file version `not-read` (the version resource is not readable from the scratchpad copy), `SGWGame.u` 177,888 bytes; the client tree is the owner's local seed copy, whose release is not otherwise identified. Present: `AAIController`, `ASGWSpecCoverNode`, `ACoverSlotMarker`, `USGWCoverNodeComponent`, `USGWActorFactoryCoverNode`, `CoverNodeUserCacheData`, `CME::KMeans<CoverNode>` with `FindCoverNodeCentroid` (cover-node clustering for the cover build, not runtime tactics), `SGWMob`, `SGWCoverSet`, `coverSet`, `gmSetMobStance`, `Suppression` (the combatant state), and the player `Squad` class with its slash commands. `IsPrivateBehaviorSet` (UTF-16, one hit, an exec function of the client script object; its meaning not read). Absent: any string matching `flank`, `groupmate`, `mobgroup`, `joingroup`, `assist`, `threatxfer`, `hearing`, `onnoise`, `roleid`, `intelligenceid`, `\bformation\b` (whole word; the substring matches only 'information' and crypto 'transformation' names), `tactic` or `callforhelp`, outside the player squad and the crypto library. `SGWGame.u` (the 177,888-byte FR script package) has no hit for any of the patterns.

### E7. Seeds, `db/resources/` (CURRENT CIMMERIA IMPLEMENTATION; Giza reconstruction)

- `Entities/Tables/entity_templates.sql:109,117` `aggro_radius`, `assist_radius` (NA13, NA14 overrides; the column comment states "A deviation from legacy, which had no assist"). `use_cover` (NA22).
- `Worlds/Tables/spawnlist.sql` has `set_name` (switchable spawn sets, Debug Area DA-10, `crates/cell-world/src/cell/space_manager/spawn_sets.rs:1-15`) and `aggression_override`. `Worlds/Seed/spawn_sets*.sql` holds five `visual_lineup` sets only. No column or table holds a mob group, leader, role, intelligence or hearing radius.
- `AI/` holds cover nodes and sets plus enum types (`EMobIntel`, `EMobMovementType`, `ECASPosition`); no group table.
- Suppression appears as ability data (`Abilities/Seed/abilities.sql`, e.g. lines 218, 309, 316: "Suppression Effect", "Suppression: 20 seconds"); which NPC ability sets carry it was not searched.

### E8. Historical recollection (C18, capped at STRONGLY INFERRED, no numbers)

SGW-H01 1:47:20 (flanking and cover) and SGW-H02 1:11:06 (flanking) are cited by the packet goal; their content is not in the repo and was not read here (NM-H01 owns the chapter rows). The packet goal ([work-packets-final.md](../work-packets-final.md#nm-h04a-group-tactics-and-encounter-coordination-re), from directive § 6.1, row 6.1 of [directive-final-disposition.md](../directive-final-disposition.md)) says only that developers recall flanking and cover play. The fuller owner description (NPCs reacting to the player's position and coordinating, one attacking frontally while others flank) is in the owner directive text, which is not in the repo; it is taken here as the claim to test, not as evidence. C18 class: Retrospective developer recollection (possibly Developer recollection of working functionality, which needs a C15 search of every tree before any Known limitation; this packet's search is `not-searched-exhaustively`, see Searches). Ceiling: STRONGLY INFERRED, direction only, no numbers. It does not override E1-E7, and E1-E7 do not refute it: the coordination interfaces exist (E1) and their bodies are absent, so the recollection is UNRESOLVED against the data, not contradicted by it.

## The fourteen behaviours

Columns: **Original** (evidence, C2, C15, tree), **Current** (file:line under `crates/cell-combat/src/cell/service/npc_ai/` unless stated), **Gap and disposition**. "Per-NPC" means each NPC decides alone from its own state; "coordinated" means one NPC's decision reads or writes another's.

| # | Behaviour | Original | Current | Gap and disposition |
|---|---|---|---|---|
| 1 | Frontline attacker | `roleId` INT32 (`SGWMob.def:161`), no role enumeration; `EMobMovementType` CombatAdvance 1. Legacy picks the first usable ability (`SGWMob.py:233-269`). EARLIEST LEGACY DATA; C15 `not-found-by-search` for any front-line rule; trees E1, E4, E5, E6. Per-NPC. | Chase to melee reach: `fight.rs:62` (`npc_ai_fight`), `melee_reach.rs`, `chase/policy.rs`. Per-NPC. | Per-role data is NM-B14's. A rule that sends some NPCs forward *because* others hang back has no original data: RECONSTRUCTED, needs D-NM45 (NM-H04c). |
| 2 | Ranged support | Ideal-range data is NM-B14's. `healRequests` PYTHON (`SGWMob.def:361`) and `addHealToThreatList` (612) imply a mob that answers others' heal requests. EARLIEST LEGACY DATA (interface only); C15 `not-found-by-search` for the request producer or consumer (E5 zero hits). | Hold band while a ranged ability cools: `tactical_range.rs:14` (`holds_for_ranged`, D-NY3, RECONSTRUCTED); `step_back.rs:53-71`. No NPC heals or supports another NPC. | Range: NM-B14. Ally heal on request: coordinated by interface, no behaviour data: RECONSTRUCTED, needs D-NM45; queue candidate Q2 (Open items). |
| 3 | Flanker | `ECASPosition` FLANK 1 (`enumerations.xml:462`), `CONDITION_FEEDBACK_PositionCheckFlank`, legacy `SGWSpawnableEntity.py:352`, `AbilityManager.py:497`: an ability *position check*. No flank movement type (`EMobMovementType`, 1593-1603). Client: no flank string (E6). EARLIEST LEGACY DATA + ORIGINAL CLIENT VERIFIED (absence); C15 `not-found-by-search` for NPC flank movement. Recollection E8 only. | NPC as the flanked party: a flanked cover slot is given up (`fight_cover.rs:205-206`) and fires `OnNpcFlanked` (`fight_cover.rs:356`; `crates/content-engine/src/triggers/mod.rs:212`). NPC as flanker: none. | No original data for an NPC that moves to a flank. RECONSTRUCTED, needs D-NM45. The owner directive text, outside the repo, relays a recollection of NPCs flanking the player (E8); no data in E1-E7 confirms or refutes it: UNRESOLVED. |
| 4 | Cover user | `useCover` (136), `CombatStance` (64), `reservedCoverNode` (380), `onReserveCoverSlot` (713), `SGWCoverSet.reserveCoverSlot` (62-66); client cover actors (E6). EARLIEST LEGACY DATA + ORIGINAL CLIENT VERIFIED (actors); C15: no search gap for per-NPC cover; already bound by NA22. Per-NPC. | `fight.rs:210-243` → `fight_cover.rs:71` (`route_via_cover`), `crates/cell-cover/src/cell/cover/`. Per-NPC. | Existing: NA22, NA23, NM-B07a, NM-B07b; per-role cover is NM-B14; directional cover is NM-H04b. No group gap. |
| 5 | Defensive NPC | `EStance` Defensive 1, Conservative 2, Aggressive 3 (`enumerations.xml:189-197`); `changeStance` (709), `priorStance` (69), `gmSetMobStance` (`SGWGmPlayer.def:307`, client RTTI E3); `EMobAggressionLevel`. EARLIEST LEGACY DATA; C15 `not-found-by-search` for what each stance does. Per-NPC. | `EStance` is not consumed for mobs (no hit for `STANCE_Defensive`, `EStance` or `changeStance` in `crates/`). `combat_stance.rs` is the `BSF_InCombat` animation bit, not `EStance`. `spawnlist.aggression_override` sets aggression. | `CombatStance` is NM-B14's. A stance switched by group state (fall back when allies die) has no data: RECONSTRUCTED, needs D-NM45. |
| 6 | Pursuer | `EMobMovementType` CombatAdvance 1; `followTarget` family (171). EARLIEST LEGACY DATA. Per-NPC. | `chase/policy.rs` (stop distance, replan), `fight.rs:129-143` (leash trigger), `follow.rs:48`. Per-NPC. | Existing: NA15, NM-B08 (disengage and re-aggro). No group gap; a "one pursues, others hold" split is part of row 12. |
| 7 | Retreat | Legacy "TODO: Flee?" (`SGWMob.py:267`): the emulator authors did not know either. `EMobMovementType` Avoid 6 and `grenadeDetectorID` (`SGWMob.def:416`) point at grenade avoidance, not morale retreat. EARLIEST LEGACY DATA; C15 `not-found-by-search` for a flee rule; `not-searched-exhaustively` for the grenade detector in the client. Per-NPC. | Ranged step-back `step_back.rs:53-71` (NA32, D-NA15); walk home on leash `leash/begin.rs:147` (`leash_out`), `leash/mod.rs:73`. No flee, no grenade avoidance. | Flee or morale retreat: RECONSTRUCTED, needs D-NM45. Grenade avoidance (Avoid 6 + detector): new RE packet candidate Q1 (Open items), since the data says it existed. |
| 8 | Assist and group aggro | `onGroupMateEnteredCombat(groupmate, enemy)` (566-570, "inform his friends"), `onGroupMateThreatTransfer(groupmate, causer, threat)` (573-577), `threatXferMultpr` (94), `mobGroup` (122), `mobJoinGroup()` (759). EARLIEST LEGACY DATA; **coordinated by interface**. C15 `not-found-by-search` for the senders, the group builder and any multiplier value (E5 zero hits; no seed column E7). Already catalogued in [group-wire-formats.md](../../../reverse-engineering/findings/group-wire-formats.md) ("AI aggro linking"). | Same-room assist: `assist.rs:61` (`recruit_assisters`), called from `crates/cell-combat/src/cell/combat/threat/aggro.rs:295`. Faction + `assist_radius` + same room, not `mobGroup`; player targets only (`assist.rs:69`); no chain (`AggroCause::recruits_assist`, `aggro.rs:44`). No threat transfer. CURRENT CIMMERIA IMPLEMENTATION, a stated deviation (D-NA04). | Membership: the original group was a runtime Python object built by `mobJoinGroup`, and no tree shows who joins whom (a spawn set is the candidate, STRONGLY INFERRED, E2). Threat transfer and its multiplier have no value. Both: RECONSTRUCTED, need D-NM45 (keep faction-radius assist, or add authored groups). New packet candidate Q3 (Open items) for a `mob_group` seed and transfer, gated on that decision. |
| 9 | Repositioning | `lastCoverMove` (49), `lastCoverCheck` (54), `cullLOSBlockers` (59): timers for re-picking cover. EARLIEST LEGACY DATA. Per-NPC. | Slot given up as flanked, blind or unreachable cools for `COVER_REPICK_COOLDOWN` (6 s, `crates/cell-cover/src/cell/cover/ai_integration.rs:73`; `fight_cover.rs:14`, `blind_in_slot` 252); step-back `step_back.rs:59`. Per-NPC. | Existing: NA23, NM-B07a. No group gap. Timer values remain NM-B14 or NM-H04b territory. |
| 10 | Suppression | `PLAYER_STATE_Suppression` 2048 (`ECombatantState`, `enumerations.xml:569`); client string `Suppression` (E6); suppression abilities in seeds (E7). A combatant *state* applied by an ability, not an AI tactic. EARLIEST LEGACY DATA + ORIGINAL CLIENT VERIFIED (string); C15 `not-searched-exhaustively` for which NPC ability sets carry it. | None as a tactic. An NPC uses whatever its ability set holds (`ability_select.rs:64`, `choose_npc_ability`). | Suppression *fire* (one NPC pins a target while another moves) has no data: RECONSTRUCTED, needs D-NM45. The state and its abilities belong to the ability and effect packets, not here. |
| 11 | Cover denial | Shared slot reservation: `SGWCoverSet.reserveCoverSlot` releases the caller's old slot (61-66), reservations are public (42-44). `bCoverFromTarget` (44) tracks the *player's* cover. EARLIEST LEGACY DATA; **coordinated through shared state** (two mobs cannot hold one slot). C15 `not-found-by-search` for any rule that denies a player cover (flush, grenade at cover). | `crates/cell-cover/src/cell/cover/reservation.rs:60` (`reserve_for_entity`), `:133` (`is_reserved`); scoring skips reserved slots (`scoring.rs:424`). | Slot exclusivity: existing, matches the original table. Denying the player's cover: RECONSTRUCTED, needs D-NM45. `bCoverFromTarget`: NM-B14 and NM-H04b. |
| 12 | Coordinated group behaviour | `mobGroup`, `mobJoinGroup`, `onGroupMateEnteredCombat`, `POI` "tell other mobs" (31), `onNoise` + `hearingRadius` (743, 126), `targetOverride` (540), `SGWSpawnSet` `GroupAuthority` (E2). EARLIEST LEGACY DATA; **coordinated by interface**; C15 `not-found-by-search` for every body. Client: none (E6). | Assist only (row 8). `investigate.rs` walks one NPC to a content-set POI (`SetNpcPoi`, `crates/content-engine/src/actions.rs:274`); nothing shares a POI or a noise between NPCs. | No original behaviour data: RECONSTRUCTED, needs D-NM45 (the NM-H04c gate decides "reconstruct, or keep independent"). POI sharing and hearing are the smallest steps the interfaces support: new packet candidate Q4. |
| 13 | Dynamic tactical roles | `roleId` INT32 (161), `intelligenceId` INT8 (131) → `EMobIntel` Low, Med, High; `addBehaviorSet`, `removeBehaviorSet` (735, 739); `setNextAbility` (721). EARLIEST LEGACY DATA; C15 `not-found-by-search` for role values, for what intelligence changes, and for the behaviour-set table. Client: `IsPrivateBehaviorSet` string only (ORIGINAL CLIENT VERIFIED for the name; meaning UNRESOLVED, `not-searched-exhaustively`). | None: no role, intelligence or behaviour-set field in `crates/` (grep `role_id`, `intelligence_id`, `EStance`). | Static role data: NM-B14. Role *switching* in a fight (behaviour sets swapped by group state): RECONSTRUCTED, needs D-NM45. `intelligenceId` meaning: UNRESOLVED; Q5 (Open items). |
| 14 | Dynamic encounter development | Kismet unit roles `BehaviorMob` 6, `BehaviorEventInvoker` 10, `BehaviorEventMobTarget` 16 (`enumerations.xml:591-601`), `ETimerType.MobBehavior` (684), `overrideAggression` (674), `threatSystemEnabled` and `threatenedMobsWhenDisabled` (422, 428), `setNextAbility` (721). EARLIEST LEGACY DATA for the hooks (behaviour events, timers, aggression switches). That encounters were scripted rather than emergent is STRONGLY INFERRED from the hooks, not shown. C15 `not-searched-exhaustively` for map Kismet behaviour events (map packages not read here). | Content engine: `GenerateThreat` (`crates/content-engine/src/actions.rs:459`), `SetNpcPoi` (274), `SetFollowTarget` (309), `OnNpcFlanked` (`triggers/mod.rs:212`); spawn sets (`spawn_sets.rs`). Scripted per encounter. | Existing mechanism (content chains). Per-encounter scripting belongs to the mission and encounter packets. A disabled-threat window (`threatSystemEnabled`) has no server field: queue candidate Q6. Emergent escalation: RECONSTRUCTED, needs D-NM45. |

## Independent or coordinated

Eight behaviours have no coordination data in any tree searched (so each is per-NPC in the current server and unproven either way in the original): frontline attacker (1), flanker (3), cover user (4), defensive NPC (5), pursuer (6), retreat (7), repositioning (9) and suppression (10). Each rests on per-mob properties (`roleId`, `useCover`, `CombatStance`, `EStance`, `lastCoverMove`) or on an ability condition (`CAS_POSITION_FLANK`), and nothing in E1-E7 makes one mob's choice depend on another's. Two behaviours are coordinated **by original interface only**: assist and group aggro (8), and coordinated group behaviour (12). `SGWMob.def:566-577` and `759` declare that a mob tells its group it entered combat and passes threat to group mates, and `SGWMob.def:31` declares a point of interest shared with "other mobs". One behaviour is coordinated **through original shared state**: cover denial (11), whose `SGWCoverSet` reservation table (`SGWCoverSet.def:42-44, 61-66`) stops two mobs holding one slot. That is anti-overlap, not tactics. Ranged support (2) is split: its range-keeping part has no coordination data and its heal-request part is coordinated by interface only (`healRequests`, `SGWMob.def:361`). Dynamic roles (13) and dynamic encounters (14) have per-mob properties and scripting hooks (STRONGLY INFERRED to be data-driven per mob or scripted per encounter). No tree contains the *bodies* of the coordinated interfaces: not the legacy Python (zero hits), not the client (no AI-squad class), and not the seeds (no group column). So the original had **coordination hooks of unknown behaviour**, and no evidence of flanking manoeuvres, suppression fire or role switching between NPCs. The developer recollection of NPC flanking (E8) is not confirmed by any tree and not refuted by one; C18 stops it from proving more. Anything beyond the declared hooks is RECONSTRUCTED and is the owner's call at D-NM45.

## Searches

C15 record of every tree searched. "0" means no hit outside the player squad or the crypto library.

| Tree | Pattern | Result |
|---|---|---|
| `deprecated/python/**/*.py` | `mobGroup\|onGroupMate\|mobJoinGroup` | 0 |
| same | `assist`, `\blink`, `social` | 0, 0, 0 |
| same | `threatXfer\|hearingRadius\|onNoise`, `roleId\|intelligenceId`, `healRequests\|reservedCoverNode\|reserveCoverSlot` | 0, 0, 0 |
| same | `squad` | 10 hits in 6 files, all the player squad |
| same | `leader` | 4 hits in 2 files (`Atrea/enums.py`, `base/Chat.py`), player squad |
| same | `flank` | 7 hits in 5 files, all `CAS_POSITION_FLANK` ability checks (E5) |
| same | `flee\|retreat` | 1: `cell/SGWMob.py:267` "TODO: Flee?" |
| `entities/defs/*.def`, `entities/entities.xml` | group, squad, flank, assist, cover, stance, role, hearing | E1-E3 (every hit listed) |
| `entities/defs/SGWSpawnSet.def`, `SGWEntity.def`, `deprecated/python/*/SGWSpawnSet.py` | `GroupAuthority`, `DistributionGroupMember`, `SpawnSet` | E2 |
| `entities/defs/enumerations.xml` | `squad\|group\|assist\|flank\|suppress\|retreat\|flee\|tactic\|role\|MOB_\|STANCE_` | E4; no role, formation or tactic enumeration |
| `SGW.exe` (scratchpad copy), ASCII and UTF-16 | `flank\|groupmate\|mobgroup\|joingroup\|assist\|suppress\|coverset\|coverslot\|covernode\|threatxfer\|hearing\|onnoise\|roleid\|intelligenceid\|leader\|\bformation\b\|tactic\|callforhelp\|behaviorset\|mobstance\|AIController\|SGWMob` | E6 (`\bformation\b` is whole word; the substring matches only 'information' and crypto 'transformation' names) |
| `SGWGame.u` (`Content/FRScript`, scratchpad copy) | `squad\|flank\|groupmate\|mobgroup\|assist\|suppress\|coverset\|hearing\|onnoise\|roleid\|leader\|formation\|tactic` | 0 |
| `db/resources/**/Tables/*.sql` | columns named `*group*`, `*squad*`, `*leader*`, `*link*`, `*role*`, `*intel*`, `*hearing*`, `*assist*`, `*social*`, `*tactic*`, `*formation*` | `assist_radius`, `aggro_radius` only for NPCs (E7) |
| `db/resources/**/*.sql` | `suppress` | 267 hits, ability data (E7) |
| `crates/` | `STANCE_*`, `EStance`, `changeStance`, `mob_group`, `threat_xfer`, `hearing_radius`, `on_noise`, `role_id`, `intelligence_id` | pet stance only (`crates/cell-pets`); none for mobs |
| Not searched | map packages (Kismet behaviour events, cover links), the Ghidra project (no decompile was needed for an absence by RTTI), the Editor-download tree (BD-L2; NM-C15a owns its census) | `not-searched-exhaustively` |

## Open items

- Q1. Grenade avoidance (`MOB_MOVEMENT_Avoid` 6 with `grenadeDetectorID`): RE packet to find the client or script side.
- Q2. Ally heal on request (`healRequests`, `addHealToThreatList`): reconstruct only after D-NM45.
- Q3. `mob_group` seed and group threat transfer (`onGroupMateEnteredCombat`, `onGroupMateThreatTransfer`, `threatXferMultpr`): gated on D-NM45.
- Q4. POI sharing and hearing (`POI`, `onNoise`, `hearingRadius`): smallest step the interfaces support, gated on D-NM45.
- Q5. Meaning of `intelligenceId` and `EMobIntel`: UNRESOLVED.
- Q6. A server field for `threatSystemEnabled` and `threatenedMobsWhenDisabled`.

## Status

Every row is `Not tested` in the game. No lab, client or server was run. The client scan read scratchpad copies only, and this file quotes names, never client bytes.
