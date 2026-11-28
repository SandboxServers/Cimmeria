---
name: horden-assets-nx06
description: Horden client assets (NX-06, 2026-11-28) - MOB_Horden.upk is mesh+textures only, 54-bone custom rig, no AnimSet or link to one in any local tree or SGW_FINAL-recorded build (58674-QA4046), no skeleton match, renders in ref pose (inferred)
metadata:
  type: project
---

Full finding: `docs/reverse-engineering/findings/horden-assets.md`.

- `MOB_Horden.upk` (530,673 B, 10 exports): BodyComponent, BodySet, MIC, 4 textures, 2 redirectors, SkeletalMesh. Name table lacks `BodyStances`/`AnimationTreeName`/`PhysicsAsset`, so it cannot point at an external AnimSet either. Sounds/particles/sockets/Kismet arrays all count 0.
- QA, `Client\game` and Editor-download copies are hash-identical. The whole QA tree mentions `horden` only in this package (not GLB_Components, not any cooked pak).
- SGW_FINAL manifest: first in build 58674, present through QA4046, size varies at most +73 B: no recorded build is likely to hold Horden animation. Builds themselves are off-machine; the bundles are indexes.
- RefSkeleton: 54 bones, depth 8 (Squish/Bubble/Wiggle bones on 3ds Max `Box*` helpers). Best overlap with any other MOB skeleton is 3 names: no AnimSet can be borrowed.
- Texture source path `C:\perforce\ProductionRoot\SGW\Art\characters\npc\MOBs\Horden\textures\`: the `Tol-` prefix is naming, not a Tol world folder.

**Why:** the npc-combat-v1-1 decisions D-NX1 (animation source) and D-NX2 (Horden combat) rest on this.

**How to apply:**
- FMeshBone records in these engine-3004 packages are **48 B** (no BoneColor). The RefSkeleton follows Bounds (28 B), Materials (TArray of refs), Origin (12), RotOrigin (12).
- SkeletalMesh/plain objects: tagged properties start at offset 4; BodySet/BodyComponent at 8.
- `python -I` drops the script dir from sys.path and `__file__` is undefined under `-c`; run scratch scripts as files and insert paths yourself.
- No-AnimTree render = ref pose is STRONGLY INFERRED from the `..\SGW\Src` port (`UnSkeletalComponent.cpp` UpdateSkelPose → FillWithRefPose), pending NX-07 in Ghidra.
- Related: [[scavdog-combat-assets-nc05]].
