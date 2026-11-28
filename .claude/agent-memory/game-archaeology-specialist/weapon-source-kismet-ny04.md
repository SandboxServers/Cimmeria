---
name: weapon-source-kismet-ny04
description: NY-04 decode of KIS-SA_Sing/Burst/Melee/Beam_Source (KIS-abilities_human.upk), how ComponentSlotData gates them, and the getAmmoType lever for NPC shots
metadata:
  type: reference
---

The full findings are in `docs/reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md`.

- **Start events.** All four weapon-source scripts start on `SeqEvent_ActionEnd` (event 1001). Each effect hangs off a `SeqAct_ComponentSlotData` `Loaded` pin, which fires only when the KeyName exists on the Source's `'Weapon'` slot KD.
- **Sing and Burst read the ammo type first.** Named var `getAmmoType` (default `'true'`) runs `SeqAct_GetAmmoType`, and the first slot-data KeyName is the ammo string (KD tracer key `Standard`). Melee never reads it. That makes this the top suspect for "NPC melee renders, ranged does not". The lever: send the NVP `getAmmoType=false`, which is STRONGLY INFERRED and unproven in the lab.
- **The staff (`KD_WP-Jaffa`) and SMG (`KD_WP-Human`) KDs carry every Sing key**, so a missing key is ruled out for those weapons. Seed Jaffa templates 159 and 160 carry the staff (`entity_templates.sql:324,335`), so a fallback to H2H is not the cause.
- **Burst_Source** has unwired Channel and Pulse events, so it renders only on 1001. Channel pfx come from `KIS-SA_Channel_Source` on 1004, and a 1004 must be closed by 1007 or 1006.
- **Dumper.** Use `cimmeria_upk::objects::kismet::extract_kismet_nodes` plus `parse_tagged_properties(data, 4, names)`. Dumper node numbers are 1-based export numbers, one more than `upk_info`.

Related: [[ue3-reflection-trace-anchors]]
