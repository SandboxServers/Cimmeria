---
title: "Debug Area"
type: reference
audience: engineers, testers
last_updated: 2026-11-30
---

# Debug Area

The Debug Area is server world **1300 `DebugArea`**, a GM test map on the shipped
client map Ihpet_Crater_Light (decisions D-DA1 to D-DA9 in the
[campaign plan](../analysis/debug-area/README.md)). It is shared and always
loaded, and only GMs can get there: `.gotolocation DebugArea` (or the native
`/gmgotolocation`) lands on respawner 130's point at the south compound, which is
the stargate's arrival pin (see [Stargate](#stargate)).
`.gotolocation DebugArea <x> <y> <z>` moves you to those coordinates; it
always moves you, never your selection (DA-F4). Each zone
tests one group of server systems. Every spawn carries a `DebugArea_*` tag;
the stasis-room hub's tests count `DebugHub_*`, so the two never mix (D-DA6).

**GM only, enforced by the server.** An account below GameMaster (access
level 2) never enters world 1300. At login and on every cross-world
transfer (stargate, ring, content teleport, a respawner in another world,
a GM `.summon` or `.gotolocation`) the base sends such a player to their
faction's character-creation start instead (Praxis: the Castle_CellBlock
stasis room; SGU: SGC_W1). Once that world has loaded they read "The Debug
Area is for GMs only. You have been returned to your faction's starting
point.", and the base logs a WARN `gm_only_world_refused` naming the
player, the account and both worlds. The rule lives in
`crates/base-session/src/base/world_entry/gm_only_worlds.rs`.

This page covers the zones from packets DA-02, DA-03 and DA-04, the
stargate (DA-07), the ring transports that link them (DA-08, DA-11), the
System Lords' summit (DA-09) and the Visual NPC Lineup (DA-10), the NC-03 combat reference range (Z12) and the NX-03 creature range (Z13).
[Which station tests what](#which-station-tests-what) (DA-05) maps each
restored system to its station and UAT step. Each packet's rows are
in their own seed files:

- DA-02 (Z2 services plaza, Z3 training dummies): the `*_debug_area_plaza.sql`
  files (templates 1300-1302 and 1310-1314, spawns 13001-13022 and
  13100-13104, buy list 1300, chains 13000-13008), inside DA-02's block
  (templates 1300-1329, spawns 13000-13199). See
  [Services plaza and dummies](#services-plaza-and-dummies).
- DA-03 (Z4 faction yard, Z5 AI behaviour slope, Z7 enemy gallery):
  `db/resources/Entities/Seed/entity_templates_debug_area_npcs.sql` (templates
  1330-1333 and 1340-1343), `db/resources/Events/Seed/point_sets_debug_area_npcs.sql`
  (patrol set 13200) and `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql`
  (spawns 13200-13245 and 13300-13398), inside DA-03's block (templates
  1330-1369, spawns 13200-13599).
- DA-04 (Z6 arena, Z8 cover course, Z9 death and respawn test):
  `db/resources/Entities/Seed/entity_templates_debug_area_combat.sql` (templates
  1370-1377) and `db/resources/Worlds/Seed/spawnlist_debug_area_combat.sql`
  (spawns 13600-13641), inside DA-04's block (templates 1370-1399, spawns
  13600-13799).
