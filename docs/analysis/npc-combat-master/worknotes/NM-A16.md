# NM-A16 ruling: the shared ability 584, the startup guard and N1-N3

Status: architect ruling on review pass 1 (`.claude/reports/npc-combat-master/NM-A16-review-1.md`, verdict `decision`, head 0b6eeb03f). This note amends the NM-A16 spec in `work-packets-a3.md` and the NM-A17 spec in the same file. Where they differ, this note wins. No owner decision is needed and there is no BlockedDecision. D-NR7 (ability set 4, abilities 584/710, Ashrak template 211) is not reopened: nothing here changes a template, an ability set or an ability.

## Decision summary

1. **D-A16-1: re-spec. The key becomes `(ability_id, weapon_component)`, and A16 is reopened for a pass 2 in `nm-a16`.** This is option (c), keyed on the weapon component rather than the template id. Option (a) was rejected because it puts weapon data in A17's code. Option (b) was rejected because it would ship a delay the evidence does not support, and it needs an owner call.
2. **Startup wiring: A16 pass 2 owns the guard.** It is a source pin in the existing `tests/startup_order.rs`, not a test that boots the service. NM-A17 gets no startup work.
3. **N1: superseded by F1** (the comment is rewritten for the new key). **N2: stands, adapted as F4. N3: stands as written, as F3.**

## D-A16-1: why the weapon component is the key

