# NPC target frame: what the client reads (NY-54a)

> **TEST ONLY / NOT TESTED LIVE.** This finding comes from reading the client's uncooked UI Lua and layouts, the repo's existing RE findings and the current Cimmeria cascade code. Nothing here was run on a live client, and no new Ghidra pass was made for it. Every claim carries two labels: the campaign class first, then Lomiada's label.

Packet NY-54a of the npc-combat-v1-2 campaign (spec: `docs/analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md`, section NY-54a). It answers one question: when a player selects an NPC, which client data fills the target frame, and which branches hide its portrait or bars? The Titan (template 79) is the case where the frame looks wrong. NID (template 24) is the working control.

## Sources

| Source | What it gave | Labels |
|---|---|---|
| Client `SGWGame/Content/UI/Core/Target/Target.lua` (8789 B), `Target.layout` (857 B), `Target.toc` | The target module: registration, cover, right-click menu | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Client `SGWGame/Content/UI/Core/UnitFrames/UnitFrames.lua` (21867 B, 501 lines), `UnitFrame.layout`, `UnitFrames.toc` | The shared unit-frame code that fills every field | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `docs/reverse-engineering/findings/dialog-portrait-lookup.md` | `createCharacterPortrait` native chain, slot mapping, material declarations | ORIGINAL CLIENT VERIFIED / Original behavior verified (as recorded there) |
| `docs/reverse-engineering/findings/ability-client-hook-anchors.md`, `combat-formulas-client-evidence.md`, `stat-scaling-formulas.md` | Unit slot map, `getUnitStat` native | ORIGINAL CLIENT VERIFIED / Original asset verified (static) |
| `docs/protocol/client-method-dispatch-table.md` | Client method indices | ORIGINAL CLIENT VERIFIED / Original asset verified |
| `crates/wire/src/mercury/aoi/create.rs` | What Cimmeria sends an NPC witness today | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code read, not a capture) |

Client files are cited by path, size and line number only; no client file is copied here.

## 1. Where the target frame lives

- **The target frame is a generic unit frame.** `Target.lua` defines the global `TargetMod`. Its `onModLoaded` calls `UnitFramesMod.registerFrame("TargetFrame", Unit.Target, true, 1.3, CEGUI.UDim(0,293), CEGUI.UDim(0,0))`, stores the result in `TargetMod.unitFrameID`, rewires the frame's `EventMouseButtonUp` to `TargetMod.onMouseButtonUp`, then calls `frame:hide()`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **`Target.lua` fills no field itself.** It only runs cover each frame (`onPreRender`: `updateCover(Unit.Target)`, `getUnitCoverHeight(Unit.Target, Unit.Player)`, then `UnitFramesMod.setCoverForFrame`) and the right-click menu. Its induction-bar code (UnitAbilityStart/End) is commented out. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **The right-click menu covers players only.** It is gated on `unitArchetypeId(Unit.Target) ~= 0` and on matching alignment; an NPC has no archetype. ORIGINAL CLIENT VERIFIED / Original asset verified. That NPCs report archetype 0 is STRONGLY INFERRED / Strongly inferred (`onArchetypeUpdate`, index 23, is bound under SGWPlayer only per the dispatch table).
- **`UnitFrames.toc` declares 15 layout instances** `UnitFrame1..15` and a `CharacterVariable UnitFrameLocations`. `registerFrame` (L54-114) takes the first free one, records `TrackedUnits[unitID][ufID]`, calls `refreshUnitFrame`, and shows the container. The target frame's index is therefore assigned at load and readable as `TargetMod.unitFrameID`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **Widgets per frame** are bound at setup (L441-490) as `UnitFrame<i>ContainerWin`, `Picture`, `NameText`, `LevelText`, `HealthText`, `FocusText`, `HealthMeters` and the PVP and effect widgets. `HealthMeters` gets image `set:CoreMaterial_UnitHealthMeters<i> image:full_image`; `Picture` gets `set:CoreMaterial_UnitPortrait<i> image:full_image`. ORIGINAL CLIENT VERIFIED / Original asset verified.
- **The materials are declared.** `TaharezLook.scheme` declares `CoreMaterial_UnitPortrait1..15` (per `dialog-portrait-lookup.md`), so an undeclared-material raise does not apply to the target frame. ORIGINAL CLIENT VERIFIED / Original asset verified.

