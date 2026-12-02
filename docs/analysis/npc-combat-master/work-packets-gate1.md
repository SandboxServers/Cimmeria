# Gate specs 1: NM-A11, NM-A12, NM-C13, NM-D09 (architect, 2026-12-01)

> Ledger copy (2026-12-01) of the architect's gate specs, first set; these sections replace the "Spec at gate" paragraphs of NM-A11, A12, C13 and D09. Status on `origin/main` a659e5295: NM-A11 and NM-A12a merged (#2127); NM-A12b: OD-10 answered 2026-12-01 "Approved for client patch" (option c, not the recommended option a), so § NM-A12b below is superseded by [work-packets-a12b.md](work-packets-a12b.md) (wave A12b, NM-A12b-1..5: an `EmitterLoops` write on the Beacon's own particle system, pending BD-1, BD-2 and BD-5); NM-C13a and C13b are on `c3-integration` 0a0648f2c, unmerged; NM-D09a is done on its branch (verdict exists-plays-today), so NM-D09b closes with no rows when D09a merges (README § End-to-end position). The A11 ruling correction in § NM-A11 (items 55 and 21 fire RANGED; the melee-only items are 2699 Fists and 3325 Combat Knife) is authoritative over the older r3b and waveR1 text.

Input: `dispatch-list-1.md` § 1 ("Dependencies met but not dispatchable"), the wave-R1 ruling (`worknotes/waveR1.md`, D2 and D4), the r3b amendment rows (`work-packets-r3b.md:329-330`), A21 (`re/player-melee-path.md`), A22 and A23 (`re/beacon-circles.md` § 4, `re/beacon-emitter-end.md` § 7), A05 (`worknotes/nm-a05-effect-lifecycle.md`), C02 (`registry/bindings-mechanical.md`), C11/A02 and `registry/bindings-humanoid.md`. Code read on `origin/main` 4a2a98e99 and `npc-combat-master/v0-integration` 16fab1d9c.

A coordinator applies these sections to the ledger. They replace the "Spec at gate" sections of NM-A11 (`work-packets-a2.md:230`), NM-A12 (`work-packets-a2.md:260`), NM-C13 (`work-packets-c2.md:339`) and NM-D09 (`work-packets-d2.md:93`).

## Summary

| Packet | Result | Agent | Base | Wave and PR | Size |
|---|---|---|---|---|---|
| NM-A11 | **Specced** | packet-coder | `origin/main` | A5 (new), `a5-integration`, 1 PR | about 30k |
| NM-A12a | **Specced** (the eleven rows as server-side tests, plus the row map) | packet-coder | `origin/main` | A5, `a5-integration` | about 28k |
| NM-A12b | **BlockedDecision OD-10** (how the beam ends) | packet-coder after OD-10 | `a5-integration` | A5 follow-up | about 25k |
| NM-C13a | **Specced** (seeds, include, marker blocks, live-DB tests, registry note) | packet-coder | `c3-integration` (= `origin/main` + `v0-integration`) | C3, 1 PR | about 32k |
| NM-C13b | **Specced** (sequence overrides for 3128-3130) | packet-coder | `c3-integration` after C13a | C3 | about 15k |
| NM-D09a | **Specced** (RE trace of the SMG stance and shot, docs only) | game-archaeology-specialist | `origin/main` | D2, `d2-integration` | about 40k |
| NM-D09b | **Closed, no rows** (D09a verdict `exists-plays-today`, no f6; ids 1640-1643 / 3150-3153 unused) | packet-coder | `d2-integration` after C3 merges | D2 | about 30k |

Counts: 5 packets specced (A11, A12a, C13a, C13b, D09a), 1 blocked on an owner decision (A12b, OD-10), D09b closed with no rows.

Why the splits:

- **A12.** A05 and A22/A23 show that no server effect outlives any row, and that the server has no end message for the beam (seq 2834, `pfx1` with lifespan 0). The server-side rows can be tested now. Ending the visual needs either a reconstructed lifespan or a client patch, which is an owner call.
- **C13.** Seeds, tests and overrides together are about 45k tokens, so they are split. Both halves ship in one PR, because a sequence id with no override is one the client cannot resolve.
- **D09.** No row value for 1395 can be written until the SMG stance and shot clip are known (`bindings-humanoid.md:49-50`, open item 1, owner NM-D09). That gap is RE work, not an owner decision.

## Conflicts with in-flight packets

| Packet | File | Other packet | Resolution |
|---|---|---|---|
| A11 | none shared | A15, A14, E17 | No overlap: A11 edits `cell-methods` `interaction/hostile_attack*.rs` and `docs/gameplay/ability-system.md` |
| A12a | `debug_area_combat/corrective/mod.rs` | NM-D05-F1 (`d05f1-npc-d05-f1` e6a4a95b0 adds a doc line after line 11 and `mod drone_1396_cast;` / `mod observed_pass;`) | A12a adds one `mod` line only, between `mod ai_audit;` and `mod beacon_effect_lifecycle;`. That is not adjacent to the D05-F1 hunks. Either merge order works; if git conflicts, keep both lines |
| A12a | none with A15 | A15 edits `npc_ai/fight.rs` and `tests/npc_ai/mod.rs` | A12a must not touch either file (rule 3) |
| C13a | `npc_ability_presentation.sql`, `corrective/presentation_binding.rs`, `roster/presentation.rs` | NM-C14a (`v0-integration` 16fab1d9c) | Resolved by building on `v0-integration`. Merge order: V0 PR, then C3 |
| C13a | `db/database.sql` | NM-A17 (`nm-a17` b8f82d323 adds lines after 188 and 351) | Different hunks (C13a adds after line 374). No conflict; noted for ops |
| C13b | `crates/resources/src/base/sequence_overrides*.rs` | NM-C14a | Resolved by the same base |
| C13a | `corrective/drone_1396_cast.rs` (D05-F1, not edited by C13) | NM-D05-F1 | Watch item: D05-F1 pins 1396 sequences [15, 314] through `fight_space`, which does not load `ability_presentation`, so C13's 1396 row does not change it. If the D05-F1 test turns red on the C3 branch, the coder returns `blocked` |
| D09a | `registry/bindings-humanoid.md` | E17 edits `registry/roster-owners*.md`, not this file | No conflict |
| D09a | `.claude/agent-memory/game-archaeology-specialist/MEMORY.md` index line | C07, C06a/C03 (C1 PR), C09/C10 (C2b PR), C06b (X3) | Merge D09a after the C1 and C2b PRs; rebase the one index line |
| A14 | the link line in `abilities-and-effects-system.md` | none of these packets | None of the packets here edits that file |

Merge order across these packets: V0 PR (C14a), then the C3 PR (C13a, C13b), then the D2 PR (D11, D09a; D09b later). A5 (A11, A12a) is independent of all of them.

---

## Wave A5 (new): `npc-combat-master/a5-integration`

