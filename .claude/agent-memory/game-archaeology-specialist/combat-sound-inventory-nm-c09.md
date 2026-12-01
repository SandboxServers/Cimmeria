---
name: combat-sound-inventory-nm-c09
description: Where roster NPC combat sounds live (weapon KD strings, AnimNotify, VOX KD), which FMOD projects are unregistered or malformed in the ini, and the FMOD-path package scan recipe
metadata:
  type: reference
---

Full table: `docs/analysis/npc-combat-master/re/sound-inventory.md` (NM-C09, 2026-11-30).

- Weapon sounds are strings in the attacker's weapon ComponentKismetData (KD_WP-Jaffa/Human/Goauld, or Mul_* KD inside a MOB body package). Hit sounds come from the attacker's KD, not the victim.
- Only two MOB bodies hold any FMOD path: MOB_CA_DroneTank (4 AnimNotify_SGWSound `mob_caDroneFlyer/s/*` + `zat_elec_1a` KD) and MOB_Goauld_Drone (`ribbon_plasma_1a` sing/burstASR + death reuses `mob_caDroneFlyer/s/death1`). All other roster bodies and KIS-abilities_straegis: zero.
- GameplayEngine.ini quirks: lines 116-120 `ashrakblade_1a..5a` lack `=` (projects not registered though .fev exist); `melee_punch` has no project at all (KD strings name it; waves live in melee_gen.fev); weapAsg drone_attack absent.
- SMG_1A.fev has no hit event; KD_VOX-Human holds HM1-4 hit/death vox (`animsfx_avatar/vox/...`); no Jaffa/Goa'uld VOX KD exists.
- KD case drift (`hitcrit` vs bank `hitCrit`) — FMOD case sensitivity unresolved.
- Scan recipe: tools/upk_parser.py PackageReader.parse(), then for each export read serial_offset/serial_size from `_get_data_stream()` and regex NUL-terminated `a/b/c` strings. FEV event names: printable-string dump of the .fev.

Related: [[scavdog-attack-binding-ny06]], [[straegis-titan-assets-nx04]], [[organic-creature-assets-nr05]].
