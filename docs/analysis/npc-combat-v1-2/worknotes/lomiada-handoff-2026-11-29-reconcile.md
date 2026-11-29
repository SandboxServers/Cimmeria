# Lomiada's 2026-11-29 corrective handoff: reconcile and new packets

- **Input:** "NPC Combat – PR #2098 Live UAT Corrective Handoff" (Lomiada, 2026-11-29; 291 rows: 196 PASS, 77 FAIL, 17 NOT TESTED) and his developer follow-up note (Beacon 3510 was not in his build; he does the manual audio and visual checks and the lab does the technical events; ranged band plus a creature-specific melee reach; Lenny baby and pets untested; skip what is already conclusive).
- **Reconciled against:** the [v1-2 README](../README.md), [v1-1 README](../../npc-combat-v1-1/README.md), [v2 README](../../npc-combat-v2/README.md), [the 2026-11-28 reconcile](lomiada-uat-2026-11-28-reconcile.md), [followup-packets-2026-11-28.md](followup-packets-2026-11-28.md), the rulings in this folder and `../../npc-combat-v2/worknotes/`, and the integrated tree `npc-combat-all/pr2-integration` at `26f921fea`.
- **Already decided (not reopened):** D-NY8, D-NY13, D-NX13, D-NY14, D-NY15 = A (NY-53j cancelled).
- **Sync and latency (handoff § 4, the sync half of § 6 and Wave B):** owned by the other architect's [sync-hiccup-packets-2026-11-29.md](sync-hiccup-packets-2026-11-29.md) (investigations NY-53n, NY-53o, NY-53p, wave S1). This note cuts no sync packet and only points there. Its ids do not overlap the NY-54 series below.
- **Everything in this note is TEST ONLY / NOT TESTED LIVE.** It is a desk reconcile; no lab run, no Ghidra run, no code change. Every new packet below is an investigation (RE docs or an investigation test) and changes no runtime behaviour.

Verdicts: **packet** (an existing packet owns it; id and state), **lab** (an L3 row owns it; § 3), **NEW** (a new packet in § 4), **owner** (§ 6), **sync** (the sync file).

## 1. New facts from this reconcile

| # | Fact | Evidence | Class |
|---|---|---|---|
| H1 | The chase stops every melee NPC `COMBINED_RADII` = 1.0 m centre to centre (`chase/policy.rs:15`, `stop_distance` at line 58, called from `fight.rs:354`), whatever the creature's size. NX-32c's `npc_melee_reach` changes when the NPC may strike, not where it stops. That fits the Carnosaur neck, Rhinolion abdomen and Lenny head intersections | code read | CURRENT CIMMERIA IMPLEMENTATION; cause STRONGLY INFERRED |
| H2 | NR-41e's metric (the largest single `RB_BodySetup` box half-extent) underestimates body length: Carnosaur 0.4 m from boxes, but its mesh bounds are 115 × 284 × 115 UU (2.84 m half-length along Y). NR-41d built on that metric would give the Carnosaur no row and the Rhinolion 4.9 m | `large-creature-physics-extents.md` table | ORIGINAL CLIENT VERIFIED (numbers); reading STRONGLY INFERRED |
| H3 | Titan sequence 3031 uses `KIS-abilities_human.KIS-SA_Effect_Source`, whose `SetParticleSysParam` #1747 binds `'beamtarget'` to a dummy at the **source's** `Center`. The beam therefore aims at the Titan itself, which fits "beam does not aim at the player" | `straegis-titan-vfx-and-tasker.md` § 4.2, `straegis_titan_events.sql:27-53` | ORIGINAL CLIENT VERIFIED (export); effect on screen STRONGLY INFERRED |
| H4 | The ScavDog and Twilla turn snap is not a PR #2098 regression. No commit in #2098 (`086fc2710..066e4b913`) changes a yaw, direction or `face_target` line in `fight.rs`, `leash/mod.rs` or `ticks/npc_movement.rs`; NR-41b § 3 already records the one-step facing | `git diff` of the three files | CURRENT CIMMERIA IMPLEMENTATION; "pre-existing" STRONGLY INFERRED |
| H5 | Twilla's halves play one-shots on different nodes: `Playback` #188 (bottom) and `TopPlayback` #189 under `TopPlaybackChooser` (top). The shared scripts address `Playback` (stand) and `cPlayback` (crouch) only. That fits "lower half dies, upper half stays active" | `scavdog-attack-binding.md:136`, `hit-reaction-pipeline.md:297`, `straegis-titan-vfx-and-tasker.md` § 4.1 | ORIGINAL CLIENT VERIFIED (node names); cause STRONGLY INFERRED |
| H6 | The Titan phase and tasker mechanics already log: `titan/phase.rs` writes an `info!` row on the transition; `titan/cast.rs` writes `info!`/`debug!` rows on casts, detonation and tasker expiry. L3-T can grade 7.3 from the server log alone | code read | CURRENT CIMMERIA IMPLEMENTATION |
| H7 | No repo doc describes the client target frame (portrait, Health, Focus). The 2026-11-28 reconcile put "target frame on select" in L3-T as a screenshot only | grep of `docs/` | absence |
| H8 | Lomiada's build predates NR-31 (Fighter kit), NR-37 (Beacon 3510), NR-41a (hostile Malfunctioning Drone fixture) and NR-27a/b (Z14 bindings). His Fighter, Beacon, drone and most Z14 presentation rows grade an older tree | his follow-up; v2 README | CURRENT CIMMERIA IMPLEMENTATION |

