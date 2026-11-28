# NPC combat V1.2: work packets, gate NY-20 and waves 3-7

Ledger: [README.md](README.md). The dispatch rules, rules R1-R12 and contract C1-C8 are in [work-packets.md](work-packets.md); every packet here carries them. Packets marked **(NY-20 fills)** have a fixed scope, files and tests, but the gate writes their final Do steps from the research. Do not dispatch one until NY-20 has.

## Gate NY-20: re-slice waves 3-4 from the research

- **Agent:** architect. **Depends:** NY-03..NY-09 integrated, and NY-10 saved (or the owner declined the lab, recorded as such).
- **Writes:**
  - this file: the final Do steps for NY-21..NY-26 and NY-31..NY-36; it cancels any reserved packet not needed (status `Cancelled`, with the reason);
  - README: new findings rows with classes, the packet table and any new BlockedDecision;
  - `docs/analysis/npc-combat-v2/README.md`: one architect note listing which NR packets wait for or reuse which NY fix (README § Coordination). This is the only edit NY makes to another campaign's folder.
- **Decides:**
  1. The NY-22 shape, from NY-04, NY-05 and NY-10. Possible shapes: `onTargetUpdate` on aggro; `onMeleeRangeUpdate`; Begin 1000 and the charge events 1003+ for 559; NVPs on the NPC `onSequence`; or a client-patch-only gap (D-NY9).
  2. Whether NY-23 is needed (NY-03 Q4). Changing EffectID away from `cast_id` breaks the AB-T1 cast correlation, so a change needs a replacement correlation key or a BlockedDecision.
  3. Whether NY-21's 2008-on-`RC_NONE` rule holds (NY-03 Q6).
  4. The ScavDog NVP list for NY-31 (NY-06), and whether 1433's other casters get rows in 1610-1619 or stay unbound (NR-22..25).
  5. Whether the D-NY3 rule needs a line-of-sight clause the None path does not already give (NY-09 item 7).
- **Return:** one line, `NY-20 done - <path of this file>`.

---

## Wave 3: shared runtime and shared bindings (6 packets)

Merge order: NY-21, NY-23, NY-24, NY-22, NY-25, NY-26. If NY-22 edits `use_ability/sequence.rs`, it starts from an integration head that already contains NY-24; NY-24 edits the same file. NY-21 and NY-23 both touch `damage_apply/`, but not the same file. The wave review covers all six on `npc-combat-all`; its fix notes go to one fresh packet-coder there.

### NY-21 Effect phase sequences 2000/2001/2007/2008

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-11 merged, NY-20. **(NY-20 fills the hook points.)**
- **Branch:** `npc-combat-v1-2/NY-21-effect-phase-sequences`. **Worktree:** `ny-21`.
- **Commit:** `fix(combat): play effect init, removed and pulse sequences (NY-21)`
- **Legacy source:** `deprecated/python/cell/AbilityManager.py:304-308,330-332,445-474`. These are EARLIEST LEGACY DATA.
- **Files:**
  - new `crates/cell-combat/src/cell/abilities/damage_apply/effect_phase.rs` (at most 150 lines; one `mod` line in `damage_apply/mod.rs`);
  - the hook points NY-20 names. Candidates: `damage_apply/pulse_registration.rs` (51 lines) and the timed-effect apply and expire path (grep `timed_effect`);
  - new `damage_apply/effect_phase_tests.rs` (one `#[cfg(test)] mod` pair in `mod.rs`). That makes 3 lines in `mod.rs` in total, so it stays under 700;
  - `corrective/phase_sequences.rs`;
  - `docs/architecture/abilities-and-effects-system.md`, extending the NY-11 subsection.
- **Do:** call `plan_effect_sequences` with the event, then `send_effect_sequences(.., "effect_phase", ..)` (C7). Send Init 2000 when a timed or pulsed effect lands, Pulse Begin 2007 and Pulse End 2008 on each pulse, and Removed 2001 on removal or expiry. Never send these for a one-shot damage effect: the hit event covers it.
- **Tests:** unit, in the `hit_sequence_tests` shape, with sentinel sets. A pulsed effect sends 2007 then 2008 per pulse; expiry sends 2001; a one-shot hit sends none of them. Revert proof: removing each hook call fails its test. Live-DB, in `corrective/phase_sequences.rs`: every Z12 effect with `pulse_count > 1` resolves its 2007 row, or is pinned empty with a comment.
- **Lane:** fmt, clippy (`-p cimmeria-cell-combat`, `-p cimmeria-cell`); `nextest run -p cimmeria-cell-combat damage_apply`; `nextest run -p cimmeria-cell corrective`; `live-db-test.ps1 live_db_z12_effect_phases`.
- **Docs:** the "Abilities, effects" row.
- **Rules:** R1-R3, R5-R8, R10, R11.

