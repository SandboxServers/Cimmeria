# Jaffa staff weapon mode route: StaffMelee or StaffRanged (NM-J11)

## Sources and hashes

| Source | SHA-256 or anchor | Read how |
|---|---|---|
| `binaries\SGW.exe` | `109F307763A5C6C59FF484840739860BDC7163092F0644343D0B2C03E4925783` | headless Ghidra, read-only, existing project; no x64dbg, no live client |
| `SGWGame\CookedPC\Packages\Character\SGWAnimTrees.upk` | `871F710C1B48897DE53B19CF075032764EA7D657BA44614FD7BE0122DA4C68FD` | copy in `%TEMP%`, `tools/upk_parser.py` as a library |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` | copy, same |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` | copy, same |
| `SGWGame\CookedPC\Packages\Character\JM_Animation.upk` | `07BD23774A47F00AFD1F5BFEC31301C63D522A2097AEE2544A40F67938B55F49` | copy, same |
| `SGWGame\CookedPC\Packages\Character\JF_Animation.upk` | `4F8BF58715A2CA29413A62D8AA2A9F792E626B04CABBD006297FE5AD5600C6FC` | copy, same |
| Prior notes read first | [player-melee-path.md](player-melee-path.md) 3c and Cause 4; [nm-d09a-smg-stance.md](../worknotes/nm-d09a-smg-stance.md); [humanoid-turn-in-place.md](humanoid-turn-in-place.md); [NX-07.md](../../npc-combat-v1-1/worknotes/NX-07.md); [creature-animation-path.md](../../../reverse-engineering/findings/creature-animation-path.md) (U1-U9); [npc-ranged-weapon-fx-native.md](../../../reverse-engineering/findings/npc-ranged-weapon-fx-native.md); [reference-npc-presentation.md](../../../reverse-engineering/findings/reference-npc-presentation.md); [client-method-dispatch-table.md](../../../protocol/client-method-dispatch-table.md) row 22 | repo |

Every client hash above equals the row for the same file in [../worknotes/nm-j02-build-identity.md](../worknotes/nm-j02-build-identity.md).

Client paths are relative to the client root. Export numbers below are 0-based parser indices; the spec's "586/587" are the same two exports 1-based. **TEST ONLY / NOT TESTED LIVE:** this is a static read. Nothing here was seen in a running client.

## What the prior notes already had

The stance filter `FUN_00e7b4c0`, the three pawn stance bytes `0x3D0..0x3D2`, the melee test `FUN_00dff880`, the handler `FUN_00e01b80` for method 22, the BS_JaffaMale stance table and BlendByPosture `FUN_00e92350` are in `creature-animation-path.md` and `npc-ranged-weapon-fx-native.md`. This note re-checked them against the binary hash above and adds:

- the default melee range (closes U2);
- the poll cadence (closes U3);
- the two unnamed callers at `0x00d3ecd9`/`0x00d3ecff` (closes U4);
- the full caller sets;
- the decoded JaffaAnimTree `TransitionByStance` tables, with their clips and lengths;
- the female body's stance table.

## Q1: who writes `pawn+0x3D1`, from what input

- **One writer.** An instruction scan for `0x3d1]` finds two stores, both in `FUN_00e79fc0`: `0x00e79fef` and `0x00e7a001`. The other hits are reads: `FUN_00e7b4c0` at `0x00e7b52a`/`0x00e7b5fb`, and BlendByPosture at `0x00e92385`. ORIGINAL CLIENT VERIFIED.
- **Formula.** `pawn+0x3D1 = 2 - (FUN_00dff880(gb) != 0)`, so 1 at melee distance and 2 otherwise. A null GameBeing writes 2 into both `0x3D0` and `0x3D1`. ORIGINAL CLIENT VERIFIED.
- **Inputs of `FUN_00dff880(gb)`, with `pawn = gb+8`:**
  - It returns 0 when `pawn+0x3B4` (ground target) is set.
  - The target actor is `pawn+0x3B0` if that is non-null and not the pawn itself, else `pawn+0x3AC` under the same test. With no target it returns 0, so `0x3D1` is 2 (StaffRanged).
  - It returns 1 when `|pawn.Location - target.Location|^2 <= (gb+0x150)^2`, using the locations at `+0xDC/+0xE0/+0xE4`. That is a 3D centre-to-centre distance, with no collision radius.
  - ORIGINAL CLIENT VERIFIED.
