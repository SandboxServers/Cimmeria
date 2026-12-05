---
name: speedsound-units-fmod-nm-h08
description: SpeedSound 345.708 is read as UU/s (GetDistance UU, no scale); FMOD fed metres via 0.01f, no set3DSettings, no propagation delay; DSP buffer 1024x10 on emulated path (NM-H08)
metadata:
  type: project
---

NM-H08 (2026-12-05), written up in `docs/analysis/npc-combat-master/re/sound-propagation.md` sections 7-11.

- `USeqAct_GetDistance__vfunc_85` `0x006b85c0` = native Activated: mean Location (+0xdc..+0xe4) of A list and B list (names "A"/"B" UTF-16 at 0x0186d998), Controller->+0x1b0 swap (inferred), sqrt, stored at +0xdc. No scale: UU.
- MathOperations Divide is UnrealScript `Result=A/B` (Engine.u text).
- FMOD position feed `FUN_00903410` (only `Event::set3DAttributes` caller) multiplies pos and velocity by `[0x01812f3c]` = 0.01f -> metres. No `set3DSettings` import or string: FMOD distance factor default.
- FMOD init `FUN_0055f5f0`: `setDSPBufferSize(1024,10)` only if caps & 2; EventSystem init(300,0x80); ADVANCEDSETTINGS cbsize 0x44, offset 0x30 = 0.01 (vol0virtualvol per 4.2x header, inferred).
- `FMOD::Event::start` IAT `0x017f00a4` = hook point to split Kismet delay from FMOD buffering.
- `0x00f86f60` lead (A26b) read to 0x00f87183: looks like node-label code, not a resolver. Ability-script -> map SpeedSound link still UNRESOLVED.

**Why:** NID 24 "sound too late" hinges on whether the 0.289 s/m delay is live.
**How to apply:** don't re-derive the unit chain; next step is the parenting of runtime ability scripts or the NM-V13 slope measurement. Related: [[speedsounddelay-observer-nm-h02]], [[seqvar-named-resolver]].
