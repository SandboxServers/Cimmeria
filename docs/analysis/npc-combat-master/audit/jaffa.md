# Jaffa combat audit: staff, set 4 and no set (NM-E03a)

> Audit only. Nothing here changed a seed or the server. Every acceptance criterion below is **TEST ONLY / NOT TESTED LIVE** unless a UAT row is cited, and a cited UAT row is from before NM-D10.

This file audits the 36 Jaffa-family templates with disposition `audit` in [`registry/roster-owners.md`](../registry/roster-owners.md) that are **not** on ability set 390 and are **not** lineup clones.

- The set-390 Jaffa are in [`jaffa-set390.md`](jaffa-set390.md) (NM-E03b).
- The `preserve-passive` Jaffa and the lineup clones (`entity_templates_debug_area_lineup.sql`) get generated headings in the NM-E19 files (`jaffa-passive-<n>.md`, `jaffa-lineup.md`).

Templates here: 34, 35, 105-110, 132-137, 159, 160, 189, 200-209, 221, 440, 442, 444, 1333, 1371, 1380, 1381, 1406.

## Format

Shared audit format of wave E1 (`gate-specs-2.md`, NM-E03a), copied here:

- One heading per template: `### <tid> <name>`, the name verbatim from the register (typos kept).
- Under it, at most about 9 lines:
  - **Fields:** body set, weapon or component, ability set and abilities with names, event set, faction; each with an evidence class. Fields that are not proved: `UNRESOLVED (<packet that would resolve it>)`.
  - **Assignment:** ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA or RECONSTRUCTED, with its source row in NM-E01 [`registry/ability-evidence.md`](../registry/ability-evidence.md). A missing assignment is a proposal for NM-E07; no seed is written here.
  - **Preserve:** passive and noncombat behaviour to keep, or `none`.
  - **Acceptance:** 3-6 criteria, each `<tid>-<n>: <what to do> -> <what you see>` (contract C11).
- Templates that share body, weapon and set sit under one `## <group>` heading with a shared paragraph; each template lists only what differs.
- Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.
- Sources, in order: [`completion-matrix-world.md`](../completion-matrix-world.md), [`completion-matrix-debug-area.md`](../completion-matrix-debug-area.md), [`registry/ability-evidence.md`](../registry/ability-evidence.md), [`registry/bindings-humanoid.md`](../registry/bindings-humanoid.md), [`re/staff-projectile.md`](../re/staff-projectile.md), the seeds under `db/resources/`.

Seed citations use `entity_templates.sql:<line>` for `db/resources/Entities/Seed/entity_templates.sql` and the bare file name for the other `entity_templates_*.sql` files in that folder. Spawn citations use `spawnlist*.sql` under `db/resources/Worlds/Seed/`.

## Headline

- **No ability assignment in this file is ORIGINAL CLIENT VERIFIED.** That matches the NM-E01 headline ([`ability-evidence.md`](../registry/ability-evidence.md) § The headline finding). Set 4 itself is EARLIEST LEGACY DATA; who carries it is STRONGLY INFERRED or RECONSTRUCTED.
- **The staff bolt is not drawn.** The server sends the shot, and every client asset in the chain exists, but no bolt and no impact appear. The first missing link is the `pfxDart` NVP (C10). The prime suspect is H2, STRONGLY INFERRED ([`re/staff-projectile.md`](../re/staff-projectile.md), NM-C08). **NM-D10 is the fixing packet**, with NM-A16 (travel table, D-NM6) and NM-A17 (damage on impact).
- **The Unas hold fire and have no attack asset of their own.** The 12 Unas templates and 1333 have no ability set. None of them reaches `NPC_DEFAULT_ABILITY` 592.

## Shared facts

**Set 4.** It holds 584 Staff Auto Attack (ranged) and 710 Staff Melee AA ([`ability-evidence.md:151`](../registry/ability-evidence.md), § Per-set evidence, set 4).
- The set row is EARLIEST LEGACY DATA.
- The 584/710 pair is the `EVENT_ITEM_RANGED`/`EVENT_ITEM_MELEE` binding on all 204 staff items in `items_event_sets.sql` (H09).
- Per-template classes are given in each group below.