## 2. The select pipeline

1. The player selects an NPC. The client writes the target slot through `GameEntityManager` `0x00c67bd0` (`thiscall(this, slot, entityId)`, map at `EM+0x130`), which raises `Event_UI_UnitMappingChanged` through `0x00a372f0` (`ability-client-hook-anchors.md`). ORIGINAL CLIENT VERIFIED / Original asset verified (static).
2. `UnitFramesWin` is subscribed to `UnitMappingChanged` (L492-499). `onUnitMappingChanged` (L244-250) calls `refreshUnitFrame` for each frame tracking that slot. This is the "on select" read. ORIGINAL CLIENT VERIFIED / Original asset verified.
3. `refreshUnitFrame` (L116-129), if `unitExists(UnitID)` is true, calls in this order: `updateName`, `updateLevel`, `updateImage`, `onStatUpdated(nil, UnitID, Stat.Health)`, `onStatUpdated(nil, UnitID, Stat.Focus)`, `updatePVPFlag`, `onUnitEffectsUpdate`, then `ContainerWin:show()`. If `unitExists` is false it calls `ContainerWin:hide()`. ORIGINAL CLIENT VERIFIED / Original asset verified.
4. After select, the frame updates from events, not by polling: `StatUpdated` (Health and Focus), `LevelChanged`, `PropertyUpdated` (PVP flag), `UnitEffectsUpdate`, `UnitCombat` (hit flash, L311-323), `ExperienceUpdate` (refreshes every frame in use, L409-415), `OptionsChangeApplied`. ORIGINAL CLIENT VERIFIED / Original asset verified.
5. Every `unit*` native reads the client's local entity cache through the slot map. STRONGLY INFERRED / Strongly inferred. The server never pushes anything to the frame directly; it only sets the entity state those natives read. ORIGINAL CLIENT VERIFIED / Original asset verified (static); the one-to-one link from each native to the entity field it reads is STRONGLY INFERRED / Strongly inferred, except `getUnitStat`, covered below.

## 3. Field table

"Server source" is the client method that sets the state the native reads (index from `docs/protocol/client-method-dispatch-table.md`). "Cimmeria today" is what `compose_create_entity_cascade_body` in `create.rs` sends an NPC witness at entity creation.