`a3-integration` is obsolete: #2120 merged A01, A02, A07 and A10 without A11, A12 or A14. Wave A5 holds A11 and A12a.

- Ops cuts `npc-combat-master/a5-integration` (worktree `nm-a5-int`) from `origin/main`. Both packets branch from `origin/main`.
- One PR, merge order A11 then A12a. They share no file.
- The wave-boundary review covers both. A12b joins the wave only after OD-10 is answered.

### NM-A11 Right-click fires the weapon's melee binding

- `Host: windows`. Agent: packet-coder. Wave: A5. Status: Ready (Depends NM-A03, NM-A21 merged: both are on `origin/main`).
- Branch `npc-combat-master/a11-player-melee-fix`, worktree `nm-a11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a11-player-melee-fix nm-a11`), integration branch `npc-combat-master/a5-integration`.
- Commit subject: `fix(abilities): right-click falls back to the weapon's melee binding (NM-A11)`.
- Test type: integration through the real right-click handler (`interaction::dispatch` with `INTERACT`), plus live-DB on the seed items. Findings: NF-04. Docs rows: Gameplay: `docs/gameplay/ability-system.md:183`.

**Goal.** Cause 2 of A21 (`re/player-melee-path.md` § 3). Today a right-click on a hostile asks only for the active weapon's RANGED binding (event 7), at `hostile_attack.rs:37-52`. A melee-only weapon therefore fires nothing and prints "This weapon has no ranged attack.". After this packet it fires the MELEE binding (event 6), as the legacy server did.

**Contract excerpt: the rule this packet implements.** Legacy `deprecated/python/cell/SGWPlayer.py:1168-1171` is quoted verbatim below. It is EARLIEST LEGACY DATA, and the rule taken from it is labelled Reconstructed.

```python
item = self.inventory.getBag(Atrea.enums.INV_Bandolier).getActiveItem()
melee = item.type.events.get(Atrea.enums.EVENT_ItemMelee)
ranged = item.type.events.get(Atrea.enums.EVENT_ItemRanged)
ability = ranged if ranged else melee
```

The quoted lines decide three cases:

- An item with a RANGED binding fires the RANGED binding, even in contact.
- An item with only a MELEE binding fires the MELEE binding, at any distance, and the launch's own range gate then refuses it out of reach.
- An item with neither binding fires nothing.

What the original client chose for an item with both bindings, in contact, is UNRESOLVED. This packet keeps the legacy choice: ranged.

**Ruling correction (architect, this gate).** The R1 ruling (`waveR1.md:64`) expects items 55 (708) and 21 (595) to fire their event-6 ability in reach, and uses "item-55 gets NoRangedAttack" as the revert proof. Both expectations contradict the lines above.

- Item 55 binds 708 on event 6 and 579 on event 7 (`items_event_sets.sql:3995,3997`).
- Item 21 binds 595 on event 6 and 559 on event 7 (lines 17, 19).
- So both items fire their RANGED binding today and after the fix, and neither gets NoRangedAttack.

The melee-only seed items are 2699 'Fists' (event 6 → 733, `items_event_sets.sql:177`) and 3325 'Combat Knife' (event 6 → 740, line 925). This packet's tests and revert proof use those two. The ruling's out-of-reach case is also decided by the quoted lines (melee is picked, the range gate refuses with 42), so it is not left as UNRESOLVED.

**Files.**

- `crates/cell-methods/src/cell/cell_methods/player/interaction/hostile_attack.rs` (188 lines). Changes:
  - `resolve` (lines 37-52);
  - the module doc (lines 1-8);
  - the doc of `RightClick::NoRangedAttack` (line 33);
  - the doc of `refuse_no_ranged_attack` (lines 124-128);
  - the log message text at lines 159-160.
- `crates/cell-methods/src/cell/cell_methods/player/interaction/hostile_attack_tests.rs` (264 lines; it stays under 450 after the additions).
- `docs/gameplay/ability-system.md`: the bullet at line 183 only.

**Steps.**

1. In `resolve`, replace the `Some(item_id)` arm with:

   ```rust
   Some(item_id) => crate::cell::abilities::ability_for_item(
       space_mgr,
       item_id,
       crate::cell::spawner::EVENT_ITEM_RANGED,
   )
   .or_else(|| {
       crate::cell::abilities::ability_for_item(
           space_mgr,
           item_id,
           crate::cell::spawner::EVENT_ITEM_MELEE,
       )
   })
   .map_or(RightClick::NoRangedAttack { item_id }, RightClick::Fire),
   ```

   Put this comment above the `match`: `// Legacy SGWPlayer.py:1169-1171: ranged if ranged else melee (EARLIEST LEGACY DATA; Reconstructed, NM-A11).`. `EVENT_ITEM_MELEE` (= 6) is exported at `crates/cell-catalog/src/cell/spawner/mod.rs:67`. Do not touch the unarmed arm (594).
2. Update the docs:
   - Module doc: the RANGED binding fires, else the MELEE binding, else nothing with the line.
   - `NoRangedAttack` doc: "The active weapon has neither a RANGED nor a MELEE binding: fire nothing."
   - Log message: `"interact: the active weapon has neither a RANGED (event 7) nor a MELEE (event 6) items_event_sets binding; right-click fires nothing and tells the player"`.
   - `NO_RANGED_ATTACK_TEXT` and the `weapon_unbound` event stay unchanged (no wire or text change).