- The 100 m/s speed lives in the shared `KIS-SA_Sing_Source` script (KIS #3049), not in the weapon (ORIGINAL CLIENT VERIFIED, `re/staff-projectile.md` C2). What makes a shot a travelling bolt is the weapon's Kismet slot data. The staff component `WP-Jaffa.WP_Staff_Plasma_4A` has a `Standard` tracer (KD_WP-Jaffa export 546). The ribbon component `WP-Goauld.WP_Ribbon_Elec_1A` has only `singBeam`, a beam with no tracer key (`re/ashrak-weapon.md` lines 102 and 114). Section 6 of `staff-projectile.md` marks the ribbon delay UNRESOLVED.
- So the evidence is per (ability, weapon asset), and one row `(584, 'WP-Jaffa.WP_Staff_Plasma_4A', 100 m/s)` states exactly what is verified. The ribbon has no row, so its damage stays immediate, as it is today. That follows the packet rule "no invented travel value".
- The runtime has the data. A spawned NPC's `CellEntity.components: Vec<String>` (`crates/entity/src/cell_entity/entity_struct.rs:282`) holds the template's components as-is. Templates 34 and 1380 carry `WP-Jaffa.WP_Staff_Plasma_4A`. Templates 211 and 1536 carry `WP-Goauld.WP_Ribbon_Elec_1A`. Both strings are `body_components` primary keys, so the column gets a foreign key.
- Why not `template_id`: 17 rows in `entity_templates.sql` alone carry the staff component, so a template key needs one row per template, and that list silently goes stale when a template changes its weapon. The weapon component also matches the evidence, which names an asset, not a template.
- Why not option (a): A17 would need a hard-coded staff or ribbon component list in Rust. Seeds are the source of truth.
- Evidence caveat, to keep in the seed comment: the staff component on templates 34, 1380 and 1381 is RECONSTRUCTED (NC-22/D-NC3, `staff-projectile.md` S1). The key inherits that caveat. The speed itself stays ORIGINAL CLIENT VERIFIED (static).

## Pass 2 (packet-coder, about 30k tokens, `Host: windows`)

One new commit on top of 0b6eeb03f, with no amend. Subject: `fix(seeds): key NPC projectile travel on ability and weapon component (NM-A16, pass 2)`.
Report: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a16\.claude\reports\npc-combat-master\NM-A16-coder-2.md`. Put a one-line history of pass 1 at the top.

**Files.** These are the spec's files, plus `crates/cell/src/cell/service/tests/startup_order.rs` (24 lines). `startup.rs`, `space_manager/mod.rs`, `db/database.sql` and `spawner/mod.rs` take no edit in this pass: the call `NpcCombatTiming::from_rows(rows)` in `startup.rs` still compiles with the new row type.

**Contract (replaces the spec's).**

```sql
CREATE TABLE npc_projectile_travel (
    ability_id integer NOT NULL,                        -- FK abilities(ability_id)
    weapon_component character varying(1000) NOT NULL,  -- FK body_components(component_name)
    speed_m_per_s real,
    fixed_ms integer,
    source text NOT NULL,
    CONSTRAINT npc_projectile_travel_one_of CHECK (((speed_m_per_s IS NULL) <> (fixed_ms IS NULL)))
);
-- _primary_keys.sql: npc_projectile_travel_pkey PRIMARY KEY (ability_id, weapon_component)
-- _foreign_keys.sql: keep the ability FK; add npc_projectile_travel_weapon_component_fkey
--   FOREIGN KEY (weapon_component) REFERENCES body_components(component_name) ON UPDATE RESTRICT ON DELETE RESTRICT
```

```rust
// cell-catalog spawner/npc_projectile_travel.rs
pub async fn load_npc_projectile_travel(pool: &PgPool)
    -> Result<Vec<(i32, String, TravelRow)>, sqlx::Error>;
// SELECT ability_id, weapon_component, speed_m_per_s, fixed_ms FROM resources.npc_projectile_travel
// ORDER BY ability_id, weapon_component. The skip warn also logs weapon_component.

// cell-world space_manager/npc_combat_timing.rs
pub struct NpcCombatTiming {
    /// ability_id -> weapon component -> travel.
    pub projectile_travel: HashMap<i32, HashMap<String, ProjectileTravel>>,
}
impl NpcCombatTiming {
    pub fn from_rows(rows: Vec<(i32, String, TravelRow)>) -> Self;
    /// Travel for `ability_id` cast by an NPC whose visual components are
    /// `components`; the first component with a row wins. `None` keeps
    /// immediate damage (D-A16-1: ability 584 is shared by the Jaffa staff
    /// and the Ashrak ribbon, whose beam delay is UNRESOLVED).
    pub fn travel_for(&self, ability_id: i32, components: &[String]) -> Option<ProjectileTravel> {
        let by_weapon = self.projectile_travel.get(&ability_id)?;
        components.iter().find_map(|c| by_weapon.get(c.as_str()).copied())
    }
}
```

**Fix notes (replace N1-N3).**

- **F1 (replaces N1). Seed and table comments.**
  - In `db/resources/Abilities/Seed/npc_projectile_travel.sql`, replace lines 4-8 with these lines:
    ```
    -- D-NM6 / NM-A16. Keyed on (ability_id, weapon_component). Ability 584 is shared by the Jaffa staff and the
    -- Ashrak Electricity ribbon (WP-Goauld.WP_Ribbon_Elec_1A; templates 210, 211, 1404, 1535, 1536, 1545;
    -- re/ashrak-weapon.md). The ribbon draws a singBeam beam, not a tracer; its impact delay is UNRESOLVED: no row.
    -- Launch Grenade, mission grenades and thrown items are UNRESOLVED: no row (re/staff-projectile.md section 6).
    -- 584 + WP-Jaffa.WP_Staff_Plasma_4A: tracer WFX-SerpentStaffTracer (KD_WP-Jaffa export 546), drawn at
    -- KIS #3049 FloatValue 10000.0 UU/s (ORIGINAL CLIENT VERIFIED, static). 10000 UU/s / 100 UU per metre
    -- (ABILITY_RANGE_UNITS_PER_METRE) = 100 m/s. The component on templates 34, 1380, 1381 is RECONSTRUCTED (NC-22/D-NC3).
    ```
  - Change the INSERT to `(ability_id, weapon_component, speed_m_per_s, fixed_ms, source) VALUES (584, 'WP-Jaffa.WP_Staff_Plasma_4A', 100, NULL, 'NM-C08 ORIGINAL CLIENT VERIFIED (re/staff-projectile.md section 6, KD_WP-Jaffa export 546)')`.
  - In `Tables/npc_projectile_travel.sql`, rewrite the header comment. Say "per ability and caster weapon component (the body component whose Kismet slot data draws the projectile)" and "An NPC whose components carry no row for the ability keeps immediate damage". Then add one sentence: "The weapon is part of the key because ability 584 is shared by the Jaffa staff (tracer) and the Ashrak Electricity ribbon (beam, delay UNRESOLVED)."
  - Verify: `Select-String -Path db/resources/Abilities/*/npc_projectile_travel.sql -Pattern 'Ashrak Electricity ribbon'` hits both files. Use `Select-String`: rg is not installed in the PowerShell environment.
- **F2. Re-key.** Apply the contract above to the table, both key files, the loader and `npc_combat_timing.rs`. Add the unit test `travel_for_needs_the_weapon_component`. Build it from `vec![(584, "WP-Jaffa.WP_Staff_Plasma_4A".into(), TravelRow::Speed(100.0))]`, then assert:
  - `Some(Speed(100.0))` for components `["BS_JaffaMale.BS_JM_Head_00", "WP-Jaffa.WP_Staff_Plasma_4A"]`;
  - `None` for `["WP-Goauld.WP_Ribbon_Elec_1A"]`;
  - `None` for ability 985 with the staff components.
- **F3 (= N3, as written).** In `delay`, use `Duration::try_from_secs_f64(..).unwrap_or(Duration::ZERO)`. In the loader, use the guard `(Some(s), None) if s.is_finite() && s > 0.0`. Add the unit test `speed_delay_never_panics` with the reviewer's two assertions.
- **F4 (= N2, adapted). The live-DB test `live_db_projectile_travel_rows_load`.**
  - Keep `let rows = load_npc_projectile_travel(&pool)...; let n = rows.len();`, then `from_rows(rows)`.
  - Read the components with `sqlx::query_scalar::<_, Vec<String>>("SELECT components FROM resources.entity_templates WHERE template_id = $1")`, binding 34 for `staff` and 211 for `ashrak`.
  - Assert `travel_for(584, &staff) == Some(ProjectileTravel::Speed(100.0))` and `travel_for(584, &staff).unwrap().delay(20.0) == 200 ms`.
  - Assert `travel_for(584, &ashrak) == None`, with the message `"D-A16-1: the Ashrak ribbon beam (template 211) gets no staff delay"`.
  - Assert `travel_for(985, &staff) == None`.
  - N2's source check: `SELECT ability_id, weapon_component, source FROM resources.npc_projectile_travel`. Its length equals `n`. Every `source` contains `ORIGINAL CLIENT VERIFIED` or `EARLIEST LEGACY DATA`. Delete the old `len() == 1` assert.
- **F5. Startup guard.** In `tests/startup_order.rs`, add the test `projectile_travel_rows_reach_the_space_manager_at_startup`, written in the same style as the NA44 test. It runs `include_str!("../startup.rs")` and asserts that it contains `spawner::load_npc_projectile_travel(pool)` and `space_mgr.npc_combat_timing = NpcCombatTiming::from_rows(rows)`. The doc comment gives the reason: `start()` keeps `space_mgr` local and needs a database and a message loop, so the wiring is pinned in the source. Add one line to the module doc naming the NM-A16 pin.

**Revert proofs (name each failing test in the report).**

1. Re-key: as a scratch edit, make `travel_for` ignore the weapon (`self.projectile_travel.get(&ability_id)?.values().next().copied()`). The unit test `travel_for_needs_the_weapon_component` and the live-DB Ashrak assert must fail. Restore the edit by hand.
2. Source check: as a scratch edit, set the seed `source` to `'x'`. `live-db-test.ps1 projectile_travel` must fail. Restore the edit by hand, because the file has uncommitted F1 edits.
3. Startup: as a scratch edit, delete the 8-line block in `startup.rs`. `nextest -p cimmeria-cell startup_order` must fail. Restore with `git checkout -- crates/cell/src/cell/service/startup.rs`; this pass makes no other edit to it.
4. F3: revert `try_from_secs_f64`. `speed_delay_never_panics` must panic.

**Lane, in order, in the foreground.**

1. fmt, clippy `-D warnings`, `nextest run -p cimmeria-cell-world npc_combat_timing` (4 passed).
2. fmt and clippy on `-p cimmeria-cell-catalog`. Then fmt, clippy and `nextest run -p cimmeria-cell startup_order` on `-p cimmeria-cell`.
3. `pwsh tools/build-lane/live-db-test.ps1 projectile_travel` (1 passed). Run it last, because it reloads `sgw_nm_a16` from the seeds.

**Rules (inlined; packet-coder skips CLAUDE.md).**

1. PowerShell only. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a16;`. Every cargo call goes through `pwsh tools/build-lane/lane.ps1` or `live-db-test.ps1`, in the foreground. Never call cargo directly. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then return `blocked`.
2. Edit only the files above. No ability, effect, damage, cooldown, template or ability-set row changes: `git diff 0b6eeb03f -- db/resources/` shows only the two `npc_projectile_travel.sql` files and the two key files.
3. Seeds are the source of truth. No `db/scripts/*.sql` migration and no one-off UPDATE.
4. No invented travel value. The ribbon, grenades and thrown items get no row.
5. Log rows pair numeric ids with names or carry `// nt:id-only <reason>`. Never bless `unpaired_id_baseline.txt`.
6. Files stay under 500 lines (the new ones), and `npc_combat_timing.rs` stays under 150.
7. No `git stash`, `git worktree prune`, push, amend, rebase or merge. Add files by explicit path. End the commit with the attribution lines from the brief.
8. This note is CRLF. Append one Progress line, then convert with `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. The SQL seed files stay LF, like their neighbours.
9. Label results TEST ONLY / NOT TESTED LIVE, with evidence classes as in the spec's rule 11.

**Confirm review.** One bounded packet-reviewer check on `git diff 0b6eeb03f..HEAD` against F1-F5 and the four revert proofs. A `fix` result comes back to the architect.

## Startup wiring: why a source pin, and why not A17

- No test boots `CellService::start()` against a database. `start_sets_running` and `start_logs_one_startup_summary_per_boot` boot a bare service with no pool. `space_mgr` is a local moved into the message loop. Building a live-DB boot harness costs far more than this packet's 40k budget and belongs to neither packet.
- The repo precedent for `start()` ordering is the NA44 source pin in `startup_order.rs`. It is weaker than a boot test, because it pins the text rather than the behaviour. It does fail when the block is dropped, which is the guard the review asked for.
- NM-A17's runtime tests insert rows into `NpcCombatTiming` themselves, so they would not catch dropped wiring either. The end-to-end check through the real startup is NM-V01 row V01-4 in the lab.

## Edits to the NM-A17 section of `work-packets-a3.md` (the orchestrator or ledger owner applies them; this ruling edits nothing else)

1. **Goal.** Replace "For an NPC caster whose ability has a `ProjectileTravel` row" with "For an NPC caster for which `space_mgr.npc_combat_timing.travel_for(ability_id, &caster.components)` returns `Some` (a row for the ability and one of the caster's weapon components; D-A16-1, `worknotes/NM-A16.md`)".
2. **Scope limits.** Add a bullet: "A caster whose `components` carry no row for the ability, for example the Ashrak Electricity ribbon (`WP-Goauld.WP_Ribbon_Elec_1A`, templates 210, 211, 1404, 1535, 1536, 1545) casting 584. Its beam delay is UNRESOLVED (`re/staff-projectile.md` section 6), so it lands at once. D-NR7 is unchanged."
3. **Contract, `defer_target_part` bullet.** Replace "Otherwise it computes `travel.delay(distance)`" with "Otherwise it looks up `travel_for(ability_id, &caster.components)` (`None` returns false), then computes `travel.delay(distance)`".
4. **Files, the `npc_combat_timing.rs` bullet.** Add: "`travel_for` and the `(ability_id, weapon_component)` map already exist from NM-A16; do not change them."
5. **Test.**
   - Replace "with a test-inserted `ProjectileTravel` row (the seed may hold none)" with "with rows set by `NpcCombatTiming::from_rows(vec![(ability_id, "WP-Jaffa.WP_Staff_Plasma_4A".into(), TravelRow::Speed(10.0))])`, and an NPC caster whose `components` include that string".
   - Add the test `ribbon_caster_lands_at_once`: same row, caster `components = ["WP-Goauld.WP_Ribbon_Elec_1A"]`, ability 584. Damage lands in the same pass and no `PendingHit` exists.
6. **Acceptance A17-2.** Add "and a caster without the row's weapon component (the Ashrak ribbon on 584)" and "the ribbon test passes".
7. **Docs row.** The `abilities-and-effects-system.md` paragraph says the delay is keyed on the ability plus the caster's weapon component, and why (584 is shared with the ribbon beam).
8. **Nothing about startup.** The status and dependency stay as they are: "NM-A16 merged".

Other ledger edits, for the orchestrator:

- In the NM-A16 section, replace the Contract with the one above and add `tests/startup_order.rs` to its Files. Change the revert proof to "drop the startup lines; `startup_order` fails".
- In `work-packets-v.md`, add under V01-4: "V01-4b: an Ashrak (211) ribbon shot lands at once (no travel row, D-A16-1)."

## Merge order (unchanged)

1. Pass 2, then the confirm review. Then ops merges `nm-a16` into `npc-combat-master/a4-integration` with `--no-ff`, and `nm-a16` is retired the same day.
2. NM-A17 starts from `a4-integration` after that merge, with its section edited as above.

## Not ruled on

- The model trailer in the commit is an orchestrator check (review "Trailer"). It is not a packet fix.
- The `startup.rs` size drift (8 lines against 6) is accepted. There is no action.

## Progress

- Pass 1: done (0b6eeb03f). Review 1 verdict `decision`. This ruling sets up pass 2.
- Pass 2: done (ruling applied, F1-F5, four revert proofs). TEST ONLY / NOT TESTED LIVE.