### NY-22 Ranged weapon FX: the shared fix

- **Agent:** rust-gameserver-dev. Its shape depends on three research packets, so it goes to a domain agent. **Host:** windows. **Depends:** NY-20. **(NY-20 fills.)**
- **Branch:** `npc-combat-v1-2/NY-22-ranged-weapon-fx`. **Worktree:** `ny-22`.
- **Commit:** `fix(combat): NPC weapon sequences get the inputs the client needs (NY-22)`
- **Scope:** the server-side inputs NY-04 and NY-05 list under `## Server inputs`, for every NPC with a `WP-*` component. That covers the Z12 NID (559) and Jaffa (584), plus the NR-12 firearm humans. It is not per-creature.
- **Files:** NY-20 names them. New logic goes in new files under `crates/cell-combat/src/cell/service/npc_ai/` or `use_ability/`, never in `fight.rs` beyond 3 lines. The test file is `corrective/ranged_fx.rs`.
- **Tests:** a unit test per input (the message is sent, in order, before the first Ability_End to a witness), and a live-DB test that the Z12 NID and Jaffa get it. Revert proof: removing the send fails the unit test.
- **Docs:** the "Wire format" rows if a message is newly sent (`docs/protocol/client-method-dispatch-table.md` notes); `docs/reverse-engineering/findings/npc-attack-presentation.md` § Open questions (the stance answer); `docs/architecture/negative-logging-convention.md` for any new row.
- **Rules:** R1-R3, R5-R8, R10-R12.

### NY-23 `onEffectResults` EffectID and ResultCode (conditional)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-03, NY-20 (NY-20 may cancel it or turn it into a BlockedDecision). **(NY-20 fills.)**
- **Branch:** `npc-combat-v1-2/NY-23-effect-results-ids`. **Worktree:** `ny-23`.
- **Commit:** `fix(combat): onEffectResults carries the client's effect id (NY-23)`
- **Files:** `damage_apply/hit_wire.rs`; `damage_apply/wire_rows_tests.rs` (it pins `effect_seq` today, so the test changes by design); `docs/architecture/abilities-and-effects-system.md`.
- **Tests:** `wire_rows_tests` is updated to the NY-03 value. Add a new test that the cast correlation key (AB-T1) survives on its new field.
- **Lane:** fmt, clippy and `nextest run -p cimmeria-cell-combat damage_apply`.
- **Rules:** R1-R3, R5, R7, R8, R10, R11.

### NY-24 Per-template presentation binding (D-NY4)

- **Agent:** rust-gameserver-dev. Schema, loader, space-manager field and lookup together come to about 50k tokens. **Host:** windows. **Depends:** D-NY4 (owner), NY-20.
- **Branch:** `npc-combat-v1-2/NY-24-presentation-binding`. **Worktree:** `ny-24`.
- **Commit:** `feat(combat): per-template ability presentation binding (NY-24)`
- **Files (if D-NY4 takes the recommendation):**
  - new `db/resources/Entities/Tables/npc_ability_presentation.sql`: `CREATE TABLE resources.npc_ability_presentation (template_id integer NOT NULL REFERENCES resources.entity_templates, ability_id integer NOT NULL REFERENCES resources.abilities, event_set_id integer NOT NULL REFERENCES resources.event_sets, PRIMARY KEY (template_id, ability_id));`. Check the referenced table and column names against the sibling Tables files;
  - new `db/resources/Entities/Seed/npc_ability_presentation.sql` (a header comment, no rows; NY-31 adds the first);
  - `db/database.sql`: two `\ir` lines, the table next to the other Entities tables and the seed after `straegis_titan_events.sql` (about line 364);
  - new `crates/cell-catalog/src/cell/spawner/ability_presentation.rs`: `pub async fn load_npc_ability_presentation(pool: &PgPool) -> Result<HashMap<(i32, i32), i32>, sqlx::Error>`, re-exported next to `load_event_set_sequences`;
  - the `SpaceManager` field `ability_presentation: HashMap<(i32, i32), i32>` (find the struct with `rg "pub sequence_map" crates`), filled where `crates/cell/src/cell/service/startup.rs:449` fills `sequence_map`;
  - `use_ability/sequence.rs`: in `play_ability_sequence`, when the caster is an NPC whose `(template_id, ability_id)` has a row, use that event set, and emit the C6 `presentation_override` debug row. The new logic goes in a new `use_ability/presentation.rs` (`pub(super) fn presentation_event_set(space_mgr, caster_id, ability_id, default: Option<i32>) -> Option<i32>`); `sequence.rs` grows by at most 4 lines;
  - tests: new `use_ability/tests/presentation_override.rs` and `corrective/presentation_binding.rs`.
