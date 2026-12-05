# NPC combat master: addendum 5 packets, part B (waves X3..X5, gated re-specs, lab)

> **Type:** work packets. **Part A** ([work-packets-add5a.md](work-packets-add5a.md)) holds the wave table, rules blocks D and R, the common rules and waves X1, X2. Every packet here carries those rules: paste block D (docs) or block R plus D1, D2, D4, D8, D9, D10 (code), and the common list, into each brief. Decisions: [addendum-5-disposition.md](addendum-5-disposition.md).

## Wave X3: bodies and seed truth (one PR per packet)

### NM-B15 Per-body dimension table (OD-4)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X3. Status: Ready. Depends: none.
- Branch `npc-combat-master/b15-body-dimensions`, worktree `nm-b15`. `<ID>` = `NM-B15`.
- Commit subject: `docs(npc): per-body dimension table (NM-B15)`.
- Test type: docs-only plus npc-roster unit tests. Docs row: Analysis (new `registry/body-dimensions.md`; npc-completion evidence links). Rules: block D.

**Contract excerpt (OD-4, § 2.2).** Seven separate quantities per body: visual dimensions, collision extents, effective melee reach, attack origin, navigation clearance, stop distance, NPC-to-NPC spacing. Where the original effective collision radius is not recoverable, use the original mesh physics extents and label `RECONSTRUCTED (physics extent)`. Never one value for all bodies. Bodies that look alike are separate rows (PRU 4/145, Drone 69/1396, Ancient Drone 81, BattleWalker 70).

**Steps.** For templates 76, 77, 78, 79, 80, 81, 70, 71, 72, 73, 74, 75, 4, 145, 69, 1396, 15, 24, 34, 210, 211 and one Unas body: read the body set and mesh (`registry/bindings-*.md`, dossiers), then offline on copies the mesh's physics asset (`RB_BodySetup` extents, collision cylinder of the pawn archetype), and the seed values Cimmeria uses today (`entity_templates.sql` bounding or radius columns, `npc_ai` reach constants). One row per body with the seven quantities, each with a value or `UNRESOLVED`, its label and source. Then a `## Server use` list mapping each quantity to the code constant it would replace (for NM-B04 and NM-B12); do not change code.

**Acceptance.** B15-1 all listed bodies, seven columns each. B15-2 every value labelled and sourced. B15-3 no shared value across look-alike bodies without stated evidence. B15-4 npc-completion links, unit tests green.

### NM-D40 Twilla two-component verification (D-NM35)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d40-twilla-components`, worktree `nm-d40`. `<ID>` = `NM-D40`.
- Commit subject: `docs(npc): Twilla Playback and TopPlayback components (NM-D40)`.
- Test type: docs-only. Docs row: Analysis (new `re/twilla-components.md`; `re/twilla-combat.md` link; npc-completion rows 80, 1561). Rules: block D.

**Goal.** D-NM35 keeps a rooted, provisional 360-degree attack built from original clips, sockets and the independently animated lower `Playback` and upper `TopPlayback` components. Verify the components and look for directional limits.

**Steps.** Offline on copies, read the Twilla pawn archetype: both skeletal mesh components, their AnimSets and AnimTree roots, which clips each plays for idle, aggro, attack, hit and death, the attack sockets and whether any attack clip is authored for a facing sector (named sector clips, aim offsets, a yaw limit). Cross-check `re/twilla-top-tree.md`, `re/twilla-upper-half.md`, `re/twilla-slot-links.md`. State for each finding whether NM-K07's planned edits change (an edit list delta, no patch work). The trunk never turns; record that no clip needs it to.

**Acceptance.** D40-1 both components and their clips named with labels. D40-2 directional-limit search with a C15 status. D40-3 K07 delta list. D40-4 npc-completion rows 80 and 1561 linked, unit tests green.

### NM-D41 Hover and flight per body (D-NM50)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d41-hover-bodies`, worktree `nm-d41`. `<ID>` = `NM-D41`.
- Commit subject: `docs(npc): hover and flight per body (NM-D41)`.
- Test type: docs-only. Docs row: Analysis (new `re/hover-bodies.md`; npc-completion rows). Rules: block D.

