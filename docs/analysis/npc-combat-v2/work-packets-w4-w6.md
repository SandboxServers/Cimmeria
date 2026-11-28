# NPC combat V2: work packets, waves 4-6

Ledger: [README.md](README.md). Waves 2-3, and the shared rules, test shapes and standard lane every wave 4 packet uses: [work-packets-batches.md](work-packets-batches.md). Rows and ids: [batch-spec.md](batch-spec.md).

**Before you start a wave 4 packet,** read these three parts of work-packets-batches.md: § Rules every wave 2-4 packet carries, § Test shapes (C4) and § Standard lane. They are about 60 lines and apply here unchanged: PowerShell only, `Host: windows`, the lane only, no stash, no push, CRLF docs, C5 comments, the pinned-rows rule, and the report and one-line return. Your own section below has everything else.

## Mirror rule (batch-spec S1)

NR-11's guard `debug_area_lineup_live_db_sets_mirror_the_source` fails when a lineup row carries a set its source template (the template its spawn tag `DebugArea_VisualLineup_<source>` names) does not. So a lineup row merges in the same packet as its source, or after it. That is why NR-26a and NR-26b wait for NR-33a, and why lineup 1535 and 1536 (sources 210 and 211) belong to NR-32b.

## Bulk row edit (NR-33a, NR-26a, NR-26b)

These packets set one column on 22-49 long INSERT rows. Do not hand-edit each row. Save this script outside the worktree (`$env:TEMP\set_rows.py`) and run it once per set, then read the diff (`git -C <worktree> diff --stat` and a sample of rows). It edits only the `ability_set_id` value, refuses a row whose value is not `NULL`, puts the comment directly above the INSERT (so after any `-- source` comment), and keeps the file's line endings.

```python
import re, sys
path, set_id, comment, ids = sys.argv[1], sys.argv[2], sys.argv[3], {int(x) for x in sys.argv[4].split(',')}
raw = open(path, encoding='utf-8', newline='').read()
eol = '\r\n' if '\r\n' in raw else '\n'
out = []
def value_span(s, start, k):
    i, depth, q, idx, a = start, 0, False, 0, start
    while i < len(s):
        ch = s[i]
        if q:
            if ch == "'" and s[i + 1:i + 2] == "'": i += 1
            elif ch == "'": q = False
        elif ch == "'": q = True
        elif ch in '([': depth += 1
        elif ch in ')]' and depth > 0: depth -= 1
        elif ch in ',)' and depth == 0:
            if idx == k: return a, i
            idx, a = idx + 1, i + 1
        i += 1
    raise ValueError('no such column')
for line in raw.split(eol):
    m = re.match(r'INSERT INTO entity_templates \(([^)]*)\) VALUES \((\d+),', line)
    if m and int(m.group(2)) in ids:
        k = [c.strip() for c in m.group(1).split(',')].index('ability_set_id')
        a, b = value_span(line, line.index('VALUES (') + 8, k)
        assert line[a:b].strip() == 'NULL', (m.group(2), line[a:b])
        line = line[:a] + line[a:b].replace('NULL', set_id) + line[b:]
        out.append(comment); ids.discard(int(m.group(2)))
    out.append(line)
assert not ids, f'rows not found: {sorted(ids)}'
open(path, 'w', encoding='utf-8', newline='').write(eol.join(out))
```

Run it as `python -I $env:TEMP\set_rows.py <absolute seed path> <set> "<C5 comment>" <id,id,...>`. The ids are listed in full in each packet.

---

## Wave 3r: Beacon research and the NR-20 step (added by the reconcile, 2026-11-28)

D-NR13 is decided: the Straegis Beacon (template 77, lineup 1568, Debug Area spawn 14346) **attacks**. NR-34r runs in parallel with wave 3 (it edits no seed and no code). NR-20 is an architect step after NR-34r and wave 3 are in.

