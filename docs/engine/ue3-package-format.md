---
title: "SGW UE3 Package Binary Format"
type: reference
audience: engineers
last_updated: 2026-09-28
---

# SGW UE3 Package Binary Format

> **Type**: reference
> **Audience**: engineers working on [`crates/upk-objects/`](../../crates/upk-objects/), asset extraction, or cover-node recovery
> **Companions**: [cooked-data-pak-format.md](cooked-data-pak-format.md) (the *other* binary format — BigWorld's `.pak`, unrelated), [cover-system.md](../reverse-engineering/findings/cover-system.md) (why cover nodes matter), [crash-dumps.md](../client/crash-dumps.md) (diagnosing a package the client rejects)

Empirical findings about the binary layout of Stargate Worlds' cooked UE3
packages (`.um`, `.umap`, `.upk`). SGW ships a **licensee fork** of UE3 that
deviates from stock in several places, and every deviation below cost real time
to find by staring at bytes. Read this before pointing a stock-UE3 parser at an
SGW package.

**Build identifier**: `file_ver = 486`, `licensee_ver = 6` (this document's
source sample). **Note**: a separate QA `.umap` sample (`Castle-000a0002.umap`,
used by the `castle.nav` spike, issue #46) reads `licensee_ver = 8` — both
values are apparently in circulation across SGW's cooked content. The wire
*format* itself is identical either way; only a handful of `Ar.Ver()`
(Epic-version, not licensee-version) gate constants in native `Serialize`
overrides depend on version, and both samples share `file_ver = 486`. See
[`../reverse-engineering/findings/bsp-model-polys-serialize.md`](../reverse-engineering/findings/bsp-model-polys-serialize.md)
for the `Model`/`Polys` cross-check that surfaced this.

> **Provenance.** These findings come from a 2026 effort to splice actor +
> component clusters from the shipped 8293 beta build into the QA build the
> Cimmeria client targets, recovering cover nodes the QA maps are missing
> (~30+ per Castle_CellBlock tile, ~1,332 across all Atrea maps). A working
> single-node splicer was built and produced structurally valid, LZO-recompressed
> output — but the twelve `tools/ue3_*.py` scripts that implemented it are **no
> longer in the repository** and client-load validation was never completed. The
> format findings survived; the toolchain did not. `tools/ue3_extract_cover_nodes.py`
> and `tools/upk_parser.py` are what remain. If splicing is ever revived,
> everything below is the spec you would rebuild against.
>
> **2026-09 update.** Splicing was revived in Rust as the append-only patcher in
> [`crates/upk/src/patcher/`](../../crates/upk/src/patcher/) (CLI: `upk_patch`). See
> [Writing packages](#writing-packages--the-append-only-patcher). It avoids the
> offset-shifting approach the Python tools took.

## Section ordering

For a typical cooked QA package (`Castle_CellBlock-fffefffd.umap`):

```text
[summary]              0..101
[name table]         101..25686
[import table]     25686..45146
[export table]     45146..219790
[depends table]   219790..229286   <- 4 bytes per export, mostly zero
[serial blobs]    229286..end-of-file
```

### The `total_header_size` trap

**`total_header_size` from the package summary is the end of the *depends
table*, not the end of the export table.** It marks the start of the serial
blobs.

The depends table sits between the export table and the serial blobs. Treating
`total_header_size` as the export-table end makes the last export entry appear
to be about 9 KB long. This is the single most common failure when porting a
stock-UE3 parser to SGW.

## Compression

QA `.umap` files are LZO-compressed (`compression_flags = 2`); shipped 8293 beta
`.um` files mostly are too.

Once decompressed, the in-memory buffer has bytes laid out at their **original
uncompressed offsets** — so every summary offset (`name_offset`,
`import_offset`, `export_offset`, `total_header_size`) is a valid direct index
into the decompressed buffer. No offset translation needed.

Writing a package back out in stock-cooker-compatible form means 1 MB top-level
chunks, each LZO1X-compressed into 128 KB sub-blocks, with `compression_flags = 2`
and chunk descriptors in the summary. A Castle_CellBlock round-trip produced
2.49 MB on disk against 2.79 MB for the original QA tile, and decompressing the
output matched the in-memory uncompressed body byte-for-byte.

## Export table — variable-length trailers

Each export-table entry has a **40-byte fixed preamble** (`class_idx`,
`super_idx`, `outer_idx`, name FName, archetype, flags `u64`, `serial_size`,
`serial_offset`) followed by a **variable-length trailer that the standard UDK
schema does not account for**. SGW's licensee build adds per-entry data —
apparently a `ComponentMap<FName, INT>` whose size varies per actor.

| Class | Entry size | Trailer size |
|---|---|---|
| `SGWSpecCoverNode` (Actor) | 80 bytes | 40 bytes |
| `SGWCoverNodeComponent` | varies | varies |
| Average across all entries | 93 bytes | ~53 bytes |
| Max observed | — | needs a `max_trailer` bound of at least 2000 for ComponentMap-heavy actors |

**A sequential walker cannot assume a fixed stride**, but it does not have to
probe either: the trailer is fully decoded (`FUN_004bc9b0`), so each entry's
length follows from its own counts.

```text
+40      i32 ComponentMap count
         count x { FName name (8), i32 export index }
         u32 ExportFlags
         i32 GenerationNetObjectCount count, then count x i32
         FGuid PackageGuid (16)
```

**`ComponentMap` values are 0-based export indices, not object refs.** Every
other object reference in a package is 1-based (`export index + 1`), so a tool
that remaps the map as refs lands one export off. A component rarely follows
its actor directly in the table, so the wrong entry is usually an unrelated
object. The byte-exact reader and writer are in
[`raw_tables.rs`](../../crates/upk/src/patcher/raw_tables.rs).

### Cover-node trailer layout (40 bytes)

Identical across every `SGWSpecCoverNode` export entry inspected in the 8293
source:

```text
+0..3   ExportFlags        = 0x00000001
+4..7   constant           = 0x000000ce (= 206; unknown semantics)
+8..11  zero
+12..15 NetIndex           = incrementing per-entry (e.g. 0x3ba, 0x3bb, 0x3bc...)
+16..31 PackageGuid        = 16 zero bytes for cover nodes
+32..39 PackageFlags + pad = 8 zero bytes
```

The only non-zero, non-constant fields are `ExportFlags` and `NetIndex`.

## Actor serial blob — 32-byte binary prefix

`SGWSpecCoverNode` exports carry a **32-byte non-property prefix** ahead of the
property tag stream, decoded by comparing cover nodes across the two builds:

```text
+0..3   class_idx (duplicate)  = -(class_import_idx + 1)
+4..7   class_idx (duplicate)  = same as +0
+8..11  -1
+12..15 -1
+16..19 -1
+20..23 per-instance hash    (e.g. 0x03af88e0 — appears position/spawn-derived)
+24..27 zero
+28..31 per-instance NetIndex (small positive integer)
```

The two duplicate `class_idx` slots at `+0..7` are **real import references** —
any tool that relocates an actor between packages must remap them, not copy them
through. The remaining fields are per-instance state.

### QA-build placed actors: the prefix is an `FStateFrame` plus `NetIndex`

In `StaticMeshActor` and `InterpActor` exports from the QA maps, the same 32
bytes read as the state frame written by `UObject::Serialize`, followed by the
object's `NetIndex`:

```text
+0..3    Node        = the actor's class (import ref)
+4..7    StateNode   = same
+8..15   ProbeMask   = 0xFFFFFFFFFFFFFFFF
+16..19  class-dependent (0x00320031 for InterpActor, 0x006f0074 for StaticMeshActor)
+20..23  zero
+24..27  -1
+28..31  NetIndex
```

A clone must remap `+0` and `+4`, and should set `NetIndex` to `-1`
(`INDEX_NONE`): the source value belongs to the source package's net-object
numbering. `+16..19` copies through from a source actor of the same class.

`ActorComponent` exports carry an 8-byte prefix instead: `TemplateOwnerClass`
(an object ref, usually 0) then `NetIndex`. A `StaticMeshComponent` with no baked
lighting ends with 4 zero bytes after its property list (an empty `LODData`
array); one with a vertex lightmap carries kilobytes of inline bulk data there.

A component placed without lighting but with an LOD entry carries `1, 0, 0, 0`
instead: one `FStaticMeshComponentLODInfo` whose `ShadowMaps` and
`ShadowVertexBuffers` arrays are empty and whose `LightMap` type is `LMT_None`
(region 3's ring base, `Castle_CellBlock-fffeffff` export 1616). The cloner
copies that shape verbatim, since it names no object, and refuses any non-zero
word in it.

SGW's `BodyComponent` is the exception to the 8-byte prefix of the other `*Component` classes: it carries only `NetIndex` (4 bytes) before its tags, with no `TemplateOwnerClass`. In `MOB_StraegisTitan.upk`, `MOB_StraegisTitan00` is NetIndex 31, then `BodyVisuals` (ArrayProperty, 610 bytes), then `None`; 4 + 24 + 610 + 8 is its full 646 bytes, with no native tail (ORIGINAL CLIENT VERIFIED, NM-K04-T3). The patcher's `layout::has_template_prefix` holds the exception list.

## Component serial blob — 226-byte prefix + 594-byte suffix

`SGWCoverNodeComponent` exports wrap their property stream in substantial
opaque binary data:

```text
+0..225      class-specific Serialize data    (probably cover-slot geometry refs)
+226..413    property tag stream (15 FName refs, terminated by 'None')
+414..1007   class-specific Serialize data    (cover-slot positions / fire links / force-field state)
```

The property stream carries `CullDistance`, `CachedCullDistance`,
`HiddenEditor` (bool), and a nested `LightingChannels` struct with
`bInitialized` and `Static`. It contains **no `ObjectProperty` refs**, and an
empirical scan found no `class_idx`-shaped values in the 226-byte prefix — so
copying both binary regions verbatim is safe when relocating a component.

## Prefab archetypes — the cooked `StaticMeshComponent` stub

When the cooker writes a `PrefabInstance` out to a streaming chunk, the
prefab's actors are **flattened**: each becomes an ordinary top-level export
outered straight to `PersistentLevel`, not to the `PrefabInstance`. Walking
the `Outer` chain looking for a `PrefabInstance` parent therefore finds
nothing — measured across all 144 `Castle` chunks, `prefab_outer_actors` is 0
while 963 actors are archetype-instanced.

What marks them instead is the export table's **`Archetype`** field, and there
are two independent chains per actor:

| Chain | Rooted at | Carries |
|---|---|---|
| component | `Archetype` of the `StaticMeshComponent` export | `StaticMesh` |
| actor | `Archetype` of the `StaticMeshActor` export | `bCollideActors`, `Rotation`, `DrawScale3D` |

The instance's own cooked `StaticMeshComponent` is a **stub**: a property
stream holding only per-instance overrides — typically `CullDistance`,
`CachedCullDistance`, `IrrelevantLights`, sometimes `BlockRigidBody` — and
**no `StaticMesh` property at all**. UE3 does not need one there; property
lookup falls through to the archetype for anything the instance does not
override.

```text
chunk export   StaticMeshComponent          (stub, no StaticMesh)
     |  ExportEntry::Archetype  (negative => import)
     v
import chain   Em-Props
                 . EM-ComputerTower00_Pf0           (class Prefab)
                 . EM-ComputerTower00_Pf0_Arc1      (class StaticMeshActor)
                 . StaticMeshComponent0             (class StaticMeshComponent)
     |  open Em-Props.upk, find the export at that dotted Outer path
     v
template component property stream (component prefix, offset 8)
     StaticMesh = Obj(1541)  ->  Em-Props:EM-ComputerTower00
```

Three traps:

1. **The actor archetype is a dead end for the mesh.** The template actor
   (`..._Arc1`) carries `Tag`, `CollisionComponent` and placement properties —
   but *not* `StaticMeshComponent`. Only the component's own archetype leads
   to `StaticMesh`.
2. **The template's object name is not unique.** Every SGW prefab names its
   component `StaticMeshComponent0`; `Em-Props.upk` alone holds 218 of them
   (and 278 `RB_BodySetup`). A `(package, object_name)` index cannot
   disambiguate. Resolution has to match the full dotted `Outer` path inside
   the package. The first path component after the package name *is* unique
   (it is a top-level `Prefab` export), which is what lets a name-keyed index
   still locate the right **file**.
3. **A template's `StaticMesh` may itself be an import into a third package.**
   `EM_Earth_Military`'s tent prefabs reference
   `SGW_Weather:DoorwayPrecipitationPlanes`. The resulting key must name the
   package the *mesh* lives in, not the prefab's.

### `bCollideActors` — render-only geometry with real collision data

`AActor::bCollideActors` defaults to `true` and the cooker omits defaults, so
the property appears **only** when an actor is non-colliding. It is set on the
prefab *template* actor and inherited, or set directly on a chunk-local actor.

This matters because the cook does **not** strip collision from a
non-colliding actor's `StaticMesh`: the kDOP tree is present and populated, so
nothing downstream of the mesh can tell such an actor apart from a wall.
Measured on `Castle`: 26 of 86 prefab templates set it `false`, and their
**374 instances** inherit it; a further **1,196** chunk-local actors set it
on themselves. 374 + 1,196 = **1,570** actors suppressed in all. 17 of the
26 templates are
`bHidden = true, Group = PrecipPlanes`: flat cards placed in tent, bunker and
guardhouse **doorways** so snow renders there. The rest are icicles, floor
signs, wall panels, hoses, pipes, security cameras, crates and wall lights.

Any consumer that rasterises cooked geometry has to honour the flag. Emitting
those 1,570 actors into `castle.nav` splits the exterior from one walkable
component into three and leaves the Stargate DHD with no floor under it.

### Property inheritance, and the one property that must NOT be inherited

Instance properties override the archetype's; absent ones inherit. That is
what makes the `StaticMesh` lookup work, and it applies equally to
`bCollideActors`, `Rotation`, `DrawScale` and `DrawScale3D`.

It does **not** apply to `Location`. A prefab template actor's `Location` is
its offset *inside the prefab* (`(128, -2031.99, 0)`); inheriting it would
place the instance at that offset from the world origin. Every cooked
instance carries its own absolute `Location`, so the case does not arise in
the SGW data — but a resolver that merges the whole property set blindly will
scatter geometry the first time it meets a map where one does not.

Component-local `Translation` / `Rotation` / `Scale` / `Scale3D` are absent
from every `Castle` component, instance and template alike, so the actor
transform is the whole story there.

## ULevel binary layout

The `PersistentLevel` export (class `Level`) serializes:

```text
+0..3            i32 NetIndex
+4..11           FName `None` (the level has no tagged properties)
+12..15          i32 Actors owner ref (the level's own 1-based export ref)
+16..19          i32 Actors count
+20..            Actors[count], count x i32 object refs; Actors[0] is the WorldInfo
+20+count*4..    FURL (Protocol FString `unreal`, ...), Model, ModelComponents,
                 GameSequences, cached physics data, NavLists, CoverLists, ...
```

`+4..11` is a property terminator, not a fixed constant: parse the tagged list
from `+4` and take the array from wherever it ends.

> **Corrected 2026-09.** This section used to place a standalone `WorldInfo` ref
> at `+20` and start the array at `+24`. That reads one element too many: in
> `Castle_CellBlock-fffdfffc` (count 365) the i32 at `+20+365*4` is `7`, the
> length of the `unreal` protocol string. `WorldInfo` is simply element 0.

Appending an actor means inserting its ref at `+20 + count*4` and incrementing
the count. The export grows, so its data has to move; the patcher appends the
new copy at the end of the file instead of shifting every later export (see
[Writing packages](#writing-packages--the-append-only-patcher)).

Sanity check before trusting a parse: the count at `+16` should be in
`[1, 10000]`. SGW levels run roughly 200–1500 actors.

## Property tag stream layout (UE3 ver 486)

```text
loop until 'None':
    FName name                     (i32 name_idx + i32 name_number)
    FName type
    i32  size
    i32  array_index
    type-specific extras:
        StructProperty:  FName struct_name (8 bytes)
        ArrayProperty:   FName inner_type  (8 bytes, since ver 332)
        BoolProperty:    u32 value (4 bytes; size == 0, no value bytes follow)
        (others):        no extras
    value bytes of length `size`
```

Three version-specific traps:

- **`BoolProperty` has `size == 0`** and carries its value as 4 tag-embedded
  bytes where the value bytes would normally be. Miss this and every subsequent
  property in the stream is misaligned.
- **`ByteProperty` has no enum-name FName in ver 486.** That is a UDK ver 633+
  addition. A parser written against modern UDK will over-read here. (The
  crate's own parser did until 2026-09: it skipped 8 bytes whenever the i32 at
  the value looked like a name index, which swallowed the next tag on Kismet
  and Matinee objects such as `InterpTrackMove.MoveFrame`.)
- **`ArrayProperty` carries no inner-type FName in ver 486 either.** The
  "since ver 332" row in the table above describes stock UE3; SGW's stream does
  not have it. A flat byte-skip that jumps by the tag's declared `size` — which
  already covers the array's entire nested content, inner `None` terminators
  included — lands byte-exactly on the next tag. Consuming an extra 8 bytes
  desynchronises the stream. Verified against 1744 `Terrain` exports whose
  native trailer then decodes to the exact declared export size.

### Array contents

With no inner-type name in the tag, an array's element type has to come from
its shape. The value is an `i32 count` followed by the elements:

| Element type | Layout | How to recognise it |
|---|---|---|
| Struct (`OutputLinks`, `VariableLinks`, `InputLinks`, `Links`, `EventTrack`, `Points`) | each element is a full tagged property list ending in `None` | parses cleanly and ends exactly at `size` |
| Object ref (`SequenceObjects`, `LinkedVariables`, `InterpGroups`, `InterpTracks`, `SMComponents`, `Materials`, `Targets`) | `count` x i32 | `size == 4 + 4 * count`; **indistinguishable from an int array by shape**, so identify by property name |

Struct arrays nest: a Kismet event's `OutputLinks[n].Links[m].LinkedOp` is an
object ref two arrays deep. Binary structs inside elements (`Vector` in
`InterpCurvePointVector.OutVal`) still serialize raw.

## Texture2D pixel format (`EPixelFormat`)

A `Texture2D` export's `Format` ByteProperty indexes the client's
`GPixelFormats` table at `0x01dd6a08` in SGW.exe (stride `0x24`; the UTF-16
names start at `0x018f7960`). The D3D init code that fills each entry's
`PlatformFormat` field (`0x01dd6a20 + n * 0x24`) pins the order:

| Byte | `EPixelFormat` | PlatformFormat | Size |
|---|---|---|---|
| 0 | `PF_Unknown` | 0 | none |
| 1 | `PF_A32B32G32R32F` | `0x74` (D3DFMT_A32B32G32R32F) | 16 B/pixel |
| 2 | `PF_A8R8G8B8` | `0x15` (D3DFMT_A8R8G8B8) | 4 B/pixel |
| 3 | `PF_G8` | `0x32` (D3DFMT_L8) | 1 B/pixel |
| 4 | `PF_G16` | 0 | 2 B/pixel |
| 5 | `PF_DXT1` | `'DXT1'` FourCC | 8 B per 4x4 block |
| 6 | `PF_DXT3` | `'DXT3'` FourCC | 16 B per 4x4 block |
| 7 | `PF_DXT5` | `'DXT5'` FourCC | 16 B per 4x4 block |
| 8 | `PF_UYVY` | `'UYVY'` FourCC | 2 B/pixel |

Stock cooked data agrees. `BS_HF_Torso00_D` is 512x256 with byte 5 and 10
mips, and its mip 0 is 65,536 bytes (8 bytes per 4x4 block, so DXT1). Hair
textures use byte 7 (DXT5).

A tagged property equal to its class default is not serialized, and the
default `Format` is 0. A texture with no `Format` tag is `PF_Unknown`, not
A8R8G8B8.

`crates/upk-objects/src/texture2d.rs` (`PixelFormat::from_byte`) follows this
table, and `from_byte_follows_client_gpixelformats_table` pins it. Before
#839 the map was off by two (3 = DXT1, 5 = DXT5), so DXT1 textures decoded
as DXT5 and DXT5 textures as `Unknown`.

## Coordinate system

The SGW in-game HUD reports coordinates in a swizzled, scaled form:

```text
world (X, Y, Z) in unreal units  =  HUD (Z, X, Y) × 100
```

HUD X maps to world Y, HUD Y to world Z, HUD Z to world X. Validated against
`SGWSpecCoverNode_105`, which sat ~800 uu from a player standing position where
the HUD read `X=-295.407, Y=68.511, Z=-169.726`.

Apply this whenever you correlate a HUD reading against package data or
server-side entity positions.

## Terrain actor serial blob — property stream + native trailer

`Terrain` is an `AActor` subclass, so its export opens with the 32-byte actor
prefix above, then a normal property tag stream, then a native trailer written
by `ATerrain::Serialize` (`SGW.exe` @ `0x007517C0`):

```text
+0x000  i32   Heights.Num              = NumVerticesX * NumVerticesY
+0x004  u16   Heights[N]               0x8000 == no displacement
+????   i32   InfoData.Num             = same N
+????   u8    InfoData[N]              bit 0 = TID_Visibility_Off
+????   i32   AlphaXSize               binary copy of the tagged property
+????   i32   AlphaYSize               binary copy of the tagged property
+????   i32   WeightedTextureMaps.Num  1..3 in shipped content
+????   [i32 len + len bytes] * that count
+????   i32   WeightMapTextures.Num    0 in shipped content
+????         lighting GUIDs + foliage proxy data — 92..3304 bytes, undecoded
```

Parsed by [`crates/upk-objects/src/terrain/`](../../crates/upk-objects/src/terrain/);
triangulated into navmesh collision geometry by
[`crates/navmesh-extractor/src/terrain.rs`](../../crates/navmesh-extractor/src/terrain.rs).

Four things a new parser gets wrong:

- **Height scale is `(h - 32768) / 128` in actor-local units**, then scaled by
  `DrawScale * DrawScale3D.Z`. Only that bias maps the flat `0x8000` sheet in
  Castle_CellBlock onto the shipped navmesh's BW y ≈ 0 ground plane.
- **`DrawScale3D` defaults to `(100, 100, 100)`, not `(1, 1, 1)`,** when the
  property is absent. All 144 `Castle` terrains and 400 of 1600
  `Castle_CellBlock` terrains omit it; at `(1, 1, 1)` their patches would be
  1 cm wide instead of the 100 cm the world grid demands.
- **`InfoData` visibility is read per-quad, keyed by the quad's lower-left
  corner vertex.** The final heightmap row and column therefore never gate a
  quad.
- **`NumSectionsX * NumSectionsY` is a render partition of one heightmap**, not
  a terrain count. A `Castle` chunk has one `Terrain` export and 25
  `TerrainComponent` exports; a `Castle_CellBlock` chunk has 25 `Terrain`
  exports and 25 `TerrainComponent` exports. Walk every `Terrain`-class export
  and treat each independently.

## Writing packages — the append-only patcher

[`crates/upk/src/patcher/`](../../crates/upk/src/patcher/) writes packages, under one rule:
**no existing byte moves.** Bulk-data headers store their own absolute file
offset, so a writer that re-lays a package out must find and fix every one (the
2026-05 Python splicer needed a `bulkfix` pass for exactly this). The patcher
never shifts anything:

```text
[summary]            patched in place (counts, offsets, compression cleared)
[original body]      verbatim, at its original offsets; the old tables become dead space
[new export data]    appended (including the new copy of any export that grew)
[name table]         original bytes + new entries
[import table]       original bytes + new entries
[export table]       original entries (size/offset patched where data was replaced) + new
[depends table]      stock lists + added refs + one list per new export (verbatim when nothing is added)
```

- The tables stay contiguous from `name_offset` to `total_header_size`, which
  now equals the file length. That span is what the UE3 linker precaches.
- Output is always uncompressed: `compression_flags = 0`, no chunk table, and
  `PKG_StoreCompressed` (`0x02000000`) cleared from the package flags. The
  uncompressed summary is exactly `name_offset` bytes, so it fits in place.
- The last generation's export and name counts are updated.
- A relocated export is scanned for self-referential offsets (an i32 equal to
  its own file position + 4, the inline bulk-data signature). Finding one is an
  error rather than a silent corruption. No `Level` export has tripped it.
- Cloning remaps every name index and object ref through
  [`property_remap.rs`](../../crates/upk/src/patcher/property_remap.rs), adding
  names and imports (with their outer chains) to the target as needed. Arrays
  are handled per [Array contents](#array-contents); a bare i32 array whose
  name is not a known object array is an error, as is any ref that does not
  resolve to a cloned object, an explicitly mapped one, the level or an import.
- [`object_clone.rs`](../../crates/upk/src/patcher/object_clone.rs) clones object graphs: each root
  brings everything outered to it, recursively. Actors (`RF_HasStack`,
  `0x0200000000000000`), components and plain objects differ only in prefix.
  Cloned actors are spliced into the level's actor array, and a cloned root
  `Sequence` is appended to its parent's `SequenceObjects`; without that the
  engine never registers its events.
- A root takes a free FName instance number under its new outer. Two exports
  with the same outer, name and number are one object to UE3, so copying
  `InterpActor_7` beside an existing `InterpActor_7` would construct one over
  the other. The number is also what makes a same-package sequence clone
  addressable: `..._Pf0_Seq` becomes `..._Pf0_Seq_0`.

- **Name entries carry load bits.** Every name-table entry has `RF_LoadForClient`
  (`0x0001_0000_0000_0000`), `RF_LoadForServer` and `RF_LoadForEdit` in its
  flags (`0x0007_0010_0000_0000` is the usual value). The name-table loader
  (SGW.exe `0x4bad20`, the "serializing name map" step of the linker tick
  `0x4beca0`) ANDs each entry's flags with the linker's load-context mask and
  stores FName `(0, 0)`, which is `None`, when nothing is left. The FName
  reader (`ULinkerLoad::operator<<(FName&)`, `0x4bc660`) then returns `None`
  with no error and still consumes the 4-byte number. In a tagged property
  list a `None` tag ends the list, and the rest of the object is read from
  the wrong offset (the first sign was a name index like `0xB5000000`, three
  bytes before a `None`, out of range, and an access violation at `0x4bc6a0`).
  The string `Dynamic` is client-loadable in Castle's table and editor-only in
  Ihpet's, so cloning Castle's `LightingChannels` struct (it names `Dynamic`)
  into Ihpet froze the client (client patch 010, fixed in 011).
  `PatchSession::ensure_name_with_flags` reuses a name only when the
  target's entry has every load bit the source's had, and otherwise adds a
  second entry for the same string, which the table allows and the original
  entry's stock readers never see. A structural parse cannot detect this; the
  `upk_patch` clone check and `upk_patch audit-names` read the names. Stock
  packages do name editor-only entries, but only on objects that lack
  `RF_LoadForClient` themselves (a `Brush`, a `DrawLightConeComponent`), which
  the client never serializes, so the audit looks only at client-loaded
  objects and is empty on any unmodified package.

```bash
# Rewrite a chunk uncompressed with no content change
upk_patch roundtrip <in.umap> <out.umap>

# List property names, in client-loaded exports FROM.., that the client would read
# as None (clone-objects runs this on its new objects and fails on a hit or on
# an object it cannot follow; --strict does the same for audit-names)
upk_patch audit-names <package> --from 250 [--strict]

# Clone roots (0-based export indices in <source>) with everything outered to them.
# <source> may be the same file as <target_in>.
upk_patch clone-objects <target_in> <source> <out> --roots 772,216,218 \
    --map 764:764,220:226 \    # source export -> existing target export, not cloned
    --anchor 1192:1174         # place relative to target actor 1174 as the
                               # originals sit relative to source actor 1192, yaw included
                               # (or --first-at X,Y,Z / --offset DX,DY,DZ, UE units)

# One copy of the whole root set per --first-at point, all in one session: the
# tables are written once and each copy's root sequence takes the next free
# instance number (`..._Seq`, `..._Seq_0`, ...). Client patch 010 places eight rigs this way.
upk_patch clone-objects <target_in> <source> <out> --roots 772,1192,216,218 \
    --map 764:104 --first-at X1,Y1,Z1 --first-at X2,Y2,Z2
```

Both commands refuse to write over their input and re-open the output to check
that every untouched export reads back byte-identical.

Which edits the patcher supports today, which are missing, how a patched
package is validated and which packet adds each missing edit:
[upk-patcher-capabilities.md](upk-patcher-capabilities.md).

**Client-load status:** confirmed 2026-09-19. A patched `Castle_CellBlock-fffdfffc`
(uncompressed, tables at the end, 6 cloned exports) loads in the QA client and
the cloned actors render. See
[the ring-transport Phase 0 notes](../analysis/ring-transport-cellblock-castle/README.md#phase-0-status).

## Open format questions

Unresolved when the splicing effort stopped. Each is a real gap in the format
understanding above, not merely a tooling limitation.

| Question | Why it matters |
|---|---|
| Are `NetIndex` collisions tolerated? | `NetIndex` appears in both the export trailer (`+12`) and the actor prefix (`+28`). If a relocated actor carries a `NetIndex` the destination package already uses, replication behaviour is unknown. Synthesising a fresh index (max existing + 1) is the obvious mitigation, untested. |
| What is the per-instance hash at actor prefix `+20..23`? | Differs per actor. Candidates: position-derived (`HashLocation`), spawn-time-derived, or replication-related. Comparing hashes across actors with known positions would settle it. |
| What is in the component's 594-byte suffix? | Likely cover-slot geometry — slot positions and fire-link references. If it references other exports by index, any relocation that copies it verbatim silently corrupts those references. |
| Does `Level` hold post-`Actors` references needing patching? | After `Actors[]` come URL, Model, ModelComponents, GameSequences, `NavListStart`, `CoverListStart`, `CoverListEnd`. SGW's cover-linkage data specifically is undecoded. |

**Resolved** (2026-09-19, issue #46): the `Model` (BSP) export format —
`UModel::Serialize`'s full field order and sizes, `FBspNode`/`FBspSurf`
layouts, and whether cooked packages strip `Polys` (they don't) — is now
documented in
[`../reverse-engineering/findings/bsp-model-polys-serialize.md`](../reverse-engineering/findings/bsp-model-polys-serialize.md)
**and implemented** in
[`crates/upk-objects/src/model/`](../../crates/upk-objects/src/model/).
That was previously an open question for this document's scope too (a
`Model` export's serial data is exactly the kind of "variable-length
trailer" this document otherwise catalogs) but is substantial enough to
warrant its own finding doc rather than a section here.

### `Model` / `Polys` deserializers

[`crates/upk-objects/src/model/`](../../crates/upk-objects/src/model/) is
the live decoder, structured like its `static_mesh` sibling:

| File | Holds |
|---|---|
| [`model/mod.rs`](../../crates/upk-objects/src/model/mod.rs) | The full `UModel` / `UPolys` wire-layout table in module docs, plus re-exports |
| [`model/types/mod.rs`](../../crates/upk-objects/src/model/types/mod.rs) | `Model`, `BspNode`, `BspSurf`, `BspVert`, `Poly`, `Polys`; the `EPolyFlags` / `EBspNodeFlags` filter table; `Model::triangulate` (node → convex fan) and `Model::surf_normal` |
| [`model/parse/mod.rs`](../../crates/upk-objects/src/model/parse/mod.rs) | `deserialize_model` / `deserialize_polys` and the field-offset constants |
| [`model/types/tests.rs`](../../crates/upk-objects/src/model/types/tests.rs) | Triangulation, winding, flag-filter and out-of-range unit tests |
| [`model/parse/tests.rs`](../../crates/upk-objects/src/model/parse/tests.rs) | Byte-exact wire-format fixtures, including the "an empty `Model` is exactly 108 bytes" arithmetic self-check |

Two properties of this decoder are worth knowing before you use it:

- **Exact consumption is enforced.** Both entry points error if the
  declared fields stop short of, or overrun, the export's serial data.
  Everything after `Verts` is skipped by declared size, so an upstream
  off-by-one surfaces *only* as a non-zero remainder; accepting it
  silently would let a mis-parsed `Nodes` array reach downstream code
  looking plausible.
- **The `EPolyFlags` bit meanings are assumed, not re-derived.** The
  filter is a named table in `model/types/mod.rs`, and
  `Model::triangulate` reports a per-flag triangle exclusion count for
  *every* entry regardless of whether the active filter uses that bit —
  so a wrong assumption shows up as an implausible drop count rather
  than as a silent hole. On `Castle-000a0002.umap` the only observed
  `PolyFlags` values are `0xE00` and `0x200`, and the filter excludes
  nothing.

The consumer is
[`crates/navmesh-extractor/src/bsp.rs`](../../crates/navmesh-extractor/src/bsp.rs),
which classifies each `Model` by its owning export's class (`Level` →
world space; `Brush`/`BlockingVolume` → actor transform;
`TriggerVolume`/`DynamicTriggerVolume` → excluded).

## Related documents

- [`crates/upk-objects/`](../../crates/upk-objects/) — the live Rust
  deserializers for UE3 objects in these packages (`StaticMesh`, `Terrain`,
  `Model`/`Polys`, `Texture2D`, bulk data, cross-package export index).
- [`../reverse-engineering/findings/bsp-model-polys-serialize.md`](../reverse-engineering/findings/bsp-model-polys-serialize.md) —
  `UModel`/`UPolys`/`FBspNode`/`FBspSurf`/`FPoly` binary layout, byte-exact
  validated against real package data.
- [cooked-data-pak-format.md](cooked-data-pak-format.md) — BigWorld's `.pak`
  resource format. Different format, different pipeline; do not confuse them.
- [cover-system.md](../reverse-engineering/findings/cover-system.md) — what the
  cover nodes in these packages do at the gameplay layer, and why the QA build's
  missing nodes matter.
- [upk-patcher-capabilities.md](upk-patcher-capabilities.md) — per-operation
  table of what the append-only patcher can edit, and the validation ladder
  every patched package passes before a client loads it.
- [crash-dumps.md](../client/crash-dumps.md) — the minidump pipeline to reach
  for when the client rejects a package you have written.
