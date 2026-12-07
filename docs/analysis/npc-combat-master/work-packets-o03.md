# NPC combat master: encounter ownership packets (NM-O03a..h)

> Type: reference (work packets). Audience: packet-coder, packet-reviewer and the orchestrator. Last updated 2026-12-06. DOCS ONLY / NOT TESTED IN GAME: nothing below has run. Companions: [README.md](README.md) (ledger; decisions D-NM63, D-NM65..D-NM72), [design/encounter-ownership.md](design/encounter-ownership.md) (the rule; section 10 holds the owner answers), [work-packets-d45.md](work-packets-d45.md) (the ScavDog speed packets, NM-D45a and b), [work-packets-ad4c.md](work-packets-ad4c.md) (the gated row this replaces).

The architect cut these packets on 2026-12-06 against origin/main ba1989261 from the owner's answers of that day (OWNER DECISION D-NM63, items 1-14, 16, 17 as recommended and item 15 as (b)). Merge order: NM-B12, then NM-D45, then NM-O03 wave O1 (a-d, behaviour-neutral), then wave O2 (e-h). Section numbers keep the cut's numbering (5, 5.1, 6, 7), so references such as "section 5 hazards table" and "R1-R12" resolve inside this file; the D45 packets live in the companion file because of the 700-line cap.

## 5. Shared

- **Branches and worktrees.**
  - NM-O03: branch `npc-combat-master/o03-packet`, worktree `nm-o03`, test DB `sgw_nm_o03`, made by `ops` with `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/o03-packet nm-o03` from `origin/main` **after NM-B12 merges**. One branch; packets a→h run serially in that one worktree. One implementer at a time.
  - NM-D45: branch `npc-combat-master/d45-packet`, worktree `nm-d45`, DB `sgw_nm_d45`, made after NM-B12 merges. D45a then D45b, serially.
  - O03 and D45 share no file, so they run in parallel (two worktrees).
- **PR shape and merge order.**
  1. NM-B12, which is in its wave fix and merges when main is green.
  2. NM-D45 (one PR, D45a+D45b).
  3. NM-O03 wave O1 (O03a-d), one PR. It is behaviour-neutral: state, logs and release only, and no payout changes.
  4. NM-O03 wave O2 (O03e-h), one PR stacked on O1 (`--base npc-combat-master/o03-packet` is not used: O1 merges first, then `ops` rebases the branch onto main and opens O2).

  The simpler alternative, one PR for a-h, is allowed if CI time is short. In that case the wave-O2 review covers a-h.
- **Reviews.**
  - Packet loop per packet: a fresh packet-reviewer with the packet's commit range.
  - Add `combat-systems-advisor` as a parallel read-only pass on O03c and O03e.
  - Add `items-systems-advisor` on O03g.
  - Add `mission-systems-advisor` on O03f.
  - Wave loop on O1 (4 packets) and on O2 (4 packets), on the branch head.
  - D45 is two packets, so it has a wave loop of 2. It may be skipped if both packet loops ship, as the B12 cut allowed.
- **File-overlap hazards.**

| File | Lines | Touched by | Rule |
|---|---|---|---|
| `crates/cell-combat/src/cell/abilities/damage_apply/mod.rs` | 680 | O03c | net ≤ +5 |
| `crates/cell-combat/src/cell/abilities/death/mod.rs` | 686 | O03e | net ≤ +2 (one call changes, logic lives in `death/owner_credit.rs`) |
| `crates/cell-combat/src/cell/effects/pulsing/pulse.rs` | 557 | O03c, O03f | net ≤ +12 total |
| `crates/cell-combat/src/cell/abilities/death/side_effects.rs` | 576 | O03e | net ≤ +12 |
| `crates/cell/src/cell/service/startup.rs` | 904 (over cap) | O03b | exactly +1 line |
| `crates/cell/src/cell/service/message_loop.rs` | 392 | O03d | +1 line in the 1 Hz block |
| `crates/cell-interactions/src/cell/interactions/loot/mod.rs` | 440 | O03g | net ≤ +30 |
| `docs/gameplay/npc-ai.md` | 749 (over cap) | O03h, D45b | net 0 each |
| B12 branch files (`npc_ai/chase/*`, separation) | — | B12 only | O03/D45 branch from main after B12 merges; neither touches chase code |

### 5.1 Rules every packet carries (R1-R12)

Each packet section in `work-packets-o03.md` copies this block above its own section (packet-coder skips CLAUDE.md).

- **R1 Host and shell.** `Host: windows`. PowerShell 7 only, never Bash. Begin every command with `Set-Location <worktree>;`. Use absolute paths. `[IO.File]` calls take absolute paths (relative ones hit the main checkout).
- **R2 Build lane.** Never run `cargo` directly; a hook refuses it. Compiles go through `pwsh tools/build-lane/lane.ps1 cargo <args>`, and live-DB tests through `pwsh tools/build-lane/live-db-test.ps1 <filter>`, which reloads `sgw_<worktree>` from the seeds itself. Run every lane call in the foreground and wait for it. Read results from the call's output; do not rerun to read them.
- **R3 Lane order.**
  1. `lane.ps1 cargo fmt -p <crate>`
  2. `lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`
  3. The new tests by filter, `lane.ps1 cargo nextest run -p <crate> <filter>`
  4. The whole crate, `lane.ps1 cargo nextest run -p <crate>`
  5. The live-DB set the packet names
  6. `lane.ps1 cargo nextest run -p cimmeria-test-support sentinel_lint` and `lane.ps1 cargo nextest run -p cimmeria-server target_scan`

  At most 5 fix rounds per check. After that, stop and report `failed`.
- **R4 Tests.**
  - Types per TESTING.md: unit tests in a sibling `tests.rs` (`#[cfg(test)] mod tests;`); live-DB tests named `live_db_*` using `let pool = require_db_or_skip!();` (`crate::test_support::require_db_or_skip`).
  - Every new test's doc comment says what reverting the change does to it.
  - **Revert proof:**
    1. Undo the runtime change by editing it out. Never `git stash`.
    2. Run the test and copy the failing test name and its assertion message into the report.
    3. Restore the change and rerun the test green.
- **R5 File caps.** Soft cap 500 lines, hard cap 700. The per-file budgets in the § 5 hazards table are binding. New files ≤ 400 lines. A new module that would cross 400 splits along its natural seam (`mod.rs` + `policy.rs` + `tests.rs`).
- **R6 Seeds only.** Data goes in `db/resources/`: a table in `db/resources/<Area>/Tables/<name>.sql`, rows in `db/resources/<Area>/Seed/<name>.sql`, and an `\ir` line in `db/database.sql` next to its neighbours. No `db/scripts/*.sql` migration and no one-off UPDATE.
- **R7 Logging.**
  - Target `npc.ownership` for every ownership row.
  - Each row carries `event = "..."` and both entities with names: `npc`, `npc_name = space_mgr.entity_label(npc)`, `player_id`, `player_name`.
  - Levels: DEBUG for per-hit outcomes play produces every second; INFO for a tap, a replace, a release and a credit decision; WARN only for data faults (a `scripted` exception row, a missing settings row).
  - NPC-vs-NPC outcomes with no player involved log at DEBUG (project rule: NPC-only warnings stay silent).
