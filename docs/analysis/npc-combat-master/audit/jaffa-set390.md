# Jaffa combat audit, ability set 390 (NM-E03b)

Packet: NM-E03b (docs and audit only, no runtime change). Findings: NF-13 (model, armour and weapon display), NF-14 (attack behaviour), NF-07 (attack animations). Spec: `gate-specs-2.md`, section NM-E03b.

Status: TEST ONLY / NOT TESTED LIVE. Only template 82 has tester rows (Z14, `evidence/uat-row-map-1.md` lines 190-215). Every other row here is Not tested; the acceptance criteria are what NM-G04 runs.

## Scope and ownership

- The 50 templates below are the `| Jaffa | NM-E03 | audit | set-390 |` rows of `registry/roster-owners.md` (contract C13; the register wins over any packet list).
- The set-390 human templates 151, 152 and 1341 belong to NM-E02, not here.
- Lineup clones (1453, 1455-1475, 1482-1484, 1486, 1488-1492, 1494, 1497-1516, 1523, 1524) and preserve-passive rows get their headings in NM-E19's files.
- `audit/jaffa.md` is NM-E03a's file (the armed Jaffa). Before NM-E18 the `--require-audits` check reads `jaffa.md` only, so this file is not run through it.

## Audit format (shared, copied from the spec)

- One heading per template: `### <tid> <name>`, with the register's name cell verbatim. The checker matches `^### (\d+) `.
- Under each heading, at most about 9 lines: **Fields** (body, weapon or component, ability set and abilities, event set, faction, each with an evidence class; unproved fields are `UNRESOLVED (<packet>)`), **Assignment** (class and NM-E01 source row), **Preserve** (passive or noncombat behaviour to keep, or `none`), **Acceptance** (3-6 criteria in the form `<tid>-<n>: <do> -> <see>`, contract C11).
- Templates that share body, weapon and ability set sit under one `##` group with one shared paragraph; each template lists only what differs.
- Evidence classes: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Original behavior verified, Current Cimmeria runtime observed, Strongly inferred, Reconstructed, Known limitation, Test blocked, Not tested, Unresolved.
- Sources, in order: `completion-matrix-world.md` (Jaffa section, lines 50-108), `completion-matrix-debug-area.md` (lines 37-39), `registry/ability-evidence.md`, `registry/bindings-humanoid.md`, then the seeds `db/resources/Entities/Seed/entity_templates.sql` and `entity_templates_debug_area_npcs.sql`.

## Facts shared by all 50 templates

