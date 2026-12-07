---
title: "Loot System"
type: reference
audience: engineers
last_updated: 2026-12-06
---

# Loot System

The loot system governs how enemies drop items and currency (naquadah) when killed. It consists of a three-layer architecture: static database definitions, Python def objects loaded from those definitions, and a per-entity interaction handler that manages loot state at runtime.

---

## Architecture

| Layer | Component | Role |
|-------|-----------|------|
| Database | `resources.loot_tables`, `resources.loot` | Static loot definitions |
| Def objects | `deprecated/python/common/defs/LootTable.py` | Python objects loaded from DB at startup |
| Interaction handler | `deprecated/python/cell/interactions/Lootable.py` | Per-entity loot instance, runtime state |

---

## Database Schema

```sql
CREATE TABLE loot_tables (
    loot_table_id integer NOT NULL,
    description   character varying NOT NULL
);

CREATE TABLE loot (
    loot_id       integer NOT NULL,
    loot_table_id integer NOT NULL,
    design_id     integer,           -- NULL = naquadah (cash) drop
    min_quantity  integer NOT NULL,
    max_quantity  integer NOT NULL,
    probability   real    NOT NULL   -- constraint: > 0.0 AND <= 1.0
    -- constraint: min_quantity > 0 AND max_quantity >= min_quantity
);
```

`design_id = NULL` indicates a cash drop (naquadah currency) rather than an item drop. Entity templates reference their loot pool via `entity_templates.loot_table_id`. A spawn can override its template's table with `spawnlist.loot_table_id` (NULL falls back to the template); the spawn loader COALESCEs the two. The Castle hall before the Interrogation Block uses it to roll table 7 on six spawns of templates shared with the rest of the Castle (Decision (@Cadacious, 2026-09-28)).

---

## Def Objects

`LootTable.py` defines two classes: `Loot` for individual drop entries and `LootTable` as the container.

```python
class Loot(object):
    def __init__(self, row, defMgr):
        self.id          = row['loot_id']
        self.design      = defMgr.require('item', row['design_id'])  # None if NULL
        self.minQuantity = row['min_quantity']
        self.maxQuantity = row['max_quantity']
        self.probability = row['probability']

class LootTable(Resource):
    def __init__(self, row, defMgr):
        self.id          = row['loot_table_id']
        self.description = row['description']
        self.loot        = []  # populated after init with Loot objects
```

`defMgr.require('item', design_id)` returns `None` when `design_id` is `NULL`, which is how cash drops are identified at the def level.

---

## Loot Types

```python
LOOT_Item = 1    # has design_id - grants an item to inventory
LOOT_Cash = 2    # naquadah - design_id is None, adds currency
```

---

## Loot Generation Algorithm

`Lootable.randomizeLoot(table)` is fully implemented. Each entry in the table is rolled independently with its own probability. This is a "roll each" system, not a "pick one" system. Multiple items can drop from a single table in a single pass.

```python
def randomizeLoot(self, table):
    for item in table:
        rand = random.random()          # [0.0, 1.0)
        if rand <= item.probability:
            quantity = item.minQuantity + random.randint(
                0, item.maxQuantity - item.minQuantity
            )
            if quantity > 0:
                if item.design is not None:
                    self.addLoot(item.design.id, quantity)  # item drop
                else:
                    self.addLoot(None, quantity)             # cash drop
```

The quantity is a uniform random integer in `[minQuantity, maxQuantity]`. Entries with `probability = 1.0` always drop at their rolled quantity. Entries with lower probabilities are skipped entirely when the roll exceeds the threshold.

---

## Interaction Flow

The following table shows the status of each method on the `Lootable` interaction handler:

| Method | Status | Description |
|--------|--------|-------------|
| `generateLoot()` | DONE | Gets template's loot table, calls `randomizeLoot()` |
| `randomizeLoot(table)` | DONE | Independent probability roll per entry |
| `onInteract(player, mapId)` | DONE | Opens loot window, sends item list to player |
| `sendLootList(player, initial)` | DONE | Filters by eligibility, sends `onLootDisplay` |
| `onLootItem(player, index)` | DONE | Validates, transfers item or adds cash |
| `addLoot(designId, quantity)` | DONE | Appends entry to per-entity loot list |

---

## Loot Transfer Mechanics

When a player takes an item from the loot window:

- **Item drops:** `player.inventory.pickedUpItem(item.design.id, item.quantity)`
- **Cash drops:** `player.inventory.addCash(item.quantity)`

After the transfer, the entry is removed from the entity's loot list. When the list becomes empty, the loot interaction ends. The Python reference did not return an item whose transfer failed.

In Cimmeria the cell removes the entry and sends `GrantItem` with the corpse and index it came from. If the base refuses the grant before anything commits (the bag is full, the item may only sit in a vault, a database error), it answers `LootGrantRefused` and the cell puts the item back at its index on the same corpse, restores the loot bit if the list had emptied, refreshes an open loot window and tells the looter why. A corpse that respawned in the meantime does not get it. See [inventory-system.md](inventory-system.md) for where a looted item lands.

---

## Eligible Player System

Each `LootableItem` carries an `eligiblePlayerList` (a list of player DBIDs). If the list is non-empty, only players whose DBID appears in the list are shown that item when `sendLootList` runs. If the list is empty, any player can loot the item (free-for-all by default).

Encounter ownership now populates the rights (NM-O03g, ruling R-OA-7; OWNER DECISION D-NM63; TEST ONLY / NOT TESTED LIVE). A corpse killed under a player-owned encounter carries `LootRights`, frozen at death from the kill's credit set: the owner, plus the owner's squad members in range when the owner is in a squad. Round Robin deals the corpse's items in list order to the eligible players sorted by `player_id`; Free For All, or no squad, assigns nothing. An assigned item opens to every eligible player after the loot reservation (30 s, `loot_reservation_secs` in the ownership seed; D-NM78). A non-eligible player cannot open the corpse and gets a feedback line; a press on an item assigned to someone else is refused the same way. A corpse with no ownership state keeps the shared list. Detail and gaps: [encounter-ownership.md](encounter-ownership.md#loot-rights).

## Live Containers

Decision (@Cadacious, 2026-09-28). A chest or crate opens the corpse loot window **without being killed**. The content action `open_loot` ([content-engine.md](../content/content-engine.md)) does it from an `interact_tag` chain on the container:

- It rolls the loot table with the same per-row algorithm as a corpse (`roll_loot_entries` in `crates/cell-combat/src/cell/abilities/loot_drop.rs`), **for the clicking player only**, and stores the roll on the container in `CellEntity::container_loot`, keyed by `player_id`. Two players never share or take each other's roll; a guessed index from another player finds nothing.
- It sends the same `onLootDisplay` bytes the corpse window uses (`cimmeria_wire::cell::loot::serialize_on_loot_display`), and `lootItem` / Loot All take from the looter's roll through `SpaceManager::loot_list_mut`, with the same range re-check and the same refused-grant restore (the item goes back into the looter's roll, and the line says "left in the container").
- The container keeps its template interaction flags (`INT_NormalLoot` for the loot cursor) and never dies. When a roll empties, only that looter's entry is removed.
- `once_per_character` makes the roll happen once per character, ever: the container key (the chain's `container_key`, else the spawn tag) is added to `sgw_player.looted_containers` when the window opens with loot, carried into the cell by `InitPlayerState`, so a relog, a respawn or a new instance never re-rolls. Without it (the debug-hub crate) every open re-rolls and replaces the pending roll.
- Loot left in the window stays pending for that character for as long as the container entity lives, because the client sends nothing when the window closes. The next press reopens it. A server restart, or a fresh per-player instance, loses it.
- Every press that opens nothing sends one feedback line, with a `reason=` on `event=loot.container_refused`.

| Container | Tag | Loot tables | Chains |
|---|---|---|---|
| Debug-hub crate (template 304) | `DebugHub_LootCrate` | 3, repeatable | 7020 |
| Cellblock weapon/armor crate (template 13) | `Cellblock_WoodenCrate` | One per class, once per character: 12 Soldier, 10 Commando, 13 Scientist, 14 Archaeologist, 11 Loyalist Jaffa; 10 for any other archetype ([mission 687](../content/mission-chains.md#mission-687-aftermath-confirmed)) | 1098, 1099, 1192-1195, 1191 |
| Castle pre-Romney chest (template 410) | `Castle_PreRomneyChest` | 8 (non-Jaffa), 9 (Jaffa), once per character, 703 active | 1274, 1275, 1276 |

Not client-verified yet: `Loot.lua` has no dead-target check, but a loot window on a live entity has not been seen in the client ([unified UAT guide](../guides/unified-uat.md), K22).

## Special ammo loot

The [ammo campaign](../analysis/ammo/README.md) (#1026) made special ammo a lootable, finite resource. Ammo is ordinary stackable items (ids 9000-9014, 500 rounds a stack), so it shows in the normal loot window and lands in your bags like any other item. Quantities are rounds. The rows live in their own seed files, `db/resources/Loot/Seed/ammo_loot.sql` (AM-05) and `ammo_dart_loot.sql` (AM-11a), and name every ammo item through `resources.ammo_item_types`, never by id.

| Table | Who drops it | What | Chance | Rounds |
|---|---|---|---|---|
| 3 | Debug-hub crate (D-AM06, debug only) | Hollow Point, Armor Piercing, Incendiary, EMP, Explosive | 100 % each | a full stack, 500 |
| 3 | | SI 3 9mm Pistol 3235 (Standard Pistol) and MPX 77 SMG 3147 (Standard SMG), both take all five bullet specials | 100 % | 1 each |
| 3 | | CO2 Pistol Dartgun 3584 and a stack of each of the ten dart specials | 100 % | 1 gun, 500 each |
| 8, 9 | Castle pre-Romney chest | Hollow Point (D-AM03) | 100 % | 50-75 |
| 4 | Castle NID guard | Hollow Point | 5 % | 10-25 |
| 5 | Castle NID veteran | Hollow Point / Armor Piercing | 6 % / 3 % | 15-30 / 10-20 |
| 7 | Castle hall NID guard | Hollow Point | 10 % | 10-25 |

- **The chest's rounds.** The non-Jaffa chest's SGHC 6 SMG (3127) takes them: the High Capacity SMG family was widened to the five bullet specials (#1052). The Jaffa chest's Serpent Staff (3472) does not, so a Jaffa fires them from a Standard Pistol or SMG.
- **Empty corpses.** With the ammo rows, the chance that a corpse drops nothing is 29.0 % (table 4), 16.0 % (table 5) and 31.5 % (table 7); `ammo_loot.sql` shows the arithmetic, and `live_db_castle_loot` holds each inside its band.
- **Only Hollow Point and Armor Piercing drop from NPCs.** Incendiary, EMP, Explosive and every dart come only from the debug crate and `.giveammo`. Tables 2 (Cellblock tutorial guard) and 6 (PRU drones) drop no ammo.
- **One open of the debug crate** fills 18 bag slots with certain entries (15 stacks and 3 weapons), plus the table's chance rows. With full bags, the rest stays pending in the crate with the "left in the container" line.
- **Over-cap stacks (#1045).** `GrantItem` writes the looted count as one stack when it does not merge, uncapped. Every ammo row therefore stays at or below the item's `max_stack_size`, and `live_db_ammo_loot::ammo_loot_live_db_npc_drop_rows_are_the_decided_modest_ones` checks it on every table. `.giveammo` does not use `GrantItem` and splits at the cap.

**Telemetry.** When `lootItem` sends the `GrantItem` for an item that `SpaceManager::ammo_catalog` knows as special ammo, `handle_loot_item` ([`crates/cell-interactions/src/cell/interactions/loot/mod.rs`](../../crates/cell-interactions/src/cell/interactions/loot/mod.rs)) logs `ammo_loot_dropped` (DEBUG, target `ammo`) with `account_id`, `player_id`, `entity_id`, `item_id`, `ammo_type`, `ammo_label`, `quantity` (rounds), `corpse_id`, `corpse_template_id` and `loot_table_id`. A grant the base then refuses (bags full) puts the rounds back on the corpse and logs its own refusal. Guard: `loot::tests::looting_special_ammo_logs_ammo_loot_dropped`.

---

## Integration with Mob Death

In `SGWMob.onDead()`:

```python
self.lootHandler.generateLoot()
self.interactionFlags |= Atrea.enums.INT_NormalLoot
```

When a mob dies, it immediately generates its loot and sets the `INT_NormalLoot` interaction flag on itself. This flag makes the mob appear as lootable to nearby players. The loot handler is the `Lootable` interaction interface, which `SGWMob` implements.

**Rust: NPC-only kills roll nothing (#1009).** When the killer is a plain NPC (NPC-vs-NPC combat; not a player, not a pet), `abilities::death::apply_death_transition` skips the roll, so the corpse gets no loot and no loot cursor, and writes `loot.drop event=skipped reason=npc_only_kill` instead. See [combat-system.md, NPC-vs-NPC kills pay nobody](combat-system.md#npc-vs-npc-kills-pay-nobody-1009). This holds only when no player owns the mob: if a player's hit owned it first, the loot rolls and the owner's rights apply, and only a kill under an NPC-only hold rolls nothing ([encounter-ownership.md](encounter-ownership.md#kill-credit-and-xp)).

---

## Known Issues and TODOs

### Mission Loot Filtering (TODO)
`generateLoot()` has no support for `missionId`, `stepId`, or `objectiveId` filtering. Mission-gated loot (items that should only drop when the player has a specific active mission objective) cannot be configured at the loot table level. This would require augmenting the `loot` table schema and the generation logic.

### 64-bit Signedness Bug (FIXME)
A signedness issue in `interactionSetMapId()` prevents the `INTERACTION_MissionLoot` flag from being used correctly. Mission-specific loot interactions are blocked until this is resolved.

### Range Checking (server-authority gate, #446)
`handle_loot_item` re-validates the looter's **live** distance to the corpse
against `MAX_INTERACT_DISTANCE` (5.0) on **every** `lootItem` call, not just
once at interact time. Out-of-range takes are denied (the drop stays on the
corpse, nothing is granted, a `warn!` is logged). This closes the
"vacuum loot" exploit — chained with a position spoof, the interact-time
`looting_entity` pin could otherwise be replayed to loot every corpse in
the zone without traversing to them (CAT-D, #446).

There is still no automatic end-of-interaction trigger that *closes the loot
window* when a player walks out of range — the window lingers client-side
until manually closed — but a take from that stale window now fails the
range gate. **Not yet implemented**: kill-credit / loot ownership (a player
who dealt no damage can still loot a corpse they walk up to) — the larger
SGW lootability-window model, the follow-up half of #446.

### Dynamic Interaction Type Update (FIXME)
There is a known workaround in place for the lack of a proper dynamic interaction type update. When the loot list empties, the entity's interaction flags should clear `INT_NormalLoot`, but the mechanism for pushing that update to nearby clients is not cleanly implemented.

### Per-Player Interaction Flags (TODO)
Per-player interaction flags are not updated after a player loots the last item visible to them. A player who has taken everything eligible for them should see the loot interaction end, but the flag update is not propagated correctly.

---

## Content Gap: Empty Loot Tables

The loot system code is complete and functional. The current gap is data, not code. The `resources.sql` schema defines the loot table structure, and at least one loot table (table ID 2, assigned to the Cellblock Guard at `template_id = 15`) exists, but the population of actual drop entries in the `loot` table is sparse or empty for most enemy types.

This means enemies die and become lootable, but `randomizeLoot()` iterates over an empty list and produces no drops. Populating `resources.sql` with appropriate entries is the primary content task before the loot system becomes visible to players.

---

## Recommended Implementation Path

1. **Populate loot tables** - Add drop entries to `resources.sql` for all existing entity templates. Define probabilities, quantity ranges, and item design IDs for each enemy type.

2. **Implement mission loot** - Extend the `loot` table with optional `mission_id`, `step_id`, and `objective_id` columns. Filter entries in `generateLoot()` against the looting player's active objectives.

3. **Add XP on kill** - Mob death currently triggers loot generation but no experience grant. A `giveExperience()` call alongside `generateLoot()` in `SGWMob.onDead()` is the natural insertion point.

---

## Related Systems

| System | File | Relationship |
|--------|------|--------------|
| Inventory | `deprecated/python/cell/Inventory.py` | Receives looted items via `pickedUpItem()` and `addCash()` |
| NPC AI | `deprecated/python/cell/SGWMob.py` | Triggers `generateLoot()` on death, sets loot interaction flag |
| Tapping | `entities/defs/SGWMob.def` | Defines kill credit and loot rights fields; the server uses `EncounterOwnership` instead, implemented (NM-O03g), TEST ONLY / NOT TESTED LIVE |
| Groups | Group system | Loot mode decides the split, implemented (NM-O03g), TEST ONLY / NOT TESTED LIVE |
| Missions | Mission system | Mission-gated loot requires objective filtering (not yet implemented) |
