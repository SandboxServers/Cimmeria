# NM-A08: target-frame portrait failure path

**TEST ONLY / NOT TESTED LIVE.** This is static analysis of the 2009 client (headless Ghidra on `SGW.exe`, `-readOnly`) and a read of the stock Lua. No lab, no x64dbg, no live client. Nothing here was observed in game. The doc changes no code and no seed.

Starting point: NY-54a, [`docs/reverse-engineering/findings/npc-target-frame-inputs.md`](../../../reverse-engineering/findings/npc-target-frame-inputs.md) (field table, hide branches, hypotheses H-a to H-e). Server-side inputs: NY-54b, [`docs/analysis/npc-combat-v1-2/worknotes/ny-54b-target-frame.md`](../../npc-combat-v1-2/worknotes/ny-54b-target-frame.md). Portrait native chain: [`dialog-portrait-lookup.md`](../../../reverse-engineering/findings/dialog-portrait-lookup.md).

Evidence classes follow the campaign set: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Each claim also carries a status label. "Original behavior verified" here always means *read from the binary or the stock script*, never seen running.

## Verdict

| Question | Answer | Class / label |
|---|---|---|
| Can `createCharacterPortrait` raise a Lua error because of NPC entity data? | No. It raises only on a Lua argument-type mismatch or a missing CEGUI imageset. Neither depends on the entity. Every entity-dependent miss returns quietly. | STRONGLY INFERRED / Strongly inferred |
| Where does a blank portrait come from? | One of three silent paths inside the native (the entity or its actor is missing, a OneShot capture before the mesh is ready, or a missing head socket that falls back to `Origin`). | STRONGLY INFERRED / Strongly inferred |
| Does a Lua error abort the rest of the frame update? | Yes. `refreshUnitFrame` has no `pcall`. A raise in any step skips every later step, including `ContainerWin:show()`. | ORIGINAL CLIENT VERIFIED / Original behavior verified (stock script) |
| Which raise would blank Health and Focus too? | One that comes before the stat steps: `updateName` (a nil `Colors` row, or `unitName` returning a non-string) or `updateLevel`. The `Colors` case cannot happen with the current server (it never sends an out-of-range override). The `unitName` case is open. | Mixed; see [Lua abort analysis](#lua-abort-analysis) |
| Failure path named? | **Partly.** The silent portrait paths are named with addresses. The raise that blanks Health and Focus is **UNRESOLVED**. Two candidates are ruled out and two stay open. | UNRESOLVED / Unresolved |

H-a in NY-54a ("the portrait native raises for the Titan") is **refuted for the raise mechanism** (STRONGLY INFERRED / Strongly inferred). The Titan portrait can still come out blank or badly framed, but quietly. A blank portrait alone does not stop Health or Focus. H-c ("no `Colors` row") is **ruled out for the current server**; see S1.

## Who refreshes the target frame

Stock file `SGWGame/Content/UI/Core/UnitFrames/UnitFrames.lua` (ORIGINAL CLIENT VERIFIED / Original asset verified):

- `Target.lua` (`SGWGame/Content/UI/Core/Target/Target.lua`) `TargetMod.onModLoaded` calls `UnitFramesMod.registerFrame("TargetFrame", Unit.Target, true, 1.3, ...)` once. The frame tracks the **slot** `Unit.Target`, not an entity id, and shows the PvP flag.
- `registerFrame` calls `refreshUnitFrame(ufID)` once at registration.
- `Events.UnitMappingChanged` → `onUnitMappingChanged(win, unitID)` → `refreshUnitFrame` for each frame tracking that slot. This is the call that runs when the player picks a new target.
- `Events.ExperienceUpdate` → `onExperienceUpdate` → `refreshUnitFrame` for every frame in use. The stock comment says this exists because "portraits bug out from partial data on load".
- `Events.StatUpdated` → `onStatUpdated` updates Health or Focus text and meters **on its own**, outside `refreshUnitFrame`.

So the full frame is rebuilt only on a mapping change, at registration and on an experience update. Health and Focus also update on every later stat event.

## Read order inside `refreshUnitFrame`

| # | Step (stock function) | Natives read | Entity data read | Raises? |
|---|---|---|---|---|
| 0 | gate: `unitExists(UnitID)` | `unitExists` binding `0x00aa01d0` → `0x00aeb640` | slot → entity id (`0x00c67120`, map at GameEntityManager+0x130) | No. False → `ContainerWin:hide()`, end. |
| 1 | `updateName` | `unitHostilityToPlayer` `0x00aa0b10` → `0x00aeb7f0`; `unitExists`; `unitName` | GameBeing+0x13c (hostility), name | See R2, R3. The `Colors` lookup runs **before** the exists check. |
| 2 | `updateLevel` | `unitLevel` `0x00aa0250` → `0x00aeb7a0` | level | No raise found (returns a number). |
| 3 | `updateImage` | `createCharacterPortrait` `0x00ac58d0` → `0x00ae2b20` → `0x00e6b890` | actor, mesh, head socket | No raise from entity data (R1). |
| 4 | `onStatUpdated(nil, UnitID, Stat.Health)` | `getUnitStat` `0x00aa0ba0` → `0x00aebf80`; `unitHostilityToPlayer` | Health triple | Raises when the `Colors` row is nil (R2: `colors.Health` at L159); otherwise no raise found (R5). |
| 5 | `onStatUpdated(nil, UnitID, Stat.Focus)` | same | Focus triple | Raises when the `Colors` row is nil (`colors.Focus` at L163); otherwise none. |
| 6 | `updatePVPFlag` | `unitAlignmentId`, `getUnitProperty(PVPFlag)` | alignment, PvP flag | No raise found. A missing faction icon falls back to `FactionIcons["Default"]`. |
| 7 | `onUnitEffectsUpdate(nil, UnitID)` | `getEffectCount`, `getEffectInfo` `0x00aa11b0` → `0x00aec290` | effect list | Possible (R4). |
| 8 | `ContainerWin:show()` | none | none | No. |

Class / label for the order and the guards: ORIGINAL CLIENT VERIFIED / Original behavior verified (stock script L116-129, L145-171, L183-242, L325-385). Native addresses: ORIGINAL CLIENT VERIFIED / Original behavior verified (decompiled bindings; each binding names itself in its `#ferror in function '...'` string).

## The portrait native, step by step

All addresses are in `SGW.exe`. Class / label for the whole section: STRONGLY INFERRED / Strongly inferred (static decompile; no breakpoint was hit).

1. **Binding `0x00ac58d0`** (`createCharacterPortrait`, registered at `0x00ad4ae5`). tolua checks: args 1-2 string (`0x00403390`), 3-7 number (`0x00403330`), 8 no-object (`0x00403280`). On a mismatch it calls `0x00402f40` (tolua error → `luaL_error`, string at `0x0194f018`). This is the **only `luaL_error`** in the binding. Stock `updateImage` always passes two string literals, a slot number, two enum numbers and `128, 128`, so it cannot trip this. Calls `0x00ae2b20` at `0x00ac5aa2`.
2. **`0x00ae2b20`** (imageset name, image name, slot, style, update, w, h). First call: `ImagesetManager_getImageset` `0x011f5cf0`. A missing imageset **throws a C++ exception** (`CEGUI::UnknownObjectException` through `_CxxThrowException`; message string at `0x01abdfc8`). The imageset name is `CoreMaterial_UnitPortrait<ufID>`, and `<ufID>` is one of the declared frames, so this is a data-independent path. It then reaches the PortraitManager through GameEntityManager (`0x00c66ad0`, singleton `0x01ef244c`) +0x8c, then +0x58. Update mode 0 (`OneShot`) gives capture period 0.0; otherwise the period comes from `0x01834eb0`. Calls `0x00e6b890` at `0x00ae2caa`. Afterwards it looks up the render target (`0x00e6adc0` → `0x00e6a8f0`) and sets the imageset texture. That step is null-guarded.
3. **`0x00e6b890`** (PortraitManager, key = slot + style). Entity id = `0x00c67120(EM, slot)`; an unmapped slot gives 0. Component = `0x00e6a430(..., create = 1)`. Render target = `0x00e6a9b0`; a null target **returns quietly**. Sets the capture rate through `0x00e69b20` (null-guarded on both pointers), then `0x00e6b480`.
4. **`0x00e6a430`** (find or create the capture component). Entity = `0x00dd0de0(EM, id, 0)`. **Entity null or entity+8 (actor) null → returns 0 quietly.** If the actor's mesh component (actor+0x34C) is null, it builds a capture component through `0x004ac5a0` anyway. Otherwise it attaches to a socket: style Face uses the FName at PortraitManager+0x38, other styles +0x40. Socket lookup `0x007f54c0` on the mesh's skeleton. **A missing socket falls back to the `Origin` bone with an identity transform** (`0x0060f820`); a found socket uses `0x0060f9c0`. No raise on any branch.
5. **`0x00e6a9b0`** creates or resizes the render target (clamped through `0x019a72f4`). It does not read the entity.
6. **`0x00e69b20`** sets the capture rate. A period below `0x01816aa0` clears the continuous bit at +0x88: one capture, then nothing until the next call.

### Silent blank-portrait paths

| Id | Condition | Where | Result | Class / label |
|---|---|---|---|---|
| P1 | Slot unmapped, entity missing, or entity has no actor yet | `0x00e6a430` | No component; old texture stays (stale or empty portrait) | STRONGLY INFERRED / Strongly inferred |
| P2 | OneShot capture taken before the mesh or its materials are streamed in | `0x00e69b20` with period 0 | One capture of nothing; no recapture until the next refresh | STRONGLY INFERRED / Strongly inferred |
| P3 | Body set's skeleton has no head socket (`BS_MOB_StraegisTitan` is the candidate; NX-32d) | `0x007f54c0` miss → `0x0060f820` | Camera aims at `Origin`; portrait framed on the feet or inside the mesh | STRONGLY INFERRED / Strongly inferred |
| P4 | Render target creation fails | `0x00e6b890` | Returns quietly | STRONGLY INFERRED / Strongly inferred (not tied to NPC data) |

None of P1-P4 raises, so none of them can stop Health, Focus or `show()`.

## Lua abort analysis

`refreshUnitFrame` calls its eight steps in a row with no `pcall`. A raise anywhere aborts the rest of that call. The stat event handler still runs on later `StatUpdated` events, so Health and Focus come back after the next stat change, except when the cause is a nil `Colors` row (R2): `onStatUpdated` reads `colors.Health` and `colors.Focus` from the same row (L159, L163) and raises on every event. A raise before step 4, however, leaves them blank (or stale) from target selection until the NPC's stats change. (ORIGINAL CLIENT VERIFIED / Original behavior verified, stock script.)

| Id | Candidate raise | Before stats? | Can the current server cause it? | Class / label |
|---|---|---|---|---|
| R1 | `createCharacterPortrait` raises | n/a (after name, level) | No. Only tolua argument types or a missing imageset raise. Neither depends on the entity. | STRONGLY INFERRED / Strongly inferred |
| R2 | `UnitFramesMod.Colors[unitHostilityToPlayer(...)]` is nil → `colors.Name` raises in `updateName` | Yes | No; see below | STRONGLY INFERRED / Strongly inferred |
| R3 | `unitName` returns a non-string → `NameText:setText(...)` tolua type error in `updateName` | Yes | Unknown. The `unitName` binding is in a region Ghidra never made a function (error string `0x0194b358`, referenced from `0x00ab9cd1`). | UNRESOLVED / Unresolved |
| R4 | `getEffectInfo(...).IconLoc` is nil → `setProperty("Image", nil)` tolua type error (L343, L359), or `TimeRemaining` / `TotalTime` is nil → arithmetic or type error (L349-350, L365-366), in `onUnitEffectsUpdate` | No (after stats, before `show`) | Unknown; depends on the effects an NPC carries | UNRESOLVED / Unresolved |
| R5 | `getUnitStat` result has no fields | No raise | `0x00aebf80` fills `id`, `current`, `max`, `min`, `baseCurrent`, `baseMax`, `baseMin` only when the stat exists. With no fields `stat.id` is nil, neither branch runs and nothing raises. A max of 0 gives NaN or inf, not an error (H-b breaks the bar, not the frame). | STRONGLY INFERRED / Strongly inferred |

### Why R2 cannot happen with the current server

- `unitHostilityToPlayer` (`0x00aeb7f0`) returns GameBeing+0x13c, or **3** when the slot has no being. (ORIGINAL CLIENT VERIFIED / Original behavior verified, decompile.)
- GameBeing+0x13c starts at **5** in the GameBeing constructor (`0x00e00830`, write at `0x00e008d6`). It changes only in `0x00dffae0`, which stores the result of `0x00dea140` and emits `Event_Entity_HostilityUpdate`. (ORIGINAL CLIENT VERIFIED / Original behavior verified.)
- `0x00dea140` returns, in order: **4** when `0x00de8540` matches the being against the player's group container (STRONGLY INFERRED: a group-member check); the **mob's aggression override** (GameMob+0x16c) when it is not 5; **1** when the being is in the set at GamePlayer+0x178; the faction-table byte at `0x019d3428` (44×44 entries, 4 bytes each, indexed player faction × 44 + being faction) unless that byte is 5; else **1 or 5** from comparing the +0x135 bytes. (ORIGINAL CLIENT VERIFIED / Original behavior verified, decompile; meanings of the group and +0x178 sets are STRONGLY INFERRED.)
- Faction-table column 10 (the faction both NY-54b templates carry), rows 0-15, holds only 1, 3 and 4. (ORIGINAL CLIENT VERIFIED / Original asset verified, bytes read from the image; rows 16-43 not read.)
- The override is the only path that copies a server value straight through. `onAggressionOverrideUpdate` (`0x00d31bd0`) stores the raw `int8` at GameMob+0x16c with no range check. `...Cleared` (`0x00d31770`) writes 5. (ORIGINAL CLIENT VERIFIED / Original behavior verified.)
- The stock `Colors` table has rows for `AggressionLevel` Friendly, Neutral, Suspicious, Hostile and Default. The server enum is `EMobAggressionLevel` 1 HOSTILE to 5 DEFAULT (`crates/entity/src/cell_entity/aggression.rs`). So the only nil-row input is an override **outside 1..5**. (STRONGLY INFERRED / Strongly inferred: the `AggressionLevel` Lua constants are registered at `0x00ad40c0` through getter stubs that were not decompiled.)
- The server sends overrides only through `MobAggression::from_level`, which drops anything outside 1..=5 (`crates/cell-catalog/src/cell/spawner/npcs.rs:199-206`). (CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed in code; not traced on the wire for this doc.)

### What fits the "portrait missing, sometimes Health and Focus too" report

- Portrait only: P1, P2 or P3. Most likely P3 for the Titan (single-component body set, no head socket per NX-32d), and P2 for anything streamed in late. (STRONGLY INFERRED / Strongly inferred.)
- Portrait and Health/Focus blank at selection: needs a raise in step 1 or 2. With R1 and R2 ruled out, R3 is the only named candidate. (UNRESOLVED / Unresolved.)
- Frame never shows: step 0 false (H-d), or any raise before step 8 on a frame that was hidden (R3 or R4). (UNRESOLVED / Unresolved.)

## Server-side avoidances (inputs for NM-A13)

| Id | Server condition | Decision | Reason | Class / label |
|---|---|---|---|---|
| S1 | Send `onAggressionOverrideUpdate` (SGWMob client method 27) only with 1..5 | **Proposed: keep, and guard with a test.** Already true. | The client copies the byte unchecked into GameMob+0x16c, and any other value makes `Colors[...]` nil and aborts the whole refresh (R2). A regression here would blank name, portrait, Health, Focus and `show` at once. | STRONGLY INFERRED / Strongly inferred (client); CURRENT CIMMERIA IMPLEMENTATION (server) |
| S2 | Give every targetable NPC a name the client resolves (nonzero `name_id` with a text row, or `onBeingNameUpdate` 17) | **Proposed, conditional on R3.** | If `unitName` returns nil for an unresolved name, `setText` raises before the stats. Sending a resolvable name removes that input. Settle with lab row X4 (`type(unitName(Unit.Target))`). | UNRESOLVED / Unresolved |
| S3 | Every effect sent for an NPC has an icon the client can resolve | **Proposed, conditional on R4.** | A nil `IconLoc` raises after the stats but before `show()`. | UNRESOLVED / Unresolved |
| S4 | Send stats and appearance before the NPC can be targeted | **Ruled out as a lever.** | The cascade already sends appearance (26) second and stats (21, 20) before the client can select (NY-54b order 9, 26, ... 21, 20). The refresh runs on a client-side mapping change, after the cascade. | CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed (NY-54b) |
| S5 | Make the client recapture a late portrait by resending something that triggers `refreshUnitFrame` | **Ruled out.** | The only server-reachable trigger is `ExperienceUpdate`, which refreshes every frame and drives the XP UI. Sending fake XP updates to fix a portrait is a side effect, not a fix. | STRONGLY INFERRED / Strongly inferred |
| S6 | Avoid the OneShot capture timing (P2) or the missing socket (P3) | **Ruled out.** | The capture mode is a Lua literal and the socket comes from the cooked skeleton. The server can only change P3 by sending a different body set, which changes how the creature looks. | STRONGLY INFERRED / Strongly inferred |

## Client fix proposal (no patch authored)

**D-NM11: APPROVED** (build and distribution; separate, versioned, reversible; Owner 2026-11-29). This section is a proposal only. NM-K06 builds it.

**NM-K06 gate**

| Item | Value |
|---|---|
| Stock Lua file | `SGWGame/Content/UI/Core/UnitFrames/UnitFrames.lua` (exact case) |
| Function to wrap | `UnitFramesMod.updateImage` |
| Fallback the frame shows on failure | `frameData.Picture` set to `set:CoreWidgets2_2 image:CircleHighlight_64` and shown. This is a stock image the same file already uses as `FactionIcons["Default"]`, so no new asset. On the next successful call, set it back to `set:CoreMaterial_UnitPortrait<ufID> image:full_image` (the stock value from L487). |
| Also wrap (recommended) | `UnitFramesMod.updateName`. On failure, set `NameText` to `frameData.Name` with the `Colors[AggressionLevel.Default]` colours. This covers the R2 and R3 raises that come before the stats; for R2 also wrap `onStatUpdated` (next row). |
| Also wrap (recommended) | `UnitFramesMod.onStatUpdated`. On failure, set the Health or Focus text to `H:`/`F:` with the plain values and skip the colour step, or fall back to `Colors[AggressionLevel.Default]` when the row is nil. Needed only for R2 (L159, L163); R2 cannot happen with the current server (S1), so this is defence in depth. |
| Also wrap (recommended) | `UnitFramesMod.onUnitEffectsUpdate`, so R4 cannot skip `ContainerWin:show()`. |
| Expected under NM-V03-2 | The fallback portrait shows while Health and Focus keep updating. |

**Shape** (following the 015 pattern; patch 008 `Dialog.lua` and `Blurb.lua` already use `pcall(createCharacterPortrait, ...)`):

- A project-written Lua block appended to the stock script by a delta. The stock lines are not edited.
- The block keeps the original function in a local, then replaces `UnitFramesMod.updateImage` with a wrapper that calls the original through `pcall`. On `false` it applies the fallback above. On `true` it restores the stock image string if the fallback had been applied.
- A guard flag (for example `UnitFramesMod.__nmPortraitWrapped`) makes the block wrap only once if the script runs twice.
- On a failure the wrapper logs once per frame and unit through the existing client log path, so a raise is visible in telemetry. It does not spam on every refresh.

**Reversible.** It ships as its own versioned patch id, separate from 015. Removing the patch from the manifest restores the stock script byte for byte. No cooked package changes.

**Known limitation.** `pcall` only catches raises. P1-P4 are silent, so the native returns normally and the wrapper has nothing to catch. A Titan that frames on `Origin` (P3), or a late mesh (P2), still shows a wrong or blank portrait under this patch. Catching those would need a native check (for example, the component pointer returned by `0x00e6a430`), and that is not a Lua-only patch. (STRONGLY INFERRED / Known limitation.)

## Open questions

| Id | Question | Settling evidence |
|---|---|---|
| Q1 | What does `unitName` return for an entity whose name id has no text row? | Decompile the undefined region near `0x00ab9cd1` (create a function there), or lab X4: `type(unitName(Unit.Target))`. |
| Q2 | Is `IconLoc`, `TimeRemaining` or `TotalTime` ever nil for an NPC effect? | Decompile `0x00aec290`; check NPC effect rows for missing icons. |
| Q3 | Does the Titan skeleton carry the Face socket name at PortraitManager+0x38? | Read the FName at +0x38 at runtime and list `BS_MOB_StraegisTitan`'s skeleton sockets from the cooked package. |
| Q4 | `AggressionLevel` constant values | Decompile the getter stubs registered at `0x00ad40c0` (`0x00a9e630`, `0x00aa2360`, `0x00a9eab0`, `0x00a9ea90`, `0x00a9e610`). |
| Q5 | Faction-table rows 16-43 for column 10 | `BYTES:` reads at `0x019d3428 + (row × 44 + 10) × 4`. |

## Correction for another doc (not edited here)

`docs/reverse-engineering/findings/respawn-lifecycle.md` (OQ-3) calls GameBeing+0x13c an "entity class tag" with values 1-4. This packet finds it is the **hostility level toward the player** (`AggressionLevel`, 1..5, default 5). It is written only by `0x00dffae0` from `0x00dea140` and read by `unitHostilityToPlayer`. The interaction-config switch at `0x00dff610` therefore switches on hostility. (ORIGINAL CLIENT VERIFIED / Original behavior verified, decompile.) That doc belongs to another owner; this is recorded as an open item for it.
