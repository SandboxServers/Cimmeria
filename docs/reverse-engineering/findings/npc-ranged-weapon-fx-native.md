# NPC ranged weapon FX: native weapon-slot and stance inputs (NY-05)

> Campaign npc-combat-v1-2, packet NY-05. Static analysis of `SGW.exe` with headless Ghidra (`tools/re/ghidra-headless/Probe.java`), 2026-11-28. Nothing here was traced live; every client claim is static unless marked otherwise.

Abilities 559 and 584 play `KIS-SA_Burst_Source` and `KIS-SA_Sing_Source`. Both run `SeqAct_ComponentSlotData` -> `SeqAct_ComponentSlotAttachment` before the muzzle flash, tracer and recoil, and the chain advances on the slot node's `Loaded` pin (`npc-attack-presentation.md`, "The client's path for `onSequence`"). This finding answers what those native nodes read on the Source pawn, what feeds the three stance bytes `pawn+0x3d0..0x3d2`, where `getAmmoType` comes from, and whether a target or melee range is needed first.

Evidence classes follow `docs/analysis/npc-combat-v1-2/README.md`: ORIGINAL CLIENT VERIFIED (OCV), EARLIEST LEGACY DATA (ELD), CURRENT CIMMERIA IMPLEMENTATION (CCI), STRONGLY INFERRED (SI), RECONSTRUCTED, UNRESOLVED.

## Class anchors

| Class | vtable | Activated (slot 85) | DeActivated (slot 86) | Class |
|---|---|---|---|---|
| `USeqAct_ComponentSlotData` | `0x019cc2a4` | `FUN_00dcbba0` | `FUN_00dc9fc0` | OCV |
| `USeqAct_ComponentSlotAttachment` | `0x019cc12c` | `FUN_00dcb710` | inherited `USequenceOp__vfunc_86` (`0x006a1370`) | OCV |
| `USeqAct_GetAmmoType` | `0x019cc41c` | `FUN_00dca660` | `FUN_00dc8e30` (empty `return`) | OCV |

Slots 85 and 86 are the only class-specific entries past the `UObject`/`USequenceOp` block (slots 1 and 2 are the class-info and serialise overrides). Slot 85 calls `USequenceAction__vfunc_85` first, the super call of `Activated()`; slot 86 is `DeActivated()`, which a non-latent UE3 action runs straight after. Naming them Activated/DeActivated is SI from UE3 layout; the addresses are OCV. Strings `SeqAct_ComponentSlotData` (`0x019cb8a6`) and `SeqAct_GetAmmoType` (`0x019cb9e6`).

## Q1. How the slot nodes find the weapon, and what fires `Loaded`

### The pawn-side slot map

The nodes never touch an item, the inventory or an entity field. They read two tables on the `ASGWGamePawn` that the appearance pipeline builds. OCV:

- `pawn+0x3c4` / `+0x3c8`: the pawn's applied component records (a `TArray` of pointers). Each record holds a variant array at `+0x40` (count `+0x44`, stride `0x5c`); a variant carries a list of selector ids at `+0x04`/`+0x08`, and the variant whose list contains `pawn+0x3c0` is the active one (`FUN_00e7bcf0`, `FUN_00dcb710`, same loop).
- `pawn+0x410`: a name-keyed map of slot data. `FUN_00e7bcf0` rebuilds it: it clears the map (`FUN_00e7cd20`), resets the index array at `+0x41c`/`+0x420` to `-1`, then for each record in `+0x3c4` takes the active variant and, for each of its slot entries (`variant+0x50`, count `+0x54`, stride `0x10`; name wstring at `+0`, data object at `+0x0c`), inserts or finds the key `data+0x40` (`FUN_00ba1f30` find, `FUN_00e7cc90` insert) and adds the data (`FUN_00e7caf0`).
- `FUN_00e7bcf0` has one caller: `0x00ec0950` inside `FUN_00ec0840`, the appearance ApplyToPawn step. The same function writes `pawn+0x3d2` at `0x00ec08e5` (`animation-system.md`). So the slot map is rebuilt every time an appearance job lands on the pawn. OCV.
- `ASGWGamePawn` constructor `FUN_00e7d000` zero-initialises the containers from `+0x3d4` (`param_1[0xf5]`) to `+0x440`; destructor `FUN_00e7d130`. OCV.

