# Work packets, Addendum 8: wave J2 shared foundation

The J2 code packets of [work-packets-ad8.md](work-packets-ad8.md). Waves, rules R1-R13 and the shared contract are there (§ 1-3); every brief copies the rules this file names. Decisions: [addendum-8-gate.md](addendum-8-gate.md).

Wave J2: NM-J21, J22, J23, J24, J25, J27; one PR per packet. Merge order: **J21 first**; J22 stacks on J21; J23, J25 and J27 stack on J22; J24 is independent (turn files only). J2b: NM-J26, BlockedDependency on NM-J11. All code is under `crates/cell-combat/src/cell/service/npc_ai/` unless a path says otherwise; the crate is `cimmeria-cell-combat`.

## 1. Contract (copy into J22, J23, J25 and J27 briefs)

ARCHITECT RULING D-NM99: what an NPC is trying to do (its intent) depends on its kit and its distance, never on which ability is off cooldown this tick. The cover step reads the intent's band, not the chosen ability's range (Addendum 8 § 7A, § 8, § 28). A hybrid NPC (ranged and melee abilities) beyond its melee reach engages at range and keeps the ranged engagement band (NM-B07a); inside its melee reach it engages in melee, asks for no cover slot and gives up a held one (Addendum 8 § 15; consistent with OWNER DECISION D-NM89, 2026-12-08). Pets keep today's cover inputs. The walking fire gate (NM-B07b) and step-back (NA32) keep today's `npc_is_ranged_only` (D-NM102 is open).

```rust
// npc_ai/tactical_profile.rs
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum EngageMode { None, Ranged, Melee, Hybrid }

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum TacticalIntent { RangedEngage, MeleeEngage }
impl TacticalIntent {
    pub(super) fn as_str(self) -> &'static str {
        match self { Self::RangedEngage => "ranged_engage", Self::MeleeEngage => "melee_engage" }
    }
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct TacticalProfile { pub mode: EngageMode, pub engage_range: f32, pub melee_reach: f32 }

#[derive(Debug, Clone, Copy, PartialEq)]
pub(super) struct CoverBand {
    pub intent: TacticalIntent,
    pub attack_range: f32, // CoverStep.attack_range
    pub in_range: bool,    // CoverStep.in_range
    pub skip_cover: bool,  // CoverStep.melee_only
    pub keeps_band: bool,  // CoverStep.ranged_only
}

pub(super) fn tactical_profile(npc_id: u32, space_mgr: &SpaceManager, npc_attack_range: f32) -> TacticalProfile;
pub(super) fn cover_band(p: &TacticalProfile, dist: f32, is_pet: bool,
    chosen_max_range: f32, melee_only: bool, ranged_only: bool) -> CoverBand;
```

## 2. NM-J21 Split the not-fired warning out of `fight.rs`

- **Host:** windows. **Agent:** packet-coder. **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j21 nm-j21`. **Commit subject:** `refactor(npc): move the attack-not-fired warning out of fight.rs (NM-J21)`.
- **Rules:** R1, R2, R3, R4 (no behaviour change: the moved tests are the proof), R5, R9, R10, R12.
- **Code:**
  1. New `fight_warn.rs` (at most 120 lines). Module doc: "The `attack_not_fired` WARN of the fight tick, moved out of `fight.rs` (NM-J21) so that file stays under the 700-line cap." Move from `fight.rs`, unchanged: the doc comment and `const ATTACK_NOT_FIRED_WARN_INTERVAL` (line 17-19), `fn warn_attack_not_fired` (lines 21-59, now `pub(super) fn`; do not move line 61, it is the doc of `npc_ai_fight`), and the whole `#[cfg(test)] mod tests` block (lines 634-700). In the moved tests, `use super::{warn_attack_not_fired, Duration, Instant};` still resolves once `fight_warn.rs` imports `std::time::{Duration, Instant}`, `crate::cell::space_manager::{EntityNames, SpaceManager}`.
  2. `mod.rs`: add `mod fight_warn;` on the line after `mod fight;`.
  3. `fight.rs`: add `use super::fight_warn::warn_attack_not_fired;`; delete line 6 `use std::time::{Duration, Instant};` entirely; change line 11 to `use crate::cell::space_manager::SpaceManager;` (drop `EntityNames`); keep `std::time::Duration` at the `AI_LAUNCH_FAILURE_RETRY_DELAY` const as written.
