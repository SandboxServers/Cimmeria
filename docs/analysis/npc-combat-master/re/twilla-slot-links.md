# Twilla top tree: the three ComponentSlotAttachment links (NM-D23)

NM-D22 named one candidate data route for the NM-K07 gate, O11e ([twilla-top-tree.md §
Verdict](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5)): `SeqAct_ComponentSlotAttachment` (`FUN_00dcb710`) puts
the component on socket `TopSocket` into the object variable `Mesh`, and a `SeqAct_PlayOneShot` with that variable as
`Target` plays `sDeath1` on `TopPlayback`. This doc reads the three links NM-D22 left open and gives the gate verdict.
It makes no scope or owner ruling. Nothing here was tested live; all reads are static (package bytes and headless
Ghidra, read-only, 2026-11-30).

Export numbers are given as #0-based [1-based]. Labels follow [twilla-top-tree.md](twilla-top-tree.md): Original asset
verified, Original behavior verified (static), STRONGLY INFERRED, UNRESOLVED (with a C15 status).

## Verdict for the NM-K07 gate

**(d) UNRESOLVED.** Links 1 and 3 hold (Original asset verified and Original behavior verified (static)). Link 2 holds
in code: the selector is the pawn's `BodySet` and the records come from the appearance job, and Twilla's data makes its
top variant active for BodySet #44 [45] (Original asset verified). What stays unread is the runtime value: the code that
fills the appearance description the job copies from (`desc+0x70` BodySet, `desc+0x94` component list), so it is not
shown that a Twilla pawn gets BodySet #44 [45] and component #43 [44] at run time. STRONGLY INFERRED (the package has
one BodySet and both components name only it). C15: not-searched-exhaustively. Next source: the writers of `desc+0x70`
and `desc+0x94` (the job set-up path, callers `FUN_00eb48e0` and `FUN_00eb6f60` of the reader `FUN_00ebc170`), or, with
owner approval, one live read of `pawn+0x3c0` and `pawn+0x3c4` on a Twilla pawn. Also unread: what attaches the top
SkeletalMesh #191 [192] to the pawn mesh at the bone of `TopSocket`. `FUN_0060ae80` returns 0 without it, so `Mesh`
would stay empty. STRONGLY INFERRED (`UGameEngine__unknown_00e7ba70` keys its attach map on the same attachment). C15:
not-searched-exhaustively; next source: the writers of the `mesh+0x31c` attachment list entries for the BodySocket
SkeletalMesh (callers of the attach path in `FUN_00ec0840` and `FUN_00e7bcf0`).