- **Tests:**
  - unit: an NPC of sentinel template `0x7000_0010` with a row `(0x7000_0010, 592) -> 0x7000_0020` sends the 0x7000_0020 set's Ability_End sequence, while another NPC casting 592 sends the ability's own set. Revert proof: dropping the lookup fails the first assertion.
  - live-DB: `live_db_npc_ability_presentation_loads` (the table exists and loads; zero rows until NY-31).
- **Lane:** fmt and clippy on `cimmeria-cell-catalog`, `cimmeria-cell-combat` and `cimmeria-cell`; `nextest run -p cimmeria-cell-combat use_ability`; `nextest run -p cimmeria-cell corrective`; `live-db-test.ps1 live_db_npc_ability_presentation_loads` and `live_db_seed_sequences`.
- **Docs:** `docs/architecture/abilities-and-effects-system.md` (the "Abilities, effects" row); `db/README` or the schema doc that lists resources tables, if one does (the "schema" row of the doc-update map).
- **Rules:** R1-R8, R10, R11.

### NY-25 Attacker-name seeds

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-07; D-NY5 for the templates whose client has no text.
- **Branch:** `npc-combat-v1-2/NY-25-attacker-names`. **Worktree:** `ny-25`.
- **Commit:** `fix(seeds): NPC templates carry a client name (NY-25)`
- **Files:**
  - `db/resources/Entities/Seed/entity_templates.sql`: the rows for templates 4 and 76, and for 70, 72, 207 and 220 per NY-07 `## Seed for NY-25`;
  - `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql`: template 1569;
  - `corrective/names.rs`.
- **Do:**
  1. Where NY-07 found a client text (for example t4 -> 6968), set `name_id` to it. Put the C4 `EVIDENCE` comment above the row.
  2. Where D-NY5 chose a literal, set `name` with the C4 `RECONSTRUCTED` comment.
  3. Where D-NY5 chose blank, change nothing and list the template in the report.
  4. Change no other column.
- **Tests:** live-DB `live_db_z12_templates_have_a_combat_log_name`. Each of templates 24, 4, 76, 1380 and 1381 has a non-zero `name_id` pinned to its NY-07 value, or a non-empty literal `name`. Revert proof: restoring 7599 on t4 fails it. Also `live_db_nameless_combatants_follow_d_ny5`, pinning the rest.
- **Lane:** fmt, clippy and `nextest run -p cimmeria-cell corrective`; `live-db-test.ps1 live_db_z12_templates_have_a_combat_log_name`; `live-db-test.ps1 live_db_debug_area` (the lineup guards).
- **Docs:** `unpaired_id_baseline.txt` only if the guard asks for it (the "Pairing ID fields" row).
- **Rules:** R1-R4, R7, R10, R11.

### NY-26 Tactical range for ranged-capable NPCs (D-NY3)