What `pawn+0x3c0` holds, and who writes it, is UNRESOLVED (not one of the bytes NX-07 named; no writer found in this pass).

### `SeqAct_ComponentSlotData::Activated` (`FUN_00dcbba0`)

OCV, from the decompile:

1. Clears bit 0 of `this+0xf4` (the "found" flag), calls the super `Activated`.
2. Collects the objects bound to the variable link `L"Target"` (`FUN_006b5ac0`). In these scripts that variable is the Source pawn, not the entity's combat target.
3. Skips any object that is not an `ASGWGamePawn` (class from `FUN_00e7bf80`, assert `"ReturnClass"` at `SGWGamePawn.cpp:0xe`; the check walks the class super chain at `+0x34`/`+0x3c`).
4. Looks up the node's first string property (`this+0xdc`/`+0xe0`, an `FString`; the slot key) in `pawn+0x410` (`FUN_00ba1f30`). No entry: nothing is written and the flag stays clear.
5. With an entry, uses the second string property (`this+0xe8`/`+0xec`) to select data items (`FUN_00dced30`). For each item whose input-link byte (`item+0x3c`) is 0 or names an input link with an impulse, it sets the found flag and writes the output variables, by link name (wide strings at `0x019cbce8..0x019cbd44`): `Float` (`item+0x4c`), `Object`, `String` (`item+0x50`/`+0x54`), `Name` (`item+0x5c`/`+0x60`), `Recoil`, `Vector` (`item+0x6c..+0x74`), `Name2` (`item+0x64`/`+0x68`). An item tied to an input link clears that impulse and stops the scan. Assert `"InputLinks.Num() <= ESeqEvent_MAX"` at `SGWSequences.cpp:0x392`.

### `SeqAct_ComponentSlotData::DeActivated` (`FUN_00dc9fc0`)

OCV: if the found flag (`this+0xf4` bit 0) is set it activates `OutputLinks[0]`, otherwise `OutputLinks[1]` (`this+0x98` is the `OutputLinks` data, stride `0x34`, impulse bit 0 of `+0x18`, skipped when the link is disabled, bit 1, or disabled-for-map-check, bit 2 with `g_dwMapCheckDepEnabled`).

So **`Loaded` fires exactly when the Source pawn's `pawn+0x410` map holds the node's slot key**. That `Loaded` is `OutputLinks[0]` is SI: the link names live in the script class defaults in `SGWGame.u` (compressed, not read here), and NY-04's dump names the pin the chain uses `Loaded`. The second link's name is UNRESOLVED.

### `SeqAct_ComponentSlotAttachment::Activated` (`FUN_00dcb710`)

OCV: runs only when `InputLinks[0]` has an impulse. For each `Target` object it casts to `ASGWGamePawn` (`FUN_00d404b0`), needs a mesh component at `pawn+0x34c` with a skeletal mesh at `+0x294`, then walks `pawn+0x3c4` to the active variant (as above) and matches the node's slot key (case-insensitive `_wcsicmp`) against three lists on it:

- `variant+0x2c` (stride `0x50`): component attached to the mesh (`FUN_0060ae80` against two component classes, `DAT_01ee2e30` then `DAT_01ee2e90`) -> writes object var `Mesh` (`0x019cbc68`);
- `variant+0x38` (stride `0x2c`): attached component of class `DAT_01ee325c` -> `Particle` (`0x019cbc74`);
- `variant+0x20` (stride `0x14`): a material in the mesh's material list (vfunc `+0x200`, count `+0x28c`) -> `Material` (`0x019cbc88`).

It chooses no output link itself (slot 86 inherited), so it does not gate the chain; a miss leaves the variables empty, so the emitter and recoil nodes get nothing to attach to. The component classes behind the three `DAT_` pointers are UNRESOLVED (SI: static mesh, skeletal mesh and particle system components, from the variable names).

