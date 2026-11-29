# Reconcile: Lomiada's PR #2098 UAT follow-up against PR 2 (2026-11-28)

Architect note. Input: Lomiada's 7-point follow-up on the PR #2098 build (squash `066e4b913`). Tree `npc-pr2`, branch `npc-combat-all/pr2-integration`, head `6db223876`. His "detailed handoff" was **not available**; nothing below is taken from it. Where a point needs its detail, the row says so.

**What his build had.** All NX packets (Titan kit 3500-3503, sets 1550-1554, sequences 3030-3034), NR-01..25 and NR-34r, NY-01..41. **Added after his UAT** (`git log --first-parent 066e4b913..HEAD`): NR-20, waves 4a-4c (NR-31 Fighter set 385, NR-32a/b, NR-33a/b, NR-34, NR-35, NR-36, NR-26a/b, NR-27a/b creature bindings 1610-1614, NR-37 Beacon 3510, NR-38). None of those is tested live.

**Update 2026-11-28 (owner decisions).** D-NY8, D-NY13 and D-NX13 are decided (§ 5). NX-32c is Ready (Titan reach 7.2 m from NX-04, § 3); NX-32b is Ready after NX-32a; NY-52 waits only for L3 and the fixes.

Verdict classes: **covered** (an existing packet or finding owns it), **new defect** (a packet below), **needs RE** (an RE packet below), **owner** (a decision in § 5).

## 1. His seven points

| # | Observation | Class | Ids and reasoning |
|---|---|---|---|
| 1a | NID: fire, muzzle, tracer, sound, hit reaction work; not synchronized | covered + new defect | FX by NY-22a / NY-11. Sync is a new defect: lab L3-S measures send-to-beat timing (NY-53b); a fix is cut from that evidence. Sign-off is D-NY8 |
| 1b | PRU: beam and sound work, no hit reaction, idles while attacking | needs RE | Name fixed by NY-25. Attack anim: NR-41b. Hit reaction: NY-53a (the PRU weapon KD carries no flinch, NY-03) |
| 1c | ScavDog: saliva and sound work; no bite, no hit reaction | needs RE + new defect | NY-31 binds set 1600 / seq 3100, yet the bite does not play: whether `sAnimOneShot` reaches the creature AnimTree is UNRESOLVED (NR-41b). Hit reaction: D-NY9g in NY-53a |
| 1d | Jaffa: anims and sounds work; projectile not reliably visible; hit reactions intermittent; ranged FX and sound continue in melee | new defect | Projectile and intermittent reaction: NY-53a (D-NY9b remap, cull radius, instance caps FUN_00d067e0) plus L3-H. Ranged-in-melee: NY-53c |
| 1e | Most Z14 creatures lack attack anim, VFX, audio, hit reaction | covered (partly by design) | NR-27a/b bindings were added after his UAT: kept in the lab (L3-Z). AMBRat has no attack anim; the organic creatures have empty BodyParticles/BodySounds and no audio bank (NR-05, ORIGINAL CLIENT VERIFIED). Under D-NY2 those stay absent, not substituted |
| 1f | Titan: virtually all skeletal animations missing | needs RE | NX-07: `sAnimOneShot` vs the BlendBySpeed AnimTree (no slot node seen) is UNRESOLVED. NX-32d |
| 1g | No generic humanoid substitution | covered | D-NY2 already rules this; every packet below repeats it |
| 2 | Sync issues (NID, Jaffa); sounds without a visible attack; not a sync sign-off | owner (D-NY8, decided) + new defect | D-NY8 adopts his split (§ 5). NY-52 is his sign-off after the fixes. Evidence: L3-S; fix after it |
| 3 | Titan: keep the band if it can melee at a creature-specific range; 3 m center-based reach unsuitable; anim, targeting UI and combat text block a boss evaluation | owner (D-NY13, decided) + new defect | NX-32c (Ready). Targeting UI detail is in the missing handoff: L3-T records the target frame only |
| 4 | Beacon: his build lacked 3510; passive, idle, no glow, no hit reaction. Keep it; investigate original assets, do not revert | covered + needs RE | NR-37 (3510, effect 9180, presentation 1509) is post-UAT: kept (L3-B). NR-41c researches the assets. V2 owner check Q6 (fall back to 1506) is **superseded by his request**: no fallback without NR-41c evidence |
| 5a | Titan: no useful combat log | new defect | § 2 hypothesis; NX-32a settles it, NX-32b fixes it (D-NX13 decided; NX-32b codes after NX-32a) |
| 5b | ScavDog, Rhinolion, BattleWalker attacker names missing or wrong | covered (70, 76) + needs RE (75) | D-NY5 (owner) keeps 70 and 76 nameless: no client text (NY-07). Rhinolion t75 has `name_id` NULL and was outside NY-07's eight templates: NY-53f. "Incorrect" needs the exact log text: L3-Z captures it |
| 5c | Beacon 3510 combat text unverified | covered | 3510 > 3498, so the § 2 refusal likely hits it too; NX-32a checks it, L3-B observes it |
| 6a | Fighter and Beacon passive | covered | Expected for his build. NR-31 and NR-37 changed both after: kept (L3-B, L3-Z) |
| 6b | Malfunctioning Drone cannot be attacked or provoked | new defect (fixture) | Template 69 is faction 1 by design (NR-40 "passive"). NR-41a adds a hostile Debug Area copy; template 69 and spawn 14347 stay unchanged |
| 6c | Z7 gallery peaceful; Lenny baby and pets untested | covered | Gallery conclusive: skip. Lenny baby and pets stay NR-40 rows (B2) |
| 7a | No crashes; pursuit, disengage, leash, return, respawn work | covered | Conclusive: skip in the lab (§ 4) |
| 7b | ScavDog and Twilla Tree rotate abruptly | new defect | `face_target` (`fight.rs:541`) sets yaw in one step; `npc_movement.rs:245` likewise. NY-53d, after NR-41b reads the creatures' RotationRate |
| 7c | Large creatures intersect the player in melee | new defect | `NPC_MELEE_RANGE` 3.0 is center-based (`aggro.rs:112`); the Titan box is about 4.2 x 3.1 m half-width (V1.1 F11). NX-32c (Titan) and NR-41d (other large creatures) |
| 7d | Incomplete death animations | new defect | Cause unknown. Death sends event set 1025 / sequence 2140 for every entity; the template's event set is not read on the death path (NY-53e audit § 1, CURRENT CIMMERIA IMPLEMENTATION); many creature templates carry event set 570. NY-53e investigates |

