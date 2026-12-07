# NM-O05a: channels that can show encounter ownership on a stock client

> Type: RE (docs only). Packet NM-O05a. Base: origin/main `d19440fda` (the cut named `b78af6ee0`; main moved by one docs merge, #2254, which touches none of the inputs). Offline copy of `Content\UI` (449 files: 93 `.lua`, 150 `.layout`, 68 `.toc`, 35 `.imageset`, 9 `.scheme`, 94 `.int`; `UnitFrames.lua` SHA-256 prefix `DCDFDB3400B2`, O04 had `DCDFDB3400B2`, so the tree matches O04 and its line numbers hold). The client tree was not written. Not tested in the game.

Inputs: [healthbar-colour.md](healthbar-colour.md) (NM-O04), [encounter-ownership.md](../design/encounter-ownership.md) (NM-O02) § 4, § 5 and § 7, `data/client-patches/README.md` § 018, `entities/defs/`, `docs/protocol/client-method-dispatch-table.md`, and the archived decompile `docs/reverse-engineering/decompiled/14_standalone_named.c`. Paths below without a prefix are in the offline copy (`Content\UI\...`).

## 1. Question

Which channels can tell a stock 2009 client "this NPC is owned (claimed) by you, your squad, or someone else", without changing the five aggression colours, faction or AI hostility (D-NM38), and without a new opcode? For each channel: what carries the data, whether it can differ per observer, whether stock Lua can read it, and what each use would need (server change, client patch, maintainer or owner decision). This doc lists channels only; NM-O05b writes the options, and the owner decides (AD5-2).

## 2. Channel table

| Channel | What carries the data | Per observer? | Lua can read it? | Server change | Needs a client patch? | Needs a maintainer or owner decision? | Label | Evidence |
|---|---|---|---|---|---|---|---|---|
| **C1** method 27/28 aggression override | SGWMob client methods 27 `onAggressionOverrideUpdate(INT8)` and 28 `onAggressionOverrideCleared`; stored at GameMob+0x16c, ranked above generic property 6 in the hostility compute | Yes in the original (per mailbox); **no in Cimmeria today**: NA33 broadcasts 27/28 to every witness | Only as the name colour, through `unitHostilityToPlayer` | Per-observer sends | No (five values only) | **Forbidden for display by D-NM38**: it changes aggression. The original tap path applied it to the tapping squad only (`onOverrideAggressionToTappedEntities`, O04 § 2e); replaying it is AD5-2.6 (owner) | ORIGINAL CLIENT VERIFIED (handler `0x00d31bd0`, O04 § 2c); STRONGLY INFERRED (original tapper use, O04 § 2e); CURRENT CIMMERIA IMPLEMENTATION (broadcast, NA33) | O04 § 2b item 3, § 2c, § 2e; `SGWMob.def` L556-561, L674-685 |
| **C2** a client-visible entity property | `onEntityProperty(INT32 type, INT32 value)` (index 7, bound under `SGWSpawnableEntity`, so it reaches mobs) into the generic-property store; Lua gets `Events.PropertyUpdated(unitId, propType, propValue)` and reads with `getUnitProperty(unit, key)` | Yes: the server picks which clients get each send (BigWorld per-mailbox addressing) | Yes, by integer key (see § 5 b) | A new send per observer when ownership changes, and on AoI entry | Yes: stock Lua acts on no ownership key (only `Property.PVPFlag`, `TrainingPoints`, `AppliedSciencePoints`, `AccessLevel` are read) | **Needs a maintainer decision**: every existing key has a meaning. Keys 5 (`PetOwnerId`) and 6 (`MobAggression`) feed the hostility compute (O04 § 2b items 2 and 4), so using them would change the name colour and is forbidden by D-NM38. A new key (10 or above) is a new meaning on an existing message | ORIGINAL CLIENT VERIFIED (Lua event and getter use: `Core\UnitFrames\UnitFrames.lua` L173-181, L197, L492; `Core\Squad\Squad.lua` L217; binding `0x00aa0c50`); STRONGLY INFERRED (per-mailbox sends; native hop not re-traced, `duel-wire-formats.md` L266); UNRESOLVED (whether an unknown key is stored, § 5 b) | `client-method-dispatch-table.md` L102, L393; `enumerations.xml` L1723-1731 |
| **C3** a unit effect icon | A server-applied effect shown in the frame's buff or debuff row (`onUnitEffectsUpdate`, L325-385, 9 + 9 slots) with the effect's `IconLoc`, `Name` and `Description` | No for the icon: an effect sits on the entity, and every observer who gets it sees the same entry | Yes, but `getEffectInfo` exposes no source or caster (§ 5 a), so Lua cannot tell "mine" from "someone else's" | An effect type per meaning, applied to the NPC | Not for the icon itself; yes to tell mine from theirs | A seed row for the effect (owner, AD5-2.4) | ORIGINAL CLIENT VERIFIED (Lua L325-385; getter `0x00aec290`); STRONGLY INFERRED (**not deliverable for an NPC on a stock client**: the effect bar entries are created only by `onTimerUpdate` type 5 in `EffectSet` `0x00e09160`, and `onTimerUpdate` is bound under `SGWPlayer`, so a witness drops it for a mob) | `ability-client-hook-anchors.md` L217; `client-method-dispatch-table.md` L395, L403-409 |
| **C4** server chat or system text | A server message to one player, for example on a hit against an NPC another player owns, or on a refused loot | Yes (sent to one player) | Shown by the chat UI; no Lua work | A text send in the hit or loot path | No | Owner: which events speak (AD5-2.1, AD5-1 states). No original claimed/tapped/not-yours UI string was found (§ 4); text would be new Cimmeria text | ORIGINAL CLIENT VERIFIED (no string in the UI `.int` files, § 4); RECONSTRUCTED (the text itself) | § 4 |
| **C5** loot entitlement after death | Per-player loot display `onLootDisplay(EntityID, ItemList, Initial)` and the server-side eligibility filter | Yes (per player) | The loot window shows what the server sends | The loot gate of O02 § 5 (owner, or squad by loot mode) | No | Covered by AD5-1 (O02 § 9 item 3) | ORIGINAL CLIENT VERIFIED (per-player call, O02 § 7); STRONGLY INFERRED (eligibility lists, O02 § 5); EARLIEST LEGACY DATA (filtering, O02 § 7) | `SGWPlayer.def` L1200-1204; O02 § 5 "Loot" row |
| **C6** the `onUnitCombat` flash | `Events.UnitCombat`; `onUnitCombat` L311-323 flashes `FullFlash` when a tracked unit is struck by another unit and its hostility is Friendly or Default | Per observer only in the sense that each client sees the hits it witnesses | Yes: the event exposes `Unit.EffectSource` and `Unit.EffectTarget` (L314) | None | Yes, to use it for ownership (stock fires for Friendly or Default only) | Owner, if used. It shows hits, not ownership: a patch could at most guess "first hit I saw", which is not the server's ownership (D-NM36 first hit is decided on the cell) | ORIGINAL CLIENT VERIFIED (L311-323); STRONGLY INFERRED (unfit as an ownership source) | O04 § 1a |
| **C7** an overhead name or nameplate | Unknown. The client does draw an overhead name for mobs (lab note: a mob's name-id text is drawn over any `onBeingNameUpdate`) | UNRESOLVED | UNRESOLVED: no Lua or layout path; `UnitFrames.lua` is not the nameplate (D-NM38) | UNRESOLVED | UNRESOLVED | Not proposable while unresolved | UNRESOLVED (colour path, O04 § 1c; § 5 c here); STRONGLY INFERRED (an overhead name exists, lab 2026-10-05 as recorded in the dispatch table) | `client-method-dispatch-table.md` L412-416; O04 § 1c |

Notes on the table:

- **Tap state never reaches a client today.** `tappedEntity`, `tappedSquad` and `tappedSquadMembers` are `CELL_PUBLIC` (`SGWMob.def` L228-245); `Aggression` is `CELL_PUBLIC` too (L88-92). No ownership property is client-visible in the original defs. EARLIEST LEGACY DATA.
- **A stock quirk in C2.** `onPropertyUpdated` (L173-181) indexes `TrackedUnits[unitID]` while its parameter is `unitId`, so the live branch never finds a frame and a property change shows only at the next frame refresh (retarget, mapping change). ORIGINAL CLIENT VERIFIED (L173, L175); already recorded in `duel-wire-formats.md` L268. A C2 patch would have to subscribe its own handler, not rely on this one.
- **`Property` is not defined in stock Lua.** No assignment to `Property` exists in the copy, so the key table is registered natively. STRONGLY INFERRED. A patch can still pass a raw integer key to `getUnitProperty`.

## 3. Target-frame slots and stock images

`Core\UnitFrames\UnitFrame.layout` (one frame template; the module builds `MAX_UNIT_FRAMES` = 15 from it, `UnitFrames.lua` L2, L441) declares these windows. "Set by Lua" means `UnitFrames.lua` L446-487 binds it and changes it at run time.

| Window (layout line) | Type | Set by Lua? | Use as an indicator slot |
|---|---|---|---|
| `ContainerWin` (L5) | `DefaultFrameWindow_2` | Yes (show, hide, size) | Parent for a created child window |
| `FullFlash` (L12) | `StaticImage_3` | Yes (`onUnitCombat` flash) | No: shared with C6 |
| `PVPFlagContainer`, `PVPFlagImage`, `PVPFlagHighlight` (L23, L45, L36) | frame, images | Yes (`updatePVPFlag`, shown only when the frame's `ShowPVPFlag` is set) | No: owned by the PvP flag |
| `PVPFlagBackground` (L28) | `StaticImage_3` | No (static) | Decorative; no |
| `LevelContainer`, `LevelBackground`, `LevelForeground` (L55, L61, L70) | frame, images | No (static) | Decorative; no |
| `LevelText` (L79) | `StaticText_3` | Yes | No |
| `HealthMeters` (L91) | `StaticImage_3` | Yes (image L486; fill via material) | Only through the material (option C, O04 § 1b) |
| `NoCoverImage`, `LowCoverImage`, `MidCoverImage`, `HighCoverImage` (L101, L110, L119, L128) | `StaticImage_3` | Yes (`setCoverForFrame` L398-406, called from `Core\Target\Target.lua` L20) | No: owned by cover |
| `Picture` (L138) | `StaticImage_2` | Yes (portrait) | No |
| `TargetFrame` (L148), `SolidRing` (L157) | `StaticImage_2` | Bound (`TargetFrame`, L458) but never changed; `SolidRing` not bound | Static art; no |
| `NameContainer`, `NameBackgroundL`, `NameBackgroundR` (L166, L171, L179) | frame, images | No (static) | No: next to the name, whose colour D-NM38 protects |
| `NameText` (L187) | `StaticText_3` | Yes (`updateName`) | **No** (D-NM38) |
| `BuffContainer`, `DebuffContainer` (L200, L342) with `Buff1-9`, `Debuff1-9` and cooldowns | frames, images | Yes (`onUnitEffectsUpdate`) | C3 only |
| `HealthAndFocusContainer`, `HealthText`, `FocusText` (L484, L505, L515) and two backgrounds | frame, text, images | Yes (text and visibility); backgrounds static | No |

**No spare or hidden slot exists** that Lua neither drives nor uses for something else; every unbound window is static art. A Lua patch would have to create its own child window under `ContainerWin` (or reuse an image window it owns). ORIGINAL CLIENT VERIFIED (layout L5-515; Lua L446-487).

Stock images that could serve as a claimed marker (imageset and line in the copy):

| Image | Imageset (line) | Note |
|---|---|---|
| `Locked_Idle`, `Locked_Hover` | `CEGUIData\imagesets\CoreWidgets_2.imageset` (L269, L270) | A lock; nearest to "claimed" |
| `Circle`, `Circle_Highlight`, `CircleSlot_Frame_White_Glow` | `CoreWidgets_2.imageset` (L261, L357, L345) | `Circle` already backs `LevelBackground` |
| `Disk_Idle`, `Disk_Orange`, `Disk_Yellow`, `Disk_Green` | `CoreWidgets_2.imageset` (L208-211) | Used by the cover images; reuse would be confusing |
| `CircleHighlight_64`, `GlowCircle`, `LargeCircleFrame` | `CEGUIData\imagesets\CoreWidgets2_2.imageset` (L70, L46, L32) | `CircleHighlight_64` is the stock `Default` faction icon (`UnitFrames.lua` L40) |
| `AOE_Locked_Target` | `CEGUIData\imagesets\AbilityIcons001.imageset` (L19) | An ability icon; would read as an ability |

No image named for a skull, flag, tag or claim in a UI widget set; the `Skull`, `Tag` and `Tagging` hits are item icons (`ItemIcons001/002/004`). ORIGINAL CLIENT VERIFIED (imageset lines); fitness for the meaning is a design call for NM-O05b.

## 4. Original text strings

- **UI `.int` files (94 in the copy):** no hit for `tapped`, `claimed`, `not your`, `belongs to` or `another player` outside `Startup\EULA\EULA.int` (L7, L9: licence text, unrelated). `Core\Loot\Loot-layout.int` has only the loot window labels. ORIGINAL CLIENT VERIFIED, as not found by the searches performed (the `.int` files outside `Content\UI` were not searched, per the cut).
- **`db/resources/` text seeds:** the only ownership-related text is two condition-feedback monikers, 136 `CONDITION_FEEDBACK_TappedPlayersNotOnMissionStep` and 137 `CONDITION_FEEDBACK_TappedPlayersOnMissionStep` (`Texts\Seed\error_texts.sql` L107, L109; `Texts\Seed\texts.sql` L8087, L8309; `Gameplay\Types\EConditionHandlerFeedback.sql` L141-142). Their text equals the moniker name, so there is no player-facing wording. They concern mission-step credit (O02 § 7), not a "claimed by another" message. EARLIEST LEGACY DATA (Project Giza seed; not the original DB).
- Every other seed hit (content chains, dialog screens, spawn lists) is SQL comment or story dialogue, not ownership text. ORIGINAL CLIENT VERIFIED is not claimed for these; they were read as returned by the search.

So a C4 message would be new Cimmeria text: RECONSTRUCTED.

## 5. Answers to the Ghidra questions (a)-(c)

The Ghidra MCP had no running instance (one call, `list_instances`, returned none). Per the cut, headless Ghidra was not used. Answers come from the archived decompile in the repo, which is the docs step of the lookup order.

- **(a) Does the effect API expose the source or caster? No.** The `getEffectInfo` binding `0x00aa11b0` calls `0x00aec290`, which builds the returned table from the effect at slot `index - 1` of the unit's `EffectSet` (`entity+0x40`) with exactly these keys: `Name`, `Description`, `IconLoc`, `TargetCollectionMethod`, `Beneficial`, `Hidden`, `Channeled`, `Flags`, `TotalTime`, `TimeRemaining`, or `Error` on a miss. No source, caster or owner key. ORIGINAL CLIENT VERIFIED (`0x00aec290`, `14_standalone_named.c` L207061-207154; matches `effect-execution-model.md` L132). The entry itself does read `SourceID` when created (`ability-client-hook-anchors.md` L217), but it is not passed to Lua. So C3 cannot tell "claimed by me or my squad" from "claimed by someone else", except by using different effect types per meaning, which are still per entity, not per observer.
- **(b) A Lua binding that reads an arbitrary entity property by name? Not by name; by integer key, yes.** `getUnitProperty` (binding `0x00aa0c50`) takes two numbers, a unit and a key, and returns a number from `0x00aebce0`. ORIGINAL CLIENT VERIFIED (binding argument checks, `14_standalone_named.c` L188684-188711). That `0x00aebce0` reads the generic-property store through `GetGenericPropertyInt32` (`0x00e6dd30`), and whether the store keeps a key with no `GENERICPROPERTY_` name (10 or above), is UNRESOLVED: `0x00aebce0` is not in the archive and the MCP was down. No binding reading a def property by name was found in `address-map.md` or the binding annotator. UNRESOLVED (not found by the searches performed).
- **(c) A native overhead name or nameplate colour path?** UNRESOLVED. No calls were possible; O04 § 1c stands. The dispatch-table lab note (L412-416) shows an overhead name is drawn for mobs, so a native path exists, but its colour input is unknown. STRONGLY INFERRED (exists); UNRESOLVED (colour).

Ghidra calls used: 1 of 10.

## 6. Open items

| Item | Status | What would close it |
|---|---|---|
| Does `getUnitProperty` (`0x00aebce0`) read `GetGenericPropertyInt32`, and does `onEntityProperty` store an unnamed key (10+)? | Answered by NM-O07 ([c2-property-channel.md](c2-property-channel.md) §§ 3-4): yes to both; the handler stores every key and `getUnitProperty` reads it back (ORIGINAL CLIENT VERIFIED; not tested in the game) | Decompile `0x00aebce0` and the `onEntityProperty` handler (Ghidra MCP); decides whether C2 needs only a new key or more |
| Does an unknown generic-property key break anything native (other readers of the store)? | UNRESOLVED | Xrefs to `0x00e6dd30` |
| Can an NPC's `EffectSet` be filled any way other than `onTimerUpdate` type 5? | UNRESOLVED | Xrefs to the `EffectSet` insert (`FUN_015fbd50` from `0x00e09160`); if another path exists, C3 becomes possible for NPCs |
| Overhead name colour path (C7) | UNRESOLVED | Native RTTI or string search for the overhead-name draw; or a lab look (ask first) |
| Native hop `onEntityProperty` → `Events.PropertyUpdated` | Not re-traced (STRONGLY INFERRED from four Lua consumers) | Trace the handler to the `Event_UI` emit |
| C6 field layout of `Event_UI_UnitCombat` | UNRESOLVED (`ability-client-hook-anchors.md` L230) | Decompile the emitter |

Decisions this doc does not make: AD5-2 and its sub-items (owner), OD-5 (owner), a new meaning on an existing property or message for C2 (maintainer), AD5-2.6 replay of the tapper override (owner). A new opcode is refused outright by the project rules and is not a channel.

## Not tested

Not tested in the game. Static reading of an offline copy of the stock UI tree and of archived decompiles only; no client launch, lab, x64dbg or patch build. NM-C01 stays STRONGLY INFERRED; nothing here changes it.