- **R8 Docs.** Files under `docs/` are CRLF. Write them with `[IO.File]::WriteAllText('<abs>', $text, [Text.UTF8Encoding]::new($false))` after `$text = $text -replace "`r?`n", "`r`n"`, or with the Edit tool on a file that is already CRLF. Never hand-edit a `<!-- gen:NAME -->` block. `docs/gameplay/npc-ai.md` (749 lines, over cap) changes net 0.
- **R9 Git.** Edit only the files the packet names. Commit locally with the packet's subject and these lines:

  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_015Wz3WhYcKj3JMefK5GHCXr
  ```

  No push, no `git stash`, no `git worktree prune`, no rebase.
- **R10 Labels.** Every doc or comment that states an ownership or speed rule carries its label: OWNER DECISION D-NM63 (2026-12-06), RECONSTRUCTED, PROPOSAL, or TEST ONLY / NOT TESTED LIVE. Nothing here was tried in the game.
- **R11 Separation of the four things.** Ownership never writes threat, the current target, assist or group-AI state, and no `npc_ai` decision reads `EncounterOwnership` (addendum 5 § 2.6, design § 4). Nothing about ownership goes to any client (D-NM38).
- **R12 Report and return.**
  - Report path: `<worktree>\.claude\reports\npc-combat-master\<packet>-coder.md`. It records the files changed with net line counts, every lane call and its result, the revert proof output, and anything left over.
  - Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
  - Stop conditions return `blocked` with the reason in the report.

## 6. Contract (shared by O03a-h)

The new module is `crates/cell-world/src/cell/ownership/` (`mod.rs`, `policy.rs`, `sweep.rs`, `loot_rights.rs`, `tests.rs`, each added by the packet that needs it). Register it with `pub mod ownership;` after `pub mod org_creation;` in `crates/cell-world/src/cell/mod.rs`, and re-export it to cell-combat by adding `ownership` to the list at `crates/cell-combat/src/cell/mod.rs:21` (`content_events, cover, dispatch, ownership, pets, playtest_friction, space_manager`).

```rust
// crates/cell-world/src/cell/ownership/mod.rs  (O03a)
use std::collections::BTreeMap;
use std::time::{Duration, Instant};

/// Who holds an encounter. Entity id at the tap, character DBID for loot
/// (OWNER DECISION D-NM63 item 17).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Holder {
    Player { entity_id: u32, player_id: i32 },
    /// Item 15: an NPC's first damaging hit on an untapped NPC. Pays nobody;
    /// any player's damaging hit replaces it.
    Npc { entity_id: u32 },
}

/// One damage contributor: the player's entity id and the damage they dealt
/// (health + focus) during this ownership. A record, never a credit driver
/// except for item 3's mission credit.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Contribution { pub entity_id: u32, pub damage: f32 }

/// Per-NPC ownership, a `CellEntity::extensions` entry. Server-only.
#[derive(Debug, Clone)]
pub struct EncounterOwnership {
    pub holder: Holder,
    pub tapped_at: Instant,
    /// Last damaging hit by the holder (or, for a player hold, by the holder's squad).
    pub last_holder_damage: Instant,
    /// Last sweep that saw the owner or a current squad member in range.
    pub last_presence: Instant,
    /// player_id -> contribution, players only.
    pub contributors: BTreeMap<i32, Contribution>,
}

/// From `resources.encounter_ownership_settings` (O03b); defaults when the
/// row is missing: 30 s and 150 m.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct OwnershipSettings { pub expiry: Duration, pub range_m: f32 }
impl Default for OwnershipSettings { /* 30 s, 150.0 */ }

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ExceptionMode { Shared, Scripted }

/// template_id -> mode, from `resources.encounter_ownership_exception` (O03b).
#[derive(Debug, Clone, Default)]
pub struct OwnershipExceptions(pub std::collections::HashMap<i32, ExceptionMode>);

/// What the tap did with one hit (O03a pure; O03c logs it).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TapOutcome { Tapped, Replaced, NpcHeld, Contributed, Ignored }
```

```rust
// crates/cell-world/src/cell/ownership/policy.rs  (O03a) — pure, no SpaceManager
/// The attacker as the tap sees it, already mapped (pet/summon -> owner).
pub enum Attacker { Player { entity_id: u32, player_id: i32 }, Npc { entity_id: u32 } }

/// Apply one damaging hit (`damage` > 0, caller guarantees) to `state`.
pub fn on_damaging_hit(state: &mut Option<EncounterOwnership>, attacker: Attacker,
                       damage: f32, now: Instant) -> TapOutcome;
//  None + Player  -> Some(Player hold), Tapped (contributor recorded)
//  None + Npc     -> Some(Npc hold), NpcHeld
//  Npc  + Player  -> Player hold, tapped_at = now, Replaced (contributor recorded)
//  Npc  + Npc(same or other) -> Ignored (the hold stays with the first NPC); same NPC refreshes last_holder_damage
//  Player + Player(holder) -> refresh last_holder_damage, Contributed
//  Player + Player(other)  -> Contributed (contributor recorded; refresh last_holder_damage
//                             only if `same_squad` — see on_damaging_hit_in_squad)
//  Player + Npc   -> Ignored
pub fn on_damaging_hit_in_squad(state: &mut Option<EncounterOwnership>, attacker: Attacker,
                                damage: f32, now: Instant, same_squad_as_holder: bool) -> TapOutcome;
// `on_damaging_hit` = `on_damaging_hit_in_squad(.., false)`.

/// Item 6/7/9: a player hold expires when neither damage nor presence was
/// seen for `expiry`. An NPC hold expires `expiry` after its last damage.
pub fn is_expired(state: &EncounterOwnership, now: Instant, expiry: Duration) -> bool;

/// The kill's credit set (R-OA-3/4), from facts the caller gathered.
pub struct CreditFacts { pub owner_in_space: bool, pub members_in_range: Vec<(u32, i32)>,
                         pub contributors_in_range: Vec<(u32, i32)>, pub mode: Option<ExceptionMode> }
pub struct CreditSet { pub owner: Option<(u32, i32)>, pub members: Vec<(u32, i32)>,
                       pub contributors: Vec<(u32, i32)> }
/// Owner first, members (excluding the owner) sorted by player_id, contributors
/// excluding anyone already in owner/members, sorted by player_id. `Shared`
/// moves every in-range contributor into `members`.
pub fn credit_set(holder: Holder, facts: &CreditFacts) -> Option<CreditSet>; // None for an Npc hold