If link 2 is closed, the O11e list in [twilla-top-tree.md](twilla-top-tree.md#verdict-for-the-nm-k07-gate-step-5) is
complete with the numbers in § Step 3 below; it edits `KIS-abilities_human.upk`, a package outside the Twilla set (step
2 gives no placement inside `MOB_TwillaTree.upk`); the NM-K07 gate raises OD-5 for it ([work-packets-r3b.md § Amendments
to existing packets](../work-packets-r3b.md#amendments-to-existing-packets), row NM-K07); this doc makes no ruling.

## Link 1: variant+0x2c is the BodySocket array of #43 [44]

**Package side (Original asset verified).** `MOB_TwillaTree.upk`, export
#43 [44] `BC_MOB_TwillaTreeTop` (`BodyComponent`, 1208 bytes, 4-byte header):
`BodyVisuals` holds 1 element. Its fields, in serialized order:

| Field | Value |
|---|---|
| `BodySetList` | [#44 [45] `BS_MOB_TwillaTree`] |
| `Priority` | 0 |
| `CompositeMeshes`, `CompositeMaterials` | empty |
| `BodySockets` | 1 element (below) |
| `BodyParticles`, `BodySounds` | empty |
| `KismetData` | 6 entries, slot `Abilities`: imports MOB-Hit [21], MOB-HitCrit [22], MOB-HitCrit2x [23], MOB-HitGlance [24], MOB-HitMiss [25], MOB-Death [20] |

`BodySockets[0]`, in serialized order:

| Field | Type | Value |
|---|---|---|
| `BodySlot` | Str | `Weapon` |
| `SocketName` | Str | `TopSocket` |
| `AnimTreeName` | Str | `MOB_TwillaTree.MOB_TwillaTree_Animtree_Top` |
| `BodySocketStance` | array (1) | AnimSet #39 [40]; Combat 0, MeleeDistance 0, Weapon 0, PadValue 0 |
| `Physics` | Object | #49 [50] `MOB_TwillaTree_Top_Physics` |
| `bShareParentAnimTree` | Bool | 0 |
| `CachedNodeNames` | array of Name | PlaybackChooser, Playback, TopPlaybackChooser, TopPlayback |
| `SkeletalMesh` | Object | #191 [192] `MOB_TwillaTree_Top` |
| `StaticMesh` | Object | null |

#42 [43] `BC_MOB_TwillaTreeBottom` has the same `BodySetList` [#44 [45]], one
`CompositeMeshes` entry (SkelMesh #190 [191], slot `Main`), no sockets, and the same six `KismetData` entries. #44 [45]
`BS_MOB_TwillaTree` (`BodySet`) has no variant or selector-list field: `CachedNodeNames` [PlaybackChooser, Playback],
`BodyStances` (AnimSet #38 [39]), `BodyMaterials`, `Physics` #48 [49], `AnimationTreeName` `..._Animtree_Bottom`,
`RefSkelMesh` #190 [191], `AimSocket` `Aim`.

**Code side (Original behavior verified (static)).** No function copies the array: `FUN_00dcb710`, `FUN_00e7bcf0` and
`UGameEngine__unknown_00e7ba70` read the variants straight from the record (`rec+0x40`, count `+0x44`, stride 0x5c) and
the socket entries from `variant+0x2c` (count `+0x30`, stride 0x50). The native offsets match `BodyVisuals` in
serialized order: `BodySetList` +0x04, `Priority` +0x10, `CompositeMeshes` +0x14, `CompositeMaterials` +0x20,
`BodySockets` +0x2c, `BodyParticles` +0x38, `BodySounds` +0x44, `KismetData` +0x50. Inside a socket entry the code uses
+0x0 as the slot string (`_wcsicmp` with the op's slot key, `FUN_00dcb710`), +0xc as the socket name (`FUN_00dcb710`,
`00e7ba70`), and +0x3c as a Name array (`FUN_00e7b7c0` -> `FUN_00e7b690`, 8-byte elements). That gives `BodySlot` +0x00,
`SocketName` +0x0c, `AnimTreeName` +0x18, `BodySocketStance` +0x24, `Physics` +0x30, `bShareParentAnimTree` +0x34, one
non-serialized field +0x38, `CachedNodeNames` +0x3c, `SkeletalMesh` +0x48, `StaticMesh` +0x4c, total 0x50. The
struct-to-native mapping is STRONGLY INFERRED (no native struct table read); every offset the code uses fits it.
Decompile lines (headless Ghidra, re-read 2026-11-30): `FUN_00dcb710` `iVar9 = iVar8 * 0x5c + iVar9;`, `puVar7 =
(undefined4 *)(*(int *)(iVar9 + 0x2c) + iVar5);`, `ppuVar4 = (undefined **)puVar7[3];` (+0xc), `iVar5 = iVar5 + 0x50;`;
`FUN_00e7bcf0` `puVar1 = (undefined4 *)(*(int *)(iVar2 + 0x50) + local_44);` (KismetData); disassembly below. The
`+0x3c` read in `FUN_00e7b7c0` was not re-read: STRONGLY INFERRED, C15 not-searched-exhaustively.

**Attach map.** `UGameEngine__unknown_00e7ba70` (called from `FUN_00ec0840`) stores a pointer to the socket entry itself
(`variant+0x2c` data + i*0x50) as the key in `pawn+0x444` and maps it in `pawn+0x430` to the component that
`FUN_0060ae80(pawn mesh, SocketName, SkeletalMeshComponent)` finds. `FUN_00e7b7c0` then reads `key+0x3c`, the entry's
`CachedNodeNames`. So the attach map points into the same array (Original behavior verified (static)). Note: `00e7ba70`
walks every variant without the selector check.

```
00e7bbd7: MOV EDX,dword ptr [ECX + 0x40]           ; rec (pawn+0x3c4[i]) +0x40 variants
00e7bbe0: MOV EDI,dword ptr [EDX + EDI*0x1 + 0x2c] ; variant (j*0x5c) +0x2c
00e7bbe4: ADD EDI,dword ptr [ESP + 0x10]           ; + k*0x50: the socket entry
00e7bc60: MOV dword ptr [EAX],EDI                  ; key into pawn+0x444[n]
00e7bc6a: CALL 0x00e7ca70                          ; pawn+0x430 map: key -> component
00e7bc8d: ADD dword ptr [ESP + 0x10],0x50          ; next socket entry
```

## Link 2: the record and the selector

**Writer found (Original behavior verified (static)).** `FUN_00eb4be0` (`CompositedAppearanceJob.cpp`, asserts at lines
0x71 and 0x7e), the only caller of `GameEntity__unknown_00ec0840`:

- `pawn[0xf0]` (`+0x3c0`) = `FUN_00ebc170(job+0x50)` = `*(desc+0x70)`;
- `pawn[0xf1..0xf3]` (`+0x3c4` data, `+0x3c8` count, `+0x3cc` max) = a copy of the pointer vector at `desc+0x94`
  (`FUN_00ebc180` returns `desc+0x94`);
- then `FUN_00ec0840(pawn, ..., mesh = *(desc+4))`.

`+0x3c0` is `ASGWGamePawn.BodySet`: `FUN_00ec0840` asserts `"NULL != aPawn.BodySet"` on it
(`CompositedAppearanceProxy.cpp:0x27`) and `FUN_00e7b7c0` asserts `"BodySet"` (`SGWGamePawn.cpp:0x108`) and reads the
BodySet's `CachedNodeNames`. The constructor `FUN_00e7d000` initializes `+0x3d4`..`+0x440` and does not write `+0x3c0`;
its initial value is the class default, STRONGLY INFERRED null.

**Selection (Original behavior verified (static)).** `FUN_00dcb710` and `FUN_00e7bcf0` walk each record and take the
first variant whose `BodySetList` (`+0x04`, count `+0x08`) contains `*(pawn+0x3c0)`. An empty list never matches; with
no match the record is skipped. Disassembly (re-read 2026-11-30); `FUN_00ebc170` returns `*(param_1 + 0x70)`,
`FUN_00ebc180` returns `param_1 + 0x94`, and `FUN_00e7bcf0` has the same test, `if (*piVar5 == *(int *)(param_1 +
0x3c0))`:

```
00eb4c3e: CALL 0x00ebc170                  ; ECX = job+0x50 (desc)
00eb4c43: MOV dword ptr [ESI + 0x3c0],EAX  ; pawn+0x3c0 = *(desc+0x70)
00eb4c56: CALL 0x00ebc180                  ; desc+0x94
00eb4d18: MOV dword ptr [EAX],EDX          ; element copy into pawn+0x3c4[n]
00eb4d60: CALL 0x00ec0840
00dcb7fe: MOV EBP,dword ptr [ECX + 0x3c0]  ; selector: pawn.BodySet
00dcb804: MOV ECX,dword ptr [ESI + -0x4]   ; variant BodySetList data (+0x04)
00dcb807: CMP dword ptr [ECX],EBP          ; ESI steps 0x5c per variant (00dcb81f)
```

**Twilla.** Both components list only #44 [45] (Original asset verified), so with `pawn.BodySet` = #44 [45] and #43 [44]
in the `+0x3c4` records, #43's only variant is active and carries the `Weapon` / `TopSocket` entry. That the runtime
values are these is STRONGLY INFERRED: the filler of `desc+0x70` and `desc+0x94` is unread (C15 and next source in §
Verdict). The server seeds send exactly these names, `MOB_TwillaTree.BS_MOB_TwillaTree` with
`{MOB_TwillaTree.BC_MOB_TwillaTreeBottom,MOB_TwillaTree.BC_MOB_TwillaTreeTop}`
(`db/resources/Entities/Seed/entity_templates.sql:176` and
`db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:433`); client-side mapping of the names to the
`desc+0x70` and `desc+0x94` values is not read; CCI for the server side. The same selector gates Twilla's `KismetData`
slot map (`FUN_00e7bcf0` -> `pawn+0x410`), so a Twilla hit or death Kismet seen firing live would also show the selector
matches.

## Link 3: the value written to Mesh

Original behavior verified (static). At the `Mesh` call site in `FUN_00dcb710`:

```
00dcb93c: CALL 0x0060ae80        ; retry with class DAT_01ee2e90
00dcb941: TEST EAX,EAX
00dcb943: JZ   0x00dcb95e        ; 0 -> no write
00dcb945: MOV  ECX,[ESP+0x14]
00dcb949: PUSH 0x6b5ac0           ; variable-list getter
00dcb94e: PUSH 0x19cbc68          ; "Mesh"
00dcb953: PUSH ECX                ; the op
00dcb954: MOV  EDI,EAX           ; value = FUN_0060ae80 return
00dcb956: CALL 0x00dca220
```

The first call (`00dcb8e4`, class `DAT_01ee2e30` SkeletalMeshComponent) jumps to `00dcb945` on non-zero. `FUN_00dca220`
takes the value in EDI: it fetches the variables linked under the name, then `MOV [ECX],EDI` (`00dca27a`) into each; it
never writes EDI. `FUN_0060ae80(mesh, FName socket, class)` finds the socket on `mesh+0x294` (`FUN_007f54c0`, match on
the socket's name), takes its bone name (`+0x44`/`+0x48`), and returns the first attachment of `mesh+0x31c` (stride
0x30) on that bone that is of the class; 0 if the socket, the bone or the attachment is missing. So `Mesh` gets the
component attached at `TopSocket`, or is left as it was. The slot test needs the op's slot key (`op+0xdc`) to equal
`Weapon` (case-insensitive). Who attaches the top `SkeletalMesh` at `TopSocket` was not read; `00e7ba70` relies on the
same attachment.

## Step 2: Kismet exports in MOB_TwillaTree.upk

None. Class census of the 199 exports: AnimNodeBlendList 4, AnimNodeSequence 2, AnimSequence 16, AnimSet 2, AnimTree 2,
AnimationCompressionAlgorithm_RemoveTrivialKeys 16, BodyComponent 2, BodySet 1, MaterialInstanceConstant 1,
ObjectRedirector 2, PhysicsAsset 2, PhysicsAssetInstance 2, RB_BodyInstance 35, RB_BodySetup 35, RB_ConstraintInstance
33, RB_ConstraintSetup 33, SGWAnim_SequenceListPlayer 2, SkeletalMesh 2, SkeletalMeshSocket 4, Texture2D 3. No
`Sequence`, `SequenceOp` subclass, `SeqVar_*` or `ComponentKismetData` export; the `KismetData` entries point at
imports. The O11e branch cannot live in this package.

## Step 3: export numbers in KIS-abilities_human.upk

Original asset verified (tag bytes read).

| What | Export | Evidence |
|---|---|---|
| `Target` variable of PlayOneShot #1362 [1363] | #3427 [3428] `SeqVar_Object`, `ObjComment` `target`, outer #2584 [2585] | #1362 `VariableLinks[0]` `Target` (`PropertyName` `Targets`), `LinkedVariables` [3428, 3428] (listed twice) |
| Op whose output fires #1362's input | #2100 [2101] `SeqAct_Switch`, outer #2584 [2585], output 0 `Link 1` -> #1362 input 0 `Start` | its `Link 1` also fires #1363 [1364], #1499 [1500], #2330 [2331], #1496 [1497]; `Link 2` fires #1365 [1366], #1366 [1367] and the same three; byte scan of all exports finds no other op linking #1362 |
| `SeqVar_Object` donor in `Death` | #3428 [3429] (no comment) | outer #2584 [2585]; the other `SeqVar_Object`s there are #3427..#3432 [3428..3433] |

#1362's other variable link is `AnimationName` -> #3222 [3223] `SeqVar_Name`.

## Step 7: other ops

Xrefs of `FUN_0060ae80`: `00dcb8e4`, `00dcb93c`, `00dcba1f` (all `FUN_00dcb710`), `00e7bb66`
(`UGameEngine__unknown_00e7ba70`, the appearance attach map, not an op), `00e94752` (`FUN_00e94590`, whose callers
`FUN_00e947c0`, `FUN_00e94cf0` and `FUN_00e94d10` are vtable slots at `019e6768`, `019e6830`, `019e6838`; it caches
socket and bone indices on its own fields and calls no variable writer). Xrefs of `0x019cbc68` (`Mesh`): only
`00dcb94e`. No other Kismet op writes an attached component into an object variable (Original behavior verified
(static), for these xrefs). Headless Ghidra xrefs, re-read 2026-11-30:

```
XREFS TO 0x0060ae80: 00dcb8e4, 00dcb93c, 00dcba1f (FUN_00dcb710); 00e7bb66 (UGameEngine__unknown_00e7ba70); 00e94752 (FUN_00e94590)
XREFS TO 0x019cbc68: 00dcb94e (FUN_00dcb710, DATA)
```
