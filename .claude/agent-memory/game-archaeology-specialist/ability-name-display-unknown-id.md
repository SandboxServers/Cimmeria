---
name: ability-name-display-unknown-id
description: How SGW.exe names an ability (getAbilityInfo 0x00aa2790) and a being (unitName, BeingName/BeingNameID); unknown ability ids show "<Unknown Ability>", no lazy request
metadata:
  type: reference
---

Findings doc: `docs/reverse-engineering/findings/npc-unknown-ability-id.md` (NX-08, 2026-11-28).

- Lua `getAbilityInfo` = `0x00aa2790` → `0x00ae7090`: always returns a table; fills it (`0x00adb670`, name at Ability `+0x10`) only on a category-2 hit. Unknown id → empty table → chat and SCT print `<Unknown Ability>`; no crash.
- Category-2 getter chain `0x00ae6b50` → `0x00ae53a0` (map `this+0x28`) → `0x00ae3f40` (archive load of `_<id>`). It posts NO `elementDataRequest`; the category-2 request `0x00d2cd00` has one caller, `0x00d2ced0` (trigger untraced).
- Cast bar shows no ability name (setText commented out in SelfStatus.lua).
- `unitName` = `0x00ab9bb0` → `0x00aec4d0` → `GameBeing+0x10c`. `onBeingNameIDUpdate` `0x00e02980` stores id at `+0x108`, requests category 10; error callback `0x00e006d0` sets "Unnamed Entity" (only after onCookedDataError, which Cimmeria never sends).
- K26: template 76 has no name/name_id; template 4's name_id 7599 has empty Text in TextStrings.pak.
- Shipped ability catalogue: 1,886 entries, ids 34-3498, XML attr `AbilityName`.
- Technique: when the Ghidra MCP has no instance, robocopy the project to the scratchpad and run headless `-noanalysis -readOnly` there (robocopy exit 1 = copied). See [[reference_ghidra_headless]].