| Field | Lua read (line) | Widget | Server source (index) | When read | Cimmeria today | Labels |
|---|---|---|---|---|---|---|
| Frame shown at all | `unitExists(UnitID)` (L116-129) | `ContainerWin` | Entity present in the client's entity cache (AoI create) | Select; every refresh | Entity created by the AoI cascade | ORIGINAL CLIENT VERIFIED / Original asset verified (Lua); entity-cache meaning from `organization-restoration.md` Q6 |
| Portrait | `createCharacterPortrait("CoreMaterial_UnitPortrait"..ufID, "Portrait", UnitID, UIPortraitStyle.Face, UIPortraitUpdate.OneShot, 128, 128)` (`updateImage`, L211-220) | `Picture` | The being's rendered appearance: `BeingAppearance` (26) plus `onEntityTint` (10), or `onStaticMeshNameUpdate` (0) | Select; every refresh; `ExperienceUpdate` | `BeingAppearance` + tint if body set and components exist, else `onStaticMeshNameUpdate`, else WARN `aoi.cascade_appearance_missing` | ORIGINAL CLIENT VERIFIED / Original asset verified (Lua); native chain `0x00ac58d0` -> `0x00ae2b20` -> `0x00e6b890` per `dialog-portrait-lookup.md`; which appearance data the native needs is UNRESOLVED / Unresolved |
| Name | `unitName(UnitID)`, coloured `colors.Name` (`updateName`, L222-232) | `NameText` | `onBeingNameIDUpdate` (11) or `onBeingNameUpdate` (17) | Select; every refresh | Name id if nonzero and no display name, else the display name, class 1-5 only | ORIGINAL CLIENT VERIFIED / Original asset verified; CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code) |
| Level | `unitLevel(UnitID)` (`updateLevel`, L234-242) | `LevelText` | `onLevelUpdate` (15) | Select; `LevelChanged` (L252-258) | `onLevelUpdate(level)` for `class_id != 0` | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Classification | None read | None | None | Never | Not applicable | ORIGINAL CLIENT VERIFIED / Original asset verified: `UnitFrames.lua` has no elite, rank or classification read; the frame shows level only |
| Health current and max | `getUnitStat(UnitID, Stat.Health)` -> `.current`, `.max` (`onStatUpdated`, L145-171) | `HealthText` ("H:cur/max"), material `CoreMaterial_UnitHealthMeters<i>` scalar `M_Health = cur/max` | `onStatBaseUpdate` (21) and `onStatUpdate` (20) | Select; every `StatUpdated` for that unit | HEALTH (0,100,100) default, overridden by `npc_data.vitals` | ORIGINAL CLIENT VERIFIED / Original asset verified; `getUnitStat` native `0x00aebf80`, Lua binding `0x00aa0ba0`, reads the being's stat map at `+0x160` (`combat-formulas-client-evidence.md`, `stat-scaling-formulas.md`) |
| Focus current and max | `getUnitStat(UnitID, Stat.Focus)` -> `.current`, `.max` (L145-171) | `FocusText` ("F:cur/max"), material scalar `M_Focus = cur/max` | `onStatBaseUpdate` (21), `onStatUpdate` (20) | Same as Health | FOCUS (0,0,0) default, overridden by `npc_data.vitals` | ORIGINAL CLIENT VERIFIED / Original asset verified; CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code) |
| Text and bar colours | `UnitFramesMod.Colors[unitHostilityToPlayer(UnitID)]` (L145-171, L222-232) | Name text and meter colours | Alignment (24), faction (25), `onAggressionOverrideUpdate` (27) / `Cleared` (28) | Every name and stat refresh | `onAlignmentUpdate`, `onFactionUpdate`; aggression override only when set | ORIGINAL CLIENT VERIFIED / Original asset verified (Lua); the inputs to `unitHostilityToPlayer` are STRONGLY INFERRED / Strongly inferred from `faction-alignment` and `npc-aggression-broadcast.md` |
| PVP flag | `unitAlignmentId` with `FactionIcons`, `getUnitProperty(UnitID, Property.PVPFlag)` (`updatePVPFlag`, L183-209) | PVP icon | Alignment (24), `onEntityProperty` (7) | Select; every refresh | Alignment sent; no PVPFlag property for NPCs | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Effects | `getEffectCount`, `getEffectInfo` (`onUnitEffectsUpdate`, L325-385) | Effect icons | Effect messages | Select; `UnitEffectsUpdate` | Not in the create cascade | ORIGINAL CLIENT VERIFIED / Original asset verified |
| Cover | `updateCover`, `getUnitCoverHeight` (`Target.lua onPreRender`) | Cover indicator | Cover state | Every frame while a target exists | Not traced | ORIGINAL CLIENT VERIFIED / Original asset verified |

Stat note: the client keeps stats as floats (`combat-damage-analysis.md` section 4) while `build_npc_stats` writes i32 fields. Health works for NID, so the decode converts somewhere. Where it does is UNRESOLVED / Unresolved and not needed for this packet.

## 4. Branches that hide the portrait or a bar

Each row names the branch, what the player sees, and its labels.

