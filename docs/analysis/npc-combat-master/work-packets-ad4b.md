# NPC combat master: addendum 4 packets, part 2 (waves H2 and H3)

> Part 1 (summary, priorities, rules blocks D and R, the common rules, waves H0 and H1): [work-packets-ad4a.md](work-packets-ad4a.md). Every packet here uses those rules; paste the named block verbatim into the brief. Part 3: [work-packets-ad4c.md](work-packets-ad4c.md). Disposition: [addendum-4-disposition.md](addendum-4-disposition.md).

Every packet in this file ships its own PR to `main` (`<int>` = `main`; first step `git merge --ff-only origin/main`). The wave review reads every packet of the wave that is ready at that time, before the first of them merges. Each packet writes its own new files only.

## Wave H2: state presentation, synchronization registries, tactics, ScavDog (P1, P2)

Merge order: NM-S01 before S02; A29 before A30; B14 and D24 any time.

### NM-S01 Original state transitions and aggro presentation (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H2. Status: Ready. Depends: none.
- Branch `npc-combat-master/s01-state-presentation`, worktree `nm-s01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/s01-state-presentation nm-s01`). `<wt>` = `nm-s01`, `<ID>` = `NM-S01`.
- Commit subject: `docs(re): original NPC state transitions and how aggro was shown (NM-S01)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/state-transitions-aggro.md`.
- Rules: Rules block D.

**Goal.** Her § 8: an NPC that becomes aggressive should show it the way the original did, once, visibly to every witness. Today the only signal is the in-combat stance: `crates/cell-combat/src/cell/service/npc_ai/combat_stance.rs` sets `BSF_InCombat` while Fighting, and the client's `onStateFieldUpdate` reaches `UpdateCombatStanceWeaponSet` 0x00e7b4c0 (CURRENT CIMMERIA IMPLEMENTATION). `aggro_acquired.rs` only writes a telemetry row.

**Steps.** In `re/state-transitions-aggro.md`, with evidence class and C15 status per row:

1. The state inventory: each state the original NPC had (from `SGWMob.def`: `AIState`, `CombatStance`, `stateHistory`, `stateLock`; from `deprecated/python/cell/SGWMob.py` and the AI modules it imports), with its numeric value.
2. For each transition (idle to alert or investigate, to entering combat, to in combat, to fleeing, to returning or leashing, to dead): what the original server sent (property, message, sequence) and what the client did with it (function address).
3. The client assets for an aggro reaction: AnimSet clip names containing `Alert`, `Notice`, `Aggro`, `Taunt`, `Roar`, `Draw` or `Equip`, per family, from the three trees (names, lengths); FMOD event names of the same kind (`re/sound-inventory.md` first); Kismet events or sequences named for aggro.
4. Whether the server or the client chose the reaction (server sequence id or client-side on a state change), and whether it could replay (per tick, per target change).
5. The current server's transitions for comparison (`idle_aggro.rs`, `investigate.rs`, `aggro_gates.rs`, `combat_stance.rs`, file:line).
6. A closing table, one row per family: original reaction found (name, source) or none.

**Acceptance.**

- S01-1: steps 1-5 each answered with evidence or UNRESOLVED with the searches made.
- S01-2: the closing table has one row per family of `registry/roster-owners.md`.

### NM-S02 Aggro presentation registry