- **Agent:** packet-coder. **Host:** windows. **Depends:** D-NY3 (owner), NY-09, NY-20.
- **Branch:** `npc-combat-v1-2/NY-26-tactical-range`. **Worktree:** `ny-26`.
- **Commit:** `fix(npc-ai): hold range while a ranged ability cools down (NY-26)`
- **Root cause (F6):** `choose_npc_ability_within_reach` (`crates/cell-combat/src/cell/service/npc_ai/ability_select.rs:157-194`) falls back at :193 to `choose_npc_ability`, which picks the off-cooldown melee 710 while 584 cools. `fight.rs:195` then takes 710's 3 m reach and chases.
- **Files:** new `crates/cell-combat/src/cell/service/npc_ai/tactical_range.rs` (at most 120 lines; one `mod` line in `npc_ai/mod.rs`); `ability_select.rs` (:193 only, at most 6 lines); `crates/cell/src/cell/service/tests/npc_ai/melee_reach.rs`; `corrective/tactical_range.rs`; `docs/gameplay/npc-ai.md`.
- **Do (the recommended D-NY3; NY-20 amends it if the owner chose otherwise):**
  1. `tactical_range.rs`:
     ```rust
     /// D-NY3 (RECONSTRUCTED; the legacy had no rule): beyond melee reach, an NPC
     /// with a ranged ability that reaches the target waits for it to cool
     /// instead of closing to swing.
     pub(super) fn holds_for_ranged(npc_id: u32, space_mgr: &SpaceManager, target_dist: f32, npc_attack_range: f32) -> bool
     ```
     It returns true only for a non-pet NPC with `target_dist > NPC_MELEE_RANGE` and at least one known ability that passes `pet::ability_allowed` and `titan::ability_allowed`, has a def with `is_ranged`, and has `effective_max_range(..) >= target_dist`. Cooldown is ignored.
  2. `ability_select.rs:193`: `in_reach.or_else(|| if super::tactical_range::holds_for_ranged(npc_id, space_mgr, target_dist, npc_attack_range) { None } else { choose_npc_ability(npc_id, space_mgr) })`. `None` is the existing "all cooling" path in `fight.rs` (about :180-196): the range and line-of-sight logic still run against `NPC_ATTACK_RANGE`, so the NPC holds while the target is in reach and walks in when it has no line of sight. Check this in the test, not by reading.
  3. Inside `NPC_MELEE_RANGE` the D-NC4 melee-first branch is unchanged.
- **Tests:**
  - `melee_reach.rs:182` `out_of_reach_falls_back_to_the_melee_pick_rather_than_holding_fire` is renamed `beyond_melee_reach_a_cooling_ranged_ability_holds_rather_than_closing` and asserts `None`. Its doc names D-NY3.
  - New in `corrective/tactical_range.rs`, using the `reference/jaffa.rs` live-DB shape: (a) a Jaffa Guard (1380) at 15 m with 584 on cooldown stays within 1 m of its start position over 5 passes and casts no 710; (b) once 584 is off cooldown it casts 584; (c) at 2 m it swings 710 (D-NC4). Revert proof: restoring the :193 fallback fails (a).
  - Run every `npc_ai` test: `ability_range.rs`, `melee_reach.rs`, `cover`, `state_machine.rs`.
- **Lane:** fmt and clippy on `cimmeria-cell-combat` and `cimmeria-cell`; `nextest run -p cimmeria-cell npc_ai`; `live-db-test.ps1 tactical_range`.
- **Docs:** `docs/gameplay/npc-ai.md`: a D-NY3 paragraph next to D-NC4, labelled RECONSTRUCTED (the "Per-system game-mechanic docs" row).
- **Rules:** R1-R3, R5, R7, R8, R10, R11.

---

## Wave 4: NPC-specific bindings and AI fixes (6 packets)

These start only after NY-11, NY-21 and NY-22 are integrated (D-NY12). Merge order: NY-34, NY-31, NY-32, NY-33, NY-35, NY-36. The wave review covers all those not cancelled.

### NY-31 ScavDog attack sequence (set 1600, seq 3100)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-02, NY-06, NY-24. **(NY-20 confirms the NVP list.)**
- **Branch:** `npc-combat-v1-2/NY-31-scavdog-attack`. **Worktree:** `ny-31`.
- **Commit:** `feat(seeds): ScavDog bite presentation on Mob Strike (NY-31)`
- **Files:**
  - new `db/resources/Events/Seed/scavdog_events.sql`, in the shape of `straegis_titan_events.sql`: event set 1600 ("ScavDog Mob Strike source"), sequence 3100 (event 1001, `KIS-abilities_human.KIS-SA_Effect_Source`), the `event_sets_sequences` row and the NVP rows from NY-06 `## Seed for sequence 3100`. Expected: `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1=VFX-ScavDog.VFX-Attack` with its socket NVP, and `sfx1=mob_scav/characters/attack` only if NY-06 confirmed the path. C4 `RECONSTRUCTED` comment on every row;
  - `db/database.sql`: one `\ir` line after `straegis_titan_events.sql`;
  - `db/resources/Entities/Seed/npc_ability_presentation.sql`: the row `(76, 1433, 1600)` with its C4 comment;
  - `crates/resources/src/base/sequence_overrides.rs`: one override for 3100 (C2) next to the Titan block;
  - `corrective/scavdog.rs`.