3. Tests, in `hostile_attack_tests.rs`. Add constants `FISTS: i32 = 2_699`, `FISTS_MELEE: i32 = 733`, `COMBAT_KNIFE_SEED: i32 = 3_325`, `BLADE_MELEE: i32 = 740`, `ITEM_55: i32 = 55`, `ITEM_21: i32 = 21`. Then add the tests below.
   - **(a) `right_click_with_a_melee_only_weapon_fires_its_melee_binding` (no DB).**
     - Setup: `scene(FISTS, vec![], 2.0)`. Insert `(FISTS, spawner::EVENT_ITEM_MELEE) → FISTS_MELEE` into `mgr.item_event_set_abilities`, and an `AbilityDef` for 733 built as `{ ability_id: 733, name: "Fists Melee AA".into(), cooldown: 2.0, is_ranged: false, max_range: 3.0, required_ammo: 0, item_monikers: vec![], ..mgr.ability_defs[&PISTOL_SHOT].clone() }`.
     - Right-click, then assert: `is_on_cooldown(733)`; no `ON_ERROR_CODE`; no `NO_RANGED_ATTACK_TEXT` line; `current_target_id == Some(npc)`; ammo still 30.
     - This is the revert-proof test.
   - **(b) `right_click_prefers_the_ranged_binding_when_both_exist` (no DB, guard).**
     - Setup: `scene(SNIPER_RIFLE, vec![ITEM_RIFLE], 2.0)`, with bindings `(SNIPER_RIFLE, RANGED) → 581` and `(SNIPER_RIFLE, MELEE) → 733`, and both defs (581 as in `right_click_fires_the_weapons_ranged_binding`, 733 as in (a)).
     - Assert: `is_on_cooldown(581)` and `!is_on_cooldown(733)`.
   - **(c) `right_click_with_a_melee_only_weapon_out_of_reach_is_refused_by_range` (no DB).**
     - Setup: as (a) but `scene(FISTS, vec![], 10.0)`.
     - Assert:
       - exactly one `ON_ERROR_CODE`, whose ability bytes `a[1..5]` read 733 (the same layout `unarmed_right_click_swings_strike` reads);
       - `!is_on_cooldown(733)`;
       - no `NO_RANGED_ATTACK_TEXT` line.
     - Read the error-code byte from `refuse_out_of_range` (`crates/cell-combat/src/cell/abilities/use_ability/cast_range.rs:36-48`) and assert it is 42.
   - **(d) `a_second_right_click_inside_the_cooldown_is_refused` (no DB).**
     - Setup: as (a). Right-click twice with no wait.
     - Assert: after the second press, `is_on_cooldown(733)` still holds, and every method sent by the second press is `ON_TARGET_UPDATE` (16). The on-cooldown refusal is silent (`LaunchRefusal::OnCooldown`, `handle.rs:257`).
   - **(e) `combat_knife_right_click_fires_blade_melee_live_db` (live DB).**
     - Load the seed rows in the pattern of `sniper_rifle_right_click_fires_rifle_auto_attack_live_db` (bindings, defs, monikers, ranges).
     - Assert the seed: `bindings[(3325, 6)] == 740` and no `(3325, 7)` key.
     - Setup: `scene(3325, monikers[3325], 1.5)`, set the three maps, and insert def 740 from `defs`.
     - Assert: `is_on_cooldown(740)`, no `ON_ERROR_CODE`, no `NO_RANGED_ATTACK_TEXT` line.
   - **(f) `fists_right_click_at_two_and_a_half_metres_fires_fists_melee_live_db` (live DB).** As (e) with item 2699 and ability 733 at 2.5 m (733's reach is 3 m).
   - **(g) `items_with_both_bindings_still_fire_ranged_live_db` (live DB, guard).** For (55, 579, 708) and (21, 559, 595), each from seed rows at 1.5 m, assert that the press chose the ranged ability:
     - the ranged id is on cooldown, or an `ON_ERROR_CODE` names it;
     - the melee id is never on cooldown and never named.
4. In the doc comment of `right_click_with_no_ranged_binding_says_so_and_fires_nothing` and of `const COMBAT_KNIFE`, replace "no RANGED binding" with "no RANGED or MELEE binding in this fixture". The test body is unchanged; its fixture inserts no binding.
5. Replace the ability-system.md bullet at line 183 with this text, keeping the sniper-rifle and pistol sentence that ends it unchanged:

   > **Right-click on a hostile.** It fires the active weapon's RANGED binding; a weapon with no RANGED binding fires its MELEE binding (event 6), as the legacy server did (`deprecated/python/cell/SGWPlayer.py:1169-1171`, `ranged if ranged else melee`; EARLIEST LEGACY DATA, Reconstructed, NM-A11). Unarmed, it fires 594 Strike. The ability's own range gate then applies, so a melee weapon out of reach is refused as out of range (error 42). A weapon with neither binding (grenade launchers, flamethrowers, most of the mini-game instruments) fires nothing and charges nothing, and the player reads "This weapon has no ranged attack." (`interaction/hostile_attack.rs`; INFO `weapon_unbound`, throttled per player). Which binding the original client chose for a weapon with both, in contact, is UNRESOLVED.

**Expected outcomes and stop conditions.**

- cell-methods installs no effect scripts. A melee ability fired from the active item still passes the no-mechanics gate, because `lacks_mechanics` is false when `resolve::is_ability_granted_by_active_weapon` holds (`resolve.rs:107-108` checks RANGED, MELEE and USE_ABILITY). So (a), (e) and (f) should start the cooldown with no `ON_ERROR_CODE`.
- If any test observes a different outcome, return `blocked` with the observed messages. Do not change an assertion to match. The outcomes that trigger this include:
  - 167, no mechanics;
  - 63, wrong weapon, from a moniker requirement;
  - 42 at 1.5 m or 2.5 m.

**Test and revert proof.** Revert the `.or_else(..)` block only, then run `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-methods hostile_attack`. Test (a) must fail: it gets the no-ranged-attack line and no cooldown. Restore the block, and name the failing test in the report. Tests (b) and (g) are guards that pass before and after.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell-methods`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-methods --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-methods hostile_attack`
4. `pwsh tools/build-lane/live-db-test.ps1 hostile_attack`

**Acceptance.**

- With seed rows: Fists right-click at 2.5 m fires 733, and the Combat Knife at 1.5 m fires 740. A melee-only item out of reach is refused with 42 naming its melee ability. Unarmed still fires 594. Items 55 and 21 still fire their ranged binding.
- The revert proof fails (a). There is no damage, cooldown, range or seed change.
- Not in scope:
  - Cause 1 (594 has no event set; an owner item if V01-5b shows no swing).
  - Cause 3 (reach measured from the body radius, NM-B04).
  - Cause 4 (lab).
  - Auto-cycle. `auto_cycle.rs:41-45` still asks only for RANGED, while legacy armed `BSF_AutoCycling` on this press; see the follow-up note at the end of this report.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a11`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a11;`. First step: `git merge --ff-only origin/main`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`; live-DB tests run with `pwsh tools/build-lane/live-db-test.ps1 <filter>`, which reloads this worktree's own test database. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Never edit `crates/cell-combat/src/cell/service/npc_ai/fight.rs` or `crates/cell/src/cell/service/tests/npc_ai/mod.rs` (NM-A15 edits them), nor anything under `crates/cell-combat/src/cell/abilities/`.
4. A runtime change needs a test that fails when the change is reverted. Prove it: revert the change, run the filter, restore. Name the failing test in the report.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. WARN only when a player or pet is involved; NPC-vs-NPC rows log at `debug`. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, range, level or difficulty change, and no seed change. No generic substitution: a missing asset, name or ability stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700. Split along a natural seam before you cross 500.
10. Every claim in your report or doc carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing here is live-verified: mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a11\.claude\reports\npc-combat-master\NM-A11-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-A11 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A12a Beacon cleanup rows as server-side tests

- `Host: windows`. Agent: packet-coder. Wave: A5. Status: Ready (Depends NM-A05, NM-A09, NM-A22, NM-A23 merged: all are on `origin/main`).
- Branch `npc-combat-master/a12a-cleanup-rows`, worktree `nm-a12a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12a-cleanup-rows nm-a12a`), integration branch `npc-combat-master/a5-integration`.
- Commit subject: `test(npc-ai): Beacon cleanup rows 4, 7b and 8 and the eleven-row map (NM-A12a)`.
- Test type: live-DB, test-only (no runtime change). Findings: NF-03. Docs rows: Campaign worknote only. `docs/architecture/abilities-and-effects-system.md` is not edited: nothing changes at runtime, and NM-A14 and NM-A17 edit that file (X1).

**Goal.** Give every one of the eleven rows of `re/beacon-circles.md` § 4 a named server-side test (C16 rule 4), and record per row what ends the beam and the circles. A05 already covers rows 1, 2, 3, 5, 6, 7a, 9 and 10 (`corrective/beacon_effect_lifecycle.rs`). This packet adds rows 4 (disengage), 7b (player Release) and 8 (interruption).

**Contract excerpt.**

- A22 § 4 and A23 § 7: the beam is seq 2834's `pfx1` emitter, attached to the player, with lifespan 0. No server action and no client event ends it, except level teardown. Rows 2, 7b and the witness case are decided as negative (STRONGLY INFERRED; not tested live).
- The circles fade 2.0 s after the beam's system stops.
- "Ending the server effect is not enough: the row needs the client end packet or event A22 names." A22 names none. So every row's visual end is either NM-A12b (OD-10) or a client requirement for NM-C12.
- Until a lab row runs, these tests claim no verified client behaviour.

**Files.**

- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/beacon_effect_lifecycle.rs` (394 lines): visibility only. Make `BEACON`, `NPC`, `PULSE_EFFECT`, `Left` and each of its fields, `open`, `describe`, `pools`, `step`, `land_first_pulse` and `observe` `pub(super)`. No other change.
- New `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/beacon_cleanup_rows.rs` (under 250 lines).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/mod.rs`: one line, `mod beacon_cleanup_rows;`, between `mod ai_audit;` and `mod beacon_effect_lifecycle;`. Do not edit the `//!` doc list (D05-F1 edits it).
- New `docs/analysis/npc-combat-master/worknotes/nm-a12a-cleanup-rows.md` (under 120 lines).

**Steps.**

1. In the new file, write a `//!` header:
   - The row map, each row with its test: 1 `live_db_investigation_beacon_effect_dies_with_the_beacon`, 2 `..._after_player_death`, 3 `..._after_player_leaves_range`, 4 new, 5 `..._after_beacon_leash_or_reset`, 6 `..._after_beacon_despawn`, 7a `..._after_beacon_respawn`, 7b new, 8 new, 9 and 10 `..._after_effect_expires_or_is_cancelled`.
   - The line `TEST ONLY / NOT TESTED LIVE`.
   - Import the A05 helpers with `use super::beacon_effect_lifecycle::{...};`.
2. **Row 4, `live_db_beacon_cleanup_row4_disengage`.**
   - `open`, `land_first_pulse`.
   - Then the forced disengage: `crate::cell::service::npc_ai::force_ai_state(mgr.get_entity_mut(NPC).unwrap(), AiState::Idle)`, and set the Beacon's `current_target_id` to `None`.
   - `observe`. Assert `pulses_on_player == 0` and `!effects_on_player.contains(&PULSE_EFFECT)`. `eprintln!` the `Left` and its `sent`.
   - Do not assert `lost`: the stationary Beacon may re-aggro the player at 8 m, which is not a cleanup failure.
   - The doc comment says this is the state every disengage path ends in, STRONGLY INFERRED; a plain disengage with the player still in reach has no separate code path for a stationary NPC.
3. **Row 7b, `live_db_beacon_cleanup_row7b_player_release`.**
   - `open`, `land_first_pulse`, then `crate::cell::abilities::resolve_death_for_test(PLAYER, NPC, &tx, &mut mgr)` (assert it returns true).
   - Then the Release exactly as `regression_section15.rs:184-186` does it: `clear_all_state_flags`, `set_pools(&mut mgr, PLAYER, 1000, 1000)`, and `update_entity_position(PLAYER, [30.0, 0.0, 0.0], [0, 0, 0], [0.0; 3])`. Copy the call shape from that file.
   - `observe`. Assert `pulses_on_player == 0`, `!effects_on_player.contains(&PULSE_EFFECT)`, and `!combat::is_dead_state(left.state_field)`. `eprintln!` the rest.
4. **Row 8, `live_db_beacon_cleanup_row8_interruption_has_no_window`.**
   - Load `crate::cell::spawner::load_ability_defs(&pool)`.
   - Assert that 3510 has `warmup == 0.0`, `event_set_id == Some(1509)` and `effect_ids == vec![9180]`.
   - The doc comment: an instant cast has no warmup window in which to interrupt it, so no beam exists before `Ability_End` (A22 row 8). Seq 2944 on event 1002 is the interrupt sound only. STRONGLY INFERRED.
5. Write the worknote. It holds one table of the eleven rows, with these columns:
   - row;
   - test name;
   - server state after the event (from the test, `Current Cimmeria runtime observed`);
   - beam end path;
   - circles end path;
   - status.

   For every row the beam end path reads "none server-side; NM-A12b (OD-10) or client patch (NM-C12 pending row)". Copy the evidence class from A22 § 4 and A23 § 7. Then add a section "Pending row for NM-C12" with this text: `Straegis Beacon beam (seq 2834 pfx1, lifespan 0) and red circles have no client-side end except level teardown (A22 § 4, A23 § 7). Server end path: NM-A12b if OD-10 picks (a); otherwise a client requirement.`

**Test.** The tests are test-only. Revert proof, for the mutation: in the row 7b test, skip the `resolve_death_for_test` call, and the `is_dead_state` precondition check before Release must fail. To get that check, assert `is_dead_state` true right after the death call, before the Release. Restore. Name the test in the report.

If any assertion fails on today's code, do not change runtime code. Rename the test `live_db_investigation_beacon_cleanup_row<n>_...`, keep the assertion that matches what is observed, give its doc comment the opening line `/// Investigation (NM-A12a): pins current behaviour; TEST ONLY, not a fix.`, and list it under Open items.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/live-db-test.ps1 beacon_`, which runs the new tests and the A05 tests (the A05 tests must still pass).

**Acceptance.**

- The eleven rows each name a passing test, and the A05 tests are unchanged and green.
- The worknote table covers the beam and the circles separately for each row, and holds the NM-C12 pending row.
- No runtime file is touched.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a12a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a12a;`. First step: `git merge --ff-only origin/main`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`; live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>` (it reloads this worktree's test database). Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Never edit `crates/cell-combat/src/cell/service/npc_ai/fight.rs` (622 lines), `death/mod.rs` (686) or `crates/cell/src/cell/service/tests/npc_ai/mod.rs` (NM-A15 edits it), and never edit the `//!` list in `corrective/mod.rs` (NM-D05-F1 edits it).
4. This packet changes no runtime code. Each new test carries the mutation proof above, and the report names it.
5. A live-DB test starts with `let pool = require_db_or_skip!();`. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level, difficulty or seed change. No generic substitution: what is not known stays UNRESOLVED (D-NY2).
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After writing the worknote, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700.
10. Every claim in your report or worknote carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-a12a\.claude\reports\npc-combat-master\NM-A12a-coder.md` (sections: Summary, Changes, Checks run with results, Mutation proof, Open items). Return exactly one line: `NM-A12a <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A12b Beacon beam end (BlockedDecision OD-10)

- `Host: windows`. Agent: packet-coder (after OD-10). Wave: A5 follow-up. Status: **BlockedDecision OD-10**. Depends: NM-A12a merged into `a5-integration`; OD-10 answered.
- Commit subject (if option (a)): `feat(seeds): Straegis Beacon beam ends after one pulse (NM-A12b)`.
- Ids, files and test are written at gate, after the answer. No ids are assigned now.
- NM-D08 (Beacon) keeps its dependency on NM-A12, read as NM-A12b.

**OD-10 (owner): how does the Straegis Beacon beam end?**

- **Question.** The beam is seq 2834's `pfx1` emitter, attached to the player, with lifespan 0. No server message ends it, and no client event ends it except level teardown (A22 § 4, A23 § 7; STRONGLY INFERRED, not tested live). It persists after the Beacon dies, after the player's death, after Release, and on witnesses. What should the server do?
- **Options.**
  - **(a) Finite lifespan, server-only.** A Beacon-only copy of seq 2834 carries a `pfx1LifeSpan` NVP, bound to template 77 / ability 3510 through `npc_ability_presentation` (a new event set and sequence, in a C3 block given at gate). The proposed value, 3.0 s, equals 3510's cooldown, so one beam lives per pulse. A23 § 7 says a finite lifespan ends the emitter through the tick in § 3.3, also after a detach on Release or on AoI leave (STRONGLY INFERRED). The value is RECONSTRUCTED, so this is also an OD-7 item. Consequences:
    - no client patch;
    - beams end within 3 s of the last pulse in every row;
    - a lab row (V01-6a/6b) is needed to verify;
    - if the client ignores the NVP, nothing changes (Known limitation).
  - **(b) Stop sending 2834 for 3510.** No beam at all. Consequence: the Beacon pulse shows no beam; the circles still play if their sequence is separate (UNRESOLVED).
  - **(c) Client patch (OD-5).** Add a stop node to the 2834 graph. Consequences: a patch to the shared `KIS-abilities_human.upk`, a lab-load, and signing (OD-6); every tester must update.
  - **(d) Known limitation.** The beam persists until the world changes. The row is recorded in `client-patch-requirements.md` (NM-C12).
- **Recommendation: (a).** It is the only server-authoritative option that ends the beam in all eleven rows, and it needs no client patch. The reconstructed 3.0 s is tied to a seeded value, not invented. Verify it in the lab before any claim.

---

## Wave C3: `npc-combat-master/c3-integration`

- Ops cuts `npc-combat-master/c3-integration` (worktree `nm-c3-int`) from `origin/main`, then runs `git merge --no-ff npc-combat-master/v0-integration` (16fab1d9c, NM-C14a). If the V0 PR has merged by then, cut it from `origin/main` alone.
- C13a runs first. C13b starts after C13a is merged into `c3-integration`.
- One PR (C3), merge order C13a, C13b. It merges after the V0 PR (V0 shares its files) and before any D-wave seed packet (they need `npc_master_events.sql`).

### NM-C13a Presentation rows for BattleWalker 70 and hostile drone 1396

- `Host: windows`. Agent: packet-coder. Wave: C3. Status: Ready once ops cuts `c3-integration` (Depends NM-C02 merged, on `origin/main`; NM-C14a via the base).
- Branch `npc-combat-master/c13a-cnn-body-rows`, worktree `nm-c13a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c13a-cnn-body-rows nm-c13a`), integration branch `npc-combat-master/c3-integration`.
- Commit subject: `feat(seeds): attack presentation rows for BattleWalker and drone (NM-C13a)`.
- Test type: live-DB. Findings: NF-07, NF-10, NF-11. Docs rows: Seeds: row comments; Registry: `registry/bindings-mechanical.md` (lines 54, 64, 65). No gameplay doc row: the mechanism is unchanged, and `abilities-and-effects-system.md:276` already describes it.

