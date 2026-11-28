---
name: straegis-titan-assets-nx04
description: MOB_StraegisTitan.upk facts (NX-04) - 12 anims, no stances, no tree path, 35.15 is eye height not scale, GLB ref is the loot sparkle
metadata:
  type: project
---

NX-04 (2026-11-28) decoded `MOB_StraegisTitan.upk`; full doc at `docs/reverse-engineering/findings/straegis-titan-assets.md`.

- 12 sequences, all 30 fps, no Notifies; the twelfth is `Death` (10.97 s). `s` set = idle/walk/run/hit; `D` set = idle/run/transition/melee/ranged/detonate; `CreateTasker` unprefixed.
- `BS_MOB_StraegisTitan` has **no BodyStances and no AnimationTreeName** (only it and `BS_MOB_Horden` lack both among 17 MOB BodySets). AnimTree wires only sIdle1/sWalkF/sRunF; no slot, no SequenceListPlayer.
- "Scale 35.15" in the npc-combat-v1-1 README is `body_sets.eye_height` (mesh top 3527.3 UU minus 0.12 m). No client scale.
- `GLB_Components` names the Titan only in `Mission_Loot` (PFX-MissionLoot on the `Loot` socket, bone `Origin`).

**Why:** the F11 stance-vs-phase question cannot be answered from the package; the tree-binding question goes to NX-07.
**How to apply:** do not re-decode the package for stances or hooks; go to SGW.exe for how an empty AnimationTreeName binds. Epic 486 ByteProperty tags have no enum name (see [[scavdog-combat-assets-nc05]]).
