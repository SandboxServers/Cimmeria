# NPC combat V1.2: work packets, gate NY-20 and waves 3-7

Ledger: [README.md](README.md). The dispatch rules, rules R1-R12 and contract C1-C8 are in [work-packets.md](work-packets.md). Waves 3 and 4 below were re-sliced by gate NY-20 on 2026-11-28 (ruling: [worknotes/NY-20.md](worknotes/NY-20.md)). Each wave 3-4 packet carries its own rules through § Packet rules, so a packet-coder needs only this file and the files it names.

## Gate NY-20: outcome (Done, 2026-11-28)

| Question | Ruling | Class |
|---|---|---|
| 1. NY-22 shape | **NY-22a**: every phase `onSequence` an NPC casts carries the NVP `getAmmoType=false`. Sing (584) and Burst (559) gate their tracer and impact behind `SeqAct_GetAmmoType`, which reads entity property 3; NPCs never receive property 3 (it goes to player ghosts only), so the chain stalls. With the var false, both scripts skip that node (NY-04 §2). Not needed: `onMeleeRangeUpdate` (the legacy never sent it), the 559 charge events (NY-04: the loop is client-timed), and property 3 on NPCs (kept as an NY-53 candidate if NY-50 still shows no tracer). | STRONGLY INFERRED until NY-50 |
| 2. NY-23 | **Cancelled.** ResultCode is the RC_* enum, which the server already sends (NY-03, STRONGLY INFERRED). EffectID stays `effect_seq`: the AB-T1 cast correlation depends on it and NY-03 found no client read that needs `effect.id`. The one open risk (the SCT treating a crit as a glance) becomes an NY-50 check row. | STRONGLY INFERRED |
| 3. NY-21 | **Cancelled.** No Z12 effect has a 2000, 2001 or 2007 row, and 2008 on sets 262 and 289 re-fires the Source weapon script (a double-FX risk). The legacy rule is recorded as an UNRESOLVED parity row in the NY-40 checklist. | CURRENT CIMMERIA IMPLEMENTATION (seeds); EARLIEST LEGACY DATA (rule) |
| 4. ScavDog NVPs | `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1=mob_scav/s/attack`, in that order. `cAnimOneShot` is dropped (a dog has no camera shake row). Event sets 1610-1619 stay reserved; NR-22..25 cut their own rows with the NY-24 mechanism. | RECONSTRUCTED (pairing); ORIGINAL CLIENT VERIFIED (each asset) |
| 5. D-NY3 line of sight | No extra clause. `ability_ranges(None)` gives `NPC_ATTACK_RANGE` (30 m); `fight.rs` holds when in range with line of sight and paths otherwise. | CURRENT CIMMERIA IMPLEMENTATION |

Cancelled packets: NY-21, NY-23 (above); NY-32 and NY-33 (NY-22a is the shared fix; any Jaffa- or NID-only gap NY-50 finds becomes an NY-53 packet); NY-36 (the NY-09 audit found one AI fix, not two).

---

## Packet rules (every wave 3 and wave 4 packet)

These restate R1-R12 for a packet-coder that reads nothing else. "Rules: P1-P13" in a packet means all of them apply.

