# NPC combat master: addendum 5 intake record (§ 5, § 12.1, § 12.4, § 12.5)

> **Type:** intake record (C18). **Read by:** the architect, 2026-12-05, read-only: every file was hashed and read as data; no script inside the collection was run (Python with `-I`, outside the extracted tree). **Copied into git:** nothing from the collection. **Registered row by row by:** NM-H11a.

## 1. Disposition vocabulary (§ 12.1)

Every item below carries one of: **already implemented**, **already documented**, **newly corroborated**, **new actionable evidence**, **targeted verification required**, **deferred historical evidence**, **blocked**. Source layers stay separate: original client evidence, legacy data, Cimmeria's current pinned implementation (`10823816f`), Luna's reconstruction, and the owner's decisions. A Luna claim is a claim until a packet verifies it (CLAUDE.md: a draft is a claim, not evidence).

## 2. What arrived

| Item | Size and entries | Integrity | Disposition |
|---|---|---|---|
| `_revisions` collection | 23 folders, 496 files, about 21.6 MB | manifests checked per folder (below) | registered (NM-H11a) |
| `20261205_master_npc_research_consolidation` (folder and zip) | zip 450,757 B, 79 entries; folder 62 files | inventory 58/58 rows, 0 hash or size mismatches; 61 chunk-hash rows OK; 33 reference links resolve; zip = folder file for file | newly corroborated (structure); contents per § 3 |
| `20261205_zat_item_cimmeria_reconciliation` | 83 files (zip 111 entries) | REVISION_SHA256 82/82; CHUNK_HASHES 57/61 (the 4 misses are later-edited files that match the consolidation copy) | overlaps the consolidation almost entirely; count findings once |

**One chain, not independent evidence.** The folders are successive snapshots of one research set (backup-only folders, then `zat_fev` → `ribbon_event` → `ribbon_recoil` → `ancient_drone` → `nid_559` → `nid_621` → `goauld_drone` → `scavdog` → `unas` → `android` → `child` → `source_consistency` → `serrakin` → `asgard`, then `zat_item`). A finding is counted once, at the folder that introduced it. `ribbon_recoil_..._incomplete_layout` duplicates `ribbon_recoil_export_resolution`.

**Incomplete folders.** `source_consistency_reconciliation` holds only its pre-update copies (3 of its 8 published hashes are found nowhere). `npc_serrakin_visual_audit` has no staged copy; its new files exist only in `zat_item` and the consolidation.

**Unexecuted scripts present (untrusted, not run):** `humanoid_weapon_audio\extract_humanoid_weapon_fev_literals.ps1`, `zat_fev_fsb_chain\BATCH_FILES\analyze_zat_fev_fsb_chain.py`, `ribbon_event_chain_followup\BATCH_FILES\build_ribbon_continuation_20261205.py`, `ribbon_recoil_export_resolution\BATCH_FILES\extract_ribbon_recoil_objects_20261205.py` (and its duplicate).

## 3. Consolidation package: contents and defects