- `Host: windows`. Agent: packet-coder. Wave: H2. Status: BlockedDependency (NM-S01 merged). Depends: NM-S01.
- Branch `npc-combat-master/s02-aggro-registry`, worktree `nm-s02` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/s02-aggro-registry nm-s02`). `<wt>` = `nm-s02`, `<ID>` = `NM-S02`.
- Commit subject: `docs(npc): aggro presentation registry per family (NM-S02)`.
- Test type: docs-only. Docs row: Analysis, new `registry/aggro-presentation.md`.
- Rules: Rules block D.

**Steps.**

1. One row per combat family of `registry/roster-owners.md`: family; entering-combat presentation (clip, sound, effect, bark, stance); source (`original asset`, `donor` (name), `none`); trigger (state change, first target, first damage); replicated how (property, sequence, message); evidence class; contract C17 stage reached (stage 1 or 2 only here).
2. A "must stay peaceful" table: every NPC class the server must never present as aggressive (vendors, trainers, quest givers, the NM-D05 peaceful guard), from the seed `interaction_type` and `aggression_override` columns, with file:line.
3. A "no evidence" table: families with source `none`; these go to D-NM39 at NM-S03's gate.

**Acceptance.**

- S02-1: every combat family has a row; every cell is filled or has its C15 status.
- S02-2: the peaceful and no-evidence tables exist.

### NM-A29 Per-ability execution model and timing source

- `Host: windows`. Agent: packet-coder. Wave: H2. Status: BlockedDependency (#2135 merged). Depends: NM-A15, A16, A17 on main.
- Branch `npc-combat-master/a29-ability-execution`, worktree `nm-a29` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a29-ability-execution nm-a29`). `<wt>` = `nm-a29`, `<ID>` = `NM-A29`.
- Commit subject: `docs(npc): execution model and timing source per NPC ability (NM-A29)`.
- Test type: docs-only. Docs row: Analysis, new `registry/ability-execution.md`.
- Rules: Rules block D.

**Goal.** Her § 9: every attack has its own execution model; the minimum scheduling interval of NM-A15 must not become everyone's timing.

**Steps.**

1. Scope: the abilities of the ability sets of the templates in `audit/*-lineup.md` (the Debug Area lineup), ascending ability id, at most 60 rows. List the rest by id at the end, as NM-A30's input.
2. One row per ability: id; name; her type (one of: melee contact, hitscan, projectile, beam, channelled, ground-targeted, area-of-effect, damage-over-time, delayed impact, scripted); the evidence for the type (sequence, Kismet, effect, `registry/ability-evidence.md` row); the timing source the merged A4 code uses (`cast_trace` row, sequence duration, or the minimum-interval floor; cite the A4 function and file:line); which of her 23 pipeline phases it has; evidence class.
3. A floor table: every ability whose schedule falls back to the floor, with the evidence that is missing.

**Acceptance.**

- A29-1: at most 60 rows, each with a type and a timing source.
- A29-2: the floor table exists; if more than a quarter of the rows use the floor, say so in the first paragraph (input to NM-A27 and a possible NM-G05 cut).
- A29-3: the remaining ids are listed for NM-A30.

### NM-A30 Remaining NPC abilities and scripts (rolling batches)

- `Host: windows`. Agent: packet-coder. Wave: H2. Status: BlockedDependency (NM-A29 merged). Depends: NM-A29, NM-A26b.
- Branch `npc-combat-master/a30-ability-execution-<n>`, worktree `nm-a30-<n>` (one per batch, `ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a30-ability-execution-<n> nm-a30-<n>`). `<wt>` = `nm-a30-<n>`, `<ID>` = `NM-A30-<n>`.
- Commit subject: `docs(npc): execution model for ability batch <n> (NM-A30-<n>)`.
- Test type: docs-only. Docs row: Analysis, new `registry/ability-execution-<n>.md`.
- Rules: Rules block D.

**Steps.** Take the next 60 ids from the list at the end of `registry/ability-execution.md` (or of the previous batch file), then any NPC ability in the seed ability sets that no batch has covered. Same columns and floor table as NM-A29. Read the NPC scripts NM-A26b listed as unread for these ids and record what each script does to timing. End the file with the ids left for batch `<n>+1`, or `none left`.

**Acceptance.** A30-1: the batch has at most 60 rows with a type and a timing source. A30-2: the file ends with the remaining ids or `none left`.

### NM-B14 Tactical roles and cover, per role (research continuation)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H2. Status: Ready. Depends: none.
- Branch `npc-combat-master/b14-tactical-roles`, worktree `nm-b14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/b14-tactical-roles nm-b14`). `<wt>` = `nm-b14`, `<ID>` = `NM-B14`.
- Commit subject: `docs(re): original tactical roles, cover and positioning per role (NM-B14)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/tactical-roles.md`.
- Rules: Rules block D.

