# NM-O07: the C2 generic-property channel as an ownership indicator

> Type: RE (docs only). Packet NM-O07. Base: `b3d711a56`. Binary: `SGW.exe` from the inspected client tree, read with headless Ghidra 12.0.4 (`tools/re/ghidra-headless/Probe.java`, `-noanalysis -readOnly`). UI scripts: the offline copy of `Content\UI` (`UnitFrames.lua` SHA-256 prefix `DCDFDB3400B2`, the same file as NM-O04 and NM-O05a, so their line numbers hold). The client tree was not written and no client bytes are copied here. Not tested in the game.

Inputs: [ownership-channels.md](ownership-channels.md) (NM-O05a, row C2 and § 6), [ownership-presentation.md](../design/ownership-presentation.md) option B, [healthbar-colour.md](healthbar-colour.md) (NM-O04) § 2b, [target-frame-causes.md](target-frame-causes.md) (NM-A19), `entities/defs/enumerations.xml`, `docs/protocol/client-method-dispatch-table.md`.

This doc allocates no property key and gives no key a meaning. Choosing a key, and what its values mean, is the maintainer's call (AD5-2.4).

## 1. Question

Option B in ownership-presentation.md shows ownership through the generic entity property channel (client method `onEntityProperty`, row C2 in ownership-channels.md) with a new key of 10 or above. That only works if the client keeps a key it has no name for, and if Lua can read it back. NM-O05a § 6 left four links open: whether an unnamed key is stored, whether `getUnitProperty` reads the same store, which natives read that store, and how the network message reaches `Events.PropertyUpdated`. This packet closes them and answers the five steps of the NM-O07 spec.

## 2. Path from the wire to Lua

All addresses are in `SGW.exe`. Evidence class: ORIGINAL CLIENT VERIFIED (static decompile), unless a row says otherwise.

| Hop | Address | What it does |
|---|---|---|
| Client method `onEntityProperty(type, value)` | dispatch table, method 7 | Becomes the CME event `Event_NetIn_EntityProperty`. |
| Subscription | `0x00e6fe30` (GameEntity init, called from `0x00e02ab4`) → `0x00e70670` → ctor `0x00e70170` | Registers `MemberCallback<GameEntity, Event_NetIn_EntityProperty>` with handler `0x00e6e9f0`. RTTI accessor `0x00e701e0`. |
| Handler | `0x00e6e9f0` (`.\Src\GameEntity.cpp`, asserts at lines 0xd7 and 0xd8) | Reads `type` and `value` from the event, writes the property store, emits `Event_Entity_PropertyUpdate`, then a per-key switch (§ 3). |
| Property store | GameEntity `+0x44` | `std::map<int32, int32>`; the head node is at `+0x48`, and a node's value is at node `+0x10`. |
| Generic event | emitted at `0x00e6ebae` through the dispatcher `0x00a372f0` | `Event_Entity_PropertyUpdate {entityId, type, value}`, type descriptor `0x01e0a95c`. |
| Lua bridge | `GameEventHandler<Event_Entity_PropertyUpdate>` ctor `0x00ce8f70` (factory `0x00ce9fd0`), invoke `0x00ce8660` → `0x00cc21c0` | `SGWScriptedWindow` handler. `0x00cc21c0` walks the windows subscribed to the event and calls each Lua handler with `(this, unitId, propType, propValue)`. The Lua name `PropertyUpdated` (string `0x019b4b28`) is bound in the event-name table `0x00cc33f0`. |
| Lua getter | binding `0x00aa0c50` (`getUnitProperty`) → `0x00aebce0` → `0x00e6dd30` | Reads back the same store (§ 4). |

## 3. Step 1: where an unnamed key is stored

Answer: the handler `0x00e6e9f0` stores every key, named or not, in the map at GameEntity `+0x44`. Unknown keys are kept.

Cleaned decompile of `0x00e6e9f0`, after the two `getProperty` reads:

```
*map_operator_index(this + 0x44, &type) = value;          // 0x00575ff0, insert-or-assign
emit(Event_Entity_PropertyUpdate{ this->id, type, value }); // always, every key
switch (type) {
  case 4: emit(BasicEvent_Entity_PropertyUpdate<4>);  break;
  case 5: emit(BasicEvent_Entity_PropertyUpdate<5>);  break;
  case 7: if (this is the local player) 0x00c73350(value); break;   // AccessLevel
  case 8: emit(BasicEvent_Entity_PropertyUpdate<8>);  break;
  default: return;
}
```

