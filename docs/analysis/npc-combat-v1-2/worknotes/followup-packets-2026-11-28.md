# NPC combat PR 2: follow-up packets (architect, 2026-11-28)

> **Inputs**: the NR-41b, NY-53e, NY-53c and NX-32a rulings (`worknotes/nr-41b-ruling.md` in V2, `ny-53e-ruling.md` and `ny-53c-ruling.md` here, `nx-32a-ruling.md` in V1.1), the NY-53e death audit (`ny-53e-death-audit.md`), the NY-53f finding (`docs/reverse-engineering/findings/npc-name-ids.md` § Seed for NY-53g), owner decisions D-NY14 (decided 2026-11-28) and D-NY15 (decided 2026-11-29: A; NY-53j cancelled).
> **Replaces**: the NR-41d and NY-53d paragraphs and the NY-53g row of [lomiada-uat-2026-11-28-reconcile.md](lomiada-uat-2026-11-28-reconcile.md) § 3.
> **Not cut here**: NY-53h (cut in ny-53a-ruling.md, R3). NX-32a-f1, NX-32e and NX-32f are already queued in the NX-32a ruling and are not repeated.
> **Evidence status**: every packet below reports TEST ONLY / NOT TESTED LIVE until its lab row runs.

## 1. Rules every packet carries (Q1-Q10, restated)

A packet-coder skips CLAUDE.md, so each brief points here and at its own section. These are reconcile § 3 Q1-Q10 in short form.

