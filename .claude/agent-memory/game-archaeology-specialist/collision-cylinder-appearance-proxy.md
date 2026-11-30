---
name: collision-cylinder-appearance-proxy
description: Pawn collision cylinder - 34/78 UU script default for every body set, plus a native PawnAppearanceProxy resize whose size source is still unresolved (NM-B03, 2026-11-29)
metadata:
  type: project
---

Every body set has the script default cylinder: radius 34 UU and half-height
78 UU, at 100 UU = 1 m. It comes from `Engine.Default__Pawn.CollisionCylinder`
through `SGWGamePawn`. No body-set .upk names any collision or scale property.
The full table is in `docs/analysis/npc-combat-master/re/collision-radii.md`.

The native path:

- `PawnAppearanceJob` vtable `0x019ebaa4` has three steps. Slot 4
  `0x00eb7890` creates the proxy with ctor `0x00ebca70`, which **zeroes
  +0x34..+0x40**, and stores it at `job+0x48`. Slot 5 is `0x00eb79b0`. Slot
  6 `0x00eb7840` is the apply.
- The apply calls `0x00ebcb20`, which calls
  `0x0076eb20(pawn, proxy+0x34, proxy+0x38)`. That is the native
  set-collision-size, also used by `AActor_execSetCollisionSize`. It reaches
  the cylinder set-size body `0x0061ce20`, which writes `+0x288`/`+0x28c`.
  The TargetingCylinder (`pawn+0x39c`) is set from `proxy+0x3c/+0x40`.
- `CompositedAppearanceJob` `0x00eb4be0` calls the same apply first, so
  composited beings also go through it.

**Why:** this contradicts `straegis-titan-animation-path.md` § 5 ("no native
resize"). The writer of proxy `+0x34..+0x40` was NOT found: not in the job
slots and not in `0x00ebfad0` or `0x00ebf910`.

**How to apply:**

- Don't re-trace the job slots. Next, scan stores in `0x00eb0000-0x00ec2000`
  only; Probe `RE:` caps at 400 hits from low addresses, so a global scan
  never reaches this range.
- Or break on `0x00ebcb20` live, with the user's OK first.
- Probe `RE:` arguments must not contain spaces or `|`, because cmd breaks
  them up; use `\s` and separate tokens.
- `CompositedAppearanceProxy+0x34` (weapon category) is a different field;
  don't conflate the two classes.
