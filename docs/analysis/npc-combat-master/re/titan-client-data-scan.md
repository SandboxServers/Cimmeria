# Straegis Titan: compressed packages and map placements (NM-D34-79b)

> **Type**: reference
> **Audience**: engineers
> **Last updated**: 2026-12-01
> **Packet**: NM-D34-79b (wave TF1; dossier rows T79-11, T79-27 and § 1 "Original placement" of [straegis-titan-79.md](../npc/straegis-titan-79.md))
> **Result**: asset reads only, not a gameplay result. TEST ONLY / NOT TESTED LIVE. Nothing was run in the game, so every row is `not tested`.

Evidence classes (C2) are capped at STRONGLY INFERRED in this file by the
packet brief, even where the read is byte-exact. Each search carries a C15
class and names its tree, file count and terms. No client bytes were copied
into the repo; this file cites paths, names, indices, sizes and hashes only.

## Summary

- **U4 is closed.** In the QA tree, 3,890 of 5,488 cooked packages are
  LZO-compressed (`PKG_StoreCompressed`), and all 3,890 are `.umap` files. The
  earlier byte scan could not read inside them. After decompression through
  `crates/upk`, **no compressed package names the Titan** in its name table,
  import paths or export paths. The Editor tree gives the same answer for its
  4,537 compressed maps.
- **Only three packages name the Titan**, in both trees, with identical
  hashes: `MOB_StraegisTitan.upk`, `Straegis-VFX.upk` and `GLB_Components.upk`.
  All three are uncompressed and were already known (NX-04, NX-05, NX-32d).
- **No cooked map places the Titan.** No `.umap` in either tree names it, so
  there is no placement actor to read and **no draw scale in a cooked map**.
  The Titan's size in the client stays the mesh's native size unless the
  server or a spawn path outside the cooked maps sets one.

## 1. Method and tools

Inputs read first: `docs/reverse-engineering/findings/straegis-titan-animation-path.md`
(U4 row, "No other referrers" row, the cross-tree scan bullets at lines 109-118),
`straegis-titan-assets.md` (scale rows, lines 114, 140-142, 183),
`straegis-titan-vfx-and-tasker.md` (the `.umap` row, line 207),
the dossier § 1, § 2 and § 10 rows, and `re/asset-trees.md` § 1 (trees).

**Search terms.** The animation-path finding does not list its "four Titan
names" in one place; its bullets name `StraegisTitan_Anim`,
`MOB_StraegisTitan_Animtree` and `BS_MOB_StraegisTitan`. This scan used one
case-insensitive regular expression that covers all of them and more:

```text
(?i)straegis[ _-]?titan|str-titan
```

It matches `StraegisTitan`, `Straegis_Titan`, `Straegis Titan`,
`Straegis-Titan` and the VFX prefix `Str-Titan`.

**Trees.**

| Tree | Root read (read only) | `.upk` | `.umap` | Total |
|---|---|---|---|---|
| QA | `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` | 405 | 5,083 | 5,488 |
| Editor (BD-L2) | `C:\Users\Steve\source\projects\SGW\Editor-download\extracted\SGWGame` (whole `SGWGame`, so `Content\Maps` too) | 411 | 5,132 | 5,543 |

The QA total matches the 5,488 of the earlier byte scan. The Editor counts
match `re/asset-trees.md` § 1. The Launcher tree was not scanned (see § 6).

**Tools.** Built through the lane, release profile, target
`B:\targets\nm-d34-79b`:

```powershell
pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_info --bin extract_actors
```

`upk_info` opens each package with `cimmeria_upk::Package::open`, which
inflates the compressed chunks, and prints the summary (package flags,
compression flags and chunk count), the name table, every import path and
every export path. One call per file:

```powershell
upk_info.exe <file> --names --imports --exports 100000000
```

A scratch PowerShell script (kept in the worktree's ignored `.scratch\`, not
committed) ran that call for every `.upk` and `.umap` under a root with 8
parallel workers, kept the summary lines and the lines matching the terms, and
wrote one CSV row per file. QA took 62 s, Editor 76 s.

**Index base.** `upk_info` prints `[i]` as the **0-based** table index and
`(ref n)` as the object reference: exports `n = i + 1`, imports `n = -(i + 1)`.
This file quotes the 0-based `[i]`.

**What the scan reads and what it does not.** It reads every FName in the
name table and every import and export object path. Any object reference a
map or package makes (a class, archetype, mesh, BodySet, AnimSet, template
object) needs the referenced name in the name table, so this covers every
object reference. It does not read string property values (`StrProperty`)
inside compressed export data. The `.scratch` CSVs list every file with its
size, flags, chunk count and hits.

