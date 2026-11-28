---
name: creature-animation-path-nx07
description: Client stance filter FUN_00e7b4c0 unions AnimSets of all BodyStances matching pawn bytes 0x3d0 combat / 0x3d1 melee-distance / 0x3d2 weapon (or posture, U9); meleeRange at gb+0x150
metadata:
  type: project
---

Static Ghidra, SGW.exe, checked: 2026-11-28 (NX-07, doc `docs/reverse-engineering/findings/creature-animation-path.md`).

- `FUN_00e7b4c0` empties mesh AnimSets (`mesh+0x2f8`) and AddUniques the AnimSet of EVERY BodyStances entry (`bodyset+0x54`, 8-byte `{Combat, MeleeDistance, Weapon, pad, AnimSet*}`) whose keys match the pawn bytes, with 0 as a wildcard on either side. It is a union, not a pick.
- `pawn+0x3d0` = 1 if `gb+0x158 & 0x08` (BSF_InCombat), else 2 (`FUN_00dff430`, `FUN_00e79fc0`).
- `pawn+0x3d1` = 1 if the actor at `pawn+0x3b0` (or `+0x3ac`) is within `gb+0x150` (`FUN_00dff880`), else 2.
- `gb+0x150` = meleeRange × 100, set by `onMeleeRangeUpdate` (method 22, `FUN_00e01b80`). Cimmeria never sends method 22.
- Re-filter triggers: a BSF_InCombat change in `FUN_00e01c90`; the melee poll `FUN_00dff930` (caches at `gb+0x154`); `BeingAppearance` (`FUN_00ec0840`).
- `SequenceListPlayer` (`FUN_00e96140`, `FUN_00e96200`) plays full FNames from `Sequences` (`+0x11c`, 12-byte entries); it has no prefix logic.
- `USeqAct_PlayOneShot` is native-stub only, so its behaviour is script.
- BlendBySpeed `vfunc_96` (`0x00684c90`) reads Owner `Velocity` (`+0xf4`).

**Why:** a stance switches only whole AnimSets, so the Titan's `s`/`D` split inside one AnimSet is NOT a BSF_InCombat stance (F11 (a) is unlikely in its passive form; NX-04 must confirm the BodySet has one AnimSet).

**How to apply:** before claiming that a stance change swaps an NPC's animation, count the BodySet's stance rows and their AnimSets. Remember that `MeleeDistance = 1` rows may never load while the server omits `onMeleeRangeUpdate`.

INVALIDATED WHEN: a lab memory read contradicts the byte meanings, NX-04 finds a second AnimSet in `BS_MOB_StraegisTitan` (U8), U9 settles `0x3d2` as a posture enum, or `animation-system.md`'s "3-char code" is reconciled differently.
