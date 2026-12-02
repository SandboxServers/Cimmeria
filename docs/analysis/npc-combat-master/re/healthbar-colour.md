# NM-O04: how the client colours an NPC's health bar per player

**TEST ONLY / NOT TESTED LIVE.** Static analysis only: headless Ghidra on the QA `SGW.exe` (SHA-256 `109F3077…5783`, 31,228,448 bytes; private project copy, `-readOnly`, Probe tokens), the stock UI Lua under `Working\SGWGame\Content\UI\`, and cooked `.upk` packages read with a property-tag dumper built on `tools/upk_parser.py`. No lab, no x64dbg, no live client. Nothing here was seen running. No code, seed or patch changes.

Feeds owner decision **D-NM38**. Builds on [target-frame-causes.md](target-frame-causes.md) (NM-A19, Q4 `AggressionLevel` constants, Q5 faction table), [target-frame-portrait.md](target-frame-portrait.md) (NM-A08, `unitHostilityToPlayer` and the compute order) and [encounter-ownership.md](encounter-ownership.md) (NM-O01, merged in #2166; tap properties). Prior findings reused: [npc-aggression-broadcast.md](../../../reverse-engineering/findings/npc-aggression-broadcast.md) (indices 27 and 28, handler `0x00d31bd0`) and [pet-client-contract.md](../../../reverse-engineering/findings/pet-client-contract.md) (`0x00e6dd30` = `GameEntityBase__GetGenericPropertyInt32`).

Each finding carries a C2 label and a C18 class, written `LABEL / class`. C15 search statuses are quoted as written in the contract.

## Goal being tested

Owner § 11: green for an NPC I may fight; red for one fighting me or claimed by me; grey for one another player has claimed. Aggro is not ownership, and faction does not change.

## Verdict for D-NM38

D-NM38 stays an owner decision (BlockedDecision in the ledger). This verdict is evidence for it, not the decision; D-NM29 owner review applies before any patch ships.

**`patch needed`.** The stock client has no grey (tapped-by-other) state, and the health-bar fill never changes colour with hostility at all. Only the **name text** changes colour, from five fixed rows.

- Patch target: client UI Lua `UnitFrames.lua` (module `UnitFramesMod`), the `Colors` table (L10-34) and the two readers `updateName` (L222-232) and `onStatUpdated` (L145-171). Change: add a sixth row keyed by a new level value (for example 6 = "claimed by another") with a grey Name colour, give the rows distinct Health colours, and, for a coloured bar fill, set the meter material's `AlertColor` and `M_HealthAlert` from `onStatUpdated` with `setMaterialVectorProperty` and `setMaterialScalarProperty`. No `SGW.exe` change is required for the value to reach Lua (see [Step 5](#step-5-verdict)). D-NM29 applies.
- What works with **no patch**, if the owner accepts the name colour instead of the bar: per-player red and green name text through the mob's `onAggressionOverrideUpdate` (SGWMob client method 27) or `onAggressionOverrideCleared` (28). Grey cannot be shown; yellow (3) or orange (2) is the closest stand-in. The colour shows after the next retarget or frame refresh, not live; see Step 2c.

| Step | Answer | Label / class |
|---|---|---|
| 1. Colour paths | One: `UnitFrames.lua`, shared by the target, party and self frames. Name text from `Colors[unitHostilityToPlayer(id)].Name`; Health and Focus text are constant; the bar fill is a fixed material. No nameplate path found. | ORIGINAL CLIENT VERIFIED / Original client asset verified (Lua, material); UNRESOLVED / Unresolved (nameplates) |
| 2. Per-observer input | Yes. The hostility value is computed per local player by `0x00dea140`; two of its inputs come from per-client messages the server addresses to chosen players. | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified (per-observer compute); STRONGLY INFERRED / Strongly inferred (server addressing) |
| 3. Grey as an original state | No. Five rows only, none grey or tapped. | ORIGINAL CLIENT VERIFIED / Not implemented in the inspected original build |
| 4. Server data per colour | Level 1 = red name; 4 or 5 = green name; 3 = yellow; 2 = orange; sent per observer with method 27. | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified (client side); STRONGLY INFERRED / Strongly inferred (server recipe) |
| 5. Verdict | `patch needed` (above). | STRONGLY INFERRED / Strongly inferred |

## Step 1: colour paths

### 1a. The unit-frame module (target, party, self)

`Content\UI\Core\UnitFrames\UnitFrames.lua` (501 lines, SHA-256 prefix `DCDFDB3400B2`, stock) drives every unit frame: the self frame, the target frame and the six party frames. ORIGINAL CLIENT VERIFIED / Original client asset verified.

- **`Colors` table, L10-34.** Five rows keyed by the `AggressionLevel` constants (Hostile 1, Suspicious 2, Neutral 3, Friendly 4, Default 5; values per NM-A19 Q4). Each row has `Name`, `Health` and `Focus`.

  | Row | Name | Health | Focus |
  |---|---|---|---|
  | Hostile (1) | `FFFF0000` red | `FF00FF00` green | `FF00FFFF` cyan |
  | Suspicious (2) | `FFFF8C00` orange | green | cyan |
  | Neutral (3) | `FFFFFF00` yellow | green | cyan |
  | Friendly (4) | `FF00FF00` green | green | cyan |
  | Default (5) | `FF00FF00` green | green | cyan |

  ORIGINAL CLIENT VERIFIED / Original client asset verified.
- **`updateName`, L222-232.** Sets the frame's name text colour to `Colors[unitHostilityToPlayer(id)].Name`. This is the only hostility-driven colour on screen. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- **`onStatUpdated`, L145-171.** Sets the Health and Focus *text* colour from the same row's `Health` and `Focus` entries (always green and cyan), and sets the bar fill with `setMaterialScalarProperty("CoreMaterial_UnitHealthMeters"..id, 'M_Health' or 'M_Focus', current/max)`. The fill amount changes; its colour does not. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- **`onUnitCombat`, L310-322.** A full-frame flash when a Friendly or Default unit is struck. A flash, not a colour state. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- **L486.** The meter image is `set:CoreMaterial_UnitHealthMeters<i> image:full_image`. ORIGINAL CLIENT VERIFIED / Original client asset verified.

### 1b. The meter material

- `TaharezLook.scheme` L61-75: `CoreMaterial_UnitHealthMeters1..15` all use `UI_UnitMeters_MI.material`. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- `CookedPC\UI\CEGUIData\packages\SGW_UI.upk`: `UI_UnitMeters_MI` is a `MaterialInstanceConstant` with scalar overrides `M_Health` 1.0, `M_Focus` 1.0, `M_HealthAlert` 0.0, `M_FocusAlert` 0.0, parent `UI-Unlit_E_TargetStatsMeters`, and no vector (colour) override. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- `CookedPC\Packages\ParentMaterials.upk`: `UI-Unlit_E_TargetStatsMeters` has one vector parameter, `AlertColor`, default (1,0,0,1) red, plus scalars `BackOpacity` 0.5, `M_Health`, `M_Focus`, `M_HealthAlert`, `M_FocusAlert`, and textures `TargetStatsMeters` and `TargetStatsMeters_Mask`. The fill colour therefore comes from the texture and graph, not from a per-unit parameter. ORIGINAL CLIENT VERIFIED / Original client asset verified.
- No stock Lua sets `M_HealthAlert`, `M_FocusAlert` or `AlertColor` on the unit-frame meters `CoreMaterial_UnitHealthMeters<i>` (only Bandolier touches `M_BackOpacity`). `SelfStatus.lua` L328-342 does set `M_HealthAlert` and `M_FocusAlert` (built as `propName.."Alert"`, 1 at or below 30%) on the separate self-status material `CoreMaterial_SelfStatus_Large`, which a literal search for the name does not find; whether `UI_SelfStatus_LG_MI` shares the parent material was not checked: UNRESOLVED / Unresolved. So `AlertColor` is unused on the unit-frame meters. ORIGINAL CLIENT VERIFIED / Original client asset verified. How `M_HealthAlert` mixes `AlertColor` into the fill was not traced through the material graph: UNRESOLVED / Unresolved.
- `setMaterialVectorProperty` is a stock Lua binding (used by `ActionButtons.lua` L258, L362, L375), so a Lua-only patch can drive `AlertColor`. ORIGINAL CLIENT VERIFIED / Original client asset verified.

### 1c. Nameplates and overhead names

No overhead nameplate or floating-name colour path was found. UNRESOLVED / Unresolved; C15 `not found by the searches performed`, not `not searched exhaustively` for the trees named:

- UI Lua and layouts under `Content\UI\`: no `Nameplate`, `NamePlate`, `Overhead` or `FloatingName`.
- `SGW.exe` strings (ASCII and UTF-16): no `Nameplate`, `NamePlate`, `NameColor`, `HostileColor`, `Tapped`/`tapped`, `HealthBar`, `HealthMeter`, `HealthAlert` or `AlertColor`; `Overhead` only in unrelated text; one UTF-16 `M_Health`, not cross-referenced.
- Script packages (`FRScript` and `CookedPC\Script` `.u`): only the stock `Engine.u` `TeamColor`; no `Hostil`, `Aggression`, `NameColor`, `Nameplate` or `DrawName`.

A native (C++ or UnrealScript HUD) nameplate keyed by a name not in this list is not excluded.

## Step 2: per-observer inputs

### 2a. The value the Lua reads

`unitHostilityToPlayer(id)` (binding `0x00aa0b10` → `0x00aeb7f0`) returns GameBeing+0x13c, or 3 when the slot has no being (NM-A08). ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified.

### 2b. How +0x13c is computed: `0x00dea140(being)`

Read from the disassembly in full. Each check runs in this order; the first that returns wins. ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified for the control flow; the meanings marked are inferred.

1. Take the local player as a GamePlayer (dynamic cast of `0x00c66ad0()`+0x8c → +4).
2. If `0x00de8540(player, being)` is true, return **4** (Friendly). `0x00de8540` looks the being's id up in the map at entity-manager+0x6c, then its `GENERICPROPERTY_PetOwnerId` (generic property 5) owner id the same way. Meaning: the being, or its owner, is in the local player's group or party set. STRONGLY INFERRED / Strongly inferred.
3. If the being is a GameMob and `mob+0x16c != 5`, return `mob+0x16c`. This is the override written by `onAggressionOverrideUpdate`.
4. Read `GetGenericPropertyInt32(being, 6)`. If the local player's byte +0x135 is 0, the being is a GameMob, and that value is not 5, return it. Generic property 6 is `GENERICPROPERTY_MobAggression` (`enumerations.xml:1728`).
5. If the being's id (+0xc) is in the set at player+0x178 (`0x00dfddb0` returns a count), return **1** (Hostile). What fills that set was not found: UNRESOLVED / Unresolved. A likely candidate is a "beings in combat with me" set.
6. If either the player's or the being's byte +0x135 is 0, read the faction table `0x019d3428[player+0x134][being+0x134]` (44×44); if it is not 5, return it.
7. Otherwise return 5 when the two +0x135 bytes match, else 1.

The +0x135 byte gates items 4, 6 and 7 like a PvP side or alignment flag; its meaning is UNRESOLVED / Unresolved.

### 2c. When +0x13c is recomputed

- `onAggressionOverrideUpdate` (`0x00d31bd0`, `GameMob.cpp`) stores the INT8 at +0x16c **with no range check**, then calls `0x00e6e330(this, 1)`. `onAggressionOverrideCleared` (`0x00d31770`, force-created for this read) stores 5 and makes the same call. ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified.
- `0x00e6e330` with argument 1 calls the entity's vtable slot +0x2c. In the GameMob vtable at `0x019bbb34`, slot 11 (`0x019bbb60`) is `0x00dffae0`. ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified.
- `0x00dffae0` calls `0x00dea140`; if the result differs from +0x13c it stores it, refreshes the actor, and emits `Event_Entity_HostilityUpdate {entityId, old, new}` (RTTI at VA `0x01e59148`, referenced only from `0x00dffb43`). ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified. `UnitFrames.lua` subscribes no hostility event (L492-499) and calls `updateName` only from `refreshUnitFrame` (L108, L247, L412), so a live recolour of the current target is NOT expected without a patch: ORIGINAL CLIENT VERIFIED / Original client asset verified for the Lua; whether a native event reaches the Lua another way is UNRESOLVED / Unresolved.
- `0x00e6e330` then recomputes the interaction flags (+0x54 bits `0x200000`/`0x400000`/`0x800000` from `0x00e719d0`) and emits `Event_Entity_InteractionUpdate`. Whether those flags read +0x13c, so that a Friendly 4 would block attacking, is UNRESOLVED / Unresolved.
- Whether an `onEntityProperty(6, …)` arrival also calls slot 11 was not traced: UNRESOLVED / Unresolved. Until it is, item 4 of Step 2b's input may only take effect at the next recompute.

### 2d. Which inputs are per observer

| Input | Per observer? | How it reaches the client | Label / class |
|---|---|---|---|
| Group or pet-owner membership (→ 4) | Yes, by construction (the local player's own set) | Squad and pet messages | STRONGLY INFERRED / Strongly inferred |
| Override +0x16c | Yes | SGWMob client method 27 or 28, sent by the server only to the clients it chooses | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified (client handler); STRONGLY INFERRED / Strongly inferred (server sends only to chosen clients, BigWorld per-mailbox addressing) |
| Generic property 6 | Yes | `onEntityProperty(6, level)`, also per mailbox | STRONGLY INFERRED / Strongly inferred (see below) |
| Set at player+0x178 (→ 1) | Yes (the local player's own set) | UNRESOLVED | UNRESOLVED / Unresolved |
| Faction table, +0x135 compare | Per pair of factions, not per encounter | Entity creation data | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified (table read); STRONGLY INFERRED / Strongly inferred (the source is entity creation data) |

**Dispute note for generic property 6.** [npc-aggression-broadcast.md](../../../reverse-engineering/findings/npc-aggression-broadcast.md) (NA33) and NA13 record that no client consumer of `onEntityProperty` type 6 was found. Step 2b item 4 shows `0x00dea140` reading generic property 6 through `0x00e6dd30`, the same getter that [pet-client-contract.md](../../../reverse-engineering/findings/pet-client-contract.md) ties to `onEntityProperty(5)`. So a consumer does exist, gated on the player's +0x135 byte and ranking below the override. The read is ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified; that `onEntityProperty(6)` writes the store it reads is STRONGLY INFERRED / Strongly inferred. Not reconciled here; flagged for NA33's owner. NM-A08's compute order (target-frame-portrait.md L87) omits item 4 of Step 2b; this file's order supersedes it.

### 2e. Tap state

The O01 tap properties (`tappedEntity`, `tappedSquad`, `tappedSquadMembers`) are `CELL_PUBLIC` and never reach a client. The only client-visible tap effect in the original defs is `onOverrideAggressionToTappedEntities` → `overrideAggression` → client method 27 to the tapping squad ([encounter-ownership.md](encounter-ownership.md) steps 1-2). So the original design coloured a claimed mob **for the claimers only**, through the override. STRONGLY INFERRED / Strongly inferred (the defs chain is EARLIEST LEGACY DATA; no original server code was read).

## Step 3: is grey an original state?

No. The `Colors` table has five rows, keyed 1..5, and none is grey or tapped. Grey `FFC8C8C8` appears in the UI Lua only in `Greet.lua` (one hit), unrelated to unit frames. No `Tapped` string was found in `SGW.exe`, the UI Lua or the script packages by the searches performed. ORIGINAL CLIENT VERIFIED / Not implemented in the inspected original build; C15 `confirmed missing from the inspected sources` for the stock UI Lua tree (all `Colors` rows read); `not found by the searches performed` for the QA `SGW.exe` strings and the script `.u` packages (string scans, no cross-references).

## Step 4: server data per colour, without a patch

Only the name text changes. All sends are per observer.

| Wanted (owner § 11) | Send to that player | Resulting name colour | Label / class |
|---|---|---|---|
| Red: fighting me or claimed by me | method 27 `onAggressionOverrideUpdate(1)` | red | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified |
| Green: I may fight | method 28 `onAggressionOverrideCleared()` (falls back to items 4-7 of Step 2b) or method 27 with 5 | green only if items 4-7 of Step 2b give 4 or 5; the faction table was read only for column 10 (the faction both NY-54b templates carry), where it holds 1, 3 or 4 (NM-A19 Q5), so a mob whose table value is 1 stays red; other columns were not read | ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified |
| Green, forced | method 27 with 4 (Friendly) | green, but Friendly also drives the hit flash and may change interaction (Step 2c, UNRESOLVED) | STRONGLY INFERRED / Strongly inferred |
| Grey: claimed by another | not available; nearest is method 27 with 3 (yellow) or 2 (orange) | yellow or orange | ORIGINAL CLIENT VERIFIED / Not implemented in the inspected original build |

A value of 5 sent through method 27 does not stick: item 3 of Step 2b only returns the override when it is not 5, so 5 behaves like a clear. ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified.

Current Cimmeria sends methods 27 and 28 from `set_aggression`, the console `.aggression` command, NPC AI, and AoI replay (NA33). Today these are broadcast to every witness, not per observer, and Cimmeria has no tap state (O01). CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria implementation, as recorded in NA33 and O01; not re-read here.

## Step 5: verdict

**`patch needed`** for the owner's goal as written (a grey state, and a health-bar colour).

- Function: `UnitFramesMod.updateName` and `UnitFramesMod.onStatUpdated` with the `Colors` table in `Content\UI\Core\UnitFrames\UnitFrames.lua`.
- Change: add a sixth `Colors` row (key 6 suggested) with a grey `Name`; give rows their own `Health` colours; optionally tint the fill by setting `AlertColor` and `M_HealthAlert` on `CoreMaterial_UnitHealthMeters<id>` in `onStatUpdated`, and call `updateName` for the tracked frames when hostility changes (a subscription or a refresh from `onPropertyUpdated`), because stock Lua has none.
- Why no `SGW.exe` change: `0x00d31bd0` stores any INT8 unchecked, `0x00dea140` returns it (any value but 5), and `unitHostilityToPlayer` returns +0x13c unchanged, so 6 reaches Lua as is. ORIGINAL CLIENT VERIFIED / Original executable behaviour statically verified for the path; that nothing else breaks on 6 is UNRESOLVED / Unresolved (other +0x13c readers, the interaction flags).
- Hazard: the **stock** Lua indexes `Colors[6]` as nil, so a server must never send 6 to an unpatched client. STRONGLY INFERRED / Strongly inferred (the Lua error itself was not run).
- D-NM29 applies to distributing the patch.

The no-patch fallback (red and green name text, yellow for "claimed by another") is in [Step 4](#step-4-server-data-per-colour-without-a-patch) for the owner to weigh.

## Open items

| Item | Status | What would close it |
|---|---|---|
| Who fills player+0x178 (→ Hostile) | UNRESOLVED | Xrefs to the insert routine of the `0x00dfddb0` container, or an x64dbg write watch |
| Meaning of byte +0x135 | UNRESOLVED | Find its writer; compare with `GENERICPROPERTY_PvPFlag` (4) |
| Does `onEntityProperty(6)` trigger a recompute? | UNRESOLVED | Trace the generic-property handler for a slot-11 call |
| Do the interaction flags read +0x13c (does Friendly block attack)? | UNRESOLVED | Decompile `0x00e719d0` |
| How `M_HealthAlert` mixes `AlertColor` into the fill | UNRESOLVED | Read the `UI-Unlit_E_TargetStatsMeters` expression graph |
| Native nameplate under another name | UNRESOLVED | Wider string and RTTI search, or a lab look at an NPC overhead |
| Does a hostility change repaint the current target's name without a retarget? | UNRESOLVED (stock Lua has no subscription) | Lab check: send method 27 and watch the target name colour (ask first) |

## Evidence index

| Address or file | What |
|---|---|
| `0x00dea140` | Hostility compute, per local player |
| `0x00de8540` | Group or pet-owner check (→ 4) |
| `0x00e6dd30` | `GameEntityBase__GetGenericPropertyInt32` (keys 5 and 6 here) |
| `0x00dfddb0` | Count lookup in the set at player+0x178 |
| `0x00dffae0` | GameMob vtable slot 11: recompute, emit `Event_Entity_HostilityUpdate` |
| `0x019bbb34` | GameMob vtable base |
| `0x00e6e330` | Post-update refresh: slot 11, interaction flags, `Event_Entity_InteractionUpdate` |
| `0x00d31bd0` / `0x00d31770` | `onAggressionOverrideUpdate` / `...Cleared` handlers |
| `0x00aa0b10` → `0x00aeb7f0` | `unitHostilityToPlayer` binding |
| `0x019d3428` | Faction table, 44×44 dwords |
| `UnitFrames.lua` L10-34, L145-171, L222-232 | `Colors`, `onStatUpdated`, `updateName` |
| `SGW_UI.upk` `UI_UnitMeters_MI`; `ParentMaterials.upk` `UI-Unlit_E_TargetStatsMeters` | Meter material and its parameters |
