# NM-U00 architect ruling (review pass 1, verdict decision)

Reviewed: head `83b3c5909`, review `.claude/reports/npc-combat-master/u00-review-1.md`, coder report `u00-coder.md`, packet row `work-packets-ad7.md` section 4.0 (origin/main).

## Ruling: (a) re-spec U00 to the narrowed scope, fix N1 to N12, open NM-U00b for steps 4 to 6

ARCHITECT RULING (NM-U00-R1). The note answers packet steps 1 to 3 well (deployment identity, the entity, template and spawn map, which Ashrak, both template 79 Titans) and adds send-per-launch, rotation and chase-gap evidence. The missing steps 4 to 6 are new colo queries, not corrections, so they go to a separate small packet instead of back into this one.

- **U00 scope (re-spec):** packet steps 1 to 3, plus the send, rotation and chase-gap sections already written. Steps 4 to 6 move to NM-U00b. Keep the file name `worknotes/nm-u00-dec7-log-pull.md`. The `nm-u00-dec7-session.md` name in section 4.0 is superseded; no merged doc cites either file name. The orchestrator updates the section 4.0 row (output name, steps 1 to 3) and adds the NM-U00b row below at its next ledger edit.
- **Fix pass:** one fresh `packet-coder`, text edits to `docs/analysis/npc-combat-master/worknotes/nm-u00-dec7-log-pull.md` only. **No colo access, no ClickHouse, no ssh, no lane** (docs only). Every fact that would need a new query is written as UNRESOLVED and pointed at NM-U00b. Commit subject: `docs(npc): December 7 log pull review fixes (NM-U00)`. CRLF (R7). Stays under 250 lines.
- **Ship:** U00 ships as its own PR (wave A7-A1 is one PR per packet). Use the section 4.0 subject as the PR title: `docs(npc): December 7 UAT session evidence pull (NM-U00)`. NM-U00b branches from main after U00 merges.

## Review notes

Apply as written: **N1, N2, N3, N4, N10, N12.** (N1: `sequences.sql:785` confirmed. N10: `NPC_TURN_RATE_UNITS_PER_SEC: f32 = 20000.0` at `ecb15108a` confirmed. N12: the legs recompute to 3.93, 3.88 and 3.28 m.)

Apply with these changes (no colo access in the fix pass):

- **N5:** add the play-window line as the review gives it. If the note does not already name the source row for 18:31:06, write `source row not recorded in this pull (UNRESOLVED; NM-U00b)` instead of a source. The last row stays UNRESOLVED and points to NM-U00b.
- **N6:** use the fallback. The Spawn id cell reads `spawn id not read (UNRESOLVED; 14030 is the STRONGLY INFERRED candidate in addendum-7-disposition.md row 4.12a, not confirmed; NM-U00b)`. Cite row 4.12a, not "work-packets-ad7.md section 4.x". Move the destroyed time to the Aggro rows column and set Deaths to `none`, as N6 says.
- **N7:** the first bullet of section 5 becomes `UNRESOLVED (moved to NM-U00b by architect ruling worknotes/nm-u00.md): packet steps 4 to 6 ...`. Delete "not in the brief" from it and keep the sentence about launch rows having no distance field. The Titan 100274 bullet becomes `UNRESOLVED (not queried; NM-U00b item 5)`. The tick-timing bullet becomes `UNRESOLVED (not queried)`.
- **N8:** extend it to lines 5 and 7.
  - Line 7 becomes: `Scope: packet steps 1 to 3 of work-packets-ad7.md section 4.0, plus the send, rotation and chase-gap sections below, per architect ruling worknotes/nm-u00.md. Steps 4 to 6 moved to NM-U00b.`
  - Line 5: replace `the first-pass triage (session triage in the scratchpad, not in git) is not repeated` with `no statement here depends on a file outside the repo`.
  - Line 27: change it as N8 says.
- **N9:** keep the citation and make it a repo citation. Replace the memory sentence with `The deploy documentation says an image update runs db-sync, which backs up and rebuilds the resources tables before the server starts and logs [db-sync] lines (docs/operations/colo-deploy.md:130,144; CURRENT CIMMERIA IMPLEMENTATION); no [db-sync] row was searched for in this pull (UNRESOLVED; NM-U00b)`. The Label cell stays `not available`.
- **N11:** apply it. Also replace the vague Proposed packet cells: U00-F2 `the Titan packet in A7` becomes `NM-U06, NM-U22`, and U00-F4 `the ScavDog packet` becomes `NM-U04`. The header must match the C-A7 header line in work-packets-ad7.md section 3 word for word.

