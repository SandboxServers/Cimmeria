---
name: NPC hit SequenceNames for bodies 74, 78, 81 (NM-C05)
description: Hit AnimSequence names and SGWAnim player nodes for AMBRat (none), Straegis Fighter (sHit, sHitC on Playback) and Ancient Drone (Hit, Hit2, no list player) - ORIGINAL CLIENT VERIFIED names, playback path UNRESOLVED
type: project
---

- `MOB_AMBRat.upk`: AnimSet `Ambrat_Anim` has no hit sequence (`sDeath1`, `Idle1`, `Idle2`, `RunF`, `sDeath1Pose`); player node `Playback` (`SGWAnim_SequenceListPlayer`). ORIGINAL CLIENT VERIFIED.
- `MOB_StraegisFighter.upk`: AnimSet `Generic` has `sHit` and `sHitC` (no `sHitS`); player node `Playback` is the only list player. Which of the two a hit plays is UNRESOLVED.
- `MOB_AncientDrone.upk`: AnimSet `AncientDrone_Anim` has `Hit` and `Hit2`; no `SGWAnim_SequenceListPlayer`, only `AnimNodeSequence` nodes (`Idle1`, `Idle2_Idle`, `run`). Playback path UNRESOLVED.
- Method: `upk_info <pkg> --exports 99999` then `upk_info <pkg> --properties <export>` (read only). Full write-up in `docs/analysis/npc-combat-master/re/hit-sequence-names.md`.