- **Checks:** R3 with filter `fight` then the full `-p cimmeria-cell-combat` nextest. `fight.rs` ends at about 595 lines; report the count.
- **Docs:** none. Report `NM-J21-coder.md`.

## 3. NM-J22 Tactical profile: cover reads the intent band (D-NM99)

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-J21 on its branch (stack on it). **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j22 nm-j22` based on `npc-combat-master/j2-j21`. **Commit subject:** `fix(npc): cover follows the NPC's tactical band, not the chosen ability (NM-J22, D-NM99)`.
- **Rules:** R1, R2, R3, R4, R5, R6 (no seed), R8, R9, R10, R12. Contract § 1 inline.
- **Code:**
  1. New `tactical_profile.rs` (at most 200 lines), the § 1 types. Module doc cites D-NM99 and Addendum 8 § 7A.
     - `tactical_profile`: `melee_reach = super::melee_reach::melee_reach_m(space_mgr, npc_id)`; ids = the NPC's `abilities.known_ability_ids()` (empty when the NPC is missing). For each id: a known def with `!is_ranged` sets `melee`; anything else (no def, or `is_ranged`) sets `ranged` and raises `engage_range` to `super::ability_select::effective_max_range(def, npc_attack_range, melee_reach)`. Mode: neither → `None` with `engage_range = npc_attack_range`; ranged only → `Ranged`; melee only → `Melee` with `engage_range = melee_reach`; both → `Hybrid`. (`None` and `Ranged` match `npc_is_ranged_only`, `Melee` matches `npc_is_melee_only`: same id set, same def test.)
     - `cover_band`: when `is_pet`, return today's inputs: `attack_range = chosen_max_range`, `in_range = dist <= chosen_max_range`, `skip_cover = melee_only`, `keeps_band = ranged_only`, intent `MeleeEngage` if `melee_only` else `RangedEngage`. Otherwise melee intent is `mode == Melee || (mode == Hybrid && dist <= melee_reach)`: melee → `{MeleeEngage, attack_range: melee_reach, in_range: dist <= melee_reach, skip_cover: true, keeps_band: false}`; else → `{RangedEngage, attack_range: engage_range, in_range: dist <= engage_range, skip_cover: false, keeps_band: true}`.
  2. `mod.rs`: `mod tactical_profile;` (alphabetical with its neighbours) and `#[cfg(test)] mod tactical_profile_tests;`.
  3. `fight.rs`, at the `route_via_cover(CoverStep { .. })` call (after `let in_range = dist_to_target <= max_range;`, line 209 before J21): keep the `melee_only` and `ranged_only` locals (the walking gate below still reads `ranged_only` and `in_range`; do not change the gate). Before the call add:
     ```rust
     // D-NM99 (NM-J22): cover reads the tactical band, not the chosen ability.
     let profile = super::tactical_profile::tactical_profile(npc_id, space_mgr, combat::NPC_ATTACK_RANGE);
     let band = super::tactical_profile::cover_band(&profile, dist_to_target,
         super::pet::is_pet(space_mgr, npc_id), max_range, melee_only, ranged_only);
     ```
     and pass `in_range: band.in_range, attack_range: band.attack_range, melee_only: band.skip_cover, ranged_only: band.keeps_band` in `CoverStep`. Every other use of `in_range`, `max_range` and `ranged_only` in `fight.rs` stays as it is.