## 2. Titan combat text and the cooked_data refusal (hypothesis)

**Hypothesis (STRONGLY INFERRED, not proven).** When the client builds a combat-log line, its CombatQueue path posts a category-2 (`CookedDataAbilities`) `elementDataRequest` for the ability id (the request at `0x00d2cd00`, reached from `0x00d2ced0`). For 3500-3503 the server has no entry (the shipped catalogue ends at 3498), so `serve_miss` refuses it (`cooked_sync/mod.rs`, WARN `cooked_data.miss_refused`, reason `unknown_key`). The client then defers or drops the line rather than printing "<Unknown Ability>".

**Evidence for it.** L1 server log: every Titan cast is followed about 0.1 s later by `cooked_data.miss_refused ... key 3501` (`l1-titan-server-evidence.md` § Beams 2). Lomiada: "more severe than simply displaying an Unknown Ability label".

**Evidence against it.** NX-08 (`docs/reverse-engineering/findings/npc-unknown-ability-id.md`, static only) says `getAbilityInfo` (0x00aa2790) never posts the request and the log prints "<Unknown Ability>". The L1 log shows the request does happen, so at least that half of NX-08 is wrong. D-NX4 (owner) accepted "<Unknown Ability>" on NX-08's premise.

**Checks that settle it** (NX-32a owns 1-2, the lab owns 3-4):
1. Ghidra: trace the caller of `0x00d2ced0` back to its trigger. Does the combat-log or CombatQueue path wait on the definition, and what does it do on a refusal (retry, drop, placeholder)?
2. Same trace for 3510: does the Beacon hit the same path?
3. Lab L3-T, packet tap on: the combat sends (`onEffectResults`, the stat updates) for a 3501 hit reach the client, and the miss request follows. `client_lua_eval` reads `getAbilityInfo(3501)` and the combat-log window contents.
4. A/B (only after NX-32b exists): with the category-2 addition served, does the line appear?