- **Where the target pointers come from** (from the prior notes, re-confirmed in the decompile):
  - `pawn+0x3AC`: `onTargetUpdate` (method 16, `FUN_00e018b0`) for a non-local being. ORIGINAL CLIENT VERIFIED.
  - `pawn+0x3B0`: `FUN_00e00400`, which stores the id at `gb+0x100` and resolves it through `FUN_00dff7d0` to the target being's pawn. ORIGINAL CLIENT VERIFIED. Its callers are `FUN_00d01c50`, `FUN_00d00bd0` and `FUN_00d03b50`. That this is the sequence TargetID is STRONGLY INFERRED (unchanged from the prior note).

## Q2: who calls `0x00dff880` and the poll `0x00dff930`; does a remote NPC drive them

Exhaustive Ghidra cross-references, ORIGINAL CLIENT VERIFIED:

| Callee | Callers |
|---|---|
| `0x00dff880` melee test | `FUN_00dff930` at `0x00dff957`; `FUN_00e79fc0` at `0x00e79fe2`. No others. |
| `0x00e79fc0` stance-byte writer | `FUN_00e7b4c0` at `0x00e7b4e3` only |
| `0x00e7b4c0` stance filter | poll `0x00dff969`; `onStateFieldUpdate` `FUN_00e01c90` at `0x00e01df5`; appearance apply `FUN_00ec0840` at `0x00ec097a`; `0x00d3ecd9` and `0x00d3ecff` (see below) |
| `0x00dff930` poll | data refs only: registered in `FUN_00e02ab0`, and referenced from `FUN_00e02c00` at `0x00e02cdd` |

- **Cadence (closes U3).** `FUN_00e02ab0` subscribes the poll through `FUN_00e04360(cme, 0, gb, FUN_00dff930)`. `FUN_00e04360` builds the callback with `FUN_00e03750`, whose vtable is `MemberCallback<NoSubject, GameBeing, …, Event_Sys_FrameStart>`, and registers it with `FUN_00a37790`. The poll therefore runs once per frame, for every GameBeing, with no entity key (key 0). ORIGINAL CLIENT VERIFIED.
- **What the poll does.** It does nothing unless the pawn has `0x3B0`, `0x3AC` or `0x3B4` set. Otherwise it reruns the melee test and calls the stance filter only when the result differs from the cached byte `gb+0x154`, then stores the new result. ORIGINAL CLIENT VERIFIED.
- **Remote NPCs.** `FUN_00e02ab0` is the same function that registers this GameBeing's method handlers (methods 16 and 22, `onStateFieldUpdate` `FUN_00e01c90`), keyed by the entity id `gb+0xC`. It is a per-GameBeing setup, not a local-player one. So a remote NPC's GameBeing gets its own frame poll. STRONGLY INFERRED: the callers of `FUN_00e02ab0` were not listed. The poll is driven by the NPC's own target pointers and its own `gb+0x150`. While neither target pointer is set, the poll is idle and `0x3D1` keeps the value from the last filter run.
- **The `0x00d3ecd9`/`0x00d3ecff` callers (closes U4).** These lie in undisassembled bytes. A hand decode of the bytes before each call site (function start about `0x00d3ec30`, no xrefs):
  - Each site calls `FUN_00dff430` (in combat?), then `FUN_00dff550(gb, !inCombat)`, then `FUN_00e7b4c0(gb->pawn, gb)`.
  - `FUN_00dff550` toggles BSF_InCombat (`gb+0x158` bit 3). It asserts `GIsPlayInEditorWorld` (`GameBeing.cpp:0x67`).
  - So this is an editor-only combat toggle, not a live path. Reading the bytes is ORIGINAL CLIENT VERIFIED; "editor-only" is STRONGLY INFERRED from the assert.

## Q3: method 22 `onMeleeRangeUpdate`: unit, owner, effect