- **Tests:**
  1. New `tactical_profile_tests.rs` (unit): the mode table (empty → None; def-less only → Ranged; 584-shape ranged + 710-shape melee → Hybrid; melee only → Melee) and that None/Ranged equal `npc_is_ranged_only` and Melee equals `npc_is_melee_only` for the same NPC; `cover_band` for a hybrid at 2 m (MeleeEngage, skip) and 8 m (RangedEngage, keeps band, attack_range 30); a pet returns the passed-in values.
  2. New `detector_tests/cover_band.rs` (add `mod cover_band;` to `detector_tests/mod.rs`), using `castle_mgr`, `add_npc`, `add_threat_player`, `ai_tick`, `NPC` and the `CoverNode` shape of `detector_tests/cover_cadence.rs` (world 8). Defs: `RANGED` 584 (`is_ranged: true`, `max_range: 0.0`, like the seed) and `MELEE` 710 (`is_ranged: false`), both inserted in `mgr.ability_defs`; the NPC `use_cover = true`, `is_stationary = false`, knows both.
     - `a_hybrid_too_close_takes_cover_in_its_band`: nodes at x = 5 (chunk 800_001) and x = -12 (chunk 800_002), player at [8, 0, 0]. Assert one `decision_outcome=move_to_cover` row with `chunk_id=800002` and `engage_band=true`. Revert: today a hybrid is not `ranged_only`, takes the short-walk pick, and the row names chunk 800001 with `engage_band=false`.
     - `a_hybrid_in_melee_reach_asks_for_no_cover`: no nodes, player at [2, 0, 0], 710 off cooldown. Assert zero `decision_outcome=no_cover` rows. Revert: today one `in_range_no_better_slot` row.
  3. Doc comments say "TEST ONLY / NOT TESTED LIVE" for the live behaviour.
- **Stop:** if the first detector test cannot get either pick in the Castle fixture (no `move_to_cover` row at all, for example `slot_has_shot` false), return `blocked` with the rows seen; do not change cover scoring.
- **Checks:** R3 with filters `tactical_profile`, `cover_band`, then `cover` and `fight`, then the full crate nextest. Also `-p cimmeria-cell-cover` nextest (its `mixed_npc_too_close_keeps_the_short_walk` must stay green: the cover crate is unchanged).
- **Docs:** `docs/analysis/npc-combat-master/worknotes/nm-j22.md` (at most 60 lines): what changed, the D-NM99 cite, the two behaviour changes for the seeded Jaffa (band pick nearer than 15 m; no cover pick inside melee reach), TEST ONLY. Report `NM-J22-coder.md`.

## 4. NM-J23 Ability roles in the tactical profile (Addendum 8 § 7C)

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-J22 (stack on `npc-combat-master/j2-j22`). **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j23 nm-j23`. **Commit subject:** `fix(npc): support and passive abilities do not make an NPC a ranged fighter (NM-J23)`.
- **Rules:** R1, R2, R3, R4, R5, R6, R8, R9, R10.
- **Code (`tactical_profile.rs` only, stays under 300 lines):**
  ```rust
  #[derive(Debug, Clone, Copy, PartialEq, Eq)]
  pub(super) enum AbilityRole { AttackRanged, AttackMelee, Support, Passive, Unknown }
  pub(super) fn ability_role(def: Option<&AbilityDef>, space_mgr: &SpaceManager) -> AbilityRole {
      let Some(d) = def else { return AbilityRole::Unknown };
      if d.passive { return AbilityRole::Passive; }
      if ability_is_beneficial(d, &space_mgr.effect_defs) {
          return AbilityRole::Support;
      }
      if d.is_ranged { AbilityRole::AttackRanged } else { AbilityRole::AttackMelee }
  }
  ```
  Import `ability_is_beneficial` the way `crates/cell-combat/src/cell/abilities/use_ability/beneficial.rs` does. In `tactical_profile`, skip ids whose role is `Support` or `Passive`; `Unknown` counts as ranged (as today). `npc_is_ranged_only`, `npc_is_melee_only` and `choose_npc_ability*` are **not** changed.
- **Tests:** unit cases in `tactical_profile_tests.rs` for each role. Detector test in `detector_tests/cover_band.rs`: `a_melee_npc_with_a_heal_asks_for_no_cover`: no nodes, NPC knows 710 and a test def 9001 (`is_ranged: true`, `type_id: AbilityType::Heal`, with an effect that `ability_is_beneficial` accepts; see `crates/entity/src/abilities/beneficial.rs`, which defines it), player at [8, 0, 0]. Assert zero `no_cover` rows. Revert (undo the J23 role change only, keep J22): the heal makes the NPC Hybrid, ranged intent at 8 m, one `no_cover` row.
- **Checks:** R3 filters `tactical_profile`, `cover_band`, then the full crate. Report `NM-J23-coder.md`.

## 5. NM-J24 Per-body turn profile, values unchanged (re-spec of NM-U17, D-NM91)

- **Host:** windows. **Agent:** packet-coder. **Gate:** none (U03 and U16a merged). **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j24 nm-j24`. **Commit subject:** `refactor(npc): per-body turn profile with today's values (NM-J24, D-NM91)`.
- **Contract:** OWNER DECISION D-NM91 (2026-12-08): per-body values from the NM-U16 and U16a rows, no global change to `NPC_TURN_RATE_UNITS_PER_SEC`, unsourced values RECONSTRUCTED. The rows measured the same values for every body ([nm-u16-rotation.md](worknotes/nm-u16-rotation.md)), so this packet adds the mechanism and changes no number. ARCHITECT RULING D-NM100: it supersedes NM-U17.
- **Rules:** R1, R2, R3, R4 (no behaviour change; tests pin the table), R5, R9, R10, R12.
- **Code:**
  1. New `turn_profile.rs` (at most 120 lines):
     ```rust
     #[derive(Debug, Clone, Copy, PartialEq)]
     pub(super) struct TurnProfile {
         pub body: &'static str,
         pub rate_rad_per_sec: f32,
         pub pre_turn_hold_rad: f32,
         pub rate_label: &'static str, // "ORIGINAL CLIENT VERIFIED (NR-41b)"
         pub hold_label: &'static str, // "RECONSTRUCTED (D-NM55)"
     }
     pub(super) fn turn_profile(npc: &CellEntity) -> TurnProfile;
     ```
     A `const` table keyed by `body_set` prefix: `BS_JaffaMale.`, `BS_JaffaFemale.` (body `humanoid`), `MOB_ScavDog.` (`scavdog`), `MOB_StraegisTitan.` (`titan`), `MOB_AncientDrone.` (`drone`); anything else, or no body set, is `humanoid`. Every row uses `NPC_TURN_RATE_RAD_PER_SEC` and `PRE_TURN_HOLD_RAD`. Module doc: D-NM91, the U16 table, and that ScavDog's hold, Titan and Drone are UNRESOLVED (values are today's, labelled).
  2. `turn_rate.rs`: `facing_tick` computes `step` per NPC from `turn_profile(npc).rate_rad_per_sec * FACING_TICK_SECS`; `needs_pre_turn` and `pre_turn_hold` read `turn_profile(npc).pre_turn_hold_rad` and `.rate_rad_per_sec`. Keep both `pub const`s. `mod.rs`: `mod turn_profile;` and `#[cfg(test)] mod turn_profile_tests;` next to `mod turn_rate;` (same private visibility).