**Goal.** Her § 4 and § 18: a soldier, a sniper, a melee brute and a creature should fight differently. The B track (B04, B07a, B07b, B11, B12, B13) covers spacing and hold distance; nobody has looked for the original role model.

**Steps.** In `re/tactical-roles.md`:

1. The original role data: `SGWMob.def` `minIdealRange`, `maxIdealRange`, `useCover`, `bCoverFromTarget`, `CombatStance`, the following properties; their seed columns today; the legacy Python that reads them (file:line).
2. Any role or archetype field in the client data (`entities.xml`, AI templates, `.ini` sections) and in `db/resources/` (column, values, counts).
3. Per role found: preferred range, cover use, flanking or retreat behaviour, group behaviour, with evidence.
4. What the current server does per role (`npc_ai/fight_cover.rs`, `ability_select.rs` tactical range, file:line).
5. A gap table: role, original behaviour, current behaviour, the B packet that covers it or `none`.

**Acceptance.** B14-1: steps 1-4 answered or UNRESOLVED with the searches made. B14-2: the gap table names a B packet or `none` for every role.

### NM-D24 ScavDog 76 dossier

- `Host: windows`. Agent: packet-coder. Wave: H2. Status: Ready. Depends: none.
- Branch `npc-combat-master/d24-scavdog-dossier`, worktree `nm-d24` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d24-scavdog-dossier nm-d24`). `<wt>` = `nm-d24`, `<ID>` = `NM-D24`.
- Commit subject: `docs(npc): ScavDog dossier, every known fact in one place (NM-D24)`.
- Test type: docs-only. Docs row: Analysis, new `npc/scavdog-76.md` (new folder).
- Rules: Rules block D.

**Goal.** Her § 12: ScavDog is the first complete NPC. Gather every fact the campaign has, so NM-D25 can list what remains. This packet researches nothing new.

**Steps.** One section per field of the per-NPC template (the field list is in [work-packets-ad4c.md § NM-M01](work-packets-ad4c.md#nm-m01-per-npc-audit-method-template-and-contract-c17-adoption) step 1: identity, role, appearance, equipment, animation inventory, abilities, sound, effects, stats, turning and locomotion, aggro presentation, issues), each row citing its source: NM-C01..C04, C13a, C13b, C14a, D02, D19, V00 (`work-packets-r3a.md`), `registry/bindings-organic.md`, `registry/ability-evidence.md`, `re/oneshot-route.md`, the seed rows (file:line) for its template, spawns and ability set. Then: the issue list (each issue: evidence, cause if known, fix packet, verification, status); and the ten contract C17 stage columns, filled only with stages reached.

**Acceptance.** D24-1: every field has rows with sources or `Not researched` naming the packet that will. D24-2: every observation of her 2.3 maps to an issue row.

## Wave H3: Beacon, Twilla, Drone, Jaffa, Horden, ownership evidence (P2, P4, P5)

Merge order: any. NM-D32 waits on #2137 (E2) because it reads the roster files that PR edits.

### NM-D26 Beacon: the intended encounter (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d26-beacon-intent`, worktree `nm-d26` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d26-beacon-intent nm-d26`). `<wt>` = `nm-d26`, `<ID>` = `NM-D26`.
- Commit subject: `docs(re): what the Straegis Beacon attack was meant to be (NM-D26)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/beacon-encounter.md`.
- Rules: Rules block D.

**Goal.** Observation 2.6, her § 13. `re/beacon-circles.md` (NM-A22): one particle system, `Straegis-VFX.Str-StraegisBeacon00`, is spawned on the player by sequence 2834 at each `Ability_End` of ability 3510; its emitters loop forever and pile up; the Beacon body owns no beam or circle. Patch 019 (EmitterLoops = 3) ends the loop but is not client-loaded or published. Nobody has established what the attack was meant to be.

**Steps.** In `re/beacon-encounter.md`:

1. Every client and legacy reference to the Beacon and ability 3510: names, descriptions and tooltips (string tables), the mission or area it belongs to, the ability's flags (ground-targeted, channelled, telegraph), Kismet graphs that name it, the emitter modules of `Str-StraegisBeacon00` (what each draws: beam, ring, ground decal), by name and module type only.
2. Whether the circles are a telegraph (a warning before damage) or a residue, from the module lifetimes, the spawn location (player position at cast) and any damage delay in the ability data.
3. Comparable attacks in the client (other `*Beacon*`, ring or telegraph systems) and how they end.
4. A closing statement: the most strongly evidenced design, its evidence class, and what is UNRESOLVED; the questions for D-NM40.

**Acceptance.** D26-1: steps 1-3 answered or UNRESOLVED with the searches made. D26-2: step 4 gives one design and the open questions.

### NM-D30 Twilla upper body and vines in combat (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d30-twilla-combat`, worktree `nm-d30` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d30-twilla-combat nm-d30`). `<wt>` = `nm-d30`, `<ID>` = `NM-D30`.
- Commit subject: `docs(re): how the Twilla Tree attacks without turning (NM-D30)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/twilla-combat.md`.
- Rules: Rules block D.

**Goal.** Her § 14: the Twilla is rooted; the upper part and vines may aim or swing. Inputs: `re/twilla-top-tree.md`, `re/twilla-upper-half.md` (NM-D21: `sMAttack1`, `sRAttack1..3` on `TopPlayback` #189), `re/twilla-slot-links.md`, NM-K07.

**Steps.** In `re/twilla-combat.md`:

1. Whether any node of the top or bottom AnimTree rotates part of the tree toward a target (aim offset, look-at, skel control), with node names and the property that drives it.
2. Which clips attack in which direction (front-only swing, all-round sweep, ranged lob), from clip names and any directional variants.
3. The attack arc the original allowed, if any evidence exists (ability range and angle data, the legacy Python).
4. Vines (template 1561 shares the body): separate actors, sockets or particle effects; how they attack.
5. A closing recommendation for D-NM35: attack in every direction (NM-D29's default) or a front arc, with the evidence class.

**Acceptance.** D30-1: steps 1-4 answered or UNRESOLVED with the searches made. D30-2: step 5 states one recommendation.

### NM-D31 Ancient Drone 81: hover, locomotion and turning (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d31-drone-hover`, worktree `nm-d31` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d31-drone-hover nm-d31`). `<wt>` = `nm-d31`, `<ID>` = `NM-D31`.
- Commit subject: `docs(re): Ancient Drone hover, movement and turning (NM-D31)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/ancient-drone.md`.
- Rules: Rules block D.

**Goal.** Observation 2.7, her § 15. NM-C02 and C10: the Drone has no attack, hit or death route without patch NM-K08; its hover, locomotion and turning were never researched.

**Steps.** In `re/ancient-drone.md`: (1) its AnimTree and AnimSet, all clip names and lengths (idle hover, bob, move, turn, attack, hit, death); (2) which nodes play them without a patch (base locomotion, idle) and which need K08; (3) procedural hover (skel controls, bob) and what drives it; (4) how it should turn (whole body, a head or turret part) and its RotationRate; (5) its weapon effects and sounds by name; (6) the rows NM-K08 and D17 must add to their acceptance, as a list for the orchestrator.

**Acceptance.** D31-1: steps 1-5 answered or UNRESOLVED with the searches made. D31-2: step 6 lists the amendment rows.

### NM-D32 Jaffa family dossier

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H3. Status: BlockedDependency (#2137 merged). Depends: E2 on main.
- Branch `npc-combat-master/d32-jaffa-family`, worktree `nm-d32` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d32-jaffa-family nm-d32`). `<wt>` = `nm-d32`, `<ID>` = `NM-D32`.
- Commit subject: `docs(npc): the Jaffa family, member by member, with each attack's evidence (NM-D32)`.
- Test type: docs-only (RE). Docs row: Analysis, new `npc/jaffa-family.md`.
- Rules: Rules block D.

