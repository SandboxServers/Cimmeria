---
name: seqvar-named-resolver
description: SGW.exe SeqVar_Named resolver 0x006c92f0 (mislabeled USequenceVariable_StaticClass) climbs ParentSequence +0x44 only; relink pass USequence vfunc_96 0x006c95d0
metadata:
  type: reference
---

- `0x006c92f0` resolves a SeqVar_Named. FindVarName is at +0x94/+0x98 and the expected type at +0x90. It walks ParentSequence (+0x44) upward, calls `0x006c7850` non-recursively on each sequence, and links the first hit. It does not search siblings or the level unless the level is an ancestor.
- Its only caller is `USequence__vfunc_96` `0x006c95d0` (vtable 0x01854a84, slot 96). Class caches: SeqVar_Named `0x01ee32a4`; `0x01ee3294` goes to `0x006ac4a0` (probably SeqVar_External).
- The string `SpeedSound` is not in the binary. Lead for ability-sequence instancing: `0x00f86f60` -> `0x00f86e40`.
- The decompiler returned nothing here. Use the Probe `IF:` token.
- Write-up: docs/analysis/npc-combat-master/re/client-combat-timing-2.md § 4.4. Related: [[ue3-reflection-trace-anchors]].
