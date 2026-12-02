# NPC combat master: Wave A4: per-ability scheduling and projectile travel (D-NM5, D-NM6)

> Implementation of the two approved timing decisions (D-NM23 point 2). Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). Seeded cooldown and damage values never change here: these packets change *when* a cast fires and *when* its damage lands, not how often or how much.

## Wave A4

Integration branch `npc-combat-master/a4-integration`, worktree `nm-a4-int`. Starts once wave A3 has merged (it needs NM-A10's facing gate in `fight.rs`). Merge order: NM-A15, NM-A16, NM-A17. One PR for the wave.

### NM-A15 Per-ability NPC cast scheduling (D-NM5)

- `Host: windows`. Agent: packet-coder. Wave: A4. Status: BlockedDependency. Depends: NM-A02, NM-A07, NM-A10 merged.
- Branch `npc-combat-master/a15-cast-schedule`, worktree `nm-a15` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a15-cast-schedule nm-a15`), integration branch `npc-combat-master/a4-integration`.
- Commit subject: `feat(npc-ai): NPCs relaunch when a cooldown ends, not on the next AI pass (NM-A15)`.
- Test type: unit (pure schedule function) + integration (cell service) + live-DB (seeded cooldown). Findings: NF-01, NF-14. Docs rows: Gameplay: `docs/gameplay/npc-ai.md` (one paragraph).

**Goal.** D-NM5 (owner, 2026-11-29): an NPC's next cast is scheduled from its own abilities' cooldowns, not quantized to the 2 s AI pass (every 20th 100 ms AoI tick, `message_loop.rs`). Today an NPC whose ability has a 2.5 s cooldown fires at 0 s, 4 s, 8 s: half its seeded rate. After this packet it fires at 0 s, 2.5 s, 5 s. The seeded cooldowns stay exactly as they are.

**Files.**

- New `crates/cell-combat/src/cell/service/npc_ai/cast_schedule.rs` (under 200 lines, inline `#[cfg(test)] mod tests`).
- `crates/cell-combat/src/cell/service/npc_ai/mod.rs`: one `mod cast_schedule;` line, in alphabetical order.
- `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: at most 4 added lines, inside the `if fired {` block (about line 483, next to `super::titan::on_npc_cast`). No other line in the file changes.
- New `crates/cell/src/cell/service/tests/npc_ai/cast_schedule.rs` (under 250 lines) and its `mod cast_schedule;` line in `crates/cell/src/cell/service/tests/npc_ai/mod.rs`, in alphabetical order.
- The NM-A02 pin file `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/sync_by_attack_class.rs`: only the cadence pins this change moves, each with a `// NM-A15:` note.
- `docs/gameplay/npc-ai.md`: one paragraph, `Cast scheduling (NM-A15)`, after the turn-rate paragraph.

**Contract (code shapes).**

```rust
// cast_schedule.rs
use std::time::{Duration, Instant};

/// The shortest gap between two scheduled NPC casts. EARLIEST LEGACY DATA:
/// the NM-A07 original think interval if NM-A07 recorded one; otherwise the
/// legacy launch-retry delay (deprecated/python/cell/SGWMob.py:287, the same
/// source as fight.rs AI_LAUNCH_FAILURE_RETRY_DELAY). State which in a comment.
pub(super) const NPC_CAST_FLOOR: Duration = Duration::from_millis(500);

/// Earliest instant any of `expiries` passes, never before `now + floor`.
/// `None` when `expiries` is empty (the regular AI pass then owns the NPC).
pub(super) fn next_cast_at(expiries: &[Instant], now: Instant, floor: Duration) -> Option<Instant>;

/// After a fired cast: read the NPC's ability cooldowns
/// (`AbilityManager::ability_cooldowns()`, crates/entity/src/abilities/manager.rs:314),
/// keep the entries of abilities the NPC knows whose `expires_at > now`,
/// and set `ai_retry_at` to `next_cast_at(..)` and insert the id in
/// `space_mgr.pending_ai_retries`. Replaces any earlier `ai_retry_at` (a fired cast spends it).
/// Logs one debug row: event="npc_cast_scheduled", npc id and name, ability id and name, delay_ms.
pub(super) fn schedule_next_cast(space_mgr: &mut SpaceManager, npc_id: u32, now: Instant);
```

- The fight.rs call: `super::cast_schedule::schedule_next_cast(space_mgr, npc_id, std::time::Instant::now());` as the first statement inside `if fired {`.
- The existing retry sweep (`npc_ai_retry_sweep`, `crates/cell-combat/src/cell/service/npc_ai/dispatch.rs` about line 340, called every AoI tick from `message_loop.rs:253`) already wakes an NPC whose `ai_retry_at <= now` and state is Fighting. Reuse it; add no new tick.
- If an NPC that is still casting (warmup or channel) is woken, the existing busy guard in `handle_use_ability` refuses and the existing failure path re-queues it at 500 ms. Do not add a second guard. If the guard is not there (grep `warmup` in `crates/cell-combat/src/cell/abilities/use_ability/`), return `blocked` naming what you found.

**Steps.**

1. Write `cast_schedule.rs` to the contract. Read the NPC through `space_mgr.get_entity(npc_id)`; reach its ability manager the way `fight.rs` reaches `chosen_ability`.
2. Add the fight.rs call and the mod line.
3. Write the tests below. Then update only the NM-A02 cadence pins that now fail, each with a note naming NM-A15 and D-NM5; list each one in the report.
4. Write the npc-ai.md paragraph: the NPC relaunches when its earliest cooldown ends (not before, not later than one 100 ms AoI tick after), floored at `NPC_CAST_FLOOR`; seeded cooldowns are unchanged; label it CURRENT CIMMERIA IMPLEMENTATION, TEST ONLY / NOT TESTED LIVE.

**Test.**

- Unit, in `cast_schedule.rs`: `next_cast_at_picks_the_earliest_expiry`; `next_cast_at_never_goes_below_the_floor` (an expiry 100 ms away with a 500 ms floor gives now + 500 ms); `next_cast_at_is_none_without_expiries`.
- Integration, `tests/npc_ai/cast_schedule.rs`, with the NPC setup of `tests/npc_ai/ability_range.rs` (the `npc_ai_retry_sweep_processes_due_npc_and_clears_slot` test at line 369 shows the sweep setup):
  - `fired_cast_schedules_a_wake_at_the_cooldown_expiry`: after one AI pass that fires, `ai_retry_at` equals the fired ability's `expires_at` within 1 ms and the id is in `pending_ai_retries`.
  - `sweep_relaunches_when_the_cooldown_has_expired`: set the cooldown entry and `ai_retry_at` into the past, run `npc_ai_retry_sweep` once, assert a second launch (the Source `onSequence` count goes from 1 to 2).
  - `no_relaunch_before_expiry`: with `ai_retry_at` due but the cooldown still running, the sweep fires nothing.
- Live-DB, `live_db_cast_schedule_uses_the_seeded_cooldown` in the same file (`let pool = require_db_or_skip!();`): load the Bull Jaffa (template 82) from the seed, fire once, and assert the scheduled delay equals the seeded cooldown of the fired ability (read from the loaded `AbilityDef`, not a literal) within 1 ms. This pins that no cooldown value moved.
- Revert proof: remove the fight.rs call; `fired_cast_schedules_a_wake_at_the_cooldown_expiry` fails.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-combat`; `... cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-cell-combat cast_schedule`. Then fmt and clippy on `-p cimmeria-cell`, `... cargo nextest run -p cimmeria-cell npc_ai`, then `pwsh tools/build-lane/live-db-test.ps1 cast_schedule`.

**Acceptance.**

- A15-1: an NPC with one ability of seeded cooldown C fires, then fires again at C (within one 100 ms tick), not at the next 2 s pass -> the integration tests pass and the A02 pin notes say so.
- A15-2: no cooldown, damage or ability-selection value changes -> `git diff` touches no `db/resources/` file and no `AbilityDef` field.
- A15-3: revert the fight.rs call -> `fired_cast_schedules_a_wake_at_the_cooldown_expiry` fails.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a15`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a15;`. First step: `git merge --ff-only npc-combat-master/a4-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) takes only the call named above; `death/mod.rs` (686) takes no edit.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_a15`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a15\.claude\reports\npc-combat-master\NM-A15-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A15 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A16 Projectile travel data: table, seed rows and loader (D-NM6, part 1)

- `Host: windows`. Agent: packet-coder. Wave: A4. Status: BlockedDependency. Depends: NM-C08 and NM-A07 merged (the travel-timing table is their input).
- Branch `npc-combat-master/a16-projectile-travel-data`, worktree `nm-a16` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a16-projectile-travel-data nm-a16`), integration branch `npc-combat-master/a4-integration`.
- Commit subject: `feat(seeds): per-ability projectile travel timing, from client evidence (NM-A16)`.
- Test type: live-DB. Findings: NF-11, NF-01. Docs rows: Database: the table comment; Seeds: row comments.