**Goal.** Observation 2.5, her § 16: decide per Jaffa variant (staff Jaffa, Bull Jaffa, Praxis Guard, Lieutenant, any other in `audit/jaffa*.md`) what each attack is meant to show. A staff bolt only where the evidence supports it. Inputs: `re/staff-projectile.md` (NM-C08), `audit/jaffa.md`, `audit/jaffa-lineup.md`, `audit/jaffa-set390.md`, `audit/jaffa-passive-1.md`.

**Steps.** One section per variant: templates and spawns (seed file:line); body set and weapon; abilities with her attack type and the evidence; for each ranged attack, whether the client data has a projectile, a hitscan tracer, or a muzzle effect only (names); animation, sound and effect per attack; the NM-M01 template fields. Close with a table for NM-D10: ability, `bolt` / `no bolt` / UNRESOLVED, evidence class.

**Acceptance.** D32-1: every Jaffa variant of the four audit files has a section. D32-2: the closing table covers every Jaffa ranged ability.

### NM-D33 Horden: bounded multi-tree search

- `Host: windows`. Agent: packet-coder. Wave: H3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d33-horden-search`, worktree `nm-d33` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/d33-horden-search nm-d33`). `<wt>` = `nm-d33`, `<ID>` = `NM-D33`.
- Commit subject: `docs(npc): bounded search for the Horden's missing assets (NM-D33)`.
- Test type: docs-only. Docs row: Analysis, `docs/reverse-engineering/findings/horden-assets.md` new section "Bounded multi-tree search (NM-D33)" (append only).
- Rules: Rules block D. Rule 2 is widened to that one findings file.