If 1 or 3 shows the line is dropped for lack of a definition, the hypothesis holds and NX-32b is the fix. If the sends never leave the server, the defect is server-side and the architect re-cuts NX-32b.

**The HP mismatch is not balancing.** 760 HP fell in 15-16 casts (about 47-50 per hit) while effect 9171 reads `-250F -25H`. L3-T's debug log records each hit's effect and result code; no damage value changes in this campaign.

## 3. New packets

**Rules (Q1-Q10), every packet below.** They restate `work-packets-w3-w7.md` P1-P13 for PR 2.
- **Q1** Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<worktree>`. PowerShell only. Start every call with `Set-Location <that path>;`. First step: `git merge --ff-only npc-combat-all/pr2-integration`; not a fast-forward means return `blocked`.
- **Q2** Compiling cargo only through the lane, foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, `... cargo clippy -p <crate> --all-targets -- -D warnings`, `... cargo nextest run -p <crate> <filter>`. Live DB: `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never `cargo` directly; read the lane summary, never rerun to see output; at most 5 reruns, then `blocked`.
- **Q3** Edit only the named files. No stash, no prune, no push. One local commit with the given subject and your brief's attribution lines, files added by explicit path.
- **Q4** Seeds only under `db/resources/`; no `db/scripts`, no UPDATEs. One INSERT per line in the file's column order. Each new row has one comment line above it naming its evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED).
- **Q5** Files: soft cap 500, hard cap 700. `fight.rs` is 590 and `death/mod.rs` 686: add nothing to either; new logic goes in a new file.
- **Q6** Docs are CRLF: after writing, `$p='<abs>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. Never hand-edit a `<!-- gen:NAME -->` block.
- **Q7** A behaviour change needs a test that fails when reverted; prove it (revert, run, restore) in the report. Live-DB tests: `live_db` in the name, `let pool = require_db_or_skip!();`. Helpers and the tick shape: `work-packets-w3-w7.md` line 37.
- **Q8** No generic substitution (D-NY2): an NVP or sequence names only the creature's own packages or its own weapon KD. A log line with an id carries the name; NPC-only rows are `debug!`.
- **Q9** RE packets: never copy, rehost or commit client files or decompiled bodies. Cite package, export path, address and counts. Record each open question with the evidence that would settle it. Tree: `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` (read-only). Ghidra lock rules: `re-lookup` skill.
- **Q10** Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`. Report: `<wt>\.claude\reports\npc-combat-<v>\<packet>.md`. Return one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.

Branches are `npc-combat-<v>/<id>-<slug>`, cut by `ops` at the integration head. Every packet is `Host: windows`. Every RE packet's lane is docs-only: run Q6, then `git -C <wt> diff --stat` shows only the named files.

### Wave R1: research (6 packets, game-archaeology-specialist, Ready, no code)

R1 ships into PR 2: `ops` merges each packet with `merge-noff.ps1` in id order NX-32a, NX-32d, NY-53a, NY-53f, NR-41b, NR-41c. One packet-reviewer reads the whole wave.

**NX-32a Titan definition refusal and the combat log (RE).** Worktree `nx-32a`. Commit `docs(re): combat-log path for an ability the client has no definition for (NX-32a)`.
- Files: new `docs/reverse-engineering/findings/combat-log-missing-ability.md`; one "Superseded in part by" line at the top of `npc-unknown-ability-id.md`.
- Do: checks 1 and 2 of § 2. State per step what the client does on a refusal. Add a section "Category-2 XML shape": list the attribute names and order of one shipped `CookedDataAbilities` entry (1433), names only and no values copied, so NX-32b can generate entries.
- Tests: none (docs). Acceptance: each claim has an address and an evidence class; the open questions are listed.

