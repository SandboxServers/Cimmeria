---
name: target-frame-portrait-nm-a08
description: NM-A08 target-frame portrait RE - createCharacterPortrait cannot raise from NPC data; GameBeing+0x13c is hostility (not class tag); refreshUnitFrame has no pcall
metadata:
  type: project
---

Static RE, 2026-11-29 (headless Ghidra, TEST ONLY). Full doc: `docs/analysis/npc-combat-master/re/target-frame-portrait.md`.

- `createCharacterPortrait` binding `0x00ac58d0` → `0x00ae2b20` → PortraitManager `0x00e6b890` → `0x00e6a430`. Only raises: tolua arg types (`0x00402f40`) or a missing CEGUI imageset (C++ throw). Missing entity/actor returns quietly; missing socket falls back to `Origin` (`0x0060f820`); OneShot capture period 0 means one capture only. Blank portraits are silent, so a Lua `pcall` cannot catch them.
- GameBeing+0x13c is the hostility level toward the player (init 5 in ctor `0x00e00830`; written only by `0x00dffae0` from compute `0x00dea140`; read by `unitHostilityToPlayer` `0x00aeb7f0`, which returns 3 when no being). `respawn-lifecycle.md` OQ-3 calls it "entity class tag" - wrong.
- Compute order in `0x00dea140`: group member → 4; GameMob+0x16c override if != 5 (raw int8 from `0x00d31bd0`, no range check); player+0x178 set → 1; faction table `0x019d3428` (44x44 dwords) unless 5; else +0x135 compare → 1 or 5.
- `getUnitStat` (`0x00aebf80`) leaves the table empty for a missing stat: no raise.
- Still open: `unitName` binding lives in an undefined region (ref `0x00ab9cd1`, string `0x0194b358`); `getEffectInfo` `0x00aec290` not decompiled.

**Why:** settles NY-54a H-a (portrait raise) and H-c (Colors nil) for NM-A13 and the NM-K06 pcall patch (D-NM11 approved).
**How to apply:** don't re-derive these; start from the open items. Headless probe: `I:addr` takes no count; commas in tokens get split by cmd. See [[headless-ghidra-decompile-workaround]].
