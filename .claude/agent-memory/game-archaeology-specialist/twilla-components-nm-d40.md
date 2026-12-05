---
name: twilla-components-nm-d40
description: Twilla Tree package anim facts (NM-D40) - 8 shared clips, root bones single-key in every clip, no facing limit; Float96NoW tentacle decode gave implausible 180-degree excursions
metadata:
  type: reference
---

NM-D40 (2026-12-05) read a copy of `MOB_TwillaTree.upk` offline. The doc is `docs/analysis/npc-combat-master/re/twilla-components.md`.

- Every one of the 16 AnimSequences (8 per set, #22-#37) has exactly one rotation and one translation key on the root bones: Origin, Root and SOCKET on the bottom, SOCKET on the top. So there is no root motion and no clip ever turns the trunk.
- The two `SGWAnim_SequenceListPlayer` nodes, #188 `Playback` and #189 `TopPlayback`, hold only NodeName and layout. The clip is chosen at run time.
- None of the sequences has a Notifies property.
- The six top tentacle chains start at root azimuths of about 10, 67, 133, -153, -74 and -61 degrees and a height of about 83 relative to `SOCKET`; radii are 14 to 28 units except `tent_6` at about 3, whose azimuth is not meaningful. These come from the mesh #191 ref skeleton: FMeshBone records at a 48-byte stride, with the parent index in the last int, so the positions are STRONGLY INFERRED.
- Parse gotchas:
  - ObjectProperty values are export index + 1. Read "obj 192" as export #191; misreading it this way first made the AnimTree preview fields look cross-wired.
  - ByteProperty tags in this package do NOT carry an enum FName before the value, even though the Epic version is 486.
  - The compressed byte stream follows the None tag as an int32 length plus the bytes. CompressedTrackOffsets gives 4 ints per track.
- Dead end: decoding the tentacle chains as Float96NoW (with w rebuilt as w >= 0) gave excursions near 180 degrees in every clip, idle included. The decode is unvalidated, so the swing direction stays UNRESOLVED. Before trusting it, suspect the w rebuild, or a per-track format that differs from RotationCompressionFormat.

Related: [[twilla-top-tree-nm-d22]].
