---
name: scavdog-attack-binding-ny06
description: NY-06 (2026-11-28) - KIS-SA_Effect_Source NVP map and useAnims switch; FMOD mob_scav group is "s" (mob_scav/s/attack), abil_hum event is "interrupt" so cooked statecast/interupt misses; no cooked creature attack binding
metadata:
  type: project
---

Full finding: `docs/reverse-engineering/findings/scavdog-attack-binding.md`.

- `KIS-abilities_human.KIS-SA_Effect_Source` is export #2609 (0-based, upk_info order). Refs inside property data are 1-based package indices, so subtract 1.
- It reads 21 VarNames; no `pfx2`. `useAnims` drives Switch #2115: 1 = one-shots #1391 (s) / #1392 (c) with MaskStyleChooser, 2 = PlayBIE, 3 = one-shots #1389 (c) / #1390 (s). `s` ops target node `Playback`, `c` ops `cPlayback`. `pfx1Socket` default `Origin` feeds SpawnEmitter BoneName.
- Creature AnimTrees: ScavDog, AMBRat, Carnosaur, Rhinolion, Lenny, Twilla all have a `Playback` SequenceListPlayer; Horden has no AnimTree.
- FEV1 reading: group records are name, userprops, subgroups, events; categories are a separate tree. `mob_scav.fev` has one group `s` (death, hit, breathe, shake, attack). "characters" is a category. Do not build paths from the category string.
- `abil_hum/statecast/interupt` (132 cooked rows) names no event: the event is `interrupt`, only the .wav is misspelled.
- Cooked `_570` (all creature templates) is 14 music + Death. No cooked NVP names an attack anim or a creature VFX package.
- Sets 381-384 (Carnosaur/Rhinolion/Lenny/Twilla) exist but templates 71/73/75/80 have `ability_set_id` NULL (as of commit b6c137edf).
- Dead end: Ghidra MCP had no instance; `getEvent` is a vtable call near `FUN_009035f0`, not in the IAT.

Related: [[scavdog-combat-assets-nc05]], [[straegis-titan-vfx-tasker-nx05]], [[creature-animation-path-nx07]].