**Event set.** Every template in this file has `event_set_id` 570, the "Players default event set" ([`bindings-mechanical.md`](../registry/bindings-mechanical.md)). CURRENT CIMMERIA IMPLEMENTATION (seed). No template here has its own creature event set.

**Staff weapon.** The component is `WP-Jaffa.WP_Staff_Plasma_4A` (seed: CURRENT CIMMERIA IMPLEMENTATION).

Status of each part of the chain:

| Part | What is known | Class | Status |
|---|---|---|---|
| Tracer and impact assets | KD export 546 `WFX-SerpentStaffTracer`, KD 77 `WFX-ExploPlasmaSmall` exist (chain C1-C14, T1-T4) | ORIGINAL CLIENT VERIFIED | Original asset verified |
| Melee attack | `JM_Animation`/`StaffMelee` `sMAttack1..3` ([`bindings-humanoid.md:40-45`](../registry/bindings-humanoid.md)) | ORIGINAL CLIENT VERIFIED | Not tested |
| Hit reaction | `sHit/cHit/sHitC/cHitC`; there are no `sHitS`/`cHitS` | ORIGINAL CLIENT VERIFIED | Unresolved for shield rows |
| Ranged sequence names | `StaffRanged` names were not traced | UNRESOLVED (NM-D10) | Unresolved |
| Death set | Not traced ([`bindings-humanoid.md:42`](../registry/bindings-humanoid.md), `:78`) | UNRESOLVED (NM-E12) | Unresolved |
| Muzzle bone | H4 | UNRESOLVED (NM-D10) | Unresolved |
| Ammo rewrite on the target side | H1 | UNRESOLVED (NM-D10) | Unresolved |
| Shot effects of melee 710 | Not traced | UNRESOLVED (NM-D10) | Unresolved |

**Fallback for templates with no set.**
- `NPC_DEFAULT_ABILITY` is 592 Pistol Shot (`crates/cell-combat/src/cell/combat/threat/aggro.rs:116`, asserted at `:342`). It is used only when a template's resolved ability list is empty.
- Since D-NC13, a template with no set and no whitelisted firearm resolves Unresolved and holds fire. The seed header of `entity_templates_debug_area_npcs.sql` says the same: since NR-15 (D-NR5), nothing falls back to 592.
- Source: NM-E01 § 4, empty buckets ([`ability-evidence.md:255-272`](../registry/ability-evidence.md)). CURRENT CIMMERIA IMPLEMENTATION.

**Shared acceptance for set-4 staff rows.** Each template below names its own criteria. The common checks are:
- 584 at range and 710 in melee, visible in the server log.
- `sMAttack1..3` plays in melee.
- After NM-D10, a bolt and an impact, with damage landing on impact (NM-A17).
- Faction 10 rows aggro. Faction 1 rows are friendly ([`ability-evidence.md`](../registry/ability-evidence.md) § 4, last row) and engage only when made hostile. The criteria then use a spawn whose `aggression_override` makes it hostile.
- Faction 3 rows (189, 1371): this audit does not resolve what faction 3 does to a player. It is UNRESOLVED (NM-E14).
- No seed spawn gives a faction-1 staff Jaffa a hostile aggression_override (the column exists: spawnlist.aggression_override, MobAggression). The "hostile-override spawn" criteria need a GM or fixture spawn; who provides it is UNRESOLVED (NM-E07).

## Staff Jaffa, standard armour (set 4)

Body `AR_J_Standard` on the Jaffa male body. Component `WP_Staff_Plasma_4A`. Set 4. Event set 570. All seed: CURRENT CIMMERIA IMPLEMENTATION.