- **Tests:** new `turn_profile_tests.rs`: each body set above and `None` resolves its `body` and labels, and every row's numbers equal the two constants (the D-NM91 pin: a changed number fails here). Existing `turn_rate` tests stay unchanged and green. Live: `pwsh tools/build-lane/live-db-test.ps1 turn_rows` (U16 and U16a rows) must stay green.
- **Docs:** add one line to [worknotes/nm-u16-rotation.md](worknotes/nm-u16-rotation.md) § implication: "NM-J24 added the mechanism; values unchanged." Report `NM-J24-coder.md`.

## 6. NM-J25 Link the AI attack decision to its cast id

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-J22 (stack on it; reads `band`). **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j25 nm-j25`. **Commit subject:** `feat(npc): the AI attack row names the cast it launched (NM-J25)`.
- **Contract:** the cast id is the caster's `effect_seq`, minted by `entity.abilities.next_effect_id()` in `crates/cell-combat/src/cell/abilities/use_ability/handle.rs:529` and logged by `cast_trace.rs` (NM-A01). `AbilityManager.effect_sequence_id` is `pub` (`crates/entity/src/abilities/manager.rs:109`); `next_effect_id` returns it and then increments. No new id is minted.
- **Rules:** R1, R2, R3, R4, R5, R8, R9, R10.
- **Code (`fight.rs`):** just before the launch (`let fired = if space_mgr.credit_recipient_quiet(..)`), `let seq_before = space_mgr.get_entity(npc_id).map(|e| e.abilities.effect_sequence_id);`. Inside `if fired {`, after `schedule_next_cast`, compute `cast_id = seq_before.filter(|&s| space_mgr.get_entity(npc_id).is_some_and(|e| e.abilities.effect_sequence_id > s))` and emit the contract row (work-packets-ad8 § 3): `tracing::debug!(target: "npc_ai", event = "ai_cast_link", npc_id, npc_name, target_id, target_name, ability_id = chosen_ability, ability_name, cast_id, tactical_intent = band.intent.as_str(), "NPC AI: launch linked to its cast")`. If `band` is out of scope at the launch, hoist it, do not recompute it. Bind `npc_name`, `target_name` and `ability_name` before the statement, using the lookup expressions of the existing decision row in `fight.rs`. `fight.rs` must stay at or under 650 lines.
- **Test:** new `detector_tests/cast_link.rs` (add the `mod` line): a Castle NPC that fires a ranged def at a player 20 m away with `use_cover = false` (copy the launch setup of an existing detector test that sees a launch; name it in the report). Assert exactly one `ai_cast_link` row and that its `cast_id` equals the `cast_id` of the `abilities.lifecycle` `event=cast_phase` row with phase `warmup` for the NPC. Revert: no `ai_cast_link` row.
- **Checks:** R3 filters `cast_link`, `fight`, then the full crate. Docs: none. Report `NM-J25-coder.md`.

## 7. NM-J27 Give up a held cover slot on melee intent (Addendum 8 § 15)

- **Host:** windows. **Agent:** packet-coder. **Gate:** NM-J22 (stack on it). **Worktree:** `mk-worktree.ps1 npc-combat-master/j2-j27 nm-j27`. **Commit subject:** `fix(npc): a hybrid NPC leaves its cover slot when it closes to melee (NM-J27, D-NM99)`.
- **Rules:** R1, R2, R3, R4, R5, R8, R9, R10. Contract § 1.
- **Code (`fight.rs`, right after `band` is computed, before `route_via_cover`):**
  ```rust
  if band.intent == TacticalIntent::MeleeEngage && profile.mode == EngageMode::Hybrid
      && release_npc_cover(space_mgr, npc_id, "melee_engage").is_some()
  {
      super::stop_npc_movement(space_mgr, npc_id, super::StopReason::CoverReleased);
  }
  ```
  Import it as `fight_cover.rs` does (`use crate::cell::cover::release_npc_cover;`); `stop_npc_movement` and `StopReason::CoverReleased` are the ones `fight_cover.rs:204` uses. It is idempotent, revokes Cover Stance and logs `cover.hold event=released` only when a slot was held.
- **Test:** in `detector_tests/cover_band.rs`, `a_hybrid_closing_to_melee_leaves_its_slot`: the J22 band fixture (nodes at 5 and -12, player at 8 m); tick once (expect `move_to_cover`); set the player's position to [2, 0, 0]; run a second AI tick the way `cover_cadence.rs` drives one (copy its timer handling); assert one `cover.hold` row with `event=released` and `reason=melee_engage`. Revert: no release row, the slot stays reserved.
- **Stop:** if the second AI tick cannot be driven without changing production code, return `blocked`.
- **Checks:** R3 filters `cover_band`, `cover`, then the full crate. Report `NM-J27-coder.md`.

## 8. NM-J26 Tell clients each NPC's melee range (method 22) — BlockedDependency on NM-J11

- **Status:** BlockedDependency. The architect writes the final spec as a ruling note `worknotes/nm-j26.md` once NM-J11's four answers are in. Provisional shape, so J11 knows what it must answer:
  - ARCHITECT RULING D-NM101: sending `onMeleeRangeUpdate` (client method 22) for NPCs needs no new opcode and no owner decision (NX-07, `docs/analysis/npc-combat-v1-1/worknotes/NX-07.md:56`); legacy sent it only when non-zero (`SGWBeing.py:509-510`, EARLIEST LEGACY DATA).
  - Value: the NPC's `melee_reach_m` in the unit J11 Q3 gives (the handler stores range ×100 at `gb+0x150`). Sent with the NPC's enter-AoI state to each witness and again when the value changes, only when non-zero.
  - Server melee reach and the client threshold then agree, so the client's StaffMelee/StaffRanged choice tracks distance (hypothesis for "fires in melee posture" and "missing staff melee"; UNRESOLVED until a J3 lab row).
  - No clip duration becomes a server delay (Addendum 8 § 9).
  - Agent: rust-gameserver-dev with the `aoi-witness-broadcast` advisor as a parallel read-only reviewer. Test: a wire-capture unit test of the enter-AoI burst for a Jaffa NPC.