**Goal.** Author the attack presentation rows that NM-C02 marks `server-row-possible` for BattleWalker 70 (melee and ranged) and the hostile Malfunctioning Drone 1396 (ranged). Create the shared D-wave seed file with its marker blocks (contract C10).

Scope changes from the ledger:

- PRU 4 is dropped (C02 ruling, "Not fixed 1").
- Template 69 is untouched (D-NM13).
- The overrides are NM-C13b.

**Contract excerpt.**

- C3: NM-C13 owns event sets 1618-1623 and sequences 3128-3133. This packet uses 1618-1620 and 3128-3130; 1621-1623 and 3131-3133 stay reserved to C13. Free-id check on `v0-integration`: no `event_sets`, `sequences` or `npc_ability_presentation` row uses them. 1624-1625 and 3134-3135 are C14a's.
- C10, verbatim: "New rows in `db/resources/Events/Seed/npc_master_events.sql` and `db/resources/Entities/Seed/npc_ability_presentation.sql` go inside the packet's own block: `-- NM-D07 begin (owner NM-D07; ids per contract C3)` / `-- NM-D07 end`. NM-C13 creates `npc_master_events.sql` with its `\ir resources/Events/Seed/npc_master_events.sql` include in `db/database.sql` after the `creature_v2_events.sql` include (line 374), and empty marker blocks for NM-C14, D07, D08, D09, D10, D12, D13, D15, D16, D17 and D18 in both files. A packet that runs before NM-C13 merges, and every packet NM-C13 made no block for (the K packets and NM-E11..E15), appends its own block at the end of the file in the same marker form. No packet edits another packet's block. Every new row has a live-DB test that it loads and is returned for its (template, ability). Rows cite their registry row."
- C02 f6, from `registry/bindings-mechanical.md:64-65` and line 50 (the 1396 body is that of 69, line 54):
  - The shared shape is `sequences` event_id 1001, kismet_script_name `KIS-abilities_human.KIS-SA_Effect_Source`, and `sequences_nvp` `sAnimOneShot` = clip, `useAnims` = `1` (the shape of `creature_v2_events.sql` 3123/3124).
  - Playback rests on the BodySets cache rule (`CachedNodeNames` = [Playback]), which is STRONGLY INFERRED.