1. **Module load hides the frame.** `TargetMod.onModLoaded` ends with `frame:hide()`. Until a `UnitMappingChanged` for `Unit.Target` runs `refreshUnitFrame` to the end, the frame stays hidden. ORIGINAL CLIENT VERIFIED / Original asset verified.
2. **`unitExists` false hides the whole frame.** `refreshUnitFrame` calls `ContainerWin:hide()` and nothing else. (Called on their own, `updateImage` hides `Picture` and `onStatUpdated` blanks both texts when the unit no longer exists.) This is also how the target clears after death or despawn: the entity leaves the cache or the slot remaps. ORIGINAL CLIENT VERIFIED / Original asset verified (Lua); that despawn takes this branch is STRONGLY INFERRED / Strongly inferred.
3. **`createCharacterPortrait` raising aborts the rest of the refresh.** `updateImage` calls it with no `pcall`. A raise skips Health, Focus, PVP, effects and `ContainerWin:show()`, so the frame stays hidden (first select) or shows the previous target's data (later selects). ORIGINAL CLIENT VERIFIED / Original asset verified for the missing `pcall` and the call order. Whether the native raises for any NPC is UNRESOLVED / Unresolved.
4. **The comment at L409-415 records a known original problem.** It says portraits "bug out from partial data on load", which is why `ExperienceUpdate` refreshes every frame in use. ORIGINAL CLIENT VERIFIED / Original asset verified; Known limitation.
5. **The option `ui.showHealthAndFocusNumbers` hides the numbers.** `onOptionsChanged` (L269-276) toggles `HealthAndFocusContainer` from `getOptionInfo('ui','showHealthAndFocusNumbers')`. The meters stay. ORIGINAL CLIENT VERIFIED / Original asset verified.
6. **Max 0 divides by zero.** `onStatUpdated` computes `cur/max` with no guard and feeds the result to `setMaterialScalarProperty`. With max 0 the value is NaN (0/0) or infinite. The text still renders "F:0/0". What the material does with NaN is UNRESOLVED / Unresolved. The missing guard is ORIGINAL CLIENT VERIFIED / Original asset verified.
7. **A nil colour entry raises.** `UnitFramesMod.Colors` has `Friendly`, `Neutral`, `Suspicious`, `Hostile` and `Default` keyed by AggressionLevel. If `unitHostilityToPlayer` returns a value with no entry, indexing the nil row raises inside `onStatUpdated` or `updateName`; inside `refreshUnitFrame` that aborts the refresh the same way as branch 3. ORIGINAL CLIENT VERIFIED / Original asset verified for the lookup; whether any value can miss the table is UNRESOLVED / Unresolved.
8. **The PVP property handler never refreshes.** `onPropertyUpdated(this, unitId, propType, propValue)` (L173-181) reads the undefined global `unitID`, so a PVPFlag property update never reaches `updatePVPFlag`. It affects the flag only, not the portrait or bars. ORIGINAL CLIENT VERIFIED / Original asset verified; Known limitation (shipped bug).
9. **Untracked unit returns early.** `onStatUpdated` returns at once when the unit is not tracked. That is correct for other units and does not affect the target frame. ORIGINAL CLIENT VERIFIED / Original asset verified.
10. **A stat the unit lacks writes nothing.** `getUnitStat` returns an empty table for a missing stat (`docs/analysis/lab-harness/packets-events-move.md` line 119), so `stat.id` matches neither `Stat.Health` nor `Stat.Focus` and the text and meter are not updated; a nil return raises at `stat.id`. Cimmeria sends all 11 stat rows, so this should not apply to 79 or 24. ORIGINAL CLIENT VERIFIED / Original asset verified for the Lua; STRONGLY INFERRED / Strongly inferred for the empty-table return (lab harness note, not re-run here).
11. **A raise in the PVP or effects step skips `show()`.** `refreshUnitFrame` calls `updatePVPFlag` and `onUnitEffectsUpdate` after the stats and before `ContainerWin:show()` (L123-125). A raise in either leaves the frame hidden on a first select. ORIGINAL CLIENT VERIFIED / Original asset verified for the order; whether either raises for an NPC is UNRESOLVED / Unresolved.

## 5. Titan (79) against NID (24): ranked hypotheses

Ranked by how well the static evidence supports each one. None has been tested live.

