# Group tactics and directional cover specification (NM-H04c)

> **Docs only. Nothing here is tested in the game. D-NM45 is not decided.** This spec cuts packets only for behaviour the evidence supports, and lists every reconstructed rule for the owner under [§ 6](#6-d-nm45-for-the-owner). The architect rewrites the J2 row in place once the owner rules (work-packets-final.md, wave J2, rule 11).

Inputs: [group-tactics.md](group-tactics.md) (NM-H04a), [directional-cover.md](directional-cover.md) (NM-H04b), [tactical-roles.md](tactical-roles.md) (NM-B14), contract C18 and the C2 labels in [work-packets-final.md](../work-packets-final.md#contract-c18-historical-evidence-classes), and the owner rulings already made (§ 2).

## Summary

- **Not wholly gated.** Five RE packets, one server packet and one test-and-label packet need no D-NM45 ruling (§ 4). Each has its evidence row.
- **Everything that moves one NPC because of another NPC is RECONSTRUCTED.** The original declares coordination hooks (`onGroupMateEnteredCombat`, `onGroupMateThreatTransfer`, `mobJoinGroup`, `POI`, `healRequests`) but no tree holds a body for any of them (H04a, "Independent or coordinated"). Those rules go to the owner (§ 6).
- **The only data-supported way two NPCs of one group take different positions is slot exclusivity**: inferred from the data shape, `SGWCoverSet` reservations let one mob hold a slot (H04a row 11). Today's server already enforces it and tests it (§ 5).
- **New finding.** The current cover scorer has a squad-affinity term that spreads NPCs apart by distance (`crates/cell-cover/src/cell/cover/scoring.rs:285-287`). The original GM cover-weight hooks have six named weights and no ally term, so this spread is RECONSTRUCTED, not original. H04a did not list it. It is item O-12 of § 6.
- **No snap-to-cover and no hit-resolution change** is cut anywhere in this spec. Cover damage stays as D-NA15/D-NA15a ruled.

## Conventions

- Every row carries a C18 class and a C2 label. Following B14's convention, no claim about the original game is labelled above STRONGLY INFERRED in this spec.
- **Provenance conflict, recorded and not resolved here.** H04a and H04b label `entities/defs/*.def`, `enumerations.xml` and `deprecated/python/` as EARLIEST LEGACY DATA. C18 grants that label only to "Original server data verified", meaning data proven to come from the original servers. B14 treats `deprecated/python/` as a later legacy emulator (C18 "Current Cimmeria implementation"). Neither packet proves the origin of the `.def` files. This spec therefore labels:
  - what a `.def` or enumeration *interface* says about the original: C18 Strongly inferred, C2 STRONGLY INFERRED;
  - a value or rule found only in `deprecated/python/`: C18 Current Cimmeria implementation, C2 CURRENT CIMMERIA IMPLEMENTATION (legacy emulator).
  Open item U-1 asks whoever owns the C18 contract to settle the label; the H04a and H04b files are not edited here.
- File:line references are from `582d6ebbc` (origin/main at the start of this packet).

## 1. Evidence ledger

| # | Evidence | Where | C18 class | C2 | C15 |
|---|---|---|---|---|---|
| L1 | Group hooks: `onGroupMateEnteredCombat(mailbox, mailbox)`, `onGroupMateThreatTransfer(mailbox, mailbox, INT32)`, `mobJoinGroup()`, `threatXferMultpr`, `mobGroup` | `entities/defs/SGWMob.def:566-577, 759`; H04a E1 | Strongly inferred | STRONGLY INFERRED (interface exists; no body, no value) | `not-found-by-search` for senders and values (H04a Searches) |
| L2 | `POI` "something I need to check out or tell other mobs about"; `onNoise`, `hearingRadius` | `SGWMob.def:31`; H04a row 12 | Strongly inferred | STRONGLY INFERRED (interface) | `not-found-by-search` for a body |
| L3 | `healRequests`, `addHealToThreatList` | `SGWMob.def:361, 612`; H04a row 2 | Strongly inferred | STRONGLY INFERRED (interface) | `not-found-by-search` |
| L4 | Cover-slot reservation: one holder per slot; reserving releases the caller's old slot | `entities/defs/SGWCoverSet.def:34, 42-44, 61-66`; H04a row 11 | Strongly inferred | STRONGLY INFERRED (auto-release is stated at 61-66; one holder per slot is inferred from the data shape, the .def states no collision rule) | no gap for exclusivity |
| L5 | `grenadeDetectorID` (CONTROLLER_ID) and `EMobMovementType` Avoid 6 | `SGWMob.def:416-420`; H04a row 7 | Strongly inferred | STRONGLY INFERRED (it existed); behaviour UNRESOLVED | `not-searched-exhaustively` in the client |
| L6 | `threatSystemEnabled` INT8 default 1, `threatenedMobsWhenDisabled` ARRAY of INT32 | `SGWMob.def:422-430` | Strongly inferred | STRONGLY INFERRED (interface); semantics UNRESOLVED | `not-found-by-search` for a reader |
| L7 | `intelligenceId` → `EMobIntel` Low/Med/High; client string `IsPrivateBehaviorSet` | `SGWMob.def:131`; H04a row 13 | Strongly inferred (def); Original executable behaviour statically verified (string name only) | STRONGLY INFERRED (cap) | `not-searched-exhaustively` |
| L8 | `ECASPosition` FRONT 0, FLANK 1, REAR 2, ABOVE 3, BELOW 4 | `entities/defs/enumerations.xml:458-466` | Strongly inferred | STRONGLY INFERRED | n/a |
| L9 | Client condition-feedback codes `PositionCheck*` ("Invalid facing direction") | `docs/gameplay/ability-system.md:242` | Strongly inferred (enumeration in enumerations.xml:1226-1230; the doc line restates it) | STRONGLY INFERRED | the client-side check itself not-searched-exhaustively; H04a E6 found no flank string in SGW.exe or SGWGame.u |
| L10 | Ability `positions` column, `"ECASPosition"[]`; 12 seed rows `{CAS_POSITION_FRONT}`, 1 row `{CAS_POSITION_REAR,CAS_POSITION_ABOVE}` | `db/resources/Abilities/Tables/abilities.sql:31`; `db/resources/Abilities/Seed/abilities.sql` | Current Cimmeria implementation (Giza seeds) | CURRENT CIMMERIA IMPLEMENTATION | complete for the seed file |
| L11 | Legacy facing test: `facingType` returns ABOVE/BELOW/FRONT/REAR/else FLANK with `CAS_FRONT_FACING = CAS_REAR_FACING = 0.78539816` rad, `CAS_ABOVE_TAN = 1.732`, `CAS_ENTITY_HEIGHT = 2.5`; ability rejected when `!(positions & (1 << facing))` | `deprecated/python/common/Constants.py:90-99`; `deprecated/python/cell/SGWSpawnableEntity.py:304, 324-352`; `deprecated/python/cell/AbilityManager.py:493-499, 567` | Current Cimmeria implementation (legacy emulator) | CURRENT CIMMERIA IMPLEMENTATION | n/a |
| L12 | No ability `positions` check in `crates/` | grep of `crates/cell-combat/src/cell/abilities/` for `facing`, `PositionCheck`, `position_check`: no validation hit | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | `absent-verified` for that folder |
| L13 | `INT_Attackable_In_{Poor,Normal,Good}_Cover` (bits 53-55) defined, never set | `crates/entity/src/interaction_flags.rs:90-94, 163-165, 213-220`; `docs/content/interaction-flags.md:123-135` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION | H04b G22 |
| L14 | Original GM cover weights: `ChangeCoverWeight` handler `0x00c87430` takes six floats (`aDistanceWeight`, `aDefCoverWeight`, `aOffCoverWeight`, `aMoveWeight`, `aCrossPathWeight`, `aCoverWeight`); `ChangeCoverStanceWeight` `0x00c87d00` the same six plus `aStanceName` | `docs/reverse-engineering/findings/cover-system.md` (assert strings from `SGWTextCommandManager.cpp`) | Original executable behaviour statically verified | STRONGLY INFERRED (cap); the six names are verified there, the weighted-sum formula is that doc's inference | no ally or squad weight among the six |
| L15 | Squad-affinity term: `squad_affinity_penalty_per_ally` default 0.2, `SQUAD_AFFINITY_RADIUS` 2.0, score `-= weight * allied_near`; "allies" are every other reservation holder, any faction | `crates/cell-cover/src/cell/cover/scoring.rs:21-26, 51-53, 66, 80, 139-142, 285-287`; `ai_integration.rs:401-407`; `docs/architecture/cover-system.md` § 8 | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION; as a rule about the original, RECONSTRUCTED (no L14 counterpart) | n/a |
| L16 | Same-room assist (faction, `assist_radius`, same room, player targets only, no chain) | `crates/cell-combat/src/cell/service/npc_ai/assist.rs:61, 69`; `combat/threat/aggro.rs:44, 295` | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION (owner-approved deviation D-NA04) | n/a |
| L17 | Cover damage reduction 10-60 % by node material; flank test 20° | `cover_roll.rs:27`, `cover_damage.rs:136`, `cover_hit.rs:99`, `scoring.rs:186`; H04b "Premise correction" | Current Cimmeria implementation | CURRENT CIMMERIA IMPLEMENTATION (owner-ruled D-NA15, D-NA15a); the 20° angle is not original (H04b G10) | n/a |
| L18 | `getUnitCoverHeight`, `getCoverAngles` natives; string at `0x01955658` | H04b G4 | Original executable behaviour statically verified (names) | STRONGLY INFERRED (cap); bodies UNRESOLVED | `not-searched-exhaustively` |
| L19 | Developer recollection of NPCs flanking the player | H04a E8 | Retrospective developer recollection | STRONGLY INFERRED at most; sets no rule | every tree searched, nothing confirms or refutes (H04a) |
| L20 | Role slots without named roles: `roleId`, `useCover`, `CombatStance`, `minIdealRange`/`maxIdealRange` (default 0-35), `changeCoverStanceWeight` | tactical-roles.md § 1, § 3 | Strongly inferred | STRONGLY INFERRED (slots); every value UNRESOLVED | B14 Searches |

## 2. Owner rulings this spec does not reopen

| Ruling | What it fixed | Where |
|---|---|---|
| D-NA04 | Same-room assist, a marked deviation (legacy had none) | `docs/analysis/npc-ai-restoration/README.md` |
| D-NA10 | No server-to-client movement-type message | same |
| D-NA15, D-NA15a | Cover = per-node damage reduction 10-60 % by material; the AI flank test is 20° | same |
| D-NY3 | An NPC holds its ranged band while its ranged ability cools | `docs/analysis/npc-combat-v1-2/README.md` |

Where a § 6 option would change one of these, the option names the ruling it would replace.

## 3. Classification

Five classes. Rows from H04a are `A1`-`A14`, from H04b `G1`-`G31`, from B14 the four roles.

| Class | Meaning | Rows |
|---|---|---|
| **A. Supported, cut now** | evidence names the mechanism; no reconstructed rule needed to start | G4 (RE), A7 grenade avoidance (RE), A13 `intelligenceId` and `IsPrivateBehaviorSet` (RE), A14 `threatSystemEnabled` (RE), G12 ability position check (RE first, then server), A11 slot exclusivity (test and label packet) |
| **B. Matches the original or already packeted** | nothing to cut | A4 cover user (NA22, NA23, NM-B07a/b), A6 pursuer (NA15, NM-B08), A9 repositioning (NA23, NM-B07a), A11 slot exclusivity (`reservation.rs:60, 133`; `scoring.rs:424`), G26, G27, B14 per-role data (NM-B04/B07a/B07b/B11/B12/B13) |
| **C. RECONSTRUCTED, owner item** | no original data for the rule | A1, A2 (heal requests), A3, A5, A7 (flee), A8 (`mobGroup` and threat transfer), A10, A11 (denying player cover), A12, A13 (role switching), A14 (emergent escalation), G7, G10, G15, G16, G17, G22, G25, G28, G29, G30, the squad-affinity spread (L15) |
| **D. Blocked** | waits on another item | G5 posture (D-NA10), G19 AoE through cover, G20, G21, G23 (on G4), G31 `SGWAnim_BlendByCover` (client animation path) |
| **E. Excluded** | H04b shows no original basis or no effect | G3, G6, G9, G13, G18 (per H04b gap table) |

## 4. Packets cut now (no D-NM45)

Each packet is docs-only RE unless it says otherwise. RE packets follow Rules block D (`work-packets-ad4a.md`). None changes hit resolution and none snaps an NPC into cover.

### H04c-R1 Cover natives (G4)

- Agent: game-archaeology-specialist. Depends: none.
- Evidence row: L18.
- Question: what `getUnitCoverHeight` and `getCoverAngles` compute, their inputs, and their callers (start from the string at `0x01955658`). Answer for each: address, inputs, outputs, constants with addresses, evidence class, C15 status.
- Output: `re/cover-natives.md`. Then re-label H04b G10, G20, G21 and G23 from its answer in that file (do not edit H04b).
- Acceptance: each native has an address or a `not-found-by-search` with the search named; G10's 20° (L17) is either matched to a client constant or stated not found.

### H04c-R2 Grenade avoidance (A7, Q1)

- Agent: game-archaeology-specialist. Depends: none.
- Evidence row: L5.
- Question: does the client know a grenade detector or the Avoid movement type (strings, RTTI, `SGWGame.u` names); does any `.def`, seed or map package name a detector radius; what a mob in Avoid 6 did, if anything says.
- Output: `re/grenade-avoidance.md`.
- Acceptance: each question answered with C15 status and tree; if no behaviour data is found, the row is written for § 6 as a RECONSTRUCTED candidate and nothing is cut.

### H04c-R3 Mob intelligence and behaviour sets (A13, Q5)

- Agent: game-archaeology-specialist. Depends: none.
- Evidence row: L7.
- Question: what `intelligenceId` changes; where `IsPrivateBehaviorSet` is used in the client and what reads it; whether any data names a behaviour set.
- Output: `re/mob-intelligence.md`.
- Acceptance: as R2.

### H04c-R4 Threat-disabled window (A14, Q6)

- Agent: game-archaeology-specialist. Depends: none.
- Evidence row: L6.
- Question: who sets `threatSystemEnabled` to 0 and back (GM hook, Kismet action, script), and what `threatenedMobsWhenDisabled` records and replays.
- Output: `re/threat-disabled.md`. If the semantics are found, the mission and encounter packets own any server work; this spec cuts none.
- Acceptance: as R2.

### H04c-R5 Client ability position check (G12, first half)

- Agent: game-archaeology-specialist. Depends: none.
- Evidence rows: L8, L9, L11.
- Question: does the client test `positions` before sending an ability (it has the `PositionCheck*` feedback codes, L9)? If so: the address, how it classifies FRONT/FLANK/REAR/ABOVE/BELOW, and each cone or height constant with its address. H04a E6 found no `flank` string in `SGW.exe` or `SGWGame.u`; if the check was server-only, R5 records `no client constant` (with the searches named) and § 6 item O-17 applies.
- Output: `re/ability-position-check.md`.
- Acceptance: the five classes each have a rule with an evidence class, or are UNRESOLVED with the search named. The legacy constants of L11 are compared and the result stated (match, differ, or no client constant).

### H04c-S1 Server ability position check (G12, second half)

- Agent: rust-gameserver-dev. Depends: H04c-R5 merged. Server-only; no client patch, no new opcode (the condition-feedback codes exist, L9).
- Evidence rows: L8-L12, plus R5's answer.
- Scope: validate an ability's seeded `positions` against the caster's position relative to the target before the ability runs, and answer the client's existing `PositionCheck*` code on failure. Applies to players and NPCs. On failure return `CONDITION_FEEDBACK_PositionCheck{Above,Below,Front,Flank,Rear}` (values 16-20, `enumerations.xml:1226-1230`), the family the legacy emulator returns (`AbilityManager.py:493-499`), mapped by the failing class; do not use the `PositionCheckNot*` family unless R5 shows the client expects it.
- Constants: from R5 when R5 finds client constants (label from R5). **If R5 finds none, S1 does not start**: the cone angles become owner item O-17 (§ 6), because the only other source is the legacy emulator (L11, CURRENT CIMMERIA IMPLEMENTATION).
- Risk: the 12 FRONT-only seed rows (L10) would start rejecting use from behind or the side. NPC ability choice must skip an ability whose position check fails, or the NPC stalls.
- Tests: one per class (FRONT, FLANK, REAR, ABOVE, BELOW) passing and failing; an NPC whose only ability is FRONT-only and who stands behind its target picks another ability or repositions instead of stalling; a test that fails when the check is removed.
- Docs: `docs/gameplay/ability-system.md` (the `PositionCheck*` row), the doc-update map rows it touches.

### H04c-T1 Slot exclusivity guard and labels (A11, L15)

- Agent: packet-coder. Depends: none. One test plus comment and doc labels; no behaviour change.
- Evidence rows: L4, L14, L15.
- Test: in `crates/cell-cover/src/cell/cover/ai_integration_tests.rs`, through `decide` (as `squad_affinity_routes_two_npcs_to_different_obstacles`, line 231, does) with `squad_affinity_penalty_per_ally = 0.0`: NPC #1 holds slot A, NPC #2 is offered A and an equal slot B, and ends in B. It must fail when the reservation filter in `pick_best` is removed. It is not a second copy of `scoring_tests.rs:155`, because it goes through `decide`.
- Labels: the comment at `scoring.rs` "Defaults from the V5 RE notes" names the six L14 weights as from the RE notes and marks `squad_affinity_penalty_per_ally` and `SQUAD_AFFINITY_RADIUS` as RECONSTRUCTED (NA22); `docs/architecture/cover-system.md` § 8 gets the same label and a link to this spec.
- Must not change any default value: D-NM45 item O-12 decides the term's fate.

### What "two NPCs of one group take different positions" means here

The acceptance line asks for tests "only where the data supports it". The data supports one case: two NPCs cannot hold one cover slot (L4). The guards are:

| Test | File | What it proves | Label |
|---|---|---|---|
| `reserve_collision_returns_holder` | `crates/cell-cover/src/cell/cover/tests.rs:41` | a held slot refuses a second holder | pins current behaviour; L4 supports it by inference |
| `reserve_auto_releases_prior_slot` | `tests.rs:53` | reserving releases the caller's old slot | matches L4 (`SGWCoverSet.def:61-66`) |
| `pick_best_skips_reserved_slots` | `crates/cell-cover/src/cell/cover/scoring_tests.rs:155` | the scorer never offers a held slot | pins current behaviour; L4 supports it by inference |
| T1's new test | `crates/cell-cover/` | exclusivity alone separates two NPCs | pins current behaviour; L4 supports it by inference |
| `squad_affinity_routes_two_npcs_to_different_obstacles` | `ai_integration_tests.rs:231` | spread by distance | RECONSTRUCTED (L15), O-12 |
| `squad_affinity_ignores_a_distant_ally_in_the_same_set` | `ai_integration_tests.rs:261` | same | RECONSTRUCTED (L15), O-12 |
| `squad_affinity_penalises_clustered_chunks` | `scoring_tests.rs:137` | same | RECONSTRUCTED (L15), O-12 |

Any other "different positions" test (frontline versus flanker, one pursues while others hold) waits on § 6.

## 5. Squad affinity: the new finding

- **What it does (CURRENT CIMMERIA IMPLEMENTATION).** When an NPC scores a cover slot, each other NPC holding a slot within 2 units of the candidate subtracts 0.2 from the score (`scoring.rs:139-142, 285-287`). "Other NPCs" are all reservation holders except the NPC itself, of any faction (`ai_integration.rs:401-407`). Three tests guard it (§ 4 table).
- **Why it is not original.** The original exposed exactly six cover weights to GMs, and the per-stance variant the same six (L14). None is an ally, squad or spacing weight. The comment "Defaults from the V5 RE notes" covers the six; the seventh field was added by NA22 (`docs/architecture/cover-system.md` § 8). C18 Reconstructed, C2 RECONSTRUCTED as a claim about the original.
- **Side effect to note for the owner.** Because the ally set ignores faction, an NPC also spreads away from an unrelated or hostile NPC's slot. Recorded, not changed.
- **Disposition.** O-12 in § 6. H04c-T1 labels it and adds the data-supported guard; it changes nothing.

## 6. D-NM45 for the owner

**Not decided.** For each item: (a) reconstruct, labelled RECONSTRUCTED, after which the architect cuts code packets; (b) keep NPCs independent (or keep today's code) and record a Known limitation in `limitations.md`. The directive disposition recommends a small reconstructed set (one frontline, flankers, ranged support) only for templates whose B14 role data supports it, and no hit-resolution change without evidence (`directive-final-disposition.md`, D-NM45 row). That is a recommendation, not a ruling.

Per-template scope: B14 found no named roles and no per-mob values (tactical-roles.md § 3). Today a role falls out of the kit and `use_cover` (§ 4.4). So "templates whose role data supports it" can only mean templates whose **current** kit makes them a soldier (mixed ranged and melee), sniper (ranged-only) or melee brute (melee-only); creatures have no evidence of any tactic. An option (a) packet must list the templates it touches by that test and label the selection CURRENT CIMMERIA IMPLEMENTATION.

| Item | Rule | Evidence for (and its limit) | Option (a) reconstruct | Option (b) independent | Rulings touched |
|---|---|---|---|---|---|
| O-1 | Frontline attacker: some NPCs advance because others hang back (A1) | `roleId`, CombatAdvance (L20); no rule | a group assigns one melee-capable member to advance | each NPC chases or holds by its own kit, as now | none |
| O-2 | Flanker: an NPC moves to the target's side (A3) | `CAS_POSITION_FLANK` is an ability check, not movement (L8); recollection only (L19) | flank movement for ranged soldiers in a group of 3+ | no flank movement; limitation names L19 | none |
| O-3 | Ranged support answers ally heal requests (A2) | `healRequests` interface (L3) | a healer-kit NPC heals a requesting group mate | no NPC-on-NPC heals | none |
| O-4 | Defensive stance switch by group state (A5) | `EStance` values, no consumer (L20) | fall back to Defensive cover weights when half the group is dead | no stance switching | none |
| O-5 | Flee or morale retreat (A7) | legacy "TODO: Flee?" | flee below a health fraction | no flee; step-back and leash only | D-NA15 (step-back stays) |
| O-6 | Assist by `mobGroup` and threat transfer (A8) | hooks L1; no membership data, no multiplier | authored `mob_group` seed plus transfer at a reconstructed multiplier | keep faction-radius same-room assist | D-NA04 (a) would replace or extend it |
| O-7 | Suppression fire (A10) | `PLAYER_STATE_Suppression` is an ability state | one NPC uses a suppression ability while another moves | NPCs use abilities by their own selection | none |
| O-8 | Deny the player's cover (A11 second half) | `bCoverFromTarget` tracks the player's cover; no rule | flush or grenade a player in cover | none | none |
| O-9 | Coordinated group behaviour: POI sharing and hearing (A12) | `POI` "tell other mobs", `onNoise`, `hearingRadius` (L2) | share a POI within a group; hearing radius per template | each NPC investigates only its own POI | none |
| O-10 | Role switching in a fight (A13) | behaviour-set hooks (L7); pending R3 | swap behaviour sets by group state | static per-kit behaviour | none |
| O-11 | Emergent encounter escalation (A14) | hooks point at scripted encounters (STRONGLY INFERRED) | AI-driven escalation | content-chain scripting only | none |
| O-12 | Squad-affinity spread in cover choice (L15) | none in the original weight set (L14) | keep, labelled RECONSTRUCTED; optionally restrict "allies" to the same faction or group | remove the term (weight 0); slot exclusivity alone separates NPCs | NA22 (a design choice, not an owner ruling) |
| O-13 | Cover values G7, G17 | H04b: values RECONSTRUCTED | keep D-NA15a values | n/a: D-NA15a already rules | D-NA15a |
| O-14 | Directional flank angle G10 | 20° not original (H04b); pending R1 | keep 20° until R1 finds a constant | n/a | D-NA15a |
| O-15 | G15 QR-to-percent, G16 crouching stats, G22 cover-flag buckets | H04b: no original values; flags defined, never set (L13) | set the flags by a reconstructed bucket rule; crouch stats | leave unset; limitation | none; G15 touches hit resolution and needs evidence before any change |
| O-16 | G25, G28, G29, G30 cover selection, exit, peek and weights | H04b: RECONSTRUCTED | keep current values, labelled | n/a beyond labelling | NA22, NA23 |
| O-17 | Ability position-check cone angles, only if R5 finds no client constant | legacy emulator values only (L11) | use the legacy values, labelled CURRENT CIMMERIA IMPLEMENTATION (legacy emulator) | no position check; the 13 seed rows stay unenforced | none |

## 7. Blocked and excluded

- **Blocked:** G5 posture (needs a movement-type message; D-NA10 says none exists); G19 AoE through cover; G20, G21, G23 (wait on R1); G31 `SGWAnim_BlendByCover` (client animation input; a client-patch row per Y7 if the owner wants it).
- **Excluded:** G3, G6, G9, G13, G18, for the reasons in H04b's gap table.

## 8. Open items

| # | Item | Resolves with |
|---|---|---|
| U-1 | C18 class of `entities/defs/` and `deprecated/python/` (H04a/H04b versus B14) | the C18 contract owner; then H04a/H04b labels |
| U-2 | Original group membership (who joins whom) | R-packet over spawn sets and map Kismet (`not-searched-exhaustively`, H04a row 12) |
| U-3 | `threatXferMultpr` value | no tree holds it; UNRESOLVED |
| U-4 | Original cover timer values (`lastCoverMove`, `lastCoverCheck`) | B14 § 4.2; UNRESOLVED |
| U-5 | Whether the flank recollection (L19) reflects shipped behaviour | a 2006-2010 recording, if one is found |

Client-patch candidates (Y7, owner call): G31 cover blend animation; any visible posture (G5). None is cut here.

## Searches (C15)

- `crates/cell-combat/src/cell/abilities/` for `facing`, `PositionCheck`, `position_check`: no validation hit (`absent-verified` for that folder).
- `db/resources/Abilities/Seed/abilities.sql` for `CAS_POSITION`: 13 rows (12 FRONT-only, 1 REAR+ABOVE).
- `crates/cell-cover/src/cell/cover/` for `squad_affinity`, `SQUAD_AFFINITY`, `allies_near`: the lines of L15.
- `docs/reverse-engineering/findings/cover-system.md` for the GM weight names: six, no ally term.
- Every other search is H04a's, H04b's or B14's, cited by row.

## Status

Not tested. Docs only; no code, no lane run, no Ghidra session in this packet. D-NM45 open.