## 2. Section map

| Handoff section | Item | Verdict | Where |
|---|---|---|---|
| § 4 P0 sync | the nine-step lifecycle; desync of damage, animation, VFX, audio | sync | `sync-hiccup-packets-2026-11-29.md`; evidence lab L3-S; sign-off NY-52 (Lomiada, D-NY8). The lab never grades a sync or sound row PASS |
| § 5 P0 target UI | portrait, name, Health/Focus, initial and later stat delivery, target clear on death/despawn, which templates | NEW | NY-54a (client inputs, RE), NY-54b (what the server sends, investigation test), lab L3-X4; fix reserved NY-54m at the gate |
| § 5 | NY-35 is a different system | lab | NY-35 Integrated `4e2b9c12c`; second-client row L3-X2 |
| § 5 | combat-log attribution | packet | names: NY-25, NY-53f, NY-53g (Integrated); Titan text: NX-32b (Integrated `1a22268e9`), A/B in L3-T |
| § 6.1 NID | intermittent impact | packet + lab | NY-53a (Integrated), NY-53h (Ready); L3-H |
| § 6.1 NID | unsynchronized; audio without a shot | sync | sync file; L3-S |
| § 6.1 NID | cover laggy | NEW | NY-54j (investigation; no tactical redesign) |
| § 6.1 NID | cooldown range retention not tested | lab | L3-H row H-NID-CD |
| § 6.2 PRU | no hit reaction | packet + lab | NY-53a matrix (Integrated), NY-53h (Ready); L3-H |
| § 6.2 PRU | idles while firing | packet | NR-41b (Integrated): template 4's assets hold no attack one-shot, so the PRU stays beam-only (D-NY2, nr-41b-ruling). Known limitation |
| § 6.3 ScavDog | `sAttack1` not visible | NEW + lab | NR-41b (Integrated) left U1, U2, U4 open: NY-54c (Ghidra); then L3-H A/B with NY-54c's variants (NR-41b U3); fix reserved NY-54p |
| § 6.3 ScavDog | no hit reaction | packet | NY-53a D-NY9g (Integrated), NY-53m (Ready); L3-H |
| § 6.3 ScavDog | bite and damage not synchronized | sync | sync file; L3-S |
| § 6.3 ScavDog | abrupt yaw; regression? | packet + lab | Not a regression (H4). NY-53d-a/b (BlockedDependency on L3-R) |
| § 6.3 ScavDog | blank name | packet | D-NY5 (decided: nameless). Not reopened |
| § 6.4 Jaffa | projectile not reliably visible; `Muzzle` socket | packet + lab | NY-53a (Integrated: cull radius, instance caps); U4 (`uat-checklist.md:132`) is a lab row: L3-H row H-J-MZ reads the bolt's `client.engine.spawn_actor` position against the pawn. An RE packet only if that row is FAIL |
| § 6.4 Jaffa | ranged FX in melee; 584/710 overlap | packet + lab | NY-53c (Integrated); D-NY15 = A; L3-J |
| § 6.4 Jaffa | intermittent hit reactions | packet + lab | NY-53a, NY-53h; L3-H (50+ single-shot A/B, ny-53a-ruling F3) |
| § 6.4 Jaffa | death sometimes missing | packet + lab | NY-53e, NY-53i-a/b (Integrated); NY-53i-c (lab, inside L3-Z); NY-53i-d (BlockedDependency) |
| § 6.5 Lieutenant | same issues; rank evidence | packet | NY-08, NY-34 (Integrated). Rank stats deferred (handoff § 6.5 and § 15) |
| § 7.1 Titan | no idle, locomotion, attack, hit, death animation | owner | NX-32d (Integrated): `BS_MOB_StraegisTitan` has no `AnimationTreeName` or `BodyStances`, so no server-only path exists. Client patch only (G3, D-NY9): **D-NY18**. U1/U2 reads stay in L3-T (nx-32d ruling) |
| § 7.2 Titan | beam aim | NEW | NY-54g (H3); fix reserved NY-54n |
| § 7.2 Titan | Heart, base, damaged look | NEW | NY-54g |
| § 7.2 Titan | melee, tasker, transition, death VFX | lab | sets 1550-1554 / seqs 3030-3034 (NX-12a, Integrated); L3-T records which sequence reaches the tap and which `spawn_actor` follows |
| § 7.3 Titan | 50 % phase D, tasker 4.6 s, 9174 within 8 m, 20 s expiry, reset | lab | L3-T rows T-PH, T-TK (H6). No ground marker: known limitation |
| § 7.4 Titan | reach; D-NY13 | packet + lab | NX-32c (Integrated `ff66ffa83`, reach 7.2 m). D-NY13 was decided by the owner on 2026-11-28 (band plus reach); Lomiada's "still open" is answered by L3-T row T-RE, which records the live behaviour he asks for |
| § 7.5 Titan | combat text | packet + lab | NX-32a, NX-32b (Integrated); L3-T A/B; NX-32f conditional on that row (v1-1). NX-18 not needed |
| § 7.6 Titan | sound evidence; precise missing list | NEW | NY-54h. No generic audio (D-NY2); Lomiada signs audio (D-NY8) |
| § 8 Horden | no animations, no audio | packet | known limitation (V1.1 G1, NX-17, `horden-assets.md`; NY-53i-e is a limitation row, not a packet) |
| § 8 Horden | record client-side reconstruction requirements | NEW + owner | NY-54i (docs); whether to commission it is **D-NY19** (not blocking) |
| § 9 AMBRat, Carnosaur, Lenny, Rhinolion | attack anim, VFX, audio, hit, death | packet + lab | bindings NR-27a/b (Integrated) → L3-Z; hit bodies NY-53l (Ready); one-shot path NY-54c; death NY-53i-c. VFX and audio absent in the organic assets (NR-05): stay absent (D-NY2) |
| § 9 Carnosaur, Rhinolion, Lenny | body intersects the player | NEW | H1, H2: NY-54d (extents, RE), NY-54e (stop distance, investigation test); fix reserved NY-54l, which replaces NR-41d (§ 5 R2) |
| § 9 Rhinolion | name | packet | NY-53g (Integrated, D-NY14 `Rhinolion`); L3-Z records the exact log text |
| § 9 Twilla | multipart death, upper half stays active | NEW | NY-54f (H5); fix reserved NY-54o |
| § 9 Twilla | melee 1433 not observed | NEW + lab | NY-54e question 3 (does selection ever pick 1433 for a stationary NPC); L3-Z |
| § 9 Twilla | abrupt rotation | packet | NY-53d-a/b (L3-R); stationary design kept |
| § 9 Fighter | hit intermittent; idles after death | packet + lab | NR-31 kit (Integrated, post-UAT, H8); death C4/C5 in NY-53e; NY-53i-c, NY-53i-d; hit NY-53l (78) |
| § 9 Beacon | no glow, no hit reaction | packet + lab | NR-37 (3510), NR-41c (assets) Integrated, post-UAT; L3-B. Pulse placeholder damage: NR-34r Q2 (owner, open) |
| § 9 Malfunctioning Drone | faction 1, TEST BLOCKED | packet + lab | NR-41a hostile fixture (Integrated, post-UAT); L3-Z spawn 14364 |
| § 9 BattleWalker | name; ability telemetry | packet + lab | name D-NY5 (decided: nameless); 1216/1186 ids per launch: L3-Z row Z-ID |
| § 9 Ancient Drone | anims, VFX, audio, hit, death; ability telemetry | packet + lab | name 8128 "Agnos Drone" already resolves (NY-53f); `Death1`/`Death2` lack the `s` prefix (NY-53e); NY-53l (81); 1216/1209 ids: L3-Z row Z-ID |
| § 10 shared presentation | the six steps per creature | packet + lab | NR-27a/b, NY-24a/b (Integrated); NY-53l; NY-54c; L3-Z |
| § 11 movement | yaw, interpolation | packet + lab | NY-53d-a/b after L3-R |
| § 11 movement | overlap, stop distance, bounds, reach | NEW | NY-54d, NY-54e → NY-54l |
| § 12 regression | player melee | lab | L3-X1 |
| § 12 regression | second-client NPC target switching | lab | L3-X2 (two lab clients; NY-35) |
| § 12 regression | 63861 inert | packet + lab | `live_db_omega_ambient_templates_are_inert` (`crates/cell-world/src/cell/spawner_tests/union_omega/ambient.rs:36`) guards it in tests (nr21 ruling); L3-X3 observes it in the client |
| § 12 regression | conclusive rows | lab (skip) | § 3 SKIP list |
| § 13 evidence | his nine labels | rule | § 4 rules Q11 |
| § 14 waves A-E | order | plan | § 7 |
| § 15 non-goals | no balancing, no tuning, no invented abilities, no substitution | rule | Q8, Q11; § 5 R1 |