| Field | Value | Class | Source |
|---|---|---|---|
| Ability set | 390 = {733 `Fists Melee AA`}: melee, range 0, cooldown 2, event set 300, effect 774 | set STRONGLY INFERRED (NR-33a, NR-33b, D-NR6); ability row EARLIEST LEGACY DATA | `ability-evidence.md` lines 113, 171; `ability_sets_npc_v2.sql` lines 46-47; `npc-combat-v2/evidence-registry.md` § B7 |
| Why 733 | Unarmed hostile humanoids get the player's unarmed attack (same body, same `Hand2Hand` animations). The client has no template-to-ability table, so no assignment can be ORIGINAL CLIENT VERIFIED (NM-E01 headline) | STRONGLY INFERRED | `ability-evidence.md`; registry § B7 "Pairing" |
| AI choice | One ability only, so `choose_npc_ability` always picks 733 when off cooldown; `NPC_DEFAULT_ABILITY` 592 is not used (it applies only to an empty list) | CURRENT CIMMERIA IMPLEMENTATION | `ability-evidence.md` |
| Template event set | 570 | EARLIEST LEGACY DATA | seeds |
| Faction, level, class | faction 10 (hostile), level 1, alignment 0, class `mob` | EARLIEST LEGACY DATA | seeds; matrix `H 10`, `Lvl 1` |
| Weapon | `weapon_item_id` NULL on every row; 92 alone carries the component `WP-Human.WP_HandToHand_1A` | EARLIEST LEGACY DATA | seeds; matrix Weapon column |
| Attack animation | `JM_Animation` / `Hand2Hand`: `sMAttack1`..`sMAttack4` (male body); the female `JF_Animation` stance set is not traced | male: STRONGLY INFERRED (server-row-possible); female: UNRESOLVED (NM-C04) | `bindings-humanoid.md` lines 24, 46 |
| Hit reaction | `Hand2Hand` has `sHitS`/`cHitS`, `sHit` in every stance; which stance set is loaded is open | UNRESOLVED (NM-C11, NM-A10) | `bindings-humanoid.md` line 47 |
| Death | not traced | UNRESOLVED (NM-C04 follow-up) | `bindings-humanoid.md` lines 48, 78 |
| Kismet | no unarmed melee Kismet for the Jaffa body; the only one is `KD_WP-Human` `HM-Hand2Hand_Melee_*` (human) | STRONGLY INFERRED (absence; NM-C04 register row 46 classes it S; the listed client packages show only KD_WP-Human HM-Hand2Hand_Melee_*) | `bindings-humanoid.md` line 24 |
| Melee reach and stop distance | not settled; Z14 row 8 FAIL (NF-06) | UNRESOLVED (NM-B05 -> NM-B04) | `uat-row-map-1.md` Z14 |
| Target frame | portrait, Health, Focus intermittent on 82 (NF-02) | UNRESOLVED (NM-A13) | `uat-row-map-1.md` Z14 row 4 |
| Name text | `name_id` NULL (no text) except 143 (8920), 144 (7455) and the Debug Area rows | EARLIEST LEGACY DATA | seeds |
| Spawns | world 1300, one spawn each (82 has two; 1343 has three) | EARLIEST LEGACY DATA | matrix Spawns column |
| Live status | NOT TESTED (NM-G04) except 82 | Not tested | matrices UAT column |

Status for every template below: Strongly inferred (combat set), Not tested (live), unless the template says otherwise. No template here gets a new ability, asset, sequence or another creature's animation (D-NY2).

## Bull Jaffa with tester evidence

Template 82 is the only set-390 Jaffa a tester fought (Z14, spawn 14363): 17 PASS, 1 FAIL. PASS covers model, no weapon, idle, unprompted attack, chase, smooth turning (NF-05), fist damage, fist animation (NF-07), fist sound (NF-10), no firearm effects (NF-11), attack and damage in step (NF-01), combat log (NF-12), death, no attack after death (NF-03) and respawn after 20 s (NF-15). FAIL: row 8, melee stop distance (NF-06). Intermittent: row 4 target frame (NF-02) and row 15 hit animation (NF-08). Source: `uat-row-map-1.md` lines 190-215, `uat-row-reconciliation.md` lines 61, 62, 105.

### 82 Bull Jaffa

- **Fields:** `BS_JaffaMale`, armour `AR_J_Bull` (EARLIEST LEGACY DATA); no weapon (EARLIEST LEGACY DATA); set 390 {733 Fists Melee AA}; event set 570; faction 10; skin_tint -52773120; attack `Hand2Hand` `sMAttack1`..`4` (STRONGLY INFERRED, `bindings-humanoid.md` line 46); stop distance UNRESOLVED (NM-B04); hit reaction UNRESOLVED (NM-C11).
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253). Status: Current Cimmeria runtime observed (tester build, Z14) for the attack; Known limitation for row 8.
- **Preserve:** none (hostile from spawn; no noncombat behaviour in the seed).
- **Acceptance:** 82-1: spawn it and look at it -> Bull armour on the Jaffa male body, no weapon, idle animation (Z14 rows 1-3); 82-2: walk into range -> it runs to the player, turns smoothly and punches unprompted (Z14 rows 5-7); 82-3: stand still while it attacks -> it stops at melee distance, not inside or far from the player (Z14 row 8, NF-06); 82-4: take hits -> fist damage, fist sound, damage in step with the swing, a Fists Melee AA log line, no firearm effects (Z14 rows 9-14); 82-5: hit it -> a hit reaction on every hit (Z14 row 15, NF-08); 82-6: kill it -> death, no attack after death, respawn after 20 s (Z14 rows 16-18).

## Hyena Jaffa, the HandToHand template

