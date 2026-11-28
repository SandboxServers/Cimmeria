---
name: straegis-titan-vfx-tasker-nx05
description: Straegis Titan VFX, shared ability KIS and the tasker (NX-05, 2026-11-28) - 17 Str-Titan* systems with no sockets, only RangedAttack has 'beamtarget', DetonateTasker is a fixed +X beam, the tasker is a name with no package or template
metadata:
  type: project
---

Full finding: `docs/reverse-engineering/findings/straegis-titan-vfx-and-tasker.md`.

- `Straegis-VFX.upk` #35169-#35185: 17 `Str-Titan*` systems. None has a bone or socket module; the only instance parameter is `RangedAttack`'s `'beamtarget'` (#21658, TargetMethod 4 = Actor). No Kismet, NVP or map references any of them, so which ability plays which system is open.
- `DetonateTasker` #35177: inward draw, then at 1.66 s a fixed beam (1200,0,-125) → (4000,0,0) plus a ring at the origin. No actor target. `CreateTasker` #35171: 4.6 s converge-and-flash, no projectile.
- "Tasker" in the whole client: Titan anims `CreateTasker`/`DentonateTasker_FINAL`, the two VFX, and text ids 8091 "Straegis Tasker", 8126/8127 (empty). No package or entity template, so a minion is RECONSTRUCTED; D-NX5's no-minion part stands, and its ground-point and area-hit parts are RECONSTRUCTED.
- `KIS-abilities_human` `Effect_Source`/`Effect_Target`: `c` = crouch (`'cPlayback'` node), `s` = stand (`'Playback'`). `KIS-SA_Beam_Source` takes anim, beam and socket from the source's `'Weapon'` slot data.

**Why:** the npc-combat-v1-1 Titan kit (NX-04..09) needs to know what the client can show before mapping abilities 3502/3503.

**How to apply:**
- Vector `LookupTable`: 2 header floats, then 3 floats (constant) or 6 floats (max xyz, min xyz). Misreading this put the beam source at (-125,1200,1200).
- In this engine a `ByteProperty` tag has no enum FName and a `BoolProperty` value is an i32.
- `Straegis.upk` is licensee 2 and its name table misparses; use a raw string scan.
- Related: [[scavdog-combat-assets-nc05]], [[npc-attack-presentation]].
