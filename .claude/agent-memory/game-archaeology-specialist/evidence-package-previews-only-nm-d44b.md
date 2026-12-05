---
name: evidence-package-previews-only-nm-d44b
description: The 2026-12-05 owner evidence package's image archive holds previews only; its workbooks transcribe repo seeds; Ashrak concept art is female tiers T2-T5 with no template tie (NM-D44b)
metadata:
  type: reference
---

Facts from NM-D44b (2026-12-05), recorded in `docs/analysis/npc-combat-master/re/ashrak-appearance.md` § "The owner's references (NM-D44b)".

- `SGW_Historical_Visual_Evidence_Archive.zip` has only `thumbs/Y-*.jpg` previews (734), 29 contact sheets and the index (`Bildregister.json`/`.csv`, `Index.html`). Full images live in the owner's source ZIPs (e.g. `SGW_Concepts(1).zip`), which are not in the package. Image hashes in the registry are therefore unverifiable from the package.
- `Bildregister.json` fields include `path`, `archive`, `entry`, `sha256`, `observation`, `template_status`, `template_candidate`; read it with stdlib `zipfile` + `json` under `python -I`.
- Both workbooks transcribe repo seeds at `4b8dea9f2` (2026-03-02) and `21329df89` (2026-11-09): C18 "Current Cimmeria implementation", not original data. A stdlib xlsx reader (zipfile + ElementTree on sharedStrings and sheet XML) is enough; no openpyxl needed.
- Ashrak: Y-C010/Y-C011 are female tier T2-T5 concepts; client ships `GF_Ashrak_*` meshes but no female BodyComponent. Template 211 is a 2026 addition (`77ca711c9`), look cloned from template 158. No reference ties a tier to 211.

Related: [[pawn-bodyset-variant-layout]]