- **Layers:** STAGED_MASTER (latest: evidence register 104 rows, family matrix 35, Worldforge register 33, reconciliation 29), PREUPDATE_MASTER (101 / 34 / 33 / 34), CANONICAL_MIRROR (new dossiers plus the oldest matrix, 33 rows).
- **Register:** 104 rows: AUD 7, ANIM 9, VFX 30, KISMET 1, CIMM 2, PKG 5, DB 3, UI 2, MAP 1, NPC 44. VFX-008 and VFX-009 are absent.
- **Defects (record, do not repair):** register rows VFX-030 and VFX-031 are column-shifted; the reconciliation CSV drops from 34 to 29 rows with no changelog; the progress report does not mention the NPC-044 addition; NPC-042 and NPC-043 cite `npc_serrakin_research_20261205` and `npc_asgard_research_20261205`, which are absent (the nearest are `20261205_npc_serrakin_visual_audit` and `20261205_asgard_npc_research`); the `zat_item` staged register lost the "HUMANBLADE/DARTGUN AUDIO-PATH CROSSWALK" text its own pre-update copy has.
- **External sources:** most register rows cite folders outside the package (04W, 04X, 04Z, 05_FINAL, AUDIO, ANIMATION and VFX evidence folders). Partial copies sit in the `zat_fev_fsb_chain` and `ancient_drone_case_delta` revisions. Requested only through § 5 below, when a packet is blocked.
- **Runtime:** no Worldforge case has a runtime pass (28 UNTESTED, 1 UNTESTED variant, 1 UNRUN, 3 BLOCKED). The only PASS strings are historical references (PR #2100 Ancient Drone 8 pass / 5 fail; Jaffa template 82, 17 / 1).

## 4. Claims checked against the pinned source (`10823816f`)

| Claim | Pinned source says | Disposition | Owner packet |
|---|---|---|---|
| 69 / 70 / 71 have ability sets 373 / 375 / 381 (older snapshot 5e834d2e and the workbook: NULL) | as claimed | already implemented; the NULL is historical | NM-E24 pins |
| 210 / 211 ability set 4 | set 4; `docs/content/debug-area.md` says set 5 | new actionable evidence (doc drift) | NM-E24, NM-E23 |
| Staff Jaffa tracer for sequence 3154 | already seeded (`npc_master_events.sql:106`, `sequence_overrides.rs:322-329`) | already implemented; do not add | NM-E24 pins the selection |
| 1380 / 1381 are Staff Jaffa templates | not in `entity_templates.sql` | targeted verification required | NM-E24 |
| Horden 72: passive visual, set 361 / 983 kept as data | faction 10 with set 361 | targeted verification required (the passive mechanism) | NM-D43 |
| Template 1397 is free (a roster comment) | 1397 is the hostile level-1 Ashrak fixture | new actionable evidence (stale comment) | NM-E23 |
| 559 → 5310 reconstructed from the tooltip; 621 is -200 F / -20 H | as claimed | already documented (NM-D18 scope) | NM-H08, H09, D18 |
| Zat 1414 tooltip vs effect 1698 disagree | not checked here | targeted verification required | deferred (§ 12.3 Zat) |
| AMBRat Bite has no matching client clip | 74 → 380 → 983 is reconstructed | newly corroborated | NM-B15 (reach), E22c |
| Unas templates hostile with no ability set | as claimed | new actionable evidence (fallback-combat risk) | NM-D43 report, NM-E22a |
| Ancient Drone attack clip `MAttack1` up to 60130, `mAttack1` from 62429 | not checked | targeted verification required | NM-D41 |
| Three Nox shoulder rows have empty meshes | not checked | deferred historical evidence | deferred (§ 12.3 child/Nox) |
| Titan tasker 5.633 / 4.333 s vs 4.6 / 3.3 s; do not import the 63682 `Beam_Source` 2-20 s lifespan; `Center` and `Str-TitanHit` not established | as claimed (QA4046 is the client in use) | targeted verification required | NM-D34 rolling, NM-D39, NM-V11 |
| Beacon QA4046 death hook `Str-BeaconDeath` at `Bone_Heart` (VFX-018) | already documented (`re/beacon-*.md`) | newly corroborated | NM-D27 |
| ScavDog reactions, locomotion, bite (AUD-003..006, 010) | route 1624 / 3134 has no visual check | targeted verification required | NM-D25, V00 rerun |
| Shared Effect_Source, hit and interrupt (VFX-016..028) | not covered by a packet | new actionable evidence | NM-A32 |
| Fighter beam keys and sound provider (VFX-004..006, 019) | Fighter dossier #2193 | targeted verification required | NM-D34-78a |

## 5. The Evidence Package (§ 5): received (correction, NM-C16, 2026-12-05)

**Correction.** The "not received" finding below is stale. The package arrived complete as `SGW_24h_Review_Evidence_Paket.zip` (SHA-256 `2336CE307B3C5A8E6828B22F76F5180E3F0EE06A34C89C175540458E15E7DA94`, 26,471,468 bytes). It has six members: `SGW_Historical_Visual_Evidence_Archive.zip` (769 entries), `SGW_Claude_Evidence_Brief.md` (image ids `Y-C###`, 342 concept entries, and `Y-S###`, 392 screenshot entries), `SGW_24h_Review_Evidence_Addendum.md`, `sgw_review_selected.jpg`, `SGW_NPC_Appearances_Legacy_plus_Cimmeria_2026-11-15.xlsx` (21 sheets) and `SGW_NPC_Combat_Abilities_Full_Reaudit_2026-11-24.xlsx` (22 sheets, including `2026 Ability Catalog` with 1,887 rows and `2026 Straegis`). C18 class: the workbooks are third-party research workbooks and the images are presentation evidence. Neither is original client evidence, and neither satisfies a C17 gate on its own. Only references are registered here. No image, workbook or transcript enters git. NM-H11b, NM-E21b and NM-D44b are no longer blocked on receipt. Whether they may proceed is the orchestrator's call.

Original finding (superseded):

Searched the whole collection (496 files, both zips' entry lists). None of these is present or referenced: `SGW_24h_Review_Evidence_Paket.zip`, `SGW_Historical_Visual_Evidence_Archive.zip` (the 734-image archive), the appearances workbook, and the combat-abilities reaudit workbook (cited only by register row CIMM-002, marked superseded). The six-member package is registered as **blocked (not received)**; NM-H11b, NM-E21b and NM-D44b wait on it. The image ids § 6 lists (Titan Y-C108, Y-S377, Y-S379, Y-C293, Y-C114, Y-S368; Beacon Y-S378; creatures Y-C110, Y-C119, Y-C118, Y-C128; UI Y-S103, Y-S081, Y-S088, Y-S121, Y-S207; Ashrak Y-C010..012; weapons Y-C297..303, Y-C327; stealth Y-C002) are recorded by id only. No image enters git when it arrives.

## 6. Luna request format (§ 12.5)

Luna's work is paused. A packet that cannot continue without a raw source asks through the orchestrator with exactly: the NPC or template; the decision or failure it blocks; the exact source wanted (build, package, export or bank); the sources already examined (with C15 status); the output wanted; and whether the packet can continue without it. No open request exists today.