- **D-NY2:** no `abil_hum` sound, no humanoid swing. Set 300's seq 2959 is not reused. If NY-06 left a part UNRESOLVED, leave its NVP out and say so in the seed comment.
- **Tests:** live-DB in `corrective/scavdog.rs`: (a) `live_db_scavdog_mob_strike_binds_set_1600`: the presentation map gives `(76, 1433) -> 1600`, and `sequence_map[(1600, 1001)] == 3100`; (b) a ScavDog cast of 1433 in a fight space sends sequence 3100 and not 346 (the `reference/jaffa.rs` shape, capturing `ON_SEQUENCE`). `every_override_matches_its_seeded_sequence_row` and `live_db_seed_sequences` must pass. Revert proof: dropping the presentation row fails (a) and (b).
- **Lane:** fmt and clippy on `cimmeria-resources` and `cimmeria-cell`; `nextest run -p cimmeria-resources sequence`; `nextest run -p cimmeria-cell corrective`; `live-db-test.ps1 live_db_scavdog` and `live_db_seed_sequences`.
- **Docs:** `docs/reverse-engineering/findings/scavdog-combat-assets.md` § the binding (one paragraph, labelled RECONSTRUCTED).
- **Rules:** R1-R8, R10-R12.

### NY-32 Jaffa ranged residue (reserved)