### What this means for an NPC

The weapon a slot node sees is the `WP-*` component in the pawn's applied appearance, nothing else. For an NPC that component arrives only in `BeingAppearance` (README F2a; `crates/wire/src/mercury/aoi/create.rs:419-451`, CCI). If the component's variant for the current `pawn+0x3c0` carries no slot entry with the script's key, `Loaded` does not fire. Whether a given `WP-*` prefab carries that key is a content question for the package dump (NY-04), not the binary.

## Q2. Writers of `pawn+0x3d0..0x3d2` and the messages behind them

Instruction scans for every store to the three offsets (OCV):

| Byte | Only writer | Value | Source |
|---|---|---|---|
| `0x3d0` combat | `FUN_00e79fc0` (stores at `0x00e79fdc`, `0x00e79fef`, `0x00e79ffa`, `0x00e7a001` cover both bytes) | `2 - (FUN_00dff430(gb) != 0)`: 1 in combat, 2 not; 2 with no `GameBeing` | `FUN_00dff430` tests `BSF_InCombat` in the state field, set by `onStateFieldUpdate` |
| `0x3d1` melee distance | `FUN_00e79fc0` (same four stores) | `2 - (FUN_00dff880(gb) != 0)`: 1 in melee range, 2 not | `FUN_00dff880`, below |
| `0x3d2` weapon category | `FUN_00ec0840` (`0x00ec08e5`) | `proxy+0x34`, default 4 | `FUN_00ebe840` sets `proxy+0x34 = job[0x1e]` from the appearance job, i.e. from `BeingAppearance` |

Readers: `FUN_00e7b4c0` (the stance filter, `creature-animation-path.md`) and `FUN_00e92350`. OCV.

### The melee test `FUN_00dff880`

OCV: with `pawn = gb+8`, it returns 0 unless `pawn+0x3b4 == 0` and a target actor exists at `pawn+0x3b0`, else `pawn+0x3ac` (non-null and not the pawn). It returns 1 when the squared distance between the two actor locations (`+0xdc/+0xe0/+0xe4`) is at most `(gb+0x150)^2`.

The four inputs (all OCV unless noted):

- **`gb+0x150` melee range**: written by the `onMeleeRangeUpdate` handler `FUN_00e01b80` (property `"range"`, assert `GameBeing.cpp:0x2a4`) as `(float)(int)(range * 100.0f)` (`DAT_018cad90` = `00 00 c8 42`). Client method 22, `INT32 range` (`client-method-dispatch-table.md:129`). The ×100 makes the wire value metres and the stored value Unreal units (SI). Its default before any message is NX-07 U2, still UNRESOLVED.
- **`pawn+0x3ac` target**: the `onTargetUpdate` handler is `FUN_00e018b0` (property `"TargetId"`, assert `GameBeing.cpp:0x26a`; registered with the other `GameBeing` handlers in `FUN_00e02ab0`; event name from `register_NetIn_onTargetUpdate` `0x00d85120`; RTTI `MemberCallback<GameBeing, Event_NetIn_onTargetUpdate>` `0x01e59d70`). For the local player it forwards to `FUN_00de9ae0` (the player target path, which also ends in `FUN_00e003c0`). For any other being it stores the id at `gb+0xfc` and resolves it through `FUN_00dffe50` to `FUN_00dff770`, which writes `pawn+0x3ac = target_being+8` (its pawn), or 0 when the id has no `GameBeing`. Client method 16, `INT32 TargetId` (`client-method-dispatch-table.md:116`).
- **`pawn+0x3b0` target**: written by `FUN_00dff7d0` through `FUN_00e00400` (id kept at `gb+0x100`). Callers `FUN_00d01c50`, `FUN_00d00bd0`, `FUN_00d03b50` sit in the `SequenceManager` address range next to the `onSequence` handler `FUN_00d05790`; that this is the sequence's `TargetID` is SI, not decompiled here. Also cleared at `0x00dff5b7` and by `FUN_00e7d2c0` (pawn vfunc at `0x019e05bc`, zeroes `+0x3ac`/`+0x3b0` unless flag `0x200`).
- **`pawn+0x3b4` ground target**: `FUN_00e00490`, called only from the local targeting code (`SGW_ETargetType_TargetGround` `0x00dea330`, `FUN_00dea490`, `FUN_00dca0d0`, `FUN_00dca150`). No server message feeds it; for an NPC it stays 0, which is what the melee test wants.