### NR-34r Straegis Beacon attack research (D-NR13)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** the owner's client tree (A4), read-only at `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`. No other packet.
- **Branch:** `npc-combat-v2/NR-34r-beacon-research`, cut by `ops` at the integration head. **Worktree:** `nr-34r`.
- **Commit:** `docs(npc-combat-v2): Straegis Beacon attack research (NR-34r)`
- **Files:** new `docs/analysis/npc-combat-v2/worknotes/NR-34r.md` (CRLF); at most a short § addendum in `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md`; your agent-memory fact file, if you record one. Nothing under `db/` or `crates/`.
- **Start from** `straegis-fighter-beacon-hostile.md` § 2-4 (NR-08). It already proposes set 386 = **3472 Single Shot** (`MS022_081121_Str-StraegisBeacon00`, effect 5261, `event_set_id NULL`, target type 1 self, `TCM_AERadius` Short; EARLIEST LEGACY DATA), and it notes that the Beacon AnimSet `Beacon_Anim` has no attack sequence.
- **Answer, each with its evidence class:**
  1. Is 3472 the Beacon's own attack? Look for client evidence that ties 3472 or `Str-StraegisBeacon00` to the Beacon: strings, KIS, the MS022 content, the `Straegis-VFX.upk` systems. Is there any other candidate ability?
  2. How does it target: a self-centred area pulse (target type 1 with `TCM_AERadius` would then be right) or a single shot that needs target type 2? Then read how the current server treats a self-targeted area DD cast by an NPC (`crates/cell-world/src/cell/combat/`, `ability_select.rs`, `use_ability/`): would the AI pick it, and would it hit the player? Cite file:line. CURRENT CIMMERIA IMPLEMENTATION.
  3. Damage: effect 5261 has no damage NVP. Propose a RECONSTRUCTED value per D-NR8 from the ability or effect text, with the C5 comment text.
  4. Presentation under D-NY2 (own packages only): which `Beacon_Anim` sequence (`Activate`, `Wakeup_*`) and which particle system, if any, could present the shot. If none, the shot stays invisible and the row is UNRESOLVED.
- **Output:** `NR-34r.md` ends with a proposed set 386 table (ability, target type, NVP, presentation or UNRESOLVED) that NR-20 turns into the NR-37 packet. If no client attack exists, the proposal is RECONSTRUCTED from 3472 or the Fighter pet's abilities, and says so.
- **Rules:** PowerShell only; never run `cargo` (no build is needed); no lab; never copy or rehost a client file into the repo; docs are CRLF with 0 bare LF, written through `[IO.File]` with absolute paths; commit by explicit path; no push. Report to `<worktree>\.claude\reports\npc-combat-v2\NR-34r.md` and return the one line `NR-34r <done|blocked|failed> <sha|-> <report path>`. Without the client tree, return `blocked - no client tree`.

### NR-20 Architect step (after NR-34r and wave 3)

- **Agent:** architect. **Depends:** the NR-34r report and wave 3 in.
- **Writes** the wave 4c packet sections in this file:
  - **NR-27a and NR-27b**: the creature presentation bindings for the wave 3 creatures (NR-22..25), and the AMBRat (NR-14) if NR-05 backs one. Use the NY-31 ScavDog shape: an event set, a sequence and an `npc_ability_presentation` row per creature, from NR-05 and NR-06 assets only (D-NY2); a creature without its own asset stays unbound and UNRESOLVED. Ids: **event sets 1610-1619, sequences 3120-3129.** NY-53 keeps 1601-1609 and 3101-3119. Both packets edit the same presentation seed file, `sequence_overrides.rs` and the `live_db_npc_ability_presentation_loads` `map.len()` pin, so they merge in sequence.
  - **NR-37**: arm the Beacon with set 386 on 77 and lineup 1568 (the mirror rule), from the NR-34r table. It updates the Straegis Beacon table in `evidence-registry.md` and adds its own roster test.
- **Re-checks** the amended NR-31 test 1, the NR-34 table and the NR-35 `HOLD_FIRE_PINS` (none of them names 77 or 1568 now).

---

## Wave 4a: thin evidence and pins (5 packets, on the integration branch)

- **Starts:** once wave 3 is in. NR-31 also needs NR-08 in.
- **Merge order:** NR-33a, NR-32a, NR-31, NR-34, NR-36.
- **Adjacency (batch-spec § 5):** `entity_templates.sql` puts a blank line between rows, so NR-31's 78 (line 172) sits between NR-33a's 85 (170) and 91 (174) with a blank line on each side. No other pair shares a neighbourhood. Each packet edits a different roster file and a different registry table.
- One packet-reviewer holds the wave.