- `0x00575ff0` is the map's `operator[]`: it inserts the key if absent and returns the value slot. There is no range check and no allow-list before it.
- The generic event is emitted before the switch, so a key of 10 or above still reaches `Events.PropertyUpdated`.
- The per-key events have their own subscribers (RTTI): GamePet takes `<4>` and `<5>`, GamePlayer takes `<4>` and `<8>`. A key of 10 or above takes the `default` branch and triggers none of them.

Evidence class: ORIGINAL CLIENT VERIFIED. C15: `confirmed original asset`. Search: tree `SGW.exe`; terms `Event_NetIn_EntityProperty`, `Event_Entity_PropertyUpdate`, xrefs to `0x00e70170`, decompile `0x00e6e9f0`; tool headless Ghidra.

## 4. Step 2: does `getUnitProperty` read that store?

Answer: yes, for any key.

- `0x00aa0c50` (Lua `getUnitProperty`) checks for two number arguments, calls `0x00aebce0(unit, key)` and pushes the result as a Lua number.
- `0x00aebce0` resolves the unit id to an entity through `0x00c66ad0` / `0x00c67120` (the entity map at manager `+0x130`) / `0x00dd0de0`, casts `GameEntityBase` to `GameEntity` with `__RTDynamicCast`, and calls `0x00e6dd30`.
- `0x00e6dd30(this, key)` (thiscall) runs a map find (`0x00e221a0`) on `this + 0x44` and returns node `+0x10`, or 0 when the key is absent. There is no key range check.

So a value the server sent under any key can be read back from Lua with `getUnitProperty(unitId, key)`. A key the server never sent reads as 0, the same as a key that was sent with value 0.

Evidence class: ORIGINAL CLIENT VERIFIED. C15: `confirmed original asset`. Search: tree `SGW.exe`; terms `getUnitProperty`, decompile `0x00aa0c50`, `0x00aebce0`, `0x00e6dd30`; tool headless Ghidra.

## 5. Step 3: keys at or above 10 in the client's own tables

Keys 5 (`PetOwnerId`) and 6 (`MobAggression`) feed hostility (NM-O04 § 2b) and are excluded from any reuse.

| Table | Keys it uses | Source |
|---|---|---|
| `EEntityPropertyType` (`GENERICPROPERTY`) | 1 TrainingPoints, 2 AppliedSciencePoints, 3 AmmoTypeId, 4 PvPFlag, 5 PetOwnerId, 6 MobAggression, 7 AccessLevel, 8 Gender, 9 DatabaseId; nothing at 10 or above | `entities/defs/enumerations.xml` L1720-1733 (EARLIEST LEGACY DATA) |
| Handler switch `0x00e6e9f0` | 4, 5, 7, 8 | § 3 |
| Native readers of `0x00e6dd30` (all 22 call sites, key read from the push before each call) | key 3: `0x00dca660`; key 4: `0x00de9f80`; key 5: `0x00d39880`, `0x00d399d0`, `0x00d39a10` (3 calls), `0x00d39eb0`, `0x00d3a070`, `0x00d3a5a0` (2 calls), `0x00de8540`, `0x00de9f80`, and two sites outside a defined function at `0x00d39605` and `0x00d39b0f` (both `6a 05`, push 5); key 6: `0x00dea140`; key 9: `0x00aeb6b0`, `0x00c66e70` | xrefs to `0x00e6dd30` |
| Stock Lua callers of `getUnitProperty` | `Property.PVPFlag`, `Property.TrainingPoints`, `Property.AppliedSciencePoints`, `Property.AccessLevel` | ownership-channels.md row C2 (`UnitFrames.lua` L197, `Squad.lua` L217) |

Answer: no table in the client gives a key at or above 10 any meaning. Natively, only keys 3, 4, 5, 6 and 9 are read, and only 4, 5, 7 and 8 trigger extra behaviour on write. A key at or above 10 is therefore stored, raises the generic event, and has no other effect.

- Evidence class: ORIGINAL CLIENT VERIFIED for the native readers and the switch.
- C15 for "no other consumer": `not found by the searches performed`. Search: tree `SGW.exe` and `Content\UI` (93 `.lua`); terms xrefs to `0x00e6dd30`, `getUnitProperty`, `GenericProp` (no match), `PropertyUpdated` (six subscribe sites: `Ability.lua` L265, `ActionProfileDefault1.lua` L250 and L655, `ChatWindow.lua` L1290, `DisciplineTrainer.lua` L297, `UnitFrames.lua` L492; all but the two `ActionProfileDefault1.lua` sites test a named key; those two are covered in § 6); tool headless Ghidra and `Select-String`.
- What was not searched: code that reads the map at `+0x44` directly without going through `0x00e6dd30`. No such reader was seen in the functions decompiled for this packet, but no sweep for `+0x44` offsets was done (C15: `not searched exhaustively`).
- The `Property` key table that Lua indexes (`Property.PVPFlag`) is native and was not dumped. If it exposes names for keys at or above 10, that would show up there. RECOMMENDED: dump `Property` with `client_lua_eval` at the next approved lab session (§ 9).

