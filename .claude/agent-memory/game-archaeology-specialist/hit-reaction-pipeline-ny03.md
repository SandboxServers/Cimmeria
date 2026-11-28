---
name: hit-reaction-pipeline-ny03
description: SGW client hit reactions - SequenceManager onEffectResults plays nothing; onSequence gates (Source pawn, cull, caps); KIS Target templates read Hit/HitBurst/HitMelee from the Source Weapon KD
metadata:
  type: reference
---

Full write-up: `docs/reverse-engineering/findings/hit-reaction-pipeline.md` (NY-03, 2026-11-28).

- `0x00d07d40` is MemberCallback vfunc 3 (RTTI accessor) for SequenceManager/onEffectResults, not a handler. Vtable `0x019ba66c`, invoke `0x00ccc040`.
- SequenceManager ctor `FUN_00d05a50`. onEffectResults body `FUN_00d05370` reads SourceID only (lookup `FUN_00dd0de0`, result discarded). `combat-damage-analysis.md` "fires Kismet by ResultCode" is wrong for it.
- onSequence `FUN_00d05790` drops when Source is not a client entity; record `FUN_00d13780`; play `FUN_00d06f30` drops when Source has no pawn (except event 5001 / ViewType 1-2); `FUN_00d06dd0` distance cull; `FUN_00d067e0` per-mode enable flags + max-instance cap; `FUN_00d01c50` target attach; event dispatch `FUN_00d01bd0` via map `DAT_01ef22fc` (not decoded).
- `KIS-abilities_human.upk` target templates: Sing_Target `hitDamage`=Hit (SeqVar 4124), Burst_Target HitBurst (3910), Melee_Target HitMelee (4077), slot literal `Weapon`; 5 SeqEvent_EffectPulse each, EventType 0,1,3,2,4.
- Tool recipe: `B:\targets\<wt>\debug\inspect-export.exe <upk> <idx> --props` (crate cimmeria-upk-objects) and `upk_info.exe <upk> --exports 99999` (crate cimmeria-upk). Bin names use those spellings.
- Dead end: CombatQueue onEffectResults (`0x00eb1630` area) not decoded - Ghidra project was locked by another session. Still open: ResultCode vs Lua UIHitType remap.