| Rank | Hypothesis | Why it ranks here | Settling evidence | Labels |
|---|---|---|---|---|
| 1 | **H-a. The portrait native raises or fails for the Titan, aborting the refresh (branch 3).** | The only branch that can stop Health, Focus and `show` together, and it has no `pcall`. NX-32d recorded that `BS_MOB_StraegisTitan` lacks `AnimationTreeName` and `BodyStances`, so the portrait render may have nothing to build. | X4: `pcall(createCharacterPortrait, ...)` on the Titan against NID, plus `ContainerWin:isVisible()` and `HealthText:getText()`. NY-54b: whether the Titan gets `BeingAppearance` or `onStaticMeshNameUpdate`, and with what body set. Ghidra: the error paths of `0x00ae2b20` and `0x00e6b890`. | ORIGINAL CLIENT VERIFIED / Original asset verified for the abort mechanism (no pcall, L215); RECONSTRUCTED / Reconstructed for the link to NX-32d's missing AnimationTreeName; UNRESOLVED / Unresolved for whether the native raises |
| 2 | **H-b. The Titan's max Health or max Focus is 0 (branch 6).** | NPCs without vitals get Focus (0,0,0) from `build_npc_stats`, which gives `M_Focus` 0/0. If the Titan's Health max were also 0, the Health meter would break too. Text would still show, so this explains a broken bar but not a missing frame. NY-54b (live-DB test, CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed): the server sends the Titan Health 250/250 and Focus 200/200, so the server side of H-b is refuted; the client's handling stays UNRESOLVED. | NY-54b: the `onStatBaseUpdate` and `onStatUpdate` rows for 79 and 24. X4: `getUnitStat(Unit.Target, Stat.Health)` and `Stat.Focus` fields. An id of `nil` means the stat is absent (branch 10). | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code) for the default; the effect on the meter is UNRESOLVED / Unresolved |
| 3 | **H-c. `unitHostilityToPlayer` returns a value with no `Colors` entry (branch 7).** | It would raise inside the refresh like H-a. It depends on faction, alignment and any aggression override, which can differ between 79 and 24. NY-54b: faction 10 and alignment 0 are identical for 79 and 24; the aggression override is not sent in the cascade. | NY-54b: alignment (24), faction (25) and aggression override (27/28) values for both. X4: `unitHostilityToPlayer(Unit.Target)` and `UnitFramesMod.Colors[...] ~= nil`. | UNRESOLVED / Unresolved |
| 4 | **H-d. The Titan is not in the entity cache or its slot mapping never fires (branch 2).** | The frame would hide completely, but the player could not select it in the first place, so this fits only if selection itself fails. | X4: `unitExists(Unit.Target)` after selecting the Titan. NY-54b: that the Titan's create cascade reaches the witness. | UNRESOLVED / Unresolved |
| 5 | **H-e. The name is blank.** | `onBeingNameIDUpdate` is sent only for a nonzero name id; a 0 id and no display name gives an empty `unitName`. This explains a missing name only (D-NY5 lists nameless creatures). NY-54b: `name_id` 7135 is sent, so a blank name is not a server gap. | NY-54b: whether 79 gets `onBeingNameIDUpdate` or `onBeingNameUpdate`, and its value. X4: `unitName(Unit.Target)`. | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (code); UNRESOLVED / Unresolved for 79 |

If H-a holds, the fix is either server data (send the Titan an appearance the portrait native accepts) or a client Lua `pcall`, which needs a maintainer decision. NY-54m is reserved for a server-side fix and should only be cut if NY-54b shows a server-side gap. RECONSTRUCTED / Reconstructed.

## 6. Open questions

Each question names the evidence that would settle it.