**Rows.**

| Set | Set name | Sequence | Template / ability | Clip (`sAnimOneShot`) | Registry row | Evidence |
|---|---|---|---|---|---|---|
| 1618 | `BattleWalker Drone Strike source` | 3128 | 70 / 1186 | `MAttack` | `bindings-mechanical.md:64` (`MOB_BattleWalker.upk` `BattleWalker_Anim` export 36, 1.100 s) | clip ORIGINAL CLIENT VERIFIED; pairing with 1186 RECONSTRUCTED |
| 1619 | `BattleWalker Drone Ranged source` | 3129 | 70 / 1216 | `RAttack1` | `bindings-mechanical.md:65` (export 41, 2.100 s; alternates `RAttack2`/`RAttack3` not used) | clip ORIGINAL CLIENT VERIFIED; pairing RECONSTRUCTED |
| 1620 | `Malfunctioning Drone Drone Ranged source` | 3130 | 1396 / 1216 | `Attack2` | `bindings-mechanical.md:50,54` (`MOB_Goauld_Drone.upk` `Combat` export 26, 1.167 s) | clip ORIGINAL CLIENT VERIFIED; pairing RECONSTRUCTED |

**Files.**

- New `db/resources/Events/Seed/npc_master_events.sql`. Contents:
  - the line `SET search_path = resources, pg_catalog;`;
  - a header comment naming contract C3/C10 and NM-C13;
  - the block `-- NM-C13 begin (owner NM-C13; ids per contract C3)` ... `-- NM-C13 end` holding the rows;
  - empty blocks `-- NM-<id> begin (owner NM-<id>; ids per contract C3)` / `-- NM-<id> end` for C14, D07, D08, D09, D10, D12, D13, D15, D16, D17 and D18, in that order.
