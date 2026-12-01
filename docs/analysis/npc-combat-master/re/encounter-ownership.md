# NM-O01: original NPC tagging, kill credit and loot rights

**DOCS ONLY / NOT TESTED IN GAME.** Static reading only: the entity `.def` files (the client's own copies under `Common\res\entities\defs\` compared by hash), the stock UI Lua, the `FRScript` script packages and a string scan of `SGW.exe` (all read in place, read-only; nothing written to the client tree), the legacy Python under `deprecated/python/`, the seeds, the current crates and the repo docs. No lab, no x64dbg, no Ghidra decompilation, no client launch. No client bytes are copied here; quoted names are ten words or fewer. No code, seed or wire change, and no design: the rule is NM-O02's job.

Spec: [NM-O01](../work-packets-ad4b.md#nm-o01-original-tagging-kill-credit-and-loot-re). Request: [addendum 4 § 10](../evidence/lomiada-addendum-2026-12-01.txt) (first-hit ownership, kept separate from threat; § 10.3 lists the edge cases). Next: NM-O02 (`design/encounter-ownership.md`, [work-packets-ad4c.md](../work-packets-ad4c.md)), which asks D-NM36 and D-NM37.

## Vocabulary and caps

C2 labels: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim carries `LABEL / C18 class`, and no label is higher than its C18 class allows:

| C18 class | Highest C2 label |
|---|---|
| Contemporary developer statement (recollection); design intention read from a name or comment | STRONGLY INFERRED |
| Original client asset verified | ORIGINAL CLIENT VERIFIED |
| Original executable behaviour statically verified | ORIGINAL CLIENT VERIFIED |
| Original server data verified | EARLIEST LEGACY DATA (`db/resources` does not qualify: it is Project Giza's reconstruction) |
| Current Cimmeria implementation (read from code) | CURRENT CIMMERIA IMPLEMENTATION |

**What the `.def` files prove.** The eight def files cited here are byte-identical to the copies the QA client ships (SHA-256 prefixes below), so their names, types, flags, defaults, argument lists and comments are an *original client asset*. They prove the original server **declared** these properties and methods. They do not prove what the original server code did with them: that code is lost. A rule read off a method name or comment is therefore STRONGLY INFERRED, never verified.

**Legacy Python caveat.** The campaign labels `deprecated/python/` EARLIEST LEGACY DATA. It is the emulator authors' Python, not the 2009 server: its names mirror the `.def`s, its behaviour is theirs. Where it is silent, that is "not implemented in the inspected legacy build", not evidence that the original had no such rule.

Each search carries one of the ten C15 statuses of [work-packets-ad4c.md](../work-packets-ad4c.md) and names its tree.

## Trees searched

| Tree | What was read | Identity | C15 status |
|---|---|---|---|
| QA client, `Common\res\entities\defs\` | `SGWMob.def`, `interfaces\Lootable.def`, `interfaces\OrganizationMember.def`, `SGWPlayer.def`, `alias.xml`, `enumerations.xml`, `SGWPlayerGroupAuthority.def`, `interfaces\GroupAuthority.def` | SHA-256 `3A6AAED5…`, `034023D3…`, `D24C58FA…`, `8E155589…`, `0E1CCB5A…`, `36BABF9C…`, `8D51797E…`, `C40A75F2…`; each equal to the repo copy under `entities/defs/` | `confirmed original asset` |
| QA client, `Working\Binaries\SGW.exe` | ASCII and UTF-16 string scan, file offsets mapped to VAs through the section table | SHA-256 `109F3077…5783` (the same build as [health-focus.md](health-focus.md)) | `not searched exhaustively`: strings only, no Ghidra cross-references |
| QA client, `Working\SGWGame\Content\UI\` | all 93 `.lua` files: keyword search (`tapped`, `tap`, `LootType`, `LootMode`, `RoundRobin`, `FreeForAll`); `Loot.lua`, `UnitFrames.lua`, `SelfWindow.lua` read | stock files | `confirmed original asset` for the files cited |
| QA client, `Working\SGWGame\Content\FRScript\` | the eight `.u` packages, byte search for `tapped`, `Tapped`, `lootright` | stock files | `not searched exhaustively` (keyword scan) |
| Repo, `deprecated/python/` | `cell/SGWMob.py`, `cell/SGWBeing.py`, `cell/interactions/Lootable.py`, `cell/SGWPlayer.py`; grep for `tapped`, `DamageList`, `DamageTracking`, `SquadLooter`, `TappedSquad`, `addEligiblePlayer`, `entity.dead` | git HEAD of this branch | `confirmed missing from the inspected sources` for any tap logic |
| Repo, `db/resources/` | grep for `Tapped`, `tapped`, `1301` | Giza reconstruction | `not found by the searches performed` (only the enum text rows) |
| Repo, `crates/` | the death, XP, kill-credit, loot, threat and squad paths cited in step 5 | git HEAD of this branch | n/a (current code) |
| Repo, `docs/` and `.claude/agent-memory/` | `gameplay/npc-ai.md` § Tapping System, `gameplay/loot-system.md`, `engine/entity-type-catalog.md`, [group-tactics.md](group-tactics.md), the kill-credit and loot memory notes | git HEAD | prior work, re-checked against code |

Not searched: the cooked data paks (`CookedData*.pak`, for example a condition-handler table that might hold id 1301), Ghidra cross-references into the `.def` parser, any capture of original server traffic (none is known to exist).

## Step 1. The tap properties

All three live on `SGWMob` (`SGWMob.def` lines 228-245). Next to them sit three damage-tracking properties (lines 207-226) that belong to the same design and are listed for completeness.

| Property | Type | Flags | Default | Def comment |
|---|---|---|---|---|
| `entityDamageList` | `PYTHON` | `CELL_PRIVATE` | `{}` | damage each entity has done to the mob |
| `squadDamageList` | `PYTHON` | `CELL_PRIVATE` | `{}` | damage each squad has done to the mob |
| `totalDamageTaken` | `INT32` | `CELL_PRIVATE` | `0` | total damage the mob took |
| `tappedEntity` | `INT32` | `CELL_PUBLIC` | `0` | "Tapped entity" |
| `tappedSquad` | `INT32` | `CELL_PUBLIC` | `0` | "Tapped squad" |
| `tappedSquadMembers` | `ARRAY<INT32>` | `CELL_PUBLIC` | none given (empty array) | "Tapped squad members" |

ORIGINAL CLIENT VERIFIED / Original client asset verified (all rows).

**Which clients receive them: none.** In BigWorld, `CELL_PUBLIC` means the value is visible to other cell entities and ghosts, never to a client; client delivery needs `OWN_CLIENT`, `OTHER_CLIENTS` or `ALL_CLIENTS`. SGW's def files use only `CELL_PRIVATE`, `CELL_PUBLIC` and `BASE` (436 properties, zero client flags; bigworld-engine-advisor memory `entity-def-and-pak-ground-truth`), and every client-visible state goes through an explicit `<ClientMethods>` call. So the tap state stayed on the server. ORIGINAL CLIENT VERIFIED / Original client asset verified (the flags); STRONGLY INFERRED / Design intention read from a name or comment (that the 2009 engine honoured the standard BigWorld flag meaning: no capture shows it).

Key types: `tappedEntity` is an `INT32`. Whether it holds an entity id or a character DBID is not stated. `tappedSquad` is an `INT32` compared with `OrganizationMember.squad` (step 4). UNRESOLVED / Unresolved (the id kind of `tappedEntity` and of `tappedSquadMembers` elements).

## Step 2. Client functions that read them

**None found.** The client cannot read a `CELL_PUBLIC` property, and no client path names one. STRONGLY INFERRED / Design intention read from a name or comment (flag meaning); the search status is `not searched exhaustively` (strings only).

| Client surface | What it reads instead | Evidence | Label |
|---|---|---|---|
| Strings in `SGW.exe` | `tappedEntity`, `tappedSquad`, `Tapped`, `tapped`, `onSquadLooterResponse`, `DamageTracking`, `awardSquadXP`: zero ASCII and zero UTF-16 hits | string scan | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified (the absence of the strings); `not searched exhaustively` (no xrefs: the client loads property names from the `.def` files at run time, so a name-free reader by property index is not ruled out by strings alone) |
| Nameplate and target frame | `UnitFrames.lua` colours the name by `unitHostilityToPlayer(id)` (L155, L224) into a five-row `Colors` table keyed by `AggressionLevel` (Friendly, Neutral, Suspicious, Hostile, Default; L10-34). No grey or "tapped" row. | stock Lua | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| Loot window | `Loot.lua` subscribes to `Events.LootDisplay` (L98) and lists `getLootCount()` / `getLootInfo(i)`; a take calls `lootSlot(i)` (L56, L63). It shows whatever list the server sent; no ownership field. The wire call is the per-player client method `onLootDisplay(EntityID, ItemList, Initial)` (`SGWPlayer.def` 1200-1204; handler class `Event_NetIn_LootDisplay`, name string at VA `0x019bd558`). | stock Lua; def; string | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| Squad loot mode | `SelfWindow.lua` L7-8 and L58-63: a Round Robin / Free For All menu through `getSquadLootType` / `setSquadLootType` (tolua bindings, error strings at VA `0x01946300`, `0x01946350`). Inbound `Event_NetIn_onSquadLootType` (name at VA `0x019bdf48`; the bare `onSquadLootType` string is at `0x019c1f48`), outbound `Event_NetOut_SquadSetLootMode` (`squadSetLootMode` at VA `0x019c2be0`). | stock Lua; strings | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| Per-player hostility override | `SGWMob` client methods `onAggressionOverrideUpdate(INT8 level)` and `onAggressionOverrideCleared()` (`SGWMob.def` 556-561); handler class `Event_NetIn_onAggressionOverrideUpdate` exists (name at VA `0x019bdf64`). The server side `onOverrideAggressionToTappedEntities(squadID, members, level, period)` (680-685) is the only def method that ties the tap to anything a client sees. | def; string | ORIGINAL CLIENT VERIFIED / Original client asset verified (that the calls exist) |
| Whether that override feeds `unitHostilityToPlayer` | not read | no Ghidra on `unitHostilityToPlayer` | UNRESOLVED / Unresolved; this is NM-O04's question (`re/healthbar-colour.md`) |
| Combat log | no tap, owner or loot-rights term in any of the 93 Lua files | keyword search | ORIGINAL CLIENT VERIFIED / Original client asset verified; `not found by the searches performed` |
| Script packages (`.u`) | zero hits for `tapped`, `Tapped`, `lootright` | byte scan | `not searched exhaustively` |

Conclusion for NM-O02: in the original design the only client-visible effect of a tap that the shipped files show is a per-player aggression override pushed by an explicit call, plus loot lists filtered per player on the server. STRONGLY INFERRED / Design intention read from a name or comment.

## Step 3. Legacy server references

### Def-declared methods (original asset, behaviour lost)

| Method | Where | Arguments | What the names and comments say | Label |
|---|---|---|---|---|
| `addToDamageTracking` | `SGWMob.def` 629-633, cell | `MAILBOX`, `INT32` health change, `INT32` focus change | Damage bookkeeping, a separate call from `addToThreatList` (618-622, same argument shape) | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| `clearDamageTracking` | 635-636, cell | none | resets the three damage lists | same |
| `onSquadLooterResponse` | 638-641, cell | `ARRAY<INT32>` | the squad calls this on the mob with the id of whoever holds looting rights (def comment, paraphrased) | same |
| `onDropAdditionalLoot` | 643-646, cell | `ARRAY<INT32>` loot table ids, `ARRAY<INT32>` "EntityID to give the loot to" | loot rolled for named entities only | same |
| `onDropAdditionalItem` | 648-652, cell | item id, quantity, `ARRAY<INT32>` entity ids | one item for named entities | same |
| `overrideAggression` | 674-678, cell | `INT8` level, `MAILBOX`, `INT32` seconds | timed per-entity aggression override | same |
| `onOverrideAggressionToTappedEntities` | 680-685, cell | `INT32` squad id, `PYTHON` members, `INT32` level, `INT32` period | the override above, applied to the tapping squad's members | same |
| `onTappedSquadUpdate` | 692-695, cell | `INT32` squad id, `PYTHON` member list | the squad tells the mob its current members (the def comment above it, "start the despawn timer", is a copy-paste slip from 687) | same; the slip is STRONGLY INFERRED |
| `spawnLoot` | `Lootable.def` 62-68, cell | table id, delete flag, `INT8` loot type, `ARRAY<INT32>` "player(s) allowed to loot", `ARRAY<INT32>` "group(s) allowed to loot" | loot carries both a player list and a squad list | same |
| `spawnItem` | `Lootable.def` 71-78, cell | item, quantity, flags, the same two eligibility lists | same | same |
| `activeLooters` | `Lootable.def` 33-36, `ARRAY<INT32>`, `CELL_PRIVATE` | | who has the loot window open | same |
| `awardSquadXP` | `SGWPlayer.def` 571-578, cell | `INT32` MobId, `INT32` MobDefId, `VECTOR3` pos, `INT32` level, `INT32` individual XP | "Called from the squad to award xp to the player": squad XP is paid per member by the squad, with the kill position (likely a range check) | same; the range use is STRONGLY INFERRED |
| `CONDITION_FEEDBACK_TappedPlayersNotOnMissionStep` / `…OnMissionStep` | `enumerations.xml` 1344-1345, values 136 and 137, comment `1301` | | a mission condition tested whether the *tapped* players were on a mission step: kill-credit gating used the tap | ORIGINAL CLIENT VERIFIED / Original client asset verified (the names); STRONGLY INFERRED / Design intention read from a name or comment (the use) |
| Condition handler `1301` | the comment on those enum rows | | the handler itself | UNRESOLVED / Unresolved: `1301` appears only as a handler id in `enumerations.xml` comments (lines 1210, 1344, 1345) and no handler body is in the defs, the Lua or the seeds; the cooked paks were not searched |

### Legacy Python (`deprecated/python/`)

- No tap, damage-tracking or squad-looter logic. None of `tappedEntity`, `tappedSquad`, `entityDamageList`, `addToDamageTracking`, `onSquadLooterResponse`, `onTappedSquadUpdate`, `awardSquadXP` is implemented. EARLIEST LEGACY DATA / campaign precedent for `deprecated/python/` (see Legacy Python caveat; not C18 original server data) (legacy build: not implemented) (`confirmed missing from the inspected sources`).
- Threat: `SGWMob.onAttacked` adds `-healthChange * 2 - focusChange` to the threat table (`cell/SGWMob.py` 106-115). The factor is the emulator authors' value. EARLIEST LEGACY DATA (names) / RECONSTRUCTED (the factor).
- Loot: `SGWMob.onDead` builds a `Lootable`, rolls it and sets `INT_NormalLoot` (118-130). `LootableItem.eligiblePlayerList` holds character DBIDs, "*NOT* entityId"; an empty list lets anyone loot (`cell/interactions/Lootable.py` 17-41). `addEligiblePlayer` has **no caller**, so every item is open to anyone. EARLIEST LEGACY DATA / campaign precedent for `deprecated/python/` (see Legacy Python caveat; not C18 original server data) (as the legacy build's behaviour).
- Mission credit: `SGWBeing.onDead` fires `entity.dead.tag::<tag>` and `entity.dead.template::<name>` with only the dead entity (`cell/SGWBeing.py` 546-550). Mission scripts subscribe space-wide (for example `missions/Castle_CellBlock/Hallway01Controller.py` 25), so every subscribed player in the space advances, killer or not. EARLIEST LEGACY DATA / campaign precedent for `deprecated/python/` (see Legacy Python caveat; not C18 original server data) (legacy behaviour; not the 2009 rule).
- XP: no kill XP on mob death. `squadSetLootMode` is a stub (`cell/SGWPlayer.py` 1893). EARLIEST LEGACY DATA / campaign precedent for `deprecated/python/` (see Legacy Python caveat; not C18 original server data) (legacy build: not implemented).

### DB columns

No table or column in `db/resources/` holds tap, damage-tracking or loot-rights state. The only hits are the two condition-feedback texts (`Texts/Seed/error_texts.sql` 107, 109; `Gameplay/Types/EConditionHandlerFeedback.sql` 141-142), which copy the enum names. CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria implementation (seed; `not found by the searches performed` for any other).

## Step 4. Squads: what `tappedSquad` keys on

| Fact | Evidence | Label |
|---|---|---|
| A player's squad is `OrganizationMember.squad`, `INT32`, `CELL_PUBLIC`, default 0, "Group Id of squad" | `OrganizationMember.def` 18-23 | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| `tappedSquad` is the same kind of value: a group id, 0 meaning none | same type and default; `CELL_PUBLIC` so a mob's cell can read the attacker's `squad` | STRONGLY INFERRED / Design intention read from a name or comment |
| Squads are one organization type: `EORG_TYPE_Squad` 0, `Team` 1, `Command` 2 | `enumerations.xml` 1942-1944 | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| Groups live on the base entity `SGWPlayerGroupAuthority` (`ServerOnly`, implements `GroupAuthority`): `authGroups` `PYTHON` `BASE` `{}`; `joinGroup(type, groupId, base mailbox, name, dbID)`, `leaveGroup`, `leaveGroupByName`, `callMethodOnGroup(groupId, methodName, args)` | `SGWPlayerGroupAuthority.def`; `GroupAuthority.def` 5-63 | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| The member list is kept by the group (base side, by base mailbox and DBID), not by the mob. The mob holds a copy in `tappedSquadMembers`, refreshed by the squad through `onTappedSquadUpdate(squadID, members)` | the two defs above; `SGWMob.def` 692-695 | STRONGLY INFERRED / Design intention read from a name or comment |
| Squad loot mode: `EGroupLootType` `GROUP_LOOT_RoundRobin` 0, `GROUP_LOOT_FreeForAll` 1; set by `squadSetLootMode(INT32)` (exposed cell method, `OrganizationMember.def` 404-407), pushed to clients by `onSquadLootType(orgId, type)` (172-175); `onSquadLootModeUpdate` (251-254) is a cell method, not a client one | `enumerations.xml` 674-680; `OrganizationMember.def` | ORIGINAL CLIENT VERIFIED / Original client asset verified |
| Under Round Robin the squad picks the looter and answers the mob with `onSquadLooterResponse(ids)` | `SGWMob.def` 638-641 | STRONGLY INFERRED / Design intention read from a name or comment |
| Squad size cap | not in the defs; Cimmeria uses 6 from the six client unit frames (`crates/entity/src/organization/limits.rs` 84-85) | CURRENT CIMMERIA IMPLEMENTATION |

## Step 5. Current Cimmeria

All rows CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria implementation, read from code at this branch's HEAD.

| Topic | What happens | Where |
|---|---|---|
| Tap state | None. No field or code writes `tappedEntity`, `tappedSquad` or the damage lists. | grep of `crates/` |
| Death entry | Every kill (direct hit, DoT pulse, GM `.kill`, pet) funnels into `resolve_death`; out-of-band callers use `kill_npc_out_of_band` | `crates/cell-combat/src/cell/abilities/death/mod.rs` 410, 626; `cell/effects/pulsing/pulse.rs` 95, 128 |
| Loot roll | Rolled once on death, unless the killer is a plain NPC (#1009) | `death/mod.rs` 327-335; `death/npc_only_kill.rs` 16; `abilities/loot_drop.rs` 29 |
| Loot owner | None on a corpse: one shared list, first come first served. Containers roll per `player_id`. | `crates/cell-world/src/cell/space_manager/loot_lists.rs` 1-11, 19-46 |
| Loot take | Checks `player_id` and live range only; the code says ownership is the open half of #446 | `crates/cell-interactions/src/cell/interactions/loot/mod.rs` 118-148, 174 |
| Kill XP | The killer alone (or a pet's owner, scaled by `transfer_xp`); no squad share | `death/side_effects.rs` 95, 302-340; `death/mod.rs` 570-571; `crates/cell-world/src/cell/pets/registry.rs` 267 |
| Mission credit | `EntityDeath` raised on the credited player only (killer or pet owner), from four callers through `credited_player` | `abilities/use_ability/kill_credit.rs` 62, 104-108, 114, 209; `pulse.rs` 95; `crates/cell-content/src/cell/content/event_dispatch/lifecycle/mod.rs` 189 |
| Threat | `generate_threat` adds threat on surviving hits, amount = health damage (`total_health_damage`); no separate damage tracking | `crates/cell-combat/src/cell/combat/threat/aggro.rs` 183, 273; `abilities/damage_apply/mod.rs` 466-472 |
| Squad loot mode | Stored and broadcast (`onSquadLootType`), never read by loot code | `crates/cell-world/src/cell/squad/registry.rs` 14-40; `crates/cell-interactions/src/cell/organization/squad/fanout.rs` 168-169 (no `squad` reference under `interactions/loot/`) |

So today ownership is the **final blow**: XP and mission credit go to whoever lands it, loot to whoever opens the corpse. That is what her § 10.1 forbids. Threat and credit are already separate data, but credit is not tracked at all before death.

Docs drift found: `docs/gameplay/npc-ai.md` § Tapping System says loot runs with no tap check (true), while the status table row "Tapping (kill credit) DONE" (line 738) claims content chains supersede the tap design. The code above does not support "DONE". Left for NM-O02 or the docs owner; this packet edits no other file.

## Step 6. Edge cases (input to NM-O02)

Her § 10.3 list, one row each. **Answered** means the shipped def or enum names fix the shape of the answer (at the label shown); **open** means nothing inspected answers it. C18 classes in this section, to keep the rows short: ORIGINAL CLIENT VERIFIED is *original client asset verified*; STRONGLY INFERRED is *design intention read from a name or comment*; EARLIEST LEGACY DATA is the campaign's label for `deprecated/python/` (emulator code, not C18 original server data); UNRESOLVED rows have no class (C15 `unresolved` unless another status is shown).

### Answered by the original data

| Edge case | What the data says | Label |
|---|---|---|
| Ownership separate from threat | Damage tracking (`addToDamageTracking`, three damage lists) and the tap are separate properties and calls from the threat list (`addToThreatList`, `addDirect…`, `addBuff…`, `addHeal…`) | ORIGINAL CLIENT VERIFIED (declared separately); STRONGLY INFERRED (used separately) |
| Group and party membership | A tap records one entity, one squad and that squad's members; loot carries player and squad eligibility lists | ORIGINAL CLIENT VERIFIED (fields); STRONGLY INFERRED (meaning) |
| Group changes | The squad pushes its member list to the mob (`onTappedSquadUpdate`) | STRONGLY INFERRED |
| Loot access | Per-item eligibility by player list and squad list (`spawnLoot`, `spawnItem`); Round Robin picks one looter via `onSquadLooterResponse`; Free For All leaves it to the squad | STRONGLY INFERRED |
| Loot visibility | The loot list reaches each player by a per-player call (`onLootDisplay`); the server can filter per looter. Legacy Python filtered per player | ORIGINAL CLIENT VERIFIED (per-player call); EARLIEST LEGACY DATA (filtering) |
| Mission (quest) credit | Mission conditions test whether the tapped players are on a step (feedback 136/137) | STRONGLY INFERRED |
| Mission-only loot | `INT_MissionLoot` (2^63) is separate from `INT_NormalLoot` (2^62); `onDropAdditionalLoot` / `…Item` give loot to named entities | ORIGINAL CLIENT VERIFIED (flags, methods); STRONGLY INFERRED (tapped players are the named entities) |
| Experience | Squad XP is paid per member by the squad (`awardSquadXP`, with "individual XP" and the kill position) | STRONGLY INFERRED |
| Focus damage | Damage tracking takes a health and a focus change, so focus damage counted | STRONGLY INFERRED |
| What the tapper's client sees | A timed per-player aggression override for the tapped squad (`onOverrideAggressionToTappedEntities` → `onAggressionOverrideUpdate`); no tap property reaches any client | ORIGINAL CLIENT VERIFIED (calls, flags); STRONGLY INFERRED (link) |
| Encounter reset | `clearDamageTracking` exists as a cell method, so something cleared the tracking on reset | STRONGLY INFERRED (the trigger is open) |

### Open: nothing inspected answers these

| Edge case | What is missing | Label |
|---|---|---|
| First hit versus most damage | The damage lists per entity and per squad would only be needed if credit used damage totals; a single `tappedEntity` fits first hit. The data shows both kinds of state and no rule. This is D-NM36. | UNRESOLVED |
| Simultaneous first hits | no tie rule | UNRESOLVED |
| Missed and resisted attacks, zero-damage abilities | whether a hit with no health or focus change taps (the tracking call carries amounts only) | UNRESOLVED |
| Debuffs, healing and support | `addBuffToThreatList` and `addHealToThreatList` feed threat; whether they tap is not said | UNRESOLVED |
| Damage over time, area attacks | no rule | UNRESOLVED |
| Pets, summons, deployables | no rule; Cimmeria credits a pet's owner today | UNRESOLVED (original); CURRENT CIMMERIA IMPLEMENTATION (today) |
| NPC-versus-NPC | whether an NPC can hold `tappedEntity`; Cimmeria pays nothing for NPC-only kills (#1009) | UNRESOLVED (original) |
| Owner death, disconnect, leaving the encounter or the world, leash | no release rule; `clearDamageTracking` and the override timer are the only hooks | UNRESOLVED |
| Respawn | the def says nothing; Cimmeria reuses the same entity on respawn and resets threat and loot (`crates/cell/src/cell/service/ticks/npc_respawn/mod.rs` 210-219) | UNRESOLVED (original) |
| Id kind | entity id or character DBID in `tappedEntity` and `tappedSquadMembers`; legacy Python used DBIDs for loot eligibility | UNRESOLVED |
| Bosses, special and shared encounters | no flag or field exempts an NPC from tapping. This is D-NM37. | UNRESOLVED |
| Abuse and griefing (tag-and-run, tagging for a friend) | no rule | UNRESOLVED |
| Condition handler 1301 | the handler behind feedback 136/137; a cooked-pak search may find it | UNRESOLVED (`not searched exhaustively`) |

## Open items

1. Ghidra cross-references: confirm no native reader of the tap properties by index, and read `unitHostilityToPlayer` for the aggression-override path (NM-O04 overlaps).
2. Search the cooked paks for condition handler 1301 and any tap-related condition text.
3. `docs/gameplay/npc-ai.md` line 738 ("Tapping (kill credit) DONE") disagrees with the code; flag for the docs owner.
