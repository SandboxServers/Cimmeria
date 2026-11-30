# NM-C11 hit-reaction coverage per event set

Investigation (NM-C11): pins current behaviour; TEST ONLY, not a fix.
Status label: Original behavior verified: no. Pinned table, live-DB run green. TEST ONLY / NOT TESTED LIVE.
Evidence class: CURRENT CIMMERIA IMPLEMENTATION (`damage_apply/hit_sequence.rs`), seed rows from `db/resources/`.
Test: `cell::abilities::damage_apply::hit_react_coverage_live_db_tests::live_db_investigation_hit_react_coverage` in `cimmeria-cell-combat`.
Re-spec: [NM-C11 ruling](NM-C11.md). The test lives in `cimmeria-cell-combat` because the functions it calls are private to that crate.

## What the table says

Each line is one (attacker, ability). The five cells are events 2002 (RC_HIT), 2003 (RC_CRITICAL), 2004 (RC_DOUBLE_CRITICAL), 2005 (RC_GLANCING) and 2006 (RC_MISS). A cell with a sequence id plays that hit sequence. An empty cell names its reason:

- `no_event_set`: none of the ability's effects has an `event_set_id`, so no hit sequence can be planned.
- `no_sequence_for_event`: an effect has an event set, but that set has no sequence row for the event.
- `no_ability_set` (template with empty `ability_ids`) and `unknown_ability` (ability missing from `ability_defs`) do not occur in this table; no template is unseeded and no ability is missing.

All five result codes map to an event (2002 to 2006), so `no_event_for_result_code` cannot fire for them. The table shows that every cell is either a sequence or one of the two empty reasons above.

## Notes

- Presentation override: the packet contract says `npc_ability_presentation` overrides only the cast phase sequence (`use_ability/presentation.rs`), never the hit sequence. This test does not exercise the presentation path, so the claim is from the contract text, STRONGLY INFERRED, not tested here.
- Rows for the NM-D09 and NM-D18 readers:
  - NID (template 24): `T24 A559 "Automatic Weapon Auto Attack"` has sequences on every hit cell (313 to 317). NID is not `no_event_set` on any cell.
  - The armed human 1395: `T1395 A559` (313 to 317) and `T1395 A595 "Automatic Weapon Melee AA"` (348 to 352). Both have full sequence coverage.
  - Bull Jaffa (template 82, spawn 14363; id from registry/roster-owners.md): `T82 A733 "Fists Melee AA"` has sequences on every hit cell (348 to 352). It is not `no_event_set` on any cell, so a missing hit animation on Bull Jaffa does not come from an empty event set; the cause is not established here; registry/bindings-humanoid.md line 47 lists which `Hand2Hand` stance set is loaded as UNRESOLVED and the hit reactions as intermittent (handoff 9.7).
- Empty cells: the `no_event_set` rows are the Bite (T74, T71 with A983), the Straegis Beacon Pulse (T77 A3510), the Titan abilities (T79 A3500 to A3503) and the player's Pistol Shot (A592), Heal Focus (A597), Medical Attention (A1218) and Health Heal (A1646). No row shows `no_sequence_for_event`.
- The revert proof was run: one pinned value (T75 A1433 `2002=348`) was changed to 999, and the test failed with 0 passed, 1 failed. The value was restored and the test passed again (1 passed, 0 skipped), so the DB ran.

## Pinned table

Generated from the `PINNED` const in `hit_react_coverage_live_db_tests.rs`. 37 lines: 21 templates plus the player's debug kit.
- `T74 A983 "Bite": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T71 A983 "Bite": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T75 A1433 "Mob Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T73 A1433 "Mob Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T80 A1216 "Drone Ranged AA": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T80 A1433 "Mob Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T78 A221 "Energy Shock": 2002=1867 2003=1868 2004=1869 2005=1870 2006=1871`
- `T77 A3510 "Straegis Beacon Pulse": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T69 A1216 "Drone Ranged AA": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T70 A1186 "Drone Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T70 A1216 "Drone Ranged AA": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T81 A1209 "Drone Melee AA": 2002=2521 2003=2522 2004=2523 2005=2524 2006=2525`
- `T81 A1216 "Drone Ranged AA": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T1395 A559 "Automatic Weapon Auto Attack": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T1395 A595 "Automatic Weapon Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T34 A584 "Staff Auto Attack": 2002=263 2003=309 2004=310 2005=311 2006=312`
- `T34 A710 "Staff Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T211 A584 "Staff Auto Attack": 2002=263 2003=309 2004=310 2005=311 2006=312`
- `T211 A710 "Staff Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T82 A733 "Fists Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T1396 A1216 "Drone Ranged AA": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T24 A559 "Automatic Weapon Auto Attack": 2002=313 2003=314 2004=315 2005=316 2006=317`
- `T4 A221 "Energy Shock": 2002=1867 2003=1868 2004=1869 2005=1870 2006=1871`
- `T76 A1433 "Mob Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T1380 A584 "Staff Auto Attack": 2002=263 2003=309 2004=310 2005=311 2006=312`
- `T1380 A710 "Staff Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T1381 A584 "Staff Auto Attack": 2002=263 2003=309 2004=310 2005=311 2006=312`
- `T1381 A710 "Staff Melee AA": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `T79 A3500 "Titan Melee": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T79 A3501 "Titan Ranged Attack": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T79 A3502 "Create Tasker": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `T79 A3503 "Detonate Tasker": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `PLAYER A592 "Pistol Shot": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `PLAYER A594 "Strike": 2002=348 2003=349 2004=350 2005=351 2006=352`
- `PLAYER A597 "Heal Focus": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `PLAYER A1218 "Medical Attention: Recuperation": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`
- `PLAYER A1646 "Health Heal": 2002=no_hit_sequence:no_event_set 2003=no_hit_sequence:no_event_set 2004=no_hit_sequence:no_event_set 2005=no_hit_sequence:no_event_set 2006=no_hit_sequence:no_event_set`

## Limits

- The table covers only what the seed and the two hit-sequence functions give. It does not run the send path, the channel, or the client's animation, so "a sequence id is present" is not "the client plays the hit".
- No seed, damage, Health, cooldown or level value was changed. This packet changes no runtime code.