- **Handler.** `FUN_00e01b80` reads the event property `"range"` (assert text `aEvent->getProperty( "range", meleeRange )`, `GameBeing.cpp:0x2a4`) and stores `*(float*)(gb+0x150) = (float)(int)((float)range * 100.0f)`. `DAT_018cad90` = `0x42C80000` = 100.0f. ORIGINAL CLIENT VERIFIED.
- **Unit.** The wire value is `INT32 range` (dispatch table row 22). The client multiplies it by 100 and compares the result against UE3 locations, so it is in UU. The wire unit is therefore metres: the same ×100 BigWorld-to-UE3 factor used elsewhere. STRONGLY INFERRED. Only whole metres can be sent; the product is truncated to an integer UU.
- **Default (closes U2).** The GameBeing constructor `FUN_00e00830` sets `param_1[0x54]` (`gb+0x150`) to `DAT_01851a4c` = `0x43480000` = **200.0f UU (2 m)**. It sets the cache byte `gb+0x154` to 0. It is called from `GameEntityFactory<GameBeing>` (call at `0x00c69f03`), `FUN_00e07140` and the GamePet constructor (call at `0x00d3170d`). ORIGINAL CLIENT VERIFIED.
- **Owner.** The value is stored on the GameBeing of the entity the method is addressed to: the handler is subscribed per entity id. It is compared against that being's own distance to that being's own target. The observer's settings play no part. A remote NPC's range comes from method 22 sent on that NPC's entity. ORIGINAL CLIENT VERIFIED (handler and test); the per-entity keying is STRONGLY INFERRED from the `gb+0xC` key in `FUN_00e02ab0`.
- **Effect on a remote NPC's `pawn+0x3D1`.** Method 22 does not re-filter. It only changes the threshold. The new threshold takes effect at the next stance-filter run, which is one of:
  - the frame poll, but only if a target pointer is set;
  - a BSF_InCombat change;
  - an appearance apply.
- **Effect without a target.** Method 22 alone, with no target pointer, never changes `0x3D1`: the test returns 0 and the NPC stays StaffRanged. ORIGINAL CLIENT VERIFIED (control flow).
- **Cimmeria today.**
  - It never sends method 22, so every NPC uses the 2 m default.
  - Its NPC melee reach default is `NPC_MELEE_RANGE = 3.0` m (`crates/cell-combat/src/cell/combat/threat/aggro.rs:112`), overridable per template from `resources.npc_melee_reach`. `melee_reach_m` is documented as reach from the NPC's centre (`npc_ai/melee_reach.rs:14`); whether the swing check adds the target's body radius was not read here. CURRENT CIMMERIA IMPLEMENTATION.
  - CURRENT CIMMERIA IMPLEMENTATION.

## Q4: other inputs, and what JaffaAnimTree `TransitionByStance` does

**Other inputs to the StaffMelee/StaffRanged choice** (ORIGINAL CLIENT VERIFIED unless marked):

- **BSF_InCombat.** It sets `0x3D0` (1 in combat, 2 out) and triggers a re-filter, which also recomputes `0x3D1` from distance. Both Staff rows have `Combat = 0` (wildcard), so the combat bit itself does not choose between them. It only adds or drops `Relaxed {2,0,0}` and `Hand2Hand {1,0,4}`.
- **Weapon or appearance.** `FUN_00ec0840` writes `0x3D2` from the appearance proxy `+0x34`; when that is 0 it defaults to 4 (log text "defaulting to WEAP_Melee"). It then re-filters. The Staff rows match only when `0x3D2 = 3`. What value a staff Jaffa's appearance produces is still U9 (UNRESOLVED). NM-J13 section 1: body component `WP_Staff_Plasma_4A` carries `Weapon = 3` ([jaffa-staff-ranged-presentation.md](jaffa-staff-ranged-presentation.md)), which is the likely source of the appearance byte; the proxy-to-byte path is still not traced (STRONGLY INFERRED).
- **Sequence.** A sequence target sets `pawn+0x3B0`, which wakes the poll. The link to onSequence is STRONGLY INFERRED (see Q1).
- **The tree branch.** BlendByPosture `FUN_00e92350` reads `0x3D2`: case 3 picks child 3 when `0x3D1 == 1` and child 4 otherwise. So the tree branch, as well as the AnimSet filter, follows MeleeDistance.

**Jaffa body stance tables (both bodies identical)**