## 6. Step 4: is the stock `onPropertyUpdated` reachable?

Answer: it is reachable, but it can never update a frame.

- `UnitFrames.lua` L492 subscribes `UnitFramesWin` to `Events.PropertyUpdated` with `UnitFramesMod.onPropertyUpdated`. Because the generic event fires for every key (§ 3), the handler runs for every property update, including keys at or above 10.
- The body (L173-181) acts only when `propType == Property.PVPFlag`, then indexes `UnitFramesMod.TrackedUnits[unitID]`. The parameter is spelt `unitId` (L173), so `unitID` (L175, L176) is an unset global, the lookup is always nil, and `updatePVPFlag` is never called from this path. The PvP flag only changes at the next full frame refresh. This misspelling is the stock quirk already recorded in ownership-channels.md and `duel-wire-formats.md` L268.
- For a key at or above 10 on an NPC the stock handlers do nothing: `UnitFramesMod.onPropertyUpdated`, `AbilityMod`, `ChatMod` and `DiscTrainMod` each fail a key comparison, and `ActionProfileMod.onStarterHotbarPropertyUpdated` (`ActionProfileDefault1.lua` L350-371) and `ActionProfileMod.onWeaponShotBarPropertyUpdated` (L690-708) each return for any unit that is not the local player. The same key sent on the local player's own entity would also trigger the starter-hotbar poll (throttled by `SH.PollSeconds`, only while `SH.watching()`) and, inside a weapon-switch watch window, the weapon-shot-bar poll (throttled by `WS.PollSeconds`); that is not shown to be harmful (STRONGLY INFERRED from the code; NOT TESTED LIVE).

What a patch would need to replace: a handler that looks frames up by the correct `unitId`, matches the chosen key, and updates the indicator. Two shapes, both Lua-only (PROPOSAL):

1. Replace `UnitFramesMod.onPropertyUpdated` with a fixed copy (correct `unitId`, keeps the PvP branch, adds the new key branch). This also fixes the stock PvP refresh, which changes stock behaviour and needs its own maintainer call.
2. Keep the stock function and add a second subscriber with `UnitFramesWin:subscribe(Events.PropertyUpdated, ...)`, wrapped in `pcall`, fail-closed (the pattern option B already asks for).

Either shape also has to set the indicator when a frame starts tracking a unit, because the property may have arrived before the frame existed. `getUnitProperty(unitId, key)` (§ 4) gives the stored value at that point.

Evidence class: ORIGINAL CLIENT VERIFIED (Lua source and the native hop in § 2). C15: `confirmed original asset`. Search: tree `Content\UI\Core\UnitFrames`; terms `PropertyUpdated`, `onPropertyUpdated`; tool `Select-String`.

## 7. Step 5: can `Locked_Idle` and `Locked_Hover` be bound from Lua without a layout change?

Answer: the images can be set from Lua, but there is no window to set them on, and stock Lua cannot create one. A layout change is needed.

- The images exist: `CEGUIData\imagesets\CoreWidgets_2.imageset` L269 `Locked_Idle` and L270 `Locked_Hover` (30 x 30). Their only stock use is a layout: `Core\WeaponBar\WeaponBar_new.layout` L287-289, as button `NormalImage`, `HoverImage` and `PushedImage`.
- Lua can bind any imageset image to an existing window with `setProperty`: `Core\Ability\Ability.lua` L109-113 sets `"set:CoreWidgets_2 image:..."` strings, and `UnitFrames.lua` L192 and L486-487 set `Image` on unit-frame windows. So `win:setProperty("Image", "set:CoreWidgets_2 image:Locked_Idle")` is a valid stock call shape (ORIGINAL CLIENT VERIFIED for the call shape; the specific image NOT TESTED LIVE).
- `UnitFrame.layout` has no spare image slot (ownership-channels.md § 3). Every existing image window on the frame already has a job (portrait, meters, PvP flag, effect icons), so reusing one would take that job away.
- Stock Lua never creates a window. It only re-parents existing ones with `addChildWindow` (`Common\Popup\Popup.lua` L165, `Core\ActionButtons\ActionProfiles.lua` L932). In `SGW.exe` the Lua binding name `addChildWindow` exists (string `0x0195c5a8`, with tolua error strings at `0x0194cb40` and `0x0194cb90`), but no standalone `createWindow` binding name was found. The only `createWindow` text is the C++ error message at `0x01aacce0`. The single `loadWindowLayout` / `WindowManager` use in Lua is `CEGUIData\lua_scripts\demo8.lua`, a CEGUI sample that the game does not load.