**Goal.** No universal hover offset. For Ancient Drone 81 (and 1566), BattleWalker 70 (and 1569), PRU 4/145, Malfunctioning Drone 69 and 1396, decide per body whether hover is baked into the animation (root bone height in idle, move and attack clips), comes from the mesh origin, or needs server vertical movement.

**Steps.** Offline: root-bone height track in each clip; mesh bounds and origin; pawn archetype collision height and `bCanFly` or physics mode; any spawn `z` offset in the seed. Note the attack clip name case (`MAttack1` in builds up to 60130, `mAttack1` from 62429 per Luna; verify against the client in use). Per body give the smallest mechanism (none, seed z, server altitude), with what each of turning, pursuit, attack, hit reaction, death, reset and respawn must show. This feeds NM-D42.

**Acceptance.** D41-1 one section per body, never merged. D41-2 each mechanism labelled. D41-3 the seven behaviours listed per body. D41-4 npc-completion links, unit tests green.

### NM-E24 Live-DB pins for the § 12.2 seed facts

- `Host: windows`. Agent: packet-coder. Wave: X3. Status: Ready. Depends: none.
- Branch `npc-combat-master/e24-seed-pins`, worktree `nm-e24`. `<ID>` = `NM-E24`.
- Commit subject: `test(npc): pin the addendum 5 seed facts (NM-E24)`.
- Test type: live-DB (`pwsh tools/build-lane/live-db-test.ps1 npc_seed_pins`). Docs row: none (test only). Rules: block R.

**Goal.** Pin, in one live-DB test file, the effective seed facts the owner's corrections rest on, so documentation drift is caught by a test instead of a reader.

**Files.** New `crates/cell-catalog/src/cell/spawner/tests/live_db_npc_seed_pins.rs` (model it on `live_db_debug_area_npcs.rs` in the same folder), its `mod` line in that folder's `mod.rs`.

**Steps.** One test per fact; read the values from the seed first and pin what the seed says, then compare with the claim below. If a claim disagrees with the seed, pin the seed value and list the disagreement in the report (never edit a seed here).