`BS_JaffaMale` export 52 and `BS_JaffaFemale` export 38 both have nine `BodyStances`, AnimTree `SGWAnimTrees.JaffaAnimTree`. ORIGINAL CLIENT VERIFIED.

| Row | AnimationSet | Combat | MeleeDistance | Weapon |
|---|---|---|---|---|
| 0 | Generic | 0 | 0 | 0 |
| 1 | Relaxed | 2 | 0 | 0 |
| 2 | OneHanded | 0 | 0 | 1 |
| 3 | TwoHanded | 0 | 0 | 2 |
| 4 | Hand2Hand | 1 | 0 | 4 |
| 5 | **StaffMelee** | 0 | **1** | 3 |
| 6 | **StaffRanged** | 0 | **2** | 3 |
| 7 | StaffShared | 0 | 0 | 3 |
| 8 | Knife | 0 | 0 | 5 |

**`USGWAnim_TransitionByStance` native behaviour** (ORIGINAL CLIENT VERIFIED):

- **Tick `0x00e968d0`.**
  1. Runs the `UAnimNodeSequence` tick.
  2. Calls `FUN_00e96720(this, prev = this+0x11C, cur = *(this+0x128)+0x3D0)`, so the current value is the pawn's three stance bytes.
  3. If the returned index differs from `this+0x120`, it stores the index, zeroes the counter `+0x124` and calls `FUN_00e96810`.
  4. Copies the pawn's four bytes at `0x3D0` into `+0x11C`.
- **Key.** The key is (previous stance triple, current stance triple). It is not a "3+3 char AnimMap.xml code": the `animation-system.md` wording is wrong on this point.
- **Lookup `0x00e96720`.**
  - Walks `this+0x12C` in 0x14-byte entries, count `+0x130`.
  - Each entry is `PreviousStance` (4 bytes), `NextStance` (4 bytes), then a `TArray<FName> AnimSequenceNames` (12 bytes).
  - It matches Combat, MeleeDistance and Weapon of each side; 0 is a wildcard on either side.
  - It returns the first match, or -1.
- **Trigger `0x00e96810`.**
  1. For each name in the matched entry, calls vtable `+0x13C` with the FName, which sets the node's sequence.
  2. Calls `+0x10C(0, 1.0f, 0)`: play once, rate 1.0.
  3. The play call is gated on a float in the owning mesh being above `DAT_01816aa0` (0.0); the decompile reads it as the mesh scale.
  4. At the end of the list, sets `+0x120 = -1` and calls `+0x110`.
  5. The names therefore play in sequence on this node.

**JaffaAnimTree exports 585 (`TransitionPlayer`, standing) and 586 (`cTransitionPlayer`, crouched)** each hold 12 transitions. ORIGINAL CLIENT VERIFIED. The staff rows are:

| Entry | Previous {C,MD,W} | Next {C,MD,W} | Export 585 | Export 586 |
|---|---|---|---|---|
| 4 | {0,1,3} StaffMelee | {0,2,3} StaffRanged | `sSMtoSR` | `cSMtoSR` |
| 5 | {0,2,3} StaffRanged | {0,1,3} StaffMelee | `sSRtoSM` | `cSRtoSM` |

- The other ten entries are relaxed/one-handed/two-handed/hand-to-hand/knife changes (Weapon 1, 2 or 4), for example `sRXtoHH` and `sHKtoRX`. None of them matches Weapon 3, so no clip plays when a staff Jaffa enters or leaves combat. The first-match walk was checked by hand against all 12 entries. ORIGINAL CLIENT VERIFIED.
- The four staff clips live in the `Generic` AnimSet, which the `{0,0,0}` row always loads:
  - `JM_Animation`: exports 1072 `sSMtoSR`, 1073 `sSRtoSM`, 1034 `cSMtoSR`, 1033 `cSRtoSM`.
  - `JF_Animation`: exports 1044, 1054, 1014, 1013.
  - Each is 0.367 s.
  - ORIGINAL CLIENT VERIFIED. The client plays the clip itself; the server sends nothing for it. Per the campaign rule, the 0.367 s must not become a server delay.