### When the bytes are recomputed

`FUN_00dff930` is registered in `FUN_00e02ab0` on a recurring event (`FUN_00e04360`). It does nothing unless `pawn+0x3b0`, `+0x3ac` or `+0x3b4` is set; then it reruns the melee test and calls the stance filter `FUN_00e7b4c0` when the result differs from `gb+0x154`. So with no target the melee byte is never re-evaluated by this poll and `0x3d1` stays 2 ("not in melee range") wherever the stance filter last ran. OCV for the code; the event's cadence (per tick or per position update) is UNRESOLVED.

## Q3. Where `getAmmoType` comes from

`SeqAct_GetAmmoType::Activated` (`FUN_00dca660`), OCV:

1. For each `Target` object that is an `ASGWGamePawn`, reads the entity id at `pawn+0x1b4`, looks it up (`FUN_00dd0de0`) and casts to `GameEntity`.
2. If the global `DAT_01eb082c` is 0, the ammo index is `FUN_00e6dd30(entity, 3)`. The `3` is a literal: bytes from `0x00dca753` are `83 3d 2c 08 eb 01 00` (`cmp [0x01eb082c],0`), `75 0d`, `6a 03` (`push 3`), `8b c8`, `e8 ..` (`call FUN_00e6dd30`). If the global is set it uses a byte on the node (`this+0xe8`) instead; what sets that global is UNRESOLVED.
3. `FUN_00e6dd30` is a `std::map<int,int>` find (`FUN_00e221a0`, the same find `EntityManager` uses) on the entity's property map at `entity+0x44`, returning the value at `node+0x10`, or 0 when the key is absent. Key 3 is `GENERICPROPERTY_AmmoTypeId` (`weapon-ammo-pipeline.md:33`), the property `onEntityProperty(3, N)` carries (`inventory-state-machine.md:175`). That the property handler fills `entity+0x44` is SI: the key and the shared map shape match, but the `GameEntity` property handler itself was not decompiled (`FUN_00dd29d0` is the `EntityManager` front end, which queues per entity).
4. An index outside `[0, count)` of the node's name array (`this+0xec`, count `this+0xf0`, stride `0xc`) becomes 0. It copies the name into the output string, then activates `OutputLinks[0]` and `OutputLinks[index + 1]`.

So the node reads an entity property, not the inventory. `getAmmoTypes` / `getCurrentAmmoType` for the player UI (`ammo-system.md`, `FUN_00add4a0`, `FUN_00ad8f10`) read the player's container cache; this node does not.

**An NPC can have an ammo type without an inventory**: the server only has to send `onEntityProperty(GENERICPROPERTY_AmmoTypeId, N)` for it. Without one the lookup returns 0 and the node takes its first ammo branch. SI for the end-to-end effect (static only; not lab-tested).

## Q4. Is `onTargetUpdate` or `onMeleeRangeUpdate` needed before a weapon sequence plays?

No, for the sequence to start and for the slot nodes to fire. OCV for the nodes, from their decompiles: `FUN_00dcbba0`, `FUN_00dc9fc0`, `FUN_00dcb710` and `FUN_00dca660` read only the Kismet `Target` variable, `pawn+0x410`, `+0x3c0`, `+0x3c4`, `+0x34c` and `pawn+0x1b4` with the entity property map. None reads `pawn+0x3ac`, `+0x3b0`, `+0x3b4` or `gb+0x150`. The `onSequence` play gates (`npc-attack-presentation.md`) need a Source entity and pawn, not a target.

The two messages matter only for the stance bytes: without a target `0x3d1` is 2, so the stance filter picks the "not in melee range" `BodyStances` entries. That changes which AnimSets the pawn has (NX-07), which can make an animation node in the same script find nothing to play. Whether a specific ranged sequence then looks wrong is SI and needs a lab check. Other nodes in the 559/584 scripts that read the entity's target are outside this packet (NY-04).