**Goal.** D-NM6 (owner, 2026-11-29): damage lands after the projectile's travel, per projectile, from evidence; no universal constant. This packet adds the data and its loader; NM-A17 uses it. An ability without a row keeps today's immediate damage.

**Files.**

- New `db/resources/Abilities/Tables/npc_projectile_travel.sql`, and its `\ir` line in `db/database.sql` directly after `\ir resources/Abilities/Tables/abilities.sql` (line 188).
- New `db/resources/Abilities/Seed/npc_projectile_travel.sql`, and its `\ir` line in `db/database.sql` next to the `npc_melee_reach` seed include (line 351).
- `db/resources/_primary_keys.sql` and `db/resources/_foreign_keys.sql`: one entry each, next to the `npc_melee_reach` entries (about 525-529 and 589-593).
- New `crates/cell-catalog/src/cell/spawner/npc_projectile_travel.rs` (copy the shape of `npc_melee_reach.rs` in the same folder) and its `mod`/`pub use` lines in `crates/cell-catalog/src/cell/spawner/mod.rs` next to the reach ones (lines 47 and 91).
- New `crates/cell-world/src/cell/space_manager/npc_combat_timing.rs` (under 150 lines): `pub struct NpcCombatTiming { pub projectile_travel: HashMap<i32, HashMap<String, ProjectileTravel>> }` (ability_id -> weapon component -> travel; D-A16-1, `worknotes/NM-A16.md`) with `Default`. `space_manager/mod.rs` (685 lines) gets only `mod npc_combat_timing; pub use npc_combat_timing::{NpcCombatTiming, ProjectileTravel};`, one field `pub npc_combat_timing: NpcCombatTiming,` and its `Default::default()` init: at most 4 lines.
- `crates/cell/src/cell/service/startup.rs` (895 lines, over the cap already): at most 6 lines, directly after the `npc_melee_reach` load block (lines 473-479), with the same match-and-log shape.
- New live-DB test `crates/cell/src/cell/service/tests/npc_ai/projectile_travel_load.rs` (under 150 lines) and its mod line.
- `crates/cell/src/cell/service/tests/startup_order.rs` (24 lines): the source-pin test `projectile_travel_rows_reach_the_space_manager_at_startup` (D-A16-1).