- `db/resources/Entities/Seed/npc_ability_presentation.sql`: append the same marker blocks at the end, with C13's three presentation rows in the NM-C13 block. The existing rows are untouched.
- `db/database.sql`: one line, `\ir resources/Events/Seed/npc_master_events.sql`, directly after line 374 (`\ir resources/Events/Seed/creature_v2_events.sql`).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` (222 lines on `v0-integration`; it stays under 320).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/presentation_binding.rs`: `map.len()` 6 → 9; three new `assert_eq!` lines; the doc comments.
- `docs/analysis/npc-combat-master/registry/bindings-mechanical.md`: line 54, and the fix-route cell (third-from-last column) of rows 64 and 65.

**Steps.**

1. Seed rows. Follow the `creature_v2_events.sql` 3134 shape, with an evidence comment line above every `INSERT`. For each set:
   - `INSERT INTO event_sets (event_set_id, name) VALUES (<set>, '<name>');`
   - `INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (<seq>, 1001, 'KIS-abilities_human.KIS-SA_Effect_Source');`
   - `INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (<set>, <seq>);`
   - `INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (<seq>, 'sAnimOneShot', '<clip>');`
   - `INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (<seq>, 'useAnims', '1');`

   Each comment reads, for example, `-- RECONSTRUCTED (NM-C13, registry/bindings-mechanical.md:64): BattleWalker MAttack, export 36, 1.100 s; pairing with 1186 reconstructed`.
2. Presentation rows (NM-C13 block), each with a comment of the form `-- RECONSTRUCTED (NM-C13): BattleWalker (t70) Drone Strike plays set 1618, not the humanoid set 300 (D-NY2, D-NY4)`:
   - `INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (70, 1186, 1618);`
   - `INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (70, 1216, 1619);`
   - `INSERT INTO npc_ability_presentation (template_id, ability_id, event_set_id) VALUES (1396, 1216, 1620);`
3. Edit `db/database.sql` as listed in Files.
4. In `roster/presentation.rs`, add the constants `BATTLEWALKER_MELEE: u32 = 340_276`, `BATTLEWALKER_RANGED: u32 = 340_277` and `HOSTILE_DRONE: u32 = 340_278`. They are free: 340_270..275 are used here and 340_316/340_330 elsewhere. Then add four tests:
   - `live_db_npc_master_sets_resolve`: the shape of `live_db_creature_v2_sets_resolve` (line 108) for (1618, 1001) → 3128, (1619, 1001) → 3129 and (1620, 1001) → 3130.
   - `live_db_battlewalker_strike_sends_sequence_3128`: `first_sequence(&pool, 70, BATTLEWALKER_MELEE, 1.5, true)` equals `Some(3128)`.
   - `live_db_battlewalker_ranged_sends_sequence_3129`: template 70 at 8.0 m, stationary, equals `Some(3129)`.
   - `live_db_hostile_drone_ranged_sends_sequence_3130`: template 1396 at 8.0 m, stationary, equals `Some(3130)`.

   Use the shape of `live_db_lenny_strike_sends_sequence_3135`.
5. In `presentation_binding.rs`, change `map.len()` to 9 and add `assert_eq!(map.get(&(70, 1186)), Some(&1618), "BattleWalker Drone Strike")`, `(70, 1216) → 1619` and `(1396, 1216) → 1620`. Add NM-C13 to both doc comments.
6. Registry:
   - On line 54, append ` NM-C13 authors the 1396 attack row only: set 1620, sequence 3130 (template 69 untouched, D-NM13). TEST ONLY / NOT TESTED LIVE.`
   - In rows 64 and 65, append ` Authored: NM-C13, set 1618 / sequence 3128` (row 64), or `set 1619 / sequence 3129` (row 65), `; TEST ONLY / NOT TESTED LIVE.` to the fix-route cell.
   - The status cell stays `server-row-possible`.

**Stop conditions.** Return `blocked` with the observed value in each of these cases:

- `first_sequence` for 70 at 1.5 m does not pick 1186 (for example, it picks 1216);
- 70 at 8 m does not pick 1216;
- 1396 at 8 m returns anything but 3130;
- the D05-F1 drone test (`corrective/drone_1396_cast.rs`, if it is on the branch) turns red.

Do not change a distance or an assertion to make a test pass.

