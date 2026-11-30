---
name: collision-cylinder-appearance-proxy
description: Pawn collision cylinder - 34/78 UU script default is overwritten natively by a size computed from mesh bounds (writers 0x00ebca30/0x00ebca50; NM-B03 2026-11-29, NM-B09 2026-11-30)
metadata:
  type: project
---

The script default cylinder (radius 34 UU, half-height 78 UU, 100 UU = 1 m,
from `Engine.Default__Pawn.CollisionCylinder` through `SGWGamePawn`) is NOT a
per-body value: the native appearance apply overwrites it. Docs:
`docs/analysis/npc-combat-master/re/collision-radii.md` (NM-B03) and
`re/appearance-proxy-size.md` (NM-B09).

The native path:

- `PawnAppearanceJob` slot 4 `0x00eb7890` creates the proxy (ctor `0x00ebca70`
  zeroes +0x34..+0x40) at `job+0x48`; slot 6 `0x00eb7840` applies it through
  `0x00ebcb20` -> `0x0076eb20(pawn, radius=+0x34, halfheight=+0x38)`.
- Writers: `0x00ebca30` sets +0x34/+0x38, `0x00ebca50` sets +0x3c/+0x40
  (targeting cylinder). Only callers: `0x00eb48e0` (CompositedAppearanceJob
  compositing callback, proxy = this-4) and `0x00eb6870` (StaticMeshAppearanceJob).
- Skeletal path (composited apply, `0x00eb48e0`): half = box half-extent
  unioned with the mesh +0x64 vector; radius = 0.5 * max(halfX, halfY)
  (constant 0.5 at `0x01816a8c`), height = halfZ; targeting radius =
  sqrt(halfX^2 + halfY^2).
- Static-mesh path (`0x00eb6870`): the static mesh extents (+0x9c, +0xa0,
  +0xa4) are used directly, with no union with the +0x64 vector; radius =
  0.5 * max(+0x9c, +0xa0), targeting radius = sqrt(+0x9c^2 + +0xa0^2).
- Evidence: the writers and the formula are ORIGINAL CLIENT VERIFIED (code);
  the per-body values are STRONGLY INFERRED. Durable home:
  `docs/analysis/npc-combat-master/re/appearance-proxy-size.md`.
- Proxy apply clears only BlockZeroExtent (`+0x1c8` bit 3) on the pawn
  cylinder; composited apply sets CollideActors+BlockZeroExtent on the skeletal
  mesh. No native clear of bBlockActors (actor +0x74 bit 17) found in
  `0x00d00000-0x00ec2000`. That scan is not exhaustive: MOV-form writes are
  excluded, and the SetCollision trigger (`0x0076f510`) is unresolved.

**Why:** NM-B03 missed the writers because they are tiny 25-byte setters and
the Probe `RE:` scan capped at 400 hits from low addresses.

**How to apply:**

- Per-body values are only STRONGLY INFERRED (mesh bounds through the formula);
  promote with a non-freezing x64dbg log on `0x00ebcb20`, user's OK first.
- Range-limited scans (RangeScan `RS:<lo>:<hi>:<regex>`) work; global regex
  scans don't reach 0x00eb.... Headless args: no parentheses, `|`, `^`, commas
  or spaces (cmd breaks them).
- `CompositedAppearanceProxy+0x34` (weapon category) is a different field.