### NR-33a B7 unarmed hostile humanoids, world rows

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 3 in. D-NR6 decided: 733 Fists (2026-11-28).
- **Branch:** `npc-combat-v2/NR-33a-unarmed`. **Worktree:** `nr-33a`. **Sentinels:** none.
- **Commit:** `feat(seeds): unarmed hostile humanoids fight with their fists (NR-33a)`
- **Files:** `db/resources/Entities/Seed/entity_templates.sql` (the 49 rows below, lines 139-288); `roster/unarmed.rs`; the B7 table in `evidence-registry.md`.
- **Rows,** all NULL to set 390 = {733 Fists Melee AA}, with the bulk script: `82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,138,139,142,143,144,151,152`. The Unas rows 105-110 and 132-137 and the children 140 and 141 stay NULL.
- **C5:** `-- STRONGLY INFERRED (NR-33a): unarmed hostile humanoid -> set 390 = 733 Fists (D-NR6, NR-07)`
- **Tests,** in `unarmed.rs`:
  1. no-DB `unarmed_templates_carry_their_set`: the 49 `(id, 390)` pairs (build the list from two ranges and the extras, not 49 literals).
  2. no-DB `unarmed_neighbours_stay_unarmed`: the seed `ability_set_id` of 105, 110, 132, 137, 140 and 141 is NULL. Use `seed_rows("db/resources/Entities/Seed", "entity_templates", "entity_templates")` and `opt::<i32>(row, "ability_set_id")` as `super::assert_set_for_templates` does.
  3. live-DB `live_db_bull_jaffa_fights_with_fists`: template 82 (faction 10) at 2 m, NPC `340_330`. It knows exactly [733], never 592, and damages the player within 4 passes (NR-11 seeded effect 774's damage).
- **Revert proof:** reverting the 82 row fails tests 1 and 3; arming 140 fails test 2.
- **Lane:** the standard lane, steps 1-4.

### NR-32a B6 Goa'uld lord Morrigan

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 3 in. D-NR7 decided: set 4, labelled EARLIEST LEGACY DATA (2026-11-28).
- **Branch:** `npc-combat-v2/NR-32a-goauld`. **Worktree:** `nr-32a`. **Sentinels:** `0x7000_0348`-`0x7000_034B`.
- **Commit:** `feat(seeds): the Morrigan lord fights with the staff kit (NR-32a)`
- **Files:** `entity_templates_debug_area_lords.sql` row 1404 (line 28); lineup row 1545 (line 323, source 1404); `roster/goauld.rs`; the B6 table in `evidence-registry.md`.
- **Rows:** 1404 and 1545, NULL to set 4 = {584 Staff Auto Attack, 710 Staff Melee AA}. 1535 and 1536 are NR-32b's.
- **C5:** `-- EARLIEST LEGACY DATA (NR-32a): Elec-ribbon Goa'uld -> set 4 (584 + 710), D-NR7`; on 1545 the mirror comment `-- STRONGLY INFERRED (NR-32a): lineup mirrors source 1404 set 4 (D-NR4)`.
- **Tests,** in `goauld.rs` (NR-32b adds to this file later; keep your tests in one `mod` block named `morrigan`):
  1. no-DB `goauld_lord_carries_set_4`: (1404, 4), (1545, 4).
  2. live-DB `live_db_morrigan_probe_fights_with_set_4`: 1404 is faction 1, so use a probe (sentinel `0x7000_0348`, NPC `340_320`) at 8 m. It knows exactly [584, 710], never 592, and damages the player.
- **Revert proof:** reverting the 1404 row fails both tests.
- **Lane:** the standard lane, steps 1-5.

### NR-31 B5 Straegis Fighter

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 3 and NR-08 in.
- **Branch:** `npc-combat-v2/NR-31-straegis`. **Worktree:** `nr-31`.
- **Commit:** `feat(seeds): the hostile Straegis Fighter fights (NR-31)`
- **Files:**
  - new `db/resources/Abilities/Seed/ability_sets_npc_v2_straegis.sql` (set 385 only) and its `\ir resources/Abilities/Seed/ability_sets_npc_v2_straegis.sql` line in `db/database.sql`, directly after NR-11's `\ir resources/Abilities/Seed/ability_sets_npc_v2.sql`;
  - `entity_templates.sql` row 78 (line 172) and lineup row 1567 (line 371, source 78);
  - `roster/straegis.rs`; the Straegis Fighter table in `evidence-registry.md`.
- **Do:**
  1. Seed set 385, description `NPC V2 Straegis Fighter (hostile)`, with one ability, 221, in the shape of NR-11's sets file; C5 `-- RECONSTRUCTED (NR-31): no client record names a hostile Fighter attack; 221 per NR-08 section 4`.
  2. Set 78 and 1567 to 385. C5 on 78: `-- RECONSTRUCTED (NR-31): hostile Straegis Fighter set 385 = 221 (NR-08)`; the mirror comment on 1567.
  3. **Never edit** an existing ability, its event set or the pet summon: the Fighter pet (abilities 1156, 2847, 1240, summon 2826, 3491-3497) must keep working.
  4. Leave the Beacon (77, lineup 1568) alone. D-NR13 is decided (it attacks), and NR-37 arms it later. Do not seed set 386, and do not edit rows 77 or 1568.
- **Tests,** in `straegis.rs`:
  1. no-DB `straegis_fighter_carries_set_385`: (78, 385), (1567, 385). Assert nothing about the Beacon 77 or 1568 (NR-37 owns them).
  2. live-DB `live_db_straegis_fighter_fights_with_385`: template 78 (faction 10) at 8 m, NPC `340_310`. It knows exactly [221], never 592, and damages the player.
  3. live-DB `live_db_straegis_pet_kit_untouched`: set 385 holds none of 1156, 2847, 1240, 2826 or 3491-3497 (query `resources.ability_set_abilities`), and ability 2826 still exists.
- **Revert proof:** reverting the 78 row fails tests 1 and 2.
- **Lane:** the standard lane, steps 1-5.
- **Findings:** if test 2 shows 221 never damages the player (no damage NVP or script on its effect), stop and return `blocked` with the effect id; do not add an NVP.

### NR-34 B8 hold-fire pins

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 3 in (NR-15 retired 592, so every NULL row resolves `Unresolved`).
- **Branch:** `npc-combat-v2/NR-34-hold-fire`. **Worktree:** `nr-34`.
- **Commit:** `test(npc-combat): pin the V2 hold-fire roster with its gates (NR-34)`
- **Files:** `roster/hold_fire.rs`; the B8, Android and Unas tables in `evidence-registry.md`. No seed edit. Do not touch the Straegis Beacon table (NR-37 owns it).
- **The pinned rows** (batch-spec § 4), each with its reason:

| Rows | Reason |
|---|---|
| Unas 105-110, 132-137 | D-NR1 hold fire |
| Android lineup 1562 | A1, no weapon evidence |
| Other family 22, 36, 147, 173, 412, 17, 42, 43, 44, 1400-1403 | no weapon evidence |
| Other lineup 1526-1534, 1538-1544 | no weapon evidence |
| Training dummies 1310-1314 | dummies never fight |
| Neutrals 1332, 1333 | neutral NPCs |
| Lineup 1537 (pet look), 1415 | display only |
| Lineup 1557 (Lenny baby, D-NR3), 1558 (V1.1 NX-17 leaves it NULL) | display only |

- **Tests,** in `hold_fire.rs`:
  1. no-DB `hold_fire_rows_have_no_set`: a `const HOLD_FIRE: &[(i32, &str)]` of every id above with its reason; each seed `ability_set_id` is NULL (`seed_rows` and `opt::<i32>`, as `super::assert_set_for_templates` does). The failure message prints the id and its reason.
  2. live-DB `live_db_hold_fire_rows_resolve_unresolved`: `load_spawn_templates`; each id is present, has no `ability_ids`, and resolves `Unresolved` under `PLACEHOLDER_POLICY` (`cimmeria_cell_world::cell::combat::combat_profile`, as `reference/placeholder_policy.rs` calls it).
- **Revert proof:** giving any pinned row a set fails both tests.
- **Lane:** the standard lane, steps 1-4.
- **Note (reconcile 2026-11-28):** D-NR13 is decided (the Beacon attacks), so 77 and 1568 are not in this table. NR-34r researches the Beacon's attack, and NR-37 arms it with set 386.

### NR-36 Debug Area roster rows for B1, B2, B6 and B7

- **Agent:** rust-gameserver-dev (it places pens on the navmesh). **Host:** windows. **Depends:** wave 3 in (so NR-03, NR-25 and V1.1 NX-17 are in).
- **Branch:** `npc-combat-v2/NR-36-roster-rows`. **Worktree:** `nr-36`. **Sentinels:** none.
- **Commit:** `feat(seeds): Z14 roster pens for the human, Jaffa, Goa'uld and unarmed rows (NR-36)`
- **Files:**
  - new `db/resources/Entities/Seed/entity_templates_debug_area_roster.sql` (template 1395 only) and its `\ir` line in `db/database.sql` directly after `\ir resources/Entities/Seed/entity_templates_debug_area_reference.sql` (line 332);
  - `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql`: four new rows 14360-14363, after 14349 and before the reserve comment; update the header line that says rows come from 14360;
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/mod.rs` (`ROSTER` to 14 entries, `ROSTER_SPAWNS` to `14340..=14363`, the "ten" texts to "fourteen");
  - the Z14 rows in `docs/content/debug-area.md` (R6).
- **Template 1395** `Debug Area - NR Firearm Human`: a copy of template 174's row with `template_id` 1395, that name, `faction` 10 and `ability_set_id` 366, every other column as 174 has it. Copy the file shape (header, `SET search_path`, sequence footer if any) from `entity_templates_debug_area_reference.sql`. C5: `-- STRONGLY INFERRED (NR-36): a hostile copy of 174 so the B1 kit fights in the lab (batch-spec S3)`. Templates 1396-1399 stay free.
- **Spawns** (world 1300, `respawn_secs` 20, `set_name` NULL, aggressive, heading 3.1416, same column list as 14340):

| Spawn | Template | Tag |
|---|---|---|
| 14360 | 1395 | `DebugArea_NR_Human_Firearm` |
| 14361 | 34 | `DebugArea_NR_Jaffa_Staff` |
| 14362 | 211 | `DebugArea_NR_Goauld_Ribbon` |
| 14363 | 82 | `DebugArea_NR_Unarmed_Fists` |

  Pick each x and z on the Z1 plaza ground so that the existing tests `roster_pens_are_apart` (40 m from every pen, spawn and fixed point; 150 m from the Titan) and `roster_pens_stand_on_mesh_and_reach_from_arrival` pass with the new rows in `ROSTER`. Take y from the navmesh as NR-03 did (its header names the mesh).
- **Tests:**
  1. the four existing roster tests, extended by the new `ROSTER` entries;
  2. live-DB `live_db_nr_firearm_human_fights_with_366` in `roster/firearms.rs` is NR-12's file, so put it in `roster/mod.rs`'s test module instead: template 1395 at 8 m, NPC `340_360`, knows exactly [559, 595], never 592, damages the player.
- **Revert proof:** dropping a new spawn row fails `roster_range_holds_the_v2_creatures`; reverting 1395's faction to 1 fails test 2.
- **Lane:** the standard lane, then `pwsh tools/build-lane/live-db-test.ps1 seed_sequences` (new template and spawns) and `pwsh tools/build-lane/live-db-test.ps1 debug_area_combat`.

---

## Wave 4b: Goa'uld rebase and lineups (4 packets, on the integration branch)

- **Order:** NR-32b once NR-32a is in; NR-33b once NR-33a is in; NR-26a once NR-33a is in; NR-26b once NR-26a is in. (Reconcile 2026-11-28: NR-35 moved to wave 4c, so that it also counts NR-27a/b and NR-37.)
- **Merge order:** NR-32b, NR-33b, NR-26a, NR-26b.
- **Adjacency:** NR-32b's lineup 1535 (302) and 1536 (304) are 23 lines from NR-26b's nearest row (1524, line 279) and clear of NR-32a's 1545 (323). NR-33b's rows are in their own file. NR-26a and NR-26b share `roster/lineup.rs`, so they run in sequence.

### NR-32b Harset Goa'uld take set 4, and the set-5 probe rebase

- **Agent:** rust-gameserver-dev. **Host:** windows. **Depends:** NR-32a in.
- **Branch:** `npc-combat-v2/NR-32b-harset-goauld`. **Worktree:** `nr-32b`. **Sentinels:** `0x7000_034C`-`0x7000_034F`.
- **Commit:** `feat(seeds): Haughty Goa'uld and Ashrak fight with the staff kit (NR-32b)`
- **Files:**
  - `entity_templates.sql` rows 210 (line 790) and 211 (line 800); lineup rows 1535 (302, source 210) and 1536 (304, source 211);
  - `crates/cell-combat/src/cell/spawner_tests/harset/mod.rs` (`HARSET_SET_PROBE_TEMPLATES`, lines 89-98) and `harset/ability_sets.rs` (its loop at line 437);
  - any other `harset/` test that pins 210 or 211 to set 5 (check `factions.rs` and `templates.rs`; pinned-rows rule);
  - `roster/goauld.rs` (add a `mod harset` block; do not touch NR-32a's `morrigan` block); the B6 table in `evidence-registry.md`.
- **Do:**
  1. Set 210, 211, 1535 and 1536 from 5 (or NULL on the lineup rows) to 4. C5 as NR-32a's, naming NR-32b. Keep set 5 and its abilities 711 and 712 seeded: they become unused, and the Harset melee-reach guard still covers them.
  2. Templates 210 and 211 were the only ones on set 5, so the guard cannot use a seeded template for it. Change the const to `[(i32, [i32; 2], Option<i32>); 2] = [(4, [..], Some(200)), (5, [..], None)]`. In the loop, `Some(id)` keeps today's path (the seeded template, and the assert that it carries the set). `None` clones template 200's prototype and sets `ability_ids = members.to_vec()`, and first asserts from `resources.ability_set_abilities` that set 5 holds exactly those members. Rewrite the doc comment (lines 89-93) to say why set 5 is synthetic (D-NR7, NR-32b).
- **Tests:**
  1. the rebased Harset guard, unchanged in what it asserts about reach;
  2. no-DB `goauld_harset_rows_carry_set_4` in `goauld.rs`: (210, 4), (211, 4), (1535, 4), (1536, 4);
  3. live-DB `live_db_ashrak_fights_with_set_4`: template 211 (faction 10) at 8 m, NPC `340_321`; [584, 710], never 592, damages the player.
- **Revert proof:** reverting the 211 row fails tests 2 and 3; reverting the const to template 210 fails the guard once 210 holds set 4.
- **Lane:**
  1. the standard lane, steps 1-5;
  2. fmt and clippy (`--all-targets -- -D warnings`) `-p cimmeria-cell-combat`;
  3. `pwsh tools/build-lane/live-db-test.ps1 harset`

### NR-33b B7 unarmed Debug Area NPCs

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-33a in.
- **Branch:** `npc-combat-v2/NR-33b-unarmed-npcs`. **Worktree:** `nr-33b`.
- **Commit:** `feat(seeds): the Debug Area AI-test NPCs fight with their fists (NR-33b)`
- **Files:** `entity_templates_debug_area_npcs.sql` rows 1340 (line 34), 1341 (35), 1342 (36) and 1343 (37); `roster/unarmed.rs` (add one test; keep NR-33a's); the B7 table in `evidence-registry.md`.
- **Rows:** all four NULL to set 390. These rows are adjacent, so edit them in this one packet.
- **C5:** `-- STRONGLY INFERRED (NR-33b): unarmed Debug Area NPC -> set 390 = 733 Fists (D-NR6)`
- **Tests:** no-DB `unarmed_debug_area_npcs_carry_their_set`: (1340, 390) to (1343, 390). Then run the existing Debug Area patrol, wander, leash and assist tests (`live-db-test.ps1 debug_area`): these NPCs now fight, and a test that assumed they never cast fails. Apply the pinned-rows rule to it and name it in Findings; if more than three fail, stop and return `blocked` with the list.
- **Revert proof:** reverting the 1340 row fails the test.
- **Lane:** the standard lane, steps 1-4, then `pwsh tools/build-lane/live-db-test.ps1 debug_area`.

### NR-26a Lineup rows, first half (D-NR4)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-33a in (the mirror rule).
- **Branch:** `npc-combat-v2/NR-26a-lineup`. **Worktree:** `nr-26a`.
- **Commit:** `feat(seeds): lineup actors carry their source's set, first half (NR-26a)`
- **Files:** lineup rows in lines 86-202 only; `roster/lineup.rs`.
- **Rows:**
  - set 390, with the bulk script: `1429,1430,1455,1456,1457,1458,1459,1460,1461,1462,1463,1464,1465,1466,1467,1468,1469,1470,1471,1472,1473,1474,1475,1482,1483,1484`;
  - set 4: 1486 (source 189, which already holds set 4).
  - C5: `-- STRONGLY INFERRED (NR-26a): lineup mirrors its source's set (D-NR4)`
- **Before you edit,** check each row's spawn tag names a source with that set: run `live-db-test.ps1 debug_area_lineup` after the edit; the mirror test names any mismatch. If 1465 or another id is not NULL, or its source is not set 390, drop it from your list and say so in Findings.
- **Tests,** in `lineup.rs`: no-DB `lineup_first_half_carries_its_sets`: the 27 pairs. The live mirror test is NR-11's and needs no copy.
- **Revert proof:** reverting the 1455 row fails the test.
- **Lane:** the standard lane, steps 1-5.

### NR-26b Lineup rows, second half (D-NR4)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-26a in.
- **Branch:** `npc-combat-v2/NR-26b-lineup`. **Worktree:** `nr-26b`.
- **Commit:** `feat(seeds): lineup actors carry their source's set, second half (NR-26b)`
- **Files:** lineup rows in lines 225-346 only; `roster/lineup.rs` (add one test; keep NR-26a's).
- **Rows:**
  - set 390, with the bulk script: `1497,1498,1499,1500,1501,1502,1503,1504,1505,1506,1507,1508,1509,1510,1511,1512,1513,1514,1515,1516,1523,1524`;
  - set 6: 1555 (source 76 ScavDog, which holds set 6).
  - C5 as NR-26a's, naming NR-26b.
- **Tests:** no-DB `lineup_second_half_carries_its_sets`: the 23 pairs. The same mismatch rule as NR-26a.
- **Revert proof:** reverting the 1497 row fails the test.
- **Lane:** the standard lane, steps 1-5.

## Wave 4c: creature bindings, the Beacon and the recount (4 packets, on the integration branch)

- **Starts:** once wave 4b is in and NR-20 has written the NR-27a, NR-27b and NR-37 sections here.
- **Order:** NR-27a and NR-37 in parallel (disjoint files); NR-27b once NR-27a is in; NR-35 last, once every other wave 4 packet is in.
- **Merge order:** NR-27a, NR-37, NR-27b, NR-35.
- One packet-reviewer holds the wave.
- NR-27a, NR-27b and NR-37: specified by NR-20 (§ Wave 3r).

### NR-35 Backlog recount and the V1 and V1.1 regression

- **Agent:** packet-coder (verify only). **Host:** windows. **Depends:** every other wave 4 packet in.
- **Branch:** `npc-combat-v2/NR-35-recount`. **Worktree:** `nr-35`.
- **Commit:** `test(npc-combat): V2 backlog recount and reference regression (NR-35)`
- **Files:** `roster/backlog.rs`; `docs/analysis/npc-combat-v2/backlog.md` (a § After section, R6); crates/cell-catalog/src/cell/spawner/tests/live_db_debug_area_lineup_sets.rs (add one test; keep NR-11's).
- **Do:**
  1. Add live-DB `live_db_v2_backlog_matches_the_ledger`: load `load_spawn_templates`, resolve every template under `PLACEHOLDER_POLICY`, and count `LegacyPlaceholder` (must be 0, D-NR5) and `Unresolved`. Assert `Unresolved` equals a `const V2_UNRESOLVED_AFTER: usize` that you set from this run, and write that number with its breakdown (hold fire, out of scope) in backlog.md § After.
  2. Compare the count with NR-15's printed count and the hold-fire table; explain any difference in Findings.
  3. Run the V1 and V1.1 suites unchanged: `live-db-test.ps1 debug_area_combat` and `lane.ps1 cargo nextest run -p cimmeria-cell-world combat_profile`.
  4. Verify only: a test that fails on current code is a finding, not a fix. Keep its assertion, mark it `#[ignore = "NR finding: <one line>"]`, and return `done` with the finding (work-packets.md § Dispatch rules).
  5. Add live-DB `debug_area_lineup_live_db_null_sets_mirror_the_source` next to NR-11's guard: the same constants and join, but select lineup rows whose `ability_set_id` IS NULL while their source's is not NULL. Allow only the lineup ids that batch-spec § 4 "Hold fire" pins NULL (1415, 1537, 1557, 1558, 1562; not 1568, which NR-37 arms under D-NR13), as a `const HOLD_FIRE_PINS: &[i32]` with one line per id citing its decision. Assert the rest is empty and print any mismatch as (lineup, source, source set). A mismatch outside the list follows step 4. Add one sentence to NR-11's test doc: "The reverse direction is `debug_area_lineup_live_db_null_sets_mirror_the_source` (NR-35)."
- **Revert proof:** any batch row reverted to NULL raises `Unresolved` and fails the test; setting lineup 1486 back to NULL (source 189 holds set 4) fails step 5's test, run once by hand and not committed.
- **Lane:** the standard lane, steps 1-5, then step 3 above, then `pwsh tools/build-lane/live-db-test.ps1 debug_area_lineup`.

---

## Wave 5: lab UAT by batch (ask first)

- **NR-40:** 2-3 lab sessions, each only after the orchestrator asks "may I use the lab now?" and gets a yes (D-NR11). The orchestrator runs the `lab-uat` skill with a Haiku `lab-driver`, briefed with the V1 gotchas:
  - the world name is `DebugArea`;
  - `/gmsethealth` fails, so refill health by death and Release;
  - stand 4-6 m off targets;
  - take `lab_screenshot` with `image: true` at each beat; one session runs while the owner watches (V1.1 D-NX7).
- **Sessions:**
  1. B1 (spawn 14360), B3 and the AMBRat. The Malfunctioning Drone pen 14347 stays passive: template 69 is faction 1 (batch-spec S8). Grade it "passive, as designed", not a failure.
  2. B2 (14361) and B4b; the Twilla Tree must fight without moving.
  3. B5 (Fighter 14345), B6 (14362), B7 (14363), and a sample of the hold-fire pins, and the Beacon 14346, which now attacks with set 386 (D-NR13, NR-37).
- Grade every row against `logs/combat.log` and `logs/server.log`.
- **Output:** `docs/analysis/npc-combat-v2/lab-results.md` (CRLF), in the V1 `w4-lab-results.md` shape. Sound is NOT VERIFIED (A3).
- **NR-41:** fix packets, which the architect cuts from failed rows.

## Wave 6: campaign review and close-out

- **NR-50:** the campaign-packet skill § 4 campaign loop on the integration branch before the combined PR opens (it may share a pass with V1.1 NX-40), with fixes from one fresh packet-coder in `npc-combat-all`.
- **NR-51 close-out:**
  - **Agent:** documentation-writer. **Host:** windows. **Depends:** NR-50.
  - **Branch:** `npc-combat-v2/NR-51-close-out`. **Worktree:** `nr-51`.
  - **Commit:** `docs(npc-combat): V2 close-out (NR-51)`
  - **Files:**
    - `docs/gap-analysis*`;
    - `docs/project-status.md`;
    - `docs/guides/unified-uat.md` (the remaining owner UAT);
    - this README and RESUME.
  - **Do:**
    1. State per family what fights, with which evidence class, and what holds fire, with which gate.
    2. Run `python tools/docs-gen/regen.py --check`.
    3. Run R6 on every file.
    4. `ops` retires the worktrees, the orchestrator empties `.claude/state/active-campaign`, and `ops` posts a board handoff.
