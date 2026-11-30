# NM-D02: combat-log attacker names per roster NPC (investigation)

> **Packet**: NM-D02, `work-packets-d1.md` (Findings: NF-12). Branch `npc-combat-master/d02-log-names`.
> **Test**: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/log_names_investigation.rs`, `live_db_investigation_roster_combat_log_names` (live DB, `pwsh tools/build-lane/live-db-test.ps1 log_names_investigation`: 1 passed, 10509 skipped).
> **Status**: TEST ONLY / NOT TESTED LIVE. Nothing here is LIVE VERIFIED.

## 1. Which field is which

- Server telemetry `attacker_name` is `entity_names().entity_name`: the NPC's own `name_id` text, else its template's `name_id` text (`npc_display_name`). `display_name` is not read here. It feeds `HitNames.attacker_name` (`crates/cell-combat/src/cell/abilities/damage_apply/mod.rs:359`) and the `vitals damage_taken` tracing row (`crates/cell-combat/src/cell/combat/vitals.rs:107`).
- Client combat log: `CHAT_onUnitCombat` prints `unitName(Unit.EffectSource)` (GameBeing+0x10c; `docs/reverse-engineering/findings/npc-name-ids.md` lines 14, 64, 66, 107). The client shows the name the server sends: the `display_name` literal through `onBeingNameUpdate` when non-empty, else the `name_id` text through `onBeingNameIDUpdate` (`crates/wire/src/mercury/aoi/create.rs` sections 5 and 5b).

Evidence: CURRENT CIMMERIA IMPLEMENTATION for the server fields and the wire; ORIGINAL CLIENT VERIFIED that the client reads the name it is sent (`npc-name-ids.md` section 3).

## 2. Pinned table (20 roster templates)

The roster is the Z14 list (`roster/mod.rs`, 15 templates) and the Z12 reference pens (`corrective/mod.rs`: NID 24, PRU 4, ScavDog 76, Jaffa 1380 and 1381). Horden (72) is in neither list and is not pinned.

| Template | name_id | display_name | Server telemetry attacker_name | Client combat-log name (wire) |
|---|---|---|---|---|
| 74 | 7940 | - | Rat | Rat |
| 71 | 26846 | - | Carnosaur | Carnosaur |
| 75 Rhinolion | - | Rhinolion | (none) | Rhinolion (display_name literal, RECONSTRUCTED) |
| 73 | 7485 | - | Lenny | Lenny |
| 80 | 26844 | - | Twilla Vines | Twilla Vines |
| 78 | 8090 | - | Straegis Fighter | Straegis Fighter |
| 77 | 6979 | - | Straegis Beacon | Straegis Beacon |
| 69 | 7438 | - | Malfunctioning Drone | Malfunctioning Drone |
| 70 BattleWalker | - | - | (none) | (none) |
| 81 | 8128 | - | Agnos Drone | Agnos Drone |
| 1395 | 7552 | - | Op-CORE Soldier | Op-CORE Soldier |
| 34 | 8168 | - | Jaffa | Jaffa |
| 211 | 7751 | - | Ashrak Assassin | Ashrak Assassin |
| 82 Bull Jaffa (roster tag `DebugArea_NR_Unarmed_Fists`) | - | - | (none) | (none) |
| 1396 | 7438 | - | Malfunctioning Drone | Malfunctioning Drone |
| 24 NID Guard | 7417 | - | NID Guard | NID Guard |
| 4 PRU | 6968 | - | Prisoner Retrieval Unit | Prisoner Retrieval Unit |
| 76 ScavDog | - | - | (none) | (none) |
| 1380 | 8917 | - | Praxis Jaffa Guard | Praxis Jaffa Guard |
| 1381 | 8918 | - | Praxis Jaffa Lieutenant | Praxis Jaffa Lieutenant |

Every row with a `name_id` logs the client text for that id (the DB join agrees with the live server name). Rows with no `name_id` and no `display_name` log no name. The two name columns differ only for 75.

Evidence: the text per id is ORIGINAL CLIENT VERIFIED (`npc-name-ids.md`); the pairing of a text with a template is STRONGLY INFERRED (`npc-name-ids.md` line 18). The server field is CURRENT CIMMERIA IMPLEMENTATION. The 75 client name is the NY-53g literal (see section 4).

## 3. Templates 70 (BattleWalker) and 76 (ScavDog): original names

The original names are UNRESOLVED (`npc-name-ids.md`, the templates 70/72/76 rows and the open-question table; D-NY5).

- 70: the only BattleWalker client text is `7480` `DN_Mb_Test_BattleWalker`, and its `Text` is empty (ORIGINAL CLIENT VERIFIED). No other entry names the BattleWalker. The empty text gives no name; a literal would be RECONSTRUCTED. Both are blocked by D-NY5.
- 76: no client entry names the ScavDog. `6971` "Guard Dog" is a Cellblock mob text and a candidate only (RECONSTRUCTED if used; no evidence ties it to the body or the noun).
- The full-archive rescan noted in `npc-name-ids.md` (BattleWalker and ScavDog, D-NY5 not revisited) found no other client text that names either NPC (ORIGINAL CLIENT VERIFIED, absence).

Result: no original name found for 70 or 76 with the places searched. Both stay nameless under D-NY5. The NM-D19 fix (`work-packets-d3.md`) is gated on this result.

Places searched (from `npc-name-ids.md` sections 2 and 5): every client `Text` and `MonikerName` in the shipped text archive (BattleWalker: `battle.?walker`, `walker`; ScavDog: `scav`, `\bdog`), the cooked paks and client ini/int/lua/xml/txt files. Evidence: ORIGINAL CLIENT VERIFIED (absence). Not available: the original server's template rows and a 2009 capture (the original server DB is lost). Evidence: UNRESOLVED. This was not re-searched in NM-D02.

D-NM15 (decided, owner 2026-11-29): RE first, else UNRESOLVED, invent nothing. Result: nothing found, so 70 and 76 stay UNRESOLVED and NM-D19 has no name to apply unless the owner supplies a literal under D-NY5 (RECONSTRUCTED). Optional candidate for 76: `6971` "Guard Dog" (not evidenced).

## 4. Rhinolion (template 75)

Template 75 has `display_name` "Rhinolion" (set by NY-53g, D-NY14, RECONSTRUCTED as a nameplate) and no `name_id`. The client combat log prints "Rhinolion" (NY-53g, STRONGLY INFERRED from the static client path, NOT TESTED LIVE). Only the server telemetry `attacker_name` for 75 is empty.

- The noun "Rhinolion" has no client text (ORIGINAL CLIENT VERIFIED, absence; `npc-name-ids.md` section "Rhinolion").
- Whether the server telemetry should read `display_name` for 75 is an owner call. It is outside NM-D02 (TEST ONLY; no runtime change).

## 5. Gaps and notes

- Lomiada's "wrong" names are not known (`npc-name-ids.md`, L3-Z); a lab capture of the exact log lines is the next evidence step (UNRESOLVED).
- No runtime, seed or damage change was made.

## 6. Checks

- `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`: status=ok exit=0
- `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `pwsh tools/build-lane/live-db-test.ps1 log_names_investigation`: status=ok exit=0 (1 passed, 10509 skipped)