**Test and revert proof.** Delete the `(70, 1186, 1618)` presentation row and reload through the live-DB lane. `live_db_battlewalker_strike_sends_sequence_3128` and `live_db_npc_ability_presentation_loads` must fail. Restore the row.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell --all-targets -- -D warnings`
3. `pwsh tools/build-lane/live-db-test.ps1 presentation`
4. `pwsh tools/build-lane/live-db-test.ps1 drone_1396`, if that test exists on the branch.

**Acceptance.**

- The three rows load and are returned for their (template, ability).
- The C10 marker blocks exist in both files.
- Template 69 and the existing rows are unchanged.
- The registry notes are added.
- Results are marked TEST ONLY / NOT TESTED LIVE; probe lines are for NM-V03 (`bindings-mechanical.md` § 5).

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13a;`. First step: `git merge --ff-only npc-combat-master/c3-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`; live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Never edit `crates/cell-combat/src/cell/service/npc_ai/fight.rs`, `death/mod.rs`, `crates/cell/src/cell/service/tests/npc_ai/mod.rs`, `creature_v2_events.sql`, or `crates/resources/src/base/sequence_overrides*.rs` (NM-C13b's).
4. Seeds are the source of truth: no `db/scripts/` migration, no one-off UPDATE. The live-DB lane reloads this worktree's own database (`sgw_nm_<wt>`). Every seed change is guarded by a live-DB test that fails when the row is removed; prove it and name the test.
5. Log rows pair every numeric id with its name, or carry `// nt:id-only <reason>`. Never bless `unpaired_id_baseline.txt`.
6. No damage, Health, cooldown, level or difficulty change. Use only ids 1618-1620 and 3128-3130. No generic substitution: an unknown clip, name or ability stays UNRESOLVED (D-NY2). No row for template 69 (D-NM13) or PRU 4.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Docs are CRLF. After editing the registry, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700.
10. Every claim in your report, and every seed comment, carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13a\.claude\reports\npc-combat-master\NM-C13a-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C13a <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-C13b Sequence overrides for 3128-3130

- `Host: windows`. Agent: packet-coder. Wave: C3. Status: BlockedDependency until NM-C13a is merged into `c3-integration`.
- Branch `npc-combat-master/c13b-overrides`, worktree `nm-c13b` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c13b-overrides nm-c13b`), integration branch `npc-combat-master/c3-integration`.
- Commit subject: `feat(resources): sequence overrides for the NM-C13 rows (NM-C13b)`.
- Test type: unit, which reads the seed file. Findings: NF-07. Docs rows: none (a code comment only).

**Goal.** Without an override, the client cannot resolve a new sequence id. Add `SequenceOverride` entries for 3128, 3129 and 3130 that match the seed exactly, as NM-C14a did for 3134/3135.

**Files.**

- `crates/resources/src/base/sequence_overrides.rs` (296 lines): three entries in `SEQUENCE_OVERRIDES`, directly after the C14a 3134/3135 entries.
- `crates/resources/src/base/sequence_overrides_tests.rs` (272 lines): one test.

**Steps.**

1. Add the entries after the comment `// BattleWalker and hostile drone attacks through SA_Effect_Source (NM-C13a): NVPs as seeded in npc_master_events.sql, in seed order.`. For each `(id, clip)` in (3128, `MAttack`), (3129, `RAttack1`), (3130, `Attack2`):

   ```rust
   SequenceOverride {
       sequence_id: <id>,
       event_id: 1001,
       kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source",
       nvps: &[("sAnimOneShot", "<clip>"), ("useAnims", "1")],
   },
   ```

2. Add the test `nm_c13_overrides_carry_their_seeded_nvps`. Copy `nm_c14a_overrides_carry_their_seeded_nvps`, with these changes: `seeded_nvps("npc_master_events.sql")`; ids `[3128, 3129, 3130]`; script `KIS-abilities_human.KIS-SA_Effect_Source`; `rows.len() == 2`; message "seeds two NVPs".
3. If the seed's NVP order differs from the order above, the seed wins: match it.

**Test and revert proof.** Delete the 3129 entry and run the filter. The new test must fail ("sequence 3129 must be overridden"). Restore the entry.

**Lane, in order.**

1. `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-resources`
2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-resources --all-targets -- -D warnings`
3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-resources sequence_overrides`

**Acceptance.** Three overrides match the seed. Every existing override test is still green.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13b`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13b;`. First step: `git merge --ff-only npc-combat-master/c3-integration`; if it is not a fast-forward, or `db/resources/Events/Seed/npc_master_events.sql` is missing, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground, in the order under **Lane**. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the two files listed under **Files**. If the work needs another file, stop and return `blocked` naming it. Never edit any seed file.
4. The change needs a test that fails when it is reverted; prove it (see above) and name the test.
5. Comments name ids together with their names (sequence id and clip).
6. No change to any other override. No generic substitution.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. This packet has no doc edits. Never touch `docs/gap-analysis*`, `docs/project-status.md` or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700.
10. Claims in your report carry an evidence class and a status label (as in NM-C13a rule 10). Mark results `TEST ONLY / NOT TESTED LIVE`.
11. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c13b\.claude\reports\npc-combat-master\NM-C13b-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-C13b <done|blocked|failed> <commit-sha|-> <report-path>`.

---

## Wave D2: NM-D09 split

What is already handled elsewhere:

- **Aim late.** Owned by NM-A10 (the aim gate, merged).
- **Hit intermittent.** C11 shows full server coverage for template 1395: A559 hits sequences 313-317 and A595 hits 348-352. So intermittency is client-side, or comes from the unidentified stance set (`bindings-humanoid.md:50`). STRONGLY INFERRED; lab row V04-2.
- **Audio not synchronous.** Moves to NM-A15 (cast schedule) and NM-D18.

What is left for D09 is the shot animation. A02 shows that the 559 cast sends set 3's Source sequence (seq 3, event 1001, `KIS-SA_Sing_Source`) in the launch pass. So the gap is not a missing send, and it is not known which row, if any, would fix it. D09a finds out; D09b writes the rows.

### NM-D09a SMG stance and shot trace for BS_HumanMale (1395, 24, 10)

- `Host: windows`. Agent: game-archaeology-specialist (docs only). Wave: D2. Status: Ready (Depends NM-A02, NM-A10, NM-C04, NM-C11 merged: all are on `origin/main`).
- Branch `npc-combat-master/d09a-smg-stance-trace`, worktree `nm-d09a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d09a-smg-stance-trace nm-d09a`), integration branch `npc-combat-master/d2-integration`. Ops cuts that branch from `origin/main` and merges D11 first (`dispatch-list-1.md:59`).
- Commit subject: `docs(npc-combat-master): SMG stance and shot trace for the armed human (NM-D09a)`.
- Test type: none (RE, docs). Findings: NF-01, NF-07. Docs rows: Registry `registry/bindings-humanoid.md`; a new worknote; one memory note.

**Goal.** Answer `bindings-humanoid.md` open item 1 (line 76; owner NM-D09) and rows 22, 49, 50, 58 (Att) and 69. Then give a verdict on what, if anything, the server can send so that 1395 visibly fires.

**Contract excerpt.**

- Registry status values: `server-row-possible` (exact f6 values given), `exists-plays-today` (no row needed), `client-patch`, `unresolved`.
- C15: a negative needs the list of sources read, plus `not-searched-exhaustively` where that applies.
- Memory `weapon-source-kismet-ny04.md` says:
  - Sing/Burst/Melee/Beam_Source start on event 1001 and are gated by `ComponentSlotData` on the Source's `Weapon` KismetData.
  - `KD_WP-Human` (the SMG's KD) carries every Sing key.
- 1395 wears `WP-Human.WP_SMG_1A`, ability set 366 (559, 595), template event set 570, spawn 14360.
- The NY-22a `getAmmoType=false` NVP is already sent (`npc_weapon_nvps.rs`).

**Questions, in order.** Stop at the first one that settles the verdict.

1. Which AnimSet and stance in `HM_Animation.upk` does `BS_HumanMale` use with `WP_SMG_1A`? Read the BodySet's `BodyStances` and the weapon's stance or KD keys.
2. In that stance, what is the shot clip (name, export number, length), and what are the hit clips (`sHit`, `cHit`, `sHitS`, `cHitS` present or not)?
3. Does `KIS-SA_Sing_Source` (seq 3's script) play that clip through the `Weapon` KD's `ComponentSlotData`, on a pawn whose weapon component is attached? Is there a precondition the server controls, such as an NVP, the weapon's item id in the entity's visible equipment, or the stance state?
4. Verdict for each of 1395, 24 and 10:
   - **`exists-plays-today`:** say which server state must hold.
   - **`server-row-possible`:** give the exact f6 (event_id, kismet_script_name, every NVP name and value) for D09b.
   - **`client-patch`:** route to NM-C12.
   - **`unresolved`:** give the sources read.

**Method.**

- Packages are in `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character\` (`BS_HumanMale.upk`, `HM_Animation.upk`, `WP-Human.upk`) and `...\Packages\KIS-abilities_human.upk`.
- Read them with `python -I tools/upk_parser.py "<package>" --exports 0` (no compile).
- Use a `crates/upk/src/bin` tool (`upk_info`, `extract_kismet`, `extract_actors`) only through `pwsh tools/build-lane/lane.ps1 cargo run -p <crate> --bin <tool> -- <args>`.
- **No Ghidra.** The SGW project is single-session and C07/C06b use it. If an answer needs the binary, record it as UNRESOLVED with the address or question, and the verdict for D09b falls back to `unresolved`.
- Grep `.claude/agent-memory/game-archaeology-specialist/` before reading packages.

**Files.**

- `docs/analysis/npc-combat-master/registry/bindings-humanoid.md`: rows 22, 49, 50, 58 (Att column only; NM-D18 keeps its part) and 69, and open item 1 (line 76). Cells only, no new columns.
- New `docs/analysis/npc-combat-master/worknotes/nm-d09a-smg-stance.md` (under 200 lines; sections Questions, Findings with evidence, Verdict per template, f6 for D09b, Sources read, Open items).
- New `.claude/agent-memory/game-archaeology-specialist/smg-stance-nm-d09a.md`, plus one index line in that folder's `MEMORY.md` (X3: merge after the C1 and C2b PRs).

**Acceptance.**

- Every one of the five registry rows has a verdict from the four statuses, with evidence class and sources.
- Any `server-row-possible` verdict gives f6 values a coder can paste.
- Open item 1 is either closed or restated with the next source.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a;`. First step: `git merge --ff-only origin/main`; if it is not a fast-forward, return `blocked`.
2. No code change. Any compiling cargo call (only for a `crates/upk` tool) goes through `pwsh tools/build-lane/lane.ps1`, in the foreground. Never type `cargo` without the lane.
3. Edit only the files listed under **Files**. Never edit `registry/roster-owners*.md` (NM-E17), any other registry, or a seed.
4. Never copy, commit or rehost client files. Quote export names, numbers and lengths only.
5. Ids pair with names everywhere (template id and name, ability id and name, export number and name).
6. No generic substitution: an unidentified stance or clip stays UNRESOLVED (D-NY2). Do not pick an SMG clip by similarity.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path. No IPs, credentials or account names in the memory note.
8. Docs are CRLF. After writing each doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `docs/analysis/npc-combat-master/evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
9. File caps: soft 500 lines, hard 700.
10. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). Nothing is live-verified.
11. At about 40k working tokens, stop. Commit what is settled, and return `blocked` with the remaining questions listed. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-d09a\.claude\reports\npc-combat-master\NM-D09a-coder.md` (sections: Summary, Findings, Verdicts, Sources read, Open items). Return exactly one line: `NM-D09a <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-D09b Armed human presentation rows (BlockedEvidence on NM-D09a)

- `Host: windows`. Agent: packet-coder. Wave: D2. Status: **BlockedEvidence**: it waits on NM-D09a's verdict and on the C3 PR having merged (`npc_master_events.sql` with the `-- NM-D09` block). This is not an owner decision.
- Branch `npc-combat-master/d09b-armed-human-rows`, worktree `nm-d09b`, integration branch `npc-combat-master/d2-integration`.
- Commit subject: `feat(seeds): armed human shot presentation (NM-D09b)`.
- What is fixed now:
  - ids 1640-1643 / 3150-3153 (C3), in the `-- NM-D09` block of both seed files;
  - the live-DB test shape of NM-C13a step 4 in `roster/presentation.rs`, with a spawn constant from 340_279 up;
  - overrides in `sequence_overrides.rs` with a test reading `seeded_nvps("npc_master_events.sql")`;
  - the rules block of NM-C13a, with paths changed to `nm-d09b` and the base to `d2-integration`.
- The architect writes rows, values, files and tests at gate from D09a's f6.
- If D09a's verdict is `exists-plays-today`, `client-patch` or `unresolved`, D09b closes:
  - **`exists-plays-today`:** D09b closes with no rows. D09a returned this verdict for 1395, 24 and 10 with no f6 (`worknotes/nm-d09a-smg-stance.md`, "f6 for D09b"). Ids 1640-1643 and 3150-3153 stay reserved and unused. If the lab (V04-2) shows no recoil, re-spec against that observation.
  - **`client-patch`:** it goes to NM-C12 / K.
  - **`unresolved`:** Known limitation, with lab row V04-2.

---

## Ledger notes for the coordinator

1. **A11.** Replace the R1-ruling test list (`waveR1.md:64`; ledger line 208) with the one in this report.
   - Items 55 and 21 fire their RANGED binding under the quoted legacy lines.
   - The melee-only items are 2699 and 3325.
   - The revert proof uses 2699, not 55.
   - **V01-5a** must use item 2699 'Fists' or 3325 'Combat Knife' to exercise the melee fallback. Items 55 and 21 would fire ranged.
2. **Follow-up, not cut.** Legacy armed `BSF_AutoCycling` on this right-click (`SGWPlayer.py:1176-1178`). `auto_cycle.rs:41-45` still selects only the RANGED binding, so the auto-cycle loop with a melee-only weapon fires nothing after the first swing (STRONGLY INFERRED). If V01-5c (ten repeated attacks) shows that, the architect cuts NM-A24.
3. **A12.** Split into A12a (Ready) and A12b (BlockedDecision OD-10). Add OD-10 to `owner-decisions.md` and the README decision list, using the question, options and recommendation above. NM-D08's Depends reads NM-A12b. The NM-C12 pending row is in A12a's worknote.
4. **C13.**
   - Split into C13a and C13b, both in one C3 PR.
   - PRU is dropped (C02 ruling, "Not fixed 1"). The commit subject drops "and PRU".
   - The Files list gains `presentation_binding.rs`, `sequence_overrides*.rs` and `bindings-mechanical.md`.
   - The base is `c3-integration` = `origin/main` + `v0-integration`.
5. **D09.** Split into D09a (Ready, RE) and D09b (BlockedEvidence). The aim, hit and audio parts move to NM-A10 (done), V04-2 and NM-A15/D18, as stated above.
6. **Wave A5 (new).** It replaces the obsolete A3 home for A11 and A12: `a5-integration`, one PR. NM-A14 still has no wave (`dispatch-list-1.md:83`). It can ride A5 as a docs packet if the link-line conflict X1 with A17 allows, or ship as its own PR.
