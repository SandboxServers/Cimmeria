---
name: remote-pawn-locomotion-nm-t04
description: How the client animates remote NPC locomotion - filter Output writes Actor.Velocity (velocity = (previous stored velocity + 2 * position delta / dt) / 3 per NM-T01 Q2); creature trees are speed-only (no directional, turn-in-place or ScaleBySpeed); clip speeds vs server 600 UU/s
metadata:
  type: project
---

Full write-up: `docs/analysis/npc-combat-master/re/movement-rotation-integration.md` (NM-T04, 2026-12-01).

- `SGWAvatarFilter::Output` `0x00e81dc0` (vtable slot `0x019e24d4`; Input `0x00e81970` at `0x019e24d0`) extrapolates the position and yaw, then writes the owner's Velocity `+0xf4`, Location `+0xdc`, Rotation yaw `+0xec`/pitch `+0xe8` and Physics `+0x58` between vfuncs 0x170 and 0x174. `Output` is the writer of Velocity (ORIGINAL CLIENT VERIFIED); the filter velocity is (previous stored velocity + 2 * position delta / dt) / 3 per NM-T01 Q2, not the wire velocity alone. It never comes from facing. This closes creature-animation-path.md U6.
- Creature trees (ScavDog, Titan) are a bare stock `AnimNodeBlendBySpeed` with defaults (0,180,350,900): no directional node, no TurnInPlace, no ScaleBySpeed. A creature plays its forward Run whatever its yaw, so position moving on a heading the yaw has not reached = "runs while it rotates".
- JaffaAnimTree (SGWAnimTrees.upk) has StandingBlendBySpeed (0,30,500,900), SGWAnim_BlendByDirection (DirTolerance 40), 18 ScaleBySpeed nodes and TurnInPlace(_Player/_Rotator). `0x00e8f0c0`, `0x00e93be0`, `0x00e8d1e0` decompile to `return 1;` only (stubs, decision bodies not found); `0x00e8d340`, `0x00e8d4a0` not decompiled (U2, U3, U5).
- Clip speed = MovementCycleDistance / SequenceLength. ScavDog Run 650/0.667 = 975 UU/s and Walk 187.5. Jaffa sRunF 812.5. The server default move_speed 0.6 per tick = 600 UU/s (1 m = 100 UU). MCD 200/650 recurs on every creature (likely a default). No stored RootBoneOption or RootRotationOption on any AnimNodeSequence; RootMotionMode (a SkeletalMeshComponent property) was not read (U6).
- Shipped `.u` script packages (`Engine.u`, `SGWGame.u` under `SGWGame\Content\FRScript`) give class defaults through `tools/upk_parser.py` `Default__<Class>` exports. TextBuffer exports hold the script source.
- Server tick order: `message_loop.rs` sends AoI rows first, then `npc_movement_tick` (position, then `turn_toward`), then `facing_tick`. Position takes the new leg at once; yaw lags 11° per tick.

**Why:** Lomiada 2.3 (the ScavDog runs while rotating) and D-NM34 (fix the turn on the server, no tick-rate change).
**How to apply:** For any NPC "slides/turns oddly" report, check whether its tree has a directional node before blaming the server. Couple yaw to travel heading in rows; see [[npc-attack-presentation]] and [[ue3-reflection-trace-anchors]].
