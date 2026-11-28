---
name: praxis-jaffa-lieutenant-ny08
description: Praxis Jaffa Guard 160 vs Lieutenant 159 (NY-08) - only name and torso differ; Lieutenant torso adds shoulders and a cape; client has no NPC-type data
metadata:
  type: reference
---

Full finding: `docs/reverse-engineering/findings/jaffa-guard-lieutenant.md` (2026-11-28).

- Texts 8917 "Praxis Jaffa Guard" / 8918 "Praxis Jaffa Lieutenant" (TextStrings.pak). No description or tooltip texts. Moniker `_30` suffix looks like a level hint; seeded level 50 is the importer sentinel.
- `AR_J_Praxis.upk` export 21 `AR_JM_PT1_PT100PT101PC100PS100` = Guard torso (export 19 `AR_JM_PT1_PT100`) + `JM_Praxis_Shoulders` mesh in slot Shoulders + `JM_Praxis_Cape` on socket `Item` (BodySlot Accessory). Part codes: PT100 armour, PT101 shirt, PC100 cape, PS100 shoulders.
- Legacy 159 and 160 are identical in every gameplay column (level 50, faction 1, event set 570, ability set NULL, no weapon). Staff is NC-22 RECONSTRUCTED, ability set 4 is H11.
- The cooked paks are plain zips (`_<id>` entries) and hold NO NPC-type table; SGW.exe has no MOBRANK/Lieutenant strings. `EMobRank` enum exists but no column or .def uses it. So rank perks are unrecoverable client-side: answer "no evidence", never invent (D-NY6).
- BodyComponent recipe: `tools/upk_parser.py` PackageReader, tagged props from byte 8 of the export serial data; CompositeMeshes and BodySockets are struct arrays (tagged per element), CompositeMaterials are object refs. Mesh-to-MIC binding lives in native SkeletalMesh data (not parsed).
- Only the male BodySet was decoded; the female variant is still open. Related: [[organic-creature-assets-nr05]], [[goauld-unas-combat-evidence-nr07]].