**NX-32d Titan skeletal animations (RE).** Worktree `nx-32d`. Commit `docs(re): how the Titan's D* sequences were meant to play (NX-32d)`.
- Files: new `docs/reverse-engineering/findings/straegis-titan-animation-path.md`.
- Question: `StraegisTitan_Anim` has 12 sequences, and `MOB_StraegisTitan_Animtree` is BlendBySpeed (Idle, Walking, Running) with no slot node seen. By which path could DMelee_FINAL, DRAttack_FINAL, CreateTasker, DentonateTasker_FINAL, DTransition, sHit and Death play? Candidates: a slot node missed in the tree, a Kismet `SeqAct_PlayAnim`/custom-anim action in `Straegis-VFX` or the KD packages, or a native call. Also record the pawn's collision cylinder radius and RotationRate, for NX-32c and NY-53d.
- Output: per sequence, the path and its class; whether a fix is server-only (an NVP or sequence row) or needs a client patch (G3, D-NY9).

**NY-53a Shared hit-reaction pipeline (RE).** Worktree `ny-53a`. Commit `docs(re): hit-reaction gaps D-NY9a-g and the per-creature matrix (NY-53a)`.
- Files: append a section "NY-53a" to `docs/reverse-engineering/findings/hit-reaction-pipeline.md` (keep it under 700 lines; if it would pass, put the section in a new `hit-reaction-pipeline-gaps.md` and link it).
- Do: decode D-NY9a (EventType map `DAT_01ef22fc` behind FUN_00d01bd0), D-NY9b (CombatQueue 0x00eb1630 result-code to Lua hitType remap), D-NY9c (does a target template reach KD_MOBs; the `Abilities` slot literal in Burst_Target), D-NY9f (VariableLinks of SeqAct_ComponentSlotData), D-NY9g (ScavDog sHit and KD_MOBs). Then a matrix in both directions (NPC hits player, player hits NPC) for NID, PRU, ScavDog, Jaffa Guard, Lieutenant, Titan, Beacon and the NR-27a/b creatures: which KD key is read, from which side, which anim name, and whether the target's AnimSet has it.
- Also answer for the Jaffa: why are reactions intermittent (result-code coverage of sets 262/301, cull at ViewType 0, instance caps FUN_00d067e0, or the attack anim overriding the flinch)?
- Output: one shared server-only fix if the evidence allows; the architect cuts it as NY-53h. Per-creature workarounds are out unless the matrix shows the shared path cannot serve a creature.

**NY-53f Z14 creature name texts (RE).** Worktree `ny-53f`. Commit `docs(re): client name texts for the Z14 roster templates (NY-53f)`.
- Files: append rows to `docs/reverse-engineering/findings/npc-name-ids.md`, using its table shape.
- Do: the NY-07 method for templates 71 Carnosaur, 73 Lenny, 74 AMBRat, 75 Rhinolion, 78 Fighter and 81 Ancient Drone. Also check that 69 (7438), 77 (6979), 79 (7135) and 80 resolve to non-empty texts. Do not revisit 70, 72 or 76 (D-NY5).
- Output: a text id with its class, or UNRESOLVED. NY-53g seeds only what this finds.

**NR-41b PRU and ScavDog attack animations (RE).** Worktree `nr-41b`. Commit `docs(re): PRU and ScavDog attack sequences and turn rates (NR-41b)`.
- Files: new `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md`.
- Questions: does template 4's body or weapon package hold an attack sequence (it idles while firing)? The ScavDog bite: which sequence in `MOB_ScavDog`, and why NY-31's sequence 3100 does not show it (NVP name, AnimTree slot, or missing link)? The pawn collision radius and RotationRate of ScavDog, Twilla Tree (t80), Carnosaur and Rhinolion, for NY-53d and NR-41d.
- Output: per creature, the asset path and whether a server row can play it.