/// floor(base / n) for n = owner(0|1) + members.len(); 0 recipients -> empty.
pub fn xp_shares(base_xp: u64, set: &CreditSet) -> Vec<(u32, u64)>;
```

```rust
// crates/cell-world/src/cell/ownership/mod.rs  (O03c adds; needs SpaceManager)
/// (health, focus) current values of `target`, (0, 0) when gone.
pub fn pools(space_mgr: &SpaceManager, target: u32) -> (i32, i32);
/// The tap. `loss` = health + focus lost by this hit (> 0 or no-op).
/// Maps the attacker: `space_mgr.credit_recipient_quiet(attacker)` + its
/// `player_id` -> Player; a live non-player with no `PetState` and no
/// credit recipient -> Npc; anything else (gone attacker, orphaned pet) -> Ignored.
/// Never taps a player target. Logs per R7.
pub fn note_damaging_hit(space_mgr: &mut SpaceManager, target: u32, attacker: u32,
                         loss: f32, now: Instant) -> TapOutcome;
```

```rust
// crates/cell-world/src/cell/ownership/sweep.rs  (O03d)
/// 1 Hz. For each live (not dead) NPC with `EncounterOwnership`: refresh
/// `last_presence` when the owner or a current squad member is in the NPC's
/// space within `range_m`; remove the extension when `is_expired`, or when an
/// Npc holder is dead or gone. Dead NPCs are skipped (the corpse keeps
/// ownership until respawn). Returns the number released (for the test).
pub fn ownership_sweep_tick(space_mgr: &mut SpaceManager, now: Instant) -> usize;
/// Remove ownership with a logged reason ("leash", "respawn").
pub fn clear_ownership(npc: &mut CellEntity, reason: &'static str);
```

```rust
// crates/cell-combat/src/cell/abilities/death/owner_credit.rs  (O03e)
pub(crate) enum KillCredit {
    /// No `EncounterOwnership` on the corpse: today's killing-blow rule.
    Legacy,
    /// An NPC hold at death: pays nobody (item 15).
    NpcHeld,
    Owned(CreditSet),
}
pub(crate) fn kill_credit(space_mgr: &SpaceManager, target_eid: u32) -> KillCredit;
/// The loot gate at `death/mod.rs:332`: Legacy -> `npc_only_kill(attacker)`;
/// NpcHeld -> true; Owned -> false.
pub(crate) fn pays_nobody(space_mgr: &SpaceManager, target_eid: u32, attacker_id: u32) -> bool;
```

```rust
// crates/cell-world/src/cell/content_events.rs  (O03f) — new trait method, no default
/// Like `entity_death`, but only mission-gated chains run (`Chain::is_mission_gated`):
/// the quest credit an owner's squad member or an in-range damage contributor gets
/// (OWNER DECISION D-NM63 item 3, D-NM68).
fn entity_death_mission_only<'a>(&'a self, credited_entity_id: u32, player_id: i32,
    entity_tag: &'a str, tx: &'a mpsc::Sender<CellToBaseMsg>,
    space_mgr: &'a mut SpaceManager) -> EventFuture<'a>;
```

```rust
// crates/cell-world/src/cell/ownership/loot_rights.rs  (O03g)
/// Frozen at death on the corpse (an extension). Absent = Legacy shared list.
#[derive(Debug, Clone)]
pub struct LootRights { pub eligible: BTreeSet<i32>, pub assigned: BTreeMap<i32 /*LootItem.index*/, i32 /*player_id*/>,
                        pub stamped_at: Instant, pub open_after: Duration }
impl LootRights {
    pub fn may_take(&self, player_id: i32, item_index: i32, now: Instant) -> bool;
    pub fn may_see(&self, player_id: i32) -> bool; // eligible.contains
}
pub fn stamp_loot_rights(space_mgr: &mut SpaceManager, corpse: u32, set: &CreditSet, now: Instant);
```

Settings seed shape (O03b):

```sql
-- db/resources/Entities/Tables/encounter_ownership_settings.sql
CREATE TABLE resources.encounter_ownership_settings (
    id          smallint PRIMARY KEY CHECK (id = 1),
    expiry_secs real NOT NULL CHECK (expiry_secs > 0),
    range_m     real NOT NULL CHECK (range_m > 0)
);
-- db/resources/Entities/Tables/encounter_ownership_exception.sql
CREATE TABLE resources.encounter_ownership_exception (
    template_id integer PRIMARY KEY REFERENCES resources.entity_templates (template_id),
    mode        text NOT NULL CHECK (mode IN ('shared', 'scripted')),
    evidence    text NOT NULL
);
```

Match the `CREATE TABLE` style of the neighbouring `Entities/Tables/npc_melee_reach.sql` (schema prefix, comments, ownership grants if it has them).

## 7. Packets

## 7. Packets

### NM-O03a Encounter ownership state and policy

- `Host: windows`. Agent: packet-coder. Wave: O1. Branch `npc-combat-master/o03-packet`, worktree `nm-o03`. Depends: NM-B12 merged; the ledger edits of 2026-12-06 made. Status: Ready once the worktree exists.
- Commit subject: `feat(npc): encounter ownership state and policy (NM-O03a)`. Test type: unit. Docs row: none in this packet (O03h owns docs). Report: `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-o03\.claude\reports\npc-combat-master\NM-O03a-coder.md`.
- Rules: R1-R12 (§ 5.1).
- Contract: § 6 blocks "mod.rs (O03a)" and "policy.rs (O03a)".

**Files.**
- New `crates/cell-world/src/cell/ownership/mod.rs` (types, `Default` for `OwnershipSettings`, `mod policy; pub use policy::*; #[cfg(test)] mod tests;`) at most 150 lines.
- New `crates/cell-world/src/cell/ownership/policy.rs` at most 220 lines.
- New `crates/cell-world/src/cell/ownership/tests.rs` at most 300 lines.
- Edit `crates/cell-world/src/cell/mod.rs` (+1: `pub mod ownership;` after `pub mod org_creation;`).
- Edit `crates/cell-combat/src/cell/mod.rs:21` (add `ownership` to the `use cimmeria_cell_world::cell::{...}` list).

**Steps.**
1. Write the types and the four pure functions exactly as § 6. Use `Instant` passed in, never `Instant::now()` inside policy.
2. `xp_shares`: `n = owner.is_some() as u64 + members.len() as u64`; each recipient gets `base_xp / n`. An `n` of 0 returns an empty Vec, and so does a `base_xp` of 0. The order is the owner, then the members.
3. Tests (one per row; each doc comment names the item it pins):
   - `first_player_hit_taps` (D-NM36)
   - `second_player_hit_only_contributes` (D-NM36)
   - `npc_first_hit_takes_an_npc_hold` (item 15)
   - `player_hit_replaces_an_npc_hold` (item 15)
   - `npc_hit_never_replaces_a_player_hold` (item 15)
   - `second_npc_never_replaces_an_npc_hold` (item 15)
   - `holder_hit_refreshes_last_damage`
   - `squad_member_hit_refreshes_holder_damage` (items 1/9)
   - `player_hold_expires_after_expiry_without_damage_or_presence` (item 9, 30 s)
   - `presence_keeps_a_player_hold` (item 6)
   - `npc_hold_expires_after_expiry_without_its_damage`
   - `credit_set_is_none_for_an_npc_hold` (item 15)
   - `credit_set_orders_owner_members_contributors_without_duplicates` (items 3/4)
   - `shared_mode_moves_contributors_into_members` (D-NM37)
   - `xp_shares_split_floor_per_recipient` (item 4: base 100, owner + 2 members → 33 each)
   - `xp_shares_owner_absent_splits_among_members` (R-OA-3)

**Lane.** `cimmeria-cell-world` per R3 (filter `ownership::`), then `lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings` (the re-export compiles). No live-DB.

**Revert proof.**
- Make `on_damaging_hit_in_squad` return `Ignored` for the `Npc` + `Player` arm. `player_hit_replaces_an_npc_hold` must fail.
- Make `xp_shares` give `base_xp` to each recipient. `xp_shares_split_floor_per_recipient` must fail.

**Stop conditions.**
- The crate names differ from `cimmeria-cell-world` / `cimmeria-cell-combat`. Use the `[package] name` from each `Cargo.toml` and report it. Do not stop.
- `CellEntity::extensions` needs a trait bound the types lack (e.g. `Send + Sync + 'static`). Add the derive or bound only.

**Acceptance.** The 16 tests are green. No runtime caller exists yet (dead-code warnings: add `#[allow(dead_code)]` only on items O03c-g will call, with a `// used from NM-O03<x>` comment; prefer `pub` items, which do not warn).

### NM-O03b Ownership settings seed and loader

- `Host: windows`. Agent: packet-coder. Wave: O1. Same branch and worktree, after O03a. Commit subject: `feat(npc): encounter ownership settings seed and loader (NM-O03b)`. Test type: live-DB plus unit. Report: `...\nm-o03\.claude\reports\npc-combat-master\NM-O03b-coder.md`. Schema extended by NM-O06h with `loot_reservation_secs` (default 30).
- Rules: R1-R12.
- Contract: § 6 "Settings seed shape", `OwnershipSettings`, `OwnershipExceptions`, `ExceptionMode`.

**Files.**
- New `db/resources/Entities/Tables/encounter_ownership_settings.sql` and `db/resources/Entities/Tables/encounter_ownership_exception.sql`.
- New `db/resources/Entities/Seed/encounter_ownership_settings.sql`: exactly one row `(1, 30, 150)`, headed by a comment:

  ```
  -- OWNER DECISION D-NM63 item 9 (30 s, 2026-12-06); range 150 m = PLAYER_AOI_RADIUS (D-NM66, PROPOSAL); tunable
  ```

- New `db/resources/Entities/Seed/encounter_ownership_exception.sql`: no rows. Add a comment stating that the table ships empty and each row needs owner approval, an evidence citation and a test (D-NM37).
- Edit `db/database.sql`: four `\ir` lines next to the `npc_melee_reach` table and seed lines (tables with tables, seeds with seeds). The exception table references `entity_templates`, so its `\ir` comes after that table's.
- New `crates/cell-catalog/src/cell/spawner/encounter_ownership.rs`, at most 120 lines:
  - `pub async fn load_encounter_ownership_settings(pool: &PgPool) -> Result<OwnershipSettings, sqlx::Error>` (`SELECT expiry_secs, range_m FROM resources.encounter_ownership_settings WHERE id = 1`; a missing row returns `OwnershipSettings::default()` with a WARN per R7).
  - `pub async fn load_encounter_ownership_exceptions(pool: &PgPool) -> Result<OwnershipExceptions, sqlx::Error>`: a `scripted` row logs one WARN `event = "ownership_exception_scripted_unsupported"` and is still inserted (R-OA-8).
  - Register it in `crates/cell-catalog/src/cell/spawner/mod.rs` the way `npc_melee_reach` is registered (`mod` + `pub use`).
  - If cell-catalog cannot name cell-world types (check `crates/cell-catalog/Cargo.toml` for a `cimmeria-cell-world` dependency), return plain tuples `(f32, f32)` and `Vec<(i32, String)>` instead. The cell-side loader then builds the types. Say which in the report.
- New `crates/cell/src/cell/service/ownership_load.rs`, at most 40 lines. Copy the `aggro_presentation_load.rs` shape: on `Ok`, `space_mgr.resources.insert(settings)` and `space_mgr.resources.insert(exceptions)`; on `Err`, `failed_caches.push(cache_failed("encounter_ownership", e, "encounter ownership uses the 30 s / 150 m defaults"))`, and still insert the defaults.
- Edit `crates/cell/src/cell/service/mod.rs`: add `mod ownership_load;` next to `mod aggro_presentation_load;` (L25).
- Edit `crates/cell/src/cell/service/startup.rs`: exactly one line after L473, `super::ownership_load::load(pool, &mut space_mgr, &mut failed_caches).await;`.
- New live-DB test `crates/cell-catalog/src/cell/spawner/tests/live_db_encounter_ownership.rs`, modelled on `live_db_aggro_presentation.rs`, registered in that `tests/mod.rs`. It has three tests:
  - `live_db_ownership_settings_are_30_s_and_150_m`
  - `live_db_ownership_exception_table_ships_empty` (D-NM37: no row without owner approval)
  - `live_db_ownership_settings_has_exactly_one_row`

**Lane.**
- R3 on `cimmeria-cell-catalog` and `cimmeria-cell`.
- Live-DB: `pwsh tools/build-lane/live-db-test.ps1 live_db_encounter_ownership`, then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`. This confirms startup still loads and no other live-DB test breaks.

**Revert proof.**
- Change the seed row to `(1, 60, 150)`. `live_db_ownership_settings_are_30_s_and_150_m` must fail.
- Add a sample exception row. `live_db_ownership_exception_table_ships_empty` must fail.

**Stop conditions.**
- `db/database.sql` has no `npc_melee_reach` `\ir` lines to sit next to. Put the new lines with the other `Entities` lines and say where.
- `startup.rs` L473 is not the aggro-presentation load. Find `aggro_presentation_load::load` and add the line after it.

**Acceptance.** The cell starts with `OwnershipSettings` and `OwnershipExceptions` in `space_mgr.resources`, and the three live-DB tests are green.

### NM-O03c The tap

- `Host: windows`. Agent: packet-coder. Wave: O1. After O03b. Commit subject: `feat(npc): first damaging hit taps the encounter (NM-O03c)`. Test type: unit (cell-combat, SpaceManager fixtures). Report `...\NM-O03c-coder.md`. Parallel read-only pass: `combat-systems-advisor`.
- Rules: R1-R12. Budgets: `damage_apply/mod.rs` net ≤ +5, `pulse.rs` net ≤ +6.
- Contract: § 6 "mod.rs (O03c adds)".

**Files.**
- `crates/cell-world/src/cell/ownership/mod.rs`: add `pools` and `note_damaging_hit`.
  - `note_damaging_hit` reads `space_mgr.resources.get::<OwnershipSettings>()` (default if absent). It takes the target's `Option<EncounterOwnership>` out of `extensions` (`remove::<EncounterOwnership>()`), applies `on_damaging_hit_in_squad`, and puts it back.
  - `same_squad_as_holder` is `squads().squad_of(attacker_pid) == squads().squad_of(holder_pid)` with both `Some`. Use `cimmeria_cell_world::cell::squad::SquadResources`: `space_mgr.resources.squads()`.
  - It never taps when the target `is_player`, the target is dead, or `loss <= 0.0`.
  - Logging per R7:
    - `Tapped`: INFO `event = "encounter_tapped"`.
    - `Replaced`: INFO `event = "encounter_npc_hold_replaced"`.
    - `NpcHeld`: DEBUG `event = "encounter_npc_hold"`.
    - `Contributed` and `Ignored`: no row.
- `crates/cell-combat/src/cell/abilities/damage_apply/mod.rs`:
  - Next to L267 `combat::note_pre_damage_health(...)`, add `let pools_before = crate::cell::ownership::pools(space_mgr, target_eid);`.
  - After the god-mode block that ends at L322, before anything else, add:

  ```rust
  let after = crate::cell::ownership::pools(space_mgr, target_eid);
  let loss = (pools_before.0 - after.0).max(0) + (pools_before.1 - after.1).max(0);
  crate::cell::ownership::note_damaging_hit(space_mgr, target_eid, entity_id, loss as f32, std::time::Instant::now());
  ```

  This is +4 lines, or +3 if the `loss` sum is folded into the call. Borrow note: the `target` mutable borrow from L276 must have ended before the hook. If it has not, put the hook at the first point after L322 where `space_mgr` is free, still before the `resolve_death` call at L432, and say where.
- `crates/cell-combat/src/cell/effects/pulsing/pulse.rs`:
  - The DoT tick already reads `let (health_before, focus_before) = pools(space_mgr, target_id);` at L239.
  - After the tick's damage is applied, and before the death check that leads to `kill_npc_out_of_band` (L122-183), call `note_damaging_hit(space_mgr, target_id, invoker_id, loss, now)` with the same `loss` formula.
  - The invoker is the DoT's caster (item 13).
- New tests `crates/cell-combat/src/cell/abilities/damage_apply/ownership_tap_tests.rs`, at most 300 lines, registered with `#[cfg(test)] #[path = "ownership_tap_tests.rs"] mod ownership_tap_tests;` (counted in the +5). Build the world like `use_ability/tests/pet_kill_credit.rs` (copy its fixture setup; do not edit that file). Tests:
  - `a_player_hit_taps_the_npc`
  - `a_miss_does_not_tap` (item 11: a zero-damage hit)
  - `a_heal_does_not_tap` (item 12)
  - `a_god_mode_restored_hit_does_not_tap`
  - `a_pet_hit_taps_for_its_owner` (item 14)
  - `a_deployable_hit_taps_for_its_owner` (item 14: `DeployableState.owner` attacks as the owner entity)
  - `an_npc_hit_takes_an_npc_hold_and_a_player_hit_replaces_it` (item 15)
  - `a_second_player_does_not_steal` (D-NM36)
  - `a_dot_tick_taps_for_its_caster` (item 13, through the pulse path)
  - `a_player_target_is_never_tapped`
  - `the_tap_writes_no_threat` (R11: the threat list after a tap equals the list the hit alone produces; compare against the same hit with the hook reverted, i.e. assert the tap left `threat_list` unchanged between the hook call's before and after)
- If a fixture for a deployable or a DoT is too heavy for this packet's budget, drop that one test and add it to the report as a leftover for O03d. Do not write more than 300 lines.

**Lane.** R3 on `cimmeria-cell-world` and `cimmeria-cell-combat` (filter `ownership_tap`). Then the crate, then `lane.ps1 cargo nextest run -p cimmeria-cell-combat kill_credit` and `npc_only_kill`, to show the existing credit behaviour is unchanged (nothing reads ownership yet).

**Revert proof.** Remove the damage_apply hook call. `a_player_hit_taps_the_npc` must fail. Remove the pulse hook. `a_dot_tick_taps_for_its_caster` must fail.

**Stop conditions.**
- AoE or cone secondary damage does not pass through `apply_damage_to_target`. The L257-266 comment says it does; if the code disagrees, report `blocked` with the call path.
- `credit_recipient_quiet` is not reachable as `space_mgr.credit_recipient_quiet` from cell-world. Report the real path and use it.

**Acceptance.** All tests are green. `kill_credit` and `npc_only_kill` tests are unchanged and green. `damage_apply/mod.rs` is ≤ 685 lines.

### NM-O03d Release and expiry

- `Host: windows`. Agent: packet-coder. Wave: O1. After O03c. Commit subject: `feat(npc): encounter ownership release and expiry (NM-O03d)`. Test type: unit (cell-world sweep) plus unit (cell-combat leash) plus unit (cell respawn). Report `...\NM-O03d-coder.md`.
- Rules: R1-R12.
- Contract: § 6 "sweep.rs (O03d)". Ruling R-OA-6.

**Files.**
- New `crates/cell-world/src/cell/ownership/sweep.rs`, at most 200 lines: `ownership_sweep_tick`, `clear_ownership`.
  - Presence for a player hold: the owner entity (`space_mgr.player_entity_by_player_id(player_id)`) or any member of `squads().squad(squads().squad_of(owner_pid)?)` is in the NPC's space and within `range_m` (horizontal `distance_to`) of the NPC.
  - The owner's dead body counts as present (item 5).
  - A disconnected owner has no entity, so it is absent (item 7, same timeout).
  - An Npc hold is released when its holder entity is gone, is dead, or `is_expired`.
  - Release log: INFO `event = "encounter_released"`, `reason` = `expired` | `npc_holder_gone` | `leash` | `respawn`.
- New `crates/cell-world/src/cell/ownership/sweep_tests.rs`, at most 250 lines. Tests:
  - `an_owner_in_range_keeps_ownership_past_expiry` (item 6)
  - `an_owner_out_of_range_releases_after_expiry` (item 6)
  - `a_disconnected_owner_releases_after_the_same_expiry` (item 7)
  - `a_dead_owner_keeps_ownership_while_present` (item 5)
  - `a_squad_member_in_range_keeps_ownership` (item 1)
  - `a_member_who_left_the_squad_no_longer_keeps_it` (item 2)
  - `a_dead_npc_keeps_its_ownership` (credit and loot run after death)
  - `an_npc_hold_releases_when_its_holder_dies`
- `crates/cell/src/cell/service/message_loop.rs`, +1 line inside the 1 Hz block (L276-295, `aoi_tick_counter.is_multiple_of(10)`), after `npc_respawn_tick`:

  ```rust
  cimmeria_cell_world::cell::ownership::ownership_sweep_tick(&mut space_mgr, std::time::Instant::now());
  ```

  Use the same `space_mgr` binding the neighbours use.
- `crates/cell-combat/src/cell/service/npc_ai/leash/begin.rs`, after L222 `set_ai_state_on(npc, &world, AiState::Leashing, reason);`, add `crate::cell::ownership::clear_ownership(npc, "leash");` (item 8). Add test `leash_begin_clears_ownership` to the existing leash test module (find the `#[cfg(test)]` module `begin.rs` uses; `begin.rs:294` is a test).
- `crates/cell-combat/src/cell/service/npc_ai/target_update.rs` `forget_encounter_extensions` (L91): add `crate::cell::ownership::clear_ownership(npc, "respawn");` and add "encounter ownership" to the doc comment's list. Extend `crates/cell/src/cell/service/ticks/npc_respawn/tests/respawn_extensions.rs` with `respawn_clears_encounter_ownership`. That file's header says it fails without the call; keep that style.

**Lane.**
- R3 on `cimmeria-cell-world` (filter `ownership::`), `cimmeria-cell-combat` (filter `leash`), and `cimmeria-cell` (filter `respawn_extensions`).
- Then the three crates.
- Then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`, because the message loop changed.

**Revert proof.**
- Remove the leash line. `leash_begin_clears_ownership` must fail.
- Remove the respawn line. `respawn_clears_encounter_ownership` must fail.
- Make the sweep skip presence. `an_owner_in_range_keeps_ownership_past_expiry` must fail.

**Stop conditions.**
- `npc` at begin.rs L222 is not a `&mut CellEntity`. Clear through `space_mgr.get_entity_mut(npc_id)` at the same point and say so.
- The 1 Hz block is not at L276-295. Find `npc_respawn_tick` in `message_loop.rs` and put the line after it.

**Acceptance.** Ownership clears only at leash, respawn and the sweep. Death never clears it. Wave O1 is complete. Behaviour is unchanged for every payout, and the only new output is `npc.ownership` rows.

### NM-O03e Kill credit and XP through the owner

- `Host: windows`. Agent: packet-coder. Wave: O2. After wave O1's review ships (and, if O1 ships as its own PR, after it merges and `ops` rebases the branch). Commit subject: `feat(npc): kill XP and loot roll follow encounter ownership (NM-O03e)`. Test type: unit (cell-combat). Report `...\NM-O03e-coder.md`. Parallel read-only pass: `combat-systems-advisor`.
- Rules: R1-R12. Budgets: `death/mod.rs` net ≤ +2, `side_effects.rs` net ≤ +12.
- Contract: § 6 "owner_credit.rs (O03e)", `credit_set`, `xp_shares`. Rulings R-OA-3, R-OA-4, R-OA-5.

**Files.**
- New `crates/cell-combat/src/cell/abilities/death/owner_credit.rs`, at most 250 lines. Register it in `death/mod.rs` with `mod owner_credit;` (+1) and `pub(crate) use owner_credit::{kill_credit, KillCredit};` if O03f/O03g need it (+1, within the +2).
  - `kill_credit` gathers the `CreditFacts`:
    - `owner_in_space`: the owner entity exists in the corpse's space.
    - `members_in_range`: the owner's **current** squad members (items 1 and 2), each with an entity in the space within `range_m` of the corpse, as `(entity_id, player_id)`.
    - `contributors_in_range`: players from `contributors` with a live entity in range.
    - `mode`: `OwnershipExceptions` for the corpse's template id.
  - Then `credit_set`.
  - `pays_nobody` as in § 6.
  - `grant_owned_kill_xp(target_eid, attacker_id, set, base_xp, tx, space_mgr)` sends one `CellToBaseMsg::GrantXP { entity_id, xp_amount, gm_feedback_to: None }` per `xp_shares` entry.
    - The share of the recipient equal to `space_mgr.credit_recipient(attacker_id)` goes through the existing `kill_xp_payout(space_mgr, attacker_id, share)`. This keeps the pet `transfer_xp` scale and the overflow and zero rules for the killing blow's own player.
    - Every other share is sent as is.
    - Log INFO `event = "kill_xp_granted"` per recipient, with `owned = true`, `share_of = n`.
    - A send failure logs ERROR, as today.
    - An `Owned` set with no recipients (the owner is absent and no member is in range) logs INFO `event = "kill_xp_not_granted"`, `reason = "owner_absent"`.
- `death/mod.rs` L332: replace `npc_only_kill(space_mgr, attacker_id)` with `owner_credit::pays_nobody(space_mgr, target_eid, attacker_id)`, net 0. Under `NpcHeld`, `log_npc_only_kill` still writes its row; that is acceptable, since it names the killer.
- `death/side_effects.rs` `grant_kill_xp` (L95): after the training-dummy return and `let base_xp = kill_xp(target.level);`, branch on `owner_credit::kill_credit(space_mgr, target_eid)`:
  - `Legacy`: the existing body, unchanged.
  - `NpcHeld`: DEBUG `event = "kill_xp_not_granted"`, `reason = "npc_held"`, then return.
  - `Owned(set)`: `owner_credit::grant_owned_kill_xp(...)`, then return.
  - The pet `pet_kill_credited` row logic after L156 runs only on the Legacy path. The owned path logs `via_pet` on the killing blow's share instead. Keep the function under +12 by putting all owned logic in `owner_credit.rs`.
- New tests `crates/cell-combat/src/cell/abilities/death/owner_credit_tests.rs`, at most 300 lines, registered from `owner_credit.rs` (`#[cfg(test)] #[path = "owner_credit_tests.rs"] mod tests;`). Fixtures copied from `death/npc_only_kill_tests.rs`. Tests:
  - `an_owned_npc_killed_by_another_player_pays_the_owner` (D-NM36)
  - `an_owned_npc_killed_by_an_npc_pays_the_owner` (item 15 + D-NM69, decision 32 narrowed)
  - `an_npc_held_kill_pays_nobody_and_rolls_no_loot` (item 15)
  - `squad_members_in_range_split_the_xp` (item 4: base split floor)
  - `a_squad_member_out_of_range_gets_no_xp` (D-NM66)
  - `a_player_who_joined_the_squad_after_the_tap_shares` (item 1)
  - `a_player_who_left_the_squad_gets_nothing` (item 2)
  - `a_non_member_contributor_gets_no_xp` (item 3 is quest credit only)
  - `an_absent_owner_pays_the_members_in_range` (R-OA-3)
  - `a_pet_killing_blow_scales_only_its_owners_share` (item 14 + transfer_xp)
  - `a_kill_with_no_ownership_state_keeps_the_killing_blow_rule` (Legacy)
- Every existing test in `npc_only_kill_tests.rs` and the pet-credit tests must stay green unchanged. They kill through helpers that never tap, so they take the Legacy path. A test that fails is a stop condition, not a test to edit.

**Lane.**
- R3 on `cimmeria-cell-combat` (filter `owner_credit`), then the crate.
- Then `lane.ps1 cargo nextest run -p cimmeria-cell pet_kill_credit`.
- Then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`.

**Revert proof.**
- Make `kill_credit` always return `Legacy`. `an_owned_npc_killed_by_another_player_pays_the_owner` and `an_owned_npc_killed_by_an_npc_pays_the_owner` must fail.
- Make `xp_shares` unsplit. `squad_members_in_range_split_the_xp` must fail.

**Stop conditions.**
- An existing credit or pet test fails.
- `death/mod.rs` would exceed 688 lines.
- `kill_xp_payout` is not reachable from `owner_credit.rs`. It is `pub(super)` in `side_effects.rs`; `death::owner_credit` is a sibling under `death`, so `super::side_effects::kill_xp_payout` should resolve. If not, report.

**Acceptance.** XP follows the owner per items 1-5, 14 and 15. Loot rolls for owned kills, whoever lands the killing blow. NPC-held kills pay nothing. Legacy is unchanged.

### NM-O03f Quest credit through the owner

- `Host: windows`. Agent: packet-coder. Wave: O2. After O03e. Commit subject: `feat(npc): quest credit follows encounter ownership (NM-O03f)`. Test type: unit (cell-combat with `RecordingContentEvents`), plus a content-engine unit test. Report `...\NM-O03f-coder.md`. Parallel read-only pass: `mission-systems-advisor`.
- Rules: R1-R12. Budgets: `kill_credit.rs` (276) stays ≤ 330; `pulse.rs` net ≤ +6 (after O03c's +6); `event_dispatch/lifecycle/mod.rs` (491) stays ≤ 510.
- Contract: § 6 "content_events.rs (O03f)". Ruling R-OA-4.

**Files.**
- `crates/cell-world/src/cell/content_events.rs`: add the `entity_death_mission_only` trait method after `entity_death` (L45-52), with the doc in § 6.
- Implement it in all three impls:
  - `crates/cell-content/src/cell/content/engine_events.rs:30` (`EngineEvents`): call the new `fire_entity_death_mission_only`.
  - `crates/cell-world/src/test_fixtures/content_events.rs:23` (`NoContentEvents`): a no-op, like its `entity_death`.
  - `crates/cell-world/src/test_fixtures/content_events.rs:119` (`RecordingContentEvents`): record it as a distinct variant, e.g. `Recorded::EntityDeathMissionOnly { killer, player_id, tag }`, following the file's existing recording shape.
- `crates/cell-content/src/cell/content/event_dispatch/lifecycle/mod.rs`:
  - Refactor `fire_entity_death` (L189) into a private `fire_entity_death_with(.., mission_only: bool)`.
  - It uses `engine.resolve_event_filtered(&event, &ctx, Chain::is_mission_gated)` when `mission_only`, and `engine.resolve_event` otherwise.
  - Keep `pub async fn fire_entity_death(..)` as a one-line wrapper and add `pub async fn fire_entity_death_mission_only(..)`.
  - The `matched` INFO row gains `mission_only`.
- New `crates/cell-combat/src/cell/abilities/use_ability/kill_credit_owned.rs`, at most 150 lines:

  ```rust
  /// Quest credit for one dead NPC under ownership. Returns false for Legacy
  /// (the caller runs today's killing-blow code), true when handled.
  pub(crate) async fn owned_entity_death(dead_eid: u32, tag: &str, events: &dyn ContentEvents,
      tx: &mpsc::Sender<CellToBaseMsg>, space_mgr: &mut SpaceManager) -> bool;
  ```

  - `Legacy` returns false.
  - `NpcHeld` logs DEBUG `event = "entity_death_skipped"`, `reason = "npc_held"`, and returns true.
  - `Owned(set)`:
    - The owner gets `entity_death(owner_eid, owner_pid, tag)` (every chain).
    - Each member and each contributor gets `entity_death_mission_only(eid, pid, tag)`.
    - Return true.
- `crates/cell-combat/src/cell/abilities/use_ability/kill_credit.rs`: before using `credited_player`, try `owned_entity_death` for each dead NPC. This covers:
  - `credit_single_target` (the primary tag at L188-192 and the aoe loop at L194-201);
  - `credit_ground_deaths` (the loop at L246-275).

  When it returns true, skip that NPC's existing `entity_death`. The early return at L169-186 (`credited_player` is `None`) must move below the owned attempts. An NPC killing blow on a player-owned NPC still credits the owner (item 15), so the WARN `kill_credit_no_player` fires only for NPCs the owned path did not handle.
- `crates/cell-combat/src/cell/effects/pulsing/pulse.rs` L150-183: the same. Try `owned_entity_death(target_id, &tag, ..)` first. Today's `credited_player` / `npc_only_kill` code runs only when it returns false.
- New tests `crates/cell-combat/src/cell/abilities/use_ability/tests/owned_quest_credit.rs`, at most 250 lines, registered in that `tests/mod.rs`. Tests:
  - `the_owner_gets_entity_death_when_another_player_kills` (D-NM36)
  - `squad_members_get_mission_only_entity_death` (items 1/3)
  - `an_in_range_contributor_gets_mission_only_entity_death` (item 3, D-NM68)
  - `an_out_of_range_contributor_gets_nothing` (item 3)
  - `an_npc_held_kill_fires_no_entity_death` (item 15)
  - `a_dot_kill_of_an_owned_npc_credits_the_owner` (item 13)
  - `a_legacy_kill_still_credits_the_killer` (no ownership state)
- Add `fire_entity_death_mission_only_skips_world_chains` in the content-engine's or cell-content's existing `resolve_event_filtered` test module (search for `is_mission_gated` tests, e.g. `cover_replay` tests). One chain is gated on `StepStatus`, one is not, and only the gated one resolves.

**Lane.**
- R3 on `cimmeria-cell-world`, `cimmeria-cell-content` and `cimmeria-cell-combat` (filters `owned_quest_credit`, `mission_only`).
- Then the three crates.
- Then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell-content)'` and `-E 'package(cimmeria-cell)'`. Mission chain replays prove that a single-player kill is unchanged: with no squad, there are no members or contributors.

**Revert proof.**
- Make `owned_entity_death` return false at once. `the_owner_gets_entity_death_when_another_player_kills` must fail.
- Swap `resolve_event_filtered` for `resolve_event` in the mission-only path. `fire_entity_death_mission_only_skips_world_chains` must fail.

**Stop conditions.**
- `ContentEvents` has more implementors than the three listed (the compiler will say). Implement each the same way and list them.
- A live-DB mission replay test changes outcome. Report `blocked`; it means a solo kill took the owned path wrongly.

**Acceptance.** Quest credit per items 1-3 and 15. World chains fire once per kill, through the owner. Solo play is unchanged.

### NM-O03g Corpse loot rights

- `Host: windows`. Agent: packet-coder. Wave: O2. After O03f. Commit subject: `feat(npc): corpse loot rights follow encounter ownership (NM-O03g)`. Test type: unit (cell-world loot_lists, cell-interactions loot). Report `...\NM-O03g-coder.md`. Parallel read-only pass: `items-systems-advisor`.
- Rules: R1-R12. Budget: `interactions/loot/mod.rs` (440) net ≤ +30; `loot_lists.rs` (104) ≤ 160; `loot_drop.rs` (443) net ≤ +4.
- Contract: § 6 "loot_rights.rs (O03g)". Ruling R-OA-7.

**Files.**
- New `crates/cell-world/src/cell/ownership/loot_rights.rs`, at most 180 lines: `LootRights`, `may_take`, `may_see`, `stamp_loot_rights`.
  - Round Robin assigns the corpse's `loot` items in list order to `eligible` sorted ascending, cycling. Free For All assigns nothing.
  - The mode comes from the owner's squad, `squads().squad(id)?.loot()`. With no squad, the owner alone is eligible and nothing is assigned.
  - `open_after` = `OwnershipSettings.expiry`.
  - `may_take`: `eligible.contains(p)` and (no assignment for the index, or assigned to `p`, or `now >= stamped_at + open_after`).
- `crates/cell-combat/src/cell/abilities/loot_drop.rs` `generate_loot_on_death` (L29): at its end, when `kill_credit(space_mgr, target_eid)` is `Owned(set)`, call `stamp_loot_rights(space_mgr, target_eid, &set, Instant::now())`. That is +3 lines, using `super::death::kill_credit` re-exported in O03e.
- `crates/cell-world/src/cell/space_manager/loot_lists.rs`:
  - `loot_view` corpse branch: with `LootRights` on the corpse and a `looter_player_id` that `may_see` rejects, return an empty Vec. An eligible looter sees the items they `may_take` now. With no `LootRights`, the branch is unchanged.
  - Add `pub fn corpse_loot_remaining(&self, source: u32) -> bool` (the unfiltered corpse list is non-empty).
- `crates/cell-interactions/src/cell/interactions/loot/mod.rs` `handle_loot_item`:
  - Before the removal at L173, when the target has `LootRights` and `!may_take(player_id, index, now)`, refuse.
  - The refusal logs INFO `event = "loot_refused"`, `reason = "not_eligible" | "assigned_to_other"`, with both entities.
  - It sends one feedback line on the first press, using the `CHAN_FEEDBACK` pattern at `dispatch/interact.rs:292-299`: "That item belongs to another player." (PROPOSAL text, R10).
  - It then refreshes the window with `send_loot_display` and returns.
  - At L347 (the corpse `loot_empty` branch): clear the loot bit only when `!corpse_loot_remaining(target_eid)`. When this looter's view is empty but items remain for others, close this looter's window (`send_loot_display(.., 0, ..)`, `looting_entity = None`) and keep the bit.
- `crates/cell-interactions/src/cell/interactions/dispatch/interact.rs`, where a corpse loot interaction opens:
  - With `LootRights` and `!may_see(player_id)`, send the feedback line "This corpse's loot belongs to another player." (PROPOSAL) and do not open the window. That is ≤ +12 lines.
  - Every press gets visible feedback on the first press (project rule).
- New tests:
  - `crates/cell-world/src/cell/ownership/loot_rights_tests.rs` (≤ 200 lines):
    - `round_robin_assigns_items_in_turn`
    - `free_for_all_assigns_nothing`
    - `no_squad_means_owner_only`
    - `assigned_items_open_to_all_eligible_after_expiry`
    - `a_non_eligible_player_sees_nothing`
    - `no_rights_means_today_shared_list`
  - In the cell-interactions loot test module (find the existing `handle_loot_item` tests):
    - `a_non_eligible_looter_is_refused_with_feedback`
    - `an_eligible_looter_takes_an_item`
    - `the_loot_bit_stays_while_items_remain_for_others`

**Lane.**
- R3 on `cimmeria-cell-world`, `cimmeria-cell-combat` and `cimmeria-cell-interactions` (filter `loot`).
- Then the three crates.
- Then `pwsh tools/build-lane/live-db-test.ps1 -E 'package(cimmeria-cell)'`.

**Revert proof.**
- Remove the `handle_loot_item` rights check. `a_non_eligible_looter_is_refused_with_feedback` must fail.
- Restore the old `loot_empty` clear. `the_loot_bit_stays_while_items_remain_for_others` must fail.

**Stop conditions.**
- The corpse-open path in `interact.rs` is not where `looting_entity` is set. Find where `looting_entity = Some(..)` is set for a corpse and gate it there.
- Cash items (`loot_cash`) use a different path. Gate them identically and say where.

**Acceptance.** Loot follows ownership per R-OA-7. A refused press always says why. Legacy corpses are unchanged.

### NM-O03h Ownership docs

- `Host: windows`. Agent: documentation-writer. Wave: O2. After O03g. Commit subject: `docs(npc): encounter ownership is implemented (NM-O03h)`. Test type: none (docs) plus the roster unittest. Report `...\NM-O03h-coder.md`.
- Rules: R1, R8, R9, R10, R12. Docs rows from `docs/agents/doc-update-map.md`: gameplay (npc-ai, loot-system), architecture decisions, the campaign registry. List them in the report.

**Edits (all CRLF; npc-ai.md net 0).**
- `docs/gameplay/npc-ai.md`:
  - L240: replace "Credit stays with the killing blow ..." with "Credit follows encounter ownership: the first player's damaging hit owns the NPC, and the owner (and the owner's squad in range) is credited whoever lands the killing blow. An NPC that hits first only holds the encounter until a player hits; a kill under that hold pays nobody, like an NPC-only kill (#1009). OWNER DECISION D-NM63 (2026-12-06); TEST ONLY / NOT TESTED LIVE."
  - Tapping section L420-432: replace the body with the design's section 10 summary (rule, release, credit, XP, quest, loot; one line each). Change L430 "loot generation on death runs without any tap check" to "loot rights are frozen at death from the owner's credit set (NM-O03g)".
  - L719 row: "Loot on death | DONE | owner and squad loot rights (NM-O03g)".
  - L744 row: "Tapping (kill credit) | DONE (TEST ONLY / NOT TESTED LIVE) | NM-O03a..h; design/encounter-ownership.md".
  - Delete or merge lines elsewhere in the same file to keep net 0 (the Tapping section's old explanation is the natural place).
- `docs/gameplay/loot-system.md`:
  - § Eligible Player System (L131-142): replace "Group loot mode constants are defined but not wired up" with the R-OA-7 rule.
  - Future Work L246 and L248: remove the two items.
  - L262 table row: "implemented (NM-O03g), TEST ONLY / NOT TESTED LIVE".
- `docs/architecture/abilities-and-effects-decisions-23-33.md` § 32 (L366-377): append an **Amended 2026-12-06** paragraph:

  ```
  **Amended 2026-12-06 (OWNER DECISION D-NM63, NM-O03).** The killing-blow rule now applies only to an encounter no player owns. When a player's damaging hit owns the NPC first, the owner and the owner's squad in range are credited even when a friendly NPC lands the killing blow; an NPC that hit first holds the encounter only until a player hits, and a kill under that hold still pays nobody (#1009).
  ```

  Mark the L375 Consequences sentence "(superseded for owned encounters; see the amendment)".
- `crates/cell-combat/src/cell/abilities/death/npc_only_kill.rs` doc lines 14-15 are code; leave them. O03e's reviewer checks them. If they are stale after O03e, the O03e fix pass edits them, not this packet.
- `docs/analysis/npc-combat-master/registry/npc-completion.md`: the ownership column or row (search "ownership" or "tap"). Mark it "server: done (NM-O03, TEST ONLY); display: AD5-2". Then run `python -m unittest discover -s tools/npc-roster -p "test_*.py"` and `python -I tools/npc-roster/coverage_check.py --completion`.
- `docs/analysis/npc-combat-master/work-packets-ad4c.md` § NM-V06 L190: the Rows rewrite already applied in the 2026-12-06 ledger pass (check that it still reads as the cut intended).

**Acceptance.** No doc still says "no tap check" or "credit stays with the killing blow" without the amendment, and the roster checks are green.
