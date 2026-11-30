# NM-D04: what depends on the Horden

Audience: the NM-D14 packet coder (removes the Horden spawns, D-NM12). Finding: NF-18.
Scope: audit only. No runtime, seed or test change. Nothing here is live-verified: `TEST ONLY / NOT TESTED LIVE`.
Evidence class for every row below: CURRENT CIMMERIA IMPLEMENTATION (seed and test text, read by hand). "What breaks" is STRONGLY INFERRED from those references; no test was run.

## Summary

- Two spawns are the Horden creature spawns NM-D14 removes: **14321** (creature range, `DebugArea_NT_Horden`) and **13310** (gallery, `DebugArea_Gallery_72`). Both use template **72**.
- Besides the Horden's own seed rows, its own test file and the debug-area docs, the spawns are counted by gallery tests (items 22-24), and named in the campaign tracker (`docs/analysis/npc-combat-master/completion-matrix.md:83`) and the RE finding (`docs/reverse-engineering/findings/horden-assets.md:142-149`, evidence: keep, add a note only). No mission, loot table, dialog, event, kismet sequence or script names template 72 or spawn 14321/13310.
- Template 72 also owns ability set **361** (`Bite`, ability **983**, RECONSTRUCTED under NX-17). If the template goes, the set loses its only user; the bite 983 is shared with sets 380 and 381.
- Template **1558** (`DebugArea Visual Lineup - Horden`) and spawn **14018** (visual lineup) are a separate Horden copy. They are not the creature spawns named in D-NM12. See the open question below.

## Method

- Grep (case-insensitive) for `horden` across `db/` and `crates/`, then word-boundary grep for `72`, `1558`, `14321`, `13310`.
- Each numeric hit was checked by hand. Most `72` and `1558` hits are other ids (player ids in tests, ability 1558, dialog 1558, mission 1558, sequence 1558, effect 1558, texts 1558, `spawn_id 72` in `spawnlist.sql:161`, cell method 72 `resetMyAbilities`). They are **not** Horden references and are not listed below.
- `deprecated/` (`deprecated/db-monolithic-sql/db-deprecated/resources.sql`, `deprecated/data-scripts/...`) is not loaded by the live seed chain and was not reviewed line by line.
- Campaign docs under `docs/analysis/` (`npc-combat-v1-1`, `npc-combat-v1-2`, `npc-combat-v2`, `npc-combat-reference`, `npc-combat-master`) name the Horden in planning text. They are history, not dependencies, and are not enumerated here.

## Reference table

Kind: spawn, template, ability, loader, test, comment, doc.