## Server inputs

| Input | What the client needs | What the server sends today | Class |
|---|---|---|---|
| `BeingAppearance` (bodySet, components) | A `WP-*` component whose active variant carries the slot key the script asks for; it fills `pawn+0x3c4` / `+0x410` and sets `0x3d2` | Sent on create for humanoid NPCs with the template's component list, e.g. template 160 ends in `WP-Jaffa.WP_Staff_Plasma_4A` (`create.rs:419-451`; `db/resources/Entities/Seed/entity_templates.sql:324`) | OCV (client side); CCI (server side) |
| `onEntityProperty(3 GENERICPROPERTY_AmmoTypeId, N)` | Entity property 3 for `SeqAct_GetAmmoType`; absent reads as 0 | Player ghosts only (`crates/wire/src/mercury/aoi/player_ghost.rs:156-158`). NPC create sends only properties `DatabaseId` and `PetOwnerId` (`create.rs:177-191`, `:284-297`); `entity_templates.ammo_type` is NULL for template 160 | OCV (key 3, map lookup); SI (handler fills the map); CCI |
| `onStateFieldUpdate` `BSF_InCombat` | Combat bit for `0x3d0` (`FUN_00dff430`) | `state_field` on create (`create.rs:347-353`); live updates on aggro not audited in this packet | OCV; CCI (create only) |
| `onTargetUpdate(TargetId)` (method 16) | Target being for `pawn+0x3ac`, the melee test and the stance re-poll | `0` on create (`create.rs:311-319`); not sent on aggro (README F2c). Legacy sent it on target change and on create (`deprecated/python/cell/SGWBeing.py:408-417`, `:500-510`) | OCV; CCI; ELD |
| `onMeleeRangeUpdate(range)` (method 22) | `gb+0x150 = range * 100` for the melee test | Never sent (README F2c). The legacy create path sent it only when `meleeRange != 0` (`SGWBeing.py:509-510`), but `meleeRange` was never assigned beyond its class default 0 (`SGWBeing.py:224`), so the legacy mob never sent it (README F2c) | OCV; CCI; ELD |
| `onSequence` `TargetID` | SI: `pawn+0x3b0` through `FUN_00e00400` | Sent with each ability sequence | SI |

The legacy gives no melee-range value to copy; any range the server sends is RECONSTRUCTED (for example from the ability's range).

All of these are server-authoritative inputs the shipped client already handles; none needs a client patch.

## Client-patch-only gaps

D-NY9. Nothing in this packet's scope needs a client patch to reach the native nodes. What the server cannot drive:

- **`pawn+0x3b4` ground target** is set only by the local player's targeting code. It needs nothing from the server for NPCs (0 is correct).
- **`DAT_01eb082c`**, the switch that makes `GetAmmoType` ignore the entity property, is client state; its writer is UNRESOLVED.
- **`pawn+0x3c0`**, the variant selector the slot nodes match on, has no known server input. If a `WP-*` prefab only carries its slot data under a variant the NPC pawn never selects, only a content or client change fixes it. UNRESOLVED until the writer is found.
- **Slot keys inside `WP-*` prefabs** are cooked content. A weapon whose prefab lacks the key the script wants can be swapped server-side for one that has it; adding the key needs a package patch.

## Open questions

1. Writer of `pawn+0x3c0` (decompile the callers of `FUN_00ec0840` and the appearance job fields next to `job[0x1e]`).
2. The `OutputLinks` names of `SeqAct_ComponentSlotData` (read the class defaults from `SGWGame.u`, which needs a decompressing reader).
3. That the `GameEntity` property handler stores into `entity+0x44` (decompile the `onEntityProperty` drain past `FUN_00dd1e40`).
4. The cadence of the event that runs `FUN_00dff930`.
5. A lab check: NPC with and without `onEntityProperty(3, N)` and `onTargetUpdate`, watching `Loaded` and the stance bytes.