**Contract.**

```sql
-- Abilities/Tables/npc_projectile_travel.sql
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
// ORDER BY ability_id, weapon_component; the skip warn also logs weapon_component.

// cell-world space_manager/npc_combat_timing.rs
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum ProjectileTravel { Speed(f32), Fixed(std::time::Duration) }
impl ProjectileTravel {
    /// Launch-to-impact delay over `distance_m` metres.
    pub fn delay(self, distance_m: f32) -> std::time::Duration;
}
impl NpcCombatTiming {
    pub fn from_rows(rows: Vec<(i32, String, TravelRow)>) -> Self;
    /// Travel for `ability_id` cast by an NPC whose visual components are `components`;
    /// the first component with a row wins. `None` keeps immediate damage.
    pub fn travel_for(&self, ability_id: i32, components: &[String]) -> Option<ProjectileTravel>;
}
```

**Steps.**

1. Copy the NM-C08 travel table (and any NM-A07 Q2 timer NVP) into seed rows, one per ability. Only rows labelled ORIGINAL CLIENT VERIFIED or EARLIEST LEGACY DATA; each row's `source` names the packet and class. If neither packet has an evidenced row, write the empty seed file with a comment saying so (the runtime still lands in NM-A17) and record it in Open items.
2. Units: the client works in UE units; convert to metres with the factor the repo already uses (grep `UNITS_PER_METER` or `units_per_metre` under `crates/`); never a new factor. Note the conversion in the row comment.
3. Loader, sub-struct, startup wiring as the Files list says.

**Test.** Live-DB `live_db_projectile_travel_rows_load`: every seed row appears in `space_mgr.npc_combat_timing.projectile_travel` with its value, and an ability without a row is absent. Unit, in `npc_combat_timing.rs`: `speed_delay_scales_with_distance`, `fixed_delay_ignores_distance`. Revert proof: drop the startup lines; `startup_order` fails (D-A16-1).

