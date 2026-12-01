# NPC combat master: Wave B2c: NM-B07 gate spec (NM-B07a, NM-B07b)

> Gate spec for the reserved NM-B07 ([work-packets-b.md](work-packets-b.md#nm-b07-nid-cover-and-distance-fix-reserved)), architect, 2026-12-01. Inputs: [worknotes/nm-b06-nid-cover.md](worknotes/nm-b06-nid-cover.md) and the code on `origin/main` 77856b5d4. Contract and dispatch rules: [work-packets.md](work-packets.md). Ledger: [README.md](README.md). It replaces the reserved § NM-B07, which now points here (that file would pass the 700-line cap).

Ledger notes (2026-12-01):

- **Base.** `ops` cuts `npc-combat-master/b2c-integration` from `origin/main`, never from `npc-combat-master/b2-integration` (stale: B2 shipped in #2116 and main is ahead of it).
- **Branch names.** NM-B07a runs in the existing worktree `nm-b07` on the branch `ops` cut, `npc-combat-master/b07-npc-b07`; read that name wherever the section below says `npc-combat-master/b07-nid-cover-fix`.
- **OD-7.** The engagement floor `RANGED_ENGAGE_FLOOR_FRACTION = 0.5` is on the OD-7 reconstruction list for NM-G07 ([owner-decisions.md § OD-7](owner-decisions.md#od-7-reconstruction-proposals-nm-g07)); it is not an owner gate.

**Result: two sequential packets, no owner question.** The gate items are resolved below. The one RECONSTRUCTED value (the engagement floor) goes on the OD-7 reconstruction list for NM-G07; it is not an owner gate.

## Gate resolutions

### D. The live NID ability range: 30 m (resolved)

- Template 24 (`NID Guard`) has `ability_set_id` 3. That set holds only ability 559 (Auto Attack): `is_ranged`, `max_range` 0.
- `fight.rs` treats `max_range` 0 as `combat::NPC_ATTACK_RANGE` 30 m. Weapon item 21's `max_ranged_range` 30 agrees.
- The seek's threat limit is therefore 30 - `PICK_RANGE_MARGIN` 2 = **28 m**, the value NM-B06 assumed. `130000176/0` clears it at 12 m (27.77 m) and fails it at 18 m (32.16 m).
- Evidence: CURRENT CIMMERIA IMPLEMENTATION plus the seed rows. Status: Current Cimmeria runtime observed (source and seed read; NM-B06's live-DB pass ran with this range).

### C. The NID's preferred engagement range: RECONSTRUCTED, half the reach (resolved, no owner gate)

- **No seed field.** `entity_templates` has no ideal-range or engagement column (`db/resources/Entities/Tables/entity_templates.sql`). The template has `follow_*`, `aggro_radius` and `leash_distance`, none of which means this.
- **No constant.** The server has no engagement-range constant.
- **The only legacy trace** is `SGWMob.def`: `minIdealRange` (INT32, CELL_PRIVATE, default 0) and `maxIdealRange` (default 35). Evidence: EARLIEST LEGACY DATA. These are defaults only; no per-mob value exists anywhere in the repo.
- **Not to be confused with D-NY3's "hold the ranged band" (NY-26).** That band is ability selection: an NPC does not close to melee while its ranged ability cools. It sets no distance floor.
- **Decision.** The engagement band of a ranged-only cover user is [`attack_range` x `RANGED_ENGAGE_FLOOR_FRACTION`, `attack_range` - `PICK_RANGE_MARGIN`]. The fraction is 0.5, so the NID's band is **[15, 28] m**. Evidence: RECONSTRUCTED. Status: Reconstructed.
- **Rejected:**
  - (a) A per-template seed column. That is a schema change, it has no source values, and it needs an owner call.
  - (b) `maxIdealRange` 35 as the floor or the band. It is above the NID's 30 m reach.
  - (c) An absolute floor in metres. It would not scale with shorter-reach abilities (a 15 m grenade).
- **Calibration.** The fraction sits at the top of a ~10 m cap's typical walk. At 8 and 12 m the NID is inside it and picks the rear node. At 18 m it is outside, and the behaviour is unchanged.

### Cap vs engagement band: both, scoped to ranged-only NPCs that are too close (resolved)

NM-B06 finding 2 shows that the 10 m in-range walk cap (`IN_RANGE_MAX_MOVE`) is a hard filter. A score term alone can never reach `130000176/0` (21.49 m away). Options considered:

| Option | Effect | Verdict |
|---|---|---|
| Seed-only (add a node) | Nothing is missing: `130000176/0` is seeded and scored (NM-B06 seed check). | Ruled out |
| Raise or remove the cap for every in-range NPC | Every rifleman with a shot walks up to 30 m to a better slot. That breaks cover-system decision 2 ("short walk") and churns all cover tests. | Rejected |
| Band score term only | Cannot reach a node the cap filtered out. | Rejected |
| **Band pass with fallback** | Applies only when the NPC is in range, ranged-only, and closer to its target than the band floor. It runs one pick with the floor and the full 30 m walk. If that pass finds nothing, today's pick runs unchanged (10 m cap, no floor). | **Chosen** |

- **The hold rule is unchanged.** Step 1 keeps a held slot until it is flanked or out of range ("never hops", cover-system decision 2).
- **Known limitation.** An NID already holding a near slot when the player walks up to it keeps that slot. A "release when too close" rule would be a follow-up packet if NM-V02 shows it matters. The worknote's "kept while in band and in line of sight" hold rule is therefore deferred, not built.
- **The band never applies to mixed or melee NPCs.** `melee_only` NPCs skip cover entirely. Mixed NPCs have `ranged_only` false.

### The fight.rs cover-walk launch drop: replaced by the D-NM7 gate (resolved; owner rule already decided)

- **Today.** `fight.rs:240-244` returns on `CoverRoute::ToSlot`, so a walking cover user never fires (NY-54j pins).
- **D-NM7 (owner, 2026-11-29).** A ranged NPC may fire while repositioning ONLY when it faces the target, with line of sight.
- **Change.** A walking NPC continues past the cover step only if it is ranged-only, in range, has line of sight, has a chosen ability, and its current yaw is within `NPC_AIM_TOLERANCE_RAD` (15 degrees, RECONSTRUCTED, NM-A10) of the bearing to the target. Otherwise it returns as today. When it fires:
  - it does not stop, turn or step back;
  - it skips the NM-A10 turn-and-wait gate, because turning would fight the movement tick's yaw;
  - it logs the new outcome `attack_while_walking`.
- **Why "ranged-only".** D-NM7 says "ranged NPCs". Mixed NPCs keep today's no-fire walk (Known limitation).
- **Why no turning.** D-NM7 says facing away means no shot, so the NPC does not turn to make a shot. The walking yaw comes from the movement tick (path heading). In practice an NPC walking toward its target can fire, and one walking away cannot.
- **Known limitation: the NM-A10b one-tick "facing sent" hold is not applied while walking.** The movement tick has already sent the walking yaw on the AoI tick before the AI tick, so the witnesses' view is at most one tick stale.

## Packet sizing, waves and shipping

- **Two packets.** One packet would touch 11 files across 3 crates plus 3 docs, with a live-DB lane, and would go over ~40k working tokens. They are sequential because both edit `fight.rs`, `cover_cadence.rs`, `cover-system.md` and `npc-ai.md`.
- **The B2c integration branch is not cut yet** (README waves table). `origin/npc-combat-master/b2-integration` is stale: B2 shipped in #2116, and `origin/main` is ahead of it (main has `facing_gate.rs`; b2-integration does not). Do NOT base on b2-integration.
- **`ops` steps, in order:**
  1. Cut `npc-combat-master/b2c-integration` at current `origin/main`.
  2. Reuse the existing worktree `nm-b07` (branch `npc-combat-master/b07-nid-cover-fix`, at origin/main 77856b5d4, an ancestor) for **NM-B07a**. Its DB is `sgw_nm_b07`.
  3. After NM-B07a passes its review loop and is merged into b2c-integration (`merge-noff.ps1`), cut **NM-B07b**'s branch `npc-combat-master/b07b-fire-while-walking` at the b2c-integration head ("branch at SHA"), in worktree `nm-b07b`.
- **Merge order into `npc-combat-master/b2c-integration`:** NM-B07a, then NM-B07b, then NM-B04 (when OD-4 clears), then NM-B12. B04 and B07a/b share only `docs/gameplay/npc-ai.md`, in different sections, so the README order "B04, B07, then B12" can flip to B07 first.
- **Wave B2c ships as one PR** from b2c-integration (D-NM18), after the wave review. The orchestrator updates the README wave row.
- **Rolling into NM-V02.** NM-V02 checks this in the lab. Until then everything here is TEST ONLY / NOT TESTED LIVE.
---

### NM-B07a Ranged cover users keep their distance: engagement-band cover pick

- `Host: windows`. Agent: packet-coder. Wave: B2c. Status: Ready (after `ops` cuts `npc-combat-master/b2c-integration`). Depends: NM-B06 merged (met); D-NM7 decided (met).
- Branch `npc-combat-master/b07-nid-cover-fix`, worktree `nm-b07` (exists, `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07`), test DB `sgw_nm_b07`, integration branch `npc-combat-master/b2c-integration`.
- Commit subject: `fix(npc-ai): ranged cover users keep their distance (NM-B07a)`.
- Test type: unit (`cimmeria-cell-cover`) + live-DB (`cimmeria-cell`; the NM-B06 pins become assertions). Findings: NF-14. Docs rows: Gameplay: `docs/gameplay/npc-ai.md` cover section; Architecture: `docs/architecture/cover-system.md` (decision 2, telemetry, consequences).

**Goal.** A ranged-only cover user whose target is closer than its engagement floor (half its attack range) picks cover inside its engagement band [`attack_range` x 0.5, `attack_range` - 2], walking up to 30 m. At 8 m and 12 m the NID Guard (spawn 14300) picks the rear node `130000176/0` instead of the near node `130000145/1`. At 18 m it keeps `130000145/1`. Every other NPC and every other distance picks exactly as today.

**Contract (fixed; build exactly this).**

- `scoring.rs` `ScoringContext` gains `pub min_threat_dist: f32`, which is `0.0` in `new`, plus the builder:
  ```rust
  /// Also reject candidates nearer than `min_threat_dist` to the threat
  /// (NM-B07a: a ranged NPC's engagement floor).
  pub fn with_floor(mut self, min_threat_dist: f32) -> Self {
      self.min_threat_dist = min_threat_dist;
      self
  }
  ```
- `pick_best_filtered`'s hard filter gains one clause, counted in `trace.out_of_reach` like the others: `|| threat_dist < ctx.min_threat_dist`.
- `ai_integration.rs`:
  - `CoverQuery` gains `pub ranged_only: bool` (doc: "Every known ability is ranged; enables the engagement-band pass (NM-B07a).").
  - `CoverTrace` gains `pub engage_band: bool` (doc: "The pick came from the engagement-band pass."). It defaults to false through `#[derive(Default)]`.
  - New constant, re-exported from `mod.rs` beside `IN_RANGE_MAX_MOVE`:
    ```rust
    /// The engagement floor as a fraction of the attack range (NM-B07a). A
    /// ranged-only NPC closer to its target than `attack_range` x this
    /// fraction looks for cover in its band, walking up to
    /// `MAX_COVER_DISTANCE`. RECONSTRUCTED: no seed field or client value
    /// gives a per-mob engagement range (SGWMob.def `minIdealRange` and
    /// `maxIdealRange` are defaults only, 0 and 35).
    pub const RANGED_ENGAGE_FLOOR_FRACTION: f32 = 0.5;
    ```

**Files.**

- `crates/cell-cover/src/cell/cover/scoring.rs` (`ScoringContext`, `new`, `with_floor`, `pick_best_filtered` filter).
- `crates/cell-cover/src/cell/cover/ai_integration.rs` (`CoverTrace`, `CoverQuery`, the constant, step 3 of `maintain_cover_for_npc_checked`).
- `crates/cell-cover/src/cell/cover/mod.rs` (the re-export line with `IN_RANGE_MAX_MOVE, PICK_RANGE_MARGIN, SEEK_RETRY`).
- `crates/cell-cover/src/cell/cover/ai_integration_tests.rs` (the `q` helper literal and the new tests).
- `crates/cell-combat/src/cell/service/npc_ai/fight_cover.rs` (`CoverStep`, its destructure, the `CoverQuery` literal, the `move_to_cover` log row).
- `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: **only** the `CoverStep` literal, adding `ranged_only,` after `melee_only,` (line 230). `ranged_only` is already bound at line 218.
- `crates/cell-combat/src/cell/service/npc_ai/detector_tests/cover_cadence.rs`: **only** the `CoverQuery` literal at line 188 (add `ranged_only: false,`).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/reference/nid_cover_selection_investigation.rs`.
- `docs/gameplay/npc-ai.md` (the "Seeking cover" bullet, line 666).
- `docs/architecture/cover-system.md` (decision 2, line 37; telemetry row, line 168; consequences, line 184).

**Steps.**

1. **`scoring.rs`.** Add the field, the default and `with_floor` exactly as in the contract. Add the filter clause. Update the doc comment above the filter ("...and a slot nearer the threat than the engagement floor (NM-B07a)").

2. **`ai_integration.rs`.**
   - Add the field to `CoverQuery`, the field to `CoverTrace`, and the constant.
   - The `no_cover` closure's `CoverTrace { no_cover: Some(reason), pick }` becomes `CoverTrace { no_cover: Some(reason), pick, engage_band: false }`.
   - Replace lines 397-414 (the `max_move`, `cooling`, `ctx` and `pick` bindings) with this shape:
     ```rust
     let cooling = reservations_guard.cooling_slot(npc_id, q.now);
     let threat_limit = (q.attack_range - PICK_RANGE_MARGIN).max(0.0);
     let floor = q.attack_range * RANGED_ENGAGE_FLOOR_FRACTION;
     let base = ScoringContext::new(q.npc_pos, q.threat_pos).excluding(cooling);
     let run = |ctx: &ScoringContext| {
         pick_best_filtered(&cover.index, world_id, &reservations_guard, ctx, weights, &ally_slots, has_shot)
     };
     // NM-B07a: a ranged-only NPC nearer its target than its engagement
     // floor first looks for cover in its band, with the full walk. When the
     // band has nothing, the normal pick runs unchanged.
     let too_close = q.in_range && q.ranged_only && q.npc_pos.distance_to(&q.threat_pos) < floor;
     let band = too_close
         .then(|| run(&base.with_limits(threat_limit, super::MAX_COVER_DISTANCE).with_floor(floor)))
         .filter(|p| p.best.is_some());
     let engage_band = band.is_some();
     let pick = match band {
         Some(p) => p,
         None => {
             let max_move = if q.in_range { IN_RANGE_MAX_MOVE } else { super::MAX_COVER_DISTANCE };
             run(&base.with_limits(threat_limit, max_move))
         }
     };
     ```
     If the borrow checker rejects the closure over `reservations_guard` (a later `defer_seek` needs `&mut`), call `pick_best_filtered` twice inline instead of using `run`. The behaviour must be identical.
   - The final `CoverTrace { no_cover: None, pick: Some(pick) }` gains `engage_band`.
   - Keep the file under 500 lines (today 450). Trim the new comment rather than cross 500.

3. **`mod.rs`.** Add `RANGED_ENGAGE_FLOOR_FRACTION` to the `ai_integration` re-export.

4. **`fight_cover.rs`.**
   - Add `pub ranged_only: bool` to `CoverStep` (doc: "Every known ability is ranged: the cover pick keeps its engagement band (NM-B07a).").
   - Add `ranged_only` to the destructure and to the `CoverQuery` literal (`ranged_only,`).
   - In the `move_to_cover` `tracing::info!` row, add `engage_band = trace.engage_band,` after `in_range,`.

5. **`fight.rs` line 230.** Add `ranged_only,` after `melee_only,`. No other line.

6. **`cover_cadence.rs` line 188.** Add `ranged_only: false,` to the `CoverQuery` literal. No other line.

7. **`ai_integration_tests.rs`.**
   - Add `ranged_only: false,` to the `q` helper's literal (line 34).
   - Append the four tests below (about 70 lines; the file stays under 500). Geometry: NPC at the origin, attack range 30, so the floor is 15 and the band is [15, 28]. Near node `n(1, 0, 5.0, 0.0, 0.0)` (5 u walk). Far node `n(2, 0, -12.0, 0.0, 0.0)` (12 u walk, behind the NPC). Orient 0 faces +X, so both defend against a threat at +X.
     - `ranged_npc_too_close_takes_cover_in_its_band`: both nodes, threat (8,0,0), `CoverQuery { ranged_only: true, ..q(1, Vector3::zero(), Vector3::new(8.0, 0.0, 0.0)) }` through `maintain_cover_for_npc_traced`. Expect `MoveToCover` at slot (2,0) and `trace.engage_band == true`.
     - `mixed_npc_too_close_keeps_the_short_walk`: same, `ranged_only: false`. Expect slot (1,0) and `engage_band == false`. The far node's 12 u walk is over the 10 u cap.
     - `ranged_npc_outside_its_floor_picks_as_before`: both nodes, threat (15.5,0,0), `ranged_only: true`. Expect slot (1,0) and `engage_band == false`.
     - `band_with_no_candidate_falls_back_to_the_normal_pick`: near node only, threat (8,0,0), `ranged_only: true`. Expect slot (1,0) and `engage_band == false`. The near node is 3 u from the threat, under the floor, so the band pass finds nothing.

8. **`nid_cover_selection_investigation.rs`** (the NM-B06 pins become NM-B07a assertions).
   - **Module doc.** Add one paragraph: since NM-B07a, a ranged-only NPC nearer its target than half its reach looks for cover in its engagement band with the full walk (`RANGED_ENGAGE_FLOOR_FRACTION`, RECONSTRUCTED). At 8 and 12 m the NID's pick is `TABLE_PICK`; at 18 m it is outside its floor and keeps `NEAR_NODE`. Remove the words "change no runtime code" for the live test; the file stays TEST ONLY / NOT TESTED LIVE.
   - **Imports.** Add `RANGED_ENGAGE_FLOOR_FRACTION` to the `use crate::cell::cover::{...}` list.
   - **New const and helper:**
     - `const ENGAGE_FLOOR: f32 = SEEK_ATTACK_RANGE * RANGED_ENGAGE_FLOOR_FRACTION;`
     - `fn expected_pick(d: f32) -> (i32, i32) { if d < ENGAGE_FLOOR { TABLE_PICK } else { NEAR_NODE } }`, with a doc line.
   - **New `pick_band(cover, npc, threat) -> PickTrace`.** Same as `pick_seek`, but with `.with_limits(SEEK_ATTACK_RANGE - PICK_RANGE_MARGIN, MAX_COVER_DISTANCE).with_floor(ENGAGE_FLOOR)`.
   - **`investigation_nid_cover_scores`** (no DB):
     - Keep the table and unlimited asserts.
     - Print the band pick.
     - Where `d < ENGAGE_FLOOR`, assert the band pick is `Some(TABLE_PICK)`. Otherwise keep the seek assert (`NEAR_NODE`).
     - Update its doc comment.
   - **Rename `live_db_investigation_nid_cover_choice` to `live_db_nid_cover_keeps_its_distance`.** Keep the setup and the `eprintln!`. Asserts per distance:
     - `slots[0] == None` (pass 1 holds nothing, unchanged).
     - `slots[PASSES - 1] == Some(CoverSlotKey::new(expected_pick(d).0, expected_pick(d).1))`.
     - **No hop:** every `Some` in `slots` equals that same key: `assert!(slots.iter().flatten().all(|s| *s == want), ...)`.
     - Update its doc comment.
   - **Stop rule.** This test runs the real `has_shot` and reservation, which `pick_band` does not model. If the live test does not hold at 8 or 12 m, do NOT tune the fraction, weights or nodes. Instead:
     - rerun once with `--no-capture`;
     - report per-pass slots and the `no_cover`/`move_to_cover` rows (`no_shot`, `out_of_reach`) for the band pass;
     - return `blocked`.

9. **Docs (CRLF, rule 9).**
   - `docs/gameplay/npc-ai.md` line 666 ("Seeking cover"). After "With a shot it walks at most 10 u", insert: "; a ranged-only NPC closer to its target than half its attack range instead looks for a slot in its engagement band (at least half its range from the target, still within range less 2 u), walking up to 30 u, and falls back to the short walk when the band has none (NM-B07a; the half-range floor is RECONSTRUCTED)". Keep the rest of the bullet.
   - `docs/architecture/cover-system.md`:
     - **Line 37.** Append a sub-bullet: "Exception (NM-B07a): a ranged-only NPC nearer its target than `RANGED_ENGAGE_FLOOR_FRACTION` (0.5) of its attack range first picks within its engagement band, [0.5 x range, range - 2 u] from the target, with the full `MAX_COVER_DISTANCE` walk. If the band has no candidate, the short-walk pick runs. The floor is RECONSTRUCTED (no seed or client value; `SGWMob.def` ideal ranges are defaults only). It is not D-NY3's ranged band, which is ability selection."
     - **Line 39.** Append: "An NPC already holding a slot keeps it even if the target walks inside its engagement floor (Known limitation, NM-B07a)."
     - **Telemetry row 168.** Change it to "carries `in_range`, `arrived`, `engage_band`".
     - **Line 184.** Append: "; a ranged-only guard whose target is inside half its range walks up to 30 u to cover in its band."
   - Label every new doc sentence TEST ONLY / NOT TESTED LIVE in the commit body, not in the doc text.

**Test.** Unit tests (`cimmeria-cell-cover`) plus live-DB (`cimmeria-cell`).

- Revert proof 1: remove the band pass (use only the `None =>` arm's pick). `ranged_npc_too_close_takes_cover_in_its_band` then picks (1,0) and fails. The no-DB `investigation_nid_cover_scores` passes either way, because it models the pick, not the runtime.
- Revert proof 2: drop the `threat_dist < ctx.min_threat_dist` clause. `band_with_no_candidate_falls_back_to_the_normal_pick` still passes, but `ranged_npc_too_close_takes_cover_in_its_band` picks the higher-scoring near node, so it fails. Confirm and name which test fails.
- Run proof 1 for the live test too, if the lane time allows: the 8 m assertion expects `TABLE_PICK` and today holds `NEAR_NODE`. Name the failing tests in the report.

**Lane, in order** (from `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07`, foreground):

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-cover -p cimmeria-cell-combat -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-cover --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`
4. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
5. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-cover cover`
6. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat cover`
7. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell cover`
8. `pwsh tools/build-lane/live-db-test.ps1 nid_cover --no-capture`. It reloads `sgw_nm_b07`. Check that the summary shows the two `nid_cover` tests ran, not skipped.

An existing test that fails outside the files listed means `blocked`, naming the test. Do not edit it.

**Acceptance.**

- The NID picks and holds the rear node `130000176/0` when the player is 8 m or 12 m away (closer than its 15 m engagement floor). At 18 m it holds `130000145/1` as before. It never hops between them (live-DB assertion).
- Mixed and melee NPCs, out-of-range seeks, and in-range NPCs outside their floor pick exactly as before. Every existing cover test passes unedited, apart from the three literal-field additions.
- No change to damage, cooldowns, abilities or AI cadence. `fight.rs` changes by one line.
- The `move_to_cover` row carries `engage_band`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07;`. First step: `git merge --ff-only npc-combat-master/b2c-integration`. If it is not a fast-forward, or the branch does not exist, return `blocked`. Do not base on `npc-combat-master/b2-integration` (stale).
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`; live-DB through `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `fight.rs` (626 lines) takes only the one named line; `cover_cadence.rs` takes only the named literal.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level, difficulty or AI-cadence change. No tuning of cover weights, `IN_RANGE_MAX_MOVE`, `PICK_RANGE_MARGIN` or the new fraction to make a test pass. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. This packet changes no seed. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_b07`) from the seeds.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with an absolute path; then `git ls-files --eol <file>` must show `w/crlf`. Never touch:
   - `docs/gap-analysis*`, `docs/project-status.md` or `docs/guides/unified-uat.md`;
   - another campaign's ledger, or this campaign's README, work-packets or RESUME;
   - the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`;
   - a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. `ai_integration.rs` and `ai_integration_tests.rs` must stay under 500. If a test file would cross 500, move the new tests to a new `ai_integration_band_tests.rs` registered as `#[cfg(test)] mod ai_integration_band_tests;` in `mod.rs` (that file and that line are then allowed).
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). The 0.5 floor is RECONSTRUCTED. Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07\.claude\reports\npc-combat-master\NM-B07a-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B07a <done|blocked|failed> <commit-sha|-> <report-path>`.

---

### NM-B07b Ranged NPCs fire while walking to cover, only when facing the target (D-NM7)

- `Host: windows`. Agent: packet-coder. Wave: B2c. Status: BlockedDependency. Depends: NM-B07a merged into `npc-combat-master/b2c-integration`; D-NM7 decided (met).
- Branch `npc-combat-master/b07b-fire-while-walking`, worktree `nm-b07b`. `ops` cuts the branch at the b2c-integration head after NM-B07a merges ("branch at SHA"), then runs `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b07b-fire-while-walking nm-b07b`. Integration branch `npc-combat-master/b2c-integration`.
- Commit subject: `feat(npc-ai): ranged NPCs fire while walking to cover when facing the target (NM-B07b)`.
- Test type: unit (`cimmeria-cell-combat`: the `facing_gate` unit test plus the AI-tick fixture tests in `detector_tests/cover_cadence.rs`). Findings: NF-14. Docs rows: Architecture: `docs/architecture/cover-system.md` telemetry; Observability: `docs/architecture/observability-target-catalog.md` outcome rows; Gameplay: `docs/gameplay/npc-ai.md` cover section.

**Goal.** D-NM7 (owner, 2026-11-29): a ranged NPC walking to its cover slot fires when it faces its target with line of sight, and keeps walking. Facing away means no shot. Today `fight.rs:240-244` returns on every walking tick (NY-54j), so the walk costs a dropped launch per AI tick.

**Contract (fixed).**

- `facing_gate.rs` gains `pub(super) fn faces_target(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> bool`. It is true when the NPC's current yaw is within `NPC_AIM_TOLERANCE_RAD` of the bearing to the target. It is false when either entity is missing, `target_id == npc_id`, or the target is coincident in XZ. It never turns the NPC, never sets a retry and logs nothing.
- A new outcome, `attack_while_walking` (debug row, same fields as `attack_in_place`).

**Files.**

- `crates/cell-combat/src/cell/service/npc_ai/facing_gate.rs` (`aim_error` refactor, `faces_target`, one unit test).
- `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: **only** the lines named in step 2. The numbers are origin/main's; NM-B07a adds one line at 230, so every later line is +1 on your base. Locate each edit by its text.
- `crates/cell-combat/src/cell/service/npc_ai/detector_tests/cover_cadence.rs`.
- `docs/architecture/cover-system.md` (telemetry rows 169 and 172, plus one new row).
- `docs/architecture/observability-target-catalog.md` (rows 645 and 669, plus one new row).
- `docs/gameplay/npc-ai.md` ("Seeking cover" / "In cover" bullets, lines 666-667).

**Steps.**

1. **`facing_gate.rs`.**
   - Extract the bearing block of `defer_until_facing` (lines 61-75) into a private helper. The behaviour of `defer_until_facing` must stay identical:
     ```rust
     /// The bearing to `target_id` and the NPC's signed yaw error to it, or
     /// `None` when either entity is missing or the target is coincident in XZ.
     fn aim_error(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> Option<(f32, f32)> {
         let (npc, target) = space_mgr.get_entity(npc_id).zip(space_mgr.get_entity(target_id))?;
         let (dx, dz) = (target.position.x - npc.position.x, target.position.z - npc.position.z);
         if dx * dx + dz * dz < f32::EPSILON {
             return None;
         }
         let bearing = dx.atan2(dz);
         Some((bearing, yaw_error(npc.direction.y, bearing)))
     }
     ```
   - In `defer_until_facing`: `let Some((bearing, error)) = aim_error(space_mgr, npc_id, target_id) else { return false; };`.
   - Add:
     ```rust
     /// D-NM7: a ranged NPC walking to cover may shoot only when it already
     /// faces its target. True when its yaw is within NPC_AIM_TOLERANCE_RAD of
     /// the bearing; never turns it and never defers.
     pub(super) fn faces_target(space_mgr: &SpaceManager, npc_id: u32, target_id: u32) -> bool {
         target_id != npc_id
             && aim_error(space_mgr, npc_id, target_id).is_some_and(|(_, e)| e.abs() <= NPC_AIM_TOLERANCE_RAD)
     }
     ```
   - Unit test `faces_target_reads_yaw_and_never_turns`:
     - `world(0.0, [0.0, 0.0, 10.0])` gives true;
     - `world(0.0, [10.0, 0.0, 0.0])` gives false, and afterwards the NPC has no `FacingGoal`, `ai_retry_at == None`, and it is not in `pending_ai_retries`;
     - `world(0.0, [0.0, 0.0, 0.0])` (coincident) gives false.
   - The file stays under 330 lines.

2. **`fight.rs`.** Each edit is located by its text; today's line numbers are on origin/main.
   - **(a) Lines 240-244.** Replace the `let in_cover = match route { ... };` block with:
     ```rust
     // D-NM7: walking to its slot, a ranged NPC fires only facing its target.
     let walking = route == super::fight_cover::CoverRoute::ToSlot;
     let in_cover = route == super::fight_cover::CoverRoute::InSlot;
     ```
     `CoverRoute` already derives `PartialEq`.
   - **(b) Immediately after line 256** (`let has_los = ...;`), insert:
     ```rust
     if walking && !(ranged_only && in_range && has_los && chosen_ability.is_some()
         && super::facing_gate::faces_target(space_mgr, npc_id, target_id))
     {
         return;
     }
     ```
   - **(c) Line 375.** `if !is_stationary && !in_cover {` becomes `if !is_stationary && !in_cover && !walking {`.
   - **(d) Lines 413-414.** Wrap the stop and the face in `if !walking { ... }`. A walking NPC keeps its route and the movement tick's yaw. Leave the `leash.clear_chase()` block as is.
   - **(e) Line 442.** `if super::facing_gate::defers_now(...)` becomes `if !walking && super::facing_gate::defers_now(...)`.
   - **(f) Lines 446-450.** Before `super::note_outcome("attack_in_place");` add `let outcome = if walking { "attack_while_walking" } else { "attack_in_place" };`. Use `super::note_outcome(outcome);` and `decision_outcome = outcome,` in the debug row.
   - Net growth at most +10 lines (today 626, hard cap 700). No other line in the file changes.
   - Comments go only where the snippets show them. Update the comment at lines 237-239 to mention that a walking NPC fires only when facing (one line).

3. **`cover_cadence.rs`.**
   - **Module doc.** Replace the first two pins with: "a cover pick installs its route in the same AI tick; an NPC walking to its slot fires only when it faces its target with line of sight (D-NM7, NM-B07b), and otherwise launches nothing". Note that the first two tests now pin the facing-away case.
   - **Test 1** (`investigation_a_cover_pick_installs_the_route_and_drops_the_launch`). Rename it to `a_cover_pick_facing_away_installs_the_route_and_drops_the_launch`. Before `ai_tick`, set `mgr.get_entity_mut(NPC).unwrap().direction = Vector3::new(0.0, -std::f32::consts::FRAC_PI_2, 0.0);` (facing -X, away from the player at +X). Keep its asserts. Update its doc ("D-NM7 facing-away pin").
   - **Test 2** (`investigation_a_walking_npc_launches_nothing_on_later_ai_ticks`). Rename it to `a_walking_npc_facing_away_launches_nothing`. Set the same yaw together with the position (3,0,0). Keep its asserts and add `assert_eq!(outcomes(&logs, "attack_while_walking"), 0, ...)`.
   - **New test `a_walking_npc_facing_its_target_fires_559_and_keeps_walking`:**
     - `fight()`; `ai_tick`;
     - set position (3,0,0);
     - `crate::test_fixtures::aim_npc_at(&mut mgr, NPC, crate::test_fixtures::npc_detectors::PLAYER)`;
     - `LogCapture::install()`; `ai_tick`.
     - Assert: `outcomes(&logs, "attack_while_walking") == 1`; `outcomes(&logs, "attack_in_place") == 0`; `outcomes(&logs, "move_to_cover") == 0`; `on_cooldown(&mgr)`; `!nav_path.is_empty()` (still walking).
     - Doc: D-NM7, TEST ONLY / NOT TESTED LIVE.
   - Tests 3 and 4 are unchanged.

4. **Docs (CRLF, rule 9).**
   - `cover-system.md`:
     - **Row 169.** Change "the terminal outcome while walking to it" to "the terminal outcome while walking to it, unless the NPC fires on the way (`attack_while_walking`)".
     - **New row after row 172:** `| npc_ai decision_outcome=attack_while_walking (DEBUG) | a ranged-only NPC walking to its slot fired without stopping: target in range, line of sight, yaw within 15 degrees of the bearing (D-NM7, NM-B07b); facing away it holds fire |`.
   - `observability-target-catalog.md`:
     - **After row 645:** `| attack_while_walking | NM-B07b (D-NM7): a ranged-only NPC walking to its cover slot fires while facing its target (in range, LOS, within 15 degrees); it keeps walking and does not turn |`.
     - **Row 669.** "Terminal while it walks to the slot" becomes "Terminal while it walks to the slot, unless it fires on the way (`attack_while_walking`)".
   - `npc-ai.md`. Add a bullet after "Seeking cover": "**Walking to cover (D-NM7):** a ranged-only NPC fires on the way only when it already faces its target with line of sight; it does not stop or turn to do so, and facing away it holds fire (NM-B07b). Mixed melee-and-ranged NPCs hold fire until they arrive."

**Test.** Unit, `cimmeria-cell-combat`.

- Revert proof 1: restore `CoverRoute::ToSlot => return`. `a_walking_npc_facing_its_target_fires_559_and_keeps_walking` fails (no `attack_while_walking`, not on cooldown).
- Revert proof 2: drop the `faces_target` term from step 2(b). `a_walking_npc_facing_away_launches_nothing` fails (559 fires facing away).
- Name both failing tests in the report.
- The `has_los` and `ranged_only` terms are not separately tested. The fixture is meshless and its NPC is ranged-only. Record this as a Known limitation in Open items.

**Lane, in order** (from `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07b`, foreground):

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-combat`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat facing_gate`
4. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat npc_ai`
5. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell npc_ai` (regression; the cover, Debug Area and NID tests)

An existing test that fails outside the files listed means `blocked`, naming the test. Do not edit it.

**Acceptance.**

- A ranged-only NPC walking to its slot fires when facing its target, with line of sight and in range. It keeps its route and logs `attack_while_walking`.
- Facing away, out of range, with no line of sight, with no ability ready, or as a mixed NPC, it fires nothing while walking (today's behaviour).
- Arrival and in-slot firing are unchanged (`cover_cadence` test 3 passes unedited).
- No change to damage, cooldowns, ability choice or AI cadence. The stuck detector (`detectors/sweep.rs` `CHASING_OUTCOMES`) is unaffected; the new outcome is not a chasing one.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07b`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07b;`. First step: `git merge --ff-only npc-combat-master/b2c-integration`. If it is not a fast-forward, return `blocked`. Then confirm `git log --oneline -5` shows the NM-B07a commit; if it is missing, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. `fight.rs` takes only the edits in step 2, at most +10 lines.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. NPC-vs-NPC rows log at `debug`; WARN only when a player or pet is involved. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level, difficulty or AI-cadence change. Do not change `NPC_AIM_TOLERANCE_RAD`, `defer_until_facing`'s behaviour or the NM-A10b hold. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. Seeds under `db/resources/` are the source of truth. This packet changes no seed and needs no live-DB run. Never write a `db/scripts/*.sql` migration or a one-off UPDATE.
8. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
9. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with an absolute path; then `git ls-files --eol <file>` must show `w/crlf`. Never touch:
   - `docs/gap-analysis*`, `docs/project-status.md` or `docs/guides/unified-uat.md`;
   - another campaign's ledger, or this campaign's README, work-packets or RESUME;
   - the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`;
   - a `<!-- gen:NAME -->` block.
10. File caps: soft 500 lines, hard 700. `fight.rs` is over the soft cap already; add no more than step 2 allows.
11. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). The 15-degree tolerance is RECONSTRUCTED (NM-A10). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
12. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-b07b\.claude\reports\npc-combat-master\NM-B07b-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-B07b <done|blocked|failed> <commit-sha|-> <report-path>`.