**NR-41c Straegis Beacon original visual assets (RE).** Worktree `nr-41c`. Commit `docs(re): Straegis Beacon glow, attack and hit assets (NR-41c)`.
- Files: append a section "NR-41c" to the NR-34r finding `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md`.
- Questions: which `MOB_StraegisBeacon` and `Straegis-VFX` exports are its idle glow, its attack and its hit reaction? Is the glow a body component (always on) or a sequence? Does sequence 2834 `Str-StraegisBeacon00` (presentation 1509) match the attack? Is 1506 any closer? No fallback is chosen here.

### Wave R2: fixture and investigations (3 packets, Ready)

R2 can run alongside R1 (no R1 output is an input); it ships into PR 2 after R1, in order NR-41a, NY-53c, NY-53e, merged with `merge-noff.ps1`. One packet-reviewer reads R2 as one wave; R3 packets get their own wave review when they unblock.

**NR-41a Hostile Debug Area Malfunctioning Drone.** Agent packet-coder. Worktree `nr-41a`. Commit `feat(seeds): hostile Debug Area copy of the Malfunctioning Drone (NR-41a)`.
- Files: `db/resources/Entities/Seed/entity_templates_debug_area_roster.sql` (one row); `db/resources/Worlds/Seed/spawnlist_debug_area_roster.sql` (one row 14364 after 14363, header line updated); `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/mod.rs` (`ROSTER` to 15, `ROSTER_SPAWNS` to `14340..=14364`, "fourteen" to "fifteen"); `.../roster/mechanical.rs` (one test); the Z14 table in `docs/content/debug-area.md`.
- Template **1396** `Debug Area - NR Hostile Drone`: template 69's exact column list and values (`entity_templates.sql`), with `template_id` 1396, `faction` 10 and that `template_name`. Comment: `-- STRONGLY INFERRED (NR-41a): a hostile copy of 69 so set 373 (1216) fights in the lab; world template 69 stays faction 1`. Keep the sequence footer at 1399.
- Spawn 14364: world 1300, template 1396, tag `DebugArea_NR_Mechanical_HostileDrone`, heading 3.1416, `respawn_secs` 20, `set_name` NULL. Pick x and z on Z1 plaza ground so `roster_pens_are_apart` and `roster_pens_stand_on_mesh_and_reach_from_arrival` pass; y from the navmesh (`ihpet_crater_light.nav`).
- Tests: the roster tests extended; new live-DB `live_db_hostile_drone_fixture_fights_with_373` in `mechanical.rs`, copying `live_db_nr_firearm_human_fights_with_366` (`mod.rs:246`): NPC `340_364`, template 1396 at 8 m, knows exactly [1216], damages the player in eight passes. `mechanical_templates_carry_their_set` and `live_db_malfunctioning_drone_probe_fights_with_373` stay unchanged and pass (template 69 untouched).
- Revert proof: faction 1 on 1396 fails the new test; dropping 14364 fails `roster_range_holds_the_v2_creatures`.
- Lane: Q2 on `cimmeria-cell` (`nextest run -p cimmeria-cell roster`), then `live-db-test.ps1 seed_sequences` and `live-db-test.ps1 debug_area_combat`.

