---
name: remote-yaw-filter-sgw-avatar
description: Remote NPC/player smoothing is USGWAvatarFilter (BW filters never built); extrapolates from the previous row, damped rate w=(2D/dt+w)/3, no clamp, no render delay, yaw never snaps
metadata:
  type: reference
---

Full record: `docs/analysis/npc-combat-master/re/remote-yaw-filter.md` (NM-T01, 2026-12-01).

- Mobs (`FUN_00d31790`) and players (`FUN_00e07030`) both build `USGWAvatarFilter` (StaticClass `FUN_00e82f30`, size 0x230). BWAvatar/BWNull StaticClass are referenced only by registration `FUN_00c66120`, so the 0.1-1.0 s latency window in `docs/client/limits/timing.md` does not apply to remote entities.
- Frame struct is in the shipped `SGWGame.u` script text (not the editor donor tree, which has no SGW class): yaw +0x24, YawVelocity +0x28, pitch +0x30; no roll. `position-updates.md` has yaw at +0x28 (wrong).
- Input `FUN_00e81970`, Output `FUN_00e81dc0`; clock is the client Mercury clock at arrival (`FUN_00c6e220(Mercury__unknown_00c6f870())`), not a server stamp.
- The "clamp" is a single fold by 0x4001; no bound on rate or extrapolation time (rows stop -> keeps spinning).
- `0x01e69c90` = 2500.0 is position speed vs the drawn position; yaw is not in the snap test.
- Headless Ghidra worked for the whole dig (see [[headless-ghidra-decompile-workaround]]).
- U5 narrowed via donor `UnPhysic.cpp`: `APawn::physicsRotation` returns with no Controller; shipped function not located by name.