**Lane, in order.** fmt, clippy, `nextest run` on `-p cimmeria-cell-world npc_combat_timing`; fmt and clippy on `-p cimmeria-cell-catalog` and `-p cimmeria-cell`; `pwsh tools/build-lane/live-db-test.ps1 projectile_travel`.

**Acceptance.**

- A16-1: every row has a source with an allowed evidence class -> the live-DB test reads them back.
- A16-2: no ability, effect, damage or cooldown row changes -> `git diff db/resources/Abilities/Seed/` shows only the new file.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a16`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a16;`. First step: `git merge --ff-only npc-combat-master/a4-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit. `space_manager/mod.rs` and `startup.rs` take only the lines named above.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2). No invented travel value: an ability without evidence gets no row.
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_a16`) from the seeds; guard every seed change with a live-DB test.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a16\.claude\reports\npc-combat-master\NM-A16-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A16 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A17 Projectile travel runtime: damage lands on impact (D-NM6, part 2)

- `Host: windows`. Agent: rust-gameserver-dev (a deferral seam through the damage pipeline; too design-heavy for a 40k packet-coder run). Wave: A4. Status: BlockedDependency. Depends: NM-A16 merged.
- Branch `npc-combat-master/a17-projectile-travel-runtime`, worktree `nm-a17` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a17-projectile-travel-runtime nm-a17`), integration branch `npc-combat-master/a4-integration`.
- Commit subject: `feat(abilities): NPC projectile damage lands after its travel time (NM-A17)`.
- Test type: integration (cell service). Findings: NF-11, NF-01. Docs rows: Architecture: `docs/architecture/abilities-and-effects-system.md` (one paragraph; it says the delay is keyed on the ability plus the caster's weapon component, and why: 584 is shared with the Ashrak ribbon beam); Gameplay: `docs/gameplay/npc-ai.md` (one line linking it).

**Goal.** For an NPC caster for which `space_mgr.npc_combat_timing.travel_for(ability_id, &caster.components)` returns `Some` (a row for the ability and one of the caster's weapon components; D-A16-1, `worknotes/NM-A16.md`), the target part of the cast (the channel cancel, `apply_damage_to_target` and the cone fan-out, `fire.rs` lines 319-364 in `fire_at_target`) runs when the projectile arrives instead of at launch. The Source `onSequence`, cooldown start and ammo flush stay at launch. The damage amount and the QR roll are unchanged; only their time moves.

**Scope limits (each one keeps today's path, unchanged).**

- Player casters, and any caster for which `space_mgr.credit_recipient_quiet(entity_id).is_some()` (pets and credited casts: their kill credit is read synchronously by `handle_use_ability_with_kill_credit`).
- Abilities without a row, melee, self and ground casts, support shots (`support_shot::beneficial_shot`).
- A caster whose `components` carry no row for the ability, for example the Ashrak Electricity ribbon (`WP-Goauld.WP_Ribbon_Elec_1A`, templates 210, 211, 1404, 1535, 1536, 1545) casting 584. Its beam delay is UNRESOLVED (`re/staff-projectile.md` section 6), so it lands at once. D-NR7 is unchanged.

**Files.**

- New `crates/cell-combat/src/cell/abilities/use_ability/projectile_travel.rs` (under 300 lines): the pending-hit type, `defer_target_part(..) -> bool`, and `drain_due_hits(tx, space_mgr, now)`.
- `crates/cell-combat/src/cell/abilities/use_ability/fire.rs` (407 lines): move lines 319-364 into one `async fn resolve_target_part(..)` in the same file, called from `fire_at_target` (unchanged behaviour), and before that call one `if super::projectile_travel::defer_target_part(..) { return; }` (flush the ammo stat first if `needs_ammo_stat_send`, as the early return at 294 does).
- `crates/cell-combat/src/cell/abilities/use_ability/mod.rs`: one `mod projectile_travel;` line.
- `crates/cell-world/src/cell/space_manager/npc_combat_timing.rs` (from NM-A16): add `pub pending_hits: Vec<PendingHit>` (the type lives here so `SpaceManager` owns the queue) and keep the file under 200 lines. `travel_for` and the `(ability_id, weapon_component)` map already exist from NM-A16; do not change them.
- `crates/cell/src/cell/service/message_loop.rs` (381 lines): one call `super::abilities::drain_due_hits(tx, &mut space_mgr, std::time::Instant::now()).await;` directly after the `npc_ai_retry_sweep` line (253), reaching it through the existing re-export path the sweep uses.
- New `crates/cell-combat/src/cell/abilities/use_ability/tests/projectile_travel.rs` (under 300 lines) and its mod line in `use_ability/tests/mod.rs`.
- The two docs paragraphs named above.

**Contract.**

```rust
// npc_combat_timing.rs (cell-world)
pub struct PendingHit {
    pub due: std::time::Instant,
    pub caster_id: u32,
    pub target_id: u32,
    pub ability_id: i32,
    pub effect_seq: u32,
    pub target_def: Option<AbilityDef>, // routed.target_def, cloned at launch
}
```

- `defer_target_part` returns false (no deferral) outside the scope above. Otherwise it looks up `travel_for(ability_id, &caster.components)` (`None` returns false), then computes `travel.delay(distance)` from the caster and target positions at launch, pushes a `PendingHit`, logs one debug row (`event="projectile_in_flight"`, caster, target and ability ids with names, `delay_ms`) and returns true.
- `drain_due_hits` takes every `PendingHit` with `due <= now`, in `due` order. For each: if the caster or target is gone, or the target is dead, it drops the hit and logs `event="projectile_dropped"` with the reason at debug (WARN only if the target is a player); otherwise it calls `resolve_target_part` with the stored values, so the wire order (channel cancel, damage, cone) is the same as today. Basis: QR and damage are computed at impact from the attacker and target stats and cover at that moment (`resolve_target_part` runs when the projectile lands); only `target_def` is captured at launch. "Unchanged" holds when no such state changes during flight; the test below pins this basis.

**Steps.**

1. Do the fire.rs extraction first and run the cell-combat lane: behaviour must not change (all existing tests green) before you add the deferral.
2. Add the queue, the deferral and the drain.
3. Tests, then docs. If `resolve_target_part` cannot run from the drain without a value only `fire_at_target` holds, return `blocked` naming it.

**Test.** In `use_ability/tests/projectile_travel.rs` (cimmeria-cell-combat), with rows set by `NpcCombatTiming::from_rows(vec![(ability_id, "WP-Jaffa.WP_Staff_Plasma_4A".into(), TravelRow::Speed(10.0))])`, and an NPC caster whose `components` include that string:

- `projectile_damage_waits_for_its_travel_time`: an NPC 20 m away with `Speed(10.0)` fires; right after the cast the target's Health is unchanged and one `PendingHit` with `due` about 2 s ahead exists; after `drain_due_hits` at `due` the Health drops by the same amount as the immediate-path control below.
- `ability_without_a_row_lands_at_once`: same setup, no row; damage in the same pass (today's behaviour).
- `ribbon_caster_lands_at_once`: same row, caster `components = ["WP-Goauld.WP_Ribbon_Elec_1A"]`, ability 584. Damage lands in the same pass and no `PendingHit` exists.
- `hit_is_dropped_when_the_target_died_in_flight`: kill the target before `due`; the drain applies nothing and logs the drop.
- `pet_projectile_is_never_deferred`: a pet caster with a row lands at once.
- Equality with the immediate path is asserted inside `projectile_damage_waits_for_its_travel_time`: a no-row control cast gives `immediate`, and the deferred hit lowers Health by exactly that amount at `due`.
- Revert proof: make `defer_target_part` return false; the first test fails on its "Health unchanged" assertion.

**Lane, in order.** fmt, clippy, `nextest run` on `-p cimmeria-cell-combat use_ability`; fmt, clippy on `-p cimmeria-cell-world`; fmt, clippy, `nextest run -p cimmeria-cell-combat projectile_travel` and `nextest run -p cimmeria-cell npc_ai` on `-p cimmeria-cell`.

**Acceptance.**

- A17-1: an NPC projectile with a travel row hits after the travel time -> the first test passes.
- A17-2: melee, abilities without a row, players, pets and a caster without the row's weapon component (the Ashrak ribbon on 584) behave as before -> the existing suites stay green, the scope tests pass and the ribbon test passes.
- A17-3: no damage amount, cooldown or QR change -> the equality assertion in `projectile_damage_waits_for_its_travel_time` passes and no seed file changes.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a17`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a17;`. First step: `git merge --ff-only npc-combat-master/a4-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines) and `death/mod.rs` (686) take no edit.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. This packet changes no seed.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the two files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a17\.claude\reports\npc-combat-master\NM-A17-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A17 <done|blocked|failed> <commit-sha|-> <report-path>`.
