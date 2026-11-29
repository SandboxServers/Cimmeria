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

- **Starts:** once wave 4b is in. NR-20 wrote the NR-27a, NR-27b and NR-37 sections below (2026-11-28).
- **Order:** NR-27a and NR-37 in parallel; NR-27b once both are in (it adds the Beacon's wire test to NR-27a's file); NR-35 last, once every other wave 4 packet is in.
- **Merge order:** NR-27a, NR-37, NR-27b, NR-35.
- **Adjacency:** NR-27a and NR-37 both edit `db/database.sql` (NR-27a after line 367, NR-37 after lines 283 and 320), `roster/mod.rs` (NR-27a after `mod placeholder_retired;`, NR-37 after `mod backlog;`) and `evidence-registry.md` (different tables). The hunks are 5 or more lines apart, so `merge-noff.ps1` merges them cleanly. NR-27b edits NR-27a's files and runs after both.
- **Shipping:** every packet merges into the PR 2 integration branch (D-NR12); there is no per-packet PR. One packet-reviewer holds the wave.

### NR-27a Carnosaur and Rhinolion play their own attack

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 4b in. Runs in parallel with NR-37.
- **Branch:** `npc-combat-v2/NR-27a-creature-presentation`, cut by `ops` at the integration head. **Worktree:** `nr-27a`. **Sentinels:** none. **NPC ids:** `340_270`, `340_271`.
- **Commit:** `feat(seeds): Carnosaur and Rhinolion play their own attack animation (NR-27a)`
- **Contract (D-NY2, D-NY4, the NY-31 ScavDog shape):**
  - An NPC caster's ability plays the event set in `npc_ability_presentation (template_id, ability_id, event_set_id)` when a row exists, and the ability's own `event_set_id` otherwise. 983 Bite and 1433 Mob Strike both carry set 300, whose Ability_End sequence is the humanoid 346.
  - The player receives the set's event 1001 (Ability_End) sequence as `onSequence` from the caster.
  - A sequence the client's shipped Kismet PAK lacks needs a `SequenceOverride` in `crates/resources/src/base/sequence_overrides.rs`. Its NVPs equal the seeded `sequences_nvp` rows, in seed order (`every_override_matches_its_seeded_sequence_row`). An override must not shadow a shipped id (`on_disk_kismet_sequence_pak_is_the_client_shipped_file`).
  - Own packages only: no particle, sound or socket from another creature.
- **Ids:** the NR creature block is event sets 1610-1619 and sequences 3120-3129. NR-27a takes 1610-1611 and 3120-3121, NR-27b takes 1612-1614 and 3122-3124, and 1615-1619 and 3125-3129 stay free. NY-53 keeps 1601-1609 and 3101-3119.
- **Files:**
  - new `db/resources/Events/Seed/creature_v2_events.sql`, and its line `\ir resources/Events/Seed/creature_v2_events.sql` in `db/database.sql` directly after `\ir resources/Events/Seed/scavdog_events.sql` (line 367 when this was written);
  - `db/resources/Entities/Seed/npc_ability_presentation.sql` (append two rows);
  - `crates/resources/src/base/sequence_overrides.rs` (two entries after the ScavDog entry, before `];`, and one sentence in the module doc);
  - `crates/resources/src/base/sequence_overrides_tests.rs`;
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/presentation_binding.rs` (the `map.len()` pin);
  - new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs`, and `mod presentation;` in `roster/mod.rs` directly after `mod placeholder_retired;`;
  - the Carnosaur and Rhinolion tables in `docs/analysis/npc-combat-v2/evidence-registry.md` (R6).