## 3. Lab L3 delta (adds to the 2026-11-28 reconcile § 4; NY-53b runs it)

Same rules as that § 4: ask "may I use the lab now?" first (D-NY11); one lease; Haiku lab-drivers, one probe per driver; stand 4-6 m off; server log `RUST_LOG=info,cimmeria_cell_combat=debug,abilities=debug,npc_ai=debug,threat=debug`; packet tap on for every probe. The lab never grades a sound or on-screen sync row PASS (G1, D-NY8); those rows are Lomiada's at NY-52.

| Row | Probe | Target | What is recorded | Needs first |
|---|---|---|---|---|
| T-PH | L3-T | Titan 14320 | `phase.rs` transition row at or below 50 % HP, once per fight; abilities offered before and after | none |
| T-TK | L3-T | Titan 14320 | 3502 then 3503: launch gap (≥ 4.6 s), 9174 hits and their horizontal distance (≤ 8 m), the 20 s expiry row when 3503 never fires; leash and death clear the state | none |
| T-RE | L3-T | Titan 14320 | approach from 20 m: distance at the first 3500 launch; whether the player must enter the model (D-NY13 live record for Lomiada) | none |
| T-BM | L3-T | Titan 14320 | per 3501: the `spawn_actor` rows and a screenshot of the beam end (H3) | none |
| H-NID-CD | L3-H | NID 14300 | centre distance through each 559 cooldown | none |
| H-J-MZ | L3-H | Jaffa 14303 | per 584 bolt: `spawn_actor` position against the pawn position and the staff (U4) | none |
| H-SD-AB | L3-H | ScavDog 14302 | up to three seed variants of sequence 3100 that NY-54c names; per variant, bite seen (screenshot) | NY-54c merged; the variants are lab-DB seed edits, reverted after |
| Z-ID | L3-Z | BattleWalker 14348, Ancient Drone 14349 | ability id per launch (1216, 1186; 1216, 1209) | none |
| Z-TW | L3-Z | Twilla 14344 | after `/gmkilltarget`: screenshots at +3 s and +10 s of both halves; from 2 m, which ability launches | none |
| Z-SP | L3-Z | Carnosaur 14341, Rhinolion 14342, Lenny 14343 | `entity_get` centre distance when the NPC stops and at its first melee launch; screenshot | none |
| X1 | L3-X (new) | NID 14300 or ScavDog 14302 | player melee: launch, damage row, tap sequence (audio: Lomiada) | none |
| X2 | L3-X (new) | Jaffa 14303 | two lab clients A and B: the Jaffa switches from A to B; the tap shows `onTargetUpdate` reaching B (NY-35) | a second lab character |
| X3 | L3-X (new) | Free Jaffa Warrior 63861 (Union Omega) | 30 s at 3 m and one player attack: no aggro, no ability launch | travel to Union Omega |
| X4 | L3-X (new) | 24, 4, 76, 1380, 79, 77, 71 | on select: portrait, name, Health and Focus (screenshot) plus NY-54a's Lua read list via `client_lua_eval`; after death: target cleared | NY-54a merged |