Template 92 is the only Jaffa world row with a weapon component: `WP-Human.WP_HandToHand_1A` (EARLIEST LEGACY DATA; registry § B7 "Weapon component"). Its female 122 does not carry it. The package is the human weapon package; whether this component shows a mesh, changes the stance set or does nothing on the Jaffa body is not established and needs client evidence. No other creature's weapon may be borrowed to replace it (D-NY2).

### 92 Hyena Jaffa

- **Fields:** `BS_JaffaMale`, armour `AR_J_Hyena` (EARLIEST LEGACY DATA); component `WP-Human.WP_HandToHand_1A` (EARLIEST LEGACY DATA), its effect on display and stance UNRESOLVED (NM-C04, NM-E11); set 390 {733}; event set 570; faction 10.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 92-1: spawn it in world 1300 and look at it -> Hyena armour on the Jaffa male body; whatever WP_HandToHand_1A shows is recorded as observed, no T-pose (NF-13, NF-07); 92-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 92-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 92-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 92-5: compare with 122 Hyena Jaffa Female -> any visible difference from the component is written down, not fixed by borrowing an asset.

## Male styled Jaffa, unarmed

Body `BS_JaffaMale`; armour from the `AR_J_<Style>` package with `AR_JM_*` part names plus `BS_JM_*_00` body parts; no weapon; set 390; event set 570; faction 10 (all EARLIEST LEGACY DATA, seeds). Attack stance `Hand2Hand` as in the shared table. Only the armour style and the oddities below differ.

### 83 Asian Jaffa

- **Fields:** armour `AR_J_Asian` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 83-1: spawn it in world 1300 and look at it -> Asian armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 83-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 83-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 83-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 84 Cat Jaffa

- **Fields:** armour `AR_J_Cat` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 84-1: spawn it in world 1300 and look at it -> Cat armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 84-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 84-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 84-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 85 Cobra Jaffa

- **Fields:** armour `AR_J_Cobra` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 85-1: spawn it in world 1300 and look at it -> Cobra armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 85-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 85-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 85-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 86 Croc Jaffa

- **Fields:** armour `AR_J_Croc` (EARLIEST LEGACY DATA); skin_tint -52773120; rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 86-1: spawn it in world 1300 and look at it -> Croc armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 86-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 86-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 86-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 87 Demon Jaffa

- **Fields:** armour `AR_J_Demon` (EARLIEST LEGACY DATA); skin_tint -52773120; rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 87-1: spawn it in world 1300 and look at it -> Demon armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 87-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 87-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 87-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 88 Dragon Jaffa

