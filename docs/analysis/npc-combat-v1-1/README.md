# NPC combat V1.1: Horden and Straegis Titan

Type: campaign ledger. Audience: the orchestrator, packet agents and the campaign owner. Last updated: 2026-11-29 (PR 2 head `7f528e53d`; NX-32a, 32d, 32b and 32c integrated; D-NX13 amends D-NX4; NX-40 review pass 1 filed). PR 1 of 2 is #2098 (SandboxServers/Cimmeria, merged); PR 2 (`npc-combat-all/pr2-integration`) carries the remainder listed here. Nothing here is verified live: the lab run was SKIPPED for PR 2 by owner decision (follow-up PR after L3).
Companions: [work-packets.md](work-packets.md) (rules, contract, waves 0-1), [kit-spec.md](kit-spec.md) (the NX-10 Titan kit), [work-packets-w2-w5.md](work-packets-w2-w5.md) (waves 2-5), [RESUME.md](RESUME.md).
Follows: [npc-combat-reference](../npc-combat-reference/README.md) (V1). Sibling: [npc-combat-v2](../npc-combat-v2/README.md).

## Purpose

Restore two creatures from asset research to live Debug Area validation, reusing the V1 combat infrastructure. Horden is template 72 (`MOB_Horden.upk`). The Straegis Titan is template 79 (`MOB_StraegisTitan.upk` plus `Straegis-VFX.upk`).

The campaign:

- never substitutes a generic attack or an unrelated animation to make a creature look functional;
- labels every row with one of the six V1 evidence classes;
- records genuine external blockers as gates instead of inventing original behaviour;
- stays independent of the CellBlock-to-Tollana audit;
- keeps every validated V1 behaviour (D-NC1 to D-NC13) unchanged.

Packet prefix `NX`, worktrees `nx-<id>`, branch prefix `npc-combat-v1-1/`, decisions `D-NX<n>`.

## Evidence classes

These are the six V1 classes, unchanged ([V1 README § Evidence classifications](../npc-combat-reference/README.md)): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

- A seed row alone is never ORIGINAL.
- An export read from a client package is ORIGINAL CLIENT VERIFIED for the asset's existence and content only. Pairing that asset with an ability is at best STRONGLY INFERRED.

## Findings (architect research, 2026-11-27)