- **Agent:** packet-coder. **Depends:** NY-22, and NY-50 if it finds a Jaffa-only gap. NY-20 or NY-53 cuts it or cancels it.
- **Branch / worktree / commit:** `npc-combat-v1-2/NY-32-jaffa-ranged`, `ny-32`, `fix(combat): Jaffa staff ranged presentation (NY-32)`.
- **Fixed parts:** tests in `corrective/ranged_fx.rs` (`mod jaffa`). Event sets 1601-1604 and sequences 3101-3109 if a binding is needed (D-NY2: the staff KD's own keys only).

### NY-33 NID SMG residue (reserved)

- **Agent:** packet-coder. **Depends:** NY-22, and NY-50 if needed. NY-20 or NY-53 cuts it or cancels it.
- **Branch / worktree / commit:** `npc-combat-v1-2/NY-33-nid-smg`, `ny-33`, `fix(combat): NID SMG burst presentation (NY-33)`.
- **Fixed parts:** tests in `corrective/ranged_fx.rs` (`mod nid`). Event sets 1605-1609 and sequences 3110-3119. The 559 charge loop (2606/2616/2607) is in scope if NY-04 says the server must send the charge events.

### NY-34 Lieutenant: evidence-backed differences

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-08.
- **Branch:** `npc-combat-v1-2/NY-34-lieutenant`. **Worktree:** `ny-34`.
- **Commit:** `fix(seeds): Debug Area Jaffa Lieutenant wears its own kit (NY-34)`
- **Files:** `db/resources/Entities/Seed/entity_templates_debug_area_reference.sql` (the template 1381 row and its header comment, about lines 7-13); `corrective/lieutenant.rs`.
- **Do:**
  1. Set 1381's `components` to template 159's (the `AR_JM_PT1_PT100PT101PC100PS100` torso), keeping the weapon component.
  2. Apply each other row of NY-08 `## Seed for NY-34`, each with the C4 `EVIDENCE` comment.
  3. Keep level 5, faction 10, respawn 20, `use_cover` and `aggro_radius` 28. They are Debug Area test values (header :7-11).
  4. Change nothing NY-08 marks "no evidence".
- **Tests:** live-DB `live_db_lieutenant_differs_from_the_guard_only_by_evidence`. 1381's components equal 159's, 1380's equal 160's, and every column NY-08 did not list is equal between 1380 and 1381. Revert proof: restoring the PT100 torso fails it. `reference_range_holds_the_four_references` and the V1 `reference/` suite still pass.
- **Lane:** fmt, clippy and `nextest run -p cimmeria-cell debug_area_combat`; `live-db-test.ps1 live_db_lieutenant` and `live_db_debug_area_reference_rows_load`.
- **Docs:** none here; NY-40 updates `docs/content/debug-area.md` Z12 and the stale `reference-npc-presentation.md:236-237`.
- **Rules:** R1-R4, R7, R10, R11.

### NY-35 AI fix 1 from the NY-09 audit (reserved)

- **Agent:** packet-coder. **Depends:** NY-09, NY-20, NY-26 (both touch `npc_ai/`). NY-20 copies the spec from `ai-audit.md` § Packets or cancels it.
- **Branch / worktree / commit:** `npc-combat-v1-2/NY-35-ai-fix-1`, `ny-35`, `fix(npc-ai): <audit item> (NY-35)`.
- **Fixed parts:** tests in `corrective/ai_audit.rs` (`mod fix_1`); docs in `docs/gameplay/npc-ai.md`; new logic only in new files (R5: `fight.rs` grows by at most 3 lines).

### NY-36 AI fix 2 from the NY-09 audit (reserved)

- Same as NY-35, with `mod fix_2`, branch `npc-combat-v1-2/NY-36-ai-fix-2`, worktree `ny-36`. It depends on NY-35.

---

## Wave 5: checklist and regression (2 packets)

### NY-40 Debug Area UAT checklist and RE index rows

- **Agent:** packet-coder (docs only). **Host:** windows. **Depends:** waves 3-4 integrated, NX-16 and NR-15 merged into the integration branch.
- **Branch:** `npc-combat-v1-2/NY-40-uat-checklist`. **Worktree:** `ny-40`.
- **Commit:** `docs(npc-combat): V1.2 Z12 UAT checklist (NY-40)`
- **Files:**
  - new `docs/analysis/npc-combat-v1-2/uat-checklist.md`;
  - `docs/content/debug-area.md`: the Z12 section only;
  - `docs/reverse-engineering/findings/README.md` and `docs/reverse-engineering/README.md`: one index row per NY finding (NY-03..NY-08);
  - `docs/reverse-engineering/findings/reference-npc-presentation.md:236-237` (the stale Jaffa weapon rows);
  - `docs/gameplay/npc-combat-references.md`: the Z12 presentation and tactical rows.
- **Do:** in the checklist, one row per Definition-of-Done item (findings file §9) per Z12 creature: ranged and melee attack animation, weapon projectile and particles, attack sound, hit reaction (normal, crit, glancing, miss), attacker name, combat state transitions, tactical range, aggro, disengage, leash and return, death, loot and respawn. Each row has the setup (stand-off distance, `/gm` commands, the G4 refill by death), the expected result, the evidence (C8: screenshot, client row, server row), the class, and the NY packet. Add a "Lab (NY-50/51)" column and an "Owner retest (NY-52)" column. List every UNRESOLVED row with its blocker.
- **Lane:** none. R6 on every file.
- **Docs:** the "UAT steps" and "New RE finding" rows (`unified-uat.md` waits for NY-61, R9).
- **Rules:** R1, R3, R6, R8, R9, R11.

### NY-41 Regression sweep and registry results

- **Agent:** packet-coder. **Host:** windows. **Depends:** waves 3-4 integrated.
- **Branch:** `npc-combat-v1-2/NY-41-regression`. **Worktree:** `ny-41`.
- **Commit:** `test(npc-combat): V1.2 regression sweep (NY-41)`
- **Files:** `corrective/regression.rs`; `docs/analysis/npc-combat-v1-2/evidence-registry.md` (`## Runtime results` and the runtime rows of each table).
- **Do:**
  1. Add `live_db_v1_z12_contract_holds`. The Z12 rows keep their V1 templates, tags, respawn 20 s, aggression and loot tables; their ability sets are unchanged (NX-20's `v1_regression.rs` pins the set ids; this adds the presentation and name facts NY changed, as pinned values).
  2. Run the full suites and record each result in the registry: `nextest run -p cimmeria-cell debug_area_combat` (V1 `reference/`, NX `creatures/`, NR `roster/`, NY `corrective/`); `-p cimmeria-cell npc_ai`; `-p cimmeria-cell-combat damage_apply`; `-p cimmeria-cell-combat use_ability`; `-p cimmeria-resources sequence`; the live-DB filters `live_db_debug_area`, `live_db_reference`, `live_db_seed_sequences` and `every_override_matches_its_seeded_sequence_row`.
  3. A failing check on current code keeps its assertion, gets `#[ignore = "NY finding: <one line>"]` and is reported. The architect turns it into an NY-53 packet.
- **Lane:** fmt, clippy (`-p cimmeria-cell`), then the runs above. R6 on the registry.
- **Docs:** the registry.
- **Rules:** R1-R3, R6, R7, R10, R11.

---

## Wave 6: live client (4 packets; the lab steps are the orchestrator's, D-NY11)

### NY-50 Lab: Z12 presentation run

- **Agent:** the orchestrator with a `lab-driver` (lab-uat skill), after asking "may I use the lab now?" and getting a yes. **Depends:** NY-40, NY-41, and a server built from the integration head.
- **Output:** `docs/analysis/npc-combat-v1-2/lab/ny-50-presentation.md` (C8), committed by `ops`. The registry `## Lab results` is updated by NY-53 or NY-61.
- **Beats, per Z12 creature (24, 4, 76, 1380, 1381):**
  - the attack animation and VFX (one `image: true` screenshot at the shot, plus `spawn_actor` rows);
  - the attack sound (a `client.audio.event` row);
  - the hit reaction on the creature when the player hits it, and on the player when it hits the player (screenshot plus the server `effect_hit` row);
  - the attacker name in the combat log (read the chat log through `client_lua_eval`, or screenshot it);
  - the death.
- Compare each beat with the NY-10 baseline. Check every driver claim against the server log before saving.

### NY-51 Lab: Z12 behaviour run

- **Agent:** as NY-50, in the same lease and login if possible.
- **Output:** `docs/analysis/npc-combat-v1-2/lab/ny-51-behaviour.md` (C8).
- **Beats:**
  - the Jaffa Guard holds at about 15 m while 584 cools (D-NY3), and swings inside 3 m;
  - aggro at 18 m;
  - disengage past the 50 m leash, the return walk and the 5 s re-aggro suppression;
  - the idle-to-combat and combat-to-idle stance (`npc_ai.stance` rows);
  - death, loot and the 20 s respawn for each creature.

### NY-52 Owner or Lomiada manual Z12 retest (D-NY8)

- **Agent:** the owner or Lomiada (human). **Depends:** NY-50, NY-51, D-NY8.
- The orchestrator hands over `uat-checklist.md`. The owner's result rows go into its "Owner retest" column (through a packet-coder or `ops` commit). Sound and on-screen sync are Done only here.

### NY-53 Lab fix packets (reserved)

- **Agent:** packet-coder, one per finding. The architect cuts each from an NY-50, NY-51 or NY-52 FAIL row, or an NY-41 `#[ignore]`, in the same shape as the wave 3-4 packets, with worktrees `ny-53a`, `ny-53b` and so on. After the fixes, the failing beats are re-run in the lab (ask first).

---

## Wave 7: review and close-out (2 packets)

### NY-60 Campaign review loop

- **Agent:** packet-reviewer (read-only), passes per the campaign-packet skill § 4. **Depends:** wave 6 (or its FAIL rows recorded UNRESOLVED with a blocker).
- **Scope:** every NY commit on `npc-combat-v1-1/integration-nx-nr`. It runs next to NX-40 and NR-50 on the same branch; the orchestrator may merge the three into one review if one reviewer can hold them.
- **Checks:** docs match behaviour; every decision has its implementation, or is BlockedDecision; every RECONSTRUCTED row is labelled; there is no generic substitution (D-NY2); links and anchors resolve; no generated block was hand-edited; and the status-doc lines NY-61 owes are listed.
- **Fix notes** go to one fresh packet-coder in `npc-combat-all`.

### NY-61 Close-out

- **Agent:** documentation-writer. **Depends:** NY-60 `ship`; runs with NX-41 and NR-51 (one close-out for the combined PR if the orchestrator prefers).
- **Files:** `docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` (once, R9). Also this folder's README (final statuses), `RESUME.md`, and the registry `## Lab results`.
- **Do:** list what is verified in the live client against what is not; carry every UNRESOLVED row with its blocker and class; put the owner steps still owed (D-NY8, if not done) into `unified-uat.md`. The orchestrator empties `.claude/state/active-campaign` and `ops` posts the board handoff.
- **Rules:** R1, R3, R6, R8, R11.