| # | Reference | file:line | Kind | What breaks if the spawns go |
|---|---|---|---|---|
| 1 | Spawn 14321, template 72, tag `DebugArea_NT_Horden`, (320, -1.93, -820), respawn 30 s | `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql:14` | spawn | **Remove (D-NM12).** Creature range (spawns 14320-14339) loses its Horden. Test rows in item 13 change. |
| 2 | Header comments: "72 the real Horden", "Horden stands ... (320, -820)", "Horden has no loot override" | `db/resources/Worlds/Seed/spawnlist_debug_area_creatures.sql:3, 7-10` | comment | Update with item 1. Titan spacing text ("Horden included") loses its referent. |
| 3 | Gallery spawn 13310, template 72, tag `DebugArea_Gallery_72`, (113, 23.06, -592), `aggression_override` 3 (neutral), respawn 20 s | `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql:64` | spawn | **Remove (D-NM12).** Gallery loses one neutral NPC. The gallery count in the doc changes (item 17). |
| 4 | Visual lineup spawn 14018, template 1558, tag `DebugArea_VisualLineup_72`, (366, 6.58, -909), stationary | `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:337-338` | spawn (lineup) | Not removed by D-NM12 as written. Independent of template 72 and of spawns 14321/13310. Open question below. |
| 5 | Template 72 `Horden`, body set `MOB_Horden.BS_MOB_Horden`, ability set 361, `ability_set` comment RECONSTRUCTED | `db/resources/Entities/Seed/entity_templates.sql:123-124` | template | Keep for NM-D14 unless the packet says otherwise. Removing it orphans spawns 14321/13310 (after items 1 and 3 are removed, nothing references it) and breaks item 18 (names test). |
| 6 | Lineup template 1558, `DebugArea Visual Lineup - Horden`, no ability set, name `Horden #72 BS_MOB_Horden` | `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:423-424` | template (lineup) | Used only by spawn 14018 (item 4). Breaks the lineup row if removed. |
| 7 | Ability set 361 `Horden (RECONSTRUCTED, NX-17)` | `db/resources/Abilities/Seed/ability_sets_horden.sql:5-6` | ability set | Orphaned when template 72 goes. No other seed file lists set 361 for a template (grep). |
| 8 | Set 361 holds ability 983 `Bite` alone | `db/resources/Abilities/Seed/ability_sets_horden.sql:8-9` | ability | Shared: sets 380 (AMBRat) and 381 (Carnosaur) also hold 983 (`ability_sets_npc_v2.sql:26`, `:30`). Ability 983 must stay; only set 361's row for it goes if set 361 goes. |
| 9 | Load chain: `\ir resources/Abilities/Seed/ability_sets_horden.sql` | `db/database.sql:292` | loader | Keep the include while set 361 is kept. Removing the file needs this line removed too. |
| 10 | Template row comment: "Horden set 361 (983 Bite, no animation, G1)" | `db/resources/Entities/Seed/entity_templates.sql:123` | comment | Update with item 5. |
| 11 | Roster pen rule "50 m or more from Horden" | `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql:5` | comment (placement rule) | None. The rule becomes vacuous; relaxing it is optional and not needed for NM-D14. |
| 12 | Lineup row comment `-- 1558 Horden #72 BS_MOB_Horden` | `db/resources/Worlds/Seed/spawnlist_debug_area_lineup.sql:337` | comment | Update only if item 4 is removed. |
| 13 | Creature range test file: `creatures/horden.rs` (`live_db_horden_picks_set_361` l.24, `live_db_horden_bites_never_592` l.52, `live_db_gallery_horden_stays_neutral` l.95; spawn 72 at l.61) | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/horden.rs` | test | **Asserts the spawns.** l.35 reads the spawn row for `DebugArea_NT_Horden`, l.101-103 reads spawn 13310. Update or delete with item 1 and 3. l.27 reads template 72 and survives if item 5 stays. |
| 14 | `creatures/mod.rs`: `HORDEN_TAG` l.27, `mod horden;` l.9, `creature_range_holds_titan_and_horden` l.63-74 (expects `(HORDEN_TAG, 72)`, count 2) | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/mod.rs` | test | **Asserts the spawn.** Count and tuple change to Titan only. |
| 15 | `creature_pens_are_apart` l.87-91 (Horden at 50 m or more from everything) | same file | test | **Asserts the spawn.** Drop the Horden entry. |
| 16 | `horden_profile_today` l.128-133 (template 72 knows only 983); `live_db_debug_area_creature_rows_load` l.145-155 (`creature_row(HORDEN_TAG)`) | same file | test | **Asserts the spawn** (l.155). l.128 survives if item 5 stays. |
| 17 | Doc: creature-range and gallery rows | `docs/content/debug-area.md:72, 110, 330, 336, 372-373, 705-720, 759, 825-828, 872, 936, 1612` | doc | Update with the spawns. Rows 372-373 say "Placed: 99 of the 101 hostile templates. 30 carry an ability set"; removing 13310 makes it 98 placed and 29 with a set. The "69 have no set" figure (lines 372-373, 872) is unchanged. Line 336 (Creatures row count 7) becomes 6. Line 373 names "Horden's RECONSTRUCTED Bite 983" in the set list. Anchor for creature range: `#creature-range`. Row 2139 is the lineup row (item 4) and stays. |
| 18 | Names test: templates 70 (BattleWalker), 72 (Horden), 76 (ScavDog) exist and are nameless | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/names.rs:59-73` | test | Template-only. Survives spawn removal. Breaks only if template 72 is deleted (item 5). |
| 19 | Hold-fire list entry `(1558, "display only ...")` | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/hold_fire.rs:65` | test | Template 1558 only (item 6). Survives spawn removal. |
| 20 | `HOLD_FIRE_PINS` entry `1558` (V1.1 NX-17 leaves set NULL) | `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup_sets.rs:62` | test | Template 1558 only. Survives spawn removal. |
| 21 | Comment: the `ability_set` prefix reads `ability_sets_horden.sql` | `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/mod.rs:137` | comment | Breaks only if item 9's file is removed. |
| 22 | DA-03 spawn count: 116 spawns, 13200-13599, 13310 inside | `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_npcs.rs:112` | test | Asserts the spawn. `assert_eq!(rows.len(), 116, ...)`; NM-D14 changes 116 to 115 and the message text. |
| 23 | `debug_area_npcs_live_db_gallery_covers_every_hostile_template`: every `class='mob'` hostile template (template 72 is faction 10) is in the gallery once or in `GALLERY_EXCLUSIONS` | `crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_npcs.rs:37-40`, `:186-224` | test | Asserts the spawn. With 13310 gone it fails with `72 Horden: placed 0 times`; NM-D14 adds `(72, "Horden: spawn removed (D-NM12), template kept")` and changes the array length to 3. |
| 24 | Gallery counts: `da03_records` 116 to 115; `gallery.len()` 99 to 98 | `crates/cell/src/cell/service/tests/npc_ai/debug_area/mod.rs:102`; `crates/cell/src/cell/service/tests/npc_ai/debug_area/isolation.rs:49` | test | Asserts the spawn. NM-D14 changes both counts. |
| 25 | Tracker rows 14321 Horden (matrix and world matrix) and the finding's spawn table (13310, 14018) | `docs/analysis/npc-combat-master/completion-matrix.md:83`; `docs/analysis/npc-combat-master/completion-matrix-world.md:152`; `docs/reverse-engineering/findings/horden-assets.md:142-149` | doc | NM-D14 records the removed rows here (C7 restoration); do not delete evidence (D-NM9). |