- **Q1 Worktree and shell.** `Host: windows`. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<worktree>`, in PowerShell, and start every call with `Set-Location <that path>;`. First step: `git merge --ff-only npc-combat-all/pr2-integration`. If that is not a fast-forward, return `blocked - not a fast-forward`.
- **Q2 Lane, in the foreground.** Never run `cargo` directly. In order: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `pwsh tools/build-lane/lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`, then `pwsh tools/build-lane/lane.ps1 cargo nextest run -p <crate> <filter>`. Live-DB tests: `pwsh tools/build-lane/live-db-test.ps1 <filter>`. At most 5 reruns per check.
- **Q3 Scope and git.** Edit only the files the packet names. No `git stash`, no `git worktree prune`, no push, no amend, no reset. Make one local commit with the files added by explicit path, the packet's commit subject and the attribution lines from your brief.
- **Q4 Seeds.** Seeds live only under `db/resources/`; never write a `db/scripts/` migration. One INSERT per line. Put an evidence-class comment line above each new or changed row.
- **Q5 File caps.** Soft cap 500 lines, hard cap 700. `crates/cell-combat/src/cell/service/npc_ai/fight.rs` is 622 lines and `crates/cell-combat/src/cell/abilities/death/mod.rs` is 686: add no logic to either, only the call lines this file names.
- **Q6 CRLF docs.** Every `docs/**/*.md` file is CRLF. After editing one, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` with an absolute path.
- **Q7 Tests.** A behaviour change needs a test that fails when the change is reverted. Live-DB tests have `live_db` in the name and start with `let pool = require_db_or_skip!();`.
- **Q8** No generic substitution (D-NY2): name only assets from the creature's own packages or its own weapon KD.
- **Q9 RE.** The client tree is `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`. Never copy client files or decompiled bodies into the repo. Cite the package, export index or path, and counts.
- **Q10** Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md` or any `<!-- gen:NAME -->` block (do not run `regen.py`; the close-out does).

**Report and return.** Write the report to `<worktree>\.claude\reports\npc-combat-<v>\<packet>-coder.md` (`<v>` is `v1-2` for NY packets and `v2` for NR packets). Return exactly one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.

**Docs-only packets** (NR-41e, NY-53i-a, NY-53i-b) run no lane. Their check is Q6 on each file, then `git -C <worktree> diff --stat HEAD` before the commit, which must list only the named files, and `git ls-files --eol <file>`, which must show `w/crlf`.

## 2. Waves and merge order

Every packet merges into `npc-combat-all/pr2-integration` with `merge-noff.ps1` after its own review loop returns `ship`. PR 2 ships them all as one squash to main. There is no PR per packet.

| Wave | Packets | Starts when | Merge order | Wave review |
|---|---|---|---|---|
| F1 (docs, RE and one seed) | NY-53g, NY-53i-b, NR-41e, NY-53i-a | NY-53g and NY-53i-b: now. NR-41e: once R1 has merged. NY-53i-a: once R2 (NY-53e, NR-41a) has merged | NY-53g, NY-53i-b, NR-41e, NY-53i-a | one packet-reviewer over all four, after the last one ships |
| F2 (server, gated) | NR-41d, NY-53d-a, NY-53d-b, NY-53i-d | each one when its gate opens (§ 3 table) | NR-41d, NY-53d-a, NY-53d-b, NY-53i-d | one packet-reviewer over the packets that shipped. A packet that is cancelled leaves the wave |
| Lab | NY-53i-c | inside NY-53b (L3-Z), ask first | not merged (a worknote) | none |

**Shared files.**

- NR-41e and NY-53i-b each add one row to `docs/reverse-engineering/findings/README.md`, and so does the queued NX-32e. Each packet inserts its row at a different anchor (named in its section) so the merges do not touch the same lines. If `merge-noff.ps1` still conflicts, `ops` returns blocked and a fresh packet-coder re-adds the one row at the integration head.
- NY-53d-b edits `fight.rs` at line 541. NY-53j was cancelled (D-NY15 = A), so it no longer edits the comment at 173-186.
- NY-53d-b edits `tests/npc_ai/melee_reach.rs`. NY-53j was cancelled (D-NY15 = A), so no other packet edits that file in this wave.

## 3. Ledger

| Packet | Title | Agent | Depends | Status |
|---|---|---|---|---|
| NY-53g | Rhinolion display name (D-NY14) | packet-coder | NY-53f merged, D-NY14 decided | Integrated `07b5dccb9` |
| NY-53i-b | Death Kismet graph and humanoid death anims (RE) | game-archaeology-specialist | none | Integrated `7a4114a03` |
| NR-41e | Physics-box extents of Carnosaur, Rhinolion and BattleWalker (RE) | game-archaeology-specialist | R1 merged | Integrated `03e414771` |
| NY-53i-a | Death audit corrections | packet-coder | NY-53e and NR-41a merged (R2) | Integrated `91e006b90` |
| NY-53i-c | Lab death beat per creature | orchestrator with a lab-driver | R2 merged; runs inside NY-53b L3-Z; ask first | BlockedDependency |
| NR-41d | Melee reach rows for the large creatures | packet-coder | NX-32c, NR-41e and NX-32d merged | Ready (only 75 qualifies) |
| NY-53d-a | NPC turn rate: core and tick | packet-coder | L3-R shows the client snaps to server facing | BlockedDependency |
| NY-53d-b | NPC turn rate: route the facing writes | packet-coder | NY-53d-a merged | BlockedDependency |
| NY-53j | NPCs wait for melee inside reach | packet-coder | D-NY15 = B (not taken) | **Cancelled** (D-NY15 = A; not built) |
| NY-53i-d | Corpse InCombat clear before the DEAD delta | packet-coder | NY-53i-c confirms C5 | BlockedDependency (conditional) |

No packet: **NY-53i-e**. Horden (template 72) shows no death animation, because it has no AnimSet or PhysicsAsset and D-NX1 / G1 rule out authoring one. That is a known limitation: the NY-52 checklist carries it as a row. It is not a fix.

## 4. Packet sections

### NY-53g Rhinolion display name (D-NY14)

`Host: windows`. Agent packet-coder. About 15k working tokens. Worktree `ny-53g`, branch `npc-combat-v1-2/ny-53g-rhinolion-name`. Commit `feat(seeds): Rhinolion display name (NY-53g, D-NY14)`.

Contract: D-NY14 (owner, 2026-11-28). Template 75 gets `display_name = 'Rhinolion'`, which is RECONSTRUCTED. The client has no display text for it; the noun is the client's own (text 21662, interactions 1292 and 1294, dialog 580). `name_id` stays NULL. D-NY5 is unchanged: 70, 72 and 76 stay nameless.

Files:
1. `db/resources/Entities/Seed/entity_templates.sql`. The template 75 INSERT is line 172. Keep line 171's `-- RECONSTRUCTED (NR-23): ...` comment. Insert one new comment line directly above line 172: `-- RECONSTRUCTED (NY-53g, D-NY14): display_name 'Rhinolion' has no client display text; the noun is the client's (text 21662, interactions 1292/1294, dialog 580); name_id stays NULL`. On line 172, append `, use_cover, respawn_secs, display_name` to the end of the column list, and `, NULL, NULL, 'Rhinolion'` to the end of the value list, before the closing `);`. The shape to copy is template 1250 (line 1115), whose row ends `..., use_cover, respawn_secs, display_name) VALUES (..., NULL, NULL, 'Prison Boot Control');`. The row stays on one line.
2. `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/names.rs`. Add one test, `live_db_rhinolion_carries_its_d_ny14_literal`, inside `mod live_db`. Copy the query shape of `live_db_nameless_combatants_follow_d_ny5`: select `name_id, display_name` for template 75 and assert `(None, Some("Rhinolion".to_string()))`. Its doc comment names D-NY14 and RECONSTRUCTED. Update the module doc (lines 1-5) to add one sentence: template 75 carries the owner's literal (D-NY14). Do not change the other two tests.
3. `docs/content/debug-area.md`, line 742 (the `DebugArea_NR_Creature_Rhinolion` row): append `; display name "Rhinolion" (D-NY14, RECONSTRUCTED)` inside its last cell.
4. `docs/reverse-engineering/findings/npc-name-ids.md`, § Seed for NY-53g (about lines 147-165): add one closing line, `Applied by NY-53g (owner decision D-NY14, 2026-11-28): display_name 'Rhinolion', RECONSTRUCTED; name_id stays NULL.`

Test: live-DB. Revert proof: drop `'Rhinolion'` (or the three columns) and the new test fails on `display_name`.

Lane (Q2): `live-db-test.ps1 seed_sequences`, then `live-db-test.ps1 corrective::names`, then fmt and clippy on `cimmeria-cell`. Then Q6 on both docs files. If `seed_sequences` or the reload fails on the edited line, return `blocked` with the error. Do not guess the column order.

Docs rows (doc-update map): Content and seeds (`debug-area.md`), RE finding (`npc-name-ids.md`).

### NY-53i-b Death Kismet graph and humanoid death anims (RE)

`Host: windows`. Agent game-archaeology-specialist. Docs only. About 35k working tokens. Worktree `ny-53i-b`, branch `npc-combat-v1-2/ny-53i-b-death-kismet-graph`. Commit `docs(re): death Kismet graph and humanoid death anims (NY-53i-b)`.

