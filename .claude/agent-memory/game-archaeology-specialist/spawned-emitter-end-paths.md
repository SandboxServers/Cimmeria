---
name: spawned-emitter-end-paths
description: How a Kismet-spawned emitter ends in SGW.exe - DestroyActor detaches children, LifeSpan tick, SpawnEmitter helper, EmitterSpawnable defaults, BSF_Dead handlers (NM-A23)
metadata:
  type: project
---

Static findings (NM-A23, 2026-11-30); full write-up in docs/analysis/npc-combat-master/re/beacon-emitter-end.md.

- `UWorld::DestroyActor` = `FUN_00875290` (asserts "ThisActor", UnLevAct.cpp). Attached children (+0x118/+0x11c) get `SetBase(NULL)` via vtable +0x19c, never destroyed.
- LifeSpan tick: `AActor__vfunc_104` `0x005e39e0`; `+0x94` counts down only when non-zero; 0 = infinite. (`+0x94` = LifeSpan is STRONGLY INFERRED, not a name string)
- SpawnEmitter helper `FUN_006a2510` copies `SeqAct+0x128` to `actor+0x94` unconditionally (stock UE3 only when > 0).
- Engine.u `Default__SeqAct_SpawnEmitter`: EmitterLifeSpan 5.0, GameplayActorClass EmitterSpawnable; `Default__EmitterSpawnable`: bDestroyOnSystemFinish True. Looping systems (EmitterLoops 0) never finish (STRONGLY INFERRED; finish path not decompiled).
- `KIS-SA_Effect_Target` lifespan flows `pfx1LifeSpan` (SeqVar_String) -> SetString -> `SeqVar_Union` -> EmitterLifeSpan; union float conversion not decompiled.
- BSF_Dead handlers `0x00e6e330` / `0x00e791d0` show interaction-flag, client-component-string and CharacterName colour changes; vtable +0x20/+0x24/+0x2c/+0x34 and the component swap were not followed (STRONGLY INFERRED they touch no emitter).
- Gotcha: A22 export numbers from `--exports 0` listings were 0-based; always state both bases.

**Why:** the beam/circle end question recurs for any ability pfx without a LifeSpan NVP.
**How to apply:** start from these addresses before re-decompiling; next unread sources are the union conversion and Emitter `BaseChange`. Related: [[npc-attack-presentation]].
