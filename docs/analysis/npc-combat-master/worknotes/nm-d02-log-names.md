# NM-D02: combat-log attacker names per roster NPC (investigation)

> **Packet**: NM-D02, `work-packets-d1.md` (Findings: NF-12). Branch `npc-combat-master/d02-log-names`.
> **Test**: `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/log_names_investigation.rs`, `live_db_investigation_roster_combat_log_names` (live DB, `pwsh tools/build-lane/live-db-test.ps1 log_names_investigation`: 1 passed, 10509 skipped).
> **Status**: TEST ONLY / NOT TESTED LIVE. Nothing here is LIVE VERIFIED.

## 1. What the combat log prints

The combat log attacker name is `entity_names().entity_name`, which is the NPC's own `name_id` text, else its template's `name_id` text (`npc_display_name`). The `display_name` column is not read by the log. Evidence: CURRENT CIMMERIA IMPLEMENTATION (log path); ORIGINAL CLIENT VERIFIED (the client reads the name it is sent, see `docs/reverse-engineering/findings/npc-name-ids.md` section 3).

## 2. Pinned table (20 roster templates)

The roster is the Z14 list (`roster/mod.rs`, 15 templates) and the Z12 reference pens (`corrective/mod.rs`: NID 24, PRU 4, ScavDog 76, Jaffa 1380 and 1381). Horden (72) is in neither list and is not pinned.

| Template | name_id | display_name | Combat-log attacker name |
|---|---|---|---|
| 74 | 7940 | - | Rat |
| 71 | 26846 | - | Carnosaur |
| 75 Rhinolion | - | Rhinolion | (none) |
| 73 | 7485 | - | Lenny |
| 80 | 26844 | - | Twilla Vines |
| 78 | 8090 | - | Straegis Fighter |
| 77 | 6979 | - | Straegis Beacon |
| 69 | 7438 | - | Malfunctioning Drone |
| 70 BattleWalker | - | - | (none) |
| 81 | 8128 | - | Agnos Drone |
| 1395 | 7552 | - | Op-CORE Soldier |
| 34 | 8168 | - | Jaffa |
| 211 | 7751 | - | Ashrak Assassin |
| 82 Unarmed Fists | - | - | (none) |
| 1396 | 7438 | - | Malfunctioning Drone |
| 24 NID Guard | 7417 | - | NID Guard |
| 4 PRU | 6968 | - | Prisoner Retrieval Unit |
| 76 ScavDog | - | - | (none) |
| 1380 | 8917 | - | Praxis Jaffa Guard |
| 1381 | 8918 | - | Praxis Jaffa Lieutenant |

Every row with a `name_id` logs the client text for that id (the DB join agrees with the live name). Rows with no `name_id` log no name.

Evidence: the text per id is ORIGINAL CLIENT VERIFIED (`npc-name-ids.md`); the pairing of a text with a template is STRONGLY INFERRED (`npc-name-ids.md` line 18). The log line is CURRENT CIMMERIA IMPLEMENTATION.

## 3. Templates 70 (BattleWalker) and 76 (ScavDog): original names

The original names are UNRESOLVED (`npc-name-ids.md`, the templates 70/72/76 rows and the open-question table; D-NY5).

- 70: the only BattleWalker client text is `7480` `DN_Mb_Test_BattleWalker`, and its `Text` is empty (ORIGINAL CLIENT VERIFIED). No other entry names the BattleWalker. The empty text gives no name; a literal would be RECONSTRUCTED. Both are blocked by D-NY5.
- 76: no client entry names the ScavDog. `6971` "Guard Dog" is a Cellblock mob text and a candidate only (RECONSTRUCTED if used; no evidence ties it to the body or the noun).
- The full-archive rescan noted in `npc-name-ids.md` (BattleWalker and ScavDog, D-NY5 not revisited) found no other client text that names either NPC (ORIGINAL CLIENT VERIFIED, absence).

Result: no original name found for 70 or 76 with the places searched. Both stay nameless under D-NY5. The NM-D19 fix (`work-packets-d3.md`) is gated on this result.

## 4. Rhinolion gap (template 75)

Template 75 has `display_name` "Rhinolion" (set by NY-53g, D-NY14, RECONSTRUCTED as a nameplate) but no `name_id`. The combat log reads only `name_id` text, so 75 logs no name. This is a real gap between what the nameplate shows and what the log prints.

- The noun "Rhinolion" has no client text (ORIGINAL CLIENT VERIFIED, absence; `npc-name-ids.md` section "Rhinolion").
- A fix would need either a `name_id` with client text (none exists) or a change in the log path to read `display_name`. Neither is in this packet (TEST ONLY; no runtime change). The decision belongs to the owner.

## 5. Gaps and notes

- Horden (72) is not in the roster list; the test doc comment mentions 72 in the "no name" list, but 72 is not pinned.
- Lomiada's "wrong" names are not known (`npc-name-ids.md`, L3-Z); a lab capture of the exact log lines is the next evidence step (UNRESOLVED).
- No runtime, seed or damage change was made.

## 6. Checks

- `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`: status=ok exit=0
- `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`: status=ok exit=0
- `pwsh tools/build-lane/live-db-test.ps1 log_names_investigation`: status=ok exit=0 (1 passed, 10509 skipped)
