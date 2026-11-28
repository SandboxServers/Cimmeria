---
name: npc-name-ids-ny07
description: NPC name texts (NY-07, 2026-11-28) - TextStrings.pak entries carry MonikerName; t4 -> 6968, t207 -> 8404, t220 -> 8430; no Horden/ScavDog text, BattleWalker 7480 empty; literal column is display_name
metadata:
  type: reference
---

- `data/cache/TextStrings.pak` is byte-identical to the client's `SGWGame/SourceCache.en-us/TextStrings.pak` (not under CookedPC). Entries `_<id>` are `COOKED_TEXT` XML with `Text`, `MonikerName`, `MonikerID`. The moniker is the best pairing hint: `DN_Mb_` = creature display name, `DN_NPC_`/`DN_Npc_` = NPC, `Castle` = the Cellblock map family (world 12 `Castle_CellBlock`).
- `texts.sql` matched the client for every id checked; the seed copy is safe to grep, the pak is the evidence.
- 7599 (t4's name_id) is the empty `_SCRIPTED` twin of 6968 "Prisoner Retrieval Unit". 7480 `DN_Mb_Test_BattleWalker` is empty. No text names Horden or ScavDog; 6971 "Guard Dog" (Castle mob, Pvt 1-3) is only a candidate.
- Gotcha: the template literal is `entity_templates.display_name`; the `name` column is never loaded (templates.rs query). Specs saying "literal `name`" mean `display_name`.
- Full finding: `docs/reverse-engineering/findings/npc-name-ids.md`. Related: [[ability-name-display-unknown-id]].