**SKIP (conclusive in his UAT, add to the 2026-11-28 list):** aggro and pursuit, general ranged distance, disengage, leash and return, return to idle, repeated combat, no attacks from the dead, no cross-station aggro, Z7 peaceful, player ranged damage, animation, VFX and audio, ammo use, player abilities and cooldowns, player death and Release, Z9 NID squad, CellBlock and Castle combat, peaceful NPCs, no crash, Titan model, size, aggro, loot 2041 and 30 s respawn, Horden damage, death and respawn. Lenny baby and pets stay NR-40 rows (B2).

**When to run.** One L3 session after wave H1 merges, so X4 has NY-54a's read list and H-SD-AB has NY-54c's variants. If the lab is free earlier, every row without a "Needs first" can run now, and X4 plus H-SD-AB run in a short second session.

## 4. New packets

### Rules (Q1-Q11), carried by every packet below (the agent does not read CLAUDE.md)

- **Q1** Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<worktree>`. PowerShell only (never Bash). Start every call with `Set-Location <that path>;`. First step: `git merge --ff-only npc-combat-all/pr2-integration`; not a fast-forward means return `blocked`. `Host: windows`.
- **Q2** Compiling cargo only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `pwsh tools/build-lane/lane.ps1 cargo clippy -p <crate> --all-targets -- -D warnings`, then `pwsh tools/build-lane/lane.ps1 cargo nextest run -p <crate> <filter>`. Live DB: `pwsh tools/build-lane/live-db-test.ps1 <filter>`. Never `cargo` directly. Read the lane summary; never rerun only to see output; at most 5 reruns, then `blocked`.
- **Q3** Edit only the named files. No stash, prune, push, amend or reset. One local commit with the given subject and your brief's attribution lines, files added by explicit path.
- **Q5** Files: soft cap 500 lines, hard cap 700. `fight.rs` is 622 and `death/mod.rs` 686: add nothing to either.
- **Q6** Docs are CRLF. After writing a doc run `$p='<abs>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`, then `git -C <wt> ls-files --eol <file>` must show `w/crlf`. Never hand-edit a `<!-- gen:NAME -->` block.
- **Q7** Investigation tests change no runtime code. They pin today's behaviour, are named `live_db_investigation_*` (or `investigation_*` when no DB), start with `let pool = require_db_or_skip!();` when live-DB, and carry a doc comment `/// Investigation (NY-54x): pins current behaviour; TEST ONLY, not a fix.`
- **Q8** No generic substitution (D-NY2): never propose another creature's or a humanoid's animation, particle or sound for a creature. No damage, HP, cooldown or difficulty change (handoff § 15).
- **Q9** RE: never copy, rehost or commit client files or decompiled bodies. Cite package, export, address and counts. Each open question names the evidence that would settle it. Client tree (read-only): `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`. Check `docs/` (including `docs/protocol/*-dispatch-table.md`) and `.claude/agent-memory/game-archaeology-specialist/` before Ghidra. Ghidra: the `re-lookup` skill's order and lock rules; if the project lock is held, do the static parts first and wait; never delete a lock file. No lab and no x64dbg in these packets.
- **Q10** Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, the ledger READMEs, or `docs/reverse-engineering/findings/README.md` (the wave close-out adds all index rows at once, so parallel packets do not collide). Report: `<wt>\.claude\reports\npc-combat-v1-2\<packet>.md`. Return exactly one line: `<packet> <done|blocked|failed> <sha|-> <report-path>`.
- **Q11** Every claim carries a campaign class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) **and** Lomiada's label (Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved). A cooked export read is "Original asset verified", never "Original behavior verified". Every packet states at the top of its output: **TEST ONLY / NOT TESTED LIVE**.

