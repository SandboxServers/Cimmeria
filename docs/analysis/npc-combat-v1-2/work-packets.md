# NPC combat V1.2: work packets

Ledger: [README.md](README.md). This file holds the dispatch rules, the rules every packet carries, the contract, wave 1 (foundation, shared research, the shared hit fix) and wave 2 (NPC-specific research and the lab probe). The NY-20 gate and waves 3-7 are in [work-packets-w3-w7.md](work-packets-w3-w7.md), which uses the rules and contract here.

- Campaign folder: `docs/analysis/npc-combat-v1-2/`.
- Branch prefix: `npc-combat-v1-2/`. Worktree names: `ny-<id>` (for example `ny-11`).
- Integration branch (D-NY7): `npc-combat-all/pr2-integration`, worktree `npc-pr2` (amended 2026-11-29: PR 1 merged as #2098, `066e4b913`; the Status sha is the `merge-noff` commit). NY ships in the combined NX+NR PR from it.

## Dispatch rules

- `ops` cuts each packet branch at the current integration head ("branch at SHA") and makes one worktree and one test database (`sgw_ny_<id>`) on it. Never cut from `origin/main`.
- **The coder's first step** in every code or docs packet: `Set-Location <worktree>; git merge --ff-only npc-combat-all/pr2-integration` (the branch is local to the shared repo; no fetch). If fast-forward fails because the integration head moved, run `git merge --no-ff --no-edit npc-combat-v1-1/integration-nx-nr` instead. If that conflicts, stop and return `blocked - integration merge conflict`.
- Reviewers review only the packet's own commits: `<merge-base with the integration head>..<packet head>`, excluding the first-step merge commit.
- After the packet's review loop returns `ship`, `ops` merges it back with `merge-noff.ps1` and retires the packet worktree with `rm-worktree.ps1 --merged-into <PR> ny-<id>` once the combined PR merges.
- Every packet is `Host: windows`. A worker on another platform returns `blocked`.
- The report path is `<worktree>\.claude\reports\npc-combat-v1-2\<packet>-coder.md` (a domain agent uses the same path). Sections: `Summary`, `Files`, `Tests` (each test and why it fails on revert), `Lane` (the `status=` line of each check), `Findings` (surprises and anything left over).
- Return exactly one line: `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.
- Research packets return `done` with UNRESOLVED rows when the evidence is not there. Absence is a finding, never a reason to guess.
- **No packet drives the lab** (D-NY11). NY-10, NY-50 and NY-51 are orchestrator steps: ask "may I use the lab now?", wait for a yes, then brief a `lab-driver` with the lab-uat skill.
- Waves 1 and 2 dispatch **together** (10 agents, NY-11 as soon as NY-01 is integrated). Their file sets are disjoint. The orchestrator asks about NY-10 in the same turn.

## Rules (part of every packet)

- **R1** Work only in your worktree. Start every shell call with `Set-Location <worktree>;`. Use PowerShell, never Bash.
- **R2** Every compiling cargo call goes through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo <cmd> -p <crate>`. Run live-DB tests with `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never call `cargo` directly. Read the lane's summary and failures file; never rerun a check just to see its output.
- **R3** Edit only the files your packet names. No `git stash`, no `git worktree prune`, no push. Commit once, locally, with the subject given and the attribution lines from your brief.
- **R4** Game data lives in seeds under `db/resources/` only, never in `db/scripts` migrations or one-off UPDATEs. Keep each INSERT on one line, in the file's existing column order. Use only ids from C1.
- **R5** Files have a soft cap of 500 lines and a hard cap of 700. New logic goes in a new file. A file already over 500 (`damage_apply/mod.rs`, `fight.rs`, `dispatch.rs`, `follow.rs`, `summon.rs`) grows by at most the lines your packet names.
- **R6** Files under `docs/` are CRLF. After writing one, normalise it: `$p='<absolute path>'; $nl=[string][char]13+[char]10; $t=[IO.File]::ReadAllText($p) -replace '\r?\n',$nl; [IO.File]::WriteAllText($p,$t)`. Always use absolute paths with `[IO.File]`. Never hand-edit a `<!-- gen:NAME -->` block.
- **R7** A behaviour change needs a test that fails when the change is reverted. Live-DB tests are gated with `require_db_or_skip!`, have `live_db` in the fn or module name, and take their URL from `test_support::database_url()`. Sentinel ids fit in `i32` (from `0x7000_0000`).
- **R8** A log line that carries an id carries its name next to it (`template_id` with `template_name`, `ability_id` with `ability_name`, `event_id` with `event_name`). NPC-only negative rows are `debug!`; WARN only when a player or pet is involved. No IPs, credentials or account names anywhere. Client paths appear only as `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`.
- **R9** No packet before NY-61 touches `docs/gap-analysis*`, `docs/project-status.md` or `docs/guides/unified-uat.md`. No packet touches `docs/analysis/npc-combat-reference/`, `npc-combat-v1-1/` or `npc-combat-v2/` (only the NY-20 architect note may). No packet touches `crates/cell-world/src/cell/combat/combat_profile/` or `debug_area_combat/reference/placeholder_policy.rs` (NR-15).
- **R10** You get 5 reruns of any one lane check. After that, stop and return `blocked`, with a worknote in your report.
- **R11** Evidence: label every new fact with one of the six classes (README § Evidence classes). Never present RECONSTRUCTED as original. Every new or changed seed row carries the C4 comment. Never use an asset from outside the creature's own packages or weapon KD (D-NY2).
- **R12** Never copy, rehost or commit client files (packages, paks, extracted assets, screenshots of extracted assets). Cite them by package and export path.

Lane crates:

- `cimmeria-cell-world` (`crates/cell-world`)
- `cimmeria-cell-combat` (`crates/cell-combat`)
- `cimmeria-cell` (`crates/cell`)
- `cimmeria-resources` (`crates/resources`)

The standard check order is:

1. `cargo fmt -p X`
2. `cargo clippy -p X --all-targets -- -D warnings`
3. `cargo nextest run -p X <filter>`
4. the live-DB filter, if the packet has one

## Contract

### C1 Id blocks

Checked free on 2026-11-28 in the seeds, in `CookedDataKismetSetEvent.pak` and in `CookedDataKismetSeqEvent.pak`. V1.1 owns event sets 1550-1559 and sequences 3030-3049; V2 C2 leaves 1560-1599 and 3050-3099 free and NY does not use them.

| What | Ids | Owner |
|---|---|---|
| Event sets | 1600 ScavDog attack (t76 + 1433); 1601-1609 reserved for NY-32/33 and NY-53; 1610-1619 reserved for NR creature bindings through NY-24 | NY-31; NY-20 assigns the rest |
| Sequences | 3100 ScavDog attack (event 1001 Ability_End); 3101-3129 reserved | NY-31; NY-20 assigns the rest |
| New resources table | `resources.npc_ability_presentation` (only if D-NY4 takes the recommendation) | NY-24 |
| Templates, spawns, abilities, effects, NVP ids | none. NY edits templates 4, 76, 1381 (and the D-NY5 list) in place. | NY-25, NY-34 |

Every sequence in 3100-3129 is absent from the cooked pak, so each needs a C2 override.

### C2 `SequenceOverride` (inherited from V1.1 C3)

In `crates/resources/src/base/sequence_overrides.rs` (its tests move to `sequence_overrides_tests.rs` in NY-02):

```rust
pub struct SequenceOverride {
    pub sequence_id: u32,
    pub event_id: u32,
    pub kismet_script_name: &'static str,
    /// (Name, Value) pairs, emitted in this order, both attribute-escaped.
    pub nvps: &'static [(&'static str, &'static str)],
}
```

The working reference is the Titan block (`sequence_overrides.rs:137-181`, seeds in `db/resources/Events/Seed/straegis_titan_events.sql`): event 1001, `KIS-abilities_human.KIS-SA_Effect_Source`, NVPs `pfx1`, `sAnimOneShot`, `cAnimOneShot`, `useAnims='1'`. The test `every_override_matches_its_seeded_sequence_row` requires each override to match its seeded `sequences` row and NVP rows exactly.

### C3 Test layout

The corrective tests live in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/`. NY-01 creates `mod.rs` and **every** file below as a stub holding `//! <packet> fills this.`, so later packets never share a file.

| File | Owner |
|---|---|
| `mod.rs` (Z12 constants, `z12_row`) | NY-01 |
| `hit_reaction.rs` | NY-11 |
| `phase_sequences.rs` | NY-21 |
| `ranged_fx.rs` | NY-22 (NY-32, NY-33 append in separate `mod` blocks) |
| `presentation_binding.rs` | NY-24 |
| `names.rs` | NY-25 |
| `tactical_range.rs` | NY-26 |
| `scavdog.rs` | NY-31 |
| `lieutenant.rs` | NY-34 |
| `ai_audit.rs` | NY-35 (NY-36 appends a separate `mod` block) |
| `regression.rs` | NY-41 |

Reuse the V1 helpers from `debug_area_combat/live_db.rs` (`fight_space`, `spawn`, `pass`, `set_pools`, `with_prefix`) and `reference::ref_row` / `world_records` (both visible from `corrective/` as `super::super::reference::ref_row` and `super::super::world_records`). Live-DB tests sit in `mod live_db { ... }` inside the owner's file, in the shape of `reference/pru.rs`.

### C4 Seed comments

Put one line directly above each changed or added row:

```sql
-- RECONSTRUCTED (NY-31): ScavDog attack; anim sAttack1 + VFX-ScavDog.VFX-Attack paired by name (STRONGLY INFERRED, NY-06); no cooked binding exists
-- EVIDENCE (NY-25): ORIGINAL CLIENT VERIFIED; client TextStrings 6968 'Prisoner Retrieval Unit' (NY-07)
```

### C5 Evidence registry row (NY-01 defines the file)

One table per Z12 creature plus one for the shared hit pipeline, with these columns:

```text
| Field | Value | Class | Source (file:line, package.export, or PR) | Packet |
```

Fields: template id and name; body set; weapon component; AnimSet; each animation role (idle, walk, run, combat idle, melee, ranged, hit, crit hit, death); particle systems; audio events; ability and effect ids; ability, effect and entity event sets and sequence ids; name id and client text; server path; runtime test; lab result.

### C6 Telemetry

All on existing targets. Use `debug!` for NPC-only rows (R8).

- `abilities.sequence`, `event = "effect_hit"` (NY-11) and `event = "effect_phase"` (NY-21): `ability_id`, `ability_name`, `effect_id`, `effect_script`, `event_set_id`, `event_id`, `event_name`, `sequence_id`, `source_id`, `target_id`, `result_code`. `EffectDef` has no name field, so `effect_script` (its `script_name`, or `"none"`) stands next to `effect_id`.
- `abilities.sequence`, `outcome = "no_sequence_for_event"`: an effect has an event set but `sequence_map` has no row for the event. Same fields, no `sequence_id`.
- `abilities.sequence`, `event = "presentation_override"` (NY-24): `template_id`, `template_name`, `ability_id`, `ability_name`, `from_event_set_id`, `to_event_set_id`.

### C7 Target hit sequence (NY-11)

Result code to event (the `RC_*` constants in `crates/entity/src/abilities/defs.rs:198-203`; event names from `sequence_event_name`, `defs.rs:61-83`):

| Result code | Event | Name |
|---|---|---|
| `RC_HIT` (1) | 2002 | `Effect_Hit_Normal` |
| `RC_CRITICAL` (3) | 2003 | `Effect_Hit_Crit` |
| `RC_DOUBLE_CRITICAL` (4) | 2004 | `Effect_Hit_Double_Crit` |
| `RC_GLANCING` (5) | 2005 | `Effect_Hit_Glancing` |
| `RC_MISS` (2) | 2006 | `Effect_Hit_Miss` |
| `RC_NONE` (0) or any other | none | NY-21 handles 2000/2001/2007/2008 |

The legacy mapped `None` to 2008 (`AbilityManager.py:255-262`). NY-11 sends nothing for `RC_NONE` until NY-03 says what 2008 does on a hit.

Routing and args (legacy `playSequence`, `AbilityManager.py:879-893`): method `ON_SEQUENCE` on the **target** entity, `WireRoute::SelfAndWitnesses`, args `ability_sequence_args(sequence_id, attacker_id, target_id as i32, 0)`. For each effect id of the ability, in order, whose `EffectDef.event_set_id` is `Some(set)` and whose `sequence_map[(set, event)]` exists: one send, deduplicated on `sequence_id`. Sent right after the hit's `onEffectResults`.

```rust
// crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs
pub(super) const fn target_hit_event(result_code: u8) -> Option<i32>;
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(in crate::cell::abilities) struct EffectSequence { pub effect_id: i32, pub event_set_id: i32, pub event_id: i32, pub sequence_id: i32 }
/// Any effect event (NY-21 reuses it for 2000/2001/2007/2008).
pub(in crate::cell::abilities) fn plan_effect_sequences(space_mgr: &SpaceManager, effect_ids: &[i32], event_id: i32) -> Vec<EffectSequence>;
/// `label` is the C6 `event` value: "effect_hit" or "effect_phase".
pub(in crate::cell::abilities) async fn send_effect_sequences(attacker_id: u32, target_id: u32, ability_id: i32, rows: &[EffectSequence], result_code: u8, label: &'static str, tx: &mpsc::Sender<CellToBaseMsg>, space_mgr: &SpaceManager);
/// `target_hit_event`, then plan, then send with "effect_hit"; nothing for `None`.
pub(super) async fn send_target_hit_sequences(attacker_id: u32, target_id: u32, ability_id: i32, effect_ids: &[i32], result_code: u8, tx: &mpsc::Sender<CellToBaseMsg>, space_mgr: &SpaceManager);
```

Clippy's `too_many_arguments` fires above 7; put `#[allow(clippy::too_many_arguments)]` with a one-line reason on `send_effect_sequences` only.

### C8 Lab evidence (NY-10, NY-50, NY-51)

The orchestrator writes `docs/analysis/npc-combat-v1-2/lab/<packet>.md` with one row per beat:

```text
| Step | Creature (template id, name) | Ability (id, name) | Expected | Screenshot (saved path) | Client rows (spawn_actor, audio.event, entity_method msg_id; ts) | Server rows (abilities.sequence, npc_ai.stance; ts) | Verdict | Class |
```

Verdicts are PASS, FAIL or NOT VERIFIED. Sound rows are PASS only with a `client.audio.event` row, and stay subject to the D-NY8 sign-off. A presentation row needs a screenshot taken with `image: true` and the client row; a server row alone is NOT VERIFIED. Commit no images (R12); cite the saved path.

---

## Wave 1: foundation, shared research and the shared hit fix (6 packets)

NY-01 and NY-02 have disjoint files. NY-11 starts once NY-01 is integrated. Merge order: NY-01, NY-02, NY-11, then NY-03, NY-04, NY-05 (docs) in any order. The wave review covers NY-01, NY-02 and NY-11 (the RE packets get packet reviews only).

### NY-01 Evidence registry and `corrective/` test stubs

- **Agent:** packet-coder. **Host:** windows. **Depends:** none.
- **Branch:** `npc-combat-v1-2/NY-01-registry-stubs`. **Worktree:** `ny-01`.
- **Commit:** `test(npc-combat): V1.2 evidence registry and corrective test stubs (NY-01)`
- **Files:**
  - new `docs/analysis/npc-combat-v1-2/evidence-registry.md`;
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/mod.rs`: add `mod corrective;` after `mod cover;` (1 line);
  - new `debug_area_combat/corrective/mod.rs` and the ten stubs from C3.
- **Do:**
  1. Registry: copy the six-class legend from README § Evidence classes. Add one C5 table each for NID Guard (24), PRU (4), ScavDog (76), Jaffa Guard (1380), Jaffa Lieutenant (1381), and a `Shared hit reaction` table. Fill fields only from README F1-F7 and the seeds (`db/resources/Entities/Seed/entity_templates.sql`, `entity_templates_debug_area_reference.sql`, `db/resources/Events/Seed/event_sets_sequences.sql`). Mark every client row the findings do not settle as UNRESOLVED and name the packet that settles it (NY-03..NY-10). Add `## Open (UNRESOLVED)` and `## Runtime results` (creature, test, packet, result; NY-41 fills it) and `## Lab results` (NY-50/51 fill it).
  2. `corrective/mod.rs`: a `//!` doc naming the campaign; `mod` lines for the ten stubs; these constants, with doc lines:
     ```rust
     pub(super) const NID: (&str, i32) = ("DebugArea_Ref_NID", 24);
     pub(super) const PRU: (&str, i32) = ("DebugArea_Ref_PRU", 4);
     pub(super) const SCAVDOG: (&str, i32) = ("DebugArea_Ref_ScavDog", 76);
     pub(super) const JAFFA_GUARD: (&str, i32) = ("DebugArea_Ref_JaffaGuard", 1380);
     pub(super) const JAFFA_LIEUTENANT: (&str, i32) = ("DebugArea_Ref_JaffaLieutenant", 1381);
     /// The Z12 attack abilities: 559 SMG burst, 221 Energy Shock, 1433 Mob Strike, 584 staff ranged, 710 Staff Melee AA.
     pub(super) const Z12_ABILITIES: [i32; 5] = [559, 221, 1433, 584, 710];
     ```
  3. One no-DB test in `corrective/mod.rs`: `corrective_constants_match_the_z12_rows`. For each of the five constants, `super::reference::ref_row(&super::world_records(), tag).template_id == template`. Use the field name `ref_row` returns (read `reference/mod.rs:25`). Add `#[allow(dead_code)]` only on `Z12_ABILITIES` until NY-11 uses it.
- **Tests:** `corrective_constants_match_the_z12_rows` (unit, no DB). Revert proof: changing a template in `spawnlist_debug_area_reference.sql` or a constant fails it.
- **Lane:** `fmt`, `clippy --all-targets -- -D warnings`, `nextest run -p cimmeria-cell corrective`, all `-p cimmeria-cell`. R6 on the registry.
- **Docs:** the registry is this packet's docs row ("Campaign packet scope" row of `docs/agents/doc-update-map.md`).
- **Rules:** R1-R3, R5-R9, R11.

### NY-02 Move the `sequence_overrides` tests out of the file

- **Agent:** packet-coder. **Host:** windows. **Depends:** none.
- **Branch:** `npc-combat-v1-2/NY-02-seq-override-tests`. **Worktree:** `ny-02`.
- **Commit:** `refactor(resources): sequence override tests in their own file (NY-02)`
- **Why:** `sequence_overrides.rs` is 469 lines; NY-31 and NR bindings add overrides. The tests (`mod tests`, about lines 237-469) move out so the data can grow.
- **Files:** `crates/resources/src/base/sequence_overrides.rs`; new `crates/resources/src/base/sequence_overrides_tests.rs`.
- **Do:**
  1. Before editing, run step 3 of the lane once and note the test count in your report.
  2. Cut the body of `mod tests { ... }` into the new file unchanged (it starts with `use super::*;`). Replace the block with:
     ```rust
     #[cfg(test)]
     #[path = "sequence_overrides_tests.rs"]
     mod tests;
     ```
     `served_catalog/mod.rs` uses the same `#[path]` form. Change no test body, no data and no public item.
- **Tests:** none new. The proof is the same test count and names before and after, including `generated_xml_with_nvps_matches_shipped_2822_byte_for_byte` and `every_override_matches_its_seeded_sequence_row`.
- **Lane:**
  1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-resources`
  2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-resources --all-targets -- -D warnings`
  3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-resources sequence`
  4. `pwsh tools/build-lane/live-db-test.ps1 every_override_matches_its_seeded_sequence_row`
- **Docs:** none (no behaviour change).
- **Rules:** R1-R3, R5, R10.

### NY-03 Client hit-reaction pipeline (RE)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** G2 (the client tree).
- **Branch:** `npc-combat-v1-2/NY-03-hit-reaction-re`. **Worktree:** `ny-03`.
- **Commit:** `docs(re): client hit-reaction pipeline for NPC targets (NY-03)`
- **Read first:** `.claude/agent-memory/game-archaeology-specialist/` (grep `hit`, `KD_MOBs`, `onEffectResults`); `docs/protocol/client-method-dispatch-table.md`; `docs/reverse-engineering/findings/scavdog-combat-assets.md`, `creature-animation-path.md`, `npc-attack-presentation.md`; README F1-F1c. Use the re-lookup skill order.
- **Files:** new `docs/reverse-engineering/findings/hit-reaction-pipeline.md`; one new memory file under `.claude/agent-memory/game-archaeology-specialist/` plus its index line in that folder's `MEMORY.md`. Do **not** edit `findings/README.md` (NY-40 adds the index rows).
- **Answer, each with a class and a source:**
  1. For the effect event sets the Z12 abilities use (find them: `resources.effects.event_set_id` for each effect of 559, 221, 1433, 584, 710), which sequences exist for events 2000-2008, in the seeds and in `data\cache\CookedDataKismetSeqEvent.pak`, and with which KIS script and NVPs.
  2. Decode those scripts with `cimmeria-upk`: which pawn plays what (Source or Target), and what each reads (an NVP, the target's BodyComponent KismetData key such as `KD_MOBs` `MOB-Hit`, an AnimSet sequence such as `sHit`).
  3. The hit-reaction KD keys for the humanoid bodies (NID 24, Jaffa 1380) and for the PRU body (`Mul_CA-DroneFlyer*`). Where does each body's `Hit` come from?
  4. Ghidra: the `onEffectResults` handler (`0x00d07d40`). Does it trigger a reaction itself? Is `ResultCode` the server's `RC_*` or a client table index (B-62/Q4)? Is `EffectID` looked up (a cache element)?
  5. What `onSequence` fields a `_Target` script needs (`TargetID`, `PrimaryTarget`, `ImpactTime`, `ViewType`), and whether the client drops a sequence whose Source is an NPC with no weapon.
  6. What event 2008 does on a hit (C7's `RC_NONE` question), and whether 2000/2001 must precede 2002.
- **End the doc with** `## NY-11 conformance`: confirm C7 or list each change NY-21/NY-23 must make, and `## Asset gaps`: any creature whose hit reaction needs an asset it lacks (UNRESOLVED, D-NY9).
- **Lane:** none (docs). R6 on the finding.
- **Docs:** this finding ("New RE finding" row; NY-40 adds the index rows).
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-04 Weapon-source Kismet decode: Sing, Burst, Melee, Beam (RE)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** G2.
- **Branch:** `npc-combat-v1-2/NY-04-weapon-kismet`. **Worktree:** `ny-04`.
- **Commit:** `docs(re): weapon-source Kismet inputs for NPC shots (NY-04)`
- **Read first:** agent memory; `npc-attack-presentation.md`; `reference-npc-presentation.md`; README F2-F2e.
- **Files:** new `docs/reverse-engineering/findings/npc-ranged-weapon-fx-kismet.md`; one memory file plus its index line.
- **Answer:**
  1. Dump `KIS-abilities_human.upk` `KIS-SA_Sing_Source` (seq 3, ability 584), `KIS-SA_Burst_Source` (seq 15, 559), `KIS-SA_Melee_Source` (seq 346, 710) and `KIS-SA_Beam_Source` (seq 1866, 221) with `cimmeria-upk`. For each: the start event, every node in order, every input it reads (named variable, NVP, `SeqAct_ComponentSlotData` KeyName or slot index, `getAmmoType`), and what gates the `Loaded` pin.
  2. The exact difference between the Melee path (renders for the Jaffa) and the Sing path (does not). Rank the hypotheses: weapon slot index, ammo type from a player item, KD key absent on `WP_Staff_Plasma_4A`, a socket the staff lacks (`Muzzle`), a missing event (1000/1003+), the stance bytes.
  3. The weapon KD of `WP-Jaffa.WP_Staff_Plasma_4A` and `WP-Human.WP_SMG_1A`: every key, its pfx, sfx and socket names.
  4. Event set 15's events and sequences (the 559 charge loop 2606/2616/2607): which events the server must send, in which order, and with which NVPs.
- **End the doc with** `## Server inputs`: a table (input, what the client needs, what the server sends today, class) that NY-20 turns into NY-22.
- **Lane:** none. R6.
- **Docs:** this finding.
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-05 Native weapon-slot and stance inputs for an NPC Source (Ghidra)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** none (Ghidra project only).
- **Branch:** `npc-combat-v1-2/NY-05-weapon-slot-native`. **Worktree:** `ny-05`.
- **Commit:** `docs(re): native weapon-slot resolution for NPC pawns (NY-05)`
- **Read first:** agent memory (`creature-animation-path-nx07.md`, the headless Ghidra recipe); `docs/reverse-engineering/findings/creature-animation-path.md`; `docs/architecture/state-field-bits.md`; README F2a, F2c.
- **Files:** new `docs/reverse-engineering/findings/npc-ranged-weapon-fx-native.md`; one memory file plus its index line.
- **Answer (Ghidra MCP, then headless):**
  1. `SeqAct_ComponentSlotData` and `SeqAct_ComponentSlotAttachment` native exec: how they find the Source pawn's weapon (the appearance component list, an equipped item, an entity field), and what makes `Loaded` fire.
  2. Every writer of `pawn+0x3d0..0x3d2`. Which server messages feed each byte for an NPC: `onStateFieldUpdate` `BSF_InCombat`, `onMeleeRangeUpdate` (client method 22), `onTargetUpdate`, BeingAppearance.
  3. The source of `getAmmoType` and whether an NPC can have one without an inventory.
  4. Whether `onTargetUpdate` or `onMeleeRangeUpdate` is required before a weapon sequence plays.
- **End the doc with** `## Server inputs` (same table as NY-04) and `## Client-patch-only gaps` (D-NY9).
- **Lane:** none. R6.
- **Docs:** this finding.
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-11 Send the effect's target hit sequence (D-NY1)

- **Agent:** packet-coder. **Host:** windows. **Depends:** NY-01 merged (the `corrective/hit_reaction.rs` stub).
- **Branch:** `npc-combat-v1-2/NY-11-target-hit-sequence`. **Worktree:** `ny-11`.
- **Commit:** `fix(combat): send the effect's target hit sequence on every hit (NY-11)`
- **Contract:** C6, C7. Read C7 before editing.
- **Files:**
  - new `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence.rs` (at most 160 lines);
  - new `crates/cell-combat/src/cell/abilities/damage_apply/hit_sequence_tests.rs`;
  - `damage_apply/hit_wire.rs`: one field and one call;
  - `damage_apply/mod.rs`: exactly 3 added lines (`mod hit_sequence;`, `#[cfg(test)] mod hit_sequence_tests;` on two lines, and the `effect_ids` field in the `HitWire` literal at about line 398). It is 672 lines; R5 allows these 3;
  - `use_ability/sequence.rs` and `use_ability/mod.rs`: widen `ability_sequence_args`;
  - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/hit_reaction.rs`;
  - `docs/architecture/abilities-and-effects-system.md`, `docs/architecture/negative-logging-convention.md`.
- **Do:**
  1. `use_ability/sequence.rs`: change `pub(super) fn ability_sequence_args` to `pub(in crate::cell::abilities) fn ability_sequence_args`. In `use_ability/mod.rs`, add `pub(in crate::cell::abilities) use sequence::ability_sequence_args;`. Check the module path with `rg "mod abilities" crates/cell-combat/src/cell`.
  2. `hit_sequence.rs`: implement the five C7 items.
     - `target_hit_event`: a `match` on the `RC_*` constants from `cimmeria_entity::abilities`.
     - `plan_effect_sequences`: for each id in `effect_ids`, take `space_mgr.effect_defs.get(&id)`. Skip it if there is no def or `event_set_id` is `None`. Look up `space_mgr.sequence_map.get(&(set, event_id))`. Push an `EffectSequence` unless its `sequence_id` is already in the list. When the set has no row for the event, emit the C6 `no_sequence_for_event` debug row.
     - `send_effect_sequences`: for each row, call `wire_ledger::send(target_id, crate::mercury::method_idx::ON_SEQUENCE, ability_sequence_args(row.sequence_id, attacker_id, target_id as i32, 0), WireRoute::SelfAndWitnesses, ctx, tx, space_mgr).await`, with `ctx = WireCtx::new("damage_apply").ability(ability_id)`. Copy the import and call shape from `hit_wire.rs`. Then emit the C6 debug row with `event = label`. Take `ability_name` from `space_mgr.ability_defs` (grep `ability_name` in `damage_apply/` for the existing form).
     - `send_target_hit_sequences`: `target_hit_event`, then `plan_effect_sequences`, then `send_effect_sequences(.., "effect_hit", ..)`.
  3. `hit_wire.rs`: add `pub effect_ids: &'a [i32],` to `HitWire` with a doc line ("the ability's effects, for the target hit sequence, D-NY1"). Destructure it. Right after the last `onEffectResults` send and before `onStatUpdate`, call `super::hit_sequence::send_target_hit_sequences(entity_id, target_eid, ability_id, effect_ids, result_code, tx, space_mgr).await;`.
  4. `mod.rs`: in the `HitWire { ... }` literal add `effect_ids: ability_def.as_ref().map_or(&[][..], |d| d.effect_ids.as_slice()),`; add the two `mod` lines next to `mod hit_wire;` and `mod wire_rows_tests;`. Check that `rg "HitWire \{" crates/cell-combat` finds only this literal; if it finds more, set the field there too and list them in the report.
- **Tests:**
  - Unit, in `hit_sequence_tests.rs`. Copy the setup from `wire_rows_tests.rs`: `make_mgr_player_vs_npc`, `make_ability`, `drain`, Pistol Shot 592 and effect 654. Insert an `EffectDef` with `event_set_id: Some(0x7000_0001)` into `mgr.effect_defs`, and `sequence_map` rows `(0x7000_0001, 2002) -> 0x7000_0102`, `(…, 2003) -> 0x7000_0103` and `(…, 2006) -> 0x7000_0106`.
    1. `target_hit_event_follows_the_result_code_table`: every row of the C7 table, including `RC_NONE -> None`.
    2. `plan_uses_the_effect_event_set_and_skips_effects_without_one`: `plan_effect_sequences` over two effects, one with the set and one with `None`, gives exactly one row.
    3. `plan_sends_a_shared_sequence_once`: two effects on the same set give one row.
    4. `a_hit_sends_the_hit_sequence_to_the_target_audience`: run the hit through `apply_damage_to_target`, as `wire_rows_tests` does, with a forced `RC_HIT` (`seq_rolling` or the helper that test uses). Among the drained messages there is one `ON_SEQUENCE` whose args equal `ability_sequence_args(0x7000_0102, PLAYER, NPC as i32, 0)`. Revert proof: removing the call in `hit_wire.rs` leaves no such message.
    5. `a_miss_sends_the_miss_sequence`: the same with `RC_MISS`, expecting `0x7000_0106`.
  - Live-DB, in `corrective/hit_reaction.rs` `mod live_db`:
    1. `live_db_z12_abilities_resolve_their_hit_sequences`: load `load_ability_defs`, `load_effect_defs` and `load_event_set_sequences` (`crate::cell::spawner`) from `require_db_or_skip!()`. For each ability in `super::Z12_ABILITIES`, compute the `(effect_id, event_set_id, sequence_id)` rows for event 2002 the way `plan_effect_sequences` does (the test crate cannot call it; repeat the three-line lookup). Assert them against a pinned table. Query the DB once to build the table, and list it in the report. An ability with no rows is pinned as empty, with a `// NY-03 asset gap` comment, and named under Findings. Revert proof: deleting a pinned set's 2002 row from `event_sets_sequences.sql` fails it.
- **Lane:**
  1. `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-cell-combat`, then `-p cimmeria-cell`
  2. `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-cell-combat --all-targets -- -D warnings`, then `-p cimmeria-cell`
  3. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell-combat damage_apply`
  4. `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-cell corrective`
  5. `pwsh tools/build-lane/live-db-test.ps1 live_db_z12_abilities_resolve_their_hit_sequences`
- **Docs:**
  - `abilities-and-effects-system.md`: a `### Target hit sequence (D-NY1)` subsection with the C7 table, the routing, the legacy source and "not yet seen in a client (NY-50)". This is the "Abilities, effects" row.
  - `negative-logging-convention.md`: the `no_sequence_for_event` row (the "negative log" row).
  - If `docs/architecture/observability-target-catalog.md` lists `abilities.sequence` events, add `effect_hit`; otherwise leave it alone (NR-15 also edits that file).
- **Rules:** R1-R3, R5-R8, R10, R11.

---

## Wave 2: NPC-specific research and the lab probe (5 packets)

All docs except NY-10. They dispatch with wave 1. Packet reviews only; no wave review (docs with disjoint files). Merge in any order.

### NY-06 ScavDog attack binding and FMOD path (RE)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** G2.
- **Branch:** `npc-combat-v1-2/NY-06-scavdog-binding`. **Worktree:** `ny-06`.
- **Commit:** `docs(re): ScavDog attack binding and FMOD path (NY-06)`
- **Read first:** agent memory (`scavdog-combat-assets-nc05.md`); `docs/reverse-engineering/findings/scavdog-combat-assets.md`; README F3-F3b; C1, C2.
- **Files:** new `docs/reverse-engineering/findings/scavdog-attack-binding.md`; one memory file plus its index line.
- **Answer:**
  1. Decode `KIS-abilities_human.KIS-SA_Effect_Source` (the Titan's script). Can it play `sAnimOneShot` on a creature Source pawn whose AnimSet is `MOB_ScavDog` (`sAttack1`)? `pfx1` at a named socket? `sfx1`? With `useAnims=1`? List every NVP it reads.
  2. Is `VFX-ScavDog.VFX-Attack` a ParticleSystem? Which ScavDog socket fits a bite (`Top` on `Bip01_Head` is the candidate; no mouth socket exists)? Mark the pairing STRONGLY INFERRED at best.
  3. FMOD: show how the seed form `abil_hum/statecast/interupt` resolves to a `.fev` project, group and event. Then confirm that `mob_scav/characters/attack` (and `.../hit`) resolve the same way, from `mob_scav.fev`.
  4. Template 76's entity event set (`entity_templates.event_set_id`, sent by `onKismetEventSetUpdate`, SpawnableEntity method 9): does any cooked entity event set carry a creature attack event? Could that be the original binding?
  5. Every other template that casts 1433 or 983 (seeds) and whether its own package has an attack sequence and attack VFX. This is the NR-22..25 input for NY-24.
- **End the doc with** `## Seed for sequence 3100`: the script name, event id and NVP list (name, value, class) NY-31 copies. If any part is not evidenced, write UNRESOLVED and what blocks it.
- **Lane:** none. R6.
- **Docs:** this finding.
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-07 Client name texts for the nameless templates (RE)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** G2.
- **Branch:** `npc-combat-v1-2/NY-07-name-texts`. **Worktree:** `ny-07`.
- **Commit:** `docs(re): client name texts for nameless NPC templates (NY-07)`
- **Read first:** `docs/reverse-engineering/findings/npc-unknown-ability-id.md`; README F4; `crates/wire/src/mercury/aoi/create.rs:224-260`.
- **Files:** new `docs/reverse-engineering/findings/npc-name-ids.md`; one memory file plus its index line.
- **Answer:**
  1. Read the client's TextStrings source (the one `onBeingNameIDUpdate`, `0x00e02980`, reads). Give the client text for ids 7599, 6968, 8917 and 8918, and compare each with `db/resources/Texts/Seed/texts.sql`.
  2. Search the client texts for each nameless template's noun: "Scav", "ScavDog", "Battle Walker"/"BattleWalker" (70, 1569), "Horden" (72), "Jaffa Volunteer" (207) and "Lethander" (220). Give the id, text and class. If there is none, say so.
  3. For a literal `name` (`onBeingNameUpdate`): does `unitName` in `ChatEvents.lua` show it in the combat log? Give the Lua line.
- **End the doc with** `## Seed for NY-25`: one row per template (template, current name_id or name, proposed name_id or literal, class, needs D-NY5 yes or no).
- **Lane:** none. R6.
- **Docs:** this finding.
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-08 Guard vs Lieutenant original data (RE)

- **Agent:** game-archaeology-specialist. **Host:** windows. **Depends:** G2.
- **Branch:** `npc-combat-v1-2/NY-08-guard-lieutenant`. **Worktree:** `ny-08`.
- **Commit:** `docs(re): Praxis Jaffa Guard vs Lieutenant evidence (NY-08)`
- **Read first:** README F5; `db/resources/Entities/Seed/entity_templates.sql:324,335`; `entity_templates_debug_area_reference.sql:7-13`; `.claude/agent-memory/` (grep `Jaffa`, `Praxis`).
- **Files:** new `docs/reverse-engineering/findings/jaffa-guard-lieutenant.md`; one memory file plus its index line.
- **Answer, with a class per row:**
  1. Client texts 8917 and 8918, and any description or tooltip texts tied to them.
  2. Whether the 159 torso `AR_JM_PT1_PT100PT101PC100PS100` (and each of its parts) exists in the client packages, and how it differs visually: materials, shoulder or chest pieces.
  3. Any Lieutenant-specific weapon, ability, level, faction or AI value: in `deprecated/` (the legacy server and any SQL there), mission and dialog content (`db/resources/` missions and dialogs that spawn or name either one), and the client (cooked data that lists NPC types).
  4. Every world spawn of 159 and 160 (seeds) and their roles (for example a Lieutenant leading Guards).
- **End the doc with** `## Seed for NY-34`: each evidence-backed difference for template 1381 (column, value, class, source). Report invented-looking differences as "no evidence", never as a proposal.
- **Lane:** none. R6.
- **Docs:** this finding.
- **Rules:** R1, R3, R6, R8, R9, R11, R12.

### NY-09 AI behaviour audit against the findings

- **Agent:** npc-ai-spawn-advisor (read-only on code; writes one doc). **Host:** windows. **Depends:** none.
- **Branch:** `npc-combat-v1-2/NY-09-ai-audit`. **Worktree:** `ny-09`.
- **Commit:** `docs(npc-combat): V1.2 AI behaviour audit (NY-09)`
- **Read first:** the findings file §4 and §7 (the orchestrator passes its path); README F6-F6a; `docs/gameplay/npc-ai.md`; `crates/cell-combat/src/cell/service/npc_ai/` (`ability_select.rs`, `fight.rs`, `fight_target.rs`, `idle_aggro.rs`, `chase/policy.rs`, `combat_stance.rs`, `leash/`); `crates/cell-world/src/cell/service/npc_ai/leash/policy.rs`; `deprecated/python/cell/SGWMob.py`, `SGWBeing.py`.
- **Files:** new `docs/analysis/npc-combat-v1-2/ai-audit.md` only.
- **Do:** for each item, give the current behaviour (file:line), the legacy behaviour, the class, and whether it is a defect against the findings (yes, no, or unknown, with the reason):
  1. idle-to-combat: the stance announce, `onTargetUpdate` on aggro (F2c), the first-shot timing;
  2. combat-to-idle: the stance clear and pending casts;
  3. aggro acquisition: radius, vertical band, line of sight, assist;
  4. disengage: target lost, target dead, the player released or out of AoI;
  5. leash: distance, hysteresis, vertical cap;
  6. return to spawn: speed, health and pools on arrival, facing, re-aggro suppression;
  7. weapon-dependent ranges: `effective_max_range` for 559, 584, 221, 1433 and 710 against their seeded `max_range`, `NPC_ATTACK_RANGE`, the chase stop distance and cover. Mark everything D-NY3 decides.
- **End the doc with** `## Packets`: at most two fix packets (NY-35, NY-36), each sized for about 40k tokens: files, the change, the revert-failing test and the lane checks. Name nothing D-NY3 owns.
- **Lane:** none. R6.
- **Docs:** this file.
- **Rules:** R1, R3, R6, R8, R9, R11.

### NY-10 Lab: diagnostic probe of the ranged FX and the hit baseline

- **Agent:** the orchestrator with a `lab-driver` (lab-uat skill). **No packet drives the lab.** **Host:** windows. **Depends:** ask "may I use the lab now?" and wait for a yes (D-NY11).
- **Branch / worktree:** none. The orchestrator saves `docs/analysis/npc-combat-v1-2/lab/ny-10-probe.md` (C8) and an `ops` commit adds it to the integration branch with the subject `docs(npc-combat): V1.2 lab probe results (NY-10)`.
- **Steps for the driver brief** (Debug Area, world 1300, Z12; stand 4-6 m off targets and clear dialogs first):
  1. Let the NID Guard (24) aggro, with the player idle. Take one `image: true` screenshot mid-burst. Take a `lab_timeline` window of 10 s around the first three shots: the server `npc_ai.stance` and `abilities.sequence` rows, and the client `entity_method` (msg 1), `spawn_actor` and `audio.event` rows. This is the `npc-attack-presentation.md` acceptance test.
  2. The same for the Jaffa Guard (1380) at about 15 m, for the first 584 shots before it closes.
  3. `client_mem_read` of `pawn+0x3d0..0x3d2` on the Jaffa Guard and the NID pawns while they fight, and on the player pawn for comparison.
  4. Hit baseline: the player shoots the ScavDog (76) and the PRU (4) three times each, with a screenshot on the hit. Record whether any reaction plays (expected: none before NY-11).
- **Output:** C8 rows. The orchestrator checks the driver's claims against the server log before saving.
- **Feeds:** NY-20 (the NY-22 shape) and the NY-50 baseline.