Rejected: none. Review items D2 to D4 need no action. D1 is settled by this ruling.

## NM-U00b December 7 session rows: ScavDog damage, Jaffa launch distance, Ashrak leash (read-only logs)

- **Host:** windows. **Agent:** `general-purpose` with the `telemetry-triage` skill (the SigNoz MCP is down; use ClickHouse over ssh per that skill). **Worktree:** `nm-u00b`, from main after NM-U00 merges. **Output:** `docs/analysis/npc-combat-master/worknotes/nm-u00b-dec7-rows.md` (new, at most 200 lines). **Commit:** `docs(npc): December 7 session rows for ScavDog, Jaffa and Ashrak (NM-U00b)`. **Size:** S (about 25 queries). **PR:** its own; wave A7-A1 or the next open A7 wave.
- **Inputs:** `worknotes/nm-u00-dec7-log-pull.md` sections 2 and 3 give the entity ids. The tester is entity 2. The window is 2026-12-07 18:31:00 to 19:24:00 UTC. The running commit is `ecb15108a`.
- **Steps:**
  1. **"56 Health" (addendum row 4.2i).** Collect every row in the window where entity 100431 (template 76) is the source and entity 2 is the target: `useAbility: launched` for ability 1433 (U00 counts 57), and any damage, effect, health or combat-log row from any scope or service, including `wire.out` rows with witness 2 whose method carries damage or a combat-log message. Make one table with time, scope or method, ability or effect id, amount and field name. Give the count of amounts equal to 56 and the min and max amount. Hand-off: NM-U04 U04-F4.
  2. **Jaffa launch distance.** Cover entities 100432 (1380), 100433 (1381) and 100446 (34), and every 584 and 710 launch. Join each launch to the latest `npc_ai.tick` row of the same entity at or before it and take `dist_to_target` and the gap in ms. Give a per-template and per-ability count with min, median and max distance. Count the launches with no tick row within 2 s before them as UNRESOLVED distance. Label the distances STRONGLY INFERRED (tick-row distance, not launch-time distance). Hand-off: NM-U01 H1 and H3, NM-U03.
  3. **Ashrak leash (addendum section 4.15).** Cover entities 100447 (211) and 100450 (1397) from 19:05:00 to 19:24:00. List every `leash_begin`, Leashing-state tick, `leash_arrived`, re-aggro after a leash, and the `stuck` WARN at 19:10:31, in time order, with position (x, z), `npc_to_spawn` and `dist_to_target`. Add each entity's spawn id and spawn position from its "Spawned NPC from DB" row (18:28:31). Hand-off: NM-U09 U09-F3, NM-U13.
  4. **Identity gaps left by U00:**
     - the spawn id of entity 100608 (template 1570), from its spawn row (does it settle 14030 for row 4.12a?);
     - the first and the last row of the play window that carry entity 2, with the source of each;
     - any `[db-sync]` row from 18:20 to 18:28:30 in any service (the DB rebuild time). If no such row exists, write `not available`.
  5. **Optional, only within budget:** `npc_ai.tick` rows for entity 100274 (Titan spawn 13306) from 18:58:00 to 19:00:30, with state and position. Hand-off: NM-U06.
  6. Close with the C-A7 hand-off table (work-packets-ad7.md section 3 header, word for word).
- **Rules:** R1, R7, R8, R9, R10, R11. Colo logs are read only; run nothing else on the colo. Name entities by entity, template and spawn ids; no IPs, host names, account or character names. A launch or send row is "server sent", never "client played" (R8). PowerShell only.
- **Stop:** ClickHouse is unreachable → `blocked`. Rows not retained, or one query runs past 5 min → mark that item UNRESOLVED and go on. More than 25 queries used → finish the step in hand, mark the rest UNRESOLVED and return `done`.
- **Not in scope:** editing the merged NM-U04 and NM-U09 notes. Their "needs NM-U00" lines are closed by the hand-off table here; the wave A7 review decides whether they get a pointer line.