Questions, all from the NY-53e audit § 5 and the ruling's carried item 1:
1. **C4.** Does `KIS-abilities_human.Death` read the body's `Death` hook (slot-data nodes, as the attack scripts do)? What does it play for a body that has no hook (Ancient Drone 81, BattleWalker 70, Titan 79)?
2. **C4.** What does `KD_MOBs.MOB-Death` play: which node or sequence names the body's `sDeath1`, and does it hold `sDeath1Pose` afterwards (C9)?
3. **C3.** Can the Titan's twelfth sequence `Death`, which is outside both the `s` and `D` sets and outside the tree, be reached from either graph or from the one-shot path in `straegis-titan-assets.md` line 180?
4. **Humanoids.** For the body sets `BS_HumanMale`, `BS_JaffaMale` and `BS_GoauldMale` (templates 24, 34, 82, 211, 1380, 1381 and 1395; confirm each template's `body_set` in `db/resources/Entities/Seed/entity_templates.sql`), list the AnimSet death sequence names and their `SequenceLength`.

Method:
- Find the packages under the client tree (Q9) with `Get-ChildItem -Recurse -Filter 'KIS-abilities_human.upk'` and the same for `KD_MOBs.upk` and the body-set packages.
- Dump the graphs with `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --bin extract_kismet -- <args>`. Read `--help` first; it goes through the lane like every cargo call.
- Read AnimSet sequences with `python -I tools/upk_parser.py "<pkg>" --exports 80`, then `read_export_properties` as in `straegis-titan-assets.md` § Reproduce.
- Record node class names, counts and links only (Q9).

Files:
1. New `docs/reverse-engineering/findings/death-kismet-graph.md`. Sections: Reproduce (commands, with `<QA tree>` for the path), Summary, one section per question, each claim with its evidence class, and Open questions. End with a table `cause | answer | class | server fix implied?` for C3, C4 and C9.
2. `docs/reverse-engineering/findings/README.md`: one row inserted directly after the `jaffa-guard-lieutenant.md` row (the current last row), in the same shape: `` | `death-kismet-graph.md` | NY-53i-b (npc-combat-v1-2, 2026-11-28) | <one line> | <confidence> | ``.

Do not edit the NY-53e audit (NY-53i-a owns it). Do not edit `organic-creature-assets.md` (NR-41e owns it). Docs check as in § 1.

### NR-41e Physics-box extents of Carnosaur, Rhinolion and BattleWalker (RE)

`Host: windows`. Agent game-archaeology-specialist. Docs only. About 35k working tokens. Worktree `nr-41e`, branch `npc-combat-v2/nr-41e-creature-physics-extents`. Commit `docs(re): physics-box extents of Carnosaur, Rhinolion and BattleWalker (NR-41e)`. Reports to `<worktree>\.claude\reports\npc-combat-v2\NR-41e-coder.md`. Its merge comes after R1 (NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c) and it gets its own packet review.

Contract (NR-41b ruling): the client collision cylinder is 34 UU for every creature measured (NR-41b), so any per-creature reach must come from the physics-asset box extents, as the Titan's did (NX-04). NR-41d uses `reach_m = 3.0 + h`, where `h` is the column this packet produces.

Do:
- For Carnosaur t71 (`MOB_Carnosaur.upk`, `MOB_Carnosaur_Physics` export 47), Rhinolion t75 (`MOB_Rhinolion.upk`, `MOB_Rhinolion_Physics`) and BattleWalker t70 (`MOB_BattleWalker.upk`, the PhysicsAsset that `BS_MOB_BattleWalker` names; lineup 1569 shares that body), read:
  - every `RB_BodySetup` (its bone name, and each `KBoxElem` X, Y and Z, which are full extents in UU);
  - the skeletal mesh bounds (origin, extent and sphere radius).
- Use the method in `docs/reverse-engineering/findings/straegis-titan-assets.md` § Reproduce and § 4. Find the bounds the way NX-04 did: the sphere radius equals the length of the extent. Convert at 100 UU = 1 m.
- `h` is half of the largest horizontal (X or Y) full extent among the asset's boxes. This is the same rule that gave the Titan 834.711 / 2 = 4.17, rounded to 4.2 m. Round `h` to 0.1 m. If the bone transforms are not decoded, say so next to the number; it does not change `h`.
- NR-41b open question U5 (which pawn class spawns, and whether a component overrides the cylinder) is optional. Answer it only if a dump shows it on the way.

Files:
1. New `docs/reverse-engineering/findings/large-creature-physics-extents.md`. Sections: Reproduce, Summary, per-creature evidence, Open questions. Its key table: `template | physics asset (package, export) | boxes (bone: X × Y × Z UU) | mesh bounds extent (UU) | h (UU, m) | class`. Box numbers read from the export are ORIGINAL CLIENT VERIFIED. Their use as a melee reach is STRONGLY INFERRED.
2. `docs/reverse-engineering/findings/README.md`: one row inserted directly after the `scavdog-attack-binding.md` row, shaped `` | `large-creature-physics-extents.md` | NR-41e (npc-combat-v2, 2026-11-28) | <one line> | <confidence> | ``.
3. `docs/reverse-engineering/findings/organic-creature-assets.md`:
   - Under the **Collision** bullet (line 147), add one indented line: `  Superseded in part by [large-creature-physics-extents.md](large-creature-physics-extents.md) (NR-41e): the Carnosaur and Rhinolion box sizes.`
   - At the open question on line 251, append ` Answered for the Carnosaur and Rhinolion by NR-41e; the AMBRat stays open.` The AMBRat is not in scope.

Docs check as in § 1. Do not touch `straegis-titan-assets.md` or the NR-41b finding.

### NY-53i-a Death audit corrections

`Host: windows`. Agent packet-coder. Docs only. About 15k working tokens. Worktree `ny-53i-a`, branch `npc-combat-v1-2/ny-53i-a-death-audit-corrections`. Commit `docs(npc-combat): death audit corrections (NY-53i-a)`. Starts after R2 has merged, so the audit and template 1396 are both in the integration tree.

Files and edits:
1. `docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md`:
   - **Row 7d** (§ 1, about line 34): replace the claim that death "sends event 5001 from the template's event set" with: `death sends event set 1025 / sequence 2140 for every entity; the template's event set is not read on the death path (NY-53e audit § 1, CURRENT CIMMERIA IMPLEMENTATION)`.
   - **The NY-53e packet text** (§ 3, about line 124): in the "Do:" bullet, replace `whether that set maps event 5001 to a sequence` with `whether that set maps event 5001 to a sequence (the death path does not read it; see the audit § 1)`.
   - Edit nothing else in that file.
2. `docs/analysis/npc-combat-v1-2/worknotes/ny-53e-death-audit.md`:
   - **§ 4**: add one row for `1396 NR Hostile Drone (14364)`. Copy row 69's Body, Death sequence, Death hook and Finding cells and its Cause cell, then add `(NR-41a: a hostile copy of 69, same body)` to the Body cell.
   - **§ 5 C8**: open `crates/cell-combat/src/cell/abilities/wire_ledger.rs` and `docs/protocol/client-method-dispatch-table.md` (the `onSequence` row). If either says the send is reliable, cite it in the cell as `(reliable: <file>:<line>)`. If neither does, delete the word `reliable,`. Record in the report which one you did.

Do not touch `death/mod.rs` (the stale header comment belongs to NY-53i-d). Docs check as in § 1.

### NY-53i-c Lab death beat per creature (inside NY-53b L3-Z)

The orchestrator runs this with a lab-driver (lab-uat skill), in the same session and lease as L3, after asking "may I use the lab now?" (D-NY11). It is not a packet-coder packet.

- **Targets:** Z12 14300-14304 (the Jaffa Guard 14303 is the humanoid control); Z14 14341-14349 and 14360-14363; hostile drone 14364 (template 1396); Titan 14320; Horden 14321 (expected C2, as a reference only).
- **Per target:** stand 4-6 m off it, with `server_packet_tap_start` running, and kill it with `/gmkilltarget`. Take `lab_screenshot` (`image: true`) at 0.5 s steps for 6 s after the kill (Titan: 12 s), then stop the tap.
- **Grade:**
  - the order of the death burst on the tap (INTERACTION_TYPE, the corpse's `onStateFieldUpdate`, then `onSequence` 2140);
  - per creature: **OK**, **C5** (the anim starts, then snaps to an idle or stance pose within the first second), **C3/C4** (nothing plays), **C9** (it ends on a held pose snap) or **C2** (Horden).
- **Output:** `docs/analysis/npc-combat-v1-2/worknotes/ny-53i-c-death-lab.md`, one row per target with the screenshot file names. The lab never grades a sound row (G1).
- **Gate for NY-53i-d:** NY-53i-d is dispatched only if at least one creature grades C5. If none does, NY-53i-d is cancelled, and the stale header comment passes to the next packet that touches `death/mod.rs`.

### NR-41d Melee reach rows for the large creatures (re-spec)

`Host: windows`. Agent packet-coder. About 25k working tokens. Worktree `nr-41d`, branch `npc-combat-v2/nr-41d-large-creature-reach`. Commit `feat(seeds): melee reach for the large creatures (NR-41d)`. Reports to `<worktree>\.claude\reports\npc-combat-v2\NR-41d-coder.md`. Depends: NX-32c merged (the table, loader and selector), NR-41e merged (its `h` column) and NX-32d merged. The NX-32d ruling found no Titan-specific radius, so **row 79 stays 7.2 m**. Do not touch it.

Contract (NX-32c): `resources.npc_melee_reach (template_id integer PK, reach_m real)`, loaded by `crate::cell::spawner::load_npc_melee_reach`. The lookup is `npc_ai::melee_reach::melee_reach_m(space_mgr, npc_id)`, with the fallback `NPC_MELEE_RANGE` (3.0). `effective_max_range` returns the melee reach for any non-ranged ability.

Do:
1. Read the key table of `docs/reverse-engineering/findings/large-creature-physics-extents.md`. For each template with `h` > 1.5 m whose box class is ORIGINAL CLIENT VERIFIED, add one row to `db/resources/Entities/Seed/npc_melee_reach.sql` after row 79, in template order, with `reach_m = 3.0 + h` (one decimal). Put this comment line above each row: `-- STRONGLY INFERRED (NR-41d): 3.0 + the <h> m physics-box half-width (NR-41e, ORIGINAL CLIENT VERIFIED box); collision cylinder 34 UU for every creature (NR-41b)`. Only 75 qualifies: NR-41e measured h = 1.9 m for the Rhinolion against the 1.5 m threshold (71 is 0.4 m, 70 is 1.1 m); the row is 3.0 + 1.9 = 4.9 m, STRONGLY INFERRED. If no template qualifies, change nothing and return `blocked - NR-41e lists no creature over 1.5 m`.
2. `crates/cell-combat/src/cell/service/npc_ai/melee_reach_tests.rs` (154 lines). Add one live-DB test per new row, named `live_db_<creature>_melee_reach_launches_its_swing` (for example `live_db_rhinolion_melee_reach_launches_its_swing`; only template 75 qualifies). Each test:
   - loads defs, effects and reach as `live_db_titan_melee_reach_selects_and_holds_band` does, and asserts `reach.get(&<template>) == Some(&<reach_m>)`;
   - builds the world with that template and the creature's own melee ability (Rhinolion 1433 Mob Strike from set 382);
   - asserts the ability `!is_ranged`;
   - asserts `choose_npc_ability_within_reach(<npc>, &mgr, 4.4, NPC_ATTACK_RANGE) == Some(<melee id>)`.
   - Generalise `world()` with a `template` and `kit: &[i32]` parameter only if that is cheaper than a second helper. Keep the file under 500 lines.
   - `live_db_template_without_row_keeps_melee_range` stays as it is.
3. `docs/gameplay/npc-ai.md`, the D-NY3 paragraph that NX-32c extended: add one sentence naming template 75 and its `reach_m` of 4.9, citing NR-41e.

Revert proof: delete a new row and its test fails, because the reach falls back to 3.0 and `reach_m - 0.5` is beyond it.

Lane (Q2): `live-db-test.ps1 seed_sequences`, `live-db-test.ps1 melee_reach`, then fmt, clippy and `nextest run -p cimmeria-cell-combat melee_reach` on `cimmeria-cell-combat`. Then Q6 on `npc-ai.md`.

Docs rows: Gameplay (`npc-ai.md`), Content and seeds (`npc_melee_reach.sql`).

### NY-53d-a NPC turn rate: core and tick (re-spec, part 1 of 2)

`Host: windows`. Agent packet-coder. About 30k working tokens. Worktree `ny-53d-a`, branch `npc-combat-v1-2/ny-53d-a-turn-rate-core`. Commit `feat(npc-ai): NPC turn-rate core and facing tick (NY-53d-a)`. Gate: L3-R shows the client takes server facing as a snap. If L3-R shows the client smooths facing itself, NY-53d-a and NY-53d-b are cancelled.

Why two packets: `face_target` runs at the AI cadence (every 20th AoI tick, 2 s), so capping the yaw step inside it cannot smooth a turn. The cap needs a per-NPC goal and a 100 ms tick. Part 1 adds both, with no caller. Part 2 routes the facing writes through them.

Contract (code shapes, all in a new `crates/cell-combat/src/cell/service/npc_ai/turn_rate.rs`):

```rust
// ORIGINAL CLIENT VERIFIED value (Engine Default__Pawn RotationRate, NR-41b); UNRESOLVED whether the client smooths server facing (NX-32d U5, lab L3-R); the server caps it either way
pub const NPC_TURN_RATE_UNITS_PER_SEC: f32 = 20000.0; // rotator units; 65536 = one turn
pub const NPC_TURN_RATE_RAD_PER_SEC: f32 = NPC_TURN_RATE_UNITS_PER_SEC * std::f32::consts::TAU / 65536.0; // about 1.9175 rad/s, 109.9 deg/s
const FACING_TICK_SECS: f32 = 0.1; // the AoI tick (message_loop.rs)

/// Per-NPC facing goal (yaw, radians), an entity extension.
pub struct FacingGoal(pub f32);

/// Step `current` toward `wanted` by at most `max_step`, the short way round. Returns `wanted` exactly when it is within reach.
pub fn step_yaw(current: f32, wanted: f32, max_step: f32) -> f32;

/// Ask the NPC to face `yaw`. No goal is kept when it already faces it.
pub fn turn_toward(npc: &mut <the entity type get_entity_mut returns>, yaw: f32);

/// Each AoI tick: step every AI-driven NPC that has a FacingGoal; drop the goal on arrival or when BSF_DEAD is set; keep it, without stepping, while BSF_MOVEMENT_LOCK is set.
pub fn facing_tick(space_mgr: &mut SpaceManager);

/// Tests only: run facing_tick 40 times (a half turn takes 17).
#[doc(hidden)]
pub fn settle_facing(space_mgr: &mut SpaceManager);
```

- Wrap angles with `(a + PI).rem_euclid(TAU) - PI`. Yaw is `direction.y`, in the `dx.atan2(dz)` convention of `fight.rs:541`.
- Write `npc.direction = cimmeria_common::Vector3::new(0.0, next, 0.0)`. Use `npc.extensions.insert/get/remove::<FacingGoal>()` (`crates/entity/src/cell_entity/extensions.rs`).
- Get the flags from `npc.has_state_flag(crate::cell::combat::BSF_DEAD)` and `cimmeria_wire::state_field::BSF_MOVEMENT_LOCK`.
- Iterate `space_mgr.ai_driven_npc_entity_ids()` the way `npc_movement.rs:96` does (collect the ids first, then `get_entity_mut`).

Files:
1. New `turn_rate.rs` (the above, under 200 lines), with an inline `#[cfg(test)] mod tests`.
2. `crates/cell-combat/src/cell/service/npc_ai/mod.rs`: add `mod turn_rate;` in alphabetical order, and `pub use turn_rate::{facing_tick, settle_facing, step_yaw, turn_toward, FacingGoal, NPC_TURN_RATE_RAD_PER_SEC};` next to the other `pub use` lines. `crates/cell` reaches them through its `pub(crate) use cimmeria_cell_combat::cell::service::npc_ai::*;`.
3. `crates/cell/src/cell/service/message_loop.rs`: add one line directly after `super::ticks::npc_movement_tick(&mut space_mgr);` (about line 230): `super::npc_ai::facing_tick(&mut space_mgr);`. With no caller setting a goal yet, it changes nothing.

Tests (unit, in `turn_rate.rs`). Build an AI-driven NPC with the `world()` pattern of `melee_reach_tests.rs`. If `ai_driven_npc_entity_ids()` does not list a `spawn_npc` entity, use the setup in `npc_ai/lifecycle/tests/npc_quiescence.rs`.
- `step_yaw_takes_the_short_way`: from 3.0 to -3.0 with step 0.1, the result is about 3.1 (it crosses PI), not 2.9.
- `step_yaw_lands_exactly_within_one_step`: from 0.0 to 0.05 with step 0.19, the result is 0.05.
- `step_yaw_caps_a_large_turn`: from 0.0 to PI with step 0.19, the result is 0.19.
- `facing_tick_turns_a_half_turn_over_seventeen_ticks`: after 1 tick the yaw is not the goal; after 17 it is the goal and the goal is removed.
- `facing_tick_drops_the_goal_of_a_dead_npc`: with BSF_DEAD set, one tick leaves the direction unchanged and removes the goal.

Revert proof: with `step_yaw` returning `wanted`, the tick-count and cap tests fail.

Lane (Q2): fmt, clippy and `nextest run -p cimmeria-cell-combat turn_rate` on `cimmeria-cell-combat`. Then fmt, clippy and `nextest run -p cimmeria-cell npc_ai` on `cimmeria-cell` (a regression check; nothing should change). No docs in part 1.

### NY-53d-b NPC turn rate: route the facing writes (re-spec, part 2 of 2)

`Host: windows`. Agent packet-coder. About 35k working tokens. Worktree `ny-53d-b`, branch `npc-combat-v1-2/ny-53d-b-turn-rate-callers`. Commit `feat(npc-ai): NPCs turn at the engine pawn rate (NY-53d)`. Depends: NY-53d-a merged.

Edits (no other logic changes):
1. `crates/cell-combat/src/cell/service/npc_ai/fight.rs`, `face_target` (line 541). Replace `npc.direction = cimmeria_common::Vector3::new(0.0, dx.atan2(dz), 0.0);` with `super::turn_rate::turn_toward(npc, dx.atan2(dz));`. The line count does not change (Q5).
2. `crates/cell/src/cell/service/ticks/npc_movement.rs`. Route the arrival branch (about line 207, `npc.direction = Vector3::new(0.0, yaw, 0.0)`) and the step branch (about line 316, the write paired with the step at 245) through `crate::cell::service::npc_ai::turn_toward(npc, yaw)`. Any other `direction =` write in the file stays as it is. List each line you changed in the report.
3. Tests that assert an immediate facing. Insert `crate::cell::service::npc_ai::settle_facing(&mut <mgr>);` (in cell-combat: `crate::cell::service::npc_ai::settle_facing`) directly before each assertion below. Change no asserted value.
   - `crates/cell/src/cell/service/tests/npc_ai/stationary_facing.rs`: 65, 81
   - `crates/cell/src/cell/service/tests/npc_ai/state_machine.rs`: 602
   - `crates/cell/src/cell/service/tests/npc_ai/melee_reach.rs`: 362
   - `crates/cell/src/cell/service/tests/npc_ai/no_route.rs`: 317, 322, 355
   - `crates/cell/src/cell/service/ticks/npc_movement_tests.rs`: 153, 165
   - `crates/cell-combat/src/cell/service/npc_ai/lifecycle/tests/npc_quiescence.rs`: 284, 325

   `respawn_lifecycle.rs:146` writes the direction directly and is not touched. If another test fails, and a settle before its facing assertion does not fix it, return `blocked` and name the test.
4. New `crates/cell/src/cell/service/tests/npc_ai/turn_rate.rs`, with `mod turn_rate;` added in alphabetical order in `tests/npc_ai/mod.rs` (after `training_dummy`).
   - `stationary_npc_turns_at_the_capped_rate`: copy the setup of `stationary_facing.rs` with the target directly behind the NPC, and run the AI tick once. Then:
     - the yaw is not yet the target yaw;
     - after one `facing_tick`, it has moved by at most `NPC_TURN_RATE_RAD_PER_SEC * 0.1 + 1e-4`;
     - after `settle_facing`, it equals the target yaw (within 1e-4).
   - `moving_npc_turns_toward_its_leg_over_ticks`: an NPC facing 0 with a two-waypoint path behind it. After one `npc_movement_tick` plus one `facing_tick`, its yaw differs from the leg yaw; after `settle_facing` it matches.
5. `docs/gameplay/npc-ai.md`: add one paragraph after the "Reach gate and melee-first" paragraph (about line 337), titled `Turn rate (NY-53d)`. It says that NPC facing turns at most 20000 rotator units/s (about 110 deg/s, the engine's `Default__Pawn` RotationRate, ORIGINAL CLIENT VERIFIED, NR-41b), stepped every 100 ms by `facing_tick`; that whether the client snaps to server facing is UNRESOLVED until lab L3-R (NX-32d U5, this packet's gate); and that respawn still sets facing at once.

Revert proof: restore the snap in `face_target` and `stationary_npc_turns_at_the_capped_rate` fails on its first assertion.

Lane (Q2): fmt and clippy on `cimmeria-cell-combat` and `cimmeria-cell`. Then `nextest run -p cimmeria-cell-combat npc_ai` and `nextest run -p cimmeria-cell npc_ai`. Then `nextest run -p cimmeria-cell npc_movement`. Then Q6 on `npc-ai.md`.

Docs rows: Gameplay (`npc-ai.md`).

### NY-53j NPCs wait for melee inside reach (CANCELLED, D-NY15 = A)

**Cancelled 2026-11-29.** The owner decided D-NY15 = A (keep current behaviour; no shared wait-for-melee rule). Status Dropped/Superseded by D-NY15; not built. The contract below is kept for the record only and must not be dispatched.

`Host: windows`. Agent packet-coder. About 30k working tokens. Worktree `ny-53j`, branch `npc-combat-v1-2/ny-53j-melee-wait`. Commit `feat(npc-ai): NPCs wait for melee inside reach (NY-53j)`.

Gate: dispatch only when (1) the owner decides **D-NY15 = B**, (2) NX-32c and NY-53c are merged, and (3) L3-J is graded. If D-NY15 is A, cancel this packet. If it is C, it waits on L3-J and then on B.

Contract (D-NY15 option B): a non-pet NPC whose target is inside its melee reach (`melee_reach_m`), and whose kit holds a melee ability that would pass every filter except its cooldown, waits (`None`) instead of firing a ranged ability. Pets are exempt. An NPC with no melee ability in its kit keeps its ranged pick. Beyond the reach nothing changes (D-NY3 band).

Edits:
1. `crates/cell-combat/src/cell/service/npc_ai/ability_select.rs`, `choose_npc_ability_within_reach`, inside the `if !is_pet && target_dist <= melee_reach { ... }` block, directly after `if melee.is_some() { return melee; }`:

```rust
// D-NY15 (B): a melee swing that is only cooling wins over a ranged shot inside reach.
let melee_cooling = ability_ids.iter().copied().any(|id| {
    super::pet::ability_allowed(space_mgr, npc, id)
        && super::titan::ability_allowed(space_mgr, npc, id)
        && space_mgr.ability_defs.get(&id).is_some_and(|d| !d.is_ranged)
        && effective_max_range(space_mgr.ability_defs.get(&id), npc_attack_range, melee_reach) >= target_dist
});
if melee_cooling { return None; }
```

   Extend the doc comment `# Melee first inside reach (NC-20, D-NC4)` (about lines 148-153) by one sentence: inside reach a cooling melee swing makes the NPC wait (D-NY15).
2. `crates/cell-combat/src/cell/service/npc_ai/fight.rs`: one comment bullet in the list at lines 173-186. It says that `None` inside melee reach can now mean "melee is cooling" (D-NY15). It is a comment only (Q5).
3. Tests that pin option A, flipped:
   - `crates/cell-combat/src/cell/service/npc_ai/pet/tests/ability.rs:189`: rename `a_mob_fires_ranged_when_the_melee_swing_is_cooling` to `a_mob_waits_when_the_melee_swing_is_cooling`, and assert `None`.
   - `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs`: rename `live_db_jaffa_melee_casts_at_2m_class_a_584_while_710_cools` to `live_db_jaffa_melee_casts_at_2m_only_710`, and assert that every launch at 2 m is 710. In `live_db_jaffa_melee_casts_step_in_switches_to_710_without_stale_584`, assert that there is no 584 launch after the step-in. Update the module doc (line 5) to say that class (a) is closed by D-NY15 B.
   - Any other failing test that pins "ranged while melee cools inside reach" is flipped the same way and listed in the report. A failure of any other shape returns `blocked`.
4. New `crates/cell/src/cell/service/tests/npc_ai/melee_wait.rs`, with `mod melee_wait;` in `tests/npc_ai/mod.rs` (after `melee_reach`). Reuse `npc_with_set`, `STAFF_AUTO_ATTACK` (584) and `STAFF_MELEE_AA` (710) from `tests/npc_ai/melee_reach.rs`. If they are private, make them `pub(super)`; that is the only edit to that file. Tests:
   - set-4 Jaffa (584 and 710) at 2 m with 710 cooling gives `None`;
   - the same with 710 ready gives `Some(710)`;
   - at 15 m with 710 cooling gives `Some(584)`;
   - a ranged-only NPC (584 alone) at 2 m gives `Some(584)`;
   - a pet with 584 and 710 at 2 m and 710 cooling keeps its current pick (assert what `pet/tests/ability.rs` asserts for pets).
5. Docs:
   - `docs/gameplay/npc-ai.md`, the "Reach gate and melee-first (NC-20, D-NC4)" paragraph (line 337): add the D-NY15 B rule in one sentence.
   - `docs/analysis/npc-combat-reference/evidence-registry.md:74` ("584 fires at range and while 710 cools"): change the "while 710 cools" part to `inside melee reach the Jaffa now waits for 710 (D-NY15 B, NY-53j); 584 fires only beyond reach`.

Revert proof: remove the `melee_cooling` block and the 2 m / 710-cooling test fails (it gets 584).

Lane (Q2): fmt, clippy and `nextest run -p cimmeria-cell-combat ability` on `cimmeria-cell-combat`. Then fmt, clippy and `nextest run -p cimmeria-cell melee` on `cimmeria-cell`. Then `live-db-test.ps1 jaffa_melee_casts`. Then Q6 on both docs files.

Docs rows: Gameplay (`npc-ai.md`), the NPC combat reference (`evidence-registry.md`).

### NY-53i-d Corpse InCombat clear before the DEAD delta (conditional)

`Host: windows`. Agent packet-coder. About 25k working tokens. Worktree `ny-53i-d`, branch `npc-combat-v1-2/ny-53i-d-corpse-combat-clear`. Commit `fix(combat): NPC corpse leaves combat before it turns dead (NY-53i-d)`.

Gate: dispatch only if NY-53i-c grades at least one creature C5. If NY-53i-c shows the cut comes from something other than the stance re-filter on the corpse delta, the architect re-cuts this packet (variant V2 in audit § 5 C5 reverses the documented order and needs a ruling).

Contract (variant V1, audit § 6 row 4): an NPC corpse gets its `BSF_InCombat` clear as its own `onStateFieldUpdate` before the DEAD delta. The DEAD delta stays where it is. `resolve_death` has already cleared `BSF_IN_COMBAT` on the corpse (line 488), so the early payload is `target_state & !BSF_DEAD`. Players are unchanged.

Files:
1. New `crates/cell-combat/src/cell/abilities/death/combat_clear.rs`:

```rust
//! NY-53i-d (C5): an NPC corpse's BSF_InCombat clear, sent as its own
//! onStateFieldUpdate before the DEAD delta, so the client's stance re-filter
//! (UpdateCombatStanceWeaponSet) runs before the death sequence starts.
pub(super) async fn send_corpse_combat_clear(
    target_eid: u32,
    target_state: u32,
    tx: &mpsc::Sender<CellToBaseMsg>,
    space_mgr: &mut SpaceManager,
) {
    // wire_ledger::send(target_eid, ON_STATE_FIELD_UPDATE,
    //     (target_state & !BSF_DEAD).to_le_bytes().to_vec(),
    //     WireRoute::SelfAndWitnesses, WireCtx::new("death").reason("corpse_left_combat"), tx, space_mgr).await
}
#[cfg(test)]
#[path = "combat_clear_tests.rs"]
mod tests;
```

2. `crates/cell-combat/src/cell/abilities/death/mod.rs`. Net growth is at most 2 lines, so the file ends at 688 or fewer.
   - Add `mod combat_clear;` after `mod side_effects;` (line 668).
   - Inside `if !target_is_player {` of step 3, after the INTERACTION_TYPE send's `.await;` (line 350), add one call line: `combat_clear::send_corpse_combat_clear(target_eid, target_state, tx, space_mgr).await;`.
   - Header comment, rewritten in place with the same line count. Replace lines 19-20 with:
     ```
     //! 2. (NPC target only) `onStateFieldUpdate` with `BSF_InCombat` cleared on each
     //!    player whose last threatened mob died — stops right-click `useAbility`.
     ```
     This fixes the stale "(attacker only)", carried item 4. Replace lines 26-27 with:
     ```
     //! 4. `onStateFieldUpdate` with the corpse's new state (dead bit set), after an
     //!    NPC corpse's own InCombat clear (`combat_clear`, NY-53i-d) — flips visuals.
     ```
3. `crates/cell-combat/src/cell/abilities/death/tests.rs` (502 lines): make `make_mgr_with_player_and_npc`, `drain` and `methods` `pub(super)`. If a test that reads the corpse's `onStateFieldUpdate` payload (about lines 249 and 311) now matches the early clear, make it take the **last** corpse `onStateFieldUpdate` (the DEAD delta). Change no asserted value, and list the changes in the report.
4. New `crates/cell-combat/src/cell/abilities/death/combat_clear_tests.rs`, using `super::super::tests::{make_mgr_with_player_and_npc, drain}`:
   - `npc_corpse_leaves_combat_before_it_turns_dead`: `apply_death_transition(2, 1, BSF_DEAD | BSF_MOVEMENT_LOCK, true, false, ..)`. The corpse gets exactly two `onStateFieldUpdate` sends, in order: the first payload has neither BSF_DEAD nor BSF_IN_COMBAT, and the second equals `target_state`. INTERACTION_TYPE comes before both.
   - `player_corpse_gets_one_state_update`: with `target_is_player = true`, the corpse gets exactly one `onStateFieldUpdate`.
5. `docs/gameplay/npc-ai.md` or `docs/protocol/` death-burst text: grep both for `death burst` or `onStateFieldUpdate` with `dead`. If one names the burst order, add the early clear to it. Name the file in the report. If none does, there is no docs edit; say so.

Revert proof: remove the call line and `npc_corpse_leaves_combat_before_it_turns_dead` fails (one send).

Lane (Q2): fmt, clippy and `nextest run -p cimmeria-cell-combat death` on `cimmeria-cell-combat`, then `nextest run -p cimmeria-cell death`.

Docs rows: Gameplay or Protocol (whichever names the burst), or none (state it).

## 5. NX-32b brief additions (NX-32a ruling)

The NX-32b section in reconcile § 3 stands, with these four additions to its brief:

1. Add the five entries (3500-3503, 3510) to the server's cooked catalogue through `apply_ability_additions`, so that `serve_miss` (`cooked_sync`) finds key 3501. Adding them to the resync alone is not enough: the shipped pak has no `_3500`-`_3503` or `_3510`.
2. Write all twenty root attributes in the order of `combat-log-missing-ability.md` § Category-2 XML shape (lines 80-111), with `AbilityName` non-empty.
3. Model the `EffectIds` and `Moniker` children on `_1433`, because open questions 4 and 7 are still open.
4. Report TEST ONLY / NOT TESTED LIVE until the A/B lab check (§ 2 item 4, run under NY-53b, ask first).

NX-32b's gate is met once NX-32a-f1 is committed and NX-32a has merged into the integration branch. NX-32e runs after NX-32a. NX-32f stays BlockedDependency (NX-32b, L3-T).

## 6. Owner decisions

| Id | Question | Status | Options and effect |
|---|---|---|---|
| D-NY14 | Name for the Rhinolion (template 75)? | **Decided (owner, 2026-11-28)** | `display_name = 'Rhinolion'`, RECONSTRUCTED (the client noun from text 21662, interactions 1292/1294, dialog 580); `name_id` stays NULL. NY-53g is Ready. |
| D-NY15 | May the Jaffa fire ability 584 inside melee reach while 710 cools? | **Decided (owner, 2026-11-29): A** | A: keep it (D-NC4 and D-NY3 as built; NY-53c pins class (a)). Taken. B (a shared wait-for-melee rule) and C (decide after L3-J) are not taken. NY-53j is cancelled; L3-J stays a lab observation row only. |