- DA-09 (the System Lords' summit): `entity_templates_debug_area_lords.sql`
  (templates 1400-1406), `spawnlist_debug_area_lords.sql` (spawns
  13850-13856) and `db/resources/Dialogs/Seed/ambient_chatter_lords.sql`
  (chatter group 1), inside DA-09's block (templates 1400-1409, spawns
  13850-13869). See [System Lords' summit](#system-lords-summit).
- DA-10 (Z10, the Visual NPC Lineup): `entity_templates_debug_area_lineup.sql`
  (templates 1410-1570) and `spawnlist_debug_area_lineup.sql` (spawns
  13870-14030), inside DA-10's block (templates 1410-1599, spawns
  13870-14099). See [Visual NPC Lineup](#visual-npc-lineup).
- MG-74 (the minigame terminal row, minigames campaign):
  `entity_templates_debug_area_minigames.sql` (templates 1600-1605),
  `spawnlist_debug_area_minigames.sql` (spawns 14100-14105) and
  `debug_area_minigames_chains.sql` (chains 24050-24057), with dialog 60120
  and screens 200020-200021, inside the block templates 1600-1609, spawns
  14100-14109, chains 24050-24069. See [Minigame terminals](#minigame-terminals).
- DR-03b (the Armory, [debug-armory campaign](../analysis/debug-armory/README.md)): `entity_templates_debug_area_armory.sql` (templates 1610-1616), `spawnlist_debug_area_armory.sql` (spawns 14110-14116) and `item_lists_debug_area_armory.sql` (buy lists 1310-1316, sell list 1349), inside the free block templates 1610-1659, spawns 14110-14299, item lists 1310-1349. See [Armory](#armory).
- NC-03 (Z12, the combat reference range, [npc-combat-reference campaign](../analysis/npc-combat-reference/README.md)): `entity_templates_debug_area_reference.sql` (templates 1380-1383; 1384-1389 reserved) and `spawnlist_debug_area_reference.sql` (spawns 14300-14306; 14307-14319 reserved), inside the block templates 1380-1389, spawns 14300-14319. See [Combat reference range](#combat-reference-range).
- NX-03 (Z13, the creature range, [npc-combat-v1-1 campaign](../analysis/npc-combat-v1-1/README.md)): `spawnlist_debug_area_creatures.sql` (spawn 14320; 14321 removed by D-NM12, NM-D14; 14322-14339 reserved), inside the block spawns 14320-14339. See [Creature range](#creature-range).
- NR-03 (Z14, the roster range, [npc-combat-v2 campaign](../analysis/npc-combat-v2/README.md)): `spawnlist_debug_area_roster.sql` (spawns 14340-14349 and 14360-14365; 14350-14399 reserved; NR-36 adds the human, Jaffa, Goa'uld and unarmed rows from 14360; NR-41a adds the hostile drone 14364; NM-D11 adds the Ashrak test variant 14365), inside the block spawns 14340-14399. See [Roster range](#roster-range).

Heading 0 faces +Z and -1.5708 faces -X.

Heights are BigWorld metres. Every DA-04 NPC is a mobile `mob`, so the spawner
grounds it onto `ihpet_crater_light.nav`. On open terrain the navmesh and the
occluder's terrain disagree by up to 2 m, so rows are authored near the mesh
height and grounding does the rest.

> **Placement is checked on the server's data, not in the client.** The rows
> are tested on the real navmesh, occluder and cover markers (below), but
> nobody has walked them in the client yet. That is packet DA-06.

## Which station tests what

DA-05's map from each restored system to the station that tests it. The step ids are the [unified UAT guide's Debug Area section](../guides/unified-uat.md#debug-area); the lab runs the same rows from [debug-area.toml](../guides/uat-specs/debug-area.toml). Systems tied to their own map (the Castle CellBlock tutorial, Castle, Harset, the historical CellBlocks and the Cellblock-to-Castle ring) stay tested in their own zones.

| System (unified UAT section) | Station | Steps |
|---|---|---|
| Travel and GM-only access | Z1 arrival, respawner 130 | DA-U1, DA-U2 |
| Ability trees, ability mechanics | Z2 ability granter and reset NPC, trainer; Z3 dummies; `.effects`, `.cooldowns` | DA-U3 to DA-U5, DA-U19 to DA-U21 |
| Vendors, special ammo, consumables | Z2 vendor and munitions vendor | DA-U6 to DA-U8 |
| Dialog UI | Z2 Airman Lance (dialog 5738) | DA-U9 |
| Minigames | Z2 Livewire terminal; Z2 minigame terminal row (MG-74) | DA-U10; the [minigames lab recipes](../analysis/minigames/uat-lab.md) |
| Loot | Z2 crate, any Z7 or Z9 kill | DA-U11, DA-U31, DA-U37 |
| Bank and vault, organizations | Z2 Bankers and registrars | DA-U12, DA-U13, DA-U15 |
| Mail | Z2 Sgt. Harriman | DA-U14 |
| Black market | Z2 Machra | DA-U16 |
| Crafting | Z2 supplies vendor and the four stations | DA-U17 |
| Pets | Z2 Goa'uld Advanced Skills | DA-U18 |
| NPC AI: factions, aggro radius, assist | Z4 faction yard, Z5 assist trio | DA-U22 to DA-U24, DA-U28 |
| NPC AI: patrol, wander, leash | Z5 AI behaviour slope | DA-U25 to DA-U27 |
| Combat against every hostile template | Z7 enemy gallery | DA-U29 to DA-U31 |
| NPC-vs-NPC (#1009) | Z6 arena | DA-U32 to DA-U34 |
| Cover and line of sight | Z8 cover course | DA-U35, DA-U36 |
| Death and respawn | Z9 death yard, respawners 130 and 131 | DA-U37, DA-U38 |
| NPC combat reference (NID, PRU, ScavDog, Jaffa) | Z12 combat reference range | NC-03; the NC packets (docs/analysis/npc-combat-reference/) |
| Creature range (Straegis Titan; Horden removed, D-NM12) | Z13 creature range | NX-03; the NX packets (docs/analysis/npc-combat-v1-1/) |
| Roster range (V2 creatures, Straegis, mechanicals) | Z14 roster range | NR-03; the NR packets (docs/analysis/npc-combat-v2/) |
| Starter kit and seeded characters | A new character at Z3; the seed | DA-U39 to DA-U44 |
| Gate travel (outbound) | The Debug Area stargate (DA-07, #1232) | DA-U45 |
| Ring transport | The nine ring stations (DA-08, #1234; Lineup, DA-11) | DA-U46 |
| NPC appearance, ambient chatter | The System Lords' summit (DA-09) | DA-U47 |
| NPC appearance: every visual appearance | Z10 Visual NPC Lineup (DA-10) | DA-U48 |
| GM console parity | Anywhere in world 1300 | [GM console command parity](../guides/unified-uat.md#gm-console-command-parity) |

**Aggro cue (NM-S03c).** The faction-10 humans and Jaffa (the slope's 1340-1343, the arena's 1372, the cover course's 1375, 1376, 1377, the reference guards 1380 and 1381, and 1395) play the signal-rally gesture once when they enter combat; the drones, creatures and Unas do not. STRONGLY INFERRED; NOT TESTED LIVE, and no UAT step yet.

What only a live client can settle is the ordered [DA-06 checklist](../analysis/debug-area/README.md#da-06-live-client-checks).

## Heights in the DA-03 zones

On open terrain the navmesh and the client's terrain (the occluder) disagree
by up to 3.3 m. Every DA-03 spawn takes its y from the occluder's terrain top,
at a spot where the navmesh is within 0.6 m of it (1.0 m at the wanderer). The
faction yard rows sit at z -806 to -794, south of the plan's centre
(416, -786), because north of z -790 the two surfaces drift 2 to 4 m apart.
The test `service::tests::npc_ai::debug_area` in `cimmeria-cell` checks every
row against both surfaces.

## Faction yard

Zone Z4, on a gentle slope rising east. Three rows face west: friendly at
x 396, neutral at x 412, and a hostile pen at x 436 to 440.

| Row | What it shows | Can be shot | Fights |
|---|---|---|---|
| Friendly | Two factions the reaction table makes friendly to players: 1 (World Object, what every seeded friendly NPC uses) and 9 (Friendly_Ambient). | No | Never |
| Neutral | Faction 7 (Neutral_Ambient): neutral to players. | No | Never |
| Neutral, pinned | A faction-10 Jaffa with `aggression_override` 3 (NEUTRAL) on the spawn: passive, but damageable. | Yes | Only when shot |
| Hostile pen | Three faction-10 templates as seeded elsewhere: 35 Ba'al's Jaffa (set 4, NR-21) at the front, 24 NID Guard (SMG set 3) at the back, 78 Straegis Fighter (set 385 = 221 Energy Shock, NR-31). Hostile on sight. | Yes | On approach |

Players can damage only faction 10 (`player_may_attack_pve`), so the neutral
row answers the plan's question "damageable or not" with **not**: a neutral
faction-7 NPC cannot be attacked at all. The pinned Jaffa is the damageable
neutral, the same mechanism as the gallery. None of the friendly or neutral
factions has an enemy in the reaction table, so no row ever starts an
NPC-vs-NPC fight.

Faction 3 (Praxis, what players react as) is left out of the friendly row on
purpose. It is mutually hostile with faction 10, so a faction-3 friendly would
fight any pen NPC that chased a player within 18 u of it. NPC-vs-NPC is the
arena's job (DA-04, D-DA8).

How to test:

- **Friendly and neutral never aggro.** Walk the friendly and neutral rows:
  nothing engages. The pen is 24 u or more from the neutral row.
- **Proximity radius.** Walk east from the neutral row. The pen engages at the
  default 18 u radius, about x 418 to 422.
- **Assist inside the pen.** Shoot one pen NPC from more than 18 u away: the
  other two join (default assist radius 10 u; the NID Guard's template radius
  is 26 u). The pinned Jaffa never joins: NEUTRAL NPCs are refused by the
  assist gate.
- **The converse.** Shoot a pinned Jaffa: only that Jaffa fights. The NID
  Guard, the one pen NPC with a long assist radius, stands at the back of the
  pen, 28 u from both pinned Jaffa, outside its 26 u radius whatever the
  height difference.
- **Line of sight and the vertical band** are not separately staged here: the
  yard is open ground and the pen is 6 to 7 m above the friendly row. The
  Castle Cellblock and Castle cover them (`aggro_castle`, `assist_barracks`).
- **Respawn.** Damageable rows respawn after 30 s.

## AI behaviour slope

Zone Z5, west of the yard: a slope rising north from y 12 to y 22 at x 26 to
28, the open ground east of it, and a flat dry basin at x 116. Every NPC is
faction 10 and level 1, takes ability set 390 (733 Fists Melee AA; STRONGLY INFERRED, NR-33b, D-NR6; TEST ONLY / NOT TESTED LIVE), so it fights with its fists once it aggroes, and respawns after 30 s.

| Station | Template | Behaviour | Tuning |
|---|---|---|---|
| Patrol | 1340 Jaffa Foot Soldier | Walks point set 13200 `DebugArea.Patrol.Slope` from A (28, 12.39, -760) to B (26, 21.83, -644) and back, 4 s at each end. | Default aggro 18 u |
| Wander | 1341 Lucian Scavenger | Wanders within 8 u of (74, -0.25, -746), 3 to 8 s at each stop. | Default aggro 18 u |
| Leash | 1342 Svarog Jaffa | Kite it east, downhill: past 15 u (plus the 5 u band) from its spawn it gives up, walks home and evades. | `leash_distance` 15, `aggro_radius` 12 |
| Assist trio | 1343 Beleth Jaffa | A at (116, -696); B 6 u north of A; C 14 u south of A. | `aggro_radius` 6, `assist_radius` 10 |

How to test:

- **Patrol.** Watch the patroller cross the slope. Approach it and it breaks
  off to fight; after the fight it leashes home and resumes the route.
- **Wander.** The wanderer stops and moves on inside its disc. It is hostile,
  so it engages a player inside 18 u.
- **Leash.** Pull the leash Jaffa (within 12 u) and run east past x 85. It
  turns back, walks to (60, 5.08, -680) and ignores shots on the way (NA12
  evade). It does not re-aggro for 5 s after the reset.
- **Assist.** Stand 10 u or more west of the trio (their aggro radius is 6 u,
  so the approach pulls nothing) and shoot A: B joins, C stays. Shoot C: nobody
  joins (C is 14 u from A and 20 u from B). Assist never chains.

Approach the leash station from the south or east: the patrol route is 33 u
west of it.

## NPC-vs-NPC arena

Zone Z6 is the **east shelf**, a flat terrain terrace at y -11.12 east of the
sunken pit, about x 318-395, z -680 to -749. Two fights run there (D-DA8). Both
are NPC-vs-NPC combat from
[#1009](../gameplay/npc-ai.md#npc-vs-npc-combat-1009).

**Why not the pit (DA-F2).** DA-04 put the arena on the pit floor at
(250, -32.4, -725). That floor is a water collision plane
(`WaterCollisionPrefab_Square`, y -33.28) over a lakebed 10 to 25 m lower. The
navmesh lies on the water, so the squads stood on it, but a player sinks
through: the DA-06 live-client run found the player at y -52.03 and the squads
drawn 19 m overhead. DA-F2 moved both fights to the shelf, 22 m above the
water.

- **Ground.** The shelf is terrain: the occluder's layer is Terrain, and the
  navmesh agrees with it within 0.01 m. None of the map's nine fluid volumes
  reaches it.
- **Walls.** The shelf is the floor of a ruin, and its low walls block sight at
  eye height almost everywhere. Fight 1 stands in the one strip where a
  3-against-3 line 24 m apart has clear sight: between the long east-west wall
  at z -736 and the south edge wall at z -749. A grid search on the occluder
  found it. The rows are 3 m apart: with the third pair at z -746, the third
  NID guard saw past the long wall's west end and pulled a tester standing in
  the fight-2 room (#1244 review).
- **Getting there.** The south edge is a 3 to 14 m drop. The way on is from
  the east, through the gap at x 390-400, z -738 to -744. DA-08's faction-yard
  ring pad (394, -10.59, -738) stands in that gap.
- **Watching.** The terrain north of the shelf is 17 to 20 m above it. The
  `arena.rs` test checks it as a spectator spot that nothing pulls.

**Fight 1, Praxis against NID (joinable).** Faction 3 (Praxis) against faction
10 (Straegis), the only seeded mutually hostile pair. Players react as faction
3, so the Praxis squad is friendly to a player and cannot be damaged by one.
The NID squad is hostile and damageable.

- **The lines.** The NID guards hold the west line (x 354) and the Praxis the
  east line (x 378), so the guards stay 40 m from the faction-yard pad.
- **Joining.** Walk in from the east past the Praxis line. Inside 30 m of the
  guards they take you, and you fight on the Praxis side.
- **Kill credit.** Credit goes to the killing blow. Finish a NID guard the
  Praxis wore down and you get the full XP and loot; wear one down and let a
  Praxis finish it and you get nothing. That is the #1009 rule, not a bug.

| Spawn | Template | Tag | Name shown | Faction | Position (x, y, z) |
|---:|---:|---|---|---:|---|
| 13600 | 1370 | `DebugArea_Arena_Praxis1` | Op-CORE Soldier | 3 | (378, -11.12, -738) |
| 13601 | 1371 | `DebugArea_Arena_Praxis2` | Praxis Jaffa Guard | 3 | (378, -11.12, -741) |
| 13602 | 1370 | `DebugArea_Arena_Praxis3` | Op-CORE Soldier | 3 | (378, -11.12, -744) |
| 13603 | 1372 | `DebugArea_Arena_NID1` | NID Guard | 10 | (354, -11.12, -738) |
| 13604 | 1372 | `DebugArea_Arena_NID2` | NID Guard | 10 | (354, -11.12, -741) |
| 13605 | 1372 | `DebugArea_Arena_NID3` | NID Guard | 10 | (354, -11.12, -744) |

**Fight 2, Lucia Green against Lucia Yellow (spectators only).** Faction 27
against faction 29, one of the player-safe hostile pairs, in the open room
north of the long wall.

- **Distance from fight 1.** Fight 2 stands 39 m or more from every NID guard.
  A tester can walk right up to it, or loot-check a corpse, and stay outside
  the guards' 30 m aggro radius, so fight 1 never pulls them in.
- **Factions.** Each side is hostile to the other and friendly to faction 3
  both ways. Neither is hostile to faction 3 or 10, so fight 1 and fight 2
  never mix. No player can damage either side (only faction 10 is
  damageable).
- **No pay.** The fight shows that an NPC-only kill pays nobody. Both
  templates carry loot table 2, yet the corpse rolls no loot, shows no loot
  cursor, pays no XP and moves no mission
  ([combat-system.md](../gameplay/combat-system.md#npc-vs-npc-kills-pay-nobody-1009)).
  The server logs `loot.drop event=skipped reason=npc_only_kill loot_table_id=2`.

| Spawn | Template | Tag | Name shown | Faction | Position (x, y, z) |
|---:|---:|---|---|---:|---|
| 13610 | 1373 | `DebugArea_Arena_Green1` | Green Sniper | 27 | (364, -11.12, -700) |
| 13611 | 1373 | `DebugArea_Arena_Green2` | Green Sniper | 27 | (364, -11.12, -696) |
| 13612 | 1374 | `DebugArea_Arena_Yellow1` | Yellow Faction | 29 | (343, -11.12, -700) |
| 13613 | 1374 | `DebugArea_Arena_Yellow2` | Yellow Faction | 29 | (343, -11.12, -696) |

**Why it fights, and why it repeats.**

- The squads stand 24 m apart (fight 2: 21 m). The NID guards set
  `aggro_radius` 30, the Praxis 28 and fight 2 26, so each side's Idle scan
  reaches the other. The default radius, 18 m, would not.
- The Praxis radius is 28, not 30. The Idle scan considers NPCs within twice
  the radius, and the Praxis line is 59 m from the faction yard's damageable
  faction-10 rows. At 28 the scan's reach is 56 m, which keeps the yard out
  (the `debug_area::reach` guard).
- The scan runs only while a player has the NPC in their AoI (150 m). From the
  services plaza the shelf is about 230 m away. Walk to the faction yard or the
  terrain north of the shelf to start the fights. A fight already under way
  finishes without a witness.
- The other way round: any player within 150 m keeps the arena cycling. That
  includes testers at the faction yard (about 60 m) and, just, the Gallery
  east ring pad (about 149 m); the dummy range, the AI slope and the gallery
  rows are out of range. Every round writes `npc_ai.aggro
  cause=proximity` and `loot.drop reason=npc_only_kill` rows, so filter
  SigNoz queries on the `DebugArea_Arena_` tag prefix (or exclude it) when
  you read another station's AI or DPS telemetry.
- Every arena row respawns 30 s after death (template `respawn_secs`). A
  winner whose threat list empties with the kill resets: it walks home (a
  step, since it fights from its spawn), heals to full and goes Idle. The
  losers come back and the scan starts the next round, after the 5 s
  post-reset window (NA12).
- These post-kill resets are not a leash loop. A leash triggered by
  `target_dead` or `target_gone` is not counted toward `npc_ai.leash
  event=loop` (DA-F2). Before that, every arena fighter that won three rounds
  inside 60 s wrote the loop WARN, which the first 30 minutes of
  v2026-10-05.1 on the colo showed for six arena rows.
- With no player in AoI, the fights' dropped health, state and attack
  updates write nothing. A no-witness WARN is written only when a player is
  involved (see
  [npc-ai.md](../gameplay/npc-ai.md#npc-vs-npc-combat-1009)).
- The arena squads carry no loot (fight 1) and no `use_cover` (there is no
  cover marker on the shelf). The fight-1 Jaffa fires the Jaffa staff set (4)
  and carries the staff, the others the SMG set (3); the Yellow Faction pair
  keeps the pistol set (1) of its look's template, 219.

**Spectators are not pulled.** The aggro scan has a 4 m vertical band. A
player watching from the terrain north of the shelf is 17 to 20 m above it and
never becomes a candidate. A player on the slope below the south edge is 7 m
or more below it. A player on the shelf beside fight 2 is 49 m or more from the
nearest NID guard. The Praxis and Lucia rows never target a player at all.

## Enemy gallery

Zone Z7, the terrace at y 23.06: two rows, z -592 (facing south) and z -612
(facing north), at x 55 to 171 and x 305 to 465. It holds every hostile
(faction 10) template once, 4 m apart (8 m for the large bodies: BattleWalker,
Carnosaur, Horden, Rhinolion, Straegis Titan, Twilla Tree), grouped by family:

| Family | Count | Where |
|---|---:|---|
| Machines and drones | 4 | z -592, x 55-69 |
| Straegis | 3 | z -592, x 79-89 |
| Creatures | 6 | z -592, x 99-137 |
| Humans: NID and SGC | 16 | z -592 x 147-171, then z -612 x 55-95 |
| Humans: Lucian | 2 | z -612, x 103-107 |
| Goa'uld | 1 | z -612, x 115 |
| Jaffa elites (named) | 5 | z -612, x 123-139 |
| Jaffa, male | 27 | z -612 x 147-171, then z -592 x 305-409 |
| Jaffa, male, Unas armour | 6 | z -592, x 417-437 |
| Jaffa, female | 22 | z -592 x 445-465, then z -612 x 305-365 |
| Jaffa, female, Unas armour | 6 | z -612, x 373-393 |

Every gallery spawn (D-DA9):

- is **passive**: `aggression_override` 3 (NEUTRAL), sent to the client as
  `onAggressionOverrideUpdate`. Walking the line pulls nothing, a gallery NPC
  never looks for NPC targets, and the assist gate refuses NEUTRAL NPCs, so a
  single-target shot never pulls its neighbours 4 m away. An area ability
  (ground AoE, cone) damages every gallery NPC it reaches, and each one it
  hits fights back;
- is still **damageable** (the damage gate is faction 10) and **fights back**
  when shot, then leashes home at the default 50 u;
- **respawns after 20 s**, so the line refills;
- has its own tag, `DebugArea_Gallery_<template_id>` (for example
  `DebugArea_Gallery_24` is the NID Guard).

The override only narrows what a gallery NPC (or a pinned Jaffa) seeks. It is
still a valid *target* for an NPC whose faction is hostile to 10 (factions 2,
3, 11 and others), so such an NPC must never be placed within its scan radius
of the gallery; the reach guards below check that.

The Twilla Tree (80) and the Straegis Beacon (77) are `is_stationary`: a plant
and a beacon that walked would be wrong.

Every gallery look also stands, friendly and passive, in
[Z10, the Visual NPC Lineup](#visual-npc-lineup), with every other
character look.

**Placed: 98 of the 101 hostile templates** (Horden 72 removed by D-NM12). 29 carry an ability set (sets 1
to 6, 360, 361, 374, 375 and 380: the drones, the NID and SGC humans, the named Jaffa, the Goa'uld, the ScavDog's Mob Strike, the Straegis Titan's RECONSTRUCTED kit 3500-3503 (set 360), and the Ancient Drone, BattleWalker and AMBRat kits (sets 374, 375 and 380)); the other 69 have no set and no human firearm component, so they idle and log combat_profile_unresolved (NC-30, narrowed to firearms by NC-50b and D-NC13: template 92 Hyena Jaffa carries only WP_HandToHand_1A, a melee weapon, so it idles and no gallery NPC fires 592)
until they get their own kit. 62 have no display name (no `name_id`, or an
empty moniker such as 4's): their nameplate is blank, which is why each one
has a tag.

**Excluded**, with the reason (the live-DB guard
`live_db_debug_area_npcs` names them in `GALLERY_EXCLUSIONS`). "Hostile"
is every faction row 3 of the client's reaction table marks HOSTILE to players
(10, 11, 13, 17, 21, 22, 24-26, 28, 30, 32, 34 and 41), derived from
`enumerations.xml` at test time; only faction 10 is seeded on a mob today.

| Template | Name | Why |
|---:|---|---|
| 140 | NPC Child 1 | A child, not an enemy; faction 10 is a seed artefact. |
| 141 | NPC Child 2 | A child, not an enemy; faction 10 is a seed artefact. |

The Debug Area's own station templates (1300-1399) are placed at their
stations, not in the gallery. A hostile template added later makes
`live_db_debug_area_npcs::debug_area_npcs_live_db_gallery_covers_every_hostile_template`
fail until it is placed here or excluded with a reason.

No gallery NPC is in reach of another station: the nearest hostile, the
patroller's B end, is 43 u from the gallery's west end, against an 18 u aggro
radius and a 10 u assist radius.

## Cover course

Zone Z8 is the west wing of the south compound, entered through the doorway
at (204, 7.0, -926). It is open to the sky and split by ruined walls: a long
wall on x 151 separates the hall (x 151-203) from a west room, which has a
doorway at z -961 to -963. The riflemen are hostile, ranged NID guards
(template 1375: faction 10, SMG set 3, `use_cover` true, `aggro_radius` 25,
level 5, loot table 2, 30 s respawn). They use NA22/NA23 cover and the
ranged step-back (D-NA15) described in [npc-ai.md](../gameplay/npc-ai.md#cover-system)
and [cover-system.md](../architecture/cover-system.md).

| Spawn | Tag | Position (x, y, z) | Starts |
|---:|---|---|---|
| 13620 | `DebugArea_Cover_Rifleman1` | (166, 6.7, -930) | In the open in the hall. Seeks a slot when shot at. |
| 13621 | `DebugArea_Cover_Rifleman2` | (142, 6.7, -958) | In the open in the west room, facing its doorway. Seeks a slot. |
| 13622 | `DebugArea_Cover_Rifleman3` | (181.33, 6.58, -964.62) | Holding Mid/Better marker 130000029/1 on the hall's south wall, 0.8 m behind it, facing north into the hall. |

The world-1300 cover markers come from DA-01's extraction of the map
(6,324 nodes in 706 sets, set ids `1300 * 100000 + n`). Same-floor markers
near each station:

| Around | within 10 m | within 20 m | within 30 m |
|---|---:|---:|---:|
| Rifleman 1 (166, -930) | 25 in 4 sets | 67 in 14 sets | 147 in 24 sets |
| Rifleman 2 (142, -958) | 14 in 4 sets | 76 in 15 sets | 130 in 26 sets |
| Rifleman 3 (181.3, -964.6) | 22 in 4 sets | 51 in 9 sets | 112 in 14 sets |
| Doorway (204, -926) | 13 in 2 sets | 72 in 6 sets | 135 in 12 sets |

What a tester can check:

- **Spawned in cover (NA22).** Rifleman 3 holds its marker from spawn
  (`cover.hold event=spawn_reserved`). Walk down the hall within 25 m of it and
  it engages you from the slot, firing past its prop from the peek point
  (NA23), with Cover Stance. Its marker is 37 m or more from the other two
  riflemen, beyond the 30 m a seeking NPC searches, so neither takes it while
  rifleman 3 is dead: it respawns holding it every time.
- **Seeking cover.** Shoot rifleman 1 from the hall (for example from
  (186, 6.7, -935)) or rifleman 2 from its doorway (156, 6.7, -962). It walks
  to a free marker facing you, stops with zero velocity and takes Cover
  Stance. The three riflemen are too far apart to assist each other, so each
  is a separate fight.
- **Flanking.** Walk round a rifleman holding cover until you are more than
  20 degrees past side-on. It gives the slot up and does not take the same
  slot again for 6 s.
- **Step-back.** Close to within 2 m of a rifleman that is not in cover. It
  steps back about 5 m, at most once every 3 s.
- **Line of sight through the walls.** The occluder blocks rifleman 2's view
  through the x 151 wall: a player 24 m away in the hall at (165, 6.7, -950)
  is not acquired, but a player in the west room's doorway is.
- **Player cover.** A player standing within 1.5 m of a marker counts as in
  cover against a rifleman's shot from in front of it (NA32 damage reduction;
  players hold no slot and get no stance). Players use the same LoS rule as
  NPCs: a shot through the x 151 wall is refused with "You do not have Line of
  Sight to your target" (NA31).

## Death and respawn test

Zone Z9 is open, rising terrain around respawner **131** 'Debug Area Respawn
Test' (438, 10.4, -916). Respawner **130** 'Debug Area Arrival'
(251, 8.0, -962) is the other world-1300 respawner.

| Spawn | Template | Tag | Name shown | Position (x, y, z) | What it is |
|---:|---:|---|---|---|---|
| 13630 | 1376 | `DebugArea_Death_Operative1` | NID Operative | (466, 13.33, -911) | Lethal squad |
| 13631 | 1376 | `DebugArea_Death_Operative2` | NID Operative | (466, 13.91, -915) | Lethal squad |
| 13632 | 1376 | `DebugArea_Death_Operative3` | NID Operative | (466, 14.25, -919) | Lethal squad |
| 13633 | 1376 | `DebugArea_Death_Operative4` | NID Operative | (469, 12.86, -913) | Lethal squad |
| 13640 | 1377 | `DebugArea_Respawn_Fast` | Cellblock Guard | (430, 9.86, -910) | Respawns 10 s after death |
| 13641 | 1377 | `DebugArea_Respawn_Slow` | Cellblock Guard | (430, 10.03, -922) | Respawns 30 s after death |

**The lethal squad.** Four level-31 NID Operatives (1,750 HP each) with the
SMG set (559, 100 Focus / 10 Health a shot since NC-25, every AI tick; effect
5310, RECONSTRUCTED from the tooltip, D-NC11). They stand 28 to
31 m east of respawner 131, over a rise that blocks the line of sight from it.
Their `aggro_radius` is 10, so you have to walk up to them. The closest one
acquires you and the other three join through same-room assist. A fresh
character (a Commando starts with 760 Health and 1,570 Focus) dies in 9 AI
ticks, about 18 s, measured with the seeded abilities; the live-DB smoke
allows 13. They respawn 60 s after
death and carry loot table 2.

**The respawn-timer targets.** Two level-1 guards (250 HP) seeded NEUTRAL
(`aggression_override` 3). They do not aggro but fight back when shot, and
they are faction 10, so a player can kill them. Both use template 1377,
whose `respawn_secs` is 30. Spawn 13640 overrides it with its own 10, which
shows `spawnlist.respawn_secs` taking precedence over the template's. They
carry loot table 2, so their corpses exercise loot.

### Procedure

1. `.gotolocation DebugArea`, then go east to respawner 131.
2. **NPC respawn timer.** Kill the Fast guard. Note the time of death: it
   stands up again at its spawn 10 s later, the Slow one 30 s after its
   death. Loot the corpse before it comes back. The server logs the respawn
   in the NPC respawn tick.
3. **Player death.** First make sure you can be found and killed: `.aggro on`
   (a GM with `.aggro off` is never acquired) and god mode off. Then walk east
   over the rise to the NID Operatives. They kill
   a low-level character in seconds. The Defeat Window opens with the
   world's respawners. That should list 130 and 131; check the list in the
   client.
4. **Respawn point.** Pick 131 and you come back beside it. Pick 130 and you
   come back at the arrival. Let the timer run out (auto-respawn) and you come
   back at the respawner nearest your death, which is 131
   (`player.respawn reason=respawner_id_unset`, `distance_m`).
5. **State reset.** After the respawn, Health and Focus are full, the dead and
   movement-lock flags are cleared, cooldowns are reset, and you are out of
   combat. The squad has dropped you from its threat lists and walked home.
   The server applies no death penalty: no XP loss and no durability loss.
6. **No re-death.** Your death drops you from every threat list at once and
   the squad walks home evading; a walking-home NPC does not look for targets.
   Home again, it looks only 10 m around itself, and respawner 131 is 28 to
   31 m away behind a rise. So even when the squad chased you onto 131 and you
   click Release straight away, you are not shot again (pinned by a test).

No fall or environmental damage exists on the server, so Z9 has no fall-death
test.

## Ring transports

DA-08 and DA-11. Nine ring stations let a tester travel between the Debug
Area's zones the way rings work elsewhere in the game: the rings rise around
the pad, flash and drop, and the travellers arrive on the destination pad as
its rings drop there. Every station reaches every other one.

### Stations

Positions are BigWorld metres. "Pad" is the arrival point the server seeds
(the rig's base platform plus 0.537 m, as in Castle CellBlock). The console is
the ring switch beside the pad that you right-click.

| Station | Pad (x, y, z) | Serves | Console tag | Region |
|---|---|---|---|---|
| Compound | (224.0, 7.44, -938.0) | Z1 arrival (36 m), Z2 services plaza (32 m), Z8 cover course entry (23 m); Z3 dummies are 74 m north in the same compound | `DebugArea_Ring_Compound` | 35 |
| Faction yard | (394.0, -10.59, -738.0) | Z4 faction yard, 52 m south | `DebugArea_Ring_FactionYard` | 36 |
| AI slope | (81.0, 0.59, -782.0) | Z5 wanderer (36 m) and patrol (57 m) | `DebugArea_Ring_AiSlope` | 37 |
| Pit overlook | (176.0, -6.65, -702.0) | The pit's west ledge, 26 m above the pit (a water plane, K27). No longer an arena-viewing spot: since DA-F2 moved the arena to the east shelf it is 167 to 205 m from the squads, outside the 150 m AoI, so a GM who rings here neither sees nor starts the fights | `DebugArea_Ring_ArenaRim` | 38 |
| Arena shelf | (331.0, -10.58, -693.0) | Z6 arena, the east shelf, beside the fights: fight 2 (Lucia) is 12 to 33 m away, the fight 1 NID guards 50 m and its Praxis 65 m. The station to use for the arena | `DebugArea_Ring_ArenaPit` | 39 |
| Gallery west | (127.0, 23.60, -559.0) | Z7 enemy gallery west half, 33 m north of the rows | `DebugArea_Ring_GalleryWest` | 40 |
| Gallery east | (436.0, 23.63, -566.0) | Z7 enemy gallery east half, 26 m north of the rows | `DebugArea_Ring_GalleryEast` | 41 |
| Death yard | (437.0, 11.84, -937.0) | Z9 death and respawn test and respawner B, 21 m north | `DebugArea_Ring_DeathYard` | 42 |
| Lineup | (287.0, 7.34, -914.0) | Z10 NPC lineup (DA-10): its doorway (300, 6.8, -897) is 21 m north-east, about 39 m on foot round the west end of the low wall north of the pad. The System Lords' summit is 23 m south (DA-11) | `DebugArea_Ring_Lineup` | 43 |

No station is within 25 m of a hostile that can aggro (DA-03 and DA-04
checked their seeded rows against these points). From the Lineup pad the
nearest hostile is a non-retaliating training dummy 51 m away, and the
nearest NPC that aggroes, a Z8 rifleman, is 122 m away. Region 38 keeps its place as a valid travel point (the Pit overlook); region 39 kept its id, tag
and sequences (`DebugArea_Ring_ArenaPit`, `..._Seq_3`) when DA-F1 moved it
off the pit: the pit "floor" is the water collision plane at y -33.28, which
the navmesh treats as ground, so the first pad (210, -33.28, -725) rendered
on the water surface and players who stepped off sank to y -52. The new pad
is the largest clear disc on the east shelf (radius 6.5 m of flat Terrain at
y -11.12, nothing solid up to 8 m above it, found by DA-F2 on the real
occluder and navmesh data); the console is 3 m east and 1.3 m south of it.

The Lineup pad (DA-11) is on the courtyard paving north of the Lords' circle:
the rig base stands on the paving's top at y 6.80 (occluder Geometry; the
terrain around it is at 6.58), the navmesh is 0.17 m above it, and no column
within 7.6 m holds anything solid below 3.5 m above the base, the widest clear
footprint of the nine. The low wall along z -905 (x 285-294, 0.3 to 0.9 m
high) is 9 m north, the east wing's wall 12 m east and the nearest Lords 23 m
south. Its console stands where every other station's does relative to its
rig (+2.88, +0.44, +1.32), not at the (290, 6.58, -915.3) first proposed: the
rig is cloned unrotated, so that offset is the spot beside the rig that
region 3's console has in Castle.

### Using a ring

1. Right-click the console beside a pad. The destination list opens on the
   world map, with the other eight stations as transporter icons.
2. Pick a destination, then step onto the pad within 60 s.
3. The rings play for about 4 s, you are moved, the destination pad's rings
   play, and you can move again about 5.5 s after arriving.

Anyone standing on the pad when it fires travels too. Players who can see
the traveller see the source rings animate as well. A player watching only
the destination pad may not see its rings drop: see the known limitation in
[ring-transport-system.md](../gameplay/ring-transport-system.md#kismet-sequences-ue3-visual-effects).

### The ring list on the world map

The ring list draws the other stations as transporter icons on the world map of
the Ihpet Crater, at their pad coordinates through one linear transform: px =
428 + 0.841 (x + 300) and py = 98 + 0.841 (100 - z) on a 1538x1319 screenshot,
which put all seven icons within 2 px of the table above. **The pads are right.**
A tester saw the icons on the wrong terrain (the Compound and Death yard icons
beside the south compound's north wall, the Z1 arrival point on bare ground west
of the compound) and the top 43% of the picture flat blue, because the stock
overview picture, `world__default_` in `Ihpet_Crater_Light_MapData.upk`, is a
1.99x zoom of the map's top-left corner. World 73 shows the same picture. The
client draws only that picture, so nothing the server sends changes it; client
patch `013-ihpet-world-map` rebuilds it from the map's own tiles. The evidence,
the layout of the map data and how the patch rebuilds the picture on the
player's machine, with no picture data in the zip, are in the [patch README](../../data/client-patches/README.md#013-ihpet-world-map).

### What needs the client patch

The first eight rigs exist only in client patch `011-debug-area-rings-fix`
([data/client-patches](../../data/client-patches/README.md)), which needs
`007-castle-armory-ring` applied first (or `010-debug-area-rings`, which it
repairs). The Lineup rig is patch `014-debug-area-lineup-ring`, which
rebuilds 011's chunk with a ninth copy of the same rig and applies only on
top of 011
([patch README](../../data/client-patches/README.md#014-debug-area-lineup-ring)).
Without them the consoles and the trip still work, but there is no ring
hardware on the pads and no animation (without 014 alone, only the Lineup pad
is bare).

**010 is retired: it hung the client.** 010 was published for about half an
hour on 2026-10-05 and pulled. Any client that loaded the Ihpet Crater map
with it (world 1300, or world 73) took an access violation at `SGW.exe+0xbc6a0`
and froze. The cause was one name flag, not the rig: the cloned
`LightingChannels` struct names a property `Dynamic`; in Castle's name table
that entry loads on the client, in Ihpet's it is editor-only, and the client
reads an editor-only name as `None`, which ends the property list early.
Everything after it in the object is read three bytes off, and the next tag
name is garbage. The cloner now gives a name its own client-loadable entry
when the target's entry is narrower. `011` ships the rebuilt chunk, and it
upgrades a 010 install in place from 010's own output: see the
[patch README](../../data/client-patches/README.md#011-debug-area-rings-fix),
which also has the byte-level evidence.
World 73 (the live Ihpet Crater) uses the same map file, so it shows the nine
ring platforms too. They do nothing there: world 73 has no pads, consoles or
chains. The platforms and rings block players on the client
(`bBlockActors`) but not on world 73's navmesh, which is fine for scenery.
None is within 50 m of the DHD or the gate region. The patched chunk is
the first Ihpet chunk to reference `GLB-Global` (a 9 MB package), which
loads on demand for anyone within 500 m of it.

What only the live client can show (DA-06 ran it on 2026-10-05; outcomes in the [ledger](../analysis/debug-area/README.md#da-06-results)):

- The cloned base platform has no lightmap (`LMT_None`) and no light
  environment, in a map with baked outdoor light. 007's interior copy
  rendered lit; outdoors it may look black or flat. DA-06: the Compound and
  Death yard bases render lit (check 28).
- The ring sound is the FMOD event `prp_gen/rings/transport`. Its waveform
  is in the stock `audio/genprp/prp_gen.fsb`, which patch 006 does not
  copy (006 copies `prp_gen.fev` and `prp_gen_gate.fsb` into `Audio/UI`).
  Whether this map's copy of the event resolves is unproven. There is no
  evidence yet that 007's Armory ring sound plays either: its phase 1
  in-client test is still pending, and SigNoz has no client log naming
  `rings/transport` or sequence 10187 (searched 2026-10-04, 30 days).
  DA-06: the client's `audio.event` `transport` starts and stops with
  result 0; nobody has listened yet (check 30).
- The arena station (region 39, the Arena shelf) moved off the water in DA-F1:
  its rig stands on flat terrain at (331, -11.12, -693), and nothing on the
  shelf is a fluid volume, so the chunk's `SeqEvent_Touch` splash chain does
  not apply there. Check in the client that the rig's rings clear the ruin
  walls just behind its rear pillars (da06 saw them close, not touching;
  the v2026-10-05.2 re-check saw a gap, but never caught the rising discs).

### Seed and code

| What | Where |
|---|---|
| Pads, consoles | `db/resources/Worlds/Seed/debug_area_rings.sql` |
| Sequences, event sets, trigger volumes | `db/resources/Events/Seed/debug_area_ring_events.sql` |
| Console chains (`interact_tag` -> `trigger_transporter`) | `db/resources/Content/Seed/debug_area_ring_chains.sql` |
| Sequence ids the client resolves | `crates/resources/src/base/sequence_overrides.rs` (`DEBUG_AREA_RING_RIGS`) |
| Ring FSM | [ring-transport-system.md](../gameplay/ring-transport-system.md#debug-area-world-1300--9-regions-fully-connected-cimmeria-da-08-da-11) |

## Combat reference range

Z12 (NC-03) is where the NPC combat reference campaign
([docs/analysis/npc-combat-reference](../analysis/npc-combat-reference/README.md))
checks what each reference enemy fires and shows. It is seed only, with five pens: the real templates 24, 4 and 76 and the Jaffa
clones 1380 and 1381, so a later packet changes behaviour and these rows stay.
It is aggressive on purpose: every row has `aggression_override` NULL, so each
NPC attacks a player who comes inside its aggro radius. The enemy gallery (Z7)
stays neutral.

Three pens stand on a flat navmesh terrace west of the south compound (y about
5.1 to 5.5, around x 40 to 100, z -860 to -905), 46 to 72 m apart. The PRU (14301)
stands apart on open plaza ground at (150, -1.42, -840), beside the roster block, because
the layout plan (NM-F04) cleared its overlap with the NID and Jaffa pens. Placements
are TEST ONLY and NOT TESTED LIVE; obstacles are UNVERIFIED against runtime collision
(NM-F07 FU-3). Reach the terrace pens on foot
from the Z1 arrival (251, 8, -962): about 280 to 370 m west and a little north;
the AI slope pad (81, 0.59, -782) is 70 to 80 m north-north-east of the
nearest pens. The PRU at (150, -1.42, -840) is about 100 m west and 120 m north of the arrival (about 160 m straight line). Respawn is 20 s for every row.

| Tag | Spawn | Template | Ability set | Abilities | Expected today |
|---|---|---|---|---|---|
| `DebugArea_Ref_NID` | 14300 | 24 NID Guard | 3 | 559 | Fires the SMG ability; the reference human |
| `DebugArea_Ref_PRU` | 14301 | 4 Prisoner retrieval unit | 2 | 221 | Fires its drone ability |
| `DebugArea_Ref_ScavDog` | 14302 | 76 ScavDog | 6 | 1433 | Melee only: Mob Strike, in reach (RECONSTRUCTED, NC-13); no Pistol Shot |
| `DebugArea_Ref_JaffaGuard` | 14303 | 1380 Praxis Jaffa Guard | 4 | 584, 710 | Staff strike and the staff's ranged ability; faction 10 |
| `DebugArea_Ref_JaffaLieutenant` | 14304 | 1381 Praxis Jaffa Lieutenant | 4 | 584, 710 | The same, with the Lieutenant torso (NY-34) |
| `DebugArea_J3_StaffF` | 14305 | 1382 J3 female Staff Jaffa | 4 | 584, 710 | J3 female Staff Jaffa, debug clone (D-NM112) |
| `DebugArea_J3_StaffCover` | 14306 | 1383 J3 cover Staff Jaffa | 4 | 584, 710 | J3 walk-fire fixture, `use_cover` true (D-NM113) |

Templates 1380 and 1381 copy 1371 (the DA-04 Praxis Jaffa) with faction 10, a
20 s respawn and the names 8917 and 8918. Their look is byte-identical to
1371, except that 1381 wears the Lieutenant torso `AR_JM_PT1_PT100PT101PC100PS100` (NY-34); the lineup actor guard needs no new actor.

The V1.2 checklist for these pens is [uat-checklist.md](../analysis/npc-combat-v1-2/uat-checklist.md)
(NY-40). It has one row per Definition-of-Done item for each of the five creatures
(attack presentation, hit reaction, attacker name, combat state, tactical range,
aggro, disengage, leash, death, loot and respawn), with the lab and owner columns
that NY-50 to NY-52 fill in. Rows stay open until a lab run or owner retest records
a result.

Player fixtures reuse what Z2 already has: the ability granter (template 1300,
spawn 13020), the Basic Equipment Quartermaster (300, 13001) and the munitions
vendor (1302, 13006). Spawns 14300-14319 are the range's block (D-NC9); 14305
to 14319 are reserved for it.

## Creature range

Z13 (NX-03) is where the NPC combat V1.1 campaign
([docs/analysis/npc-combat-v1-1](../analysis/npc-combat-v1-1/README.md))
checks the creature it adds a kit for: the Straegis Titan (template 79). Horden's pen (spawn 14321) was removed by D-NM12 (NM-D14; the row is in [removed-spawns.md](../analysis/npc-combat-master/worknotes/removed-spawns.md)) and its template 72 stays. It is seed only (`spawnlist_debug_area_creatures.sql`, spawns
14320 to 14339, 14322 to 14339 reserved), so later packets change behaviour and
these rows stay. The row is aggressive on purpose (`aggression_override` NULL,
30 s respawn, Titan loot table 40 on spawn 14320 only). The gallery Horden 13310 is removed too.

| Tag | Spawn | Template | Position (x, y, z) | Behaviour today |
|---|---|---|---|---|
| `DebugArea_NT_Titan` | 14320 | 79 Straegis Titan | (540, 16.62, -710) | Fights with its RECONSTRUCTED kit (set 360: abilities 3500-3503); switches to its D phase once at 50% health (RECONSTRUCTED, D-NX6); drops loot item 2041 on this spawn only (RECONSTRUCTED, D-NX8); ranged beam row authored (NM-D13, #2195) and damaged-phase HeartD and IdleD sequences 3035-3036 re-sent every 4 s (NM-D34-79e-2, #2196; period 5 s to 4 s by NM-D36, provisional D-NM51), both merged and NOT tested live; animation and sound otherwise UNRESOLVED (G1, G2) |
| `DebugArea_NT_Horden` | 14321 | 72 Horden | (320, -1.93, -820) | Removed (D-NM12, NM-D14): no complete client assets (NY-54i) |

The Titan is about 35 m tall at native scale (its render envelope is 35.3 m; 35.15 is its eye height for line of sight, not a scale), so its pen is on open east ground 131 m or
more from every other world-1300 spawn, respawner and ring pad.
Reach it on foot from the Z1 arrival (251, 8, -962): the Titan is about 380 m north-east.
Its y is grounded from
`ihpet_crater_light.nav`.

## Roster range

Z14 (NR-03) is where the NPC combat V2 campaign
([docs/analysis/npc-combat-v2](../analysis/npc-combat-v2/README.md))
adds the first pens for the V2 creature, Straegis and mechanical families. It
is seed only (`spawnlist_debug_area_roster.sql`, spawns 14340 to 14349 and 14360
to 14365; 14350 to 14399 are reserved). NR-36 adds the human, Jaffa, Goa'uld and
unarmed rows. NR-41a adds the hostile drone 14364. NM-D11 adds the Ashrak test variant 14365 (template 1397). Templates 69 to 81 are the creature and mechanical rows already in
`entity_templates.sql`. Template 1395 (NR-36) is a hostile copy of 174 in
`entity_templates_debug_area_roster.sql` (set 366, faction 10); template 1396 (NR-41a)
is a hostile copy of 69 there (set 373, faction 10), and world template 69 and spawn 14347
stay faction 1 (passive). The other three new rows reuse templates 34, 211 and 82. Every row is on world 1300 with `aggression_override` NULL
(the template default decides: every template here is hostile except 69, faction 1, which is passive), with a 20 s respawn and no loot
override.

| Tag | Spawn | Template | Position (x, y, z) | Behaviour today |
|---|---|---|---|---|
| `DebugArea_NR_Creature_AMBRat` | 14340 | 74 AMBRat | (-25, 30.45, -770) | Bites in reach (set 380 = 983 Bite, NR-14) |
| `DebugArea_NR_Creature_Carnosaur` | 14341 | 71 Carnosaur | (-20, 33.16, -725) | Bites in reach (set 381 = 983 Bite, NR-22; own Attack1 through set 1610, NR-27a, RECONSTRUCTED; client play NOT TESTED LIVE) |
| `DebugArea_NR_Creature_Rhinolion` | 14342 | 75 Rhinolion | (-20, 37.13, -670) | Mob Strikes in reach (set 382 = 1433 Mob Strike, NR-23; own Attack1 through set 1611, NR-27a, RECONSTRUCTED; client play NOT TESTED LIVE; display name "Rhinolion" (D-NY14, RECONSTRUCTED)) |
| `DebugArea_NR_Creature_Lenny` | 14343 | 73 Lenny | (5, 16.10, -800) | Mob Strikes in reach (set 383 = 1433 Mob Strike, NR-24; own sMAttack1 through set 1612, NR-27b, RECONSTRUCTED; client play NOT TESTED LIVE) |
| `DebugArea_NR_Creature_TwillaTree` | 14344 | 80 Twilla Tree | (125, -12.10, -765) | Does not move. Mob Strikes in reach and fires Drone Ranged at 8 m (set 384 = 1433 + 1216, NR-25; own sets 1613 and 1614, NR-27b, RECONSTRUCTED; client play NOT TESTED LIVE) |
| `DebugArea_NR_Straegis_Fighter` | 14345 | 78 Straegis Fighter | (120, -8.87, -810) | TEST ONLY: fires 221 Energy Shock (set 385, RECONSTRUCTED, NR-31); NOT TESTED LIVE |
| `DebugArea_NR_Straegis_Beacon` | 14346 | 77 Straegis Beacon | (205, -10.47, -800) | No attack (NM-D27a, D-NM40; set 386 unassigned); does not move; TEST ONLY: NOT TESTED LIVE |
| `DebugArea_NR_Mechanical_MalfunctioningDrone` | 14347 | 69 Malfunctioning Drone | (250, -8.61, -805) | Passive (faction 1); seeded set 373 = 1216 (STRONGLY INFERRED, NR-13); no NR presentation row |
| `DebugArea_NR_Mechanical_BattleWalker` | 14348 | 70 BattleWalker | (275, 5.35, -665) | Seeded set 375 = 1186, 1216 (STRONGLY INFERRED, NR-13); no NR presentation row |
| `DebugArea_NR_Mechanical_AncientDrone` | 14349 | 81 Ancient Drone | (195, -2.16, -845) | Seeded set 374 = 1209, 1216 (STRONGLY INFERRED, NR-13); no NR presentation row |
| `DebugArea_NR_Human_Firearm` | 14360 | 1395 Firearm human (copy of 174, set 366) | (80, 21.31, -960) | TEST ONLY: fires 559 and 595 (set 366); NOT TESTED LIVE |
| `DebugArea_NR_Jaffa_Staff` | 14361 | 34 Jaffa staff | (150, 5.62, -880) | TEST ONLY: fires 584 and 710 (set 4, NR-21); NOT TESTED LIVE |
| `DebugArea_NR_Goauld_Ribbon` | 14362 | 211 Goa'uld ribbon | (46, 5.19, -810) | Carries ability set 4 (584, 710), pinned by NM-E24 (`npc_seed_pins_ribbon_goauld_templates_210_and_211`); NOT TESTED LIVE |
| `DebugArea_NR_Unarmed_Fists` | 14363 | 82 Unarmed fists | (10, 5.19, -850) | TEST ONLY: fights with fists (set 390 = 733 Fists Melee AA, STRONGLY INFERRED, NR-33a); NOT TESTED LIVE |
| `DebugArea_NR_Mechanical_HostileDrone` | 14364 | 1396 Malfunctioning Drone (copy of 69, faction 10, set 373) | (420, 4.13, -860) | TEST ONLY: fires Drone Ranged 1216 (set 373, STRONGLY INFERRED, NR-41a); NOT TESTED LIVE |
| `DebugArea_NR_Goauld_RibbonTestVariant` | 14365 | 1397 Ashrak test variant of 211 (D-NM14, level 1 so the tester can kill it) | (190, 6.66, -890) | Spot from the aggro and wander radii and the navmesh (component 17, same as the arrival). NOT TESTED LIVE (NM-D11) |

The sixteen pens are on the Z1 plaza ground that the arrival reaches, with y grounded
from `ihpet_crater_light.nav`. Each pen is 40 m or more from every other pen and
from every world-1300 spawn, cover node and fixed point,
and clear of the Slope patrol and every other station by the reach guard's distance.
The nearest one to the Z13 Titan is now the hostile drone 14364, about 192 m away (the
BattleWalker, 14348, is about 269 m). Headings are 3.1416, which
faces -Z toward the Z1 plaza.

**Route.** The test `roster_pens_stand_on_mesh_and_reach_from_arrival` finds a navmesh path from the Z1 arrival (251, 8, -962) to every pen; the longest navmesh route (to the BattleWalker, 14348) is about 577 m, and the shortest (the Ancient Drone, 14349) about 177 m. The route to the hostile drone (14364) is not measured. Nobody has walked the route in the client.

## Combat test route

Audience: the tester. Type: how-to. One stop per group of combat test spawns: teleport to the stop with the command in the table, and you stand there. Every combat test spawn in world 1300 is covered by one of these 30 stops, so you never search for an NPC. The stops are walked in table order.

- Each command is a GM teleport, `.gotolocation DebugArea <x> <y> <z>`. It always moves you and never your selection (DA-F4); you need GM access (see the top of this guide).
- Each stop is outside every aggro radius. To start a test, walk toward the NPC until you are 4-6 m off; the NPC pulls when you cross its radius. Then come back to the stop before the next one. The Distance column gives the distance (m) from the stop to the nearest combat spawn of any group; for stops 6 and 7 that is the ScavDog (14302), not a spawn the stop covers.
- The [spawn registry](../analysis/npc-combat-master/debug-area/spawn-registry.md) lists each spawn's own coordinates and respawn time.
- Spawn 14365 (the NM-D11 Ashrak variant) is seeded; walk to it from the arrival at Stop 2.
- Stop 30 is last on purpose: it is 19.4 m from the lethal operatives and 25.5 m from respawner 131. Which respawner takes you after a death there is UNRESOLVED (Not tested).
- Stops 12, 19 and 20 (patrol, leash, wanderer) can be nearer than the table says, because those NPCs move.
- The full layout reasoning is in the [layout proposal](../analysis/npc-combat-master/debug-area/layout-proposal.md#route-order).

Evidence: CURRENT CIMMERIA IMPLEMENTATION for the spawn coordinates (read from the seed files; the registry lists each row). The stops are RECONSTRUCTED from the layout proposal's navmesh check (component 17, within 0.8 m horizontally and 0.2 m vertically), not live-verified. Obstacles unverified. Status: TEST ONLY / NOT TESTED LIVE. If a stop puts you inside geometry, move 1 m and note it.

| # | Stop | Teleport | Covers | Distance to the nearest spawn (m) |
|---|---|---|---|---|
| 1 | mechanical | `.gotolocation DebugArea 175 -0.05 -860` | 14349 | 25.0 |
| 2 | Ashrak variant (kill test) | `.gotolocation DebugArea 175 0.91 -870` | 14365 | 25.0 |
| 3 | cover course (3) | `.gotolocation DebugArea 135 6.68 -925` | 13620, 13621, 13622 | 31.4 |
| 4 | ranged human | `.gotolocation DebugArea 55 29.73 -960` | 14360 | 25.0 |
| 5 | melee reference | `.gotolocation DebugArea 70 9.56 -920` | 14302 | 25.0 |
| 6 | pinned Jaffa pair | `.gotolocation DebugArea 75 5.19 -885` | 14303, 14304 | 25.0 |
| 7 | ranged reference | `.gotolocation DebugArea 75 5.19 -880` | 14300 | 29.2 |
| 8 | melee Jaffa | `.gotolocation DebugArea 125 1.82 -880` | 14361 | 25.0 |
| 9 | ranged reference (drone) | `.gotolocation DebugArea 125 -3.96 -840` | 14301 | 25.0 |
| 10 | melee | `.gotolocation DebugArea 95 -4.45 -810` | 14345 | 25.0 |
| 11 | stationary | `.gotolocation DebugArea 100 -4.48 -765` | 14344 | 25.0 |
| 12 | patrol | `.gotolocation DebugArea 50 6.07 -770` | 13240 | 24.2 |
| 13 | Goa'uld ribbon | `.gotolocation DebugArea 70 3.5 -810` | 14362 | 24.0 |
| 14 | unarmed melee | `.gotolocation DebugArea -5 21.45 -830` | 14363 | 25.0 |
| 15 | creature | `.gotolocation DebugArea -20 29.19 -800` | 14343 | 25.0 |
| 16 | creature | `.gotolocation DebugArea -25 31.65 -795` | 14340 | 25.0 |
| 17 | creature (large) | `.gotolocation DebugArea -20 34.4 -700` | 14341 | 25.0 |
| 18 | creature (large) | `.gotolocation DebugArea -20 36.79 -695` | 14342 | 25.0 |
| 19 | leash | `.gotolocation DebugArea 45 10.25 -690` | 13242 | 18.0 |
| 20 | wanderer | `.gotolocation DebugArea 55 3.73 -720` | 13241 | 32.2 |
| 21 | assist trio (3) | `.gotolocation DebugArea 100 -4.82 -700` | 13243, 13244, 13245 | 16.5 |
| 22 | mechanical (large) | `.gotolocation DebugArea 250 0.59 -665` | 14348 | 25.0 |
| 23 | arena (10) | `.gotolocation DebugArea 320 -10.81 -725` | 13600..13613 | 34.0 |
| 24 | stationary | `.gotolocation DebugArea 185 -6.21 -815` | 14346 | 25.0 |
| 25 | mechanical | `.gotolocation DebugArea 230 -5.29 -820` | 14347 | 25.0 |
| 26 | large creature (removed, D-NM12) | `.gotolocation DebugArea 295 -4.54 -820` | 14321 (removed) | 25.0 |
| 27 | mechanical | `.gotolocation DebugArea 395 -2.81 -860` | 14364 | 25.0 |
| 28 | yard hostiles (3) | `.gotolocation DebugArea 415 -6.67 -775` | 13210, 13211, 13212 | 27.0 |
| 29 | large creature | `.gotolocation DebugArea 515 12.38 -710` | 14320 | 25.0 |
| 30 | respawn test (6) | `.gotolocation DebugArea 455 14.77 -935` | 13630..13641 | 19.4 |

## Reach between stations

The plan keeps hostile zones apart. The guards in
`service::tests::npc_ai::debug_area::reach` read every world-1300 row of every
seed file, so another packet's NPCs take part as soon as they are seeded:

- `no_station_reaches_another`: for every pair of NPCs in different stations
  (at least one of them DA-03's) where one is hostile to players, a player
  inside one's aggro radius is outside the other's, and neither is inside the
  other's assist radius. Patrol routes and wander discs count at their nearest
  point. The pinned Jaffa and the pen are separate stations.
- `no_da03_hostile_reaches_a_respawner`: a player arriving at a world-1300
  respawner is outside every DA-03 hostile's aggro radius with 25 u to spare.
- `no_npc_fighter_reaches_a_da03_target`: no NPC that looks for NPC targets
  (DA-04's faction 3, 27 and 29 squads, for example) has a DA-03 NPC it would
  attack within twice its aggro radius (the scan's consider radius), and the
  reverse.

## Tests

- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/` runs on the real
  `ihpet_crater_light.nav` and `.occ`, the world-1300 cover seed, and every
  world-1300 row of the seed files. It needs no database.
  - `arena.rs`: every arena row engages only the opposing squad when watched,
    and nothing while nobody watches. A player on the shelf between the
    squads is fought by the NID squad only.
  - `arena_pull_map.rs` (DA-F2): a lone player stepped over a 2 m navmesh
    grid around the shelf, at four heights, is engaged by a NID guard only
    inside the fight-1 strip, never in the fight-2 room, on the terrain above,
    on the slope below or on the east approach.
  - `arena.rs` also pins fight 2 at 39 m or more from every NID guard, and its
    spectator spots include both sides of fight 2.
  - `arena.rs` (DA-F2) checks that every arena row stands on occluder terrain
    within 0.5 m, so a row moved back onto the pit's water plane fails, and
    that the navmesh routes from the Z1 arrival and the east approach onto the
    shelf.
  - `cover.rs`: rifleman 3 spawns holding its marker and the others in the
    open, its marker is beyond the other riflemen's cover search, and it
    engages a tester in the hall from the slot. Rifleman 2 sees its doorway
    but not through the x 151 wall. Riflemen 1 and 2, with rifleman 3 dead,
    walk to a slot facing the tester, take Cover Stance and never take rifleman
    3's marker.
  - `death_respawn.rs`: every DA-04 spawn stands on the navmesh. A player on
    respawner 130 or 131 is never pulled by any world-1300 NPC, from its spawn,
    its patrol points or its wander circle. A tester killed on 131 by the
    chasing squad and respawned at once is not taken again over 40 s of AI
    ticks. The lethal squad engages together, and the respawn targets wait.
  - `live_db.rs` checks the same rows through the loaders: zones, the faction
    pairs against the reaction table, the cover in reach, and the respawn
    timers, and each template's aggro radius. It also runs two fights with the
    seeded abilities: the squad kills a fresh character within 13 AI ticks (it takes 9 with effect 5310),
    and the spectator pair's kill rolls no loot.
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/` (NC-03)
  pins the Z12 rows: the five tags on templates 24, 4, 76, 1380 and 1381 with a
  20 s respawn and no aggression override, the pens 35 m or more apart, each
  template's abilities today, and (live DB) that the loaders return the five
  rows with the Jaffa clones on faction 10. The sibling files (nid, jaffa, scavdog, pru, melee_preference, placeholder_policy) hold the per-reference tests.
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/` (NX-03)
  pins the Z13 row: the Titan tag on template 79 with a 30 s respawn and no
  aggression override, 120 m or more from everything, its ability set (3500-3503),
  that the Horden spawns 14321 and 13310 stay removed (D-NM12), and (live DB) that the loader returns
  the one row. The siblings titan_kit, titan_presentation, titan_set, horden (spawns template 72 directly) and v1_regression
  hold the per-kit tests; stance and tasker are pointers to the Titan fight in titan.rs.
  titan (NX-16) runs the live Titan fight: its own kit, melee against ranged by
  distance, the tasker held until half health, sequence 3030.
- `crates/cell/src/cell/service/tests/npc_ai/debug_area/` (DA-03) runs on the
  same files and reads every world-1300 row of every seed file, DA-04's
  included. It needs no database.
  - `placement.rs`: every DA-03 spawn stands on the navmesh (within 0.6 m; the
    wanderer 1.0 m) and on the occluder terrain; the patrol legs, the wander
    disc and the leash kite route are walkable; the assist trio sees itself.
  - `isolation.rs`: walking the gallery pulls nothing and shooting a gallery NPC
    rallies none; the pen engages only a player who walks up; the friendly and
    neutral rows never fight; the assist trio rallies exactly one neighbour;
    shooting a pinned Jaffa wakes only that Jaffa.
  - `reach.rs`: the reach guards described under
    [Reach between stations](#reach-between-stations).
  - `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_npcs.rs`
    checks the DA-03 rows through the loaders: zones, the stations' behaviour
    columns, gallery coverage of every template hostile to players, and the
    point-set sequences.

## Live-client risks

DA-06 checked these on 2026-10-05; each outcome is in the [ledger](../analysis/debug-area/README.md#da-06-results), and what is still open is in its [follow-ups](../analysis/debug-area/README.md#open-follow-ups).

- The pit "floor" is a water collision plane (`WaterCollisionPrefab_Square`,
  y -33.28; the terrain is 10-25 m below it), found by DA-08. The navmesh lies
  on that plane, but a player sinks to the lakebed (DA-06: y -52). DA-F2 moved
  the arena squads off it to the east shelf, and DA-F1 moved the arena ring
  pad (region 39) there too. Only the Pit overlook pad (region 38) and the
  pit's west ledge look down on the water now.
- The east shelf is a ruin floor, and its walls are checked only in the
  occluder. Check in the client that fight 1's two lines see each other and
  that the walk on from the east gap is open.
- NPC heights on the Z9 terrain: the rows are grounded onto the navmesh, which
  is up to 2 m off the rendered terrain there.
- Whether the client draws NPC-sourced hits on a non-player target
  (`CP19` in the [unified UAT guide](../guides/unified-uat.md#castle-population)).
- Whether the client crouches an NPC standing at a cover marker; there is no
  server-to-client pose message.
- The Lucia Green and Yellow monikers and the female Yellow body have not been
  seen in this map.
- DA-03: the patroller walks navmesh heights, which float up to about 2.6 m
  above the terrain on the slope between z -690 and -650.
- DA-03: 69 gallery NPCs have no ability set and idle (NC-30; NC-13 moved the ScavDog to set 6; NX-17 gave Horden set 361 (its spawns are removed, D-NM12); NX-13 gave the Titan, Ancient Drone and BattleWalker sets 360, 374 and 375; NC-50b: template 92 Hyena Jaffa carries only WP_HandToHand_1A, a melee weapon, so it idles too), so they play no attack
  animation; 62 have blank nameplates.
- DA-03: how the client colours a passive (NEUTRAL-override) faction-10 NPC has
  not been seen on this map. The largest gallery bodies may overlap at 8 m.
- DA-10: the Visual NPC Lineup's groups are within the 150 m AoI of the Z1
  arrival, the services plaza, the summit and the dummies range, so a group
  that is on is created in every client that arrives in the compound. A
  group costs the client up to about 1.3 GB of address space, and two
  groups held at once (a quick switch) came within 160 MB of the 32-bit
  client's 4 GB ceiling: see
  [Arrival load and client memory](#arrival-load-and-client-memory).
  `HM_BodySet` and the Drone Tank draw as placeholders, and the Straegis
  Titan (35 m tall) clips the ruin walls around its court.

## DA-03 spawn tables

### Faction yard and AI behaviour slope

| Spawn | Template | Tag | Name shown | Faction | Position (x, y, z) |
|---:|---:|---|---|---|---|
| 13200 | 1330 | `DebugArea_Yard_Friendly_1` | Airman | 1 World Object | (396.0, -7.97, -806.0) |
| 13201 | 1330 | `DebugArea_Yard_Friendly_2` | Airman | 1 World Object | (396.0, -8.27, -802.0) |
| 13202 | 1331 | `DebugArea_Yard_Friendly_3` | Op-CORE Soldier | 9 Friendly_Ambient | (396.0, -8.16, -798.0) |
| 13203 | 1331 | `DebugArea_Yard_Friendly_4` | Op-CORE Soldier | 9 Friendly_Ambient | (396.0, -7.92, -794.0) |
| 13204 | 1332 | `DebugArea_Yard_Neutral_1` | Sewer Falls Resident | 7 Neutral_Ambient | (412.0, -5.16, -806.0) |
| 13205 | 1332 | `DebugArea_Yard_Neutral_2` | Sewer Falls Resident | 7 Neutral_Ambient | (412.0, -5.44, -802.0) |
| 13206 | 1333 | `DebugArea_Yard_NeutralPinned_1` | Jaffa Non Combatant | 10 Straegis | (412.0, -5.66, -798.0) |
| 13207 | 1333 | `DebugArea_Yard_NeutralPinned_2` | Jaffa Non Combatant | 10 Straegis | (412.0, -6.00, -794.0) |
| 13210 | 35 | `DebugArea_Yard_Hostile_1` | Ba'al's Jaffa | 10 Straegis | (436.0, -1.61, -800.0) |
| 13211 | 24 | `DebugArea_Yard_Hostile_2` | NID Guard | 10 Straegis | (440.0, -1.11, -796.0) |
| 13212 | 78 | `DebugArea_Yard_Hostile_3` | Straegis Fighter | 10 Straegis | (436.0, -1.86, -792.0) |
| 13240 | 1340 | `DebugArea_Slope_Patrol` | Jaffa Foot Soldier | 10 Straegis | (28.0, 12.39, -760.0) |
| 13241 | 1341 | `DebugArea_Slope_Wander` | Lucian Scavenger | 10 Straegis | (74.0, -0.25, -746.0) |
| 13242 | 1342 | `DebugArea_Slope_Leash` | Svarog Jaffa | 10 Straegis | (60.0, 5.08, -680.0) |
| 13243 | 1343 | `DebugArea_Slope_Assist_A` | Beleth Jaffa | 10 Straegis | (116.0, -7.19, -696.0) |
| 13244 | 1343 | `DebugArea_Slope_Assist_B` | Beleth Jaffa | 10 Straegis | (116.0, -7.19, -690.0) |
| 13245 | 1343 | `DebugArea_Slope_Assist_C` | Beleth Jaffa | 10 Straegis | (116.0, -7.19, -710.0) |

### Enemy gallery

#### Machines and drones

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13300 | 4 | Prisoner retrieval unit | (none) | 1 | 2 (PRU) | (55, -592) |
| 13301 | 145 | Prisoner retrieval unit - Castle | Prisoner Retrieval Unit | 1 | 2 (PRU) | (59, -592) |
| 13302 | 81 | Ancient Drone | Agnos Drone | 1 | 374 | (63, -592) |
| 13303 | 70 | BattleWalker | (none) | 1 | 375 | (69, -592) |

#### Straegis

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13304 | 77 | Straegis Beacon | Straegis Beacon | 1 | No attack (NM-D27a, D-NM40; set 386 unassigned); does not move; neutral by aggression_override 3 | (79, -592) |
| 13305 | 78 | Straegis Fighter | Straegis Fighter | 1 | 385 (Energy Shock 221, RECONSTRUCTED; neutral by aggression_override 3) | (83, -592) |
| 13306 | 79 | Straegis Titan | Straegis Titan | 1 | 360 (Titan kit 3500-3503, RECONSTRUCTED; neutral by aggression_override) | (89, -592) |

#### Creatures

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13307 | 74 | AMBRat | Rat | 1 | 380 (Bite 983, RECONSTRUCTED; neutral by aggression_override 3) | (99, -592) |
| 13308 | 76 | ScavDog | (none) | 1 | 6 (Mob Strike) | (103, -592) |
| 13309 | 73 | Lenny | Lenny | 1 | 383 (Mob Strike 1433, RECONSTRUCTED; neutral by aggression_override 3) | (107, -592) |
| 13310 | 72 | Horden | (none) | 1 | removed (D-NM12, NM-D14) | - |
| 13311 | 75 | Rhinolion | (none) | 1 | 382 (Mob Strike 1433, RECONSTRUCTED; neutral by aggression_override 3) | (121, -592) |
| 13312 | 71 | Carnosaur | Carnosaur | 1 | 381 (Bite 983, RECONSTRUCTED; neutral by aggression_override 3) | (129, -592) |
| 13313 | 80 | Twilla Tree | Twilla Vines | 1 | 384 (Mob Strike 1433 + Drone Ranged 1216, RECONSTRUCTED; neutral by aggression_override 3) | (137, -592) |

#### Humans: NID and SGC

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13314 | 15 | Cellblock Guard | Cellblock Guard | 1 | 1 (NID pistol) | (147, -592) |
| 13315 | 24 | NID Guard | NID Guard | 1 | 3 (NID SMG) | (151, -592) |
| 13316 | 146 | NID Guard - Castle outside | NID Guard | 1 | 3 (NID SMG) | (155, -592) |
| 13317 | 148 | NID Guard - Castle inside | NID Guard | 1 | 3 (NID SMG) | (159, -592) |
| 13318 | 169 | Castle_Romney | NID Interrogator Romney | 1 | 3 (NID SMG) | (163, -592) |
| 13319 | 170 | Castle_Muelbach | Warden Muelbach | 1 | 3 (NID SMG) | (171, -592) |
| 13320 | 171 | Castle_BravoOfficer | NID Officer | 1 | 3 (NID SMG) | (55, -612) |
| 13321 | 181 | NID Guard - Castle inside L2 | NID Guard | 2 | 3 (NID SMG) | (59, -612) |
| 13322 | 184 | NID Guard - Castle outside L2 | Exterior NID Guard | 2 | 3 (NID SMG) | (63, -612) |
| 13323 | 182 | NID Guard - Castle inside L3 | NID Guard | 3 | 3 (NID SMG) | (67, -612) |
| 13324 | 185 | NID Guard - Castle outside L3 | Exterior NID Guard | 3 | 3 (NID SMG) | (71, -612) |
| 13325 | 183 | NID Guard - Castle inside L4 | NID Guard | 4 | 3 (NID SMG) | (75, -612) |
| 13326 | 186 | NID Guard - Castle outside L4 | Exterior NID Guard | 4 | 3 (NID SMG) | (79, -612) |
| 13327 | 223 | Dawson (hostile) | Dawson | 11 | 3 (NID SMG) | (83, -612) |
| 13328 | 218 | NID Operative | NID Operative | 31 | 3 (NID SMG) | (91, -612) |
| 13329 | 222 | Lance Corporal Grogan (hostile) | Lance Corporal Grogan | 36 | 3 (NID SMG) | (95, -612) |

#### Humans: Lucian

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13330 | 151 | Lucian - Blue Faction Scientist | Blue Faction Scientist | 1 | none (idles, warns) | (103, -612) |
| 13331 | 152 | Lucian - Slum Dweller | Lucian Slum Dweller | 1 | none (idles, warns) | (107, -612) |

#### Goa'uld

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13332 | 211 | Ashrak Assassin | Ashrak Assassin | 43 | 5 (Goa'uld) | (115, -612) |

#### Jaffa elites

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13333 | 200 | Mala'c | Mala'c | 15 | 4 (Jaffa staff) | (123, -612) |
| 13334 | 203 | Ra's Jaffa Infiltrator | Ra's Jaffa | 24 | 4 (Jaffa staff) | (127, -612) |
| 13335 | 202 | Bra'hin | Bra'hin | 25 | 4 (Jaffa staff) | (131, -612) |
| 13336 | 208 | Free Jaffa Attacker | Free Jaffa Warrior | 38 | 4 (Jaffa staff) | (135, -612) |
| 13337 | 221 | Petbe (hostile) | Petbe | 42 | 4 (Jaffa staff) | (139, -612) |

#### Jaffa, male

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13338 | 34 | SGC Jaffa | Jaffa | 1 | none (idles, warns) | (147, -612) |
| 13339 | 35 | SGC Ba'al Jaffa | Ba'al's Jaffa | 1 | none (idles, warns) | (151, -612) |
| 13340 | 82 | Bull Jaffa | (none) | 1 | none (idles, warns) | (155, -612) |
| 13341 | 83 | Asian Jaffa | (none) | 1 | none (idles, warns) | (159, -612) |
| 13342 | 84 | Cat Jaffa | (none) | 1 | none (idles, warns) | (163, -612) |
| 13343 | 85 | Cobra Jaffa | (none) | 1 | none (idles, warns) | (167, -612) |
| 13344 | 86 | Croc Jaffa | (none) | 1 | none (idles, warns) | (171, -612) |
| 13345 | 87 | Demon Jaffa | (none) | 1 | none (idles, warns) | (305, -592) |
| 13346 | 88 | Dragon Jaffa | (none) | 1 | none (idles, warns) | (309, -592) |
| 13347 | 89 | Eagle Jaffa | (none) | 1 | none (idles, warns) | (313, -592) |
| 13348 | 90 | Falcon Jaffa | (none) | 1 | none (idles, warns) | (317, -592) |
| 13349 | 91 | Horse Jaffa | (none) | 1 | none (idles, warns) | (321, -592) |
| 13350 | 92 | Hyena Jaffa | (none) | 1 | none (idles, warns) | (329, -592) |
| 13351 | 93 | Jackal Jaffa | (none) | 1 | none (idles, warns) | (333, -592) |
| 13352 | 94 | Mayan Jaffa | (none) | 1 | none (idles, warns) | (357, -592) |
| 13353 | 95 | Morrigan Jaffa | (none) | 1 | none (idles, warns) | (361, -592) |
| 13354 | 96 | Naga Jaffa | (none) | 1 | none (idles, warns) | (365, -592) |
| 13355 | 97 | Praxis Jaffa | (none) | 1 | none (idles, warns) | (369, -592) |
| 13356 | 98 | Praxis Jaffa 2 | (none) | 1 | none (idles, warns) | (373, -592) |
| 13357 | 99 | Ra Jaffa | (none) | 1 | none (idles, warns) | (381, -592) |
| 13358 | 100 | Standard Jaffa | (none) | 1 | none (idles, warns) | (385, -592) |
| 13359 | 101 | Savarog Jaffa | (none) | 1 | none (idles, warns) | (389, -592) |
| 13360 | 102 | Tiki Jaffa | (none) | 1 | none (idles, warns) | (393, -592) |
| 13361 | 111 | Viking Jaffa | (none) | 1 | none (idles, warns) | (397, -592) |
| 13362 | 142 | Ra Jaffa 2 | (none) | 1 | none (idles, warns) | (401, -592) |
| 13363 | 143 | Ra's Officer | Ra's Officer | 1 | none (idles, warns) | (405, -592) |
| 13364 | 144 | Ra's Jaffa | Ra's Jaffa | 1 | none (idles, warns) | (409, -592) |

#### Jaffa, male, Unas armour

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13365 | 105 | Unas_1 | (none) | 1 | none (idles, warns) | (417, -592) |
| 13366 | 106 | Unas_2 | (none) | 1 | none (idles, warns) | (421, -592) |
| 13367 | 107 | Unas_3 | (none) | 1 | none (idles, warns) | (425, -592) |
| 13368 | 108 | Unas_4 | (none) | 1 | none (idles, warns) | (429, -592) |
| 13369 | 109 | Unas_5 | (none) | 1 | none (idles, warns) | (433, -592) |
| 13370 | 110 | Unas_6 | (none) | 1 | none (idles, warns) | (437, -592) |

#### Jaffa, female

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13371 | 112 | Asian Jaffa Female | (none) | 1 | none (idles, warns) | (445, -592) |
| 13372 | 113 | Bull Jaffa Female | (none) | 1 | none (idles, warns) | (449, -592) |
| 13373 | 114 | Cat Jaffa Female | (none) | 1 | none (idles, warns) | (453, -592) |
| 13374 | 115 | Cobra Jaffa Female | (none) | 1 | none (idles, warns) | (457, -592) |
| 13375 | 116 | Croc Jaffa Female | (none) | 1 | none (idles, warns) | (461, -592) |
| 13376 | 117 | Demon Jaffa Female | (none) | 1 | none (idles, warns) | (465, -592) |
| 13377 | 118 | Dragon Jaffa Female | (none) | 1 | none (idles, warns) | (305, -612) |
| 13378 | 119 | Eagle Jaffa Female | (none) | 1 | none (idles, warns) | (309, -612) |
| 13379 | 120 | Falcon Jaffa Female | (none) | 1 | none (idles, warns) | (313, -612) |
| 13380 | 121 | Horse Jaffa Female | (none) | 1 | none (idles, warns) | (317, -612) |
| 13381 | 122 | Hyena Jaffa Female | (none) | 1 | none (idles, warns) | (321, -612) |
| 13382 | 123 | Jackal Jaffa Female | (none) | 1 | none (idles, warns) | (325, -612) |
| 13383 | 124 | Mayan Jaffa Female | (none) | 1 | none (idles, warns) | (329, -612) |
| 13384 | 125 | Morrigan Jaffa Female | (none) | 1 | none (idles, warns) | (333, -612) |
| 13385 | 126 | Naga Jaffa Female | (none) | 1 | none (idles, warns) | (337, -612) |
| 13386 | 127 | Praxis Jaffa 2 Female | (none) | 1 | none (idles, warns) | (341, -612) |
| 13387 | 128 | Praxis Jaffa 1 Female | (none) | 1 | none (idles, warns) | (345, -612) |
| 13388 | 129 | Standard Jaffa Female | (none) | 1 | none (idles, warns) | (349, -612) |
| 13389 | 130 | Svarog Jaffa Female | (none) | 1 | none (idles, warns) | (353, -612) |
| 13390 | 131 | Tiki Jaffa Female | (none) | 1 | none (idles, warns) | (357, -612) |
| 13391 | 138 | Viking Jaffa Female | (none) | 1 | none (idles, warns) | (361, -612) |
| 13392 | 139 | Clothed Jaffa Female 1 | (none) | 1 | none (idles, warns) | (365, -612) |

#### Jaffa, female, Unas armour

| Spawn | Template | Template name | Name shown | Level | Ability set | Position (x, z) |
|---:|---:|---|---|---:|---|---|
| 13393 | 132 | Unas 1 Female | (none) | 1 | none (idles, warns) | (373, -612) |
| 13394 | 133 | Unas 2 Female | (none) | 1 | none (idles, warns) | (377, -612) |
| 13395 | 134 | Unas 3 Female | (none) | 1 | none (idles, warns) | (381, -612) |
| 13396 | 135 | Unas 4 Female | (none) | 1 | none (idles, warns) | (385, -612) |
| 13397 | 136 | Unas 5 Female | (none) | 1 | none (idles, warns) | (389, -612) |
| 13398 | 137 | Unas 6 Female | (none) | 1 | none (idles, warns) | (393, -612) |

## Services plaza and dummies

Packet DA-02. Zone Z2, the services plaza, holds a copy of every hub service,
an ability granter, an ability reset NPC and a munitions vendor. Zone Z3, the
dummies range just north of it, holds five training dummies that never fight
back (D-DA7).

Right-clicking an NPC you can see from more than 5 m away prints "You are
too far away from <name>. Move closer to interact." in chat (DA-F5); a Banker
and an organization registrar print their own lines. The server logs it as
`event = "interaction.out_of_range"` with the distance. Two limits: the line
goes out only for an NPC in your view (in your AoI witness set or AoI radius),
so a crafted `interact` on a far NPC id cannot read its name; and at most one
line per 1.5 s, so clicking while you walk up does not fill chat. A dropped
line logs `interaction.out_of_range_unseen` or
`interaction.out_of_range_throttled` at DEBUG.

### Where it is

The plaza is centred on (252.0, 7.0, -923.0), in the courtyard of the crater
floor's south compound, about 39 units north of the Z1 arrival point. Its
centre is clear for 12 units. Twenty-one NPCs stand on a ring of radius 10.5
round it, about 2.9 units apart, each facing the centre. The ring has two
30-degree gaps: one to the south, which is where you walk in from the
arrival, and one to the north, towards the dummies.

- The east arc (x above 252), south to north: ability granter, ability reset,
  trainer, pet trainer, vendor, munitions vendor, loot crate, Livewire
  terminal, dialog NPC, mail clerk, Black Market auctioneer.
- The west arc, south to north: Storage Officer, Team Banker, Command Banker,
  Team registrar, Command registrar, crafting supplies vendor, then the four
  crafting stations. Every station is within 5 units of the next, so one spot
  reaches them all.

The dummies stand on one line at z -872, from x 240 to x 264, 6 units apart,
facing south towards the plaza.

| Spawn | Template | Tag | Name shown | Position (x, y, z) | Heading |
|---:|---:|---|---|---|---:|
| 13020 | 1300 | `DebugArea_AbilityGranter` | Train Testing Abilities | (254.72, 7.10, -933.14) | -0.2618 |
| 13021 | 1301 | `DebugArea_AbilityReset` | Jay Test Abilities | (257.25, 6.99, -932.09) | -0.5236 |
| 13002 | 301 | `DebugArea_Trainer` | Archetype Skills Trainer | (259.42, 6.99, -930.42) | -0.7854 |
| 13007 | 360 | `DebugArea_PetTrainer` | Goa'uld Advanced Skills | (261.09, 6.99, -928.25) | -1.0472 |
| 13001 | 300 | `DebugArea_Vendor` | Basic Equipment Quartermaster | (262.14, 6.99, -925.72) | -1.3090 |
| 13006 | 1302 | `DebugArea_MunitionsVendor` | Consumables | (262.50, 6.99, -923.00) | -1.5708 |
| 13005 | 304 | `DebugArea_LootCrate` | Crate | (262.14, 6.99, -920.28) | -1.8326 |
| 13004 | 303 | `DebugArea_LivewireTerminal` | Terminal | (261.09, 6.99, -917.75) | -2.0944 |
| 13003 | 302 | `DebugArea_DialogNpc` | Airman Lance | (259.42, 6.99, -915.58) | -2.3562 |
| 13011 | 390 | `DebugArea_MailClerk` | Sgt. Harriman | (257.25, 6.99, -913.91) | -2.6180 |
| 13012 | 305 | `DebugArea_Auctioneer` | Machra | (254.72, 6.99, -912.86) | -2.8798 |
| 13008 | 370 | `DebugArea_Banker` | Storage Officer | (249.28, 7.06, -933.14) | 0.2618 |
| 13009 | 371 | `DebugArea_TeamBanker` | Storage Officer | (246.49, 6.99, -931.94) | 0.5527 |
| 13010 | 372 | `DebugArea_CommandBanker` | Storage Officer | (244.16, 6.99, -929.98) | 0.8436 |
| 13013 | 330 | `DebugArea_TeamRegistrar` | Organization Registrar | (242.48, 6.99, -927.44) | 1.1345 |
| 13014 | 331 | `DebugArea_CommandRegistrar` | Organization Registrar | (241.61, 6.99, -924.52) | 1.4254 |
| 13019 | 314 | `DebugArea_CraftSupplies` | Common Materials Components | (241.61, 6.99, -921.48) | 1.7162 |
| 13015 | 310 | `DebugArea_Station_BioMedical` | BioMedical Crafting Station | (242.48, 6.99, -918.56) | 2.0071 |
| 13016 | 311 | `DebugArea_Station_Electronics` | Electronics Crafting Station | (244.16, 6.99, -916.02) | 2.2980 |
| 13017 | 312 | `DebugArea_Station_PowerSystems` | Power Systems Crafting Station | (246.49, 6.99, -914.06) | 2.5889 |
| 13018 | 313 | `DebugArea_Station_Materials` | Materials Crafting Station | (249.28, 6.99, -912.86) | 2.8798 |
| 13100 | 1310 | `DebugArea_Dummy_L1` | Jaffa (level 1) | (240.00, 7.08, -872.00) | 3.1416 |
| 13101 | 1311 | `DebugArea_Dummy_L10` | Jaffa (level 10) | (246.00, 6.59, -872.00) | 3.1416 |
| 13102 | 1312 | `DebugArea_Dummy_L25` | Jaffa (level 25) | (252.00, 6.59, -872.00) | 3.1416 |
| 13103 | 1313 | `DebugArea_Dummy_L50` | Jaffa (level 50) | (258.00, 6.70, -872.00) | 3.1416 |
| 13104 | 1314 | `DebugArea_Dummy_Friendly` | Injured SGC Guard | (234.00, 6.82, -872.00) | 3.1416 |

Every spawn is `is_stationary`: none walks, and none is checked for being off
the navmesh. The tags start `DebugArea_`, never `DebugHub_` (D-DA6), because
the hub's tests count that prefix.

Heights are the navmesh floor under each point, read with `nav_inspect`
against `data/spaces/ihpet_crater_light.nav`. The whole plaza is one open
walkable region at 6.99 to 7.10, and the campaign survey found the plaza
interior agrees with the occluder terrain to about 1 unit.

> **Placement is unchecked in the client.** No client has loaded world 1300
> yet. Packet DA-06 checks in the lab that each NPC stands on the floor and
> that the ring is clear of the courtyard's walls and props.

The names are monikers the client PAK ships; a new `texts.sql` id cannot
render. No shipped moniker names an ability granter, so the granter and the
reset NPC use the original developers' own test trainers, "Train Testing
Abilities" (21666) and "Jay Test Abilities" (22555). The granter wears
General Hammond's look and the reset NPC Sam Carter's, so neither is mistaken
for the trainer beside them.

### Minigame terminals

Six wall terminals in a row 20 m north of the plaza's centre (z -903,
beyond the ring's north gap, facing south) start each minigame the
minigames campaign ported, plus the Hack shell. A click fires the
terminal's `interact_tag` chain, which starts the game at difficulty 1.
A win speaks "Minigame round trip complete: the server recorded your
win." in chat (chain 24056), a loss or the shell's 60 s timeout the
matching loss line (chain 24057). The terminals belong to no mission;
the cursor bit is INT_MinigameLivewire (256) on every one, because that
is the only minigame bit whose click path is confirmed.

| Spawn | Position (x, y, z) | Template | Tag | Game | Launcher chain |
|---|---|---|---|---|---|
| 14100 | (234.0, 6.66, -903.0) | 1600 | `DebugArea_Minigame_CrystalGame` | CrystalGame | 24050 |
| 14101 | (239.0, 6.73, -903.0) | 1601 | `DebugArea_Minigame_Alignment` | Alignment | 24051 |
| 14102 | (244.0, 6.78, -903.0) | 1602 | `DebugArea_Minigame_GoauldCrystals` | GoauldCrystals | 24052 |
| 14103 | (257.0, 6.86, -903.0) | 1603 | `DebugArea_Minigame_ConverseBasicHumanoid` | ConverseBasicHumanoid | 24053 |
| 14104 | (262.0, 6.90, -903.0) | 1604 | `DebugArea_Minigame_Livewire` | Livewire | 24054 |
| 14105 | (267.0, 6.82, -903.0) | 1605 | `DebugArea_Minigame_Hack` | Hack (shell) | 24055 |

> **Placement is unchecked in the client.** The row was probed on
> `ihpet_crater_light.nav` (every terminal on the courtyard floor north
> of the plaza ring, x 252 left free as the walkway to the dummies), not
> walked in the client. The `display_name` labels are also unverified on
> a `being`-class object. No client has run a terminal either: the
> launch, each game's window, the win and loss lines in chat and the Hack
> shell's timeout are covered by the MG-74a seed and chain-replay tests
> only; the lab recipes check all of it.

### Services copied from the hub

Fifteen plaza NPCs spawn the hub's own templates, so each behaves exactly as
its hub twin; the [hub page](debug-hub.md#what-each-npc-tests) describes what
each one tests. The differences:

- **Dialog NPC (template 302).** The hub's dialogs 60100 and 60101 are
  served again since 2026-10-22 (D-LN3), so the hub's dialog NPC shows them.
  The plaza's copy shows dialog 5738, which the
  client ships: two screens (Next pages through them) and one Generic button.
  No mission, dialog set or other chain uses 5738. Its text is a mission line
  out of context; the dialog UI is what is being tested. The button sends
  `dialogButtonChoice(5738, 198)`, and chain 13003 says "Dialog round trip
  complete" in chat as Airman Lance. Closing with X sends nothing.
- **Gate Mail Clerk (template 390).** The hub clerk mails from its dialog 60104
  (served again since 2026-10-22, D-LN3). The plaza's clerk mails on the click
  itself (chain 13007): the same mail, 5 Health Slappack TC1 and 50
  naquadah, and the same limit of one per character every 10 minutes. The
  limit is kept separately from the hub clerk's.
- **Black Market auctioneer (template 305).** Chain 13008 opens the Black
  Market for the plaza's own tag; the hub's chain 5030 binds the hub's tag.
  Both NPCs are the same seeded auctioneer.
- **Livewire terminal and loot crate (templates 303 and 304).** Chains 13004
  and 13005 (Livewire and its victory line) and 13006 (loot table 3), the
  hub's chains for the plaza's tags.
- **Vendor, trainer, pet trainer, Bankers, registrars, crafting stations and
  supplies.** These need no chain; they answer through the built-in
  interaction paths, as in the hub.

### Ability granter (template 1300)

Right-click the granter. If you are a GM, you get every ability of your
archetype's tree that you do not know, all three branches and the capstones,
and every running cooldown is cleared. The result is the same as typing
`/gmgiveallabilities`.

1. A chat line says how many abilities are on their way and how many
   cooldowns were cleared, for example "Ability granter: granting 41
   abilities of your Commando tree (all branches and capstones); 2
   cooldown(s) cleared."
2. The base saves them to the character (`sgw_player.abilities`, not a
   trainer purchase: no training points move, and a respec keeps them).
3. The Abilities window refreshes (`onKnownAbilitiesUpdate`), and a second
   line confirms: "Ability granter: granted 41 abilities from your tree
   (saved; no points spent)". The base logs the grant with
   `source = npc_granter`, so it is never mistaken for a typed
   `/gmgiveallabilities` (`source = command`).

A second click on the same NPC within a second is ignored: each click
is a locked database write, and the first one already answered.

If you already know the whole tree, the cooldowns are still cleared and a
line says so. The action bar is not filled: the server cannot write it.
Drag the abilities from the Abilities window.

A player who is not a GM gets "Only a GM can use this. Your abilities and
cooldowns are unchanged." and nothing else happens. The check is the
account's access level, the same one the native GM commands use.

How it works: the click fires chain 13000, whose content action
`gm_ability_bulk` (change `grant_all`) does the GM check, clears the
cooldowns and sends the base the same message `/gmgiveallabilities` sends.
See [content-engine-vocabulary.md](content-engine-vocabulary.md). The
template carries `INT_Trainer` (128) for the trainer cursor and no trainer
list, so the trainer window never claims the click. Each click writes one
`event = "ability_granter"` row on target `content` with the player and
every granted ability id and name.

### Ability reset (template 1301)

Right-click the reset NPC to go back to your archetype's character-creation
starter abilities, with the tree points you spent refunded and every cooldown
cleared, as `/gmresetabilities` does. It removes trained abilities and GM
grants (the granter's included), but keeps every ability play granted with a
recorded provenance (tutorial, racial core, class signature, mission; the
`grant_ability` content action, Class Start v6 CS-01a). It is the clean slate
a repeatable ability UAT starts from. GM only, like the granter. Chain 13001,
action `gm_ability_bulk` with change `reset`.

### Munitions vendor (template 1302)

Right-click to open a store that sells (buy list 1300):

| Rows | Items |
|---|---|
| 13001-13005 | 100 rounds of each bullet special ammo: Armor Piercing, Hollow Point, Incendiary, EMP, Explosive (items 9000-9004) |
| 13006-13015 | 100 of each dart special ammo: Poison, Disease, Tranquilizer, EMP, Radioactive, Stim, Coagulant, Nanite, Antidote, Adrenaline (9005-9014) |
| 13016 | 5 Health Slappack TC1 (2893) |
| 13017-13019 | One SI 3 9mm Pistol (55) for 300 naquadah, SGHC 6 SMG (21) for 1000 and CO2 Pistol Dartgun (3584) for 1 |

Everything else costs 1 naquadah. The pistol and the SMG cost what sell
list 2 pays for them, so nothing here can be bought and sold back at a
profit; `live_db_vendor_arbitrage` holds every buy list in the seed to that
rule. Sell, repair and recharge use list 2, as the hub vendor does. A purchase
lands in the main bag. The special ammo is drawn by a reload once
`ammo.finite_special` is on (#1026). Deployables are abilities, not items:
get them from the ability granter. The name is the client's "Consumables"
vendor moniker (27264).

### Training dummies (templates 1310-1314)

Five dummies that never fight back, however much you shoot them (D-DA7).
Right-click a hostile one to attack it, or target it and use any ability.

| Template | Level | Faction | Health | Use |
|---:|---:|---|---|---|
| 1310 | 1 | 10 (hostile) | 1,000,000 | Damage against a level-1 target |
| 1311 | 10 | 10 (hostile) | 1,000,000 | Damage against a level-10 target |
| 1312 | 25 | 10 (hostile) | 1,000,000 | Damage against a level-25 target |
| 1313 | 50 | 10 (hostile) | 1,000,000 | Damage against a level-50 target |
| 1314 | 10 | 9 (Friendly_Ambient) | 500,000 of 1,000,000 | Heals and buffs |

- **They never attack, chase or leash.** The templates carry
  `training_dummy = true`. At spawn that puts on the same "never fights back"
  mark the GM `.dummy` command places, which keeps the NPC out of the AI tick
  entirely. A plain hostile NPC set to NEUTRAL still fires back once shot,
  which is why D-DA7 asked for the mark.
- **They do not die in a test run.** 1,000,000 Health. If one is killed
  anyway, it respawns 30 seconds later, and the kill pays no XP.
- **Combat ends on its own.** Ten seconds after the last hit on a dummy,
  everyone who hit it leaves combat with it (regeneration and the
  out-of-combat holster come back). A dummy has no leash to do that.
- **The friendly dummy takes heals.** It starts at half Health, so a heal has
  room to land and shows its size; nothing but a heal changes its Health.
  Target it and cast a heal: the heal lands on it instead of falling back to
  you. Players cannot attack it, and no NPC targets it.
- **The friendly dummy stands at the west end of the line**, 6 m past the
  level-1 dummy, on open floor. It first stood at the east end (264), where a
  wall footprint between x 259.4 and 261 kept a healer more than 5 m away,
  out of Health Heal's range (DA-F7). The cell-world test
  `the_friendly_dummy_is_reachable_and_visible_from_the_dummy_line` walks the
  line to it on the navmesh and checks a healer 4 m out can see it.
- **Heal feedback.** Health Heal (1646) and Recuperation (1218) show the
  client's Medkit icon, the art the client gives its health-restore items
  (Health Slappack, Plasma Burn Treatment Kit); the shipped entries had
  `IconMissing`, and the shipped imagesets hold no health-heal ability icon
  (`Heal_Focus_Heal` is Heal Focus's, already on the bar). A heal cast out of
  range reads "Your target is out of range" instead of the raw
  `CONDITION_FEEDBACK_OutsideWeaponRange` token. Both are cooked-data patches
  the server pushes (`crates/resources/src/base/attribute_patches/`, DA-F6),
  so a client resyncs abilities and error strings once on its next login.
- They carry no ability set and no loot table, and the names are the client's
  "Jaffa" (8168) and "Injured SGC Guard" (7882).
- A GM can place one anywhere with `.spawn 1310` (or 1311 to 1314); it is a
  training dummy too. The `.dummy` command still places a temporary one in
  front of you ([commands.md](../commands.md#dev-console--commands)).

### Where it lives

| What | Where |
|---|---|
| Templates 1300-1302, 1310-1314 | `db/resources/Entities/Seed/entity_templates_debug_area_plaza.sql` |
| Spawns 13001-13022, 13100-13104 | `db/resources/Worlds/Seed/spawnlist_debug_area_plaza.sql` |
| Heal icons (1646, 1218) and the out-of-range text (error 42) | `crates/resources/src/base/attribute_patches/`, `db/resources/Abilities/Seed/abilities.sql`, `db/resources/Texts/Seed/error_texts.sql` |
| The too-far `interact` line | `crates/cell-interactions/src/cell/interactions/dispatch/range_feedback.rs` |
| Buy list 1300 (rows 13001-13019) | `db/resources/Items/Seed/item_lists_debug_area_plaza.sql` |
| Chains 13000-13008 | `db/resources/Content/Seed/debug_area_plaza_chains.sql` |
| The `training_dummy` column | `db/resources/Entities/Tables/entity_templates.sql` |
| The training-dummy mark, its Health and its quiet sweep | `crates/cell-world/src/cell/space_manager/training_dummy.rs`, `crates/cell-combat/src/cell/combat/threat/training_dummy_release.rs` |
| The friendly dummy as a heal target | `classify` in `crates/cell-combat/src/cell/abilities/use_ability/support_shot.rs` |
| The `gm_ability_bulk` action | `crates/cell-content/src/cell/content/executor/ability_granter.rs` |
| The tree plan and the cooldown clear it shares with the GM commands | `plan_tree_grant` in `crates/cell-world/src/cell/space_manager/tree_grant.rs`, `reset_all_cooldowns` in `crates/cell-combat/src/cell/abilities/cooldown_reset.rs` |

### Tests

| Guard | What it pins |
|---|---|
| `cell-catalog` `spawner/tests/live_db_debug_area_plaza.rs` | Every DA-02 spawn is in world 1300, stationary, `DebugArea_*`-tagged, on a seeded template with a shipped name; the plaza NPCs on the ring and the plaza floor, the dummies on their line, all at least 2.5 apart; templates 1310-1314 and only they are training dummies, loaded as such by both loaders, hostile at levels 1, 10, 25 and 50 plus one friendly; each chain-driven NPC has one `interact_tag` chain running its action; buy list 1300 sells every special-ammo item |
| `cell-content` `executor/tests/ability_granter.rs` | A GM gets exactly the tree abilities they lack (capstone included, no repeats), cleared cooldowns with the client's clear timers and a first-click line; a non-GM gets the refusal line and nothing else; a GM who knows the tree gets a line and no write; the reset forwards a reset |
| `cell` `service/tests/npc_ai/training_dummy.rs` | An NPC spawned from a `training_dummy` record gets the mark and the dummy Health and never attacks its threat target, where the same record without the flag shoots; the friendly one starts at half Health |
| `cell-combat` `death/npc_only_kill_tests.rs` | A player's kill of a training dummy pays no XP, where the same mob unmarked pays |
| `cell-combat` `combat/threat/training_dummy_release.rs` | A dummy's attackers stay in combat while hits land and leave it 10 s after the last; an ordinary NPC is left to its leash |
| `cell-combat` `use_ability/tests/beneficial_training_dummy.rs` | A heal aimed at a friendly training dummy lands on it; an unmarked neutral NPC still falls back to the caster, and a hostile dummy is never healed |
| `cell-world` `space_manager/tests/debug_area.rs` (`the_friendly_dummy_is_reachable_and_visible_from_the_dummy_line`) | The walk from the L1 dummy to the friendly dummy stays on navmesh polygons, and a healer 4 m out has line of sight past the occluder (DA-F7) |
| `resources` `attribute_patches/tests.rs` | 1646 and 1218 are served with the Medkit icon and error 42 with readable text, nothing else in those entries changes, both categories resync, and the seed rows match (DA-F6) |
| `cell-methods` `player/interaction/mod.rs` (`out_of_range_interact_on_a_plain_npc_tells_the_player_to_move_closer`, `out_of_range_interact_on_an_npc_out_of_view_sends_nothing`, `repeated_out_of_range_clicks_send_one_line_per_interval`), `cell-interactions` `dispatch/tests/mod.rs` | A too-far click on a visible NPC sends exactly one line naming it; an NPC out of view or a missing target sends nothing; a second click inside 1.5 s sends nothing (DA-F5) |
| `base-session` `world_entry/gm_only_worlds.rs`, `base-world-entry` `gate_travel/tests/gm_only_world.rs`, `base-methods` `world_entry_db.rs` (`live_db_a_non_gm_saved_in_the_debug_area_logs_in_at_the_faction_start`) | A non-GM is refused world 1300 on a cross-world transfer and at login and arrives at the Praxis or SGU start with a line owed; a GM goes in |
| `cell-catalog` `spawner/tests/live_db_vendor_arbitrage.rs` | No buy list in the seed sells an item for less than any sell list pays for it |
| `content-engine` `loader/tests/action_conversion.rs`, `interact_tag_linter` | `gm_ability_bulk` converts for `grant_all` and `reset` and drops anything else; the plaza's interact chains are allowlisted (template-default cursor bits) |

## Armory

The Armory is seven vendors on the plaza of world 1300 `DebugArea`, built by DR-03b of the [debug-armory campaign](../analysis/debug-armory/README.md). Vendors 0 to 3 stock one representative per weapon family, tier and quality (73 weapons); vendors 4 to 6 stock one per armor slot, tier and quality (41 pieces). That is 114 designs, one buy row each. It is seed-only (D-DR1): it adds no command and no server code. The rest of the catalog stays reachable with `/gmgiveitem`. The representatives are listed in [catalog.md](../analysis/debug-armory/catalog.md).

### Vendors

Each vendor is a copy of the Munitions vendor template 1302 (see [Munitions vendor](#munitions-vendor-template-1302)), stationary, tagged `DebugArea_Armory<n>`. Its stock label is its template name. Every vendor sells to the shared sell list 1349.

| Vendor | Template | Spawn | x, y, z | Stock label (template name) | Buy list (rows) |
|---|---|---|---|---|---|
| Armory 0 | 1610 | 14110 | 268.0, 7.05, -915.0 | Armory 0: Test Weapon to Composite Combat Knife | 1310 (19) |
| Armory 1 | 1611 | 14111 | 268.0, 7.09, -918.0 | Armory 1: Microblade Combat Knife to SI 3 9mm Pistol | 1311 (19) |
| Armory 2 | 1612 | 14112 | 268.0, 7.13, -921.0 | Armory 2: SI 4 9mm Pistol to Assault Shotgun | 1312 (19) |
| Armory 3 | 1613 | 14113 | 268.0, 7.13, -924.0 | Armory 3: Strike Shotgun to Papa Polecat Flamethrower | 1313 (16) |
| Armory 4 | 1614 | 14114 | 266.0, 7.02, -927.0 | Armory 4: Aramid Fiber Ballistic Helmet to Trinium Ballistic Gloves | 1314 (19) |
| Armory 5 | 1615 | 14115 | 266.0, 7.09, -930.0 | Armory 5: Tri-Naq Alloy Ballistic Gloves to Boron-Carbide Ballistic Boots | 1315 (19) |
| Armory 6 | 1616 | 14116 | 266.0, 7.15, -933.0 | Armory 6: Trinium Ballistic Boots to Neutronium Ablative Boots | 1316 (3) |

Sources: `entity_templates_debug_area_armory.sql`, `spawnlist_debug_area_armory.sql` and `item_lists_debug_area_armory.sql`. Each buy row is quantity 1. 112 designs cost 1 naquadah, one costs 300 and one costs 1000. The sell list 1349 holds 113 of the 114 designs (all but Fists, 2699) and pays 0 naquadah (the sell path accepts 0), so a sale removes the item from the bag.

### Using it

1. Get there with `.gotolocation DebugArea 266 <y> -915`, using the y from the table (the vendors stand from z -915 to -933).
2. Give yourself naquadah with `/gmgivecash`.
3. Buy: open a vendor and buy a design. Each row is one unit.
4. Equip: from the bag, equip the weapon or armor piece.
5. Fire: shoot the training dummies at z -872 (see [Training dummies](#training-dummies-templates-1310-1314)).
6. Sell back: sell the design (any but Fists) to any Armory vendor. It leaves the bag for 0 naquadah.

### Not sold back

Fists (design 2699, Armory 0) cannot be sold back: its `items.flags` lacks CanBeSold (1024), so the sell path refuses it as `not_sellable`. It was left off sell list 1349 (the generator prints `skipped from sell list: 2699 Fists, not sellable ...`) and stays in the bag until a `.removeitem` exists (D-DR5). Every other stocked design sells back.

### What it does not do

- It does not give every item. Use `/gmgiveitem <id> <count>` for any item outside the 114 representatives (D-DR2).
- It does not grant other archetypes' abilities. A cross-archetype grant is not built (D-DR4).
- It has no level gate: every tier sells to any level (D-DR6).

### Regenerate

```
python tools/ability_mechanics/debug_armory.py survey
python tools/ability_mechanics/debug_armory.py audit
python tools/ability_mechanics/debug_armory.py seed probes --out <probe file>
python tools/ability_mechanics/debug_armory.py seed emit --heights <nav_inspect output> --probes <probe file> --out-dir <dir>
```

Run them from the repo root with stock Python 3. The probes are grounded with `nav_inspect` against `data/spaces/ihpet_crater_light.nav`. `seed emit` writes the three seed files to `--out-dir`; the committed copies belong in `db/resources/Entities/Seed/`, `db/resources/Items/Seed/` and `db/resources/Worlds/Seed/`. They are generated: change the generator and rerun it, never edit them by hand. Tests: `tools/ability_mechanics/test_debug_armory.py`.

## Stargate

The map's own stargate, 28 m behind the arrival point, is the Debug
Area gate (stargate 29, packet DA-07). It is **outbound only**.

**What it does.** Right-click the DHD beside the gate. If your account is a
GM, the dialling window lists every gate on a world this server can load
but one (Men'fa (SGU), below), by name, from the first open:
The Castle, Harset, Tollana, Omega Site, Beta Site E1, Men'fa (Praxis),
both Ihpet Craters, Lucia, Agnos, SGC, SGC W1 and Dakara E1. Dial one, wait for
the gate to open, walk into the event horizon. The extra addresses last
until you leave the Debug Area and are never saved to your character; a
gate you actually travel to stays learned, as after any gate trip.

The addresses are granted when you arrive in the Debug Area, not when the
DHD opens (DA-F3). The client looks each new address up in its cooked
stargate table after it arrives and never redraws an open DHD, so addresses
granted as the window opened listed as "Unknown" until it was reopened.
Arriving gives the client the walk to the DHD to look them up. The DHD open
still checks again and grants anything missing.

**What it does not do.**

- Nobody can dial the Debug Area, from anywhere, and its address never
  enters anyone's address book. The way back is `.gotolocation DebugArea`.
- A non-GM never gets the extra addresses. Since DA-02 a non-GM cannot be in
  the Debug Area at all (they are sent to their faction start), and even a
  GM demoted while inside gets no more on the next DHD open.
- The 14 gates on worlds this server has no map for (Hebridan, Pen-Lai,
  Asgard High Council and the rest) are not offered. The server log names
  them on every arrival and DHD open.
- `/gmdhd 29` is refused like any other dial into the Debug Area.

- Men'fa (SGU) (Menfa_Light) is not offered either: its gate row is about
  192 m below the map's playable surface. It comes back once its arrival is
  pinned from an in-client look.

**SGC W1 arrival.** Gate 27 lands on its pin on the Gate Room floor, 13 m in
front of the gate (DK-SGC-01). Report it if you arrive in or under the gate.

**Landing spot.** `.gotolocation DebugArea` without coordinates lands on the
gate's arrival point, the Z1 arrival (251.0, 8.0, -962.0), in front of the
gate and facing away from it.

**Checking it.**

| Step | Expect | Fail |
|---|---|---|
| As a GM, arrive in the Debug Area and right-click its DHD | The dialling window opens and lists the 13 gates above by name on the first open | Nothing opens; the list is empty, holds only your own addresses, or shows "Unknown" rows |
| Dial Harset | The gate opens about 4 s later; walking in loads Harset | Refusal line "Failed to dial: ..."; the gate never opens |
| From any other world's DHD, look for "Debug Area" | Not listed | Listed, or dialable |

A non-GM cannot reach the hub DHD in the client any more (DA-02's GM-only
entry), so the non-GM branch is checked by the unit test
`a_non_gm_at_the_hub_gets_no_addresses_and_cannot_dial`.

Server log fields to search when it misbehaves: `reason = "gm_dial_hub_grant"`
(one per GM arrival in the Debug Area and per DHD open: who, what was
granted, what was left out; `trigger` is `world_entry` or `dhd_open`),
`reason = "dial_hub_not_gm"`, `reason = "dial_hub_is_outbound_only"` (a dial
into the Debug Area was refused). Mechanism and design:
[gate-travel.md § Debug Area dial-out](../gameplay/gate-travel.md#debug-area-dial-out).

## System Lords' summit

Packet DA-09. Six System Lords stand in a circle on the east side of the
south compound's courtyard and squabble in say chat. Ra's Jaffa stands
behind his lord and says "Indeed." It tests NPC appearance (the lords are
dressed from the client's own Goa'uld costume packages) and
[ambient chatter](ambient-chatter.md), the NPC-to-NPC say-chat system this
packet adds.

**Getting there.** `.gotolocation DebugArea 282 7.2 -953`, which lands you
4.5 m behind Ba'al, looking across the circle at Ra. On foot it is 30 m east
of the services plaza and 36 m north-east of the Z1 arrival.

**Seating.** The centre is (282.0, 6.9, -944.0), on the courtyard's paving
(occluder geometry at 6.9, the navmesh 0.2-0.3 m above it), with nothing at
head height for 7.5 m round. The nearest other NPC is 26 m away. Each lord
stands on a 4.5 m ring facing the centre:

| Spawn | Template | Tag | Name | Position (x, z) | Dressed in |
|---:|---:|---|---|---|---|
| 13850 | 1400 | `DebugArea_Lords_Ra` | Ra | (282.0, -939.5), north | His NPC kit: cape, dress, crowned helmet, torso and armour |
| 13851 | 1402 | `DebugArea_Lords_Anat` | Anat | (285.9, -941.75) | Her full NPC kit |
| 13852 | 1405 | `DebugArea_Lords_Nerus` | Nerus | (285.9, -946.25) | His NPC robes (a human body, as shipped) |
| 13853 | 1401 | `DebugArea_Lords_Baal` | Ba'al | (282.0, -948.5), south, facing Ra | The dark, gold-trimmed Yellow Trader robes with his own head |
| 13854 | 1403 | `DebugArea_Lords_Athena` | Athena | (278.1, -946.25) | Anat's gown and bracer, a circlet, her own white hair and head |
| 13855 | 1404 | `DebugArea_Lords_Morrigan` | Morrigan | (278.1, -941.75) | Anat's breastplate, pauldron and boots, war paint, a ribbon device and her own head |
| 13856 | 1406 | `DebugArea_Lords_RaJaffa` | Ra's Jaffa | (282.0, -936.5), behind Ra | Ra's Jaffa armour and a staff |

Every lord is faction 1 (friendly), level 50 (the Jaffa 30), with no
ability set and no loot. Players cannot attack them, and they never fight.
The shipped templates (41-45, 53) leave Ba'al, Athena and Morrigan as heads
on a bare base body. The client ships no female Goa'uld armour beyond
Anat's NPC kit, so Athena and Morrigan each wear a different part of it:
no two lords wear the same outfit, though the three women share Anat's
red-and-bronze palette. Every component name is a `BodyComponent` export of
the client's packages (`query-index scan <package> BodyComponent`).

**Two things the lab check found** (2026-10-05, a local server on this
branch, [ledger](../analysis/debug-area/README.md#da-09-system-lords-summit)):

- Adding `NPC_Goauld.NPC_Ra_Head_00` or `NPC_RaG_FingerNail_00` to Ra's kit
  makes the client draw its placeholder cube (a purple box with a face)
  instead of Ra. Template 41's kit already carries his crowned head.
- The summit first stood on the palace terrace north of the enemy gallery
  (218, 30.9, -532). The terrain there draws white with magenta streaks in
  this client, and the terrace east of it is unfinished grey void, so the
  summit moved to the paved courtyard. Outdoor terrain all over this map
  draws white in this client; paving and buildings draw properly.

**The chatter.** Ambient chatter group 1 holds 17 exchanges of petty
squabbles over thrones, lunch, the sun's paperwork, the sarcophagus rota,
reply-all and, mostly, the shol'va Teal'c. One exchange starts when you
come within 18 m of a lord. Its lines follow 3 to 9 s apart, sized to read
the line before, then the summit is quiet for 30 s before the next. From
the landing spot and anywhere in the circle you hear every lord. Nobody at
the services plaza or the arrival hears them. Each line shows in the chat
window as `[Lord] says <line>`.

| Step | Expect | Fail |
|---|---|---|
| `.gotolocation DebugArea 282 7.2 -953` | Seven NPCs stand in a circle on the courtyard paving, named Ra, Anat, Nerus, Ba'al, Athena, Morrigan and Ra's Jaffa, each in a different outfit | An NPC missing, floating, sunk or a purple cube; two dressed alike |
| Wait by the circle | Within a second or two a scene starts in chat, each line from the lord who says it | No line in 5 s; lines from "?" or an empty name |
| Wait for the scene to end | 30 s of quiet, then the next scene | Lines run on without a pause; scenes repeat at once |
| Walk 30 m away | The lines stop | Lines still arrive far from the circle |
| Right-click a lord | Nothing happens: they are scenery | An attack starts or an error shows |

Seed: `entity_templates_debug_area_lords.sql` (templates 1400-1406),
`spawnlist_debug_area_lords.sql` (spawns 13850-13856) and
`db/resources/Dialogs/Seed/ambient_chatter_lords.sql` (group 1). Guards:
`service::tests::npc_ai::debug_area::lords` in `cimmeria-cell` (the lords
stand on the mesh and the paving, a listener is out of every hostile's
reach, every line's speaker is seated and in earshot of the centre and of
the landing spot, and neither the plaza nor a respawner hears the summit)
and `live_db_ambient_chatter` in `cimmeria-cell-catalog`.

## Visual NPC Lineup

Packet DA-10, zone Z10. 161 passive, friendly display actors in rows in the
east wing of the south compound: one for every distinct character look in
`entity_templates` (155), plus one for each of the six character body sets
no template uses. It is a catalogue of every visual appearance the seed can
put on screen, the named cast and the hostile creatures included. It tests
NPC appearance only: no actor fights, talks, trades or moves.

**One group at a time.** The 161 are five switchable groups, all off when
the server starts. A GM shows one group for everyone in world 1300, and
showing a group first clears the one that was on: all 161 at once ran the
32-bit client out of memory (see
[Arrival load and client memory](#arrival-load-and-client-memory)). See
[Groups and the Lineup attendants](#groups-and-the-lineup-attendants).

**Appearances, not templates.** The 161 entries cover every distinct visual
appearance, not every NPC template. 225 character templates share 155
looks; each actor is cloned from the lowest template id with its look and
named after it, and the [spawn tables](#visual-npc-lineup-spawn-tables)
list every template that shares each look, so any template can be traced
to its actor. The coverage guard checks looks, not templates. One debug-only test clone is deliberately left out: template 1382, the RECONSTRUCTED J3 TEST female Staff Jaffa (D-NM112, D-NM116), a component combination no original template wears; the coverage guard lists it by id and fails if the list grows past debug clones.

**What a look is.** A template's body set, its component set (in any order),
its primary and secondary colours, its skin tint and its static mesh, with
NULL and an empty static mesh counted as the same (see
[Coverage delta](#coverage-delta-162--161)). Props are
not characters: crates, terminals, corpses, consoles, deployables and mines
(`GLB_Components.*` and `WP-Human.*` body sets) belong to a future **Z11
Props / Interactables Gallery**, planned and not built. Every combination
of the 2,300-odd body components is out of scope.

**Getting there.** `.gotolocation DebugArea 300 6.8 -897` lands in the
doorway at the east wing's north-west corner, at the west end of the first
walkway. On foot from the Compound ring pad (224, 7.44, -938), cross the
courtyard to its north-east corner (about (282, -900)) and go east through
the doorway, about 85 m; the System Lords' circle is on the way. A ring
station of its own, pad (287.0, 6.80, -914.0) in the courtyard's
north-east corner, about 20 m from the doorway, is being built in a
separate packet. The wing is an open-air walled ruin (x 297-392, z -969 to
-881). Its floor reads as occluder terrain at y 6.58, where the navmesh is
within 0.35 m of it; a 1 m grid search with 1 m clear on each side picked
the spots.

**Rows.** Rows run east-west and face a walkway, so a tester walks between
two rows and sees both. Heading 0 faces north (+z), pi faces south.
Humanoids stand 2.25 m apart, creatures and machines 4 m, the large bodies
8 m.

| Row | z | x | Faces | Holds |
|---|---:|---|---|---|
| N1 | -888 | 305-318.5 | South | Humans, male (7) |
| N2 | -893 | 323-345.5 | South | Humans, male (11) |
| N3 | -902 | 306-353.25 | North | Humans, male (15), humans, female (7) |
| N4 | -909 | 312-332.25 | South | Humans, female (2), Jaffa, male (8) |
| N5 | -914 | 302-335.75 | North | Jaffa, male (16) |
| S1 | -937 | 306-337.5 | South | Jaffa, male (15) |
| S2 | -942 | 316-338.5 | North | Jaffa, male (5), Jaffa, female (6) |
| S3 | -947 | 329-351.5 | South | Jaffa, female (11) |
| S4 | -952 | 315-335.25 | North | Jaffa, female (10) |
| S5 | -956 | 307-340.5 | South | Jaffa, female (3), Goa'uld, male (11) |
| S6 | -961 | 326-362 | North | Goa'uld, male (3), Goa'uld, female (6), Asgard (3), children (5) |
| E1 | -909 | 348-382 | South | Creatures: rat, ScavDog, Lenny, Lenny Baby, Horden, Carnosaur, Rhinolion |
| E3 | -937 | 362-382 | South | Twilla Tree, Ancient Drone, Straegis Fighter, Straegis Beacon, BattleWalker |
| E4 | -942 | 347-359 | North | Android, Drone Tank, Prisoner retrieval unit, Malfunctioning Drone |
| E2 | -922 | 368.5 | North | The Straegis Titan, alone in the open court |

The walk: N1 to N3 along the walkway from the doorway (z -897), N4 and N5
on the next walkway (z -911.5), E1 east of them, then south through the gap
at x 331-349 to S1 to S6 (walkways at z -939.5, -949.5 and -958.5), with
the machines and the Titan east of S1 and S2.

### Groups and the Lineup attendants

The rows above stay where they are; each group is a stretch of them. A
spawn set is the `spawnlist` rows whose `set_name` is its name
(`spawn_sets_debug_area_lineup.sql`, type `visual_lineup`, world 1300).

| Set | Group | Actors | Rows |
|---:|---|---:|---|
| 1301 | Humans, male and female, `HM_BodySet` included | 42 | N1-N3, N4 west |
| 1302 | Jaffa, male, `BS_RaJaff` included | 44 | N4 east, N5, S1, S2 west |
| 1303 | Jaffa, female | 30 | S2 east, S3, S4, S5 west |
| 1304 | Goa'uld, Asgard and children | 28 | S5 east, S6 |
| 1305 | Creatures and machines, the Straegis Titan included | 17 | E1-E4 |

Nothing in a group spawns at startup. Showing a group spawns all its
members; clearing it despawns them, takes any player out of combat with
them and sends every player who sees one `LeftAoI`, so none stays on a
client. A group that is on stays on until a GM switches it; a server
restart turns every group off.

**The Lineup attendants.** Six Airmen stand in a row on the courtyard
ground north of the doorway path, at (281-291, 6.58, -894), 2 m apart and
facing south onto the path. Their nameplates are the buttons, left to
right: `Show Humans (42)`, `Show Jaffa male (44)`, `Show Jaffa female (30)`,
`Show Goa'uld etc. (28)`, `Show Creatures (17)` and `Clear lineup`.
Right-click one from within 5 m. Every click answers in chat on the first
press:

- a GM's click shows the group for everyone in the world and says so:
  `Visual NPC Lineup - Humans: showing 42 actors for everyone in DebugArea
  (one group at a time). Cleared first: Visual NPC Lineup - Jaffa male (44).`
  A group already on answers `... is already showing (42 actors).`;
- `Clear lineup` answers `Cleared ...` or `Nothing to clear: no group is
  showing.`;
- a player who is not a GM gets `Only a GM can switch the lineup. Nothing
  changed.` and nothing changes.

A click from further than 5 m gets the client's own "You are too far away"
line. One attendant per button, rather than one attendant with a dialog of
buttons: a custom dialog's buttons need a cooked dialog override, and those
crashed the client (#943); served again since 2026-10-22 (D-LN3).

**The same switch for GMs.** `.spawnset` lists the groups (`.spawnset
list`, the default), shows one (`.spawnset on 1301`), hides one
(`.spawnset off 1301`) or clears every group on in your world
(`.spawnset clear`). The client's native GM methods `activateSpawnSet`
(214) and `deactivateSpawnSet` (215) take the set id and do the same; the
client has no slash command bound to them. Every switch, from any of the
three doors, writes one `spawn_set.switched` row (target `content`, with
`door`, `set_id`, `set_name`, `decision_outcome` and the line sent), a
refusal included.

**Nameplates.** Each actor's nameplate traces it: its name, the source
template id and the body set, for example `Teal'c #30 BS_JaffaMale`. The
name is the source's shown name (its `name_id` text), or its template name
when it has none; the whole label is trimmed to 40 characters by shortening
the name. The six template-less actors read `(no template) BS_AN_Android`
and so on. The client resolves a `name_id` to its own shipped text, so a
literal label needs another path: the template's `display_name` column is
sent as `onBeingNameUpdate(WSTRING)`, the SGWBeing method a player ghost's
name already uses, and the name id is then not sent at all. The lab showed
why (2026-10-05): with both sent, the nameplate drew the `name_id` text
(`Colonel Marsh`, `NID Guard`) and only actors whose source had no name id
showed their label; with the name id left out, every actor shows its label.
From a walkway the labels of neighbours 2.25 m apart overlap; step up to an
actor to read its own. The spawn tables carry the full mapping either way.

**Display copies only.** An actor copies its source's body set,
components, colours, skin tint, static mesh, level and `name_id`. Nothing
else. It has no event set: the sources' event set 570 is only the plain
"Players default event set" (the default animation sequences, no scripted
hooks), and the actors are seeded without it. If the client shows an actor
that does not idle or animate without it, 570 goes back on every actor;
that is the one event set the lineup may carry. An actor carries an ability set only when it is exactly its source template's set (D-NR4; guarded by `debug_area_lineup_live_db_sets_mirror_the_source`), and a NoTemplate row carries none. Nor does an actor carry ammo, loot, vendor lists, trainer list,
dialog speaker, interaction type or sets, weapon, patrol, wander, follow,
speed, leash, aggro or assist radius, cover, respawn or training-dummy
mark, and no content chain, mission step or dialog names it. Every actor
is faction 1 (World Object), class mob, stationary. Faction 1 is what makes
it non-combat: players may damage only faction 10, so no single-target or
area ability of a player hits an actor; no faction in the reaction table
is hostile to 1, so it never looks for NPC targets and no NPC (or NPC area
ability) takes it as one. With nothing able to hit it, it never gets
threat, so it never aggroes or retaliates, the display copies of hostile
creatures included. None can die, so none respawns. The training-dummy
mark was left off on purpose: it would also show every actor at half of a
million Health. Template names read `DebugArea Visual Lineup - <source
template_name>`, and tags `DebugArea_VisualLineup_<source template id>`
(`DebugArea_VisualLineup_NoTemplate_<body set>` for the six).

**The six template-less body sets.** Each is dressed with the components
`resources.body_components` lists for it:

| Body set | Components | Expect |
|---|---|---|
| `MOB_AN_Android.BS_AN_Android` | `MOB_Android00` (Guts and Shell slots) | Renders: the white android (lab) |
| `MOB_CA_DroneTank.BS_MOB_DroneTank` | `MOB_DroneTank00`, `MOB_DroneTreads00` | **A placeholder:** a flat magenta panel with a developer's face texture, not a drone tank (lab) |
| `MOB_Lenny.BS_MOB_LennyBaby` | `MOB_LennyBaby00` | Loaded with its label; too small to judge from the walkway (0.21 m) |
| `NPC_Asgard.BS_Degenerated_Asgard` | `NPC_Degenerated_Asgard_00` | Renders: a thin reddish humanoid (lab) |
| `AR_J_Ra.BS_RaJaff` | `BC_RaJaffa_500` | Renders: a Jaffa in gold armour with a purple crest (lab), although its reference mesh `Ra_500` is not an export of the `AR_J_Ra` package ([being-eye-heights.md](../reverse-engineering/findings/being-eye-heights.md)) |
| `HM_Mesh.HM_BodySet` | The base head, torso, legs, hands and boots (`HM-BaseHead00_00` and the rest; its parts carry no slot names, so the five variant legs and torsos are left off) | **A placeholder:** a magenta box (lab). Its `body_sets` row names no reference mesh |

Seen in the lab on 2026-10-05 with each group shown in turn. The two
placeholders stay in the lineup, so it covers every body set; they are
what the client draws for those body sets, not a seed fault. The Straegis
Titan stands in its court as a dark, spiked body rising over the walls,
clipping them as expected. Neither `BS_RaJaff` nor `HM_BodySet` has an eye
height, so they look from the 1.5 m default.

**How to test** (DA-U48 in the [unified UAT](../guides/unified-uat.md#debug-area)):

| Step | Expect | Fail |
|---|---|---|
| `.gotolocation DebugArea 286 6.6 -899` | Six Airmen north of you, labelled `Show Humans (42)` to `Clear lineup`; the wing behind them empty | An actor of the lineup already standing (a group on at startup); an attendant reading `Airman` |
| Right-click `Show Humans (42)` from where you stand | The chat line `Visual NPC Lineup - Humans: showing 42 actors for everyone in DebugArea (one group at a time).`; the human rows fill in | No line; a line but no actors |
| Walk the walkways of the group in the order above | Every actor stands on the floor facing the walkway, each one different, idling like its source | Two identical actors (NID Guard #146 and Opheltes #215 excepted: they differ only in colours their clothing does not read); one facing a wall; one inside a wall; one frozen in a T-pose or not animating |
| Read the nameplates up close | Each reads `<name> #<id> <body set>`, matching the spawn tables | Blank, the source's bare name (the literal label did not take), or cut off (note where) |
| Walk among them with `.aggro on`; shoot one | Nothing engages; the shot is refused (the target is not attackable); right-clicking starts nothing | An attack lands, an actor turns on you, or an error shows |
| Show each other group in turn, waiting about a minute between switches | Each line names what it cleared first; the old group's actors vanish as the new ones appear | Actors of two groups at once; a ghost actor that stays after its group is cleared; the client stops responding or closes |
| The six template-less actors (tags `DebugArea_VisualLineup_NoTemplate_*`) | The Android, Lenny Baby, the degenerated Asgard and the Ra Jaffa render; the Drone Tank and `HM_BodySet` are placeholders (see the table above) | Anything else: report what it draws |
| `Clear lineup`, and a non-GM's click on any attendant | `Cleared ...` empties the wing; the non-GM gets `Only a GM can switch the lineup. Nothing changed.` | A non-GM switches a group |

**Adding a template.** A template added with a new look fails
`live_db_debug_area_lineup` until it gets an actor. Copy any row of
`entity_templates_debug_area_lineup.sql` with the next free id in
1410-1599, set its look, level, `name_id` and nameplate from the new
template, add a spawn in 13870-14079 on a free spot with the `set_name` of
the group its family belongs to, and raise `ACTORS` in the three guards
(the group stays at most 44: `live_db_lineup_sets` checks it). The rows are
full; the east end of S6 (x 364-374) and the floor south of it (z -965,
x 344-368) take about 15 more.
`debug_area::lineup` then checks the spot. A template that shares an
existing look needs nothing: its look already has an actor (add it to that
actor's row of the spawn tables).

Seed: `entity_templates_debug_area_lineup.sql` (actors 1410-1570,
attendants 1590-1595), `spawnlist_debug_area_lineup.sql` (actors
13870-14030, attendants 14090-14095), `spawn_sets_debug_area_lineup.sql`
(sets 1301-1305) and `debug_area_lineup_chains.sql` (the attendants'
chains 14090-14095, action `spawn_set`), inside DA-10's block (templates
1410-1599, spawns 13870-14099). The switch: `cimmeria-cell-content`'s
`content::spawn_sets` (show, hide, clear) behind the `spawn_set` action,
`.spawnset` and `gm::spawn_sets`; the cell keeps the sets in
`SpaceManager::spawn_sets`. Guards for the switch: `gm::tests::spawn_sets`
in `cimmeria-cell-console` (the GM gate on 214 and 215, exclusive groups
with `LeftAoI` to every witness, repeat presses change nothing,
`.spawnset`), `executor::tests::spawn_set` in `cimmeria-cell-content` (the
attendant's GM gate and lines), `live_db_lineup_sets` in
`cimmeria-cell-world` (every actor in exactly one group of at most 44, all
off at boot, the attendants always spawned) and
`debug_area_lineup_live_db_attendants_switch_existing_groups` (each
attendant's chain switches a real group and its label names its size).
Guards for the actors:
`service::tests::npc_ai::debug_area::lineup` in `cimmeria-cell` (every
actor stands on the navmesh and the occluder's terrain; a tester can walk
from the Compound ring pad and from the landing spot to 1.5 m in front of
each one; the rows face their walkways and no two overlap; the Idle aggro
scan never engages a tester in front of any of them; no player or NPC
single-target or area ability can hit one, and no hostile can aggro a
tester beside one) and `live_db_debug_area_lineup` in
`cimmeria-cell-catalog` (every look has one actor and every template-less
body set one dressed actor, 161 in all, each with one spawn; every
behaviour column is empty and nothing in `resources` names an actor; every
nameplate and tag names its source and body set; every row loads friendly
and stationary). The wire test
`a_display_name_replaces_the_name_id_as_being_name_update` in
`cimmeria-wire` pins the `onBeingNameUpdate` bytes and that no name id is
sent with them. `live_db_debug_area_lineup_tint` in `cimmeria-cell-catalog`
checks that every actor opts in with its source's colours, that no other
template does, that both loaders carry the wire values, and that
`NID Guard #146` and `Opheltes #215` are sent different tints; `aoi::tint_tests` in `cimmeria-wire` pins
the `onEntityTint` bytes, opted in and not.

### Colour and skin tint are sent for the lineup only

Every NPC outside the lineup is sent `onEntityTint(0, 0, 0)`, as it always
has been, so none of them draws its seeded colours or skin tint. The lineup
actors opt in with `entity_templates.send_tint`, true only on templates
1410-1570 (not on the six attendants), and are sent their source's
`primary_color_id`, `secondary_color_id` and `skin_tint` instead. The three
values are packed `0xRRGGBB__` colours, not ids; a negative seed value is a
colour with the top bit set and is sent as its two's complement (-256076032
is `0xF0BC9700`, a light skin)
([dispatch table](../protocol/client-method-dispatch-table.md), `onEntityTint`).

- **70 of the 161 actors** carry a non-zero colour or tint (humans, male
  25; humans, female 9; Jaffa, male 9; Goa'uld, male 8; creatures 7;
  Goa'uld, female 6; machines 5; Jaffa, female 1). The spawn tables mark
  them "yes, sent". Their 115 source templates outside the lineup still
  draw untinted in their home zones.
- **Where it can show.** The client stores the three colours on the
  entity and, when it composites the costume, sets them as the material
  vector parameters `TintBase` (primary), `TintHighlight` (secondary) and
  `TintSkin` (skin) on every composited material (`GameEntity::setTint`
  `0x00e6df40`, compositing `0x00ebcfe3`). A colour changes nothing unless
  the costume's materials read that parameter. Of the cooked packages, only
  `AR_H_Ablative`, `AR_H_Ballistic00`, `AR_H_Hazmat00`, `AR_H_Lotar`,
  `AR_J_Asian`, `AR_J_Bull`, `AR_J_Croc`, `AR_J_Demon`, `AR_J_Mayan`,
  `AR_J_Praxis`, `BS_Asgard` and `ParentMaterials` name `TintBase` or
  `TintHighlight`, and only `AR_H_Ablative`, `BS_Asgard`, `BS_HumanMale`,
  `BS_HumanFemale` and `ParentMaterials` name `TintSkin`. No lineup actor
  with a non-zero primary or secondary wears one of the armour packages
  above, so on the lineup the visible channel is the skin, on actors with a
  `BS_HumanMale` or `BS_HumanFemale` head or hands.
- **The colour-only pair looks the same, as expected.** `NID Guard #146`
  (template 1426) and `Opheltes #215` (template 1438) share body set and
  components; 146 is sent `0xFFFF0000` / `0xFF000000`, 215 `0, 0`, and both
  the skin `0xF0BC9700`. The lab A/B on 2026-10-05 (GM-spawned, with and
  without `send_tint`) saw the same white winter clothing on both under
  both servers, and the client logged `Event_NetIn_EntityTint` for each.
  Their clothing package `AR_H_Clothing00` names no tint parameter, and
  under the old `0, 0` tint the clothes are white, not black, so the
  clothing does not read `TintBase` or `TintHighlight`. The skin check, from
  the front, is still to do.

The coverage guard keeps counting #146 and #215 as distinct looks, because
the data says they are. The colours are Project Giza's client-derived
values; some look like placeholders (yellow and red on the "DO NOT USE"
templates, white on white). Once a lab look at the skin shows they are
right, `send_tint` goes on for the rest of the game
([follow-up (t)](../analysis/debug-area/README.md#open-follow-ups)). The
six template-less actors have no colours and still send `0, 0, 0`.

### Arrival load and client memory

**Why the lineup is switched one group at a time.** The game client is a
32-bit process. It is large-address-aware, so on 64-bit Windows it gets at
most 4 GB of address space, and every NPC body and costume it draws takes
textures and meshes out of that. With all 161 actors loaded at once
(2026-10-05, after the oversized-cascade fix below), the client's working
set went from 1,135 MB to 3,227 MB within 10 s of arrival, `CreateTexture`
failed with `E_OUTOFMEMORY`, and the client stopped on an assertion in
`FMallocCME.h:37`. 161 unique costumes do not fit beside the rest of the
compound.

**Per group.** Measured in the lab on 2026-10-05 (local server built from
this branch, a fresh character standing in the east wing, the lab's
SGW.exe sampled once a second). Arrival in the compound with no group on:
working set 1,733 MB, private 2,012 MB, virtual 2,438 MB. Each group was
then shown in turn, three full rounds (15 switches):

| Shown | Virtual, while on (MB) | Peak virtual in the switch (MB) | Private, settled (MB) |
|---|---:|---:|---:|
| Humans (42) | 2,919-3,598 | 3,608 | 2,483-3,146 |
| Jaffa, male (44) | 3,374-3,548 | 3,548 | 2,935-3,031 |
| Jaffa, female (30) | 3,684-3,782 | 3,782 | 3,237-3,321 |
| Goa'uld, Asgard and children (28) | 3,100-3,293 | **3,936** | 2,388-2,714 |
| Creatures and machines (17) | 3,109-3,302 | 3,302 | 2,454-2,776 |

The client does not free a cleared group's textures at once: it releases
them in a burst 30-60 s later (virtual drops by 400-700 MB). So a switch
made right after another holds the old group and the new one together, and
the worst moment of the run, 3,936 MB of 4,096, came on switching from the
Jaffa women to the Goa'uld before the Jaffa had been released. Across the
three rounds the settled figures did not climb (private 2,765, 2,776 and
2,454 MB after each round's last group), so swapping leaks nothing; the
client kept about 0.5 GB more than at arrival, its own texture cache. No
crash, no `mercury.tx_hole`, and three `oversize_fragmented` sends
(Petbe #221's cascade, once per showing of the Jaffa men). The client held no
actor of a cleared group afterwards (its entity table had only the shown
group's ids).

**Advice for testers:** wait about a minute between switches. The group
sizes leave room for one group plus the compound; two big groups at once
come close to the 4 GB ceiling.

**The first measurement, before groups.** A fresh character went from
Castle_CellBlock to the Z1 arrival (`.gotolocation DebugArea`), with and
without the lineup's spawn rows:

| At Z1 | With the lineup | Without it |
|---|---:|---:|
| World load (command to world 1300) | 11.8 s | 4.0 s |
| Reliable packets in the arrival burst | about 415 | about 93 |
| Frame rate after arrival (lab per-frame counter) | 43 FPS | 60 FPS |
| Entities on the client | 150, plus 74 never delivered | 63, settled within 12 s |

With the lineup, arrival broke the session's reliable stream. The AoI
enter of `Petbe #221 BS_JaffaMale` (spawn 13952) sends its whole
createOnClient cascade as one unfragmented packet, and with its nameplate
that packet is 1504 bytes encrypted, over the client's 1472-byte receive
limit. The client never gets it, so it holds every later reliable message
behind it (the `mercury.tx_hole` stall): 74 NPCs, the lineup's and the
plaza's, never appeared. Moh'Katan #54 is 1456 bytes and crosses the limit
with eight piggybacked acks; three more cascades (Petbe #163, Anat #43 and
the gallery's Petbe, which has no label) sit at 1440. The unguarded
cascade send was a server bug that predates the lineup; #1274 fixed it (an
oversized reliable packet is sent as a fragmented bundle), and with that
fix the full lineup arrived and then ran the client out of memory, as
above.

### Coverage delta: 162 → 161

The lineup was first planned at 162 actors (156 looks plus 6 body sets) and
was cut to 161, with the owner's approval, because two of those looks draw
the same. Compared column for column, the character templates hold 156
distinct looks. Two of them differ only in the static mesh:

| Template | Name | Body set | Components, colours, skin tint | Static mesh |
|---:|---|---|---|---|
| 53 | Nerus | `BS_HumanMale.BS_HumanMale` | Nerus's NPC kit, the same set in the same order; colours 0, 0; tint 0 | NULL |
| 166 | Sandbox Greeting NPC | `BS_HumanMale.BS_HumanMale` | identical to 53 | `''` (empty) |

The client treats NULL and an empty static mesh alike (no static mesh: it
builds the body from the body set and components), so the two draw the
same. Debug Hub template 305 (Black Market Auctioneer) and DA-09's 1405
(Debug Area - Nerus) carry the same look too. With static mesh NULL taken
as `''`, 156 looks become 155; sorting the components on its own changes
nothing. The actor is cloned from, and named after, template 53
(`Nerus #53 BS_HumanMale`, tag `DebugArea_VisualLineup_53`), and the spawn
table lists 53, 166, 305 and 1405 as its sources.

The coverage guard (`live_db_debug_area_lineup`) uses the same rule: static
mesh NULL equals `''`, and components are compared as a sorted set. Deleting
the Nerus actor fails it with `templates whose look has no lineup actor
(...): [(53, "Nerus"), (166, "Sandbox Greeting NPC"), (305, "Debug Hub -
Black Market Auctioneer"), (1405, "Debug Area - Nerus")]`.

### Visual NPC Lineup spawn tables

"Templates with this look" lists every template id outside the lineup that
the actor stands for; the first is the one it was cloned from and is named
after. "Tint in the data" marks the 70 actors whose look carries a
colour or skin tint, which the lineup sends (see
[Colour and skin tint are sent for the lineup only](#colour-and-skin-tint-are-sent-for-the-lineup-only)).

#### Humans, male (33)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 13870 | 1410 | Colonel Marsh #10 BS_HumanMale | N1 (305, -888) | none | 10 |
| 13871 | 1411 | Cellblock Guard #15 BS_HumanMale | N1 (307.25, -888) | yes, sent | 15, 1377 |
| 13872 | 1412 | NID Guard #24 BS_HumanMale | N1 (309.5, -888) | yes, sent | 24, 148, 169, 181, 182, 183, 212, 213, 214, 216, 217, 222, 223, 1302, 1372, 1375, 1376 |
| 13873 | 1413 | Interaction Debug NPC #25 BS_HumanMale | N1 (311.75, -888) | none | 25, 301, 331 |
| 13874 | 1414 | TestAvatar #26 BS_HumanMale | N1 (314, -888) | yes, sent | 26 |
| 13875 | 1415 | test avatar set - DO NO #28 BS_HumanMale | N1 (316.25, -888) | none | 28 |
| 13876 | 1416 | General Hammond #29 BS_HumanMale | N1 (318.5, -888) | yes, sent | 29, 1300 |
| 13877 | 1417 | Airman #31 BS_HumanMale | N2 (323, -893) | yes, sent | 31, 1330 |
| 13878 | 1418 | Mr. Woolsey #47 BS_HumanMale | N2 (325.25, -893) | yes, sent | 47 |
| 13879 | 1419 | Dr. Daniel Jackson #51 BS_HumanMale | N2 (327.5, -893) | yes, sent | 51 |
| 13880 | 1420 | Placeholder Gen. Jack O #52 BS_HumanMale | N2 (329.75, -893) | yes, sent | 52 |
| 13881 | 1421 | Nerus #53 BS_HumanMale | N2 (332, -893) | yes, sent | 53, 166, 305, 1405 |
| 13882 | 1422 | Warrick #55 BS_HumanMale | N2 (334.25, -893) | yes, sent | 55 |
| 13883 | 1423 | Goldam #56 BS_HumanMale | N2 (336.5, -893) | none | 56 |
| 13884 | 1424 | Major Davis #57 BS_HumanMale | N2 (338.75, -893) | yes, sent | 57 |
| 13885 | 1425 | Sgt. Harriman #58 BS_HumanMale | N2 (341, -893) | yes, sent | 58, 390 |
| 13886 | 1426 | NID Guard #146 BS_HumanMale | N2 (343.25, -893) | yes, sent | 146, 171, 184, 185, 186, 1373 |
| 13887 | 1427 | Sgt. Gerschon #149 BS_HumanMale | N2 (345.5, -893) | yes, sent | 149 |
| 13888 | 1428 | HumanMale - Not For Us #150 BS_HumanMale | N3 (306, -902) | yes, sent | 150 |
| 13889 | 1429 | Blue Faction Scientist #151 BS_HumanMale | N3 (308.25, -902) | yes, sent | 151 |
| 13890 | 1430 | Lucian Slum Dweller #152 BS_HumanMale | N3 (310.5, -902) | yes, sent | 152, 1332, 1341 |
| 13891 | 1431 | Dr. Zuritska #168 BS_HumanMale | N3 (312.75, -902) | yes, sent | 168 |
| 13892 | 1432 | NID Guard #172 BS_HumanMale | N3 (315, -902) | yes, sent | 172, 371, 1314 |
| 13893 | 1433 | Op-CORE Soldier #174 BS_HumanMale | N3 (317.25, -902) | yes, sent | 174, 187, 1331, 1370 |
| 13894 | 1434 | Op-CORE Soldier #175 BS_HumanMale | N3 (319.5, -902) | yes, sent | 175 |
| 13895 | 1435 | Op-CORE Soldier #176 BS_HumanMale | N3 (321.75, -902) | yes, sent | 176 |
| 13896 | 1436 | Sgt. Stanton #178 BS_HumanMale | N3 (324, -902) | yes, sent | 178, 188 |
| 13897 | 1437 | Ogilvie #179 BS_HumanMale | N3 (326.25, -902) | yes, sent | 179 |
| 13898 | 1438 | Opheltes #215 BS_HumanMale | N3 (328.5, -902) | yes, sent | 215, 218, 220 |
| 13899 | 1439 | Basic Equipment Quarte #300 BS_HumanMale | N3 (330.75, -902) | none | 300 |
| 13900 | 1440 | Airman Lance #302 BS_HumanMale | N3 (333, -902) | none | 302, 330 |
| 13901 | 1441 | Common Materials Compo #314 BS_HumanMale | N3 (335.25, -902) | none | 314, 372 |
| 13902 | 1442 | (no template) HM_BodySet | N3 (337.5, -902) | none | none |

#### Humans, female (9)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 13903 | 1443 | Samantha Carter #33 BS_HumanFemale | N3 (339.75, -902) | yes, sent | 33, 1301 |
| 13904 | 1444 | Capt. Copplemann #48 BS_HumanFemale | N3 (342, -902) | yes, sent | 48 |
| 13905 | 1445 | Oma Desala #49 BS_HumanFemale | N3 (344.25, -902) | yes, sent | 49 |
| 13906 | 1446 | Vala Mal Doran #50 BS_HumanFemale | N3 (346.5, -902) | yes, sent | 50 |
| 13907 | 1447 | HumanFemale Template #153 BS_HumanFemale | N3 (348.75, -902) | yes, sent | 153 |
| 13908 | 1448 | Warden Muelbach #170 BS_HumanFemale | N3 (351, -902) | yes, sent | 170 |
| 13909 | 1449 | Castle Medic #177 BS_HumanFemale | N3 (353.25, -902) | yes, sent | 177 |
| 13910 | 1450 | Storage Lotaur #219 BS_HumanFemale | N4 (312, -909) | yes, sent | 219, 1374 |
| 13911 | 1451 | Storage Officer #370 BS_HumanFemale | N4 (314.25, -909) | yes, sent | 370 |

#### Jaffa, male (44)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 13912 | 1452 | Teal'c #30 BS_JaffaMale | N4 (316.5, -909) | none | 30 |
| 13913 | 1453 | Jaffa #34 BS_JaffaMale | N4 (318.75, -909) | none | 34, 35 |
| 13914 | 1454 | Bra'tac #59 BS_JaffaMale | N4 (321, -909) | none | 59 |
| 13915 | 1455 | Bull Jaffa #82 BS_JaffaMale | N4 (323.25, -909) | yes, sent | 82 |
| 13916 | 1456 | Asian Jaffa #83 BS_JaffaMale | N4 (325.5, -909) | none | 83 |
| 13917 | 1457 | Cat Jaffa #84 BS_JaffaMale | N4 (327.75, -909) | none | 84 |
| 13918 | 1458 | Cobra Jaffa #85 BS_JaffaMale | N4 (330, -909) | none | 85 |
| 13919 | 1459 | Croc Jaffa #86 BS_JaffaMale | N4 (332.25, -909) | yes, sent | 86 |
| 13920 | 1460 | Demon Jaffa #87 BS_JaffaMale | N5 (302, -914) | yes, sent | 87 |
| 13921 | 1461 | Dragon Jaffa #88 BS_JaffaMale | N5 (304.25, -914) | none | 88 |
| 13922 | 1462 | Eagle Jaffa #89 BS_JaffaMale | N5 (306.5, -914) | none | 89 |
| 13923 | 1463 | Falcon Jaffa #90 BS_JaffaMale | N5 (308.75, -914) | none | 90 |
| 13924 | 1464 | Horse Jaffa #91 BS_JaffaMale | N5 (311, -914) | none | 91 |
| 13925 | 1465 | Hyena Jaffa #92 BS_JaffaMale | N5 (313.25, -914) | none | 92 |
| 13926 | 1466 | Jackal Jaffa #93 BS_JaffaMale | N5 (315.5, -914) | yes, sent | 93, 1343 |
| 13927 | 1467 | Mayan Jaffa #94 BS_JaffaMale | N5 (317.75, -914) | yes, sent | 94 |
| 13928 | 1468 | Morrigan Jaffa #95 BS_JaffaMale | N5 (320, -914) | yes, sent | 95 |
| 13929 | 1469 | Naga Jaffa #96 BS_JaffaMale | N5 (322.25, -914) | none | 96 |
| 13930 | 1470 | Praxis Jaffa #97 BS_JaffaMale | N5 (324.5, -914) | none | 97, 352 |
| 13931 | 1471 | Praxis Jaffa 2 #98 BS_JaffaMale | N5 (326.75, -914) | none | 98 |
| 13932 | 1472 | Ra Jaffa #99 BS_JaffaMale | N5 (329, -914) | none | 99, 144 |
| 13933 | 1473 | Standard Jaffa #100 BS_JaffaMale | N5 (331.25, -914) | none | 100, 1333, 1340 |
| 13934 | 1474 | Savarog Jaffa #101 BS_JaffaMale | N5 (333.5, -914) | none | 101, 1342 |
| 13935 | 1475 | Tiki Jaffa #102 BS_JaffaMale | N5 (335.75, -914) | none | 102 |
| 13936 | 1476 | Unas_1 #105 BS_JaffaMale | S1 (306, -937) | none | 105 |
| 13937 | 1477 | Unas_2 #106 BS_JaffaMale | S1 (308.25, -937) | none | 106 |
| 13938 | 1478 | Unas_3 #107 BS_JaffaMale | S1 (310.5, -937) | none | 107 |
| 13939 | 1479 | Unas_4 #108 BS_JaffaMale | S1 (312.75, -937) | none | 108 |
| 13940 | 1480 | Unas_5 #109 BS_JaffaMale | S1 (315, -937) | none | 109 |
| 13941 | 1481 | Unas_6 #110 BS_JaffaMale | S1 (317.25, -937) | none | 110 |
| 13942 | 1482 | Viking Jaffa #111 BS_JaffaMale | S1 (319.5, -937) | none | 111 |
| 13943 | 1483 | Ra Jaffa 2 #142 BS_JaffaMale | S1 (321.75, -937) | none | 142 |
| 13944 | 1484 | Ra's Officer #143 BS_JaffaMale | S1 (324, -937) | none | 143 |
| 13945 | 1485 | JaffaMale Template - D #155 BS_JaffaMale | S1 (326.25, -937) | yes, sent | 155 |
| 13946 | 1486 | Praxis Jaffa Guard #189 BS_JaffaMale | S1 (328.5, -937) | none | 189, 351 |
| 13947 | 1487 | Petbe #163 BS_JaffaMale | S1 (330.75, -937) | yes, sent | 163 |
| 13948 | 1488 | Mala'c #200 BS_JaffaMale | S1 (333, -937) | none | 159, 200, 201, 209 |
| 13949 | 1489 | Bra'hin #202 BS_JaffaMale | S1 (335.25, -937) | none | 202 |
| 13950 | 1490 | Ra's Jaffa #203 BS_JaffaMale | S1 (337.5, -937) | none | 203, 204, 205, 1406 |
| 13951 | 1491 | Angry Jaffa #206 BS_JaffaMale | S2 (316, -942) | none | 206, 207, 208 |
| 13952 | 1492 | Petbe #221 BS_JaffaMale | S2 (318.25, -942) | yes, sent | 221 |
| 13953 | 1493 | Jaffa #1310 BS_JaffaMale | S2 (320.5, -942) | none | 1310, 1311, 1312, 1313 |
| 13954 | 1494 | Praxis Jaffa Guard #1371 BS_JaffaMale | S2 (322.75, -942) | none | 160, 1371 |
| 13955 | 1495 | (no template) BS_RaJaff | S2 (325, -942) | none | none |

#### Jaffa, female (30)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 13956 | 1496 | Moh'Katan #54 BS_JaffaFemale | S2 (327.25, -942) | none | 54 |
| 13957 | 1497 | Asian Jaffa Female #112 BS_JaffaFemale | S2 (329.5, -942) | none | 112 |
| 13958 | 1498 | Bull Jaffa Female #113 BS_JaffaFemale | S2 (331.75, -942) | none | 113 |
| 13959 | 1499 | Cat Jaffa Female #114 BS_JaffaFemale | S2 (334, -942) | none | 114 |
| 13960 | 1500 | Cobra Jaffa Female #115 BS_JaffaFemale | S2 (336.25, -942) | none | 115 |
| 13961 | 1501 | Croc Jaffa Female #116 BS_JaffaFemale | S2 (338.5, -942) | none | 116 |
| 13962 | 1502 | Demon Jaffa Female #117 BS_JaffaFemale | S3 (329, -947) | none | 117 |
| 13963 | 1503 | Dragon Jaffa Female #118 BS_JaffaFemale | S3 (331.25, -947) | none | 118 |
| 13964 | 1504 | Eagle Jaffa Female #119 BS_JaffaFemale | S3 (333.5, -947) | none | 119 |
| 13965 | 1505 | Falcon Jaffa Female #120 BS_JaffaFemale | S3 (335.75, -947) | none | 120 |
| 13966 | 1506 | Horse Jaffa Female #121 BS_JaffaFemale | S3 (338, -947) | none | 121 |
| 13967 | 1507 | Hyena Jaffa Female #122 BS_JaffaFemale | S3 (340.25, -947) | none | 122 |
| 13968 | 1508 | Jackal Jaffa Female #123 BS_JaffaFemale | S3 (342.5, -947) | none | 123 |
| 13969 | 1509 | Mayan Jaffa Female #124 BS_JaffaFemale | S3 (344.75, -947) | none | 124 |
| 13970 | 1510 | Morrigan Jaffa Femal #125 BS_JaffaFemale | S3 (347, -947) | none | 125 |
| 13971 | 1511 | Naga Jaffa Female #126 BS_JaffaFemale | S3 (349.25, -947) | none | 126 |
| 13972 | 1512 | Praxis Jaffa 2 Femal #127 BS_JaffaFemale | S3 (351.5, -947) | none | 127 |
| 13973 | 1513 | Praxis Jaffa 1 Femal #128 BS_JaffaFemale | S4 (315, -952) | none | 128 |
| 13974 | 1514 | Standard Jaffa Femal #129 BS_JaffaFemale | S4 (317.25, -952) | none | 129 |
| 13975 | 1515 | Svarog Jaffa Female #130 BS_JaffaFemale | S4 (319.5, -952) | none | 130 |
| 13976 | 1516 | Tiki Jaffa Female #131 BS_JaffaFemale | S4 (321.75, -952) | none | 131 |
| 13977 | 1517 | Unas 1 Female #132 BS_JaffaFemale | S4 (324, -952) | none | 132 |
| 13978 | 1518 | Unas 2 Female #133 BS_JaffaFemale | S4 (326.25, -952) | none | 133 |
| 13979 | 1519 | Unas 3 Female #134 BS_JaffaFemale | S4 (328.5, -952) | none | 134 |
| 13980 | 1520 | Unas 4 Female #135 BS_JaffaFemale | S4 (330.75, -952) | none | 135 |
| 13981 | 1521 | Unas 5 Female #136 BS_JaffaFemale | S4 (333, -952) | none | 136 |
| 13982 | 1522 | Unas 6 Female #137 BS_JaffaFemale | S4 (335.25, -952) | none | 137 |
| 13983 | 1523 | Viking Jaffa Female #138 BS_JaffaFemale | S5 (307, -956) | none | 138 |
| 13984 | 1524 | Clothed Jaffa Female #139 BS_JaffaFemale | S5 (309.25, -956) | none | 139 |
| 13985 | 1525 | JaffaFemale Template #154 BS_JaffaFemale | S5 (311.5, -956) | yes, sent | 154 |

#### Goa'uld, male (14)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 13986 | 1526 | Prisoner 329 #17 BS_GoauldMale | S5 (313.75, -956) | yes, sent | 17, 46, 360 |
| 13987 | 1527 | Ra #41 BS_GoauldMale | S5 (316, -956) | none | 41 |
| 13988 | 1528 | Ba'al #42 BS_GoauldMale | S5 (318.25, -956) | yes, sent | 42 |
| 13989 | 1529 | Ra #60 BS_GoauldMale | S5 (320.5, -956) | none | 60 |
| 13990 | 1530 | Ra #61 BS_GoauldMale | S5 (327, -956) | none | 61 |
| 13991 | 1531 | Ra #62 BS_GoauldMale | S5 (329.25, -956) | none | 62 |
| 13992 | 1532 | Ra #63 BS_GoauldMale | S5 (331.5, -956) | none | 63 |
| 13993 | 1533 | GoauldMale Template #158 BS_GoauldMale | S5 (333.75, -956) | yes, sent | 158 |
| 13994 | 1534 | Ba'al #167 BS_GoauldMale | S5 (336, -956) | yes, sent | 167 |
| 13995 | 1535 | Haughty Goa'uld #210 BS_GoauldMale | S5 (338.25, -956) | yes, sent | 210 |
| 13996 | 1536 | Ashrak Assassin #211 BS_GoauldMale | S5 (340.5, -956) | yes, sent | 211 |
| 13997 | 1537 | Lo'Taur Servant #353 BS_GoauldMale | S6 (326, -961) | yes, sent | 353 |
| 13998 | 1538 | Ra #1400 BS_GoauldMale | S6 (328.25, -961) | none | 1400 |
| 13999 | 1539 | Ba'al #1401 BS_GoauldMale | S6 (330.5, -961) | yes, sent | 1401 |

#### Goa'uld, female (6)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 14000 | 1540 | Anat #43 BS_GoauldFemale | S6 (332.75, -961) | yes, sent | 43, 1402 |
| 14001 | 1541 | Athena #44 BS_GoauldFemale | S6 (335, -961) | yes, sent | 44 |
| 14002 | 1542 | Morrigan #45 BS_GoauldFemale | S6 (337.25, -961) | yes, sent | 45 |
| 14003 | 1543 | GoauldFemale Templa #157 BS_GoauldFemale | S6 (339.5, -961) | yes, sent | 157 |
| 14004 | 1544 | Athena #1403 BS_GoauldFemale | S6 (341.75, -961) | yes, sent | 1403 |
| 14005 | 1545 | Morrigan #1404 BS_GoauldFemale | S6 (344, -961) | yes, sent | 1404 |

#### Asgard (3)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 14006 | 1546 | Thor #64 BS_Asgard | S6 (346.25, -961) | none | 64, 65 |
| 14007 | 1547 | Asgard Template - DO NOT #156 BS_Asgard | S6 (348.5, -961) | none | 156 |
| 14008 | 1548 | (no template) BS_Degenerated_Asgard | S6 (350.75, -961) | none | none |

#### Children (5)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 14009 | 1549 | Nox Child Male #66 NPC_Child_BS | S6 (353, -961) | none | 66 |
| 14010 | 1550 | Nox Child Female #67 NPC_Child_BS | S6 (355.25, -961) | none | 67 |
| 14011 | 1551 | Blix #68 NPC_Child_BS | S6 (357.5, -961) | none | 68 |
| 14012 | 1552 | NPC Child 1 #140 NPC_Child_BS | S6 (359.75, -961) | none | 140 |
| 14013 | 1553 | NPC Child 2 #141 NPC_Child_BS | S6 (362, -961) | none | 141 |

#### Creatures (8)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 14014 | 1554 | Rat #74 BS_MOB_Rat | E1 (348, -909) | yes, sent | 74 |
| 14015 | 1555 | ScavDog #76 BS_MOB_ScavDog | E1 (352, -909) | yes, sent | 76 |
| 14016 | 1556 | Lenny #73 BS_MOB_Lenny | E1 (356, -909) | yes, sent | 73 |
| 14017 | 1557 | (no template) BS_MOB_LennyBaby | E1 (360, -909) | none | none |
| 14018 | 1558 | Horden #72 BS_MOB_Horden | E1 (366, -909) | yes, sent | 72 |
| 14019 | 1559 | Carnosaur #71 BS_MOB_Carnosaur | E1 (374, -909) | yes, sent | 71 |
| 14020 | 1560 | Rhinolion #75 BS_MOB_Rhinolion00 | E1 (382, -909) | yes, sent | 75 |
| 14021 | 1561 | Twilla Vines #80 BS_MOB_TwillaTree | E3 (362, -937) | yes, sent | 80 |

#### Machines (9)

| Spawn | Template | Nameplate | Row (x, z) | Tint in the data | Templates with this look |
|---:|---:|---|---|---|---|
| 14022 | 1562 | (no template) BS_AN_Android | E4 (347, -942) | none | none |
| 14023 | 1563 | (no template) BS_MOB_DroneTank | E4 (351, -942) | none | none |
| 14024 | 1564 | Prisoner retrieval #4 BS_MOB_DroneFlyer | E4 (355, -942) | none | 4, 145 |
| 14025 | 1565 | Malfunctioning Dron #69 MOB_Goauld_Drone | E4 (359, -942) | none | 69 |
| 14026 | 1566 | Agnos Drone #81 MOB_AncientDrone_BS | E3 (368, -937) | yes, sent | 81 |
| 14027 | 1567 | Straegis Figh #78 BS_MOB_StraegisFighter | E3 (372, -937) | yes, sent | 78, 350 |
| 14028 | 1568 | Straegis Beaco #77 BS_MOB_StraegisBeacon | E3 (376, -937) | yes, sent | 77 |
| 14029 | 1569 | BattleWalker #70 BS_MOB_BattleWalker | E3 (382, -937) | yes, sent | 70 |
| 14030 | 1570 | Straegis Titan #79 BS_MOB_StraegisTitan | E2 (368.5, -922) | yes, sent | 79 |
