# UPK patcher capability audit for the K patches (NM-K11)

> Packet NM-K11, wave K0, 2026-11-30. Spec: [work-packets-r3a.md § NM-K11](../work-packets-r3a.md#nm-k11-upk-patcher-capability-audit-re), amended by [work-packets-r3c.md](../work-packets-r3c.md) (row NM-K11). The campaign-neutral table is [docs/engine/upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md) (rows U1-U22); this file holds the body-specific reads and maps every O-row here to its U-row there. Code read at worktree base `228cab1cc`. No client bytes are in this file: only names, indexes, sizes and layouts (K11-3).

## Client build read

All donor and target reads are from the QA client tree (`Stargate Worlds-QA\Working\SGWGame\CookedPC`, read-only), through `upk_info` in the build lane. Every package read reports Epic version 486, licensee 8, engine 3004, compression 0 (0 chunks). ORIGINAL CLIENT VERIFIED (export read), status Original asset verified.

## Legend

- Evidence classes (contract C2): **OCV** ORIGINAL CLIENT VERIFIED (export read), **CCI** CURRENT CIMMERIA IMPLEMENTATION (code read), **SI** STRONGLY INFERRED, **UNR** UNRESOLVED.
- Status labels (C2): Original asset verified, Known limitation, Strongly inferred, Not tested, Unresolved. Every code-side result here is `TEST ONLY / NOT TESTED LIVE`: nothing in this packet was loaded by a client.
- C15 statuses for missing items: absent-verified, not-found-by-search, not-searched-exhaustively, exists-misreferenced, exists-needs-binding, needs-new-reconstruction.
- Export indexes: **0-based** is the `titan-restoration.md` and `clone-objects --roots` base; **1-based** is the `set-properties` ref base and the base of every object ref stored in a package. A ref `-n` is import `n-1`.

## Titan export index, both bases

Package `Packages\Character\MOB_StraegisTitan.upk`: 266 names, 25 imports, 46 exports, package flags `0x1`. OCV, Original asset verified.

| 0-based | 1-based | Class | Object | Serial size | Native tail |
|---|---|---|---|---|---|
| 0-11 | 1-12 | AnimationCompressionAlgorithm_RemoveTrivialKeys | (12 objects) | -- | not read |
| 12 | 13 | AnimNodeBlendBySpeed | root node under the AnimTree | 900 | 0 |
| 13 | 14 | AnimNodeBlendList | child of 12 | 392 | 0 |
| 14 | 15 | AnimNodeSequence | child of 13 | 268 | 0 |
| 15 | 16 | AnimNodeSequence | child of 12 | 296 | not read |
| 16 | 17 | AnimNodeSequence | child of 12 | 268 | not read |
| 17-28 | 18-29 | AnimSequence | 12 sequences | -- | not read |
| 29 | 30 | AnimSet | `StraegisTitan_Anim` | -- | not read |
| 30 | 31 | AnimTree | `MOB_StraegisTitan_Animtree` | 640 | 0 |
| 31 | 32 | BodyComponent | `MOB_StraegisTitan00` | 646 | 8 (property end 638) |
| 32 | 33 | BodySet | `BS_MOB_StraegisTitan` | 2547 | 0 |
| 33 | 34 | MaterialInstanceConstant | -- | -- | not read |
| 34 | 35 | ObjectRedirector | (AnimSet) | -- | not read |
| 35 | 36 | PhysicsAsset | -- | -- | not read |
| 36 | 37 | PhysicsAssetInstance | -- | -- | not read |
| 37 | 38 | RB_BodyInstance | -- | -- | not read |
| 38 | 39 | RB_BodySetup | -- | -- | not read |
| 39 | 40 | SkeletalMesh | `Mesh_StraegisTitan` | 1,023,499 | 1,023,335 (property end 164) |
| 40 | 41 | SkeletalMeshSocket | `SocketName "Loot"`, `BoneName "Origin"` | 76 | 0 |
| 41-45 | 42-46 | Texture2D | 5 textures | -- | not read |

Edit targets in both bases (E-numbers from `titan-restoration.md`):

| Edit | Target | 0-based | 1-based (`set-properties`) |
|---|---|---|---|
| E1 `AnimationTreeName`, E2 `BodyStances`, E4/E5 `CachedNodeNames` | BodySet | 32 | 33 |
| E3 new nodes; E6/E7 death branch | outer AnimTree | 30 | 31 |
| E3/E6/E7 parent `Children` | BlendBySpeed root, or BlendList | 12, 13 | 13, 14 |
| E9 `BodyParticles`, E10 `KismetData` | BodyComponent | 31 | 32 |
| E11 sockets `Heart`, `Base` | SkeletalMesh `Sockets` | 39 | 40 |
| AnimSet 29 sequence refs (E2, E7) | AnimSet | 29 | 30 |

What the Titan carries today (OCV):

- AnimTree 30: `PriorityList`, `MorphConnDrawY`, `PreviewSkelMesh` (ref 40), `PreviewAnimSets` [30], `PreviewCamPos`, `PreviewCamRot`, `NodeTotalWeight`, `DrawWidth`, `NodePosX`, `NodePosY`, and `Children` with 1 element whose `Anim` is ref 13 (the BlendBySpeed, 0-based 12).
- BlendList 13: `TargetWeight` [1.0] and `Children` with 1 element, `Anim` ref 15 (sequence 0-based 14). No `NodeName`.
- BodySet 32: `BodyMaterials`, `Physics` (ref 36), `RefSkelMesh` (ref 40) only. No `BodyStances`, no `AnimationTreeName`, no `CachedNodeNames`.
- BodyComponent 31: `BodyParticles` and `KismetData` both present with count 0.
- Mesh 39 `Sockets`: one entry, socket 40 (`Loot`).
- Names the Titan package does not hold yet (ASCII name-entry scan, OCV): `AnimationTreeName`, `BodyStances`, `CachedNodeNames`, `SGWAnim_SequenceListPlayer`, `SGWAnim_MaskChooser`, `SGWGame`, `NodeName`, `Playback`, `PlaybackChooser`, `Heart`, `Base`, `ParticleSystem`, `ComponentKismetData`. Names it holds: `StrProperty`, `NameProperty`, `Children`, `Sockets`, `BodyParticles`, `KismetData`, `AnimNodeBlendList`, `SkeletalMeshSocket`, `AnimSeqName`. New names go through `ensure_name_with_flags` (`crates/upk/src/patcher/mod.rs:194`) with client load bits (U17).

## Code facts the rows rest on

CCI, Known limitation, `TEST ONLY / NOT TESTED LIVE` unless noted.

| Fact | Where |
|---|---|
| `PropertyEdit` has Int, Float, Bool, Byte, Name, Object, NameArray, CopyFrom; no Str, no struct, no struct array, no object array | `crates/upk/src/patcher/property_write.rs:30-48` |
| A name-array edit refuses any other `ArrayProperty` | `property_write.rs:303-314` |
| A Bool value is 4 bytes after a size-0 tag | `property_write.rs:35`, `:159`; `crates/upk/src/properties.rs:111-116`; `property_remap.rs:183-186` |
| Clone needs a `Level` export in both packages | `crates/upk/src/patcher/object_clone.rs:178-179`; `mod.rs:235` |
| A cloned export's native tail is copied only if it is at most 8 bytes and all zero, or an empty-LOD StaticMeshComponent tail | `object_clone.rs:333-344` |
| An import is added only from a source session | `mod.rs:297-335` (`ensure_import_from`) |
| `OBJECT_ARRAYS` has 7 names, not `Sockets` or `Children` | `property_remap.rs:81-89` |
| Struct fields inside cloned data are walked only for non-atomic structs; Str is skipped as opaque | `property_remap.rs:253-293` |
| `finish` refuses new exports when the depends table holds real lists | `mod.rs:115` (`depends_all_empty = header_end - depends_start == exports.len() * 4`), `mod.rs:417-423` |
| No create-from-scratch export path exists | `object_clone.rs` (only clone), `mod.rs` (no `add_export` outside clone) |

**New blocker, the depends gate.** OCV for the packages, CCI for the code. The creature packages carry real depends lists, so `finish` (`mod.rs:418`) refuses every new export in them, cloned or created:

| Package | Depends span (bytes) | Span if every list were empty |
|---|---|---|
| MOB_StraegisTitan | 392 | 184 (46 × 4) |
| MOB_AncientDrone | 1156 | 564 (141 × 4) |
| MOB_ScavDog | 1560 | 756 (189 × 4) |
| MOB_TwillaTree (`OCV (raw header read, NM-K11 review 1)`) | 1676 | 796 (199 × 4) |

Titan depends lists read (1-based export refs, negative = import): node 12 → [14, 16, 17]; node 13 → [15]; AnimTree 30 → [40, 30, 13]; BodyComponent 31 → [33, 40]; BodySet 32 → [34, -21, -20, 36, 40]; mesh 39 → [41, 34, -21, -20]. A node's list holds its children; the AnimTree's list holds the mesh, the AnimSet and the root node. SI that the cooked loader uses these lists to preload; Known limitation for the patcher either way: NM-K16 rewrites the depends table (every stock list kept, one list appended per new export, refs added to any list); NM-K13 records each new export's own list and its parent's through it.

## Operation table

Nine columns per the spec. `Op` carries its U-row in [upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md). Corrected cells against the pre-filled table are marked **(corr.)**; O14-O17 are new rows.

| Op | Packet | Operation | Supported today | Reuse | Missing feature | Ref or export work | Validation | Owner |
|---|---|---|---|---|---|---|---|---|
| O1 (U4, U17) | K02 | `AnimationTreeName` on Titan BodySet 0-based 32 / 1-based 33 (E1) | no (`property_write.rs:30-48`) | K01 insert-before-None (U2) | `StrProperty` encoder (i32 length with NUL, ASCII, NUL); names `AnimationTreeName` **(corr.: the name is also missing; U17 handles it)** | none; value `MOB_StraegisTitan.MOB_StraegisTitan_Animtree` (SI, donor pattern below) | reparse; K14 | NM-K12 |
| O2 (U6, U7, U17) | K02 | `BodyStances` struct array on BodySet 32 / 33 (E2) | no | K01 tag writer | struct-array writer; **layout read (corr.)**: donor ScavDog BodySet 1-based 27, below | element `AnimationSet` = AnimSet ref 30 (1-based); 4 byte enums per element | reparse; refs resolve; K14 | NM-K15 |
| O3 (U11, U12, U13, U15) | K02; Drone 81 (registry) | PlaybackChooser `AnimNodeBlendList` and an `SGWAnim_SequenceListPlayer` (E3) | no (`object_clone.rs:178-179` needs a `Level`; no create path) | `object_clone.rs` subtree clone and remap | export creation in a package with no `Level`; **depends-table rewrite (corr., O14)** | class import `SGWGame.SGWAnim_SequenceListPlayer` plus the `SGWGame` package import (O12); outer = AnimTree 31 (1-based); archetype = class default; parent: the AnimTree `Children` (donor ScavDog AnimTree 1-based 25 roots its BlendList there) **(corr.: parent resolved by donor, SI for the Titan)** | new export reparses; class ref is the expected class; K14 | NM-K13 |
| O4 (U7, U15, U18) | K02, K03, K08 | Wire a new node into its parent's `Children` (`AnimBlendChild` structs) | no (`Children` not in `OBJECT_ARRAYS`, `property_remap.rs:81-89`) | K01 tag writer | struct-array append with an object ref per element; **parent depends-list entry (corr., O15)** | `Anim` = ref to the new node; `Name` from the donor (`Child1`, `Child2`, `Masked`, `UnMasked`) | ref resolves to the new export; `TargetWeight` count equals `Children` count (SI, donor); K14 | NM-K15 + K13 |
| O5 (U11, U12, U13) | K02 | `MaskChooser` / `MaskStyleChooser` (E3) | no | as O3 | as O3 | class `SGWGame.SGWAnim_MaskChooser` (donor Drone 1-based 131); outer = AnimTree; parent UNRESOLVED for the Titan (NR-41b H1/U1, NX-07 U5). `MaskStyleChooser` class UNRESOLVED (below) | as O3 | NM-K13 |
| O6 (U3, U17) | K02, K05, K08 | `CachedNodeNames` (E4, E5; K05 § 5 rows; Drone) | yes (`NameArray`, `property_write.rs:45`) | K01 | none; on the Titan the property name `CachedNodeNames` and value `Playback` are new names (U17, supported) | none | reparse; `audit-names --strict` | the K packet itself |
| O7 (U11, U7, U15) | K03 | Death node and `D*` branch exports (E6, E7) | no | as O3, O4 | as O3, O4, O14, O15 | outer = AnimTree 31; parent `Children`; sequence names `Death`, `DIdle1`, `DRunF` from AnimSet 30 (1-based); node class UNRESOLVED (Titan U3) | as O3, O4 | NM-K13 + K15 |
| O8 (U6, U7) | K03, K04 | `BodyParticles` struct array on BodyComponent 0-based 31 / 1-based 32 (E9) | no | K01 tag writer | struct-array writer; **donor found (corr.)**: MIS_Components BodyComponent 1-based 1 | `ParticleSystem` ref to the Titan's own particle system (an import; the name `ParticleSystem` is new); `BodySlot`, `SocketName` are Str (O1) | refs resolve to class `ParticleSystem`; K14 | NM-K15 (needs K12 Str) |
| O9 (U6, U7) | K03, K04 | `KismetData` struct array on BodyComponent 31 / 32 (E10) | no | as O8 | as O8; plus a new `ComponentKismetData` export per element if the Titan needs its own (O3 path) **(corr.)** | element `KismetData` = ref to a `ComponentKismetData` export (ScavDog's element refs are imports -27..-31 and -26, not its own ComponentKismetData export; a Titan element may point at an import or at a new export, and which one is UNRESOLVED, C15 not-searched-exhaustively) | as O8 | NM-K15 (+ K13 if new ComponentKismetData exports) |
| O10 (U11, U5, U15, U16) | K04 | `SkeletalMeshSocket` `Heart` and `Base` under mesh 0-based 39 / 1-based 40 (E11) | no | `object_clone.rs` | export creation outside a `Level`; `Sockets` object-array append (`Sockets` not in `OBJECT_ARRAYS`); the mesh's 1,023,335-byte tail must survive (U2 keeps it, `property_write.rs` replaces only the tagged span; no test pins it); O14 | outer = mesh 40 (1-based); append to `Sockets`; `RelativeLocation` / `RelativeRotation` are atomic structs (U8) | mesh reopens; tail bytes unchanged; K14 | NM-K13 + K12 (+ K15 for U8) |
| O11 (U18) | K07 | Twilla `TopPlayback` activation | UNRESOLVED (edit list from NM-D21) | UNRESOLVED | UNRESOLVED | UNRESOLVED; package MOB_TwillaTree also has real depends lists (Original asset verified: depends span 1676 against 796 if empty; `OCV (raw header read, NM-K11 review 1)`) | UNRESOLVED | K11 records the row; NM-D21 fills it. C15 not-searched-exhaustively; next source: NM-D21's edit list |
| O12 (U13) | all | Class import missing from the target package | partly (`ensure_import_from`, `mod.rs:297-335`, needs a source session) | `object_clone.rs` | import creation without a `Level` and without a cloned source object; **two rows for an SGWGame class (package `SGWGame` and the class), corr.** | new import rows appended; ScavDog import 0-based 23 / ref -24 is the class row to copy | import table append-only; K14 | NM-K13 |
| O13 (U14, U17) | all | Names, append-only tables, reopen and inspect | yes (`ensure_name_with_flags`, `mod.rs:194`; reopen in clone) | K01, clone | one command that checks it all, including depends lists (O14) | none | NM-K14 | NM-K14 |
| O14 (U11, U12) new | K02, K03, K04, Drone | Write a package whose depends table holds real lists while adding exports | no (`mod.rs:418` refuses) | `raw_tables.rs` | depends-table walk and rewrite: keep every existing list, append one list per new export | new export's own list (its children, or empty for a leaf); see O15 | reopen; depends list count equals export count; untouched lists byte-equal; K14 | NM-K16 |
| O15 (U15) new | K02, K03, K08 | Add the new node's ref to its parent node's depends list | no | O14 | list read-modify-write | ref of the new child in the parent's list (the AnimTree list for a root, the node list for a child) | parent list contains the new ref; K14 | NM-K16 (add_depends) + K13 (caller) |
| O16 (U16) new | K03, K04 | Edit `BodyParticles` / `KismetData` on a BodyComponent whose tail is 8 bytes and non-zero | partial: `set-properties` keeps the tail in place; cloning a BodyComponent is refused by `object_clone.rs:333-344` | U2 | a fixture with a non-zero tail (K12 test) | none | tail bytes unchanged; K14 | NM-K12 (test) |
| O17 (U8) new | K04 | Write `RelativeLocation` (Vector) and `RelativeRotation` (Rotator) on a new socket | no | `BINARY_STRUCTS` | raw atomic-struct encoder | none | reparse | NM-K15 |

Evidence and status per row: every "Supported today", "Reuse" and "Missing feature" cell is CCI, Known limitation, `TEST ONLY / NOT TESTED LIVE`. Every donor, layout, index and tail cell is OCV, Original asset verified. Parent and value choices marked SI are Strongly inferred. Cells marked UNRESOLVED are Unresolved.

## Donor layouts (K11-2)

All OCV (export read), Original asset verified. Field sizes are tag sizes; the byte count per field includes the 24-byte tag (plus 8 for a struct name). A Bool field is a size-0 tag plus a 4-byte value (28 bytes); this corrects a 1-byte reading in the packet's working notes.

### `AnimBlendChild` (`Children` element), for O4, O7

Donors: ScavDog AnimTree 1-based 25, ScavDog BlendList 1-based 10, Titan AnimTree 1-based 31 and BlendList 1-based 14, Drone `SGWAnim_MaskChooser` 1-based 131.

| Field | Type | Size | Bytes |
|---|---|---|---|
| `Name` | NameProperty | 8 | 32 |
| `Anim` | ObjectProperty | 4 | 28 |
| `Weight` | FloatProperty | 4 | 28 |
| `TotalWeight` | FloatProperty | 4 | 28 |
| `bMirrorSkeleton` | BoolProperty | 0 (+4 value) | 28 |
| `DrawY` | IntProperty | 4 | 28 |
| `None` | -- | -- | 8 |

180 bytes per element; the array adds a 4-byte count (ScavDog AnimTree 25: 1 element, array size 184).

### `AnimNodeBlendList` PlaybackChooser, for O3

Donor ScavDog (`Packages\Character\MOB_ScavDog.upk`, 189 exports) export 0-based 9 / 1-based 10, 636 bytes, tail 0. Fields: `NodeName` `PlaybackChooser`, `TargetWeight` [1.0, 0], `Children` 2 elements: `Child1` → ref 9 (BlendBySpeed, 0-based 8), weight 1.0; `Child2` → ref 172 (SequenceListPlayer, 0-based 171), weight 0. Its parent is AnimTree 1-based 25 (`Children` 1 element, `Child` → ref 10).

### `SGWAnim_SequenceListPlayer`, for O3

Donor ScavDog 0-based 171 / 1-based 172, 216 bytes, tail 0, outer = AnimTree. Fields: `AnimSeqName` Name (`sHit`), `NodeName` `Playback`, `DrawWidth`, `DrawHeight`, `NodePosX`, `NodePosY`, `OutDrawY`. Class import: ScavDog import 0-based 23 (`SGWGame.SGWAnim_SequenceListPlayer`, ref -24). StraegisFighter also exports one (class count 1; not read).

Drone 81 (`registry/bindings-mechanical.md`: a new `SGWAnim_SequenceListPlayer` carrying `mAttack1`, `RAttack1`, `Hit`, `Hit2`): the donor holds a single `AnimSeqName`; whether the class has an array of sequence names, or the Drone needs one node per name, is UNRESOLVED (C15 not-searched-exhaustively; next source: `upk_info --properties` on the other SequenceListPlayer exports (StraegisFighter) and the class default). The Drone's AnimTree (the registry's "AnimTree 33") is export 0-based 33 / 1-based 34 (`query-index scan` of `MOB_AncientDrone.upk` for class `AnimTree`: one export, `MOB_AncientDrone_AnimTree`, size 507). OCV (export read).

### `SGWAnim_MaskChooser`, for O5

Donor AncientDrone (`MOB_AncientDrone.upk`, 141 exports) 0-based 130 / 1-based 131, 604 bytes, tail 0, outer = AnimTree. Fields: `TargetWeight` [1.0, 0], `NodeTotalWeight`, `DrawWidth`, `DrawHeight`, `NodePosX`, `NodePosY`, `OutDrawY`, no `NodeName`. `Children`: `Masked` → ref 14 (BlendBySpeed 0-based 13), weight 1; `UnMasked` → ref 16 (sequence 0-based 15), weight 0. The name `MaskChooser` appears in 24 packages (binary name scan).

`MaskStyleChooser`: the name appears in 10 packages (`AR_J_Falcon`, `BS_Asgard`, `BS_GoauldMale`, `BS_HumanFemale`, `BS_HumanMale`, `BS_JaffaFemale`, `BS_JaffaMale`, `NPC_Child`, `SGWAnimTrees`, `KIS-abilities_human`). In `BS_HumanMale` it is name 428 next to `MaskChooser` (427), and no export or import in `BS_HumanMale`, `SGWAnimTrees` or `NPC_Child` has a class of that name. SI: it is a `NodeName` value, not a class. NM-K11 fix 1 read `BS_HumanMale` (OCV, export read): it has 462 exports in 13 classes and none is an AnimTree or `AnimNode*` class (Texture2D 125, BodyComponent 57, MaterialInstanceConstant 45, RB_BodyInstance 42, RB_BodySetup 42, RB_ConstraintSetup 41, RB_ConstraintInstance 41, SkeletalMesh 29, SkeletalMeshSocket 21, ObjectRedirector 16, BodySet, PhysicsAsset, PhysicsAssetInstance 1 each); `query-index scan` finds 0 exports of `SGWAnim_MaskChooser`, `AnimNodeBlendList` and `AnimNodeBlendPerBone`; no export name is `MaskStyleChooser`. The name is the 12th and last entry of `CachedNodeNames` on its one BodySet (0-based 57 / 1-based 58, `BS_HumanMale`), after `MaskChooser` (name 427 -> name 428). So it is a node name the BodySet caches, and the node itself lives in another package's AnimTree. Its node class stays UNRESOLVED, C15 not-searched-exhaustively; next source: the node classes in `upk_info --classes` of `SGWAnimTrees` and of the AnimTree package the BodySet's `AnimationTreeName` names, then a `NodeName` walk of their node exports.

### `BodyStances` element, for O2

Donor ScavDog BodySet 0-based 26 / 1-based 27, 1533 bytes, tail 0. BodySet fields in order: `BodyStances`, `BodyMaterials`, `Physics` (ref 36), `AnimationTreeName` Str `MOB_ScavDog.MOB_ScavDog_AnimTree`, `RefSkelMesh` (ref 174). Element (count 1):

| Field | Type | Size | Bytes |
|---|---|---|---|
| `AnimationSet` | ObjectProperty | 4 | 28 (ref 24, AnimSet 0-based 23) |
| `Combat` | ByteProperty | 1 | 25 |
| `MeleeDistance` | ByteProperty | 1 | 25 |
| `Weapon` | ByteProperty | 1 | 25 |
| `PadValue` | ByteProperty | 1 | 25 |
| `None` | -- | -- | 8 |

136 bytes per element. A second donor, StraegisFighter BodySet 0-based 61 (2572 bytes, tail 0), carries `CachedNodeNames`, `BodyStances`, `BodyMaterials`, `Physics`, `AnimationTreeName` Str `MOB_StraegisFighter.MOB_StraegisFighter_AnimTree`, `RefSkelMesh`.

### `BodyParticles` element, for O8

Donor MIS_Components (`Packages\Character\MIS_Components.upk`) BodyComponent 0-based 0 / 1-based 1: count 1, array size 167. The only populated donor in a survey of 49 BodyComponents in 22 Character packages (all MOB_*, NPC_*, HM_*, MIS_Components, BS_Drones, BS_HumanMale; MOB_Goauld_Drone 0-based 44 did not parse); every other count is 0, as on ScavDog, StraegisFighter and the Titan, read separately. 93 packages name `BodyParticles` and `BodyComponent`; the other 68 were not read (C15 not-searched-exhaustively for a second donor).

| Field | Type | Size | Bytes |
|---|---|---|---|
| `BodySlot` | StrProperty | 12 (`Systems`) | 36 |
| `SocketName` | StrProperty | 11 (`Ground`) | 35 |
| `ParticleSystem` | ObjectProperty | 4 (import ref -6) | 28 |
| `bHidden` | BoolProperty | 0 (+4 value) | 28 |
| `InstanceParameters` | ArrayProperty | 4 (count 0) | 28 |
| `None` | -- | -- | 8 |

163 bytes per element. An element with a non-empty `InstanceParameters` has no donor layout and no evidence (C15 not-searched-exhaustively); the Titan rows do not need one.

### `KismetData` element, for O9

Donor ScavDog BodyComponent 0-based 25 / 1-based 26 (property end 863, 8-byte tail): count 6, array size 438.

| Field | Type | Size | Bytes |
|---|---|---|---|
| `BodySlot` | StrProperty | 14 (`Abilities`), or 4 (empty) | 38 or 28 |
| `KismetData` | ObjectProperty | 4 | 28 |
| `None` | -- | -- | 8 |

74 bytes per element (64 with an empty `BodySlot`). The ScavDog refs are -27..-31 and -26: imports, not the ScavDog's own `ComponentKismetData` export 0-based 27. Other populated BodyComponents: StraegisFighter 0-based 60 (11 elements), BS_Drones 51 (25), BattleWalker, CA_DroneTank, Carnosaur, Lenny, Rhinolion, TwillaTree (6 or 7 each), AMBRat and StraegisBeacon (1).

`ComponentKismetData` export, if the Titan needs its own: donor ScavDog 0-based 27 / 1-based 28 `Mul_MOB_ScavDog_Death`, 125 bytes, tail 0. Fields: `SequenceEvent` Byte (15), `KeyName` Name (`Death`), `ComponentFloatVar` Float (1.0), `ComponentRecoilVar` Object (ref 168). StraegisFighter has 11 (`Death_MOB_StraegisFighter` 185 bytes; `STR-*` 157 and 217 bytes).

### `SkeletalMeshSocket`, for O10

Donors, all tail 0: Titan 0-based 40 (76 bytes, `SocketName`, `BoneName`); ScavDog 0-based 175 (76 bytes, `ground` on `Origin`); ScavDog 0-based 180 (164 bytes, `Top` on `Bip01_Head`, plus `RelativeLocation` Vector and `RelativeRotation` Rotator). A socket with an offset needs U8 (O17). No Heart or Base socket was ever shipped (the Titan package holds neither name; NY-54g § 3: no shipped carrier), so the bone is a reconstruction choice for NM-K04 (D-NM8), C15 needs-new-reconstruction. Candidate bone names from the Titan name table: `AimBone`, `Bone_Heart`, `BoneName`, `BoneNoise`, `BoneNoise2`, `BoneNoise2_01`, `BoneNoise2_03`, `BoneNoise2_04`, `BoneNoise2_05`, `BoneNoise2_06`, `BoneNoise2_08`, `BoneNoise2_09`, `BoneNoise_01`..`BoneNoise_09`, `Core`, `Head`, `Leg01`, `Leg01Piece01`, `Leg02`, `Leg02Piece01`, `Leg02Piece02`, `Leg03`, `Leg03Piece01`, `Leg04`, `Leg05`, `Leg05Piece01`, `Leg05Piece02`, `Leg06`, `Leg06Piece01`..`Leg06Piece03`, `Leg07`, `Leg07Piece01`, `LegControl01`..`LegControl07`, `MipTailBaseIdx`, `Origin`, `TrackBoneNames` (STRONGLY INFERRED as bones: name-table read only, so `AimBone`, `BoneName`, `MipTailBaseIdx` and `TrackBoneNames` are probably property names; no repo tool parses the RefSkeleton in mesh 0-based 39's tail). The socket layout has a donor (above), so O10 is not a "no donor layout" case.

## Native tails per new-export class (step 3)

`tail_copies_verbatim` (`object_clone.rs:333-344`) copies a tail of at most 8 zero bytes. All OCV.

| Class | Donor (package, 0-based) | Tail | Clone passes the tail rule |
|---|---|---|---|
| AnimNodeBlendList | ScavDog 9; Titan 13 | 0 | yes |
| SGWAnim_SequenceListPlayer | ScavDog 171 | 0 | yes |
| SGWAnim_MaskChooser | AncientDrone 130 | 0 | yes |
| AnimNodeSequence | Titan 14; ScavDog 11 | 0 | yes |
| AnimNodeBlendBySpeed | Titan 12 | 0 | yes |
| AnimNodeRandom | ScavDog 10 | 0 | yes |
| SkeletalMeshSocket | Titan 40; ScavDog 175, 180 | 0 | yes |
| ComponentKismetData | ScavDog 27 | 0 | yes |
| AnimTree (edited, not created) | Titan 30; ScavDog 24 | 0 | n/a |
| BodySet (edited, not created) | Titan 32; ScavDog 26; StraegisFighter 61 | 0 | n/a |
| BodyComponent (edited, not created) | Titan 31; ScavDog 25; StraegisFighter 60 | 8, first i32 non-zero (Fighter `0x1a1`) | no: in-place edit only (O16) |
| SkeletalMesh (edited, not created) | Titan 39 | 1,023,335 | n/a; in-place edit only (O10) |

No new-export class the K patches need carries a native tail. K13 can create or clone every one of them once O12 and O14 exist.

## Titan open items U1-U5 (step 4)

| Item | Question | Answer from the donor reads | Status | C15 / next source |
|---|---|---|---|---|
| U1 | Is there a live AnimTree on the Titan (mesh `+0x2a0`, AnimSet count `+0x2fc`)? | Not answered: a cooked read cannot show runtime state. OCV only that AnimTree 30 exists and is wired to BlendBySpeed 12. | Unresolved | not-searched-exhaustively; NM-V03 lab probe |
| U2 | Is BodySet `+0x74` `AnimationTreeName`? | Partly: `AnimationTreeName` is a `StrProperty` holding `Package.Object` on every populated donor (ScavDog 26, StraegisFighter 61), OCV. The `+0x74` offset is not answered. | Strongly inferred (type and value form); offset Unresolved | not-searched-exhaustively; Ghidra (`re-lookup`) on the BodySet class layout, or NM-V03 |
| U3 | Death node class and branch (`Death`, `DIdle1`, `DRunF`) | Not answered: no donor read shows a death node. The ScavDog death path is a `ComponentKismetData` keyed `Death`, not an AnimTree node. | Unresolved | not-searched-exhaustively; read the AnimTree nodes of a creature whose death plays (NM-C10 bodies) |
| U4 | Compressed packages not scanned | Answered for every package read here: compression 0, 0 chunks (Titan, ScavDog, AncientDrone, StraegisFighter, MIS_Components, NPC_Child, BS_HumanMale and the 22-package survey). | Original asset verified for those packages | not-searched-exhaustively for the other packages in the tree |
| U5 | `RotationRate` | Not answered by any donor read. | Unresolved | not-searched-exhaustively; titan-restoration.md's named source |

## C15 register

| Item | C15 status | Next source |
|---|---|---|
| `StrProperty`, struct-array, object-array writers | needs-new-reconstruction (code) | NM-K12, NM-K15 |
| Export creation and import append without a `Level` | needs-new-reconstruction (code) | NM-K13 |
| Depends-table rewrite (O14, O15) | needs-new-reconstruction (code) | NM-K16 |
| `BodyStances`, `Children`, `BodyParticles`, `KismetData`, socket layouts | exists-needs-binding (donors above) | NM-K15 builds from them |
| Second `BodyParticles` donor; `InstanceParameters` element layout | not-searched-exhaustively | the 68 unread packages naming `BodyParticles` (AR_*, ACC_*, WP-*, VFX, GLB_Components) |
| `MaskStyleChooser` node class | not-searched-exhaustively | node classes of `SGWAnimTrees` and of the AnimTree package named by BodySet 58's `AnimationTreeName` (`BS_HumanMale` has no node exports) |
| Titan mask-node parent | not-searched-exhaustively | NR-41b H1/U1, NX-07 U5 |
| Titan death node class (U3) | not-searched-exhaustively | NM-C10 death bodies' AnimTrees |
| Titan socket bone names for `Heart`, `Base` | needs-new-reconstruction | NM-K04 picks a bone from the candidates; a RefSkeleton parse would confirm them |
| Twilla `TopPlayback` (O11) | not-searched-exhaustively | NM-D21 |

## Neutral-table corrections made in the same commit

[upk-patcher-capabilities.md](../../../engine/upk-patcher-capabilities.md): U4 (the `AnimationTreeName` donor proof that the K02 value is a Str), U11 and U12 (the depends gate: `finish` refuses new exports in a package with real depends lists, and every creature package read has them), U16 (tails: no new-export class has one; BodyComponent's 8-byte tail is non-zero, the SkeletalMesh tail is 1 MB), and a new U23 row for the depends-table rewrite (O14, O15).