**NY-53c Jaffa ranged effects during melee (investigation).** Agent npc-ai-spawn-advisor. Worktree `ny-53c`. Commit `test(npc-ai): pin the Jaffa cast order inside melee reach (NY-53c)`.
- Files: new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/jaffa_melee_casts.rs` and its `mod` line in `corrective/mod.rs`.
- Do: live-DB test with the tick shape (Q7) and `sequence_map` loaded. Jaffa Guard 1380 at 2 m from the player for 20 s of passes. Record every launch (ability id) and every `onSequence` send (event set, sequence id) in order. Then the same at 15 m, and a run where the player steps from 15 m to 2 m mid-cast.
- Classify the cause in the report: (a) the AI launches 584 inside `NPC_MELEE_RANGE` while 710 cools (allowed by D-NC4 and D-NY3: an owner question, not a bug); (b) a 584 phase sequence is sent after the 710 launch (server bug); (c) no wrong send, so the FX outlives its cast on the client (needs RE, folded into NY-53a). Pin the behaviour the test sees with assertions and a comment naming the class.
- No fix in this packet. Lane: Q2 on `cimmeria-cell`, `live-db-test.ps1 jaffa_melee_casts`.

**NY-53e Incomplete death animations (investigation).** Agent npc-ai-spawn-advisor. Worktree `ny-53e`. Commit `docs(npc-combat): death sequence audit for the Z12 and Z14 creatures (NY-53e)`.
- Files: new `docs/analysis/npc-combat-v1-2/worknotes/ny-53e-death-audit.md`.
- Do: for each Z12 and Z14 template, list its `event_set_id`, whether that set maps event 5001 to a sequence (the death path does not read it; see the audit § 1) (`sequence_map`, `death/side_effects.rs:41`), the sequence's NVPs, whether the named anim exists in the creature's AnimSet (`Death` per V1.1 F5 and NR-05), and how long the corpse stays before it leaves AoI compared with the anim length.
- Output: the cause per creature (humanoid event set 570 on a creature skeleton, no 5001 row, early despawn, or client-side) and a proposed fix row. The architect cuts NY-53i from it.

### Wave R3: fixes gated on R1, L3 or an owner decision (6 packets; follow-ups in [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md))

| Packet | Title | Agent | Depends | Status |
|---|---|---|---|---|
| NX-32b | Serve category-2 entries for 3500-3503 and 3510 | rust-gameserver-dev | NX-32a merged and holding the hypothesis; D-NX13 (decided) | Ready after NX-32a |
| NX-32c | Creature-specific melee reach, Titan first | packet-coder | D-NY13 (decided); Titan reach 7.2 m from NX-04 | Ready |
| NR-41d | Melee reach rows for the other large creatures (row 79 stays 7.2 m) | packet-coder | NX-32c, NR-41e and NX-32d merged | BlockedDependency (re-specced, [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md)) |
| NY-53d-a, NY-53d-b | Turn-rate cap for NPC facing (engine default 20000 units/s), split in two | packet-coder | L3-R; -b after -a | BlockedDependency (re-specced, [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md)) |
| NY-53g | Rhinolion display name (D-NY14) | packet-coder | NY-53f merged; D-NY14 (decided) | **Ready** ([followup-packets-2026-11-28.md](followup-packets-2026-11-28.md)) |
| NY-53b | Lab L3 (§ 4) | orchestrator with a lab-driver | R2 merged; ask first (D-NY11) | BlockedDependency |

**NX-32b** (`cimmeria-resources`). D-NX13 decided (owner, 2026-11-28). Gate, step 0: read NX-32a's `combat-log-missing-ability.md`; if it does not hold the § 2 hypothesis, change nothing and return `blocked - NX-32a refutes the hypothesis`. Docs: the "<Unknown Ability>" lines in `docs/analysis/npc-combat-v1-1/kit-spec.md` (lines 14 and 92) and NX-19's known-limitation row in `docs/analysis/npc-combat-v1-1/uat-checklist.md` now say "served by NX-32b (D-NX13)". Files: new `crates/resources/src/base/ability_additions/mod.rs` (an `AbilityAddition` struct and `generate_ability_xml`, modelled on `item_overrides/new_items.rs`, attribute order from NX-32a § Category-2 XML shape); new `crates/resources/src/base/resources/apply_ability_additions.rs` (`apply_ability_additions`, a `CATEGORY_ABILITIES = 2` const, and a content-derived bump next to `metadata_bump.rs`'s pattern); one call line in `resources/mod.rs` after the sequence overrides (`apply_overrides.rs` is 530 lines: do not grow it). Values come from `abilities_straegis_titan.sql` and NR-37's 3510 row. Tests: the generated XML parses and carries id and name for each of the five; the category metadata changes; `ResourceCache` serves key 3501 (the `cooked_sync` miss path finds it). Revert proof: without the call line `cache.get(2, 3501)` is None. Lane: Q2 on `cimmeria-resources` and `cimmeria-base-session`.

**NX-32c** (`cimmeria-cell-combat`, `db/resources`). D-NY13 decided (owner, 2026-11-28): the band stays and the Titan gets a creature-specific reach. Worktree `nx-32c`. Commit `feat(npc-ai): creature-specific melee reach, Titan first (NX-32c)`. Files: new `db/resources/Entities/Tables/npc_melee_reach.sql` (`template_id`, `reach_m`) and `db/resources/Entities/Seed/npc_melee_reach.sql`, each with an `\ir` line in `db/database.sql` next to the `npc_ability_presentation` lines (223, 349); a loader and lookup in a new `crates/cell-combat/src/cell/service/npc_ai/melee_reach.rs`; `tactical_range.rs` (36 lines) and `ability_select.rs` read reach through it, defaulting to `NPC_MELEE_RANGE`. Titan row 79: `reach_m` 7.2 (3.0 + 4.2, the X half-width of the `Mesh_StraegisTitan_Physics` box, NX-04), comment `-- STRONGLY INFERRED (NX-32c): 3.0 + the 4.2 m physics-box half-width (NX-04, ORIGINAL CLIENT VERIFIED box); collision cylinder UNRESOLVED`. It does not wait for NX-32d. Docs: in `docs/gameplay/npc-ai.md`, the D-NY3 paragraph names the Titan as holding its band and says melee reach is per template (`npc_melee_reach`, default `NPC_MELEE_RANGE`). Tests: the Titan at reach minus 0.5 m launches 3500; beyond reach it holds the band (NY-26 unchanged); a template without a row keeps 3.0. Revert proof: removing the row makes the first test fail.

**NR-41d**: re-specced on 2026-11-28 after the NR-41b ruling (new RE packet NR-41e reads the physics boxes; row 79 stays 7.2 m). Spec: [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md) § 4.

**NY-53d**: re-specced on 2026-11-28 as NY-53d-a (core and a 100 ms facing tick) and NY-53d-b (route the facing writes), at the engine default 20000 rotator units/s (NR-41b ruling). `face_target` runs at the 2 s AI cadence, so a cap inside it alone cannot smooth a turn. Spec: [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md) § 4.

## 4. Revised lab plan (L3, replaces L2 and adds Z14 rows)

Ask "may I use the lab now?" before the session (D-NY11, D-NX10, D-NR11). One lease, Haiku lab-drivers, one probe per driver. Point `lab-server` at the local server (`lab-run-plan.md` § 1, § 2). Stand 4-6 m off the target; `.gotolocation 1300 x y z`; `/gmkilltarget` to kill.

**Server log level.** Start with `RUST_LOG=info,cimmeria_cell_combat=debug,abilities=debug,npc_ai=debug,threat=debug` (the default is `info`, `crates/server/src/main.rs:39`; L1 had no per-hit rows). `server_packet_tap_start` before every probe and stop it after; every row is graded against the tap.

**SKIP (conclusive in his UAT, unchanged since):** pursuit, disengage, leash, return, respawn (7a); no crash; Z7 gallery peaceful (6c); NID muzzle and tracer exist (1a); Jaffa Guard and Lieutenant anims and sounds exist (1d); Fighter and Beacon passive in the old build (moot); L1-A steps 6-7 already ran (band evidence and U9 stay as recorded).

**KEEP:**

| Probe | Target | Rows | Why kept |
|---|---|---|---|
| L3-T | Titan 14320 | each hit's effect, result code and damage in the debug log; whether combat sends and the 3501 miss request reach the tap; `client_lua_eval` of `getAbilityInfo(3501)` and the combat-log window; target frame on select; which of 3500-3503 fire | § 2 checks 3; HP mismatch; targeting UI |
| L3-B | Beacon 14346 | 3510 launches; sequence 2834 on the tap; glow (screenshot); the combat-log line; hit reaction on player and Beacon | post-UAT (NR-37); his request 4 |
| L3-H | Z12 NID 14300, PRU 14301, ScavDog 14302, Jaffa 14303, Lieutenant 14304 | per hit, both directions: the 2002-2006 sequence on the tap, result code, the reaction seen (screenshot), distance; ScavDog 3100 sent | NY-53a probes; intermittent Jaffa reactions |
| L3-S | NID 14300, Jaffa 14303 | send time per `onSequence` vs the client's `client.engine.spawn_actor` and `client.audio.event` rows in `lab_timeline` | sync evidence for D-NY8 |
| L3-J | Jaffa 14303 | stand at 2 m for 30 s: every launch and send; FX seen after a 710 launch | NY-53c in the client |
| L3-Z | Z14 14341-14349, 14360-14364 | NR-27a/b bindings 3120-3124 sent; attack anim seen; combat-log attacker name text (exact); death anim to the end (NY-53e); turn snaps of ScavDog and Twilla (yaw per tap row, L3-R); hostile drone 14364 fights | post-UAT waves 4a-4c; NR-41a; 5b, 7b, 7d |

NR-40's B1-B7 rows fold into L3-Z where they overlap; the rest of NR-40 stays as specified. A FAIL row becomes a packet in the matching block (NX-32, NY-53, NR-41).

**Who verifies what.** Lomiada (manual, live client with audio): every sound row, every on-screen sync row, animation and VFX quality, death animation completeness, rotation feel, combat-log readability. The lab: launches, sends and sequence ids (tap), result codes and damage (debug log), `client.audio.event` and `client.engine.spawn_actor` rows, screenshots as supporting evidence, entity state. The lab never grades a sound row PASS (G1). His retest after the fixes is NY-52.

## 5. Owner decisions (decided by the owner, 2026-11-28; D-NY15 decided 2026-11-29)

| Id | Question | Lomiada's position | Owner decision | Unblocks |
|---|---|---|---|---|
| D-NY8 | Who signs off sound and on-screen sync? | He does the manual audiovisual verification and reports; the lab verifies events and telemetry; the current UAT is **not** a sync sign-off; defects need a fix and a manual retest | **Adopt his split.** The lab verifies the technical events and telemetry (tap, debug log, `client.audio.event`, `client.engine.spawn_actor`, L3-S timing) and never grades a sound or sync row PASS. Lomiada signs off audio and sync at NY-52, after the fixes. His earlier UAT is not a sync sign-off | NY-52 (now waits only for L3 and the fixes) |
| D-NY13 | Does the Titan hold its ranged band? | Keep the band **if** it can also melee at a creature-specific range; 3 m center-based reach is unsuitable | **Keep the band plus a creature-specific melee reach** (NX-32c, Titan first; NR-41d for the other large creatures). No Titan exclusion in `holds_for_ranged` | NX-32c (Ready), then NR-41d |
| D-NX13 | Amend D-NX4: serve category-2 entries for the new abilities (3500-3503, 3510)? | Titan combat text "more severe than Unknown Ability" | **Amend D-NX4.** The server serves category-2 ability definitions for 3500-3503 and 3510 (NX-32b), server-only, no client patch, delivered by the #840 resync. Still confirmed by the NX-32a Ghidra trace before NX-32b codes | NX-32b (Ready after NX-32a) |
| D-NY14 | Name for the Rhinolion (template 75), which has no client display text | (owner call) | **`display_name = 'Rhinolion'`**, RECONSTRUCTED: the client noun (text 21662, interactions 1292/1294, dialog 580); `name_id` stays NULL. Decided 2026-11-28 | NY-53g (Ready) |
| D-NY15 | May the Jaffa fire 584 inside melee reach while 710 cools? (NY-53c class (a)) | (not stated) | **Decided 2026-11-29: A (keep).** The Jaffa keeps firing 584 inside melee reach while 710 cools; no shared wait-for-melee rule (B and C not taken). L3-J stays a lab observation row only | None: NY-53j cancelled (Dropped/Superseded by D-NY15) |

D-NY5 stands (70, 72 and 76 nameless). His names report does not change it; NY-53f covers only the templates D-NY5 did not decide. The V2 owner check Q6 (fall back to presentation 1506) is withdrawn in favour of NR-41c: no fallback is chosen without NR-41c evidence.