Docs-only packets: no cargo; run Q6, then `git -C <wt> diff --stat` shows only the named files. Branches are `npc-combat-v1-2/<id>-<slug>`, cut by `ops` at the integration head. Every packet ships into PR 2: `ops` merges it into `npc-combat-all/pr2-integration` with `merge-noff.ps1` after its packet review says `ship`.

### Wave H1 (6 packets, Ready now, no lab; one wave review)

Merge order: NY-54a, NY-54b, NY-54c, NY-54d, NY-54e, NY-54f. No two touch one file. NY-54a and NY-54c may both want Ghidra: Q9's lock rule serializes them.

**NY-54a Client target-frame inputs (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54a`, branch `npc-combat-v1-2/ny-54a-target-frame-inputs`. Commit `docs(re): what the client target frame reads for an NPC (NY-54a)`. Rules Q1, Q3, Q6, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/npc-target-frame-inputs.md`.
- Do: (1) Find the target window's layout and script in the client UI resources, and the native that fills it on select. (2) For each field (portrait, name, level or classification, Health, max Health, Focus, max Focus) name the entity property or method it reads (method index or property id from the dispatch tables), and when (on select, on each update). (3) Name every branch that hides the portrait or a bar (missing icon or body-set data, zero max value, a classification or flag). (4) Rank hypotheses for the Titan (t79) against a working NPC (NID t24), each with its settling evidence (NY-54b's capture or lab row X4). (5) End with "Lab read list": the exact `client_lua_eval` calls row X4 runs.
- Output: the field table; the hypotheses; the read list. TEST ONLY.