- **So a MeleeDistance flip on a staff Jaffa (1↔2) plays a 0.367 s posture-change clip and swaps the StaffMelee and StaffRanged sets.** That the swap is visible on screen depends on how the tree weights the TransitionPlayer node, which was not traced: STRONGLY INFERRED.

## Feed for NM-J26 (what to send, to whom, when)

All of this is RECOMMENDED for NM-J26, not decided. The server change itself is under ARCHITECT RULING D-NM101.

1. **What value.** Method 22 `onMeleeRangeUpdate`, `INT32 range`, in whole metres. The client stores `range × 100` UU and compares it centre to centre. Send the NPC's effective melee reach rounded to whole metres (the default 3.0 m gives `3`), adjusted for any difference between the server's distance basis and the client's centre-to-centre test. With nothing sent, the client threshold is 2 m.
2. **To whom.** On the NPC's own entity (`SGWBeing` client method), to every client that has the NPC in view. The value belongs to the NPC, not to the observer.
3. **When.**
   - When the NPC enters a client's view, after create.
   - Again whenever the NPC's reach changes.
   - It does not need to be resent per attack.
4. **Also needed.** The client switches posture from this value only while the NPC has a target pointer. Cimmeria already sends method 16 `onTargetUpdate` with the target id on aggro and on a target switch, and with 0 on leash (`crates/cell-combat/src/cell/service/npc_ai/target_update.rs`, NY-35; CURRENT CIMMERIA IMPLEMENTATION), so NM-J26 needs no new method 16 send. It does need method 22 sent before or with the first target update, so the poll does not run against the 2 m default. UNRESOLVED: whether the order of the two sends matters; the poll reads both fields every frame, so STRONGLY INFERRED that it does not.
5. **Does the client switch posture from it?** Yes, through the frame poll, provided three things hold:
   - a target pointer is set;
   - `pawn+0x3D2 = 3`;
   - the centre-to-centre distance crosses `range × 100`.

   It plays `sSMtoSR`/`sSRtoSM` on each flip. ORIGINAL CLIENT VERIFIED (code and data); not seen live.

## Answers

- **Q1:** Only `FUN_00e79fc0` writes `pawn+0x3D1` (`0x00e79fef`, `0x00e7a001`): 1 when the pawn's 3D centre distance to its target (`pawn+0x3B0`, else `+0x3AC`; no ground target) is at most `gb+0x150`, otherwise 2. ORIGINAL CLIENT VERIFIED.
- **Q2:** The melee test has two callers: the frame poll `FUN_00dff930` (`Event_Sys_FrameStart`, every GameBeing) and `FUN_00e79fc0`. `FUN_00e79fc0` runs only from the stance filter `FUN_00e7b4c0`. The filter is called by the poll (on a change), `onStateFieldUpdate` (BSF_InCombat change), appearance apply, and an editor-only combat toggle. A remote NPC's own target pointers and range drive the poll. ORIGINAL CLIENT VERIFIED; the per-NPC registration is STRONGLY INFERRED.
- **Q3:** Whole metres on the wire (STRONGLY INFERRED), stored ×100 as UU on the GameBeing of the entity it is sent on. The NPC owns it, not the observer. The default is 200 UU (2 m). It changes the NPC's `pawn+0x3D1` only at the next filter run and only while that NPC has a target pointer. ORIGINAL CLIENT VERIFIED.
- **Q4:** Only MeleeDistance (distance to target against range) chooses between StaffMelee and StaffRanged. BSF_InCombat and appearance changes only trigger a re-evaluation; a weapon category other than 3 removes both rows. `TransitionByStance` 585/586 is keyed on the change from the previous to the current stance triple; StaffMelee→StaffRanged plays `sSMtoSR` (`cSMtoSR` when crouched), the reverse plays `sSRtoSM`/`cSRtoSM`, each 0.367 s from `Generic`. ORIGINAL CLIENT VERIFIED.

## What this does not settle

