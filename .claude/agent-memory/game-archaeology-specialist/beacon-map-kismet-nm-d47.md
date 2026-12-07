---
name: beacon-map-kismet-nm-d47
description: NM-D47 full decompressed umap sweep - no map Kismet names a Beacon or can send an event set; Beacon sets 1503/1506/1509/1519 attach to Fighter-only sockets
metadata:
  type: project
---

Full sweep of all 5083 cooked `.umap` files (3890 compressed; `tools/upk_parser.py` PackageReader decompresses them) found no Beacon NPC, effect, `sSkySummon` or set id in any map. Map Kismet uses only stock Seq* classes plus three SGW sound actions, so a map cannot send an event set or ability id at all. Doc: `docs/analysis/npc-combat-master/re/beacon-map-kismet.md`.

Decoys that look like hits: Agnos `Straegis00_*` terrain textures, Lucia `STR-Beacon00` static-mesh prop, CellBlock `StraegisAttack` (a camera matinee).

Beacon body has only Loot/Origin sockets; Fighter has Center and Heart. Sets 1503/1506/1509/1519 attach there and `sSkySummon`/`sBeacon` clips are Fighter-only, so those sets are STRONGLY INFERRED to play on Fighters.

**Why:** closes beacon-encounter S9; D-NM62 (a)/(b) stay RECONSTRUCTED.
**How to apply:** when a numeric Kismet scan is needed, read only value fields (IntValue/FloatValue/Min/Max) - ObjPosX and ParentSequence give false hits. Related: [[straegis-fighter-beacon-nr08]], [[engage-music]].