**NY-54b What the server sends a target frame (investigation test).** Agent aoi-witness-broadcast. Host: windows. Worktree `ny-54b`, branch `npc-combat-v1-2/ny-54b-target-frame-capture`. Commit `test(cell): pin the stats and identity an NPC witness receives (NY-54b)`. Rules Q1, Q2, Q3, Q5, Q6, Q7, Q10, Q11.
- Files: new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/target_frame_investigation.rs`; one `mod` line in `creatures/mod.rs`; new `docs/analysis/npc-combat-v1-2/worknotes/ny-54b-target-frame.md`.
- Do: live-DB tests (helpers `fight_space`, `spawn`, `set_pools` from `super::super::live_db`, shape as `roster/reach.rs`) spawn template 79 and template 24, connect `PLAYER`, and capture what the witness receives on entity enter and after one hit: the property or method carrying Health, max Health, Focus, max Focus, name (`name_id` or `display_name`), level and faction, with values. Pin today's values. The worknote tabulates 79 against 24 and lists every difference.
- Lane: Q2 on `cimmeria-cell` (fmt, clippy, then `live-db-test.ps1 live_db_investigation_target_frame`). Acceptance: tests green; the worknote names the files and lines that build each send. TEST ONLY.

**NY-54c Creature one-shot activation (Ghidra; NR-41b U1, U2, U4).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54c`, branch `npc-combat-v1-2/ny-54c-creature-oneshot-activation`. Commit `docs(re): how a creature AnimTree plays an Effect_Source one-shot (NY-54c)`. Rules Q1, Q3, Q6, Q8, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/creature-oneshot-activation.md`; one line "Superseded in part by [creature-oneshot-activation.md](creature-oneshot-activation.md) (NY-54c)" under the U1 and U2 rows of `pru-scavdog-attack-anims.md`.
- Do: decompile the `USeqAct_PlayOneShot` activation past vfunc_0 `0x00dc8b80` and its node-by-name lookup; the SequenceListPlayer natives `FUN_00e96140` and `FUN_00e96200`; the `SeqVar_Union` copy into `SeqAct_Switch` (is `useAnims` = '1' read as link 1). U4: search the cooked Kismet packages for `SeqAct_PlayOneShot` ops whose mask list is empty or names only `PlaybackChooser`. Then, per creature tree (76 `Playback` #171; 74, 71, 75, 73; 80 `Playback`/`TopPlayback`; 70; 81), say whether sequence 3100 or 3120-3124 as seeded can play its attack one-shot.
- Output: per creature, server-only (the exact NVP set) or client patch (D-NY9); at most three seed variants of 3100 for lab row H-SD-AB, each a full NVP list. TEST ONLY.

**NY-54d Creature body extents from the pawn origin (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54d`, branch `npc-combat-v1-2/ny-54d-creature-body-extents`. Commit `docs(re): forward body extents of the Z14 roster for NPC spacing (NY-54d)`. Rules Q1, Q3, Q6, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/creature-body-extents.md`; one line "Superseded in part by [creature-body-extents.md](creature-body-extents.md) (NY-54d): spacing uses the mesh bounds, not the largest box" at the top of `large-creature-physics-extents.md`.
- Do: for templates 71, 73, 74, 75, 80, 70, 81, 78, 77, 69, the Titan 79 (method check) and a humanoid baseline (24), read the skeletal mesh `Bounds` (Origin, BoxExtent, SphereRadius), any `DrawScale`/`DrawScale3D` on the mesh, BodySet or BodyComponent, and any scale column in `db/resources/Entities/Seed/entity_templates.sql`. Say which mesh axis is forward (the Carnosaur's long axis is Y, H2). Compute forward extent = |origin offset| + extent along forward, times scale, and the side half-width.
- Output: table `template | mesh export | origin | box extent | scale | forward extent (UU, m) | side half-width (m) | class`. 100 UU = 1 m. TEST ONLY.

**NY-54e Stop distance and melee reach per creature (investigation test).** Agent npc-ai-spawn-advisor. Host: windows. Worktree `ny-54e`, branch `npc-combat-v1-2/ny-54e-spacing-investigation`. Commit `test(npc-ai): pin chase stop distance and melee reach for large creatures (NY-54e)`. Rules Q1, Q2, Q3, Q5, Q6, Q7, Q8, Q10, Q11.
- Files: new `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/spacing_investigation.rs`; one `mod` line in `roster/mod.rs`; new `docs/analysis/npc-combat-v1-2/worknotes/ny-54e-spacing.md`.
- Do, live-DB, helpers as `roster/reach.rs`: (1) templates 71, 73, 75 start 15 m off a still player; pin the centre distance where the chase stops and where the first melee launches (expect `COMBINED_RADII` 1.0 m, `chase/policy.rs:15`). (2) Titan 79 (reach 7.2 m): pin whether 3500 launches from where it stops. (3) Twilla 80 (stationary): from 2, 3, 5 and 8 m, pin which of 1433 and 1216 launches and whether 1433 ever does.
- Worknote: per Lomiada row (Carnosaur neck, Rhinolion abdomen, Lenny head, Twilla melee) the cause class: stop distance, reach, selection, or client-side; and a one-paragraph shape for the fix NY-54l (§ 5 R2). No runtime change. Lane: Q2 on `cimmeria-cell` (`live-db-test.ps1 live_db_investigation_spacing`). TEST ONLY.

**NY-54f Twilla two-part presentation (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54f`, branch `npc-combat-v1-2/ny-54f-twilla-two-part`. Commit `docs(re): Twilla Tree top and bottom halves on attack, hit and death (NY-54f)`. Rules Q1, Q3, Q6, Q8, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/twilla-two-part-presentation.md`.
- Do: from `MOB_TwillaTree.upk` (AnimTrees 40/41, BodyComponents 42/43, BodySet 44, `TopSocket` stance) and `death-kismet-graph.md` (NY-53i-b): which node each half plays one-shots on (H5); whether each half's `KD_MOBs` `MOB-Death` hook fires for both components or only the root; which node the death path's `'sDeath1'` addresses; whether any shipped Kismet addresses `TopPlayback`.
- Output: per beat (melee 1433 `sMAttack1`, ranged 1216, hit `sHit` 27/36, death `sDeath1`), whether both halves can play it from server rows (name the exact NVPs or sequence), or client patch (D-NY9). The stationary design is kept. TEST ONLY.

### Wave H2 (4 packets, Ready now, no lab; one wave review)

Merge order: NY-54g, NY-54h, NY-54i, NY-54j. H2 may run beside H1 (no shared file).

**NY-54g Titan beam aim and Heart presentation (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54g`, branch `npc-combat-v1-2/ny-54g-titan-beam-heart`. Commit `docs(re): Titan beam aim and Heart and base looping effects (NY-54g)`. Rules Q1, Q3, Q6, Q8, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/straegis-titan-beam-heart.md`.
- Do: (1) Confirm or refute H3. (2) Find a shipped KIS sequence that binds `'beamtarget'` to a dummy at the **target** and takes its particle from an NVP rather than `'Weapon'` slot data; give its name and the NVP names it reads. (3) Heart, base and idle systems (and their `D` damaged variants): what could spawn them: the Titan BodyComponent's `BodyParticles` or `KismetData` count, a shipped persistent-effect KIS (spawn at a socket until `EffectRemoved`), or nothing. (4) The Titan's one socket: its name, and which `pfx1Socket` the beam should name.
- Output: per item, server-only (exact sequence and NVP rows, within ids 1615-1619 / 3125-3129) or client patch (fold into D-NY18). TEST ONLY.

**NY-54h Straegis and Titan sound evidence (RE).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54h`, branch `npc-combat-v1-2/ny-54h-straegis-sound-evidence`. Commit `docs(re): original sound evidence for the Straegis Titan, Fighter and Beacon (NY-54h)`. Rules Q1, Q3, Q6, Q8, Q9, Q10, Q11.
- Files: new `docs/reverse-engineering/findings/straegis-sound-evidence.md`.
- Do: first read, if present (read-only; both are uncommitted work in the main checkout, not in this tree): `C:\Users\Steve\source\projects\Cimmeria\docs\analysis\client-sound-telemetry\` and `C:\Users\Steve\source\projects\Cimmeria\.claude\agent-memory\game-archaeology-specialist\client-sound-telemetry-fmod.md`. Cite them as unmerged; never copy them into the worktree. Search the client's FMOD projects and banks (`.fev`, `.fsb`) for event names with Straegis, Titan, Tasker, Beacon or Crystal; the `sfx1`/`sfx2` values naming Straegis in the cooked ability-effect paks; sound actions in `KIS-abilities_straegis.upk`; SoundCue imports in `Straegis.upk` and `MOB_StraegisTitan.upk` (none per `straegis-titan-assets.md`).
- Output: present original events (path, class) a Titan, Fighter or Beacon sequence could name in `sfx1`; then a precise missing-asset list. No replacement proposed (Q8). Audio is signed off by Lomiada (D-NY8). TEST ONLY.

**NY-54i Horden client-side reconstruction requirements (docs).** Agent game-archaeology-specialist. Host: windows. Worktree `ny-54i`, branch `npc-combat-v1-2/ny-54i-horden-reconstruction-reqs`. Commit `docs(re): what a client-side Horden animation build would need (NY-54i)`. Rules Q1, Q3, Q6, Q9, Q10, Q11.
- Files: append a section "Client-side reconstruction requirements (NY-54i)" to `docs/reverse-engineering/findings/horden-assets.md` (stay under 700 lines; if it would pass, a new `horden-reconstruction-requirements.md` linked from it).
- Do, from existing findings (new client reads only if cheap): the `MOB_Horden` skeleton facts a builder needs; the sequence names the server's set 361, ability 983 and the shared Effect_Source `s`/`c` names would call; an AnimTree with a `Playback` node; BodySet `AnimationTreeName` and `BodyStances`; distribution as a signed client patch (G3, D-NY9; lab-load before publish). State that every such asset is RECONSTRUCTED / "Reconstructed", never original.
- Output: the requirements list. The Horden stays tracked incomplete ("Known limitation"). TEST ONLY.

**NY-54j NID cover cadence (investigation).** Agent npc-ai-spawn-advisor. Host: windows. Worktree `ny-54j`, branch `npc-combat-v1-2/ny-54j-nid-cover-cadence`. Commit `test(npc-ai): pin NID cover timing (NY-54j)`. Rules Q1, Q2, Q3, Q5, Q6, Q7, Q8, Q10, Q11.
- Files: new `docs/analysis/npc-combat-v1-2/worknotes/ny-54j-nid-cover.md`; one new test file next to the existing cover tests (`crates/cell-combat/src/cell/service/npc_ai/detector_tests/cover.rs` is the pattern) plus its `mod` line; name both in the report.
- Do: first read `docs/analysis/npc-combat-v1-2/worknotes/sync-hiccup-packets-2026-11-29.md` § 3: its H3 (the 2 s AI cadence) and NY-53n own the general AI tick cadence. The worknote points there for that and measures only cover-specific timing. If NY-53n has merged, read its report rather than re-measuring. Read `fight_cover.rs` and `chase/cover_slot.rs`. Pin: delay from a cover trigger to the first move, how often cover is re-evaluated, and whether a cover move delays or drops a 559 launch for template 24.
- Output: a concrete defect with file and line, or "no defect; the lag is the AI cadence (CURRENT CIMMERIA IMPLEMENTATION)". No tactical redesign (handoff § 6.1). Lane: Q2 on `cimmeria-cell-combat`. TEST ONLY.

### Gate NY-54k and reserved fix packets

**NY-54k Gate (architect).** After H1 and H2 merge and L3 runs: read the findings and the L3 rows, then cut only the fixes they support, each Haiku-sized. Reserved ids and their conditions:

| Id | Fix | Cut only if | Seeds |
|---|---|---|---|
| NY-54l | Per-template chase stop distance (replaces NR-41d, § 5 R2) | NY-54d and NY-54e confirm H1 | `npc_melee_reach` rows |
| NY-54m | Target-frame delivery fix | NY-54a and NY-54b show a server-side gap | per finding |
| NY-54n | Titan beam aim (and Heart, if server-only) | NY-54g finds a server-only path | 1615-1619 / 3125-3129 |
| NY-54o | Twilla second-half rows | NY-54f finds a server-only path | same block |
| NY-54p | Creature one-shot NVP fix (shared, every creature tree) | NY-54c names a variant and H-SD-AB shows the bite | same block |

NY-54l contract sketch (final at the gate): one body extent `h` per template (NY-54d forward extent, metres); `stop = COMBINED_RADII + h` and `reach = NPC_MELEE_RANGE + h`, so a template without a row keeps 1.0 m and 3.0 m exactly. The logic lives in `melee_reach.rs` or a new file, never `fight.rs`. Test: a 71 row moves the stop point out by `h`; a humanoid stays at 1.0 m.

## 5. Architect rulings (no owner call needed)

- **R1. Spacing is not balancing.** Stop distance and reach derived from original body extents (NY-54l) change where a creature stands, not damage, HP, cooldowns or difficulty. With no row, humanoid distances are unchanged, as handoff § 11 asks. Same reasoning as the nr-41b ruling ("reach rows are spacing, not damage").
- **R2. Hold NR-41d.** Status Ready → BlockedDependency (NY-54d, NY-54e); do not dispatch it. H2 shows its input metric cannot explain the Carnosaur report. NY-54l supersedes it at the gate; the `nr-41d` worktree (no commits) can be retired by `ops`. Row 79 (7.2 m) stays.
- **R3. D-NY13 stands** (owner, 2026-11-28: band plus creature-specific reach). Lomiada's "still open" is answered by recording live behaviour (row T-RE), not by a new decision. If T-RE shows the player must enter the model, NY-54l covers it.
- **R4. ScavDog and Twilla yaw are not regressions** (H4). NY-53d-a/b stay gated on L3-R.
- **R5. Titan 7.3 needs no new telemetry** (H6). L3-T rows T-PH and T-TK grade it.
- **R6. No new sync packet here.** The sync file owns every sync row; NX-32e and NX-32f stay as the v1-1 ledger lists them unless that file claims them.

## 6. Owner decisions (BlockedDecision; listed, not asked)

| Id | Question | Lomiada's position | Default if undecided | Blocks |
|---|---|---|---|---|
| **D-NY18** | Commission a signed client patch that gives `BS_MOB_StraegisTitan` an `AnimationTreeName` and `BodyStances`, using only the shipped `StraegisTitan_Anim` and AnimTree (G3, D-NY9)? Fold in the beam and Heart if NY-54g finds them client-only | Restore the pipeline with existing assets; absence on screen is not absence of assets | Known limitation; the Titan ships in PR 2 without animation | Titan animation, hit and death rows (7.1) |
| **D-NY19** | Commission a client-side Horden animation reconstruction later (new authored assets, RECONSTRUCTED)? | Record the requirements; keep it tracked incomplete | Tracked incomplete; NY-54i records the requirements | nothing in PR 2 |
| NR-34r Q2 (open) | Beacon Pulse placeholder damage | not stated | as open in the v2 ledger | Beacon damage rows |

## 7. Waves A-E mapped to packets

| Handoff wave | Item | Packets | State |
|---|---|---|---|
| A | sync and event lifecycle | sync file; L3-S | sync architect |
| A | selection UI and stat delivery | NY-54a, NY-54b → NY-54m; L3-X4 | Ready (H1) |
| A | hit and death dispatch | NY-53h, NY-53l, NY-53m (Ready); NY-54c, NY-54f (Ready, H1); NY-53i-c (lab); NY-53i-d | mixed |
| A | movement and collision | NY-54d, NY-54e → NY-54l (Ready, H1); NY-53d-a/b (L3-R) | mixed |
| B | NID and Jaffa sync | sync file; L3-S | sync architect |
| B | Jaffa projectile | NY-53a (Integrated); L3-H H-J-MZ | lab |
| B | PRU hit and attack | NY-53a, NR-41b (Integrated); NY-53h; L3-H | Ready + lab |
| B | ScavDog animation | NY-54c → L3-H H-SD-AB → NY-54p | Ready (H1), then lab |
| B | Z12 regressions | none confirmed (H4); NID cover NY-54j | Ready (H2) |
| C | Titan animation | D-NY18 | owner |
| C | VFX and combat text | NY-54g → NY-54n; NX-32b (Integrated) + L3-T A/B; NX-32f conditional | Ready (H2) + lab |
| C | targeting UI and reach | NY-54a, NY-54b; NX-32c (Integrated); L3-T T-RE | Ready + lab |
| C | phase and tasker | L3-T T-PH, T-TK | lab |
| C | death, loot, respawn, reset | death: D-NY18; loot and respawn: SKIP; reset: T-TK | owner + lab |
| C | sound | NY-54h | Ready (H2) |
| D | V2 ability assignments | NR-31..38 (Integrated) | lab (L3-B, L3-Z) |
| D | per-creature bindings | NR-27a/b (Integrated); NY-53l | lab + Ready |
| D | Twilla lifecycle | NY-54f → NY-54o; L3-Z Z-TW | Ready (H1) + lab |
| D | drone fixture | NR-41a (Integrated); L3-Z 14364 | lab |
| D | remaining hit and death | NY-53l; NY-53i-c, NY-53i-d | Ready + lab |
| D | Fighter and Beacon | NR-31, NR-37, NR-41c (Integrated); NR-34r Q2 | lab + owner |
| E | repeat UAT; remaining regressions | NY-53b (L3 with § 3); NR-40; NY-52 (Lomiada) | lab |
| E | external asset blockers | NY-54h, NY-54i; D-NY18, D-NY19 | Ready + owner |
| E | ledgers, review, CI, build, checklist | NY-54k gate; NY-60 with NX-40, NR-50; NY-61 with NX-41, NR-51 | BlockedDependency |

## 8. Ready now and lab-gated

- **Ready now (no lab, no owner):** H1 (NY-54a-f) and H2 (NY-54g-j), ten packets in two waves; NY-53h, NY-53l, NY-53m (existing R3); NX-32e (v1-1).
- **Lab-gated (ask first, D-NY11):** NY-53b (L3 plus § 3), NY-53i-c, NY-53d-a/b (L3-R), NY-53i-d (C5), NX-30/31, NR-40; the fixes NY-54l-p wait on their findings and some on L3.
- **Lomiada-gated:** NY-52 (audio and sync sign-off, after the fixes).
- **Owner-gated:** D-NY18, D-NY19, NR-34r Q2.
- **Held:** NR-41d (R2).

## 9. For the ledger owner

Add rows NY-54a-j (Ready, waves H1/H2), NY-54k (gate, BlockedDependency), NY-54l-p (reserved, BlockedDependency); set NR-41d to BlockedDependency (R2); add D-NY18 and D-NY19 as BlockedDecision; add the § 3 rows to NY-53b's scope.