- **P1** Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<worktree>`. Start every shell call with `Set-Location <that path>;`. PowerShell only, never Bash. First step: `git merge --ff-only npc-combat-v1-1/integration-nx-nr` (D-NY7); if it is not a fast-forward, return `blocked`.
- **P2** Every compiling cargo call goes through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, `... cargo clippy -p <crate> --all-targets -- -D warnings`, `... cargo nextest run -p <crate> <filter>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>` (it reloads this worktree's `sgw_<worktree>` database from the seeds first). Never call `cargo` directly. Read the lane summary and failures file; never rerun just to see output.
- **P3** Edit only the files your packet names. No `git stash`, no `git worktree prune`, no push. One local commit with the subject given and the attribution lines from your brief, files added by explicit path.
- **P4** Game data lives in seeds under `db/resources/` only: no `db/scripts` migrations, no one-off UPDATEs. One INSERT per line, in the file's existing column order. Ids only from C1 (event sets 1600-1619, sequences 3100-3129).
- **P5** Files: soft cap 500 lines, hard cap 700. New logic goes in a new file. Existing files grow only by the lines the packet names.
- **P6** Files under `docs/` are CRLF. After writing one: `$p='<absolute path>'; $nl=[string][char]13+[char]10; $t=[IO.File]::ReadAllText($p) -replace '\r?\n',$nl; [IO.File]::WriteAllText($p,$t)`. Absolute paths with `[IO.File]` always. Never hand-edit a `<!-- gen:NAME -->` block.
- **P7** A behaviour change needs a test that fails when the change is reverted; say in the report how you proved it (revert, run, restore). Live-DB tests sit in `mod live_db { ... }`, have `live_db` in the fn name, start with `let pool = require_db_or_skip!();` (`crate::test_support::require_db_or_skip`). Sentinel ids fit in `i32` and start at `0x7000_0000`.
- **P8** A log line that carries an id carries its name next to it (`template_id` + `template_name`, `ability_id` + `ability_name`, `event_set_id` + `event_set_name`). NPC-only rows are `debug!`. No IPs, credentials or account names.
- **P9** Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, any other `docs/analysis/` campaign folder, `crates/cell-world/src/cell/combat/combat_profile/` or `reference/placeholder_policy.rs`.
- **P10** At most 5 reruns of any one lane check. Then stop, write what failed in the report, return `blocked`.
- **P11** Every new or changed seed row has one comment line directly above it: `-- EVIDENCE (NY-xx): <class>; <source>` or `-- RECONSTRUCTED (NY-xx): <what>; <why>`. Classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Never present RECONSTRUCTED as original. Never use an asset outside the creature's own packages or weapon KD (D-NY2).
- **P12** Never copy, rehost or commit client files. Cite them by package and export path.
- **P13** Report: `<worktree>\.claude\reports\npc-combat-v1-2\<packet>-coder.md` (what changed, the revert proof, each lane result, anything left over). Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.

Shared test helpers (crate `cimmeria-cell`, `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/`): `live_db.rs` has `fight_space(&pool, [x,y,z])`, `spawn(&mut mgr, &templates, id, template_id, x, y)` and `set_pools(&mut mgr, PLAYER, hp, max)`; `PLAYER` is `super::super::super::PLAYER` from a `corrective/<file>.rs` `mod live_db`. The live tick shape is `reference/melee_preference.rs` (copy it: `load_spawn_templates`, `fight_space`, `connect_entity(PLAYER)`, `compute_aoi_changes`, `mpsc::channel(65_536)`, `ChainEngine::new()` + `EngineEvents(&engine)`, then `npc_ai_tick` and `warmup_tick` with `pc.fire_at = Instant::now()`). `fight_space` does **not** load `sequence_map`; a test that checks `onSequence` sets `mgr.sequence_map = crate::cell::spawner::load_event_set_sequences(&pool).await.expect("sequences load");` itself.

---

## Wave 3: five parallel packets (no shared file)

| Packet | Files it owns |
|---|---|
| NY-24a | `db/resources/Entities/Tables/npc_ability_presentation.sql`, `db/resources/Entities/Seed/npc_ability_presentation.sql`, `db/resources/_primary_keys.sql`, `db/resources/_foreign_keys.sql`, `db/database.sql`, `crates/cell-catalog/src/cell/spawner/{ability_presentation.rs,mod.rs}`, `corrective/presentation_binding.rs` |
| NY-25 | `db/resources/Entities/Seed/entity_templates.sql`, `corrective/names.rs` |
| NY-34 | `db/resources/Entities/Seed/entity_templates_debug_area_reference.sql`, `corrective/lieutenant.rs` |
| NY-22a | `use_ability/{npc_weapon_nvps.rs,sequence.rs,mod.rs}`, `use_ability/tests/{npc_weapon_nvps.rs,mod.rs}`, `tests/npc_ai/attack_sequence.rs`, `corrective/ranged_fx.rs`, three docs |
| NY-26 | `npc_ai/{tactical_range.rs,ability_select.rs,mod.rs}`, `tests/npc_ai/melee_reach.rs`, `spawner_tests/harset/ability_sets.rs`, `corrective/tactical_range.rs`, `docs/gameplay/npc-ai.md` |

Every packet branches at the integration head. **Shipping:** the wave merges into `npc-combat-v1-1/integration-nx-nr` (no PR per packet; the combined NX+NR+NY PR ships it, D-NY7). After each packet's review loop says `ship`, `ops` merges it with `merge-noff.ps1` in this order: **NY-24a, NY-25, NY-34, NY-22a, NY-26**. The wave review runs on `npc-combat-all` over the five merge commits; its fix notes go to one fresh packet-coder there.

### NY-24a `npc_ability_presentation` table and loader (D-NY4)

- **Agent:** packet-coder. **Host:** windows. **Depends:** D-NY4 (Decided). **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-24a-presentation-table`. **Worktree:** `ny-24a`.
- **Commit:** `feat(seeds): npc_ability_presentation table and loader (NY-24a)`
- **Do:**
  1. New `db/resources/Entities/Tables/npc_ability_presentation.sql`, in the shape of `pet_summons.sql` in the same folder (header comment, no inline key): `CREATE TABLE npc_ability_presentation (template_id integer NOT NULL, ability_id integer NOT NULL, event_set_id integer NOT NULL);`. The header says: one row binds a creature-specific event set to a shared ability for one template (D-NY4); the sequence send uses `event_set_id` instead of the ability's own set when the caster's template matches; added by NPC combat V1.2.
  2. `db/resources/_primary_keys.sql`: after the `pet_summons_pkey` block, the same 5-line block for `npc_ability_presentation_pkey PRIMARY KEY (template_id, ability_id)`. Keep the file's sort if it is alphabetical (then the block goes before `pet_summons_pkey`).
  3. `db/resources/_foreign_keys.sql`: three blocks in the existing shape (`ALTER TABLE ONLY npc_ability_presentation ADD CONSTRAINT <name>_fkey FOREIGN KEY (<col>) REFERENCES <table>(<col>) ON UPDATE RESTRICT ON DELETE RESTRICT;`): `npc_ability_presentation_template_id_fkey` -> `entity_templates(template_id)`, `npc_ability_presentation_ability_id_fkey` -> `abilities(ability_id)`, `npc_ability_presentation_event_set_id_fkey` -> `event_sets(event_set_id)`. Place them where the file's order puts them.
  4. New `db/resources/Entities/Seed/npc_ability_presentation.sql`: the pg_dump-style header of `pet_summons.sql` (`-- Data for Name: npc_ability_presentation; ...`), `SET search_path = resources, pg_catalog;` if the sibling seeds carry it, and a comment that NY-31 adds the first row. No rows.
  5. `db/database.sql`: `\ir resources/Entities/Tables/npc_ability_presentation.sql` after `\ir resources/Entities/Tables/monikers.sql` (about :222), and `\ir resources/Entities/Seed/npc_ability_presentation.sql` after `\ir resources/Entities/Seed/monikers.sql` (about :343).
  6. New `crates/cell-catalog/src/cell/spawner/ability_presentation.rs` (at most 60 lines), in the shape of `pet_summons.rs`: `pub async fn load_npc_ability_presentation(pool: &PgPool) -> Result<HashMap<(i32, i32), i32>, sqlx::Error>` running `SELECT template_id, ability_id, event_set_id FROM resources.npc_ability_presentation` and keying `(template_id, ability_id) -> event_set_id`. Module doc names D-NY4 and the C6 row NY-24b emits.
  7. `crates/cell-catalog/src/cell/spawner/mod.rs`: one `mod ability_presentation;` line in the mod list (:36-55, alphabetical) and `pub use ability_presentation::load_npc_ability_presentation;` next to the `pub use abilities::{...}` line (:61-62).