1. Template 69: faction 1, ability set 373 containing 1216; template 1396 exists and is a separate template; Debug Area spawn 14347 uses 69 and 14364 uses 1396.
2. Template 70: set 375 containing 1186 and 1216. Template 71: set 381 containing 983.
3. Templates 210 and 211: ability set 4 containing 584 and 710; both carry weapon `WP-Goauld.WP_Ribbon_Elec_1A`; 210 faction 1, 211 faction 10; spawn 14362 uses 211 with set 4; template 1397 exists.
4. Staff Jaffa: sequence 3154 has `pfxDart = VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` and is selected through EventSet 1644 for template 34 (find where 1380 and 1381 are defined; the seed's `entity_templates.sql` may not hold them, so pin where they are or record that they are absent).
5. Ability 559 → effect 5310 and ability 621's effect values, as the seed has them.
6. Lane: the live-DB command above, then fmt, clippy `-p cimmeria-cell-catalog`, the two lint checks.

**Acceptance.** E24-1 one passing assertion per fact. E24-2 every disagreement with a claim listed. E24-3 lint checks green. Revert proof: change one pinned value in the test and show it fails (record in the commit body).

### NM-E23 Documentation corrections from § 12.2

- `Host: windows`. Agent: packet-coder. Wave: X3. Status: BlockedDependency (NM-E24 merged). Depends: NM-E24.
- Branch `npc-combat-master/e23-doc-corrections`, worktree `nm-e23`. `<ID>` = `NM-E23`.
- Commit subject: `docs(npc): correct seed claims in docs to the pinned values (NM-E23)`.
- Test type: docs-only. Docs row: Content (`docs/content/debug-area.md`), Analysis. Rules: block D, plus: edit a seed comment only if NM-E24's report names it stale; never a seed value.

**Steps.**

1. `docs/content/debug-area.md`: the spawn 14362 / template 211 entry says set 5; correct it to the value E24 pinned (set 4). Keep the binding text otherwise.
2. `git grep -n -i "no ability set\|ability set NULL\|set 5" -- docs` and correct every claim about 69, 70, 71, 210 or 211 that contradicts E24's pins; never substitute 592.
3. The Debug Area roster comment that calls template 1397 free (find it with `git grep -n 1397 -- db/resources crates`): correct the comment text to say it is the hostile level-1 fixture, if E24 confirms.
4. List each change with the E24 test that backs it.

**Acceptance.** E23-1 the set 5 claim is gone. E23-2 each edit cites an E24 test. E23-3 no seed value changed.

### NM-D43 Passive fixtures never fall back to an attack (D-NM41)

- `Host: windows`. Agent: rust-gameserver-dev. Wave: X3. Status: Ready. Depends: none.
- Branch `npc-combat-master/d43-passive-guard`, worktree `nm-d43`. `<ID>` = `NM-D43`.
- Commit subject: `test(npc): passive lineup fixtures cannot fall back to an attack (NM-D43)`.
- Test type: unit, plus a live-DB pin if the passive marker is seed data. Docs row: Analysis (report). Rules: block R.

**Goal.** Horden (72 and its display variants) is a passive visual model; its data (set 361, Bite 983) is kept. NULL or a kept ability set is not proof of safety: `choose_npc_ability` has a fallback arm (`npc_ai/ability_select.rs` lines ~112..150). Prove a passive lineup fixture never attacks, and report hostile templates with no ability set that would hit the fallback (Luna names the Unas templates).

**Steps.**

1. Find how a lineup fixture is passive today (the Debug Area spawn registry `docs/analysis/npc-combat-master/debug-area/spawn-registry.md`, spawn rows, faction, `ai_state`, an aggression or interaction flag). If passiveness is not represented server-side, return `blocked` with the finding (owner question: how a passive fixture is marked).
2. Unit test: a fixture marked passive, attacked by a player, with ability set 361 present, never selects an ability and never enters Fighting. Revert proof: remove the guard the test relies on (or, if the guard is only data, a live-DB pin that the Horden display spawns carry the passive marker).
3. Report (no code change): every template with a hostile faction and no ability set (`entity_templates.sql`), with its spawns, as an E22 input.
4. Lane: the owning crate, the two lint checks.

**Acceptance.** D43-1 the passive mechanism named. D43-2 test with revert proof. D43-3 the no-ability-set hostile list.

## Wave X4: research and proposals (one PR per packet)

### NM-H07 Validate the combat-music change and research escalation (D-NM44)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/h07-music`, worktree `nm-h07`. `<ID>` = `NM-H07`. Subject `docs(npc): combat music validation and escalation (NM-H07)`. Docs-only, block D. Output `re/combat-music.md`.

**Steps.** (1) Read #2182 (`gh pr view 2182`) and the code it changed; state what it sends, when, and its default. If it is not default off, report it as a finding for the orchestrator (do not change code). (2) Offline: the client music system (FMOD event names, parameters, transitions, escalation or intensity states, the map or zone requirements), original SGW music only. (3) A technical validation plan for a later lab row (NM-V13 or its own row): what to hear, what to log. **Acceptance.** H07-1 default state stated with source. H07-2 escalation states labelled. H07-3 no external music proposed.

### NM-H08 Speed-of-sound unit resolution and measurement plan (D-NM49a)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/h08-sound-speed`, worktree `nm-h08`. `<ID>` = `NM-H08`. Subject `docs(npc): speed-of-sound units and measurement plan (NM-H08)`. Docs-only, block D. Output `re/sound-propagation.md`.

**Steps.** (1) Find where `345.708` lives (client config or FMOD init, Ghidra MCP) and how the runtime resolves its unit (metres vs Unreal units; FMOD distance factor). (2) Separate three effects: a factor-100 unit mismatch, ability timing (server event to animation), FMOD buffering. (3) Write the NM-V13 measurement plan: per observer at three distances, timestamps for server event, client receipt, animation onset, muzzle onset, audible shot, impact, audible impact; how each is captured; how a double delay would show. (4) Planetary differences: record any per-map value. **Acceptance.** H08-1 the unit resolution labelled, or UNRESOLVED with the missing step. H08-2 the plan names every timestamp and its capture. H08-3 no change proposed without proof.

### NM-H09 SMG impact candidates and listening sheet (D-NM49b)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/h09-smg-impact`, worktree `nm-h09`. `<ID>` = `NM-H09`. Subject `docs(npc): SMG impact sound candidates (NM-H09)`. Docs-only, block D. Output `re/smg-impact-candidates.md`.

**Steps.** (1) List the original SGW impact sounds offline (FEV events, FSB banks) that could be the SMG impact for NID guards 15/24: name, bank, duration, how the client references it. (2) Exclude unrelated weapons, explosions and melee. (3) A listening sheet: for each candidate, what to compare against (the SMG shot, other bullet impacts), with blank result columns for the human listener. A filename is not evidence: every candidate is `UNRESOLVED` until listened to. **Acceptance.** H09-1 candidates with sources. H09-2 the sheet. H09-3 no audio in git.

### NM-H10 Stealth and perception evidence preserved (§ 9)

- `Host: windows`. Agent: packet-coder. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/h10-stealth`, worktree `nm-h10`. `<ID>` = `NM-H10`. Subject `docs(npc): stealth and perception evidence register (NM-H10)`. Docs-only, block D. Output: rows appended to `registry/historical-evidence.md` (C18) and a short `re/stealth-perception-register.md`.

**Steps.** Register, with C18 class and source, each of: `stealthRating`, `stealthMovement`, `revealRating`, `disguiseRating`, `disguiseDetection`, perception, the Commando abilities that touch them, hearing and noise, NPC investigation or alert states, and the cited Y-C002 image (image is in the received package and is never committed: register by id only). Record that orange is Suspicious, not a stealth warning. No implementation and no player-stealth work. **Acceptance.** H10-1 every item registered. H10-2 no packet proposed.

### NM-H11a Register Luna's 2026-12-05 revisions under C18

- `Host: windows`. Agent: packet-coder. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/h11a-luna-intake`, worktree `nm-h11a`. `<ID>` = `NM-H11a`. Subject `docs(npc): register the 2026-12-05 research revisions (NM-H11a)`. Docs-only, block D.

**Steps.** From [intake-add5.md](intake-add5.md) § 2..4, append one C18 row per revision folder to `registry/historical-evidence.md` (folder name, date, sha256 of its zip or manifest as the intake records, layer, what it claims, the disposition from the § 12.1 vocabulary). No file from the revisions is copied into git; no script in them is run. **Acceptance.** H11a-1 one row per folder (23). H11a-2 every row carries a disposition.

### NM-H11b Register the Evidence Package (§ 5)

- `Host: windows`. Agent: packet-coder. Status: **BlockedEvidence** (the package arrived complete on 2026-12-05 and is registered by reference in intake-add5.md § 5 under NM-C16; unblock pending orchestrator). Remaining work: register its six members by name, size and sha256 in `registry/historical-evidence.md`; never commit an image or workbook. Then NM-E21b and NM-D44b may start.

### NM-D44 Ashrak appearance research, repository and client (OD-2)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X4. Status: Ready. Depends: none.
- Branch `npc-combat-master/d44-ashrak`, worktree `nm-d44`. `<ID>` = `NM-D44`. Subject `docs(npc): Ashrak appearance evidence (NM-D44)`. Docs-only, block D. Output `re/ashrak-appearance.md`; npc-completion rows 211, 1397.

**Steps.** Collect every original reference for template 211's appearance in the repo and the client tree (body set, mesh names, textures, cooked concept or UI images by name only, mission text). State what the current appearance is (CURRENT CIMMERIA IMPLEMENTATION) and that it stays. A similar concept is not proof. **NM-D44b** (BlockedEvidence: the workbooks and the Y-C010..012 images) compares against the owner's references when they arrive. **Acceptance.** D44-1 every reference labelled. D44-2 no appearance change proposed without ORIGINAL CLIENT VERIFIED evidence.

## Wave X5: roster and shared routes

### NM-E21 Reconcile the 312 vs 134 + 178 count (§ 7)

- `Host: windows`. Agent: packet-coder. Wave: X5. Status: Ready. Depends: none.
- Branch `npc-combat-master/e21-roster-312`, worktree `nm-e21`. `<ID>` = `NM-E21`. Subject `docs(npc): reconcile the 312-template roster (NM-E21)`. Docs-only plus npc-roster unit tests, block D. Output `registry/roster-312-reconciliation.md`.

**Steps.** Read the template lists at snapshot commits `21329df89`, `4b8dea9f2` and `5e834d2e` (`git show <sha>:db/resources/...`) and at origin/main. Put every template in exactly one category: present; added; removed or replaced; passive; lineup copy; pet or deployable; intentionally excluded; no dossier or packet. Do not force the totals to match; state any residue. Workbook columns (body sets, ordered components, weapons) wait for **NM-E21b** (BlockedEvidence). **Acceptance.** E21-1 category counts sum to the list size at each snapshot. E21-2 residue listed. E21-3 unit tests green.

### NM-E22a, NM-E22b, NM-E22c OD-8 per-template proposals (§ 8)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X5. Status: BlockedDependency (NM-E21). Branches `npc-combat-master/e22a-od8-jaffa-unas`, `.../e22b-od8-humanoid-goauld`, `.../e22c-od8-creatures-pets`; worktrees `nm-e22a`, `nm-e22b`, `nm-e22c`. Subject `docs(npc): OD-8 proposals, <group> (NM-E22<x>)`. Docs-only, block D.
- Scope: E22a Jaffa and Unas; E22b humanoid and Goa'uld; E22c creatures, mechanicals and pets. Together they cover the 20 templates OD-8 blocks (`registry/assignment-proposals*.md` list them).
- Each template gets the twelve § 8 fields: template id and identity; appearance; role; current ability set; proposed ability ids; evidence; weapon compatibility; animation compatibility; effect and sound compatibility; rationale; verification method; uncertainty. **Never** propose an attack for a passive NPC. Output updates the matching `registry/assignment-proposals-*.md` file with an `## OD-8 batch (2026-12-05)` section for the owner. **Acceptance.** E22-1 twelve fields per template. E22-2 no passive template given an attack. E22-3 npc-completion links, unit tests green.

### NM-A32 Shared Effect_Source, hit and interrupt route (§ 12.3 P0)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X5. Status: Ready. Depends: none.
- Branch `npc-combat-master/a32-effect-source`, worktree `nm-a32`. `<ID>` = `NM-A32`. Subject `docs(npc): shared Effect_Source and interrupt routes (NM-A32)`. Docs-only, block D. Output `re/effect-source-routes.md`.

**Steps.** For Luna's VFX-016..028 (intake § 3), verify offline and in Ghidra which client path plays Effect_Source effects, hit reactions and ActionFailed and ActionInterrupt (the emitter-2020 route), and which Cimmeria wire calls reach each today. Per path: evidence label, the NPCs it serves, and whether a server change could drive it with no client patch. **Acceptance.** A32-1 each VFX row verified, refuted or UNRESOLVED. A32-2 the server-reachable set listed.

### NM-D34-78a Straegis Fighter beam binding (D34 rolling cut)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: X5. Status: Rolling (Ready). Depends: none.
- Runs as a NM-D34 rolling batch ([work-packets-final.md](work-packets-final.md)), worktree `nm-d34-78a`, output appended to `npc/straegis-fighter-78.md`. Scope: Luna VFX-004..006 and 019: which beam keys and which sound provider the Fighter's attack uses, and the binding owner (sequence, weapon or ability). Labels per claim; no seed change.

## Wave X6: gated packets re-specified at their gates (rule 11 amendments)

Each is cut by the architect into a full spec when dispatched (dispatch rule 5). The amendment below is binding on that cut. **Cut 2026-12-05:** NM-T06, S03, D27 and O02 are specified in [work-packets-x6.md](work-packets-x6.md) (NM-T06a/b, S03a/b/c, D27a/b, O02; decisions D-NM55..D-NM63); NM-D28 is re-scoped there to the D-NM62 proposals.

| Packet | Status now | Amendment |
|---|---|---|
| NM-T06 | Ready (spec at gate) | Server first. Investigate the remote-pawn animation and facing path before any patch; NM-A25 is not proof. Tests cover idle turn, moving turn, combat facing, target switch, attack preparation, leash and return home, per body (use NM-B15 rows). A client patch only as an evidence-backed proposal. |
| NM-T07 | BlockedDependency (T06) | Unchanged; only if T06 shows a patch is necessary. |
| NM-S03 | Ready (spec at gate) | Each donor clip or sound row records donor NPC, source package, compatibility and rationale. No human sound on a creature. Fires once on the transition into aggro, never repeated; a test pins the once-only. |
| NM-O02 | Ready (spec at gate) | Design doc for first-hit ownership with `tappedEntity` and `tappedSquad`, threat, target, damage and ownership kept separate, and the encounter-exception mechanism (D-NM37). Its last section is the sub-decision batch (group change, quest credit, XP, owner death, range, disconnect, leash, expiry) for the owner. No code. |
| NM-O03 | BlockedDependency (O02, the sub-decision batch) | Implements only rules the original supports or the owner answered. |
| NM-O05 | BlockedDependency (O02) | Re-scoped: a UI and client-patch **proposal** for a separate ownership indicator. Keeps the five aggression colours; no sixth stock-Lua value; separates target frame, overhead name, meters, aggression, engagement, ownership and loot; does not cite `UnitFrames.lua` as the overhead nameplate. Validation plan uses two clients. Presented to the owner before any build. |
| NM-D27 | Ready (spec at gate) | Evidenced Beacon functions only: the QA4046 death hook (`Str-BeaconDeath` at `Bone_Heart`) and any relay or link function with ORIGINAL CLIENT VERIFIED evidence. No damage or telegraph from the beam. Extra attacks are a separate proposal. |
| NM-D28 | BlockedDependency (D27) | Unchanged. |
| NM-D25 | BlockedDependency (NM-V08) | Cut after the V00 results are on main; the ScavDog route is not established, so D25 specifies the work that does not depend on the route, and lists what waits for the V00 rerun. |
| NM-B04 | BlockedDependency (NM-B15) | Implements the B15 quantities per body; no universal radius. |
| NM-B12 | BlockedDependency (NM-B04) | Separation acceptance: no stacking in NPCs or the player; no oscillation over 30 s of a 4-NPC melee; no deadlock; attack interruption rate and pathfinding calls bounded and measured in the test; melee, ranged and cover positions kept. Label RECONSTRUCTED. |
| NM-D18 | BlockedDependency (NM-H08, H09) | Implements only a demonstrated unit fix and, after the listening choice, the reconstructed SMG impact (label RECONSTRUCTED). |
| NM-D42 | BlockedDependency (NM-D41) | New: implements the per-body hover mechanism D41 names, smallest first. |
| NM-D15 | BlockedDependency (NM-D44, D44b) | Reserved; no appearance change. |
| NM-E08 | BlockedDecision (OD-8 batch) | Unchanged until the owner answers the E22 batch per template. |

**Deferred cuts (D-NM45).** Group tactics implementation packets are cut per family after NM-B12 merges, each recovering the original mechanism first, starting with the Jaffa soldier family and the NID guards; animals, mechanicals, stationary and support bodies each get their own cut. None is startable now.

## Lab packets (BlockedDecision: the user's yes and a lease per run; C19 binds each results file)

Each runs as a lab-uat session by the orchestrator after the user's yes. Results go to `lab/<packet>-results.md` under C19 (`lab/lab-evidence-contract.md`, written by NM-Q05). No signing or publication follows from a result without the owner's call.

| Packet | Needs first | Rows |
|---|---|---|
| NM-V10 patch 019 follow-up | NM-Q05, NM-V09 | Clean stock client comparison; 019 isolated (no other patch); the beam end when the Beacon moves after death; continued observation; leave and return to the area; respawn; both observers; reset and despawn cleanup. The L5 walk framed; L7 6 s and 10 s for p2. |
| NM-V11 patch 020 clean isolation | NM-Q05, NM-V09 | Clean client, Titan isolated, no Beacon in frame; stock vs patched at idle; each of `Str-TitanHeart`, `Str-TitanBase`, `Str-TitanIdle`, `Str-TitanHeartD`, `Str-TitanIdleD` alone; original asset vs reconstructed socket per effect; overlap, corpse and origin checks. Gate rows L1, L2, L3, L6. |
| NM-V12 Titan follow-up | wave X2 merged, NM-Q05 | Resend gap at 4 s with three witnesses; no flicker, gap, popping, duplicate or accumulating particles over 60 s; effects held through the walk home until arrival; onset timing against NM-D39's window; respawn under the same id with no stale effect. |
| NM-V13 sound propagation | NM-H08 | The H08 plan: three observers, three distances, every timestamp. |
| NM-V00 rerun | NM-V08, NM-Q05, NM-V09 | V00-1, 2, 3, 4, 9, 10, 11, 12. |
| NM-V07 baseline, NM-V05, NM-V06 | as before | Unchanged. |
