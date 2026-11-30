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
- NM-C06a: the old `hit-reaction-pipeline.md` § 2 Sing_Target row was 0-based throughout (every number one low); corrected to 1-based (EffectPulse 2504-2508, `hitDamage` 4125, `hitSocket` 3339, ammoType 4141). Rows for Burst_Target (2476-2480) and Melee_Target (2497-2501) were 0-based too and are corrected to 1-based in the same table (NM-C06a-FU1).
- `upk_parser.parse_tagged_properties` skips an 8-byte enum FName after every ByteProperty (epic >= 445), but these packages store none, so any node with an `EventType`/`PIEAmmoType` byte (EffectPulse 2505-2508, GetAmmoType 1026) loses ParentSequence and all links in `extract_kismet_node`. Get membership from the Sequence's `SequenceObjects` (#2620 for Sing_Target) and decode tags raw.
- 1412 (Stand) has no `bSearchAnimTree` tag; 1383, 1384, 1398, 1399 set it True.
- Detail and open items: `docs/analysis/npc-combat-master/re/player-hit-slot.md`.