**Positive control.** A second pass over the QA tree with
`(?i)straegis|SpawnPoint|Spawner` found matches in 323 compressed files. For
example, compressed `Maps\Castle_CellBlock\Castle_CellBlock-fffffffe.umap`
names a Kismet sequence `StraegisAttack` (name 615, `Sequence` export 952),
and compressed `Lucia-00070002.umap` and `Menfa_Dark-00020003.umap` import
`STR-Props.Straegis*` textures. So the method does read names inside
compressed maps; the Titan-term pass finding nothing there is not a
decompression failure. `StraegisAttack` is a camera matinee: its
`SeqVar_Object` export 987 holds `TheWorld.PersistentLevel.CameraActor`,
export 988 holds no object, and its `SeqAct_Interp` (891) and
`SeqEvent_Designer` (921, comment "Designer 0:  Begin Matinee") name no pawn.
It does not reference the Titan.

## 2. U4: compressed packages

**Compression counts.** `PKG_StoreCompressed` is package-flag bit
`0x02000000`. In both trees every file with that bit has one or more
compressed chunks, and every file with chunks has the bit (0 mismatches).

| Tree | Files | Compressed | Uncompressed | Unreadable |
|---|---|---|---|---|
| QA | 5,488 | **3,890** (all `.umap`; 1,701,226,624 bytes on disk) | 1,598 (405 `.upk`, 1,193 `.umap`) | 0 |
| Editor | 5,543 | **4,537** (all `.umap`) | 1,006 (411 `.upk`, 595 `.umap`, incl. the unreadable one) | 1 |

No `.upk` in either tree is compressed. The unreadable Editor file is
`Content\Maps\LocalShaderCache-PC-D3D-SM3.upk` (7,016,354 bytes):
`upk_info` panics with `capacity overflow` while parsing it. It is a shader
cache, not a content package. A raw byte search of that file for
`(?i)straegis|titan` in ASCII and in UTF-16LE at both alignments found 0
matches.

**Titan hits.**

| Tree | Compressed files with a hit | Uncompressed files with a hit |
|---|---|---|
| QA | 0 of 3,890 | 3 of 1,598 |
| Editor | 0 of 4,537 | 3 of 1,006 |

The three uncompressed hit files are the same in both trees, with the same
SHA256 and the same hit lines:

| Package (under `CookedPC\Packages\`) | Size | SHA256 | Hit lines | What names the Titan |
|---|---|---|---|---|
| `Character\MOB_StraegisTitan.upk` | 4,283,273 | `C453D285...6F80CF` | 60 | the Titan's own package: names 140-147 (`Mesh_StraegisTitan`, `Mesh_StraegisTitan_Physics`, `MOB_StraegisTitan`, `MOB_StraegisTitan.Mesh_StraegisTitan`, `MOB_StraegisTitan00`, `MOB_StraegisTitan_Animtree`), 56 `BS_MOB_StraegisTitan`, 241-246 `Straegis_Titan00_{D,E,MI,N,S,T}`, 247 `StraegisTitan_Anim`, plus the export and import paths over them |
| `Character\Straegis-VFX.upk` | 13,317,884 | `85E77572...E0FD0E` | 7,859 | names 761-777, the 17 `Str-Titan*` particle systems (`Base`, `CrackingLegs`, `CreateTasker`, `Death`, `DeathGround`, `DeathHead`, `DeathHeart`, `DeathLegs`, `DetonateTasker`, `Heart`, `HeartD`, `Hit`, `Idle`, `IdleD`, `Melee`, `RangedAttack`, `Transition`) and every sub-object export path under them |
| `GLB_Components.upk` | 128,510 | `FFBBF1A3...08EB13` | 4 | import 18 `Engine.BodySet MOB_StraegisTitan.BS_MOB_StraegisTitan`, import 41 `Core.Package MOB_StraegisTitan`, names 38 and 83 |

These match NX-04, NX-05 and NX-32d. No new Titan asset, AnimSet, AnimTree,
BodySet or referrer appears.

**Classes.**

- "A Titan reference in a compressed package": **none**. C2 STRONGLY INFERRED
  (byte-exact reads, capped). C15 **confirmed missing from the inspected
  sources**: QA `CookedPC` 3,890 compressed of 5,488 files and Editor
  `SGWGame` 4,537 compressed of 5,543 files, terms as in § 1, name tables and
  import and export paths. String property values inside compressed exports
  were not searched (§ 6).
- The whole Titan referrer set is the three packages above. C2 STRONGLY
  INFERRED. C15 **confirmed original asset** for the three, and **confirmed
  missing from the inspected sources** for any fourth, in both trees, with the
  one shader cache byte-searched instead.

## 3. Map placements

The start set for placements is every `.umap` that names the Titan.

| Tree | `.umap` read | Compressed | `.umap` naming the Titan |
|---|---|---|---|
| QA | 5,083 | 3,890 | **0** |
| Editor | 5,132 (incl. the 552 Editor-only maps: `Egypt_World`, `Pertho_World`, `Asgard_Hgh_Council`, `Castle` and 2 under `Content\Maps\SGW_Saved`) | 4,537 | **0** |

With no map naming the Titan, no map can hold an actor whose class,
archetype, mesh, BodySet or template names it, so `extract_actors` had no map
to run on. It was built and not run.

- **No placement in the cooked maps.** C2 STRONGLY INFERRED. C15 **confirmed
  missing from the inspected sources**: 5,083 QA maps and 5,132 Editor maps,
  compressed ones decompressed, terms as in § 1.
- The NX-05 row "None of 5,083 `.umap` names Titan" was a byte scan that saw
  inside only the 1,193 uncompressed QA maps. This scan confirms it for all
  5,083 and extends it to the Editor tree.
- A placement by numeric template id (a spawner that names no Titan object)
  would not show up in a name scan. The control pass found no spawner class
  name in any map's import or export paths; the only matching name was the
  property name `SpawnPoints` in 321 maps. NPC spawns in this game come from
  server spawn data, not map actors, so that path was not chased (cut: "Do not
  chase spawn tables in other formats").

## 4. Draw scale

- **No draw scale in a cooked map.** No map places the Titan (§ 3), so no
  `DrawScale` or `DrawScale3D` for it exists in the cooked maps of either
  tree. C2 STRONGLY INFERRED. C15 **confirmed missing from the inspected
  sources** (same trees, counts and terms as § 3).
- Combined with NX-04 ("Client BodySet scale: none"; mesh bounds sphere
  radius 2958.05 UU, top 3527.3 UU), the client data gives the Titan **no
  scale other than 1.0**: the client draws the native mesh, about 35.3 m tall,
  unless the server sends a scale. That last step is an inference from the
  absence of any other source. C2 STRONGLY INFERRED; behaviour `not tested`.
- "35.15" remains the seeded eye height, not a scale (assets finding,
  line 142). This packet does not choose a server draw scale.

## 5. For the Titan dossier

Applied by NM-D34-79f. `L` = `docs/analysis/npc-combat-master/`.

| Dossier section | Row | New finding | Evidence class | C15 class | Source |
|---|---|---|---|---|---|
| § 10 Issues (and § 13) | T79-11 | Closed by scan. 3,890 of 5,488 QA packages are compressed, all `.umap`; none names the Titan after decompression. The Editor tree agrees (4,537 compressed, 0 hits). The Titan referrer set stays `MOB_StraegisTitan.upk`, `Straegis-VFX.upk` and `GLB_Components.upk`. Remaining gap: string property values in compressed exports (§ 6). | STRONGLY INFERRED (cap) | confirmed missing from the inspected sources | `L/re/titan-client-data-scan.md` § 2 |
| § 10 Issues (and § 13) | T79-27 | No draw scale in a cooked map: no map in either tree places the Titan. With no BodySet scale (NX-04) the client data gives no scale but 1.0; a draw scale would have to come from the server. Disposition: owner or design decision, not a client read. | STRONGLY INFERRED (cap) | confirmed missing from the inspected sources | `L/re/titan-client-data-scan.md` § 3, § 4 |
| § 1 Identity | Original placement | No placement in the cooked maps: 0 of 5,083 QA maps and 0 of 5,132 Editor maps name the Titan, compressed maps included. An original placement, if one existed, was in server spawn data, which the client does not ship. | STRONGLY INFERRED (cap) | confirmed missing from the inspected sources | `L/re/titan-client-data-scan.md` § 3 |
| § 2 Appearance | Scale "35.15" | Replace "Any draw scale set by a spawn or actor is UNRESOLVED (NX-05)" with "No cooked map places the Titan, so no map sets a draw scale (79b § 4); any scale comes from the server". | STRONGLY INFERRED (cap) | confirmed missing from the inspected sources | `L/re/titan-client-data-scan.md` § 4 |

No § 6 (effects) row changes: the `Str-Titan*` set is the same 17 systems
NX-05 lists.

## 6. Open items

- **String property values in compressed exports were not searched.** A
  `StrProperty` holding a Titan name inside a compressed map's export data
  would not appear in the name table. Closing this needs a decompressed byte
  scan of export data (no listed tool does it today). Class for that narrow
  case: **not searched exhaustively** (3,890 QA and 4,537 Editor compressed
  maps).
- **Launcher tree not scanned.** `C:\Users\Steve\source\projects\SGW\Client\game`
  (410 `.upk`, 3,892 `.umap` per `re/asset-trees.md`) is the build testers
  run. The cut names QA and Editor only.
- **Index bins not built.** The cut's second lane line uses
  `--bin build_package_index --bin query_index`; cargo rejects it, because the
  bin targets are named `build-package-index` and `query-index`. Those bins
  were not needed (`upk_info` reads names, imports and exports directly), so
  the line was not re-run. The cut text should use the hyphenated names.
- **Findings docs to reconcile (outside this packet's edit set).**
  `straegis-titan-animation-path.md` U4 can move to answered, and its
  "byte scan" evidence row should name the compressed-map gap it had.
  `straegis-titan-vfx-and-tasker.md` line 207 ("all 5083 ... None names
  Titan") was a byte scan that could not read 3,890 compressed maps; this scan
  confirms its conclusion. `straegis-titan-assets.md` line 183 (draw scale
  owner NX-05) is answered by § 4.
- **`StraegisAttack` in `Castle_CellBlock`.** A camera-only matinee in a
  compressed CellBlock map; it names no creature. Recorded for whoever works
  the CellBlock Straegis encounter; not a Titan lead.
