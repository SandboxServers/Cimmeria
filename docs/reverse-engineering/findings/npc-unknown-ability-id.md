# Client display of NPC ability ids outside its catalogue (NX-08)

> **Superseded in part by** [combat-log-missing-ability.md](combat-log-missing-ability.md) (NX-32a): for an uncached ability id the combat log and floating text do not print `<Unknown Ability>`; the client's `CombatQueue` holds that line, and every line after it, until the category-2 entry arrives. (static trace; the no-reply half is STRONGLY INFERRED and lab rows L3-T and L3-B are still pending).

> **Campaign**: [npc-combat-v1-1](../../analysis/npc-combat-v1-1/README.md), packet NX-08
> **Date**: 2026-11-28
> **Sources**: `SGW.exe` (static only: headless Ghidra 12.0.4, `-noanalysis -readOnly`, on a scratch copy of the project); the client UI Lua under `SGWGame/Content/UI/` in the owner's QA client at `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, read-only; the worktree's `data/cache/CookedDataAbilities.pak` and `TextStrings.pak`, read with Python `zipfile`. No client file was copied into the repo. x64dbg was not attached to a live client.
> **Related**: [cooked-data-pipeline.md](cooked-data-pipeline.md) Finding 4a (the #840 resync and the per-category miss requests), [scavdog-combat-assets.md](scavdog-combat-assets.md), [../address-map.md](../address-map.md) (CacheLibrary tables).

## Summary

The client turns an ability id into a name in one place: the Lua binding `getAbilityInfo` (`0x00aa2790`), which builds a table from CacheLibrary category 2 (`CookedDataAbilities`). The combat log and the floating combat text both read `.name` from that table. The cast bar shows no ability name at all; its text line is commented out in the shipped Lua.

For an id the catalogue lacks (the shipped catalogue holds 1,886 entries, ids 34 to 3498), `getAbilityInfo` returns an **empty table**, never nil. The combat log and the floating text then print the localised fallback `<Unknown Ability>`, so a hit reads "X's <Unknown Ability> hits you for N". There is no assert, no crash and no skipped message. The ability getter reads only the local cooked archive and never asks the server for the missing entry.

The #840 resync already covers category 2: Cimmeria bumps its metadata through `attribute_patches` (abilities 1218 and 1646). The client writes a resynced entry into the cache archive under the same `_<id>` key the ability getter reads, so a whole-entry addition would display once the startup resync has run. Cimmeria has no ability-entry additions yet.

K26 (a blank attacker name for templates 4 and 76) is a name problem, not an ability problem. Template 76 carries neither `name` nor `name_id`, so the server sends no name. Template 4 sends `name_id` 7599, whose `TextStrings` entry has an empty `Text`. Either way the entity's name stays empty and the combat line reads "'s Energy Shock". The ability half of that line was correct.

## Evidence classes

Every row below carries one of the six classes from the campaign spec: ORIGINAL CLIENT VERIFIED (`SGW.exe` address or client file cited), EARLIEST LEGACY DATA (`db/resources` seeds or the Python server), CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

## 1. Inventory and hooks

### 1.1 Client Lua (cited by client-relative path)

| Site | What it does with the ability id | Class |
|---|---|---|
| `SGWGame/Content/UI/Core/ChatWindow/ChatEvents.lua:63-109`, `CHAT_onUnitCombat(window, abilityId, hitType, statList)`, subscribed to `Events.UnitCombat` at line 204 | `abilityName = abilityInfo and abilityInfo.name or Constants_Error.UnknownAbility`; the attacker is `Format.makePossesive(unitName(Unit.EffectSource))`. The lines are templates in `ChatWindow.int:58-63`, for example `Chatter_DamageToPlayer = "{PossesiveSourceName} {AbilityName} {HitVerb} you for {Damage}."` | ORIGINAL CLIENT VERIFIED |
| `SGWGame/Content/UI/Core/SCT/SCT.lua:83-113`, `SCTMod.onUnitCombat` (floating combat text) | The same `abilityInfo and abilityInfo.name or Constants_Error.UnknownAbility` fallback | ORIGINAL CLIENT VERIFIED |
| `SGWGame/Content/UI/Core/SelfStatus/SelfStatus.lua:269-278`, `onUnitAbilityStart(window, unitID, abilityId, timeRemaining, totalTime)` (the cast bar) | Sets only the `M_Induction` material scalar, and only for `Unit.Player`. The line `SelfStatus_InductionText:setText(abilityInfo.name)` is commented out, as is the target-frame equivalent in `Target.lua:48-50`. The cast bar shows no ability name | ORIGINAL CLIENT VERIFIED |
| `SelfStatus.lua:47-51`, `onUnitCombat` | Reads `abilityInfo.hostile` without a nil check; an unknown id gives `hostile == nil`, so the attack-direction flash is skipped | ORIGINAL CLIENT VERIFIED |
| `Common/Global/GLConstants.en-us.lua:46`; `Common/Global/Global.int:64` | `UnknownAbility = localize("Global","UnknownAbility")`; `UnknownAbility = <Unknown Ability>` | ORIGINAL CLIENT VERIFIED |
| `Pet/PetInfo.lua:112`, `ActionButtons.lua:275`, `Squad.lua:147`, `Ability.lua` | Test `abilityInfo.id` before use, relying on `getAbilityInfo` always returning a table | ORIGINAL CLIENT VERIFIED |

### 1.2 SGW.exe

| Address | Role | Class |
|---|---|---|
| `0x00ad4c99` in `CEGUI_ButtonBase_3@00acbb10` | Registers `getAbilityInfo` (string `0x01954d00`) with function pointer `0x00aa2790`; bytes at `0x00ad4c8c`: `68 90 27 aa 00 68 00 4d 95 01` | ORIGINAL CLIENT VERIFIED |
| `0x00ad433d` | Registers `unitName` (string `0x01955990`) with function pointer `0x00ab9bb0` | ORIGINAL CLIENT VERIFIED |
| `0x00aa2790` | `getAbilityInfo` binding: type-checks the argument (error string `0x01940a80`), converts it to an int (`0x012379c0`), calls `0x00ae7090(id)`, pushes the result and returns 1 | ORIGINAL CLIENT VERIFIED |
| `0x00ae7090` | Builds the ability-info table: creates an empty table (`0x0093c1b0`, `lua_createtable(L,0,0)`), looks the id up through `0x00ae6b50`, fills the table through `0x00adb670` **only when the lookup is non-null**, then pushes it (`0x0093b8a0`) | ORIGINAL CLIENT VERIFIED |
| `0x00adb670` | Table fill from the `Ability` object: id `+0x0c`, name `+0x10`, description `+0x2c`, warmUpSeconds `+0x50`, coolDownSec `+0x54`, trainingCost `+0x5a`, velocity `+0x5c`, icon `+0x60`, targetType `+0x48`, targetCollectionMethod `+0x94`, hostile via `0x00d29d70`; flags `+0x98` (bit0 = `0x1` isWeaponAbility, bit1 = `0x2` isDeployAbility, bit16 = `0x10000` isPetCommand) | ORIGINAL CLIENT VERIFIED |
| `0x00ae6b50` / `0x00ae00a0` | Find category key 2 (`DAT_017f94c4`, bytes `02 00 00 00`) in the CacheLibrary (`0x004786f0` returns `DAT_01ea56d8`), then `0x00ae6610` → `0x00ae53a0`. Callers of `0x00ae6b50`: `0x00ae7090`, `0x00c68110`, `0x00eb11a0` | ORIGINAL CLIENT VERIFIED |
| `0x00ae53a0` | Looks in the in-memory map at `this+0x28` (`0x00d283e0`); on a miss calls `0x00ae3f40` | ORIGINAL CLIENT VERIFIED |
| `0x00ae3f40` | Loads from the archive: builds the key `_<id>` (wostringstream, `L'_'` then the number), calls `0x00479210`, which walks the source-archive vector at `this+0x14..0x18` and tries `0x00478e10` (ZIP find `0x01396900`, read `0x01398af0`) on each. On success allocates an `Ability` (0xa4 bytes, constructor `0x00d2a0b0`), deserialises it and inserts it into the map (`0x00439600`); on failure returns false. **No `elementDataRequest` is posted** | ORIGINAL CLIENT VERIFIED |
| `0x00d2cd00` | The category-2 miss request (Finding 4a). Its only caller is `0x00d2ced0` (call at `0x00d2cf33`); it is not on the `getAbilityInfo` path | ORIGINAL CLIENT VERIFIED |
| `0x00ab9bb0` → `0x00aec4d0` | `unitName`: Unit enum values 4-9 resolve through a special path (`0x00e4b620`); otherwise dynamic-casts the entity to `GameBeing` and returns the wide string at `GameBeing+0x10c`. A missing entity or a non-GameBeing gives the empty string | ORIGINAL CLIENT VERIFIED |
| `0x00e01a20` | `GameBeing::onBeingNameUpdate`: reads `"BeingName"` (assert `.\Src\GameBeing.cpp:0x27a`), calls `0x00e005f0`, which sets `+0x10c` when the value changes and refreshes the nameplate | ORIGINAL CLIENT VERIFIED |
| `0x00e02980` | `GameBeing::onBeingNameIDUpdate`: stores `"BeingNameID"` at `+0x108` (assert `GameBeing.cpp:0x281`), subscribes `0x00e00670` (element loaded) and `0x00e006d0` (element error), calls `0x00cfe680(CacheLibrary, &nameId)` | ORIGINAL CLIENT VERIFIED |
| `0x00cfe680` → `0x00cfe230` | Category 10 (TextStrings) lookup; a hit delivers at once (`0x00cfae90`), a miss posts `elementDataRequest(10, nameId)` when `+0x48 == 0` | ORIGINAL CLIENT VERIFIED |
| `0x00e00670` | Element loaded: if category 10 and key `== +0x108`, sets the name to the text at `event[2]+0x38` and unsubscribes | ORIGINAL CLIENT VERIFIED |
| `0x00e006d0` | Element error: same match, then sets the name to `L"Unnamed Entity"` and unsubscribes | ORIGINAL CLIENT VERIFIED |

## 2. Answers

### Q1. Where the id becomes a name

| Surface | Path | Class |
|---|---|---|
| Combat log hit lines | `CHAT_onUnitCombat` → `getAbilityInfo(abilityId).name` → `0x00aa2790` → `0x00ae7090` → CacheLibrary category 2 | ORIGINAL CLIENT VERIFIED |
| Floating combat text (hit message) | `SCTMod.onUnitCombat` → the same `getAbilityInfo(...).name` | ORIGINAL CLIENT VERIFIED |
| Cast bar | No ability name: the `setText(abilityInfo.name)` line is commented out; only the progress material is driven, and only for the player | ORIGINAL CLIENT VERIFIED |
| Attacker name in the same lines | `unitName(Unit.EffectSource)` → `0x00aec4d0` → `GameBeing+0x10c` | ORIGINAL CLIENT VERIFIED |

### Q2. An id with no `CookedDataAbilities` entry

| Fact | Class |
|---|---|
| The shipped catalogue in `data/cache/CookedDataAbilities.pak` holds 1,886 entries, keyed `_<id>`, ids 34 to 3498. Each is a `COOKED_ABILITY` XML element with an `AbilityName` attribute | ORIGINAL CLIENT VERIFIED |
| The map miss falls through to the archive load `0x00ae3f40`; that fails, so `0x00ae7090` skips the fill and returns an **empty table** | ORIGINAL CLIENT VERIFIED |
| The combat log and the floating text print `<Unknown Ability>`, for example "X's <Unknown Ability> hits you for N". The message is not skipped | ORIGINAL CLIENT VERIFIED |
| No assert, no crash: no nil is ever returned, and every reader indexes a table | ORIGINAL CLIENT VERIFIED |
| SelfStatus skips the attack-direction flash because `hostile` is nil | ORIGINAL CLIENT VERIFIED |
| The `getAbilityInfo` path never posts `elementDataRequest` for category 2. The category-2 request `0x00d2cd00` exists but is reached only from `0x00d2ced0`, whose own trigger was not traced | ORIGINAL CLIENT VERIFIED (getter); UNRESOLVED (what drives `0x00d2ced0`) |
| A request that did reach the server for an unknown key would be refused with a throttled WARN `cooked_data.miss_refused` (`crates/base-session/src/base/cooked_sync/mod.rs`, `MissRefusal::UnknownKey`). Wire method 97 `onCookedDataError` is defined (`crates/wire/src/cell/client_methods/client_cache.rs`) but nothing sends it | CURRENT CIMMERIA IMPLEMENTATION |

### Q3. Does the #840 resync cover category 2?

| Fact | Class |
|---|---|
| Client side: `onVersionInfo(InvalidateAll)` wipes a category archive, and pushed `resourceFragment` entries are written into the cache archive as `_<key>` (`0x0043bdb0` / `0x0043a9d0`; [cooked-data-pipeline.md](cooked-data-pipeline.md) Finding 4a). The mechanism is keyed by category, not limited to category 1 | ORIGINAL CLIENT VERIFIED (Finding 4a) |
| The ability getter reads `_<id>` from the same archive vector, so a resynced ability entry is found by the normal lookup | STRONGLY INFERRED (same key scheme on write and read; not traced end to end) |
| Server side: `crates/resources/src/base/attribute_patches/mod.rs` defines `CATEGORY_ABILITIES = 2` and patches the `IconLocation` of abilities 1218 and 1646, bumping the category metadata with a stable FNV-1a hash. Category 2 therefore already resyncs, and the Debug Area showed the patched Medkit icons on a fresh character (DA-F6, `docs/analysis/debug-area/README.md`) | CURRENT CIMMERIA IMPLEMENTATION |
| `crates/resources/src/base/resources/apply_overrides.rs` adds and patches whole entries for items (`ITEM_ADDITIONS`), dialogs (`apply_dialog_overrides`, fed by `crates/resources/src/base/dialog_overrides/`), missions, sequences, world info and stargates, bumping each category so the resync carries additions (#840). Abilities are not among them | CURRENT CIMMERIA IMPLEMENTATION |
| There is no ability-entry addition today. The nearest model for one is `ErrorStringAddition` in `attribute_patches/additions.rs` (category 11) | CURRENT CIMMERIA IMPLEMENTATION |
| Because the getter never requests a miss, a new ability can only reach the client through the startup resync, not lazily on first use | STRONGLY INFERRED |

### Q4. The cause of K26

| Fact | Class |
|---|---|
| Template 4 (`Prisoner retrieval unit`, ability set 2) has `name_id = 7599`, `name = NULL`; template 76 (`ScavDog`, ability set 6) has both NULL (`db/resources/Entities/Seed/entity_templates.sql`) | EARLIEST LEGACY DATA |
| The server sends `onBeingNameIDUpdate(name_id)` only for an SGWBeing-derived class with a non-zero `name_id` and no `display_name`, and `onBeingNameUpdate` only for a non-empty `display_name` (`crates/wire/src/mercury/aoi/create.rs`, steps 5 and 5b). Template 76 gets neither | CURRENT CIMMERIA IMPLEMENTATION |
| `TextStrings.pak` entry `_7599` has `Text=""` | ORIGINAL CLIENT VERIFIED |
| With no name sent, or a name id that resolves to empty text, `GameBeing+0x10c` stays empty, `unitName` returns `""`, and `makePossesive` gives `'s`: the observed "'s Energy Shock" | ORIGINAL CLIENT VERIFIED (client path); STRONGLY INFERRED (that this is what ran in the W4 lab) |
| A failed name lookup would read "Unnamed Entity" (`0x00e006d0`), but only after `onCookedDataError`, which Cimmeria never sends. K26 is not that path: 7599 is present in the shipped archive | ORIGINAL CLIENT VERIFIED |
| K26 is not caused by the ability id: "Energy Shock" (221) resolved correctly in the same line (`docs/analysis/npc-combat-reference/w4-lab-results.md`) | ORIGINAL CLIENT VERIFIED (lab observation) |

## 3. Recommendation for D-NX4 and NX-18

- **D-NX4 verdict.** The client neither blanks nor drops a 3500+ id: the hit line and the floating text still show, with the localised placeholder "<Unknown Ability>" in place of the name. The server cannot supply a name (it sends no ability names), so the "shows the server's name" branch does not apply either. An ability_overrides category (NX-18) buys only the real name, not correctness. This is a cosmetic call for the owner: accept "<Unknown Ability>" for new Titan abilities, or build NX-18.
- **D-NX4.** An NPC ability id at or above 3500 is safe to send: the client shows "<Unknown Ability>" in the combat log and the floating text and carries on. To show a real name it needs a category-2 entry, served as an addition in `apply_overrides.rs` (the nearest model is `ErrorStringAddition` in `attribute_patches/additions.rs`) with a metadata bump, so the startup #840 resync delivers it. There is no lazy fallback to rely on.
- **K26 (blank attacker name, not an NX-18 matter).** Fix the name, not the ability. NX-18 is not needed for it: give templates 4 and 76 a literal `name` or a `name_id` whose text is non-empty. 7599 is a shipped but empty text string, so template 4 needs a different id or a literal name.

## 4. Unresolved

| Question | What would settle it | Class |
|---|---|---|
| What calls `0x00d2ced0`, the only caller of the category-2 miss request | Decompile `0x00d2ced0` and walk its xrefs | UNRESOLVED |
| End-to-end proof that a resynced new ability id (3500+) displays its name | A lab run with one ability addition and a client that held the shipped category | UNRESOLVED |
| Whether the W4 client ran the empty-text path for template 4 or no name path at all | A packet tap of the template 4 spawn | UNRESOLVED |