Not referenced by any Horden path: missions (`db/resources/Missions/Seed/`), loot, dialogs (`Dialogs/Seed/`), events and sequences, kismet, AI cover nodes. The numeric hits there are unrelated ids.

## NM-D14 go/no-go

- **GO** for removing spawns **14321** and **13310** (items 1 and 3), with the same packet updating: items 2, 13, 14, 15, 16, 17 (the 99-to-98, 30-to-29 and Creatures 7-to-6 counts; the 69 stays), 22, 23, 24, 25. No mission, loot, dialog, event, script or other seed row depends on them.
- **NO-GO** for deleting template **72** or ability set **361** in the same packet, and **never** delete ability **983** (sets 380 and 381 use it). Item 18 (names test) and item 9 (the include) must be settled first, and item 5 must be a deliberate decision. Keep the template until then.
- **Template 1558 and spawn 14018 stay** unless the owner rules that the visual lineup Horden is also a "Horden spawn" (D-NM12 names only 14321 and 13310).

## Open questions (for the owner, not for this packet)

1. Is the visual lineup Horden (spawn 14018, template 1558) inside D-NM12? The packet names only 14321 and 13310.
2. Should template 72 and set 361 be kept as an inert template after the spawns go, or removed? Item 18 needs the answer.

## Checks

- No code, seed or test was changed. No lane check applies (docs only, per packet). CRLF check and link check are in the report.
- No test was run, so no `status=` line is produced. `TEST ONLY / NOT TESTED LIVE`.