1. **Does `createCharacterPortrait` raise, or return quietly, when the entity has no head mesh or no anim tree?** Settled by a Ghidra pass on `0x00ae2b20` and `0x00e6b890` (raise and empty-return branches), or by the X4 `pcall` read. UNRESOLVED / Unresolved.
2. **What does a NaN or infinite `M_Health` / `M_Focus` scalar draw?** Settled by X4 on a target with Focus max 0, read against a screenshot. UNRESOLVED / Unresolved.
3. **What values can `unitHostilityToPlayer` return, and do they all have a `Colors` entry?** Settled by a Ghidra pass on the native behind the Lua name `unitHostilityToPlayer` (find it with a `S:unitHostilityToPlayer` probe), or by X4 reads across the seven X4 templates. UNRESOLVED / Unresolved.
4. **Which appearance fields does the portrait native read** (body set, components, static mesh, tint)? Settled by Ghidra on `0x00e6b890`, cross-checked with NY-54b's appearance rows for 79 and 24. UNRESOLVED / Unresolved.
5. **Where does the client convert the wire stat fields to its float stat map?** Settled by Ghidra on the `onStatUpdate` handler `0x00e00e60`. Not needed for this packet. UNRESOLVED / Unresolved.

## 7. Lab read list (row X4)

Run each line with `client_lua_eval` after selecting the target, once for each X4 template (24, 4, 76, 1380, 79, 77, 71), and once more after the target dies. Each line is the `chunk` of one call: `client_lua_eval {"lease_id":<L>,"chunk":"<line>"}`. Escape each `"` inside a line as `\"` (the Health and Focus lines and the last two lines contain them: lines 5, 6, 16 and 17 of the block), or send the lines through `client_batch`. The first 15 lines read state only. The last two lines (the `createCharacterPortrait` and `refreshUnitFrame` calls) re-run the frame's own code and can change what the frame shows: run them last, after the screenshot and the other reads.

```lua
return TargetMod.unitFrameID
return unitExists(Unit.Target)
return unitName(Unit.Target)
return unitLevel(Unit.Target)
local s = getUnitStat(Unit.Target, Stat.Health); return s and (tostring(s.id) .. " " .. tostring(s.current) .. "/" .. tostring(s.max))
local s = getUnitStat(Unit.Target, Stat.Focus); return s and (tostring(s.id) .. " " .. tostring(s.current) .. "/" .. tostring(s.max))
return unitHostilityToPlayer(Unit.Target)
return UnitFramesMod.Colors[unitHostilityToPlayer(Unit.Target)] ~= nil
return unitAlignmentId(Unit.Target)
return unitArchetypeId(Unit.Target)
local f = UnitFramesMod.UnitFrames[TargetMod.unitFrameID]; return f.ContainerWin:isVisible()
local f = UnitFramesMod.UnitFrames[TargetMod.unitFrameID]; return f.Picture:isVisible()
local f = UnitFramesMod.UnitFrames[TargetMod.unitFrameID]; return f.NameText:getText()
local f = UnitFramesMod.UnitFrames[TargetMod.unitFrameID]; return f.HealthText:getText()
local f = UnitFramesMod.UnitFrames[TargetMod.unitFrameID]; return f.FocusText:getText()
return tostring(pcall(createCharacterPortrait, "CoreMaterial_UnitPortrait" .. TargetMod.unitFrameID, "Portrait", Unit.Target, UIPortraitStyle.Face, UIPortraitUpdate.OneShot, 128, 128))
local ok, err = pcall(UnitFramesMod.refreshUnitFrame, TargetMod.unitFrameID); return tostring(ok) .. " " .. tostring(err)
```

Notes for the driver:

- The table `UnitFramesMod.UnitFrames` is created at L6, and its fields `ContainerWin`, `Picture`, `NameText`, `HealthText` and `FocusText` are bound from the `UnitFrame<i>...` globals at L446-462. ORIGINAL CLIENT VERIFIED / Original asset verified.
- `UnitFramesMod.refreshUnitFrame(ufID)` takes the frame id (L116). A `false` result with an error string is the direct test of H-a and H-c. Running it also repaints the frame. ORIGINAL CLIENT VERIFIED / Original asset verified for the signature; Not tested for the result.
- `Stat` is a tolua class: `pairs(Stat)` lists metamethods, not stats; use `Stat.Health` and `Stat.Focus` directly (project memory, lab harness findings 2026-10-12). CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed.
- Pair each target's reads with the X4 screenshot and with NY-54b's capture rows for the same entity.
