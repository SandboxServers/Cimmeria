---
name: speedsounddelay-observer-nm-h02
description: SpeedSoundDelay Kismet subsequence (16 in KIS-abilities_human) delays sound by distance(Origin, local pawn via SeqVar_Player) / named var SpeedSound, sampled once; ImpactTime feeds only Source scripts
metadata:
  type: reference
---

Recovered in NM-H02 (2026-12-01); write-up in `docs/analysis/npc-combat-master/re/sound-propagation.md`.

- `SpeedSoundDelay` exists only in `KIS-abilities_human.upk` (16 copies, exports 2595-2629). Chain: SequenceActivated -> SeqAct_GetDistance(A = External "Origin", B = SeqVar_Player) -> SeqAct_MathOperations (MathOperation 3 = OPER_Divide) by SeqVar_Named 'SpeedSound' -> SeqAct_Delay -> Finish. No loop: sampled once.
- `SeqVar_Player.GetObjectValue` (Engine.u script text) returns the first PlayerController's Pawn, else the controller. So the distance is per observer, to the local pawn, not the camera or the listener.
- The 'SpeedSound' name also appears in KIS-LogicModules and KIS-abilities_tests. Its value is NM-A26b's U1; don't re-derive it.
- No .ini or .u property exists for Doppler, temperature, atmosphere or speed of sound. Attenuation lives in the FMOD .fev files, which are not decoded.
- Only Source-side SeqEvents connect "Impact Time". Sing_Target (#2620) ignores it; its delays are Delay #904 ("sfx lead" float #3079 from ComponentSlotData #802) and Delay #902 (0.8 s, only if the source's pfxCharge is true).
- Gotcha: `SeqAct_GetDistance.Activated` is native; the actor point it measures (Location vs eye) was not decompiled.

Related: [[sing-target-gate-2368]], [[combat-sound-inventory-nm-c09]], [[staff-bolt-pfxdart-nm-c08]].