- **Do:**
  1. Write `creature_v2_events.sql` in the shape of `scavdog_events.sql`:
     - a header comment naming the file's purpose (V2 creature attack presentation, NR-27a and NR-27b), the id block above, and this line: `-- No pfx, sfx or socket rows: NR-05 and NR-06 found no attack particle system or sound bank for these creatures (D-NY2).`;
     - `SET search_path = resources, pg_catalog;`;
     - the four sections `-- Event sets`, `-- Sequences (event 1001 Ability_End, ...)`, `-- Event set to sequence` and `-- Sequence NVPs, in override order`, with the column lists exactly as `scavdog_events.sql` writes them, one line per INSERT, and a C5 comment directly above every row.

     | Table | Rows |
     |---|---|
     | `event_sets` | (1610, 'Carnosaur Bite source'); (1611, 'Rhinolion Mob Strike source') |
     | `sequences` | (3120, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source'); (3121, 1001, the same script) |
     | `event_sets_sequences` | (1610, 3120); (1611, 3121) |
     | `sequences_nvp` | (3120, 'sAnimOneShot', 'Attack1'); (3120, 'useAnims', '1'); (3121, 'sAnimOneShot', 'Attack1'); (3121, 'useAnims', '1') |

     C5 on the Carnosaur rows: `-- RECONSTRUCTED (NR-27a): Attack1 is in MOB_Carnosaur_CombatAnimset (ORIGINAL CLIENT VERIFIED, NR-05); pairing it with 983 Bite is STRONGLY INFERRED`. On the Rhinolion rows: the same with `MOB_Rhinolion_Anims` and 1433 Mob Strike.
  2. Append to `npc_ability_presentation.sql`, each row under its own C5 line:
     ```sql
     -- RECONSTRUCTED (NR-27a): Carnosaur (t71) Bite plays set 1610, not the humanoid set 300 (D-NY2, D-NY4)
     INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (71, 983, 1610);
     -- RECONSTRUCTED (NR-27a): Rhinolion (t75) Mob Strike plays set 1611, not the humanoid set 300 (D-NY2, D-NY4)
     INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (75, 1433, 1611);
     ```
  3. In `sequence_overrides.rs`, add two entries after the ScavDog entry, in its shape:
     ```rust
     // Carnosaur Bite (NR-27a, RECONSTRUCTED, D-NY2): NVPs as seeded in
     // creature_v2_events.sql, in seed order.
     SequenceOverride {
         sequence_id: 3120,
         event_id: 1001,
         kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
         nvps: &[("sAnimOneShot", "Attack1"), ("useAnims", "1")],
     },
     ```
     The second entry is the same with 3121 and "Rhinolion Mob Strike". In the module doc, after the sentence that names the ScavDog entry, add: `The V2 creature entries (3120 onward) mirror creature_v2_events.sql (NR-27a, NR-27b).`
- **Tests:**
  1. `sequence_overrides_tests.rs`, no DB:
     - in `every_override_matches_its_seeded_sequence_row`, add `seeded.extend(seeded_sequences("creature_v2_events.sql"));` after the scavdog line;
     - add `creature_v2_overrides_carry_their_seeded_nvps`, the `scavdog_override_carries_its_seeded_nvps` shape in a loop over `const CREATURE_V2: std::ops::RangeInclusive<u32> = 3120..=3121;` (NR-27b widens it). For each id, find the override (`expect` names the id), filter `seeded_nvps("creature_v2_events.sql")` by id, then `assert_eq!(rows.len(), 2)` and `assert_eq!(ov.nvps, rows.as_slice())`.
  2. `presentation_binding.rs`, live DB: read the `map.len()` pin at your head (1 when this was written) and raise it by 2. Name NY-31 and NR-27a in its message. Add `assert_eq!(map.get(&(71, 983)), Some(&1610), "Carnosaur Bite")` and the same for `(75, 1433)` and 1611, "Rhinolion Mob Strike".
  3. New `roster/presentation.rs`: a module doc that names NR-27a, NR-27b and D-NY4, then one `mod live_db` block. Copy the imports from `corrective/scavdog.rs`; its `super::super::super::live_db` and `super::super::super::PLAYER` paths resolve the same from `roster/`. Add one private helper, copied from `live_db_scavdog_cast_sends_sequence_3100`, that can make the template stationary:
     ```rust
     /// The first `onSequence` id the player receives from `npc_id`, over at
     /// most six passes (an AI tick, then a warmup tick fired at once).
     async fn first_sequence(
         pool: &sqlx::PgPool,
         template_id: i32,
         npc_id: u32,
         x: f32,
         stationary: bool,
     ) -> Option<i32> {
         let mut templates = load_spawn_templates(pool).await.expect("templates load");
         if stationary {
             templates.get_mut(&template_id).expect("template seeded").is_stationary = true;
         }
         let mut mgr = fight_space(pool, [0.0, 0.0, 0.0]).await;
         mgr.sequence_map = load_event_set_sequences(pool).await.expect("sequences load");
         mgr.ability_presentation = load_npc_ability_presentation(pool)
             .await
             .expect("npc_ability_presentation loads");
         set_pools(&mut mgr, PLAYER, 1000, 1000);
         mgr.connect_entity(PLAYER);
         spawn(&mut mgr, &templates, npc_id, template_id, x, 0.0);
         let _ = mgr.compute_aoi_changes();
         // The scavdog loop, six passes; return the first id sent by npc_id.
     }
     ```
     Tests, each starting with `let pool = require_db_or_skip!();`:
     - `live_db_creature_v2_sets_resolve`: `load_event_set_sequences` maps (1610, 1001) to 3120 and (1611, 1001) to 3121;
     - `live_db_carnosaur_bite_sends_sequence_3120`: `first_sequence(&pool, 71, 340_270, 1.5, false).await == Some(3120)`;
     - `live_db_rhinolion_strike_sends_sequence_3121`: template 75, NPC `340_271`, 1.5 m, `Some(3121)`.
     Each failure message prints what was sent.
- **Revert proof:** dropping the (71, 983) row makes the Carnosaur play set 300's 346, which fails its cast test and the pin. Dropping an override entry, or one of its NVPs, fails test 1.
- **Lane,** in order, with `Set-Location` to the worktree on every call:
  1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-resources`, then `lane.ps1 cargo clippy -p cimmeria-resources --all-targets -- -D warnings`, then `lane.ps1 cargo nextest run -p cimmeria-resources` (it includes the PAK shadowing guard in `committed_paks.rs`);
  2. the standard lane, steps 1-4;
  3. `pwsh tools/build-lane/live-db-test.ps1 presentation`, then `live-db-test.ps1 scavdog`, then `live-db-test.ps1 seed_sequences`.
- **Docs (R6),** in the Carnosaur table:
  - AnimSet: `MOB_Carnosaur_Animset`, `MOB_Carnosaur_CombatAnimset` and `MOB_Carnosaur_GenericAnimset` (ORIGINAL CLIENT VERIFIED, NR-05, `organic-creature-assets.md`);
  - Attack animation: `Attack1` (combat set), played by 983 through set 1610 and sequence 3120 (RECONSTRUCTED, NR-27a). `RAttack1` stays unused, because no seeded creature ability is ranged (UNRESOLVED);
  - Particle systems: none for `Attack1` (ORIGINAL CLIENT VERIFIED, NR-05);
  - Audio: no sound bank (ORIGINAL CLIENT VERIFIED from the directory listing, NR-05; gate A2);
  - a new row `| Presentation | (71, 983) -> set 1610, sequence 3120 | RECONSTRUCTED | npc_ability_presentation.sql; creature_v2_events.sql | NR-27a |`;
  - the Runtime test row gains the two new tests.

  The Rhinolion table gets the same rows with `MOB_Rhinolion_Anims`, its only attack `Attack1`, and (75, 1433) -> 1611 and 3121.
- **Findings:** whether the client plays a CombatAnimset sequence through `sAnimOneShot` stays UNRESOLVED until NR-40; say so. If the shadowing guard names 3120 or 3121 as shipped, stop and return `blocked` with the id.

### NR-37 Arm the Straegis Beacon with set 386 (D-NR13)

- **Agent:** packet-coder. **Host:** windows. **Depends:** wave 4b in, which brings NR-31's `ability_sets_npc_v2_straegis.sql` and NR-36's roster edits. Runs in parallel with NR-27a.
- **Branch:** `npc-combat-v2/NR-37-beacon`, cut by `ops` at the integration head. **Worktree:** `nr-37`. **Sentinels:** none. **NPC id:** `340_315`.
- **Commit:** `feat(seeds): the Straegis Beacon attacks with set 386 (NR-37)`
- **Contract (NR-34r § 4, as NR-20 accepted it):**
  - D-NR13: the Beacon attacks. The client holds no Beacon attack, so ability 3510 is new and RECONSTRUCTED.
  - 3510 is a single-target ranged DD (target type 2, `TCM_Single`). It reuses the original Beacon presentation, event set 1509, whose Ability_End is sequence 2834 (particle `Str-StraegisBeacon00`). Its damage is at Energy Shock 221 parity, 80F 16H (D-NR8).
  - V1.1 D-NX4 allows the new id; the client shows "<Unknown Ability>" for it.
  - A cooldown-0 ability fires on every AI tick, so 3510's cooldown is 3. Ranges 0 match 221; the NPC range gate (`npc_attack_range`) supplies the reach.
  - An effect with no script applies its `HealthDamage` and `FocusDamage` NVPs through `NvpPlanner::add` (`effect_nvps_npc_v2.sql:3`).
  - `Beacon_Anim` has no locomotion sequence, so every Beacon spawn is stationary.
- **Ids:** ability 3510 (NX-11 keeps 3504-3509), effect 9180, effect NVPs 502 and 503, set 386. Check each is still free at your head with Grep over `db/resources/`; if one is taken, stop and return `blocked` with the id.
- **Files:**
  - new `db/resources/Abilities/Seed/abilities_npc_v2_beacon.sql`, and its `\ir resources/Abilities/Seed/abilities_npc_v2_beacon.sql` line in `db/database.sql` directly after `\ir resources/Abilities/Seed/abilities_straegis_titan.sql` (line 283);
  - new `db/resources/Effects/Seed/effects_npc_v2_beacon.sql` (the effect and its two NVPs), and its `\ir` line directly after `\ir resources/Effects/Seed/effect_nvps_npc_v2.sql` (line 320);
  - `db/resources/Effects/Seed/effect_nvps_npc_v2.sql` line 3, the free-id list;
  - `db/resources/Abilities/Seed/ability_sets_npc_v2_straegis.sql` (NR-31's file; append set 386), and line 2 of `ability_sets_npc_v2.sql`, the reserved list;
  - `entity_templates.sql` row 77, and `entity_templates_debug_area_lineup.sql` row 1568 (under `-- source 77 Straegis Beacon`);
  - `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql` row 14346;
  - `crates/cell-combat/src/cell/abilities/use_ability/tests/no_mechanics_live_db.rs` (`HAS_MECHANICS_TODAY` and its doc);
  - new `roster/beacon.rs`, and `mod beacon;` in `roster/mod.rs` directly after `mod backlog;`;
  - the Straegis Beacon table in `evidence-registry.md` (R6).
- **Do:**
  1. `abilities_npc_v2_beacon.sql`: a header in the shape of `abilities_straegis_titan.sql` (`-- NEW CONTENT (NR-37): ...`, the D-NX4 note, `-- Columns and defaults copy ability 221 (Abilities/Seed/abilities.sql).`), with no `SET search_path` line (the Titan file has none). Then this one row, under its C5 line:
     ```sql
     -- RECONSTRUCTED (NR-37, NR-34r § 4): no Beacon attack in the client; presentation is the original 1509 Str-StraegisBeacon00 on the target (STRONGLY INFERRED); cooldown 3 is a placeholder
     INSERT INTO abilities (ability_id, name, description, type_id, cooldown, flags, icon, is_ranged, min_range, max_range, passive_yn, param1, param2, target_type_id, target_collection_method, taunt_adjustment, threat_level_id, training_cost, velocity, warmup, effect_ids, moniker_ids, event_set_id, required_ammo, positions, item_monikers) VALUES (3510, 'Straegis Beacon Pulse', 'Beacon relay discharge', 'ABILITY_TYPE_DD', 3, 0, 'set:CoreWidgets image:IconMissing', true, 0, 0, false, NULL, NULL, 2, 'TCM_Single', 0, 'THREAT_LEVEL_Undefined', 0, 100, 0, '{9180}', '{}', 1509, 0, NULL, '{}');
     ```
  2. `effects_npc_v2_beacon.sql`: a header in the shape of `effects_straegis_titan.sql` (`-- NEW CONTENT (NR-37): ...`; `-- No script: NvpPlanner::add applies the NVPs.`; `-- Columns and defaults copy effect 264 (Effects/Seed/effects.sql).`), with no `SET` line. Then:
     ```sql
     -- RECONSTRUCTED (NR-37, NR-34r § 4): Beacon Pulse damage carrier; 264's columns without its script or target event set
     INSERT INTO effects (effect_id, ability_id, delay, effect_desc, effect_sequence, flags, icon_location, pulse_count, pulse_duration, tcm_param1, tcm_param2, target_collection_method, use_ability_velocity, is_channeled, name, target_collection_id, event_set_id, script_name) VALUES (9180, 3510, 0, 'Beacon Pulse Effect', 0, 0, 'set:CoreWidgets image:IconMissing', 1, 0, NULL, NULL, 'TCM_Single', false, false, 'Beacon Pulse Damage', 0, NULL, NULL);
     -- RECONSTRUCTED (NR-37, D-NR8): Energy Shock 221 parity, 16H; no Beacon text to derive a value from
     INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (502, 9180, 'HealthDamage', '16');
     -- RECONSTRUCTED (NR-37, D-NR8): Energy Shock 221 parity, 80F
     INSERT INTO effect_nvps (nvp_id, effect_id, name, value) VALUES (503, 9180, 'FocusDamage', '80');
     ```
     In `effect_nvps_npc_v2.sql` line 3, change `502-549` to `504-549 (502-503 are effects_npc_v2_beacon.sql, NR-37)`.
  3. Append set 386 to `ability_sets_npc_v2_straegis.sql`, in the shape of its set 385 rows: `(386, 'NPC V2 Straegis Beacon')` and `(386, 3510)`, under `-- RECONSTRUCTED (NR-37): Straegis Beacon set 386 = 3510 Beacon Pulse (D-NR13, NR-34r)`. If that file's header says it holds set 385 only, add 386 to it. In `ability_sets_npc_v2.sql` line 2, change `386,` to `386 (NR-37),`.
  4. Set templates 77 and 1568 from NULL to 386 with the § Bulk row edit script, one run per file: `python -I $env:TEMP\set_rows.py <absolute path> 386 "<C5>" 77` on `entity_templates.sql`, and the same with `1568` on `entity_templates_debug_area_lineup.sql`. The C5 on 77 is `-- RECONSTRUCTED (NR-37, NR-34r § 4): hostile Straegis Beacon set 386 = 3510 (D-NR13)`; on 1568 it is `-- STRONGLY INFERRED (NR-37): lineup mirrors source 77 set 386 (D-NR4)`. Leave 1568's `event_set_id` NULL (NR-34r § 4).
  5. Spawn 14346: find the row by id and rewrite it in the Twilla 14344 form, with the column added:
     ```sql
     -- RECONSTRUCTED (NR-37): the Beacon does not move (Beacon_Anim has no locomotion sequence, NR-34r)
     INSERT INTO spawnlist (spawn_id, x, y, z, heading, world_id, template_id, tag, set_name, respawn_secs, is_stationary) VALUES (14346, 205, -10.47, -800, 3.1416, 1300, 77, 'DebugArea_NR_Straegis_Beacon', NULL, 20, true);
     ```
     Do not edit gallery spawn 13304 or lineup spawn 14028. Both already carry `is_stationary` true. 13304's `aggression_override` 3 keeps it neutral (it only fights back), and lineup 1568 stays passive through faction 1 (D-NR4).
  6. `no_mechanics_live_db.rs`: raise `HAS_MECHANICS_TODAY` by 1 from its value at your head (299 when this was written), and add `Straegis Beacon Pulse 3510 (effect 9180, NR-37)` to the doc's list of V2 additions.
- **Tests,** in `roster/beacon.rs` (module doc: NR-37, D-NR13, NR-34r; `use super::{assert_set_for_templates, roster_row, world_records};`):
  1. no DB, `beacon_templates_carry_set_386`: `assert_set_for_templates(&[(77, 386), (1568, 386)])`.
  2. no DB, `beacon_pen_is_stationary`: the `twilla_pen_is_stationary` shape for tag `DebugArea_NR_Straegis_Beacon`, spawn 14346.
  3. live DB, `live_db_beacon_fights_without_moving`, in the shape of `live_db_twilla_fights_without_moving`:
     - template 77 is made stationary, NPC `340_315`, at 8 m;
     - it knows exactly [3510] and never 592;
     - the player's HEALTH or FOCUS falls below 1000 within 4 passes;
     - the Beacon stays within 0.1 m of where it spawned.
  4. live DB, `live_db_beacon_pulse_resolves`, using `load_ability_defs` and `load_effect_defs` as `creatures/titan_kit.rs` does:
     - 3510 has cooldown 3.0, `is_ranged`, `effect_ids == [9180]` and `event_set_id == Some(1509)`;
     - 9180 has `script_name` None, `HealthDamage` "16" and `FocusDamage` "80";
     - `load_event_set_sequences` maps (1509, 1001) to 2834.
- **Revert proof:** reverting row 77 fails tests 1 and 3; dropping `is_stationary` from 14346 fails test 2; dropping NVP 502 fails test 4; leaving `HAS_MECHANICS_TODAY` unchanged fails `seeded_has_mechanics_count_live_db`.
- **Lane,** in order, with `Set-Location` to the worktree on every call:
  1. the standard lane, steps 1-5;
  2. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell-combat`, then `lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`;
  3. `pwsh tools/build-lane/live-db-test.ps1 seeded_has_mechanics_count`, then `live-db-test.ps1 straegis` (NR-31's tests share the sets file), `live-db-test.ps1 debug_area_npcs` and `live-db-test.ps1 seed_sequences`.
- **Docs (R6),** in the Straegis Beacon table:
  - Template: set 386 (RECONSTRUCTED, NR-37), and the source cell corrected from `entity_templates.sql:151` to the row's real line;
  - Effect: 9180 `Beacon Pulse Damage`, no script, NVPs 16H and 80F (RECONSTRUCTED, D-NR8);
  - Pet abilities: the hostile Beacon uses none of them; set 386 holds 3510 only;
  - AnimSet: `Beacon_Anim`, with no attack and no locomotion sequence (NR-34r);
  - Attack animation: none, so the Beacon does not animate its shot (NR-34r);
  - Particle systems: `Str-StraegisBeacon00` through set 1509 and sequence 2834, on the target (STRONGLY INFERRED, NR-34r);
  - Audio: gate A2;
  - Runtime test: the four `roster/beacon.rs` tests;
  - a new row `| Ability | 3510 Straegis Beacon Pulse, set 386, cooldown 3, event set 1509 | RECONSTRUCTED | abilities_npc_v2_beacon.sql | NR-37 |`.

  Copy each evidence class from NR-34r's own rows, and do not upgrade any of them.
- **Findings:** if test 3 shows the Beacon never damages the player, stop and return `blocked` with the effect id. Do not add a script. The damage and cooldown values are placeholders that the owner may change (NR-34r Q2); say so in one line.

### NR-27b Lenny and the Twilla Tree play their own attacks, and the Z14 rows refresh

- **Agent:** packet-coder. **Host:** windows. **Depends:** NR-27a and NR-37 in.
- **Branch:** `npc-combat-v2/NR-27b-creature-presentation`, cut by `ops` at the integration head after both merges. **Worktree:** `nr-27b`. **Sentinels:** none. **NPC ids:** `340_272` to `340_275`.
- **Commit:** `feat(seeds): Lenny and the Twilla Tree play their own attacks (NR-27b)`
- **Contract:** as NR-27a (above). This packet uses event sets 1612-1614 and sequences 3122-3124.
- **Files:**
  - `db/resources/Events/Seed/creature_v2_events.sql` (append to each of its four sections);
  - `npc_ability_presentation.sql` (append three rows);
  - `sequence_overrides.rs` (three entries after NR-27a's), and `sequence_overrides_tests.rs`;
  - `corrective/presentation_binding.rs`;
  - `roster/presentation.rs` (add four tests; keep NR-27a's);
  - the Lenny and Twilla Tree tables in `evidence-registry.md`;
  - `docs/content/debug-area.md`: the Z14 roster table and the gallery Straegis and Creatures tables (R6).
- **Do:**
  1. Append these rows to `creature_v2_events.sql`, each in its section and under its C5 line:

     | Set | Name | Sequence | `sAnimOneShot` | Ability |
     |---|---|---|---|---|
     | 1612 | 'Lenny Mob Strike source' | 3122 | `sMAttack1` | 1433 |
     | 1613 | 'Twilla Tree Mob Strike source' | 3123 | `sMAttack1` | 1433 |
     | 1614 | 'Twilla Tree Drone Ranged source' | 3124 | `sRAttack1` | 1216 |

     Every sequence is event 1001 with `KIS-abilities_human.KIS-SA_Effect_Source`, and every sequence has the two NVPs `sAnimOneShot` and then `useAnims` '1'. C5 for Lenny: `-- RECONSTRUCTED (NR-27b): sMAttack1 is in Lenny_AnimSet (STRONGLY INFERRED, NR-06); pairing it with 1433 is RECONSTRUCTED`. For the Twilla rows, the same with `MOB_TwillaTree_Animset_Bottom/_Top` and the ability.
  2. Append to `npc_ability_presentation.sql` (73, 1433, 1612), (80, 1433, 1613) and (80, 1216, 1614), each under a C5 line in NR-27a's shape. For the last one, write `plays set 1614, not the borrowed drone set 15`.
  3. Add overrides 3122, 3123 and 3124 after NR-27a's entries, in their shape.
- **Tests:**
  1. widen `CREATURE_V2` to `3120..=3124`;
  2. raise the `map.len()` pin by 3 from its value at your head, and assert the three new keys;
  3. in `roster/presentation.rs`:
     - extend `live_db_creature_v2_sets_resolve` with (1612, 1001) -> 3122, (1613, 1001) -> 3123 and (1614, 1001) -> 3124;
     - `live_db_lenny_strike_sends_sequence_3122`: template 73, NPC `340_272`, 1.5 m, not stationary;
     - `live_db_twilla_strike_sends_sequence_3123`: template 80, NPC `340_273`, 1.5 m, stationary (melee is picked first in reach);
     - `live_db_twilla_ranged_sends_sequence_3124`: template 80, NPC `340_274`, 8 m, stationary;
     - `live_db_beacon_pulse_sends_sequence_2834`: template 77, NPC `340_275`, 8 m, stationary. Ability 3510 carries set 1509 itself and has no presentation row.
- **Revert proof:** dropping (80, 1216) makes the tree play set 15's sequence and fails the 3124 test. Dropping 3510's `event_set_id` fails the Beacon test.
- **Docs (R6):**
  - the Lenny and Twilla Tree tables, in NR-27a's shape:
    - AnimSet: `Lenny_AnimSet`; `MOB_TwillaTree_Animset_Bottom` and `_Top` (STRONGLY INFERRED from the cooked file, NR-06);
    - Attack animation: the bound sequence. Lenny's `sRAttack1` and `sRAttack2` stay unused, because set 383 holds no ranged ability. The Twilla's `sRAttack2` and `sRAttack3` stay unused too;
    - Particle systems: none (NR-06 § 3, empty `BodyParticles`);
    - Audio: gate A2;
    - a Presentation row each;
  - `debug-area.md`, Z14 roster table, "Behaviour today" column, for spawns 14341-14349:
    - each creature, the Fighter and the Beacon: its set and the attack it plays, in the AMBRat row's style, for example `Bites in reach (set 381 = 983 Bite, NR-22; own Attack1, NR-27a)`. The Twilla adds "does not move"; the Beacon is `Fires Beacon Pulse 3510 (set 386, NR-37); does not move`;
    - the three mechanical rows: their seeded set, which you read from the seed. 69 says "passive (faction 1)";
  - `debug-area.md`, gallery rows: 13304 `386 (Beacon Pulse 3510, RECONSTRUCTED; neutral by aggression_override 3)` and 13305 `385 (Energy Shock 221, RECONSTRUCTED; neutral by aggression_override 3)`. In the Creatures table, 13309 Lenny gets 383, 13311 Rhinolion 382, 13312 Carnosaur 381 and 13313 Twilla Tree 384, each with its abilities in the 13307 AMBRat style.
  
  Before you write "neutral", read each gallery spawn's `aggression_override` in `spawnlist_debug_area_npcs.sql`.
- **Lane:** the same as NR-27a, then `pwsh tools/build-lane/live-db-test.ps1 beacon`.
- **Findings:**
  - Which Twilla half plays the sequence is UNRESOLVED (both halves carry it), and so is whether the 8 m ranged shot loses set 15's drone tracer. Say both.
  - The Lenny baby 1557 stays unbound (D-NR3).
  - If a cast test's first sequence is a different id from the same set, report the id; do not change the expectation.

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