- Whether a staff Jaffa's appearance actually yields `pawn+0x3D2 = 3` (U9). If it does not, neither Staff row matches and this whole route is moot. UNRESOLVED. NM-J13 section 1: body component `WP_Staff_Plasma_4A` carries `Weapon = 3` ([jaffa-staff-ranged-presentation.md](jaffa-staff-ranged-presentation.md)), which is the likely source of the appearance byte; the proxy-to-byte path is still not traced (STRONGLY INFERRED).
- Whether the onSequence TargetID is the input to `pawn+0x3B0`. It no longer decides whether the poll runs for a fighting NPC, because method 16 sets `pawn+0x3AC` on aggro (see feed item 4). STRONGLY INFERRED only.
- Whether the server's swing check adds the target's body radius (the NPC side is centre-based, `npc_ai/melee_reach.rs:14`), unlike the client's centre-to-centre test. The exact integer to send depends on it. UNRESOLVED.
- How JaffaAnimTree weights `TransitionPlayer`, and where `+0x128` (the pawn) is set. The visible result of the transition was not traced.
- Whether the `StaffShared` set, which matches both staff states, carries clips that hide the swap. Not checked.
- The callers of `FUN_00e02ab0` were not listed; per-NPC registration is inferred.
- Nothing here was observed in a live client. TEST ONLY / NOT TESTED LIVE.

## Finding a pawn from an entity id (NM-J38)

Scope: the static route from an entity id to the pawn that Q1-Q3 read, so that lab rows L01 and L09 can use `client_mem_read`. Source: the stock `binaries\SGW.exe` (SHA-256 `109F307763A5C6C59FF484840739860BDC7163092F0644343D0B2C03E4925783`, the existing Ghidra project, read-only, headless Ghidra 12.0.2 with a Java script, no analysis pass). Image base `0x00400000`, so RVA = VA - `0x00400000`. The decompiled functions below were read in that run. ORIGINAL CLIENT VERIFIED unless a hop says otherwise.

### 1. The entity manager singleton (ORIGINAL CLIENT VERIFIED)

- `FUN_00c66ad0()` returns the global `DAT_01ef244c` (VA `0x01EF244C`, RVA `0x00EF244C`). It asserts that the value is non-null (`GameEntityManager.cpp:0x50`, `0x53`).
- So the GameEntityManager (EM) is the DWORD at `SGW.exe+0x00EF244C`.

### 2. Entity id to entity (container layout ORIGINAL CLIENT VERIFIED, node naming STRONGLY INFERRED; live-verified by the lab's client_entity_table walker)

- `FUN_00dd0de0(EM, id, 0)` looks the id up in the map at `EM+0x18`. The flag `0` skips the second map at `EM+0x24`. It returns the mapped pointer, or 0 when the id is absent.
- The lookup helper `FUN_00e221a0` is an MSVC `std::_Tree` search. Head = `[EM+0x1C]`, root = `[head+0x4]`. Each node has the key (uint32) at `node+0xC`, the mapped pointer at `node+0x10`, left child at `node+0x0` and right child at `node+0x8`.
- Search rule: if `node.key < id`, go right (`+0x8`); otherwise go left (`+0x0`). The node whose key equals `id` gives the entity; reaching the head means not found.
- The `GameEntityBase` pointer found this way is the entity. The `+0xC`/`+0x10` offsets are read from the code; "node" is our name for the tree node.
- Cross-check, read live (2026-09-29, per its header): crates/lab/src/supervisor/entity_table.rs walks this same map with the same node offsets (left +0, parent +4, right +8, key +0xC, value +0x10, isnil +0x15); docs/guides/live-research-lab.md reads Entity+0x08 as the actor; docs/architecture/client-telemetry.md says the pawn is Entity+0x08. Steps 1-5 and the +0x08 read of section 4 are therefore not new and not untested; the new, untested part is the +0x3D0..0x3D2 reads at P.

### 3. Entity to GameBeing to pawn (pawn hop ORIGINAL CLIENT VERIFIED; cast offset UNRESOLVED)

- `FUN_00dff7d0(gb, targetId, _)` takes the target id, calls `FUN_00c66ad0()` and `FUN_00dd0de0(EM, id, 0)`, then `__RTDynamicCast(entity, GameEntityBase, GameBeing)`. The result is used directly as a GameBeing pointer `tgb`, and the target pawn is `[tgb+0x8]`, which it stores at `pawn+0x3B0`.
- So a GameBeing's pawn is `[gb+0x8]`. The same function reads `[this+0x8]` as the pawn of `this`, which confirms `pawn = gb+8`.
- The GameBeing id is `gb+0xC` (keyed by the entity id in `FUN_00e02ab0`, see section Q2 above; STRONGLY INFERRED).
- UNRESOLVED: whether the `__RTDynamicCast` result equals the map value (GameBeing subobject at offset 0 of the entity). This session did not read the RTTI adjustment. The recipe below checks the pawn's location against client_entity_find at run time (step 6). `[gb+0xC] == id` cannot test this, because Entity+0xC holds the id for any cast offset.

