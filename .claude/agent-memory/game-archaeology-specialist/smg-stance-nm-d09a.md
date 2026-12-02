---
name: smg-stance-nm-d09a
description: BS_HumanMale stance table (WP_SMG_1A Weapon=2 -> TwoHanded), the SMG shot clip is sRecoilBlend/cRecoilBlend (not sRecoil), 559 = event set 15 Burst_Source; NM-D09a 2026-12-01
metadata:
  type: reference
---

Static package reads for NM-D09a (no Ghidra). Full write-up: `docs/analysis/npc-combat-master/worknotes/nm-d09a-smg-stance.md`. Exports are 0-based.

- `BS_HumanMale` export 57 `BodyStances` (Combat, MeleeDistance, Weapon): Generic 0/0/0, Relaxed 2/0/0, OneHanded 0/0/1, TwoHanded 0/0/2, Hand2Hand 1/0/4, Knife 0/0/5, StaffMelee 0/1/3, StaffRanged 0/2/3, StaffShared 0/0/3.
- `WP-Human.WP_SMG_1A` export 137 `Weapon = 2`, so the SMG loads `TwoHanded` (`HM_Animation` export 1864) regardless of BSF_InCombat or melee range.
- The hand-weapon "shot" animation is a recoil one-shot: both `KIS-SA_Burst_Source` (PlayOneShot 1380/1381) and `KIS-SA_Sing_Source` (1399/1401) play `cRecoilBlend` / `sRecoilBlend` on nodes `cRecoilPlayer` / `sRecoilPlayer`. The findings doc's "sRecoil/cRecoil" is the node comment, not the clip name.
- `RecoilBlend` clips exist only in OneHanded, StaffRanged and TwoHanded. Generic has no hit clips; TwoHanded has all six (`s/cHit`, `s/cHitS`, `s/cHitC`).
- 559 is event set 15 -> seq 15 `KIS-SA_Burst_Source` in the seeds, not set 3 / Sing; "set 3" is template 24's ability set.
- Recipe: `tools/upk_parser.py` imported as a library plus a 100-line tagged-property walker that expands struct arrays and object arrays; SeqVar_Name `NameValue` gives a PlayOneShot's clip via its `VariableLinks`.

**Why:** answers "what does an armed human's shot play" without re-walking three packages.
**How to apply:** for any human weapon, read the component's `Weapon` byte, map it through this table, then check the clip in that AnimSet. Related: [[creature-animation-path-nx07]], [[goauld-male-stances-hit-names]], [[weapon-source-kismet-ny04]].