Assignment classes ([`ability-evidence.md:194-202`](../registry/ability-evidence.md)):
- 34, 35: STRONGLY INFERRED (NR-21, registry § B2).
- 206, 207, 208: RECONSTRUCTED (Harset H11, defect H-B8).
- 440, 442, 444: RECONSTRUCTED (DK-03; they copy 206's look and set).

### 34 SGC Jaffa
- **Fields:** level 1, faction 10, name id 8168, ammo `Bullet_Default`, `entity_templates.sql:81`. CURRENT CIMMERIA IMPLEMENTATION. Staff bindings: [`bindings-humanoid.md:40-45`](../registry/bindings-humanoid.md).
- **Assignment:** STRONGLY INFERRED (`ability-evidence.md:198`). **Preserve:** scripted spawn `sgc_w1_union_tactics_chains.sql:102` (chain 3088, `SGC_W1_Tactics2Jaffa1`). World 58 rows 57 and 58 (`SGC_W1_TacticsJaffa1/2`, `spawnlist.sql:125,127`).
- **UAT:** spawn 14361 (`spawnlist_debug_area_roster.sql:23`): P16 F5 NT0. Ranged animation and sound PASS. No projectile, and sync FAIL ([`uat-row-reconciliation.md:71-72`](../evidence/uat-row-reconciliation.md)). Status: Known limitation, routed to NM-C08 and then NM-D10.
- **Acceptance:**
  - 34-1: approach spawn 14361 inside aggro range -> it engages and the server log shows ability 584 at range.
  - 34-2: close to melee -> 710 fires and `sMAttack1..3` plays.
  - 34-3: after NM-D10, take a ranged hit -> a `WFX-SerpentStaffTracer` bolt flies and `WFX-ExploPlasmaSmall` plays on impact, with damage on impact.
  - 34-4: run Union tactics chain 3088 -> the Jaffa spawns at `SGC_W1_Tactics2Jaffa1` and fights.
  - 34-5: kill it -> it dies and drops out of combat; the death sequence is UNRESOLVED (NM-E12).

### 35 SGC Ba'al Jaffa
- **Fields:** level 1, faction 10, name id 8221, ammo `Bullet_Default`, `entity_templates.sql:46`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** STRONGLY INFERRED (`ability-evidence.md:198`). **Preserve:** world 58 placements (`SGC_W1_ClearJaffa1-5`, `GroomJaffa1-3`, `JaffaBomb` and two unnamed rows, `spawnlist.sql:129-171`). Debug yard spawn 13210 and gallery spawn 13339 (neutral override 3).
- **Acceptance:**
  - 35-1: walk into yard spawn 13210 (`spawnlist_debug_area_npcs.sql:38`) -> it engages with 584.
  - 35-2: melee range -> 710 and `sMAttack1..3`.
  - 35-3: after NM-D10 -> bolt and impact as in 34-3.
  - 35-4: walk past gallery spawn 13339 -> it does not aggro; attack it -> only it wakes (D-DA9).

### 206 Angry Jaffa
- **Fields:** level 50, faction 1, name id 8457, `entity_templates.sql:805`. No spawn row (completion matrix). CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, Harset H11 (`ability-evidence.md:200`). **Preserve:** none in the seed. A non-combat role is UNRESOLVED (NM-E07).
- **Acceptance:**
  - 206-1: GM-spawn it next to a player -> it does not engage (faction 1).
  - 206-2: on a hostile-override spawn, engage it -> 584 at range, 710 in melee.
  - 206-3: after NM-D10 -> bolt and impact as in 34-3.

### 207 Jaffa Volunteer
- **Fields:** level 50, faction 1, name id 8404, `entity_templates.sql:817`. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, Harset H11 (`ability-evidence.md:200`). **Preserve:** none in the seed. The name suggests an ally role; that is not proved, so it is UNRESOLVED (NM-E07).
- **Acceptance:**
  - 207-1: GM-spawn it -> it does not engage a player.
  - 207-2: on a hostile-override spawn -> 584 and 710 as in 206-2.
  - 207-3: after NM-D10 -> bolt and impact.

### 208 Free Jaffa Attacker
- **Fields:** level 38, faction 10, name id 26723 (shared with 444), `entity_templates.sql:827`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, Harset H11 (`ability-evidence.md:200`). **Preserve:** gallery spawn 13336 (neutral override 3).
- **Acceptance:**
  - 208-1: walk past gallery spawn 13336 -> no aggro.
  - 208-2: attack it -> it answers with 584, then 710 in melee.
  - 208-3: after NM-D10 -> bolt and impact.

### 440 Dakara E1 - Loth'ta
- **Fields:** level 50, faction 1, name id 26721, speaker 781, `entity_templates_dakara_e1.sql:73`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, DK-03 (`ability-evidence.md:201`). **Preserve:** dialog speaker 781. World 61 spawn 8007 (`spawnlist_dakara_e1.sql:26`).
- **Acceptance:**
  - 440-1: talk to it on Dakara E1 -> speaker 781 dialog opens, and it does not attack.
  - 440-2: on a hostile-override spawn -> 584 and 710.
  - 440-3: after NM-D10 -> bolt and impact.

### 442 Dakara E1 - Jaffa Captain
- **Fields:** level 50, faction 1, name id 26722, speaker 2959, `entity_templates_dakara_e1.sql:92`. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, DK-03 (`ability-evidence.md:201`). **Preserve:** dialog speaker 2959.
- **Acceptance:**
  - 442-1: GM-spawn it -> it does not engage, and speaker 2959 dialog opens.
  - 442-2: on a hostile-override spawn -> 584 and 710.
  - 442-3: after NM-D10 -> bolt and impact.

### 444 Dakara E1 - Free Jaffa Warrior
- **Fields:** level 5, faction 1, name id 26723, `entity_templates_dakara_e1.sql:110`. No spawn row. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, DK-03 (`ability-evidence.md:201`). **Preserve:** none.
- **Acceptance:**
  - 444-1: GM-spawn it -> it does not engage.
  - 444-2: on a hostile-override spawn -> 584 and 710.
  - 444-3: after NM-D10 -> bolt and impact.

## Staff Jaffa, Praxis armour (set 4)

Body `AR_J_Praxis` on the Jaffa male body. The lieutenant rows use torso `PT100PT101PC100PS100`. Component `WP_Staff_Plasma_4A`, except 189. Set 4. Event set 570. All seed: CURRENT CIMMERIA IMPLEMENTATION.

Assignment classes ([`ability-evidence.md:200-202`](../registry/ability-evidence.md)):
- 159, 160, 200, 201, 209, 221: RECONSTRUCTED (Harset H11, defect H-B8). On 159 and 160 the staff component itself came from NC-22 (D-NC3).
- 189, 1371, 1380, 1381: CURRENT CIMMERIA IMPLEMENTATION copies.

1380 and 1381 differ from 34 only in shoulders and cape ([`bindings-humanoid.md:40-45`](../registry/bindings-humanoid.md)).

### 159 Praxis Jaffa Lieuternant
- **Fields:** lieutenant torso, level 50, faction 1, name id 8918, `entity_templates.sql:394`. CURRENT CIMMERIA IMPLEMENTATION. The register name keeps the typo.
- **Assignment:** RECONSTRUCTED, H11. The component is from NC-22 (`ability-evidence.md:200`). **Preserve:** world 57 rows 232-236 (`spawnlist.sql:317-337`). Castle row 119 `Castle_PrJaffaLieuternant` (`spawnlist.sql:273`).
- **Acceptance:**
  - 159-1: walk up to the Castle row -> it does not attack (faction 1).
  - 159-2: on a hostile-override spawn -> 584 at range, 710 in melee.
  - 159-3: after NM-D10 -> bolt and impact.
  - 159-4: the test twin 1381 must match it (1381-1..4).

### 160 Praxis Jaffa Guard
- **Fields:** level 50, faction 1, name id 8917, `entity_templates.sql:383`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11. The component is from NC-22 (`ability-evidence.md:200`).
- **Preserve:**
  - Castle rows 121, 123, 124 (`Castle_PrJaffaGuard1-3`, `spawnlist.sql:269-277`).
  - Row 212 `Castle_Pop_Alpha_WoundedJaffa` (`spawnlist.sql:670`).
  - World 57 rows 225-231 and 234 (`spawnlist.sql:411-425`).
- **Acceptance:**
  - 160-1: walk past the Castle guards -> no attack.
  - 160-2: on a hostile-override spawn -> 584 and 710.
  - 160-3: after NM-D10 -> bolt and impact.
  - 160-4: the test twin 1380 must match it (1380-1..4).

### 189 Castle_PraxisJaffa_Standoff
- **Fields:**
  - Praxis body, **no weapon component**, level 4, faction 3, name id 8917, `use_cover=true`, `entity_templates.sql:660`. CURRENT CIMMERIA IMPLEMENTATION.
  - What the client draws in its hands is UNRESOLVED (NM-E11).
- **Assignment:** CURRENT CIMMERIA IMPLEMENTATION copy (`ability-evidence.md:202`). Set 4 without a staff is an equipment defect to report to NM-E07 (`roster-defects.md`, NM-E11).
- **Preserve:** the three Castle standoff rows 209-211 (`Castle_Standoff_Alpha_Jaffa1-3`, respawn 120, `spawnlist.sql:667-669`). Use of cover.
- **Acceptance:**
  - 189-1: approach the standoff -> the server log shows its faction-3 response (UNRESOLVED (NM-E14)).
  - 189-2: in combat -> it casts 584 or 710, and the combat profile does not log `combat_profile_unresolved`.
  - 189-3: in combat -> it uses cover.
  - 189-4: look at it -> it holds a visible staff, or the defect is recorded (NM-E11).

### 200 Mala'c
- **Fields:** lieutenant torso, level 15, faction 10, name id 7590, speaker 957, `entity_templates.sql:743`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** dialog speaker 957. Gallery spawn 13333 (neutral override 3).
- **Acceptance:**
  - 200-1: walk past gallery spawn 13333 -> no aggro.
  - 200-2: attack it -> 584, then 710 in melee.
  - 200-3: after NM-D10 -> bolt and impact.

### 201 Lo'rak
- **Fields:** lieutenant torso, level 50, faction 1, name id 8249, `entity_templates.sql:755`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** Harset row 302 `Harset_Lorak` (`spawnlist.sql:969`).
- **Acceptance:**
  - 201-1: approach `Harset_Lorak` -> no attack.
  - 201-2: on a hostile-override spawn -> 584 and 710.
  - 201-3: after NM-D10 -> bolt and impact.

### 209 Anat's Royal Guard
- **Fields:** lieutenant torso, level 32, faction 1, name id 7562, `entity_templates.sql:836`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** world 68 row 341 `CmdCenter_RoyalGuard` (`spawnlist.sql:816`).
- **Acceptance:**
  - 209-1: approach `CmdCenter_RoyalGuard` -> no attack.
  - 209-2: on a hostile-override spawn -> 584 and 710.
  - 209-3: after NM-D10 -> bolt and impact.

### 221 Petbe (hostile)
- **Fields:** Praxis body with face hair, face paint and head 08. Level 42, faction 10, name id 7586, `entity_templates.sql:851`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** gallery spawn 13337 (neutral override 3).
- **Acceptance:**
  - 221-1: walk past spawn 13337 -> no aggro.
  - 221-2: attack it -> 584, then 710 in melee.
  - 221-3: after NM-D10 -> bolt and impact.
  - 221-4: look at it -> the face hair, face paint and head 08 parts draw.

### 1371 DebugArea Arena Praxis Jaffa
- **Fields:** level 5, faction 3, name id 8917, `use_cover=false`, `entity_templates_debug_area_combat.sql:28`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** CURRENT CIMMERIA IMPLEMENTATION copy (`ability-evidence.md:202`). The register line groups 1371, 1380 and 1381 under "rows with no staff component", but its own parenthesis says only 189 and 1486 lack a weapon component; the seed carries WP_Staff_Plasma_4A on 1371, 1380 and 1381. The lead-in is ambiguous; NM-E07 may reword it.
- **Preserve:** arena spawn 13601 (`spawnlist_debug_area_combat.sql:42`).
- **Acceptance:**
  - 1371-1: enter the arena -> it engages according to faction 3 (UNRESOLVED (NM-E14)).
  - 1371-2: in combat -> 584 and 710, with no cover use.
  - 1371-3: after NM-D10 -> bolt and impact.

### 1380 DebugArea Ref Praxis Jaffa Guard
- **Fields:** level 5, faction 10, name id 8917, `use_cover=false`, `entity_templates_debug_area_reference.sql:12`. Test variant of 160 (D-NC3). CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** CURRENT CIMMERIA IMPLEMENTATION copy (`ability-evidence.md:202`).
- **UAT:** spawn 14303: P9 F5 NT0. Row 6, ranged and damage sync, FAILed while 1381 passed ([`uat-row-reconciliation.md:77`](../evidence/uat-row-reconciliation.md)). Status: Known limitation, needs retest. Fixing packet: NM-D10 (D10 names 34, 1380, 1381).
- **Acceptance:**
  - 1380-1: approach spawn 14303 -> it engages with 584.
  - 1380-2: melee range -> 710 and `sMAttack1..3`.
  - 1380-3: after NM-D10 -> bolt and impact, and damage lands on impact (NM-A17).
  - 1380-4: NM-G04 retest of row 6 -> it matches 1381.

### 1381 DebugArea Ref Praxis Jaffa Lieutenant
- **Fields:** lieutenant torso, level 5, faction 10, name id 8918, `use_cover=false`, `entity_templates_debug_area_reference.sql:14`. Test variant of 159. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** CURRENT CIMMERIA IMPLEMENTATION copy (`ability-evidence.md:202`).
- **UAT:** spawn 14304: P10 F4 NT0. Row 6 PASS, needs retest (`uat-row-reconciliation.md:77`). Status: Known limitation. Fixing packet: NM-D10.
- **Acceptance:**
  - 1381-1: approach spawn 14304 -> it engages with 584.
  - 1381-2: melee range -> 710 and `sMAttack1..3`.
  - 1381-3: after NM-D10 -> bolt and impact.
  - 1381-4: NM-G04 retest -> the result is the same as 1380.

## Staff Jaffa, Ra armour (set 4)

Body `AR_J_Ra` on the Jaffa male body. Component `WP_Staff_Plasma_4A`. Set 4. Event set 570. All seed: CURRENT CIMMERIA IMPLEMENTATION.

Assignment classes ([`ability-evidence.md:198-200`](../registry/ability-evidence.md)):
- 202-205: RECONSTRUCTED (Harset H11).
- 1406: STRONGLY INFERRED (NR-21).

### 202 Bra'hin
- **Fields:** level 25, faction 10, name id 8356, `entity_templates.sql:762`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** gallery spawn 13335 (neutral override 3).
- **Acceptance:**
  - 202-1: walk past spawn 13335 -> no aggro.
  - 202-2: attack it -> 584, then 710.
  - 202-3: after NM-D10 -> bolt and impact.

### 203 Ra's Jaffa Infiltrator
- **Fields:** level 24, faction 10, name id 7455 (shared with 1406), `entity_templates.sql:771`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** gallery spawn 13334 (neutral override 3).
- **Acceptance:**
  - 203-1: walk past spawn 13334 -> no aggro.
  - 203-2: attack it -> 584, then 710.
  - 203-3: after NM-D10 -> bolt and impact.

### 204 Ra's Former Jaffa
- **Fields:** level 50, faction 1, name id 7673, `entity_templates.sql:783`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** Harset row 303 `Harset_FormerRaJaffa` (`spawnlist.sql:980`), plus a second world 57 row (matrix 57:2).
- **Acceptance:**
  - 204-1: approach it on Harset -> no attack.
  - 204-2: on a hostile-override spawn -> 584 and 710.
  - 204-3: after NM-D10 -> bolt and impact.

### 205 Suspicious Jaffa
- **Fields:** level 50, faction 1, name id 8357, `entity_templates.sql:794`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** RECONSTRUCTED, H11 (`ability-evidence.md:200`). **Preserve:** Harset row 305 `Harset_SuspiciousJaffa` (`spawnlist.sql:991`).
- **Acceptance:**
  - 205-1: approach it -> no attack.
  - 205-2: on a hostile-override spawn -> 584 and 710.
  - 205-3: after NM-D10 -> bolt and impact.

### 1406 Debug Area - Ra's Jaffa
- **Fields:** level 30, faction 1, name id 7455, `use_cover=false`, `entity_templates_debug_area_lords.sql:32`. CURRENT CIMMERIA IMPLEMENTATION.
- **Assignment:** STRONGLY INFERRED from the staff component (NR-21; `ability-evidence.md:198`). **Preserve:** Lords spawn 13856 `DebugArea_Lords_RaJaffa` (`spawnlist_debug_area_lords.sql:28`).
- **Acceptance:**
  - 1406-1: approach spawn 13856 -> no attack (faction 1).
  - 1406-2: on a hostile-override spawn -> 584 and 710.
  - 1406-3: after NM-D10 -> bolt and impact.

## Unas, male (no set)

**Body.** `AR_J_Unas` parts on `BS_JaffaMale`. No weapon component. Level 1, faction 10, event set 570. No ability set. Seed: CURRENT CIMMERIA IMPLEMENTATION.

**No ability set: confirmed.** `ability_set_id` is NULL in the seed. `HOLD_FIRE` in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/hold_fire.rs` lists them as "D-NR1 hold fire (Unas)". Two tests pin it:
- `hold_fire_rows_have_no_set` (`hold_fire.rs:71`).
- `live_db_hold_fire_rows_resolve_unresolved` (`:103`).

**Fallback.** Not 592. They resolve Unresolved and hold fire ([`ability-evidence.md:255-272`](../registry/ability-evidence.md), NM-E01 § 4, first bucket). CURRENT CIMMERIA IMPLEMENTATION.

**Client evidence.** From [`goauld-and-unas-combat-evidence.md`](../../../reverse-engineering/findings/goauld-and-unas-combat-evidence.md) § 1 (line 53) and § 6.2 (lines 230-231, 249). ORIGINAL CLIENT VERIFIED:
- `AR_J_Unas` holds no AnimSet, Kismet or particle.
- The Unas ride the Jaffa body, which has the `Hand2Hand` set `sMAttack1..4` ([`bindings-humanoid.md:46`](../registry/bindings-humanoid.md)).
- No Jaffa-body unarmed Kismet exists.

The same findings doc (line 249) says D-NR1 stands: "hold fire unless evidence is found".

Mission text (missions 808-810, 545, 819; dialog 2881) calls the Unas hostile and says they throw explosives. That text is EARLIEST LEGACY DATA for intent. It names no ability.

**Proposal for NM-E07.** Keep hold fire. Whether 733 would look right on an Unas is a lab question (open questions 1 and 2, lines 262-263). Decision: `BlockedDecision`. No seed.

**Preserve.** Gallery spawns 13365-13370, neutral override 3 (`spawnlist_debug_area_npcs.sql:125-130`). Matrix 1300:1 each. No other spawn.

### 105 Unas_1
- **Fields:** `entity_templates.sql:220`. Spawn 13365.
- **Assignment:** none; proposal for NM-E07 (see the group). **Preserve:** gallery row.
- **Acceptance:**
  - 105-1: pass spawn 13365 -> no aggro.
  - 105-2: attack it -> no cast; `combat_profile_unresolved`.
  - 105-3: look at it -> Unas parts drawn.

### 106 Unas_2
- **Fields:** `entity_templates.sql:222`. Spawn 13366.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 106-1: pass spawn 13366 -> no aggro.
  - 106-2: attack it -> no cast; `combat_profile_unresolved`.
  - 106-3: look at it -> Unas parts drawn.

### 107 Unas_3
- **Fields:** `entity_templates.sql:224`. Spawn 13367.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 107-1: pass spawn 13367 -> no aggro.
  - 107-2: attack it -> no cast; `combat_profile_unresolved`.
  - 107-3: look at it -> Unas parts drawn.

### 108 Unas_4
- **Fields:** `entity_templates.sql:320`. Spawn 13368.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 108-1: pass spawn 13368 -> no aggro.
  - 108-2: attack it -> no cast; `combat_profile_unresolved`.
  - 108-3: look at it -> Unas parts drawn.

### 109 Unas_5
- **Fields:** `entity_templates.sql:271`. Spawn 13369.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 109-1: pass spawn 13369 -> no aggro.
  - 109-2: attack it -> no cast; `combat_profile_unresolved`.
  - 109-3: look at it -> Unas parts drawn.

### 110 Unas_6
- **Fields:** `entity_templates.sql:273`. Spawn 13370.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 110-1: pass spawn 13370 -> no aggro.
  - 110-2: attack it -> no cast; `combat_profile_unresolved`.
  - 110-3: look at it -> Unas parts drawn.

## Unas, female (no set)

**Same as the male group,** except for the body: the **male** `AR_JM_U*` parts on `BS_JaffaFemale`. Seed: CURRENT CIMMERIA IMPLEMENTATION.

**Appearance defect.** Male parts on a female body may be a defect. It goes to NM-E07 `roster-defects.md`, category appearance, fixed by NM-E11. Whether it was the shipped look is UNRESOLVED (NM-E11).

**Animation.** Female variants use `JF_Animation` ([`bindings-humanoid.md`](../registry/bindings-humanoid.md)).

**No ability set: confirmed** in the seed, in `HOLD_FIRE` and in NM-E01 § 4. The fallback is hold fire, not 592.

**Preserve.** Gallery spawns 13393-13398, neutral override 3 (`spawnlist_debug_area_npcs.sql:155-160`).

### 132 Unas 1 Female
- **Fields:** `entity_templates.sql:286`. Spawn 13393.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 132-1: pass spawn 13393 -> no aggro.
  - 132-2: attack it -> no cast; `combat_profile_unresolved`.
  - 132-3: look at it -> it draws, and the part set is recorded for NM-E11.

### 133 Unas 2 Female
- **Fields:** `entity_templates.sql:284`. Spawn 13394.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 133-1: pass spawn 13394 -> no aggro.
  - 133-2: attack it -> no cast; `combat_profile_unresolved`.
  - 133-3: look at it -> drawn, part set recorded.

### 134 Unas 3 Female
- **Fields:** `entity_templates.sql:282`. Spawn 13395.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 134-1: pass spawn 13395 -> no aggro.
  - 134-2: attack it -> no cast; `combat_profile_unresolved`.
  - 134-3: look at it -> drawn, part set recorded.

### 135 Unas 4 Female
- **Fields:** `entity_templates.sql:280`. Spawn 13396.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 135-1: pass spawn 13396 -> no aggro.
  - 135-2: attack it -> no cast; `combat_profile_unresolved`.
  - 135-3: look at it -> drawn, part set recorded.

### 136 Unas 5 Female
- **Fields:** `entity_templates.sql:278`. Spawn 13397.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 136-1: pass spawn 13397 -> no aggro.
  - 136-2: attack it -> no cast; `combat_profile_unresolved`.
  - 136-3: look at it -> drawn, part set recorded.

### 137 Unas 6 Female
- **Fields:** `entity_templates.sql:306`. Spawn 13398.
- **Assignment:** none (proposal NM-E07). **Preserve:** gallery row.
- **Acceptance:**
  - 137-1: pass spawn 13398 -> no aggro.
  - 137-2: attack it -> no cast; `combat_profile_unresolved`.
  - 137-3: look at it -> drawn, part set recorded.

## Neutral Jaffa (no set)

### 1333 DebugArea - Neutral Jaffa (faction 10, spawn pinned NEUTRAL)
- **Fields:**
  - `AR_J_Standard`, **no weapon component**, no ability set, level 1, faction 10, name id 7409, event set 570, `entity_templates_debug_area_npcs.sql:32`. CURRENT CIMMERIA IMPLEMENTATION.
  - The lineup seed comment says 100, 1333 and 1340 share the look.
- **Assignment:**
  - No ability set: confirmed in the seed and in `HOLD_FIRE` ("neutral NPC", `hold_fire.rs:61`).
  - Fallback: not 592. The spawn is pinned neutral, so it does not engage (NM-E01 § 4, `ability-evidence.md:255-272`). CURRENT CIMMERIA IMPLEMENTATION.
  - No proposal: a neutral reference row needs none.
- **Preserve:** spawns 13206 and 13207, world 1300, `aggression_override` 3 (`spawnlist_debug_area_npcs.sql:36-37`). It is the yard's neutral reference.
- **Acceptance:**
  - 1333-1: stand next to spawn 13206 -> it never aggroes.
  - 1333-2: attack it -> it takes damage and does not cast; the server logs `combat_profile_unresolved`.
  - 1333-3: attack 13206 -> 13207 is not recruited by assist (D-DA9).