### 4. client_mem_read recipe (module `SGW.exe`; types are DWORD pointers unless noted)

1. Read DWORD at `SGW.exe+0x00EF244C` → EM (non-zero pointer).
2. Read DWORD at `EM+0x1C` → H (map head).
3. Read DWORD at `H+0x4` → N (root). If N = H, the map is empty.
4. Read DWORD at `N+0xC` (uint32 key). If it equals the target id, go to step 5. If the key is less than the id, set N = DWORD at `N+0x8`; otherwise set N = DWORD at `N+0x0`. If N = H, stop: the id is not in the map. Repeat from this step.
5. Read DWORD at `N+0x10` → E (entity pointer; 0 means no entity).
6. Pawn: read DWORD at E+0x08 -> P (the same slot as gb+0x8; the lab already treats Entity+0x08 as the actor). Check non-zero. Then read 0x18 bytes at P+0xDC: the first three floats are the UE3 location and must be finite; if the lab's client_entity_find is available, its position.client for this id must match them. If they do not match, stop: the RTTI cast offset is not 0 and the route is UNRESOLVED.
7. Pawn reads (layout from `re/jaffa-weapon-mode.md` Q1-Q3, ORIGINAL CLIENT VERIFIED):
   - byte at `P+0x3D0`: combat state (1 in combat, 2 out);
   - byte at `P+0x3D1`: 1 melee distance, 2 ranged (`FUN_00e79fc0`);
   - byte at `P+0x3D2`: weapon state (3 for the staff; default 4 when the appearance proxy is 0);
   - int32 at `P+0xEC`: yaw, FRotator.Yaw in rotator units, 65536 per turn (degrees = value * 360 / 65536; read as a signed int32). Source: docs/reverse-engineering/findings/avatar-update-rotation-source.md (FUN_0084a8a0) and crates/lab/src/supervisor/world/memory.rs decode_pose; ORIGINAL CLIENT VERIFIED, read live by the lab's pose reader. P+0xE8 is Pitch and P+0xF0 is Roll.
8. Value checks: the three stance bytes are small integers (0-4); the yaw int32 is within about +/-1,000,000 rotator units for a sane actor; a wrong pointer usually shows as stance bytes above 4 or a yaw far outside that.

Limits: every pointer above must be read fresh in each run, because the map changes as entities come and go. The EM assert shows the singleton is expected to exist; whether it is set before the client reaches a world was not checked here, so L01 and L09 should read it in world. The hops that match entity_table.rs are read live; the stance bytes and the GameBeing cast adjustment were not read live in this note. TEST ONLY / NOT TESTED LIVE for the P+0x3D0..0x3D2 reads.

### 5. Alternatives (client_lua_eval and existing lab tools)

- The docs list Lua unit reads only: `unitExists`, `getUnitStat(Unit.X, Stat.X)` (`packets-events-move.md`, `README.md` § lab). No Lua call returning a pawn or a GameBeing is recorded in the docs, so no `client_lua_eval` expression is proposed. Not tested.
- Yaw only (L09 M3): client_lua_eval with unitOrientation(<unit>) (turn fraction, times 360 for degrees; whether a unit token resolves for a non-target NPC is UNRESOLVED), or client_entity_find, which already returns each entity's pose from the same actor memory. Both are documented in docs/guides/live-research-lab.md; neither was run for this note. NOT TESTED LIVE.
- Stance bytes (L01): no Lua route is recorded; the memory recipe is the only one.

### 6. What is still open

- UNRESOLVED: the `__RTDynamicCast` adjustment (step 6 check decides it at run time).
- UNRESOLVED: the EM map insert path (who adds to `EM+0x18` and with which key); section 2 uses only the lookup.
- NOT TESTED LIVE: every read in section 4.