**Goal.** Her § 17: before D-NM12's removal (NM-D14) the search must cover every tree. NM-D04 audited the Horden (spawns 14321 and 13310 use template 72, ability set 361, Bite 983; the separate copy is template 1558, spawn 14018).

**Steps.**

1. Search each tree for the Horden's package, AnimSet, AnimTree, sounds and effects by name: the QA build, the launcher install, the Editor-download tree (paths in NM-T02), and `git log --all` for any removed repo file naming it. Terms: `Horden`, the body set and package names from `horden-assets.md`.
2. One row per tree and term: path or command, result, size and SHA-256 of any found file (no bytes).
3. A disposition: `found` (name the files; D-NM41 asks whether to reconstruct), `partial` (what exists), or `not found` (D-NM12 stands; NM-D14 may proceed).
4. Add the search recipe to the findings section so NM-C15b reuses it for other incomplete enemies.

**Acceptance.** D33-1: every tree has rows for every term. D33-2: the disposition is stated with its evidence class.

### NM-O01 Original tagging, kill credit and loot (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: H3. Status: Ready. Depends: none.
- Branch `npc-combat-master/o01-tagging-evidence`, worktree `nm-o01` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/o01-tagging-evidence nm-o01`). `<wt>` = `nm-o01`, `<ID>` = `NM-O01`.
- Commit subject: `docs(re): original NPC tagging, kill credit and loot rights (NM-O01)`.
- Test type: none (RE, docs). Docs row: Analysis, new `re/encounter-ownership.md`.
- Rules: Rules block D.

**Goal.** Her § 10. `SGWMob.def` defines `tappedEntity`, `tappedSquad` and `tappedSquadMembers` with no Python implementation (`docs/gameplay/npc-ai.md` § Tapping System; ORIGINAL CLIENT VERIFIED that the properties exist). Today loot runs with no tap check.

**Steps.** In `re/encounter-ownership.md`:

1. Each tap property: type, flags (which clients receive it: `ALL_CLIENTS`, `OWN_CLIENT`, cell only), default.
2. Every client function that reads them (address, what it does): nameplate, target frame, loot window, combat log.
3. Every legacy server reference (Python, DB columns, `.def` methods that set them).
4. Squad: what `tappedSquad` keys on (the squad or group system in the `.def` files) and how a member list is kept.
5. Current Cimmeria: loot, XP and mission credit on NPC death (file:line), threat versus damage.
6. A list of the edge cases the original data answers and those it does not (input to NM-O02).

**Acceptance.** O01-1: steps 1-5 answered or UNRESOLVED with the searches made. O01-2: step 6 splits the edge cases into answered and open.
