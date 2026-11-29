---
name: sing-target-gate-2368
description: KIS-SA_Sing_Target export 2368 is the local-player gate (SeqCond_CompareObject), not a PlayOneShot; the shots are 1411 and 1412; 1-based export numbering vs upk_parser 0-based dump
metadata:
  type: reference
---

- `KIS-abilities_human.upk`: export numbers in the findings are 1-based. `tools/upk_parser.py --all` prints 0-based `[n]`, so export N is `[N-1]`.
- Export 2368 is `SeqCond_CompareObject` in `KIS-SA_Sing_Target`. A ← `SeqVar_Object` 3658, B ← `SeqVar_Player` 3778. `A != B` → PlayOneShot 1411 and 1412 (ORIGINAL CLIENT VERIFIED wiring). The earlier "PlayOneShot 2368" label was wrong.
- Delay 904 finishes into 2368, 1562 and 1882. 802 (`ComponentSlotData`, Source `Weapon` key `Hit`) outputs the name that feeds 1411's `AnimationName` (SeqVar_Name 3341); 1412 reads 3338, which is 802's `Name2` output (which KD field is unresolved).
- Read the graph with `tools/kismet_extractor.extract_kismet_node(pkg, idx, export, tile)` on a `PackageReader` (the `.umap`-only CLI does not cover `.upk`).
- Detail and open items: `docs/analysis/npc-combat-master/re/player-hit-slot.md`.