- **Test (live-DB):** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/presentation_binding.rs`: replace the stub with a module doc and `mod live_db { #[tokio::test] async fn live_db_npc_ability_presentation_loads() }`, calling `crate::cell::spawner::load_npc_ability_presentation(&pool)` and asserting `Ok` and `is_empty()` (doc: NY-31 adds the first row and changes this assertion). Revert proof: dropping the Tables `\ir` line makes the query fail.
- **Lane:** fmt and clippy `-p cimmeria-cell-catalog`, then `-p cimmeria-cell`; `live-db-test.ps1 live_db_npc_ability_presentation_loads`; `live-db-test.ps1 live_db_seed_sequences` (the reload still passes).
- **Docs:** none beyond the table header (no schema-doc row in the doc-update map); NY-24b documents the behaviour.

### NY-25 Attacker-name seeds (D-NY5)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-07 (Integrated), D-NY5 (Decided: no invented names). **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-25-attacker-names`. **Worktree:** `ny-25`.
- **Commit:** `fix(seeds): NPC templates carry their client name text (NY-25)`
- **Source:** `docs/reverse-engineering/findings/npc-name-ids.md` § Seed for NY-25.
- **Do (`db/resources/Entities/Seed/entity_templates.sql`, the `name_id` column only):**
  1. Template 4: `name_id` 7599 -> **6968**. Comment: `-- EVIDENCE (NY-25): ORIGINAL CLIENT VERIFIED text 6968 'Prisoner Retrieval Unit'; STRONGLY INFERRED pairing (npc-name-ids.md); 7599 is the empty _SCRIPTED text`.
  2. Template 207: `name_id` NULL -> **8404**. Comment: `-- EVIDENCE (NY-25): ORIGINAL CLIENT VERIFIED text 8404 'Jaffa Volunteer'; STRONGLY INFERRED pairing (npc-name-ids.md)`.
  3. Template 220: `name_id` NULL -> **8430**. Comment: `-- EVIDENCE (NY-25): ORIGINAL CLIENT VERIFIED text 8430 'Lethander''s Contact'; STRONGLY INFERRED pairing (npc-name-ids.md)`.
  4. Templates 70, 72 and 76: change nothing (D-NY5). Template 24 keeps 7417; 1380 and 1381 keep 8917 and 8918; 1569 keeps its lineup label. No other column changes.
  If a row is inside a multi-row INSERT, keep the statement valid and put the comment above that statement with the template id in it.
- **Tests (live-DB),** in `corrective/names.rs` (replace the stub), `mod live_db`:
  - `live_db_z12_templates_have_a_combat_log_name`: query `resources.entity_templates` and pin `name_id` for 24 = 7417, 4 = 6968, 1380 = 8917, 1381 = 8918, 207 = 8404, 220 = 8430, and check each id's client text is non-empty in the texts seed table (find its name and key column in `db/resources/Texts/Tables/`). Revert proof: restoring 7599 on t4 fails it.
  - `live_db_nameless_combatants_follow_d_ny5`: templates 70, 72 and 76 have `name_id IS NULL` and a NULL or empty `display_name` (D-NY5: UNRESOLVED, no invented name). A later owner literal changes this test on purpose.
- **Lane:** fmt and clippy `-p cimmeria-cell`; `live-db-test.ps1 live_db_z12_templates_have_a_combat_log_name`; `live-db-test.ps1 live_db_nameless_combatants`; `live-db-test.ps1 live_db_debug_area` (the lineup guards still pass).
- **Docs:** `unpaired_id_baseline.txt` only if a guard asks for it (the "Pairing ID fields" row); say so in the report.

### NY-34 Lieutenant torso

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-08 (Integrated). **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-34-lieutenant`. **Worktree:** `ny-34`.
- **Commit:** `fix(seeds): Debug Area Jaffa Lieutenant wears the Lieutenant torso (NY-34)`
- **Source:** `docs/reverse-engineering/findings/jaffa-guard-lieutenant.md` § Seed for NY-34 (D-NY6: torso only).
- **Do:** `db/resources/Entities/Seed/entity_templates_debug_area_reference.sql:13` (template 1381): in `components`, replace `AR_J_Praxis.AR_JM_PT1_PT100` with `AR_J_Praxis.AR_JM_PT1_PT100PT101PC100PS100`; every other entry and column unchanged. Comment above it: `-- EVIDENCE (NY-34): ORIGINAL CLIENT VERIFIED part AR_J_Praxis.upk export 21 (shoulders and cape); EARLIEST LEGACY DATA template 159 wears it (jaffa-guard-lieutenant.md)`. Keep the header's Debug Area test values (level, faction, respawn, cover, aggro radius).
- **Test (live-DB),** in `corrective/lieutenant.rs` (replace the stub), `mod live_db`: `live_db_lieutenant_differs_from_the_guard_only_by_evidence`. Load 1380 and 1381 from `resources.entity_templates`. Assert 1381's components contain `AR_JM_PT1_PT100PT101PC100PS100` and 1380's contain `AR_JM_PT1_PT100` without the suffix; with that torso entry swapped back, 1381's components equal 1380's; and every other column except `template_id`, `template_name` and `name_id` is equal. Revert proof: restoring the PT100 torso fails the first assertion.
- **Lane:** fmt and clippy `-p cimmeria-cell`; `nextest run -p cimmeria-cell debug_area_combat`; `live-db-test.ps1 live_db_lieutenant`; `live-db-test.ps1 live_db_debug_area_reference`.
- **Docs:** none (NY-40 updates `docs/content/debug-area.md`).

### NY-22a NPC phase sequences carry `getAmmoType=false`

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-04, NY-05 (Integrated). **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-22a-npc-weapon-nvps`. **Worktree:** `ny-22a`.
- **Commit:** `fix(combat): NPC ability sequences skip the ammo-type gate (NY-22a)`
- **Why:** `KIS-SA_Sing_Source` (584) and `KIS-SA_Burst_Source` (559) spawn the tracer and impact only after `SeqAct_GetAmmoType`, which reads entity property 3. NPCs never get property 3, so the chain stops. An `onSequence` NVP `getAmmoType=false` sets the Kismet var that makes both scripts skip that node (NY-04 §2, STRONGLY INFERRED until NY-50).
- **Wire layout (`onSequence`, method 1):** `seq i32, source i32, target i32, primary u8, impact f32, nvp_count u32, [name WSTRING, value WSTRING] * nvp_count, view u8, instance i32`. A WSTRING is a u32 char count then UTF-16LE. With one pair the args are 26 + (4 + 22) + (4 + 10) = **66** bytes.
- **Do:**
  1. New `crates/cell-combat/src/cell/abilities/use_ability/npc_weapon_nvps.rs` (at most 120 lines including its doc):
     ```rust
     //! NY-22a: NPC phase sequences carry `getAmmoType=false` (NY-04 §2) ...
     pub(in crate::cell::abilities) const NPC_WEAPON_NVPS: &[(&str, &str)] = &[("getAmmoType", "false")];
     pub(in crate::cell::abilities) fn ability_sequence_args_with_nvps(
         sequence_id: i32, source_id: u32, target_id: i32, instance_id: i32,
         nvps: &[(&str, &str)],
     ) -> Vec<u8>
     pub(super) fn phase_sequence_args(
         space_mgr: &SpaceManager, sequence_id: i32, source_id: u32, target_id: i32, instance_id: i32,
     ) -> Vec<u8>
     ```
     `ability_sequence_args_with_nvps` writes the same fields as `sequence::ability_sequence_args` (`sequence.rs:62-78`; read it and keep the same field values), but writes `nvps.len() as u32` as the count and then each pair with `crate::mercury::write_wstring(&mut buf, name)` and `write_wstring(&mut buf, value)`, before ViewType and InstanceId. If `write_wstring` is not reachable at `crate::mercury` (it is `cimmeria_wire::mercury::write_wstring`, `crates/wire/src/mercury/mod.rs:392`), use that path. `phase_sequence_args` returns `ability_sequence_args_with_nvps(.., NPC_WEAPON_NVPS)` when the source is not a player (use the same player test `sequence.rs` uses in its private `is_npc` at :132; copy its 3-line body, do not make it public), else `ability_sequence_args(..)` unchanged.
  2. `use_ability/mod.rs`: one line `mod npc_weapon_nvps;` between `mod not_known;` and `mod owner_pet;`, and one doc-list line (`//! - npc_weapon_nvps — NY-22a: the NPC getAmmoType NVP on phase sequences.`). 2 lines.
  3. `use_ability/sequence.rs:260`: replace `let args = ability_sequence_args(sequence_id, entity_id, target_id, instance_id);` with `let args = super::npc_weapon_nvps::phase_sequence_args(space_mgr, sequence_id, entity_id, target_id, instance_id);`. One line. Leave `ability_sequence_args` and its unit test (:393-403, 26 bytes) as they are.
- **Tests:**
  - Unit, new `use_ability/tests/npc_weapon_nvps.rs` (plus one `mod npc_weapon_nvps;` line in `use_ability/tests/mod.rs`, next to `mod sequence;`). Reuse the `scene()` fixture from `tests/sequence.rs` (SHOOTER 1 and ONLOOKER 3 are players, NPC 2 is hostile; make it `pub(super)` only if it is private, one word): (a) `ability_sequence_args_with_nvps(.., &[])` equals `ability_sequence_args(..)` byte for byte; (b) `phase_sequence_args` for NPC 2 is 66 bytes, the u32 at offset 17 is 1, followed by WSTRING `getAmmoType` and WSTRING `false`, and the last 5 bytes are view and instance; (c) for SHOOTER 1 it is 26 bytes.
  - `crates/cell/src/cell/service/tests/npc_ai/attack_sequence.rs`, `an_npc_fight_tick_sends_each_witness_the_ability_end_sequence` (about :112): the asserted length 26 becomes 66, plus an assert that the args contain the UTF-16LE bytes of `getAmmoType`. Player tests (`tests/sequence.rs:130`, `reload.rs:231-253`, `warmup.rs:316`) stay at 26 and must pass unchanged.
  - Live-DB, `corrective/ranged_fx.rs` (replace the stub), `mod live_db`: `live_db_z12_ranged_fx_npc_casts_carry_get_ammo_type`. In the `melee_preference.rs` shape with `sequence_map` loaded (see § Packet rules), spawn the NID Guard (24) at 12 m and, in a second fight space, the Jaffa Guard (1380) at 15 m. Tick until a `CellToBaseMsg::WitnessEntityMethod { witness_id: PLAYER, entity_id: <npc>, method_index: ON_SEQUENCE, args, .. }` arrives (keep `rx` messages instead of draining; at most 6 passes). Assert its args are 66 bytes and contain `getAmmoType`. Revert proof: restoring the old line at `sequence.rs:260` fails all three NPC tests.
- **Lane:** fmt and clippy `-p cimmeria-cell-combat`, then `-p cimmeria-cell`; `nextest run -p cimmeria-cell-combat use_ability`; `nextest run -p cimmeria-cell npc_ai`; `live-db-test.ps1 live_db_z12_ranged_fx`.
- **Docs (P6):**
  - `docs/protocol/client-method-dispatch-table.md`: the `onSequence` row (about :96) notes column: "NPC casts carry NVP `getAmmoType=false` (NY-22a)". Only if that row is outside a gen block; if it is inside one, skip and say so.
  - `docs/reverse-engineering/findings/npc-attack-presentation.md` § Open questions: one paragraph, the server answer (NY-22a, STRONGLY INFERRED until NY-50).
  - `docs/architecture/cinematic-system.md`: one sentence where `onSequence` NVPs are described (grep `NVP`).
  Doc-update map rows: "Wire format", "Per-system architecture".

### NY-26 Hold the ranged band (D-NY3)

- **Agent:** packet-coder. **Host:** windows. **Depends:** D-NY3 (Decided), NY-09 (Integrated). **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-26-tactical-range`. **Worktree:** `ny-26`.
- **Commit:** `fix(npc-ai): ranged NPCs hold their band while the ranged ability cools (NY-26)`
- **D-NY3 (owner, 2026-11-28):** stay in the ability's range band; go melee only inside melee reach or when the ranged ability is unusable. "Unusable" means not known, refused by the pet or Titan filter, or out of range. A cooldown is not unusable. RECONSTRUCTED: the legacy had no rule.
- **Root cause (F6):** `choose_npc_ability_within_reach` (`crates/cell-combat/src/cell/service/npc_ai/ability_select.rs:151-188`) ends at :187 with `in_reach.or_else(|| choose_npc_ability(npc_id, space_mgr))`, which picks the off-cooldown melee 710 while 584 cools; `fight.rs` then takes 710's 3 m reach and chases.
- **Do:**
  1. New `crates/cell-combat/src/cell/service/npc_ai/tactical_range.rs` (at most 120 lines):
     ```rust
     //! D-NY3 (owner, 2026-11-28; RECONSTRUCTED, the legacy had no rule): beyond
     //! melee reach, an NPC whose ranged ability reaches the target waits for it
     //! to cool instead of closing to swing.
     pub(super) fn holds_for_ranged(npc_id: u32, space_mgr: &SpaceManager, target_dist: f32, npc_attack_range: f32) -> bool
     ```
     True only when: `!super::pet::is_pet(space_mgr, npc_id)`, `target_dist > crate::cell::combat::NPC_MELEE_RANGE`, and some id in `npc.abilities.known_ability_ids()` passes `super::pet::ability_allowed(space_mgr, npc, id)` and `super::titan::ability_allowed(space_mgr, npc, id)`, has `space_mgr.ability_defs.get(&id)` with `is_ranged`, and `super::ability_select::effective_max_range(space_mgr.ability_defs.get(&id), npc_attack_range) >= target_dist`. Cooldown is not checked. A missing entity returns false.
  2. `ability_select.rs:28`: `fn effective_max_range` becomes `pub(super) fn effective_max_range` (1 word). `npc_ai/mod.rs`: `mod tactical_range;` before `pub(in crate::cell) mod titan;` (:104). 1 line.
  3. `ability_select.rs:187`: `in_reach.or_else(|| if super::tactical_range::holds_for_ranged(npc_id, space_mgr, target_dist, npc_attack_range) { None } else { choose_npc_ability(npc_id, space_mgr) })` (rustfmt will spread it). Amend the doc section "# Why a fallback rather than `None`" (:127-134) in at most 6 lines: the fallback now applies only when no ranged ability reaches (D-NY3); `None` leaves `fight.rs` on `NPC_ATTACK_RANGE` (30 m), which holds with line of sight and paths without it. Beyond the ranged reach the fallback still closes, and the NPC stops once inside it.
  4. Inside `NPC_MELEE_RANGE` the melee-first branch (D-NC4, :163-178) is unchanged.
- **Tests:**
  - `crates/cell/src/cell/service/tests/npc_ai/melee_reach.rs:176-196`: rename `out_of_reach_falls_back_to_the_melee_pick_rather_than_holding_fire` to `beyond_melee_reach_a_cooling_ranged_ability_holds_rather_than_closing`, assert `None`, and say D-NY3 in its doc.
  - `crates/cell-combat/src/cell/spawner_tests/harset/ability_sets.rs:498-504` (inside `live_db_seeded_harset_sets_never_select_their_melee_half_at_range`, :393): at 20 m with the ranged half cooling, sets 4 (584/710) and 5 (711/712) now expect `None`, not `Some(melee_half)`. One comment line: `// D-NY3 (NY-26): a cooling ranged half holds; Goa'uld set 5 holds too`.
  - Live-DB, `corrective/tactical_range.rs` (replace the stub), `mod live_db`, the `melee_preference.rs` shape, **no `pass`** (it clears cooldowns):
    - (a) `live_db_tactical_range_jaffa_holds_while_584_cools`: 1380 at 15 m; after it aggroes, `mgr.get_entity_mut(id).unwrap().abilities.start_ability_cooldown(584, Duration::from_secs(60))`; over 5 more ticks it stays within 1 m of its start and `!is_on_cooldown(710)`.
    - (b) `live_db_tactical_range_jaffa_fires_584_when_ready`: 15 m, no forced cooldown: 584 starts.
    - (c) `live_db_tactical_range_jaffa_swings_inside_melee_reach`: 2 m: 710 starts (D-NC4 unchanged).
    Revert proof: restoring :187 fails (a) and the renamed unit test.
- **Lane:** fmt and clippy `-p cimmeria-cell-combat`, then `-p cimmeria-cell`; `nextest run -p cimmeria-cell-combat npc_ai`; `nextest run -p cimmeria-cell npc_ai`; `live-db-test.ps1 live_db_tactical_range`; `live-db-test.ps1 live_db_seeded_harset_sets`.
- **Docs (P6):** `docs/gameplay/npc-ai.md`, after "### Rust: reach-filtered selection" (about :320): a "D-NY3: hold the ranged band" paragraph, labelled RECONSTRUCTED, naming the Jaffa (set 4), the Goa'uld set 5 and that V2's NR-32 inherits it. Doc-update map row: "Per-system game-mechanic docs".

---

## Wave 4: three packets (two parallel, then one)

Starts when NY-22a and NY-24a are integrated (D-NY12 as amended by NY-20; NY-11 is already in). NY-24b and NY-35 run in parallel (disjoint files); NY-31 starts after NY-24b is integrated, because its test needs `SpaceManager.ability_presentation`. NY-35 also needs NY-26 integrated (both are in `npc_ai/`). **Shipping:** as wave 3, merged into the integration branch with `merge-noff.ps1` in the order **NY-24b, NY-35, NY-31**; the wave review covers all three on `npc-combat-all`.

| Packet | Files it owns |
|---|---|
| NY-24b | `crates/cell-world/src/cell/space_manager/mod.rs`, `crates/cell/src/cell/service/startup.rs`, `use_ability/{presentation.rs,sequence.rs,mod.rs}`, `use_ability/tests/{presentation_override.rs,mod.rs}`, `docs/architecture/abilities-and-effects-system.md` |
| NY-35 | `npc_ai/{target_update.rs,mod.rs,idle_aggro.rs,fight_target.rs}`, `npc_ai/leash/begin.rs`, `npc_ai/detector_tests/{target_update.rs,mod.rs}`, `corrective/ai_audit.rs`, `docs/gameplay/npc-ai.md` |
| NY-31 | `db/resources/Events/Seed/scavdog_events.sql`, `db/database.sql`, `db/resources/Entities/Seed/npc_ability_presentation.sql`, `crates/resources/src/base/sequence_overrides.rs`, `corrective/{scavdog.rs,presentation_binding.rs}`, `docs/reverse-engineering/findings/scavdog-combat-assets.md` |

### NY-24b Use the presentation binding at the sequence send (D-NY4)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-24a integrated. **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-24b-presentation-lookup`. **Worktree:** `ny-24b`.
- **Commit:** `feat(combat): NPC casts use their template's presentation set (NY-24b)`
- **Do:**
  1. `crates/cell-world/src/cell/space_manager/mod.rs`: next to `pub sequence_map: HashMap<(i32, i32), i32>,` (:278) add `/// (template_id, ability_id) -> event_set_id (D-NY4, NY-24).` and `pub ability_presentation: HashMap<(i32, i32), i32>,`; initialise it `HashMap::new()` next to `sequence_map` (:616). 3 lines.
  2. `crates/cell/src/cell/service/startup.rs`, after the `load_event_set_sequences` match (:449-458): the same match for `spawner::load_npc_ability_presentation(pool)`, `Ok(map) => space_mgr.ability_presentation = map`, `Err(e) => failed_caches.push(cache_failed("npc_ability_presentation", e, "<same wording as the sequences arm, naming presentation overrides>"))`. About 8 lines.
  3. New `crates/cell-combat/src/cell/abilities/use_ability/presentation.rs` (at most 100 lines):
     ```rust
     pub(super) fn presentation_event_set(space_mgr: &SpaceManager, caster_id: u32, ability_id: i32, default: Option<i32>) -> Option<i32>
     ```
     When the caster exists, is not a player (same test as `sequence.rs` `is_npc`, :132), has `template_id: Some(t)` and `space_mgr.ability_presentation.get(&(t, ability_id))` is `Some(set)`, return `Some(*set)` and emit the C6 row: `tracing::debug!(target: "abilities.sequence", event = "presentation_override", template_id = t, template_name = <the entity's template name; see how `sequence.rs:232-247` names things, `space_mgr.entity_label(caster_id)` is acceptable if no template name is at hand>, ability_id, ability_name = cimmeria_names::book().ability(ability_id), from_event_set_id = ?default, to_event_set_id = *set)`. Otherwise return `default`.
  4. `use_ability/mod.rs`: `mod presentation;` between `mod owner_pet;` and `mod sequence;`, and one doc-list line. 2 lines.
  5. `use_ability/sequence.rs`, in `play_ability_sequence` directly before the let-else that reads the event set (:204): `let event_set_id = super::presentation::presentation_event_set(space_mgr, entity_id, ability_id, event_set_id);` (match the local names at that point; if the event set is read from `phase.event_set_id` inside the let-else, shadow that value first). At most 2 lines.
- **Test (unit):** new `use_ability/tests/presentation_override.rs` (+ `mod presentation_override;` in `use_ability/tests/mod.rs`). Build a scene in the `tests/sequence.rs` shape with two hostile NPCs: one with `template_id = Some(0x7000_0010)`, one with another template. Insert `ability_presentation[(0x7000_0010, 592)] = 0x7000_0020` and `sequence_map[(0x7000_0020, 1001)] = 0x7000_0030`, plus the ability's own set's End row. Cast 592's End phase from each: the first sends sequence `0x7000_0030` to the witness, the second sends the ability's own sequence. Revert proof: dropping the hook line fails the first assertion.
- **Lane:** fmt and clippy `-p cimmeria-cell-world`, `-p cimmeria-cell-combat`, `-p cimmeria-cell`; `nextest run -p cimmeria-cell-combat use_ability`; `nextest run -p cimmeria-cell startup` (if the filter matches nothing, `nextest run -p cimmeria-cell npc_ai`).
- **Docs (P6):** `docs/architecture/abilities-and-effects-system.md`: a short "Per-template presentation (D-NY4)" subsection next to the NY-11 hit-sequence text: the table, the lookup, the C6 row. Doc-update map row: "Abilities, effects".

### NY-35 NPCs show their target to witnesses (`onTargetUpdate`)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-09 (Integrated), NY-26 integrated. **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-35-target-update`. **Worktree:** `ny-35`.
- **Commit:** `fix(npc-ai): NPCs send onTargetUpdate on aggro, switch and leash (NY-35)`
- **Why (NY-09 audit, F2c):** the client reads `onTargetUpdate` (Being method 16) for any being, not only the player, but the server sends an NPC's target only as 0 at entity creation and on death. The legacy sent it on target change (`SGWBeing.py:500-512`, EARLIEST LEGACY DATA).
- **Do:**
  1. New `crates/cell-combat/src/cell/service/npc_ai/target_update.rs` (at most 140 lines): a private extension `struct ShownTarget(Option<u32>);` and
     ```rust
     pub(in crate::cell::service::npc_ai) async fn show_target(npc_id: u32, target: Option<u32>, force: bool, tx: &<the tx type idle_aggro uses>, space_mgr: &mut SpaceManager)
     ```
     It returns at once for a pet (`super::pet::is_pet`). It reads `ShownTarget` from `npc.extensions` (`get_mut::<ShownTarget>()`, insert on first use; `titan/phase.rs:47-52` shows the API). When `force` or the value differs, it stores the new value and sends `ON_TARGET_UPDATE` with args `target.map_or(0, |t| t as i32).to_le_bytes().to_vec()` on `WireRoute::Witnesses`, in the send shape of `crates/cell-combat/src/cell/abilities/death/mod.rs:203-212`, with `WireCtx::new("npc_ai").reason("target_shown")` (or `"target_cleared"` for `None`). One `debug!` with `npc_id`, `npc_name` and `target_id`, `target_name` (`space_mgr.entity_label`). Imports: `use crate::cell::abilities::wire_ledger::{self, WireCtx}; use crate::cell::abilities::WireRoute;`.
  2. `npc_ai/mod.rs`: `mod target_update;` in the alphabetical mod list (before `pub(in crate::cell) mod titan;`). 1 line.
  3. Hooks, one call each (each file grows by at most 3 lines):
     - `idle_aggro.rs`, where `npc_ai_idle_auto_aggro` (:51) moves the NPC to Fighting (the check at :205-207): `super::target_update::show_target(npc_id, Some(target), true, tx, space_mgr).await;`.
     - `fight_target.rs` `select_target` (:74), at each `return Some(e)` (:142, :151): `show_target(npc_id, Some(e), false, ..)` before the return.
     - `leash/begin.rs` `begin_leash` (:196), after `npc.threat_list.clear();` (:223), once the borrow of `npc` ends: `show_target(npc_id, None, false, ..)`. The pet early return at :210-213 is before it, so pets are unchanged.
     If a hook site is not `async` or has no `tx`, stop and return `blocked` with the site in the report.
- **Tests (unit):** new `crates/cell-combat/src/cell/service/npc_ai/detector_tests/target_update.rs` (+ `mod target_update;` in `detector_tests/mod.rs`, after `mod state;`). Use `crate::test_fixtures::npc_detectors` (`castle_mgr()`, `add_npc`, `add_threat_player`, `NPC` 200, `PLAYER` 101) and the `looping_guard` setup of `detector_tests/leash.rs:15-35`. Write a local tick that keeps `rx` (`npc_ai_tick(&tx, &mut mgr, &cimmeria_cell_world::test_fixtures::NoContentEvents).await`). Count `CellToBaseMsg::WitnessEntityMethod { witness_id: PLAYER, entity_id: NPC, method_index: ON_TARGET_UPDATE, args, .. }`:
  - `aggro_sends_one_target_update_naming_the_player`: after the aggro tick, exactly one, with args `101i32.to_le_bytes()`;
  - `an_unchanged_target_sends_no_second_update`: two more ticks add none;
  - `a_leash_clears_the_shown_target`: in the `drag_out_and_leash` shape (leash.rs:56-66), the leash sends one with args `0i32`.
  Revert proof: removing the idle_aggro hook fails the first; removing the leash hook fails the third.
- `corrective/ai_audit.rs`: replace the stub with a module doc only, pointing at `detector_tests/target_update.rs` (NY-35) and the NY-09 audit.
- **Lane:** fmt and clippy `-p cimmeria-cell-combat`, then `-p cimmeria-cell`; `nextest run -p cimmeria-cell-combat npc_ai`; `nextest run -p cimmeria-cell npc_ai`; `nextest run -p cimmeria-cell npc_respawn` (the respawn target-clear tests still pass).
- **Docs (P6):** `docs/gameplay/npc-ai.md`, "### Wire: broadcast to witnesses" (about :256): one paragraph on the NPC `onTargetUpdate` sends (aggro, switch, leash; pets excluded; EARLIEST LEGACY DATA). Doc-update map row: "Per-system game-mechanic docs".

### NY-31 ScavDog attack sequence (set 1600, seq 3100)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-02, NY-06 (Integrated), NY-24b integrated. **Rules:** P1-P13.
- **Branch:** `npc-combat-v1-2/NY-31-scavdog-attack`. **Worktree:** `ny-31`.
- **Commit:** `feat(seeds): ScavDog bite presentation on Mob Strike (NY-31)`
- **Source:** `docs/reverse-engineering/findings/scavdog-attack-binding.md:159-176` and the NY-20 ruling (question 4).
- **Do:**
  1. New `db/resources/Events/Seed/scavdog_events.sql`, in the shape of `straegis_titan_events.sql` (header, `SET search_path = resources, pg_catalog;`, each table's existing column order, one-line INSERTs): event set **1600** 'ScavDog Mob Strike source'; sequence **3100** (event 1001 Ability_End, `KIS-abilities_human.KIS-SA_Effect_Source`); `event_sets_sequences` (1600, 3100); the NVP rows for 3100 in this order: `sAnimOneShot`=`sAttack1`, `useAnims`=`1`, `pfx1`=`VFX-ScavDog.VFX-Attack`, `pfx1Socket`=`Top`, `sfx1`=`mob_scav/s/attack`. Comment above each row: `-- RECONSTRUCTED (NY-31): ScavDog bite on 1433; MOB_ScavDog sAttack1, VFX-ScavDog.VFX-Attack and mob_scav attack each ORIGINAL CLIENT VERIFIED, paired by name (STRONGLY INFERRED, NY-06); no cooked binding exists` (shorten per row, keep the class words).
  2. `db/database.sql`: `\ir resources/Events/Seed/scavdog_events.sql` directly after `\ir resources/Events/Seed/straegis_titan_events.sql` (about :364).
  3. `db/resources/Entities/Seed/npc_ability_presentation.sql`: the row `(76, 1433, 1600)` with `-- RECONSTRUCTED (NY-31): ScavDog (t76) Mob Strike plays set 1600, not the humanoid set 300 (D-NY2, D-NY4)`.
  4. `crates/resources/src/base/sequence_overrides.rs`: one `SequenceOverride { sequence_id: 3100, event_id: 1001, kismet_script_name: "KIS-abilities_human.KIS-SA_Effect_Source", nvps: &[ ..the five pairs, same order.. ] }` after the Titan block (:134-190), with a one-line comment naming NY-31.
  5. D-NY2: no `abil_hum` sound, no humanoid swing; set 300's seq 2959 is not reused.
- **Tests:**
  - `corrective/presentation_binding.rs`: `live_db_npc_ability_presentation_loads` now expects exactly the row `(76, 1433) -> 1600` (update its doc).
  - Live-DB in `corrective/scavdog.rs` (replace the stub), `mod live_db`: (a) `live_db_scavdog_mob_strike_binds_set_1600`: `load_npc_ability_presentation` gives `(76, 1433) -> 1600` and `load_event_set_sequences` gives `(1600, 1001) -> 3100`; (b) `live_db_scavdog_cast_sends_sequence_3100`: the `melee_preference.rs` shape, ScavDog (76) at 1.5 m, `sequence_map` and `mgr.ability_presentation = load_npc_ability_presentation(&pool)...` loaded; the first `ON_SEQUENCE` `WitnessEntityMethod` from the dog to PLAYER has sequence id (first 4 bytes, i32 LE) 3100, not 346. Revert proof: dropping the presentation row fails (a) and (b).
  - `every_override_matches_its_seeded_sequence_row` and `live_db_seed_sequences` pass.
- **Lane:** fmt and clippy `-p cimmeria-resources`, then `-p cimmeria-cell`; `nextest run -p cimmeria-resources sequence`; `live-db-test.ps1 every_override_matches_its_seeded_sequence_row`; `live-db-test.ps1 live_db_scavdog`; `live-db-test.ps1 live_db_npc_ability_presentation_loads`; `live-db-test.ps1 live_db_seed_sequences`.
- **Docs (P6):** `docs/reverse-engineering/findings/scavdog-combat-assets.md`: one RECONSTRUCTED paragraph on the binding (set 1600, seq 3100, the NVPs); also correct the F3b path there to `mob_scav/s/attack` (NY-06). Doc-update map row: "New RE finding".

### Cancelled

| Packet | Reason |
|---|---|
| NY-21 Effect phase sequences | No Z12 effect has a 2000/2001/2007 row; 2008 on sets 262 and 289 re-fires the Source weapon script. Legacy parity kept as an UNRESOLVED NY-40 row. |
| NY-23 `onEffectResults` ids | ResultCode is already RC_*; EffectID carries the AB-T1 correlation and no client read needs `effect.id`. The SCT crit-as-glance check moves to NY-50. |
| NY-32 Jaffa ranged residue | NY-22a covers 584. A Jaffa-only NY-50 FAIL row becomes an NY-53 packet (event sets 1601-1604, sequences 3101-3109 stay reserved). |
| NY-33 NID SMG residue | NY-22a covers 559; the charge loop is client-timed (NY-04). A NID-only NY-50 FAIL row becomes an NY-53 packet (1605-1609, 3110-3119 reserved). |
| NY-36 AI fix 2 | The NY-09 audit found one fix (NY-35). |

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
- **Do:** in the checklist, one row per Definition-of-Done item (findings file §9) per Z12 creature: ranged and melee attack animation, weapon projectile and particles, attack sound, hit reaction (normal, crit, glancing, miss), attacker name, combat state transitions, tactical range, aggro, disengage, leash and return, death, loot and respawn. Each row has the setup (stand-off distance, `/gm` commands, the G4 refill by death), the expected result, the evidence (C8: screenshot, client row, server row), the class, and the NY packet. Add a "Lab (NY-50/51)" column and an "Owner retest (NY-52)" column. List every UNRESOLVED row with its blocker. NY-20 adds three rows: the SCT crit-as-glance check (from the cancelled NY-23), the legacy 2000/2001/2007/2008 phase events (UNRESOLVED, from the cancelled NY-21), and the names of templates 70, 72 and 76 (UNRESOLVED, D-NY5).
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
  2. Run the full suites and record each result in the registry: `nextest run -p cimmeria-cell debug_area_combat` (V1 `reference/`, NX `creatures/`, NR `roster/`, NY `corrective/`); `-p cimmeria-cell npc_ai`; `-p cimmeria-cell-combat npc_ai`; `-p cimmeria-cell-combat damage_apply`; `-p cimmeria-cell-combat use_ability`; `-p cimmeria-resources sequence`; the live-DB filters `live_db_debug_area`, `live_db_reference`, `live_db_seed_sequences`, `live_db_z12_ranged_fx`, `live_db_tactical_range`, `live_db_scavdog` and `every_override_matches_its_seeded_sequence_row`.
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
  - the attack animation and VFX (one `image: true` screenshot at the shot, plus `spawn_actor` rows); for 24 and 1380 the tracer and impact are the NY-22a check (`getAmmoType`); if they are still missing, the next suspect is entity property 3 on NPCs (an NY-53 candidate);
  - the attack sound (a `client.audio.event` row; for 76, `mob_scav` attack);
  - the hit reaction on the creature when the player hits it, and on the player when it hits the player (screenshot plus the server `effect_hit` row); the SCT text for a crit (not shown as a glance, from the cancelled NY-23);
  - the target reticle or facing toward the player on aggro (NY-35);
  - the attacker name in the combat log (read the chat log through `client_lua_eval`, or screenshot it);
  - the death.
- Fix the NY-10 gaps (its § Gaps to redo): a rebuilt server, a real ranged ability on the hotbar, each ability id logged next to its combat-log row, `lab_timeline` in the same window, 4-6 m stand-off. Compare each beat with the NY-10 rows. Check every driver claim against the server log before saving.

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

- **Agent:** the owner or Lomiada (human). **Depends:** NY-50, NY-51, D-NY8 (decided; NY-52 is BlockedDependency: Lomiada after L3 and the fixes).
- The orchestrator hands over `uat-checklist.md`. The owner's result rows go into its "Owner retest" column (through a packet-coder or `ops` commit). Sound and on-screen sync are Done only here.

### NY-53 Lab fix packets (reserved)

- **Agent:** packet-coder, one per finding. The architect cuts each from an NY-50, NY-51 or NY-52 FAIL row, or an NY-41 `#[ignore]`, in the shape of the wave 3-4 packets (§ Packet rules), with worktrees `ny-53a`, `ny-53b` and so on. Reserved ids: event sets 1601-1609, sequences 3101-3119. After the fixes, the failing beats are re-run in the lab (ask first).

---

## Wave 7: review and close-out (2 packets)

### NY-60 Campaign review loop

- **Agent:** packet-reviewer (read-only), passes per the campaign-packet skill § 4. **Depends:** wave 6 (or its FAIL rows recorded UNRESOLVED with a blocker).
- **Scope:** every NY commit on `npc-combat-all/pr2-integration` (diff base `origin/main`). It runs next to NX-40 and NR-50 on the same branch; the orchestrator may merge the three into one review if one reviewer can hold them.
- **Checks:** docs match behaviour; every decision has its implementation, or is BlockedDecision; every RECONSTRUCTED row is labelled; there is no generic substitution (D-NY2); links and anchors resolve; no generated block was hand-edited; and the status-doc lines NY-61 owes are listed.
- **Fix notes** go to one fresh packet-coder in `npc-combat-all`.

### NY-61 Close-out

- **Agent:** documentation-writer. **Depends:** NY-60 `ship`; runs with NX-41 and NR-51 (one close-out for the combined PR if the orchestrator prefers).
- **Files:** `docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` (once, R9), and `docs/reverse-engineering/findings/README.md` and `docs/reverse-engineering/README.md` (index rows and the `re-findings-count` block). Also this folder's README (final statuses), `RESUME.md`, and the registry `## Lab results`.
- **Do:** list what is verified in the live client against what is not; carry every UNRESOLVED row with its blocker and class; put the owner steps still owed (D-NY8, if not done) into `unified-uat.md`. The orchestrator empties `.claude/state/active-campaign` and `ops` posts the board handoff.
- **Rules:** R1, R3, R6, R8, R11.