| # | Finding | Class | Source | Settles / acts |
|---|---|---|---|---|
| F1 | There is effectively **one client build** locally. The three local trees (`..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`, the `Client\game` copy and the editor download) hold byte-identical `MOB_Horden.upk` (530,673 B) and `MOB_StraegisTitan.upk` (4,283,273 B), with the same SHA-256. The QA and editor trees also hold `Straegis.upk` (13.6 MB), the 2008 "super build" StrAegis extra. The external SGW_FINAL bundles are indexes only (agent memory `project_final_re_bundles`). | ORIGINAL CLIENT VERIFIED (file hashes) | local trees, hashed by the architect | NX-06 |
| F2 | `MOB_Horden.upk` (engine 3004, licensee 8, uncompressed) has **10 exports**: BodyComponent `MOB_Horden00`, BodySet `BS_MOB_Horden`, MIC `Tol-Horden00_MI`, SkeletalMesh `MOB_Horden`, 4 textures (`Tol-Horden00_D/N/S/TM`) and 2 redirectors. It has **no AnimSet, AnimTree, AnimSequence or PhysicsAsset**, its imports are Core and Engine classes only, and the seed gives the mesh no sockets. The bone names (`b_Bubble*`, `b_Squish*`, `b_Mouth*`, `b_arm*`) describe a blob creature. No other cooked package contains the string "Horden". | ORIGINAL CLIENT VERIFIED | `tools/upk_parser.py` export and name tables; byte search over the QA CookedPC | gate G1; D-NX1, D-NX2 |
| F3 | Neither creature has an audio bank. `Content\audio\mobs` holds only `mob_caDroneFlyer` and `mob_scav`. | ORIGINAL CLIENT VERIFIED | QA tree listing | gate G2 |
| F4 | Horden has no ability, effect, sequence, `name_id` or mission text in the seeds or in any cooked pak (the cooked abilities, effects, Kismet, missions and items paks were searched; zero hits). Its original attack is therefore UNRESOLVED, with no evidence to recover. | EARLIEST LEGACY DATA (absence) | `entity_templates.sql:120`; cooked pak search | D-NX2 |
| F5 | `MOB_StraegisTitan.upk` has **46 exports**. AnimSet `StraegisTitan_Anim` holds **12 AnimSequences** (exports 17-28). The name table gives `CreateTasker`, `DentonateTasker_FINAL` (the asset spells it that way), `DIdle1`, `DMelee_FINAL`, `DRAttack_FINAL`, `DRunF`, `DTransition`, `sHit`, `sIdle1`, `sRunF` and `sWalkF`; the twelfth is `Death` (329 frames, 10.97 s; NX-04). The package also has an AnimTree `MOB_StraegisTitan_Animtree` (BlendBySpeed, BlendList and three AnimNodeSequence nodes named Idle, Walking and Running), the PhysicsAsset `Mesh_StraegisTitan_Physics`, SkeletalMesh `Mesh_StraegisTitan` with one socket, the BodySet `BS_MOB_StraegisTitan` (2,547 B) and the BodyComponent `MOB_StraegisTitan00`. BodyParticles, BodySounds and KismetData appear in the name table. | ORIGINAL CLIENT VERIFIED | upk_parser dump | NX-04 |
| F6 | `Straegis-VFX.upk` (35,241 exports) holds exactly **17 `Str-Titan*` particle systems**: `Str-TitanBase`, `-TitanCrackingLegs`, `-TitanCreateTasker`, `-TitanDeath`, `-TitanDeathGround`, `-TitanDeathHead`, `-TitanDeathHeart`, `-TitanDeathLegs`, `-TitanDetonateTasker`, `-TitanHeart`, `-TitanHeartD`, `-TitanHit`, `-TitanIdle`, `-TitanIdleD`, `-TitanMelee`, `-TitanRangedAttack` and `-TitanTransition`. "CreateTasker" appears only in the Titan package and in this one; "StraegisTitan" also appears in `GLB_Components.upk`. | ORIGINAL CLIENT VERIFIED | upk_parser dump; byte search | NX-05 |
| F7 | **No seed and no cooked pak links a Titan animation or a `Str-Titan*` system to anything.** No ability names the Titan, and the cooked abilities, effects and Kismet paks contain no "Titan". The Titan appears in cooked data only as interaction topics (dialog sets 167 and 231), as mission steps ("Recover a Titan Theme crystal", missions 97 and 265, `A04_Anm_D_20KillATitan` "A Different Drummer") and as item 2041 "Theme crystal from a Straegis Titan". The tasker's only traces are text strings 8091 "Straegis Tasker" and 8126/8127 (empty); no tasker mesh or template exists (NX-05). The Titan was a designed boss encounter whose combat data never reached this build's cooked catalogue, so **any Titan ability kit is RECONSTRUCTED**. | EARLIEST LEGACY DATA (cooked absence); ORIGINAL CLIENT VERIFIED (topics, steps, item) | cooked pak search; `name_id` 7135 `DN_Mb_Straegis_Titan_Boss_Anima_40-42` | D-NX3; gate G4 |
| F8 | The server side of "motionless": template 79 has `ability_set_id` NULL, so under `RequireWeaponEvidence` (D-NC1) it resolves `Unresolved`, holds fire and logs `combat_profile_unresolved`. Its spawns are gallery 13306 (Z7, neutral, "idles, warns"), lineup 1570 (spawn 14030) and nothing else. `body_sets.eye_height` is 35.15 (the mesh top minus 0.12 m; NX-04) and Horden's is 1.68; the server uses it only for line of sight (NX-09). The Titan renders at native size (envelope 37.0 × 30.2 × 35.3 m), so it clips the gallery walls (`docs/content/debug-area.md` about line 798) natively, not through a scale fault. Collision figures (NX-04): the render envelope is about 18.5 m half-width; the physics box is 8.3 × 6.2 × 20.9 m, half-widths about 4.2 × 3.1 m. Whether its **idle** also fails to animate (bind pose) is still UNRESOLVED; the NX-30 lab screenshot settles it. | CURRENT CIMMERIA IMPLEMENTATION; ORIGINAL CLIENT VERIFIED (envelope, physics box) | `entity_templates.sql:167`; V1 placeholder inventory; [straegis-titan-assets.md](../../reverse-engineering/findings/straegis-titan-assets.md) | NX-07, NX-09 |
| F9 | A presentation route that needs **no client patch** exists. A cooked `CookedDataKismetSeqEvent` entry pairs a generic KIS with NVPs: `_2822` uses `KIS-abilities_human.KIS-SA_Effect_Target` with `pfx1=Straegis-VFX.Str-AuraChemical`, `pfx1Socket=Heart`, `cAnimOneShot`/`sAnimOneShot=sEmitAura` and `useAnims=1`. The server sends only the sequence id (`NameValuePairs` count 0, `use_ability/sequence.rs:74`), and the client reads the NVPs from its own catalogue. `crates/resources/src/base/sequence_overrides.rs` adds catalogue entries at startup and resyncs clients (#840), but `SequenceOverride` has **no NVP field** today. NX-02 adds it. Whether `sAnimOneShot` can play a Titan `D*` sequence through its AnimTree (no slot node was seen) is UNRESOLVED; NX-07 settles it. | ORIGINAL CLIENT VERIFIED (`_2822`, `_2846`); CURRENT CIMMERIA IMPLEMENTATION (overrides) | `data/cache/CookedDataKismetSeqEvent.pak`; `sequence_overrides.rs:33-41,136-154` | NX-02, NX-07, NX-12b |
| F10 | The client's cooked abilities catalogue ends at id 3498, the same as the seed. A new Titan ability id (3500+) is unknown to the client, and the repo has no ability-override category (`crates/resources/src/base/` has dialog, item, mission, sequence, stargate and world-info overrides). Effect ids are server-side: NID's effect 5310 is past the cooked maximum of 5309 and works (NC-40). What the client shows for an NPC ability id it has never seen is UNRESOLVED. NX-08 read the `<Unknown Ability>` fallback; NX-32a (static) found the combat log does not reach it for an uncached id: the CombatQueue holds that line and every later one until the category-2 entry arrives (STRONGLY INFERRED; [combat-log-missing-ability.md](../../reverse-engineering/findings/combat-log-missing-ability.md)). NX-32b serves the entries; TEST ONLY / NOT TESTED LIVE until lab rows L3-T and L3-B. | ORIGINAL CLIENT VERIFIED (catalogue keys); UNRESOLVED (display) | cooked pak key scan | NX-08; D-NX4 |
| F11 | The Titan's sequence names split into an `s` set (`sIdle1`, `sWalkF`, `sRunF`, `sHit`) and a `D` set (`DIdle1`, `DRunF`, `DMelee_FINAL`, `DRAttack_FINAL`), joined by `DTransition`, with particle pairs `TitanIdle`/`TitanIdleD` and `TitanHeart`/`TitanHeartD`. **Both attacks exist only in the `D` set.** Two hypotheses remain: (a) `D` is the client's combat stance (selected by `BSF_InCombat`, `npc-attack-presentation.md`), which needs no server mechanic; (b) `D` is a damage phase, which needs a health-threshold mechanic. **Outcome after waves 0-1: still UNRESOLVED.** NX-07 found that a client stance only picks which AnimSet a BodyStance loads (`UpdateCombatStanceWeaponSet` FUN_00e7b4c0) and never renames sequences, so (a) holds only if a second AnimSet exists, and NX-04 found none (no BodyStances, no Combat stance; U8). (b) is unproven: the exe has no prefix or health-phase logic, but NX-05 reads the D-suffixed systems as damaged-state variants (STRONGLY INFERRED). That leans to (b). **The owner chose (b), a damage phase at 50% HP (D-NX6, RECONSTRUCTED).** | STRONGLY INFERRED (names); UNRESOLVED (meaning); RECONSTRUCTED (the phase) | F5; [creature-animation-path.md](../../reverse-engineering/findings/creature-animation-path.md); [straegis-titan-assets.md](../../reverse-engineering/findings/straegis-titan-assets.md) | D-NX6 |
| F12 | Free id blocks, checked 2026-11-27 against every seed and the cooked catalogue keys, are in [work-packets.md § C2](work-packets.md#c2-id-blocks-and-tags). | CURRENT CIMMERIA IMPLEMENTATION | id scan of `db/resources` and the cooked paks | NX-03 onward |

### Titan kit (RECONSTRUCTED; NX-10 confirmed it, the full spec is [kit-spec.md](kit-spec.md))

This is a pairing by matching names only, which is STRONGLY INFERRED at best. It is not an original kit. The table is the summary; [kit-spec.md](kit-spec.md) holds the ability, effect, event-set, phase and tasker rows the wave 2 packets build.

| Role | Titan AnimSequence (F5) | Titan particle system (F6) | Server ability |
|---|---|---|---|
| Idle, out of combat | `sIdle1` | `Str-TitanIdle`, `Str-TitanHeart`, `Str-TitanBase` | none (AnimTree, BodyParticles) |
| Move | `sWalkF`, `sRunF`; `DRunF` in combat | none | none (BlendBySpeed) |
| Enter the damage phase (50% HP, D-NX6) | `DTransition` | `Str-TitanTransition`, `Str-TitanCrackingLegs` | the phase mechanic (NX-14) |
| Combat idle | `DIdle1` | `Str-TitanIdleD`, `Str-TitanHeartD` | none |
| Melee | `DMelee_FINAL` | `Str-TitanMelee` | new, id 3500 |
| Ranged | `DRAttack_FINAL` | `Str-TitanRangedAttack` | new, id 3501 |
| Create tasker | `CreateTasker` | `Str-TitanCreateTasker` | new, id 3502, per D-NX5 |
| Detonate tasker | `DentonateTasker_FINAL` | `Str-TitanDetonateTasker` | new, id 3503, per D-NX5 |
| Hit reaction | `sHit` | `Str-TitanHit` | none (KismetData hit hook, NX-04) |
| Death | `Death` (NX-04) | `Str-TitanDeath`, `-DeathGround`, `-DeathHead`, `-DeathHeart`, `-DeathLegs` | death event set (NX-12a) |

## External gates

| Gate | What blocks | Why it is external | Effect on "done" |
|---|---|---|---|
| G1 | Horden animation, AnimTree and physics | Absent from every local build (F1, F2). Recovery needs another historical SGW client build that the project does not hold. Never rehost client files. | Horden can be no more than a static, correctly textured mesh unless D-NX1 changes this |
| G2 | Horden and Titan sound | Neither creature has an FMOD bank (F3). Adding one would be a client patch. | Every sound row is UNRESOLVED |
| G3 | Sound verification in the lab | The lab has no audio device (V1 W4 results) | Sound rows stay NOT VERIFIED even where a bank exists |
| G4 | An original Titan combat kit | Never cooked in this build (F7) | The Titan kit is RECONSTRUCTED at best, and is labelled so everywhere |
| G5 | Every research packet | The client tree is not in git; packets read the owner's local copy | A packet without the tree returns `blocked - no client tree` |

## Decisions

| ID | Decision | Status | Recommendation and reason |
|---|---|---|---|
| D-NX1 | Horden animation source | **Decided (owner, 2026-11-28)** | G1 stands: no recoverable Horden animation exists in any known build (NX-06, five builds). No AnimSet is authored in this campaign; Horden attacks with no animation (D-NX2). |
| D-NX2 | Horden combat | **Decided (owner, 2026-11-28)** | Horden gets a RECONSTRUCTED creature melee, **983 Bite** (the NC-34 shape: set 361, effect 1092 `MeleePhysicalDamage`, NVPs 488-489). It plays **invisibly** (no animation, G1). It is labelled RECONSTRUCTED in the seed comment, the registry and the docs. The owner chose this over hold-fire. NX-17 implements it. |
| D-NX3 | Titan kit source | **Decided (owner, 2026-11-28)** | New **Titan-only** ability rows 3500-3503, RECONSTRUCTED. Their presentation uses the Titan's own sequences and `Str-Titan*` systems (original assets; the pairing is STRONGLY INFERRED). Damage is RECONSTRUCTED for a level 40-42 boss (`name_id` 7135). Do not reuse the Straegis Fighter abilities 1156, 2847 or 1240: their event sets drive the Fighter pet's presentation (`sEmitAura`), which the Titan lacks, so repointing them would break the pet. |
| D-NX4 | Client display of a new ability id | **Decided (owner, 2026-11-28); amended by D-NX13 the same day** | Originally: accept "<Unknown Ability>" (NX-08, since superseded in part by NX-32a: see F10), no `ability_overrides` category, NX-18 not needed, and NX-19 lists the label as a known limitation. **D-NX13 replaces this for 3500-3503 and 3510**: the server serves their category-2 definitions (NX-32b). NX-18 stays unbuilt; NX-32b is the narrower replacement. |
| D-NX5 | The tasker mechanic | **Decided (owner, 2026-11-28)** | No minion (NX-05 found none). `CreateTasker` is a Titan cast that plays its animation and `Str-TitanCreateTasker` and marks a ground point; `DentonateTasker` detonates that point as a delayed area hit with `Str-TitanDetonateTasker`. RECONSTRUCTED. NX-15a and NX-15b implement it ([kit-spec.md § 6](kit-spec.md#6-tasker-mechanic-nx-15a-nx-15b)). |
| D-NX6 | The meaning of the `s`/`D` stance | **Decided (owner, 2026-11-28)** | (b) a damage phase: the Titan switches to its `D` kit at 50% health (RECONSTRUCTED). NX-14 implements it ([kit-spec.md § 5](kit-spec.md#5-phase-mechanic-nx-14)). |
| D-NX7 | How animation and VFX are verified in the lab | **Decided (owner, 2026-11-28)** | The Haiku lab driver takes `lab_screenshot` with `image: true` at fixed beats, and the owner watches one short session to sign off animation and VFX sync. Sound stays NOT VERIFIED (G3). |
| D-NX8 | Titan loot | **Decided (owner, 2026-11-28)** | New loot table 40 holding item 2041 "Titan Theme Crystal" (a RECONSTRUCTED link, from the item text), on the Debug Area Titan spawn 14320 only. World template 79 and mission A04 are unchanged. NX-13 implements it. |
| D-NX9 | Titan scale and placement | Decided (architect; amended 2026-11-28 per NX-04) | No scale change: 35.15 is `eye_height`, not a scale, and the Titan renders at native size (F8), so its 35 m clipping is native. Place the Titan in a new open-field Z13 pen, away from every wall, at least 120 m from every other spawn, respawner and ring station. |
| D-NX10 | Lab use | Decided (inherits D-NC7) | Approved in principle. Each run asks "may I use the lab now?" first and waits for a yes. |
| D-NX11 | World placement | Decided (architect) | No world spawns change. Template 79 spawns only in the Debug Area today (F8), and the gallery spawn 13306 must stay neutral (NX-13 test). |
| D-NX13 | Amend D-NX4: serve category-2 entries for 3500-3503 (and V2 3510)? | **Decided (owner, 2026-11-28): amend D-NX4** | The server serves category-2 (`CookedDataAbilities`) definitions for **3500, 3501, 3502, 3503 and 3510** (NX-32b). Server-only: no client patch and no new opcode; the #840 resync delivers them. **Still confirmed first:** NX-32b codes only after NX-32a's Ghidra trace holds the § 2 hypothesis (the combat log waits on or drops a line for a refused definition). If NX-32a refutes it, NX-32b returns `blocked` and the architect re-cuts it. Evidence: the L1 log shows the client requests key 3501 and the server refuses it, contradicting NX-08; Lomiada reports no useful Titan combat log. Detail: [../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md](../npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md) § 2, § 3 and § 5. |
| D-NX12 | Release shape | Decided (architect; amended 2026-11-28) | V1.1 and V2 ship as **one combined PR** from the integration branch `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`). Every remaining NX and NR packet branches from the integration head and `ops` merges it back with `merge-noff.ps1` after its review loop returns `ship`. This keeps a Titan set from landing without its presentation, and replaces the old `nx-w2` branch and the one-PR-per-packet rule. |

## Packets

Statuses: Ready / BlockedDependency / BlockedDecision / Writing / Review / Integrated / UATPending / Done.

**Integration model (2026-11-28).** Every packet from here on branches from the head of `npc-combat-v1-1/integration-nx-nr` (worktree `npc-combat-all`), never from `origin/main`, and `ops` merges it back there with `merge-noff.ps1` after its review loop returns `ship`. "Merged" in any Depends cell below means merged into the integration branch. NX-04 and NX-07 ended their loops on `fix` at pass 3 and were accepted by architect ruling ([worknotes/NX-04.md](worknotes/NX-04.md), [worknotes/NX-07.md](worknotes/NX-07.md)). From the R1 wave on, the integration branch is `npc-combat-all/pr2-integration` (worktree `npc-pr2`); everything above that line about `integration-nx-nr` is the PR 1 history.

**Reconciled 2026-11-29 against git** (PR 2 head `7f528e53d`, branch `npc-combat-all/pr2-integration`, worktree `npc-pr2`, not pushed). PR 1 (#2098, `066e4b913`) is merged. Waves 0-3 are integrated; the sha in each row is the `merge-noff` commit. Wave reviews: wave 0 `ship` (`wave0-review-1`); wave 2 `ship` at pass 2 (`wave2-review-2`, fixes `b023e1a19`; it covered NX-17); wave 3 `ship` at pass 3 (NX-W3R). R1 (NX-32a, NX-32d) and R3 (NX-32b, NX-32c) are integrated. No wave 1 review report exists; NX-40 covers it. Next dispatch across all three campaigns: [../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md](../npc-combat-v1-2/worknotes/next-dispatch-2026-11-28.md).

| Packet | Title | Wave | Agent | Depends | Status |
|---|---|---|---|---|---|
| NX-01 | V1.1 evidence registry skeleton | 0 | packet-coder | none | Integrated `389537261` |
| NX-02 | `SequenceOverride` NVPs | 0 | packet-coder | none | Integrated `797ece077` |
| NX-03 | Debug Area Z13 creature range and test stubs | 0 | rust-gameserver-dev | none | Integrated `f14c59618` |
| NX-04 | Titan package assets | 1 | game-archaeology-specialist | G5 | Integrated `6c2b9aa7f` (architect ruling: accept) |
| NX-05 | Titan VFX, KIS and the tasker | 1 | game-archaeology-specialist | G5 | Integrated `ef065a264` |
| NX-06 | Horden cross-build search and reconstruction options | 1 | game-archaeology-specialist | G5 | Integrated `305d8d660` |
| NX-07 | Client creature animation path (Ghidra) | 1 | game-archaeology-specialist | none | Integrated `e01094569` (architect ruling: accept) |
| NX-07F | Docs: reconcile `animation-system.md` (+0x3D0 "3-char code") and `address-map.md` lines 944, 1030, 1063 to the three-byte stance model (R6, about 15k tokens) | 1F | packet-coder | U9 settled ([worknotes/NX-07.md](worknotes/NX-07.md)) | BlockedDependency (U9 is still open in `creature-animation-path.md`) |
| NX-08 | Client handling of unknown NPC ability ids (Ghidra) | 1 | game-archaeology-specialist | none | Integrated `b6dcda4e7` |
| NX-09 | Server runtime trace for templates 72 and 79 | 1 | npc-ai-spawn-advisor | none | Integrated `986fb53a4` |
| NX-10 | Titan kit spec (re-slice checkpoint) | gate | architect | NX-04..09 (in) | Done 2026-11-28 ([kit-spec.md](kit-spec.md)) |
| NX-12a | Titan event sets and sequences (seed) | 2 | packet-coder | NX-10 | Integrated `99d9737dc` |
| NX-11 | Titan abilities, effects and NVPs (seed) | 2 | packet-coder | NX-12a | Integrated `cda5b589e` |
| NX-12b | Titan sequence overrides | 2 | packet-coder | NX-02, NX-12a | Integrated `ee22fcd0e` |
| NX-13 | Titan set, template and loot 40 (D-NX8) | 2 | packet-coder | NX-11, NX-17, V2 NR-11 | Integrated `c7774802d` |
| NX-14 | Titan damage phase at 50% HP (D-NX6) | 2 | rust-gameserver-dev | NX-10 | Integrated `f23c25321` |
| NX-15a | Tasker rules: ground point and delayed area hit (D-NX5) | 2 | packet-coder | NX-14 | Integrated `9d3be9b05` |
| NX-15b | Tasker cast hook | 2 | rust-gameserver-dev | NX-15a | Integrated `720e56665` |
| NX-17 | Horden 983 Bite (RECONSTRUCTED, invisible) | 3 | packet-coder | D-NX1, D-NX2; NX-06; V2 NR-03 | Integrated `a81a45791` (reviewed in wave 2) |
| NX-16 | Titan reference tests and docs | 3 | packet-coder | wave 2, NX-17 | Integrated `c96b7a005` (wave 3 reviewed, ship at pass 3) |
| NX-18 | Ability overrides | — | — | — | Not needed (the generic category stays unbuilt; D-NX13's narrower category-2 additions are NX-32b) |
| NX-20 | V1 regression verify | 3 | packet-coder | wave 2 | Integrated `86b00107b` (wave 3 reviewed, ship at pass 3) |
| NX-19 | Lab prep and UAT checklist | 3 | packet-coder | NX-16, NX-17, NX-20 | Integrated `8dfb1904a` (wave 3 reviewed, ship at pass 3) |
| NX-W3R | Wave 3 review (NX-16, NX-19, NX-20) on `npc-combat-all` | 3 | packet-reviewer | wave 3 in | Done: ship at pass 3 (wave3-review-3.md; fixes 8a8bcc281, 98dc96e6f) |
| NX-30 | Lab: Titan (screenshots plus one owner watch session, D-NX7) | 4 | orchestrator with a lab-driver (lab-uat skill) | NX-19 (in), NX-W3R `ship`, ask first | UATPending: L1 gave server-log evidence only (local report `.claude/reports/npc-combat-all/l1-titan-server-evidence.md`, untracked); no screenshot and no owner watch yet. The Titan rows run as L3-T in lab L3 (V1.2 NY-53b), ask first (D-NX10). The lab run was SKIPPED for PR 2 by owner decision; it is a follow-up PR after L3. TEST ONLY / NOT TESTED LIVE |
| NX-31 | Lab: Horden (same session as NX-30) | 4 | orchestrator with a lab-driver | NX-17, NX-19 (in), ask first | UATPending: not run; the Horden rows run in lab L3 (ask first, D-NX10). The lab run was SKIPPED for PR 2 by owner decision; follow-up PR after L3. TEST ONLY / NOT TESTED LIVE |
| NX-32 | Lab fix packets (reserved, cut from NX-30/31 findings) | 4 | packet-coder | NX-30, NX-31 | BlockedDependency |
| NX-32a | Titan definition refusal and the combat-log path (RE) | R1 | game-archaeology-specialist | none | Integrated `9561101bb` |
| NX-32d | Titan skeletal animation path, collision radius, RotationRate (RE) | R1 | game-archaeology-specialist | none | Integrated `a0a83a592` |
| NX-32a-f1 | Apply NX-32a review-3 N1-N3 (spec in the NX-32a ruling) | R1 | packet-coder | none | Integrated `9561101bb` (applied in `87c3ce12c`) |
| NX-32e | Reconcile address-map Damage Pipeline rows; index the two NX-32a findings; memory note (NX-32a ruling) | R1 | game-archaeology-specialist | NX-32a merged | Ready (not in PR 2; the findings index rows landed in the PR 2 close-out) |
| NX-32b | Serve category-2 entries for 3500-3503 and 3510 | R3 | rust-gameserver-dev | NX-32a-f1 committed and NX-32a merged (gate met per the NX-32a ruling); D-NX13 (decided) | Integrated `068f2c7fb` (packet `1a22268e9`, review fixes `dd25ca870`; TEST ONLY until the A/B lab check) |
| NX-32f | Candidate: `serve_miss` answers an unknown category-2 key with `onCookedDataError` (a fallback, not a fix) | R3 | rust-gameserver-dev | NX-32b merged; L3-T shows the block in play | BlockedDependency (lab-gated, unrun: the L3 run was SKIPPED for PR 2 by owner decision; follow-up PR after L3) |
| NX-32c | Creature-specific melee reach, Titan first | R3 | packet-coder | V1.2 D-NY13 (decided); Titan reach from NX-04's physics box (architect, 2026-11-28) | Integrated `6d4507ff5` (packet `ff66ffa83`, review fixes `bdbac4697`) (TEST ONLY / NOT TESTED LIVE; reach 7.2 m STRONGLY INFERRED, lab check owed in L3-T) |
| NX-40 | Campaign review loop (with NR-50, NY-60) | 5 | packet-reviewer | R1-R3 integrated; the wave 4 lab rows stay owed (L3-T) and go into NX-41's UAT list | Review (pass 1: `.claude/reports/npc-combat-all/nx-40-campaign-review-1.md`; fix notes applied in the PR 2 close-out) |
| NX-41 | Close-out (with NR-51, NY-61) | 5 | documentation-writer | NX-40 | Done in PR 2 (status-doc lines and UAT rows added, all TEST ONLY / NOT TESTED LIVE; `regen.py` is run by ops after) |

No owner call is open in V1.1. **NX-32b brief additions (NX-32a ruling, 2026-11-28):** serve the five entries through the server's cooked catalogue (`apply_ability_additions`) so `serve_miss` finds 3501; write all twenty root attributes in the finding's order with `AbilityName` non-empty; model `EffectIds` and `Moniker` on `_1433`; report TEST ONLY until the A/B lab check ([../npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md](../npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md) § 5). **D-NY13** (V1.2 ledger, decided 2026-11-28): the Titan keeps its ranged band and gets a creature-specific melee reach (NX-32c). **D-NX13** (decided 2026-11-28) is NX-32b.

**Architect note (2026-11-28, NX-32c reach value).** NX-32c no longer waits for NX-32d. The Titan row is `reach_m` = 3.0 + 4.2 = **7.2**, where 4.2 m is the X half-width of the physics box `Mesh_StraegisTitan_Physics` (NX-04, ORIGINAL CLIENT VERIFIED for the number; its use as a melee reach is STRONGLY INFERRED). The server collision cylinder is UNRESOLVED (`straegis-titan-assets.md` § 4). NX-32d found no Titan-specific collision radius (NX-32d ruling), so row 79 stays 7.2 m and NR-41d does not touch it.

## ETA (remaining, estimate)

| Phase | Packets | Working sessions | Gated by | Basis |
|---|---|---|---|---|
| Waves 0-3, R1, R3 | 20 integrated, plus NX-32a, 32a-f1, 32b, 32c, 32d | done 2026-11-28 | — | evidence (git) |
| NX-W3R wave 3 review | done, ship at pass 3 | 0 | none | evidence (git) |
| Wave 4 lab (NX-30 + NX-31, one session) | 1 lab session | 0.5-1, plus the owner watch | a yes, the lab being free | estimate |
| NX-32 fixes | 0-3 packets | 0.5 | NX-30/31 FAIL rows | estimate |
| NX-07F | 1 packet | under 0.25 | U9 (a lab read or a decompile) | estimate |
| Wave 5 (NX-40, NX-41), run with NR-50/51 and NY-60/61 | 2 | shared with the combined close | every campaign's last wave | estimate |

## Cost-aware note

- The cost drivers are the six RE packets (domain agents on their defined models; the Ghidra work in NX-07 and NX-08 is the heaviest) and the lab sessions.
- Implementation runs on Haiku `packet-coder` at about 40k working tokens per packet. Keep each session fresh: Haiku bills 5x above a 100k prompt.
- Reviews run on Sonnet `packet-reviewer`, about $0.68 a pass (campaign-metrics: $13.58 for 20). Fix rounds on Haiku are cents ($0.72 for 17 rounds).
- To save money: run NX-07 and NX-08 in one Ghidra session only if one agent is free and the other is not (they touch different call paths). NX-18 is skipped (D-NX4). Run NX-31 inside the NX-30 lab session (one lease, one login).
- Never escalate to Opus for code. Opus rules only (NX-10, and the review-loop rulings).

## Status docs

`docs/gap-analysis*`, `docs/project-status.md` and `docs/guides/unified-uat.md` change once, in NX-41. Per-packet progress lives in this folder.
