---
name: pawn-bodyset-variant-layout
description: pawn+0x3c0 is ASGWGamePawn.BodySet, written with the +0x3c4 records by FUN_00eb4be0; the native "variant" is BodyComponent.BodyVisuals; BodySocket stride 0x50 layout (NM-D23)
metadata:
  type: project
---

Static facts read 2026-11-30 (NM-D23, headless Ghidra + package tags). Full write-up:
docs/analysis/npc-combat-master/re/twilla-slot-links.md.

- `pawn+0x3c0` = `ASGWGamePawn.BodySet` (asserts in FUN_00ec0840 / FUN_00e7b7c0). Writer:
  FUN_00eb4be0 (CompositedAppearanceJob.cpp), `= *(desc+0x70)` via FUN_00ebc170; the
  `+0x3c4/+0x3c8` record vector is copied from `desc+0x94` (FUN_00ebc180). Who fills desc
  is UNREAD (next: callers FUN_00eb48e0 / FUN_00eb6f60).
- Record `+0x40` array (stride 0x5c) is `BodyComponent.BodyVisuals`; selector = BodySetList
  (+0x04) containing the pawn's BodySet. BodySockets at +0x2c (stride 0x50): BodySlot +0,
  SocketName +0xc, CachedNodeNames +0x3c, SkeletalMesh +0x48. KismetData at +0x50.
- FUN_00dca220 takes its value in EDI (custom convention); in FUN_00dcb710 EDI = FUN_0060ae80
  return (attached component of class at socket's bone, 0 on miss).
- UGameEngine__unknown_00e7ba70 builds the pawn+0x430 attach map keyed by socket-entry pointers
  and walks ALL variants (no selector check) - don't use it as evidence of selection.
- Tag-dump gotchas for these packages (epic 486): BodyComponent header is 4 bytes; ByteProperty
  tags carry no enum FName; BoolProperty value is an int32 in the tag.

Related: [[npc-weapon-slot-native-ny05]], [[twilla-top-tree-nm-d22]].