Evidence classes: images and setProperty shape ORIGINAL CLIENT VERIFIED; the absence of a Lua `createWindow` is STRONGLY INFERRED from the string search. C15 for a Lua window-creation path: `not found by the searches performed`. Search: trees `SGW.exe` and `Content\UI`; terms `createWindow`, `addChildWindow`, `WindowManager`, `loadWindowLayout`, `Locked_Idle`, `Locked_Hover`, `set:CoreWidgets_2`; tools headless Ghidra string search and `Select-String`.

Consequence for option B (RECOMMENDED reading, not a decision): the indicator needs a `StaticImage` child added to `UnitFrame.layout` under `ContainerWin` (ownership-channels.md § 3 names the same spot), plus the Lua handler from § 6. No native change is needed.

## 8. Step 6: verdict

`patch-needed: UnitFrames.lua onPropertyUpdated (or a second Events.PropertyUpdated subscriber) and UnitFrame.layout ContainerWin, add a StaticImage child bound to set:CoreWidgets_2 image:Locked_Idle and show or hide it from the frame's unitId on the maintainer-chosen key; no SGW.exe change`

Why it is not `no-patch-possible`: the server side alone works (a key at or above 10 is stored, raises `Events.PropertyUpdated` and reads back with `getUnitProperty`), but no stock Lua or layout shows it. Why it is a small patch: the data path from the wire to Lua is complete in the stock binary (§ 2 to § 4); only the presentation (one layout child, one handler) is missing.

Label: STRONGLY INFERRED (static RE of the binary and the stock UI scripts). NOT TESTED LIVE.

## 9. Not tested, and a proposed lab row

Nothing here was run against a live client. The packet rules (R13) exclude the lab. When the maintainer approves a lab session, these rows would confirm the static reading. PROPOSAL, not run:

| Row | Steps | Pass when |
|---|---|---|
| O07-L1 | Unpatched client in the world near an NPC. From the server send `onEntityProperty(type = K, value = 1)` for that NPC, where K is a test key at or above 10 (TEST ONLY, no meaning given). Then `client_lua_eval` `getUnitProperty(<npc id>, K)`. | The read returns 1; no Lua error appears in the client log; the target frame, aggression colour and hostility of the NPC are unchanged. |
| O07-L2 | Same session: `client_lua_eval` over `pairs(Property)`. | Lists the native key names; confirms whether any name maps to a key at or above 10. |
| O07-L3 | Same session: subscribe a test Lua handler to `Events.PropertyUpdated`, resend the property. | The handler receives `(unitId, K, 1)`, confirming the § 2 bridge. |
| O07-L4 | Same session, send key K for the local player entity and for an NPC. | No Lua error; the starter-hotbar and weapon-shot-bar polls each run at most once per their `PollSeconds` for the player and never for the NPC. |

## 10. Tools and calls

- Ghidra MCP: 1 call (`list_instances`), which returned no running instance, so the re-lookup order moved to headless Ghidra.
- Headless Ghidra: 10 runs of `Probe.java` on `SGW.exe` (decompiles, xrefs, instruction listings, string searches, byte reads), all `-readOnly`.
- `Select-String` over the offline `Content\UI` copy (read only).
- No x64dbg, no lab, no lease, no client tree writes.

## 11. Evidence index

| Claim | Where |
|---|---|
| Handler stores every key and always emits the generic event | `0x00e6e9f0`, `operator[]` `0x00575ff0`, emit `0x00e6ebae` |
| Handler subscription | `0x00e6fe30` → `0x00e70670` → `0x00e70170`; RTTI accessor `0x00e701e0` |
| Lua event bridge | `0x00ce8f70`, `0x00ce8660`, `0x00cc21c0`; name string `0x019b4b28` in `0x00cc33f0`; accessor `0x00cc77d0` |
| Getter chain | `0x00aa0c50` → `0x00aebce0` → `0x00e6dd30` (find `0x00e221a0`) |
| Native readers and their keys | xrefs to `0x00e6dd30`, § 5 table |
| Enum stops at 9 | `entities/defs/enumerations.xml` L1720-1733 |
| Stock handler and its misspelling | `UnitFrames.lua` L173-181, subscription L492 |
| Lock images | `CoreWidgets_2.imageset` L269-270; `WeaponBar_new.layout` L287-289 |
| Lua image binding shape | `Ability.lua` L109-113; `UnitFrames.lua` L192, L486-487 |
| No Lua window creation | `SGW.exe` strings `0x0195c5a8`, `0x01aacce0`; `Popup.lua` L165; `ActionProfiles.lua` L932 |