- **Fields:** armour `AR_J_Dragon` (EARLIEST LEGACY DATA); part names `AR_JM_A*` inside `AR_J_Dragon` (seed naming; whether they resolve is UNRESOLVED, NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 88-1: spawn it in world 1300 and look at it -> Dragon armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 88-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 88-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 88-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 89 Eagle Jaffa

- **Fields:** armour `AR_J_Eagle` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 89-1: spawn it in world 1300 and look at it -> Eagle armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 89-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 89-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 89-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 90 Falcon Jaffa

- **Fields:** armour `AR_J_Falcon` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 90-1: spawn it in world 1300 and look at it -> Falcon armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 90-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 90-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 90-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 91 Horse Jaffa

- **Fields:** armour `AR_J_Horse` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 91-1: spawn it in world 1300 and look at it -> Horse armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 91-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 91-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 91-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 93 Jackal Jaffa

- **Fields:** armour `AR_J_Jackal` (EARLIEST LEGACY DATA); skin_tint -52773120; rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 93-1: spawn it in world 1300 and look at it -> Jackal armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 93-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 93-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 93-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 94 Mayan Jaffa

- **Fields:** armour `AR_J_Mayan` (EARLIEST LEGACY DATA); skin_tint -52773120; rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 94-1: spawn it in world 1300 and look at it -> Mayan armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 94-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 94-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 94-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 95 Morrigan Jaffa

- **Fields:** armour `AR_J_Morrigan` (EARLIEST LEGACY DATA); skin_tint -52773120; rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 95-1: spawn it in world 1300 and look at it -> Morrigan armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 95-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 95-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 95-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 96 Naga Jaffa

- **Fields:** armour `AR_J_Naga` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 96-1: spawn it in world 1300 and look at it -> Naga armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 96-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 96-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 96-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 97 Praxis Jaffa

- **Fields:** armour `AR_J_Praxis` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 97-1: spawn it in world 1300 and look at it -> Praxis armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 97-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 97-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 97-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 98 Praxis Jaffa 2

- **Fields:** armour `AR_J_Praxis` (EARLIEST LEGACY DATA); part names `AR_JM_D*` (second Praxis set); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 98-1: spawn it in world 1300 and look at it -> Praxis armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 98-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 98-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 98-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 100 Standard Jaffa

- **Fields:** armour `AR_J_Standard` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 100-1: spawn it in world 1300 and look at it -> Standard armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 100-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 100-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 100-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 101 Savarog Jaffa

- **Fields:** armour `AR_J_Svarog` (EARLIEST LEGACY DATA); the name says Savarog, the package is `AR_J_Svarog` (name kept verbatim); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 101-1: spawn it in world 1300 and look at it -> Svarog armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 101-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 101-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 101-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 102 Tiki Jaffa

- **Fields:** armour `AR_J_Tiki` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 102-1: spawn it in world 1300 and look at it -> Tiki armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 102-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 102-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 102-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 111 Viking Jaffa

- **Fields:** armour `AR_J_Viking` (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 111-1: spawn it in world 1300 and look at it -> Viking armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 111-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 111-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 111-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

## Female Jaffa, unarmed

Body `BS_JaffaFemale` with `BS_JF_*_00` body parts; no weapon; set 390; event set 570; faction 10 (EARLIEST LEGACY DATA, seeds). The armour components come from the same `AR_J_<Style>` packages as the male rows and carry the **male `AR_JM_*` part names**; the female rows use the same armour set as their male style. Whether the female body renders these male meshes correctly is UNRESOLVED (NM-E11, NF-13); it is a seed fact, not a fix to make here. The female attack stance (`JF_Animation`) is not traced (UNRESOLVED, NM-C04).

### 112 Asian Jaffa Female

- **Fields:** armour `AR_J_Asian` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 112-1: spawn it in world 1300 and look at it -> Asian armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 112-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 112-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 112-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 113 Bull Jaffa Female

- **Fields:** armour `AR_J_Bull` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 113-1: spawn it in world 1300 and look at it -> Bull armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 113-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 113-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 113-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 114 Cat Jaffa Female

- **Fields:** armour `AR_J_Cat` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 114-1: spawn it in world 1300 and look at it -> Cat armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 114-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 114-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 114-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 115 Cobra Jaffa Female

- **Fields:** armour `AR_J_Cobra` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 115-1: spawn it in world 1300 and look at it -> Cobra armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 115-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 115-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 115-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 116 Croc Jaffa Female

- **Fields:** armour `AR_J_Croc` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 116-1: spawn it in world 1300 and look at it -> Croc armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 116-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 116-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 116-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 117 Demon Jaffa Female

- **Fields:** armour `AR_J_Demon` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 117-1: spawn it in world 1300 and look at it -> Demon armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 117-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 117-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 117-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 118 Dragon Jaffa Female

- **Fields:** armour `AR_J_Dragon` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 118-1: spawn it in world 1300 and look at it -> Dragon armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 118-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 118-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 118-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 119 Eagle Jaffa Female

- **Fields:** armour `AR_J_Eagle` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 119-1: spawn it in world 1300 and look at it -> Eagle armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 119-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 119-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 119-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 120 Falcon Jaffa Female

- **Fields:** armour `AR_J_Falcon` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 120-1: spawn it in world 1300 and look at it -> Falcon armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 120-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 120-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 120-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 121 Horse Jaffa Female

- **Fields:** armour `AR_J_Horse` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 121-1: spawn it in world 1300 and look at it -> Horse armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 121-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 121-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 121-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 122 Hyena Jaffa Female

- **Fields:** armour `AR_J_Hyena` with `AR_JM_*` part names (EARLIEST LEGACY DATA); no `WP_HandToHand_1A`, unlike 92; female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 122-1: spawn it in world 1300 and look at it -> Hyena armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 122-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 122-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 122-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 123 Jackal Jaffa Female

- **Fields:** armour `AR_J_Jackal` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 123-1: spawn it in world 1300 and look at it -> Jackal armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 123-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 123-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 123-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 124 Mayan Jaffa Female

- **Fields:** armour `AR_J_Mayan` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 124-1: spawn it in world 1300 and look at it -> Mayan armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 124-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 124-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 124-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 125 Morrigan Jaffa Female

- **Fields:** armour `AR_J_Morrigan` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 125-1: spawn it in world 1300 and look at it -> Morrigan armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 125-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 125-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 125-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 126 Naga Jaffa Female

- **Fields:** armour `AR_J_Naga` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 126-1: spawn it in world 1300 and look at it -> Naga armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 126-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 126-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 126-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 127 Praxis Jaffa 2 Female

- **Fields:** armour `AR_J_Praxis` with `AR_JM_*` part names (EARLIEST LEGACY DATA); part names `AR_JM_D*` (as 98); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 127-1: spawn it in world 1300 and look at it -> Praxis armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 127-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 127-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 127-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 128 Praxis Jaffa 1 Female

- **Fields:** armour `AR_J_Praxis` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 128-1: spawn it in world 1300 and look at it -> Praxis armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 128-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 128-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 128-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 129 Standard Jaffa Female

- **Fields:** armour `AR_J_Standard` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 129-1: spawn it in world 1300 and look at it -> Standard armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 129-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 129-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 129-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 130 Svarog Jaffa Female

- **Fields:** armour `AR_J_Svarog` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 130-1: spawn it in world 1300 and look at it -> Svarog armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 130-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 130-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 130-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 131 Tiki Jaffa Female

- **Fields:** armour `AR_J_Tiki` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 131-1: spawn it in world 1300 and look at it -> Tiki armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 131-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 131-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 131-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 138 Viking Jaffa Female

- **Fields:** armour `AR_J_Viking` with `AR_JM_*` part names (EARLIEST LEGACY DATA); female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 138-1: spawn it in world 1300 and look at it -> Viking armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 138-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 138-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 138-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 139 Clothed Jaffa Female 1

- **Fields:** armour `AR_JF_Clothing00` with `AR_JM_*` part names (EARLIEST LEGACY DATA); only 4 armour parts, still `AR_JM_*` names; female display UNRESOLVED (NM-E11); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 139-1: spawn it in world 1300 and look at it -> Clothing00 armour on the Jaffa female body, any missing or misplaced part recorded, no T-pose (NF-13, NF-07); 139-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 139-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 139-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

## Ra Jaffa variants

Male body, `AR_J_Ra` armour, no weapon, set 390, event set 570, faction 10 (EARLIEST LEGACY DATA). 144 matches 99 part for part; 142 swaps in the `RG102` and `RH101` parts and 143 the `RH101` part. 143 and 144 have name text; 99 and 142 have none. The names "Ra's Officer" and "Ra's Jaffa" do not by themselves prove a different ability (no client template-to-ability table, NM-E01), so they keep set 390 like the rest.

### 99 Ra Jaffa

- **Fields:** armour `AR_J_Ra`, base parts (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 99-1: spawn it in world 1300 and look at it -> Ra armour on the Jaffa male body, no weapon mesh, no T-pose (NF-13, NF-07); 99-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 99-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 99-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 142 Ra Jaffa 2

- **Fields:** armour `AR_J_Ra` with `RG102` and `RH101` parts (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 142-1: spawn it in world 1300 and look at it -> Ra armour with the RG102 and RH101 parts, no T-pose (NF-13, NF-07); 142-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 142-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 142-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15).

### 143 Ra's Officer

- **Fields:** armour `AR_J_Ra` with the `RH101` part; `name_id` 8920 (EARLIEST LEGACY DATA); whether an officer had another attack is UNRESOLVED (NM-E01 has no source); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 143-1: spawn it in world 1300 and look at it -> Ra armour with the RH101 part, name text 8920 over the head, no T-pose (NF-13, NF-07); 143-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 143-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 143-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 143-5: target it -> the target frame shows name text 8920 (NM-A13 for the frame itself).

### 144 Ra's Jaffa

- **Fields:** armour `AR_J_Ra`, same parts as 99; `name_id` 7455 (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** none
- **Acceptance:** 144-1: spawn it in world 1300 and look at it -> Ra armour as 99, name text 7455 over the head, no T-pose (NF-13, NF-07); 144-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 144-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 144-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 144-5: target it -> the target frame shows name text 7455 (NM-A13 for the frame itself).

## Debug Area Jaffa (world 1300 test layout)

Rows from `entity_templates_debug_area_npcs.sql`: body `BS_JaffaMale`, no weapon, set 390, event set 570, faction 10 (EARLIEST LEGACY DATA; `completion-matrix-debug-area.md` lines 37-39). They exist to test patrol, leash and assist (NF-22, NM-F01..F07); the radius columns are the behaviour to preserve. Combat set 390 is the same NR-33b assignment (registry § B7).

### 1340 DebugArea - Patroller

- **Fields:** armour as 100 (`AR_J_Standard`); `name_id` 7405; no wander, leash, aggro or assist column set (EARLIEST LEGACY DATA); patrol route UNRESOLVED (NM-F packets); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** its patrol test role (NF-22); the patrol path itself is owned by the NM-F packets.
- **Acceptance:** 1340-1: spawn it in world 1300 and look at it -> Standard armour on the Jaffa male body, name text 7405, no weapon mesh, no T-pose (NF-13, NF-07); 1340-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 1340-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 1340-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 1340-5: stay out of range -> it keeps its patrol or idle behaviour and does not attack.

### 1342 DebugArea - Leash test

- **Fields:** armour `AR_J_Svarog`; `name_id` 7406; `leash_distance` 15.0, `aggro_radius` 12.0 (EARLIEST LEGACY DATA, seed); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** leash 15.0 and aggro 12.0 (the test purpose); do not change them in an audit fix.
- **Acceptance:** 1342-1: spawn it in world 1300 and look at it -> Svarog armour on the Jaffa male body, name text 7406, no weapon mesh, no T-pose (NF-13, NF-07); 1342-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 1342-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 1342-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 1342-5: pull it and keep backing away until it is more than 15 m from its spawn (it must break off by 20 m at the latest) -> it drops the fight and returns to its spawn; 1342-6: approach to 12 m but not closer -> it aggros at about 12 m, not before.

### 1343 DebugArea - Assist trio

- **Fields:** armour `AR_J_Jackal`; skin_tint -52773120; `name_id` 7509; `aggro_radius` 6.0, `assist_radius` 10.0; three spawns (EARLIEST LEGACY DATA); rest as the group.
- **Assignment:** set 390 = {733}, STRONGLY INFERRED; `registry/ability-evidence.md` set 390 row (line 171) and per-set note (lines 251-253).
- **Preserve:** aggro 6.0 and assist 10.0 across its three spawns (the test purpose).
- **Acceptance:** 1343-1: spawn it in world 1300 and look at it -> Jackal armour on the Jaffa male body, name text 7509, no weapon mesh, no T-pose (NF-13, NF-07); 1343-2: walk into its aggro range -> it runs to the player and attacks unprompted with 733 Fists Melee AA (NF-14); 1343-3: take a hit -> fist damage and a `Fists Melee AA` combat-log line, no firearm effects (NF-11, NF-12); 1343-4: kill it -> death plays, no attack after death, respawn after the spawn timer (NF-03, NF-15); 1343-5: attack one of the three -> the other two within 10 m join the fight.

## Open items for later packets

- Female stance set and the female display of `AR_JM_*` armour: NM-C04 follow-up and NM-E11 (NF-13, NF-07).
- Effect of `WP_HandToHand_1A` on 92: needs client package or binary evidence (NM-C04, NM-E11).
- Hit reaction and stop distance: NM-C11 and NM-B04 (Z14 rows 15 and 8).
- Live rows for every template except 82: NM-G04.
- Any per-template ability other than 733 (for example Ra's Officer 143) needs evidence NM-E01 did not find; until then set 390 stands (NF-14).
