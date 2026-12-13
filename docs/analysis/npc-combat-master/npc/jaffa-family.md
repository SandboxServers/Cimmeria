# The Jaffa family, member by member (NM-D32)

Type: analysis (RE dossier). Packet NM-D32. Feeds NM-D10 (staff bolt change list) and the NM-M01 per-NPC templates.
Answers the addendum's Observation 2.5 and §16 (`evidence/lomiada-addendum-2026-12-01.txt` lines 99 and 1319): for each Jaffa variant, what each attack is meant to show, and a staff bolt only where the evidence supports one.

Every result here is a desk result. **Not tested in game** unless a row quotes a UAT row by number. Nothing was patched, launched or copied from the client; client facts are cited by package, export number and name only.

## How to read this file

- Evidence classes (C2): ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED.
- Status labels follow the source audits (Verified static, Known limitation, Unresolved). TEST ONLY / NOT TESTED LIVE applies to every row unless a UAT row is named.
- Searches carry a C15 class and name the tree read. "Client tree" means the read-only cooked tree the source packets used (NM-C08, NM-E03a/b); this packet opened no client file itself and relies on those packets' reads.
- Seed citations are `file:line` from the source audits, which read the worktree seeds at the E2 wave (#2137 on main).
- Variant means a group of templates that share body, armour family, weapon and ability set. The mapping table in the last section puts every template id of the four audit files into exactly one variant.

## Sources read in this packet

| Source | What it gave |
|---|---|
| `re/staff-projectile.md` (NM-C08) §1-§8 | The staff bolt asset chain C1-C14, target chain T1-T4, hypotheses H1-H4, travel table |
| `audit/jaffa.md` (NM-E03a) | 36 templates: staff set 4, Unas, neutral |
| `audit/jaffa-set390.md` (NM-E03b) | 50 templates: set 390 unarmed |
| `audit/jaffa-lineup.md` | Lineup clones in `entity_templates_debug_area_lineup.sql` |
| `audit/jaffa-passive-1.md` | Preserve-passive Jaffa rows |
| `registry/roster-defects-jaffa.md`, `registry/assignment-proposals-jaffa*.md` | Open defects and blocked proposals (OD-8a Gb1/Gb2) |
| `registry/bindings-humanoid.md` lines 20-67 | AnimSet and hit-sequence bindings for staff and unarmed Jaffa |
| `db/resources/Abilities/Seed/abilities.sql` lines 381, 388, 1452, 4797, 5119 | Rows for abilities 1652, 1654, 584, 733, 710 |

## The three attacks a hostile Jaffa can hold

Every Jaffa template in the four audits that can attack holds ability set 4, set 390 or no set (`audit/jaffa.md` §Shared facts; `audit/jaffa-set390.md` §Facts shared). No other set is bound to a Jaffa template in those files.

| Ability | Seed row | Kind | Event set (caster / effect) | Evidence class |
|---|---|---|---|---|
| 584 Staff Auto Attack | `abilities.sql:1452`: `is_ranged` true, cooldown 3, effect 646, velocity 100, event set 3, position FRONT | ranged single target | 3 → seq 3 `KIS-abilities_human.KIS-SA_Sing_Source` (KIS export 2614); effect 646 → set 262 → seq 263 `KIS-SA_Sing_Target` (export 2620) | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED static (Kismet, NM-C08 §2) |
| 710 Staff Melee AA | `abilities.sql:5119`: melee, cooldown 2, effect 736, event set 300 | melee | 300 → seq 346 `KIS-SA_Melee_Source`; effect 736 → set 301 → seq 348-352 `KIS-SA_Melee_Target` | EARLIEST LEGACY DATA (row); Kismet names ORIGINAL CLIENT VERIFIED static, chain not traced (NM-C08 §8) |
| 733 Fists Melee AA | `abilities.sql:4797`: melee, range 0, cooldown 2, effect 774, event set 300 | melee | 300 → seq 346 (same melee source sequence as 710) | EARLIEST LEGACY DATA (row); set 390 binding STRONGLY INFERRED (NR-33a/b, D-NR6) |

Set 4 = {584, 710} is an EARLIEST LEGACY DATA set row, and the same pair is bound on 204 staff items (`items_event_sets.sql`, H09). Set 390 = {733}.
The server fallback `NPC_DEFAULT_ABILITY` 592 Pistol Shot (`crates/cell-combat/src/cell/combat/threat/aggro.rs:116`) is not used for an empty-set Jaffa since D-NC13/NR-15; Unas and 1333 are pinned as hold-fire rows with no set by the roster test list `HOLD_FIRE` in `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/hold_fire.rs` (tests at lines 71 and 103; `audit/jaffa.md:306-308`). CURRENT CIMMERIA IMPLEMENTATION.

### What the staff shot is meant to show (ability 584)

From NM-C08 §2, ORIGINAL CLIENT VERIFIED static unless marked:

1. Muzzle flash: `SpawnEmitter` #2032 at bone `Muzzle`, effect `WFX-SerpentStaffMuzzleFlash` (KD exports 596/597/468), sound `staff_plasma_4a/atk/sing` with lead 0.15 s.
2. Travelling bolt: `SpawnEmitter` #2033 at `Muzzle`, particle `VFX-Weapons.Jaffa.WFX-SerpentStaffTracer` (KD export 546 `JF-Tracer_Staff_Plasma_4A`, key `Standard` in ComponentSlotData #785), aimed at the target's `Center` socket (#1035, #1751), life = distance / 10000 UU/s (#3049 FloatValue 10000.0, labelled 'velocity'), minimum 0.04 s (#2278/#3050). That is 100 m/s.
3. Impact on the target: KD export 77 `WFX-ExploPlasmaSmall` (0.222), sound `staff_plasma_4a/atk/hit`, hit flag `showHitPfx` #4129, sound delay `SpeedSoundDelay` #2621.

So the original design shows a visible travelling plasma bolt, not a hitscan tracer and not a muzzle flash alone. ORIGINAL CLIENT VERIFIED (static) for the design and the asset names.
Why the UAT saw sound and no bolt: the bolt emitter reads variable `pfxDart`, which `SetObject` #1713 copies over the tracer variable #3619; nothing in SGW.exe or the seeds sets `pfxDart`, and `CompareObject` #2362 skips the bolt when it is Null (H2, STRONGLY INFERRED, prime suspect). H1 (target-side ammo rewrite), H3 (short bolt life) and H4 (no `Muzzle` socket on the mesh) stay UNRESOLVED (NM-C08 §3).

### What the melee attacks are meant to show (abilities 710, 733)

- 710: a staff swing from `JM_Animation` / `StaffMelee` `sMAttack1`..`sMAttack3` (`bindings-humanoid.md:20,40`), STRONGLY INFERRED (stance routing is UNRESOLVED, `goauld-and-unas-combat-evidence.md` open question 1). Melee Kismet 346/348-352 not traced, so its sound and impact effect are UNRESOLVED.
- 733: an unarmed strike from `JM_Animation` / `Hand2Hand` `sMAttack1`..`sMAttack4` (`bindings-humanoid.md:24,46`), STRONGLY INFERRED for the male body. No Jaffa-body unarmed Kismet exists; the only unarmed melee Kismet is `KD_WP-Human` `HM-Hand2Hand_Melee_*`. C15: not found by the searches performed (NM-E03b, client tree `KD_WP-*`).
- Neither melee attack has a projectile. There is nothing to draw between the bodies.

## V1 Staff Jaffa, standard armour (set 4)

- **Templates and spawns:** 34 SGC Jaffa `entity_templates.sql:81` (spawn 14361, world 58 rows `spawnlist.sql:125,127`); 35 SGC Ba'al Jaffa `:46` (spawns 13210, 13339); 206 Angry Jaffa `:805`; 207 Jaffa Volunteer `:817`; 208 Free Jaffa Attacker `:827` (spawn 13336); 440 Loth'ta `entity_templates_dakara_e1.sql:73` (speaker 781, spawn 8007); 442 Jaffa Captain `:92`; 444 Free Jaffa Warrior `:110`. Source `audit/jaffa.md` lines 71-147. EARLIEST LEGACY DATA (rows), Harset H11 for 206-208.
- **Body and weapon:** `BS_JaffaMale`, standard Jaffa armour, component `WP-Jaffa.WP_Staff_Plasma_4A`. EARLIEST LEGACY DATA.
- **Abilities and attack type:** 584 ranged staff bolt; 710 staff melee. 206 (non-combat role) and 207 (ally role) are not proved (`audit/jaffa.md:102,110`), UNRESOLVED.
- **Ranged attack:** projectile (travelling bolt `WFX-SerpentStaffTracer`), plus muzzle flash and impact as above. ORIGINAL CLIENT VERIFIED static; runtime gap H2.
- **Animation, sound, effect:** melee `StaffMelee sMAttack1..3`; ranged `StaffRanged` sequence names not traced (`audit/jaffa.md:52`); hits `sHit/cHit/sHitC/cHitC`, no `sHitS/cHitS` (`bindings-humanoid.md:41`); death not traced (`audit/jaffa.md:53,89`). UNRESOLVED where not named.
- **Tester evidence:** 34 at spawn 14361, UAT P16 F5: shot sound heard, no projectile, no hit (`audit/jaffa.md:83`). Known limitation.
- **Intent:** a staff user who opens at range with a slow visible bolt and closes to staff swings. Addendum line 228: the staff user should behave differently from the unarmed Jaffa. STRONGLY INFERRED.

## V2 Praxis Guard, Lieutenant and named Praxis Jaffa (set 4)

- **Templates and spawns:** 159 Praxis Jaffa Lieuternant `entity_templates.sql:394` (Castle row 119); 160 Praxis Jaffa Guard `:383`; 200 Mala'c `:743` (speaker 957, spawn 13333); 201 Lo'rak `:755`; 209 Anat's Royal Guard `:836`; 221 Petbe (hostile) `:851` (spawn 13337); 1371 Arena Praxis Jaffa `entity_templates_debug_area_combat.sql:28` (spawn 13601); 1380 Ref Praxis Jaffa Guard `entity_templates_debug_area_reference.sql:12` (spawn 14303); 1381 Ref Lieutenant `:14` (spawn 14304). Source `audit/jaffa.md` lines 148-253.
- **Body and weapon:** `BS_JaffaMale`, Praxis armour; Guard and Lieutenant differ only in shoulders and cape (`praxis-jaffa-lieutenant-ny08.md`, cited `bindings-humanoid.md:44`). No NPC-type data on the client side. Staff `WP_Staff_Plasma_4A`.
- **Abilities:** 584 and 710, as V1. EARLIEST LEGACY DATA (Harset H11 for 159, 160, 200, 201, 209, 221).
- **Ranged attack:** projectile, as V1. ORIGINAL CLIENT VERIFIED static.
- **Tester evidence:** UAT row 6, 1380 FAIL on ranged and damage sync, 1381 PASS (`audit/jaffa.md:237,247`). The same Kismet serves both, so the split is UNRESOLVED (candidate causes H1-H4, or timing); needs a retest. Ammo type differs between 34 (`Bullet_Default`) and 1380/1381 (NULL), but 1380 and 1381 match each other, so ammo does not explain the split (NM-C08 §1 S1).
- **Faction 3 rows:** 1371 (and 189 in V3) are faction 3; their response to a player is UNRESOLVED (`audit/jaffa.md:68`, NM-E14).
- **Intent:** same staff fighter as V1 in Praxis dress; the Lieutenant is not shown to fight differently. STRONGLY INFERRED (no rank-specific data found; C15 not searched exhaustively).

## V3 Praxis standoff Jaffa, no weapon (189)

- **Template and spawns:** 189 Castle_PraxisJaffa_Standoff `entity_templates.sql:660`, faction 3, use_cover, `spawnlist.sql:667-669`. Source `audit/jaffa.md` lines 180-191.
- **Body and weapon:** Praxis armour, no weapon component, yet set 4 (staff abilities). The audit calls it an equipment defect (`audit/jaffa.md:184`, NM-E11).
- **Ranged attack:** UNRESOLVED. With no staff there is no `Muzzle` bone source; the Kismet would still run, but the intent of a weaponless standoff Jaffa firing a staff bolt is unproved. C15: not searched exhaustively.
- **Intent:** a scripted standoff extra that takes cover. Whether it fights at all is UNRESOLVED.

## V4 Ra staff Jaffa (set 4)

- **Templates and spawns:** 202 Bra'hin `entity_templates.sql:762` (spawn 13335); 203 Ra's Jaffa Infiltrator `:771` (spawn 13334); 204 Ra's Former Jaffa `:783`; 205 Suspicious Jaffa `:794`; 1406 Debug Area Ra's Jaffa `entity_templates_debug_area_lords.sql:32` (spawn 13856). Source `audit/jaffa.md` lines 254-301.
- **Body, weapon, abilities, ranged attack:** Ra armour on `BS_JaffaMale`, staff, 584 and 710; projectile as V1. EARLIEST LEGACY DATA (rows), ORIGINAL CLIENT VERIFIED static (Kismet).
- **Tester evidence:** none. NOT TESTED LIVE.
- **Intent:** as V1. STRONGLY INFERRED.

## V5 Bull Jaffa (82, set 390)

- **Template and spawn:** 82 Bull Jaffa, spawn 14363 (Z14). Source `audit/jaffa-set390.md` lines 44-54.
- **Body and weapon:** `BS_JaffaMale`, bull-styled armour, no weapon component; item 2699 "Fists" binds 733 (`bindings-humanoid.md:46`).
- **Abilities:** 733 Fists Melee AA only. Melee.
- **Ranged attack:** none. No bolt.
- **Animation, sound, effect:** `Hand2Hand sMAttack1..4`; hits `sHitS/cHitS/sHit` (`bindings-humanoid.md:47`); death not traced. Melee sound and impact UNRESOLVED (Kismet 346/348-352 not traced).
- **Tester evidence:** the only set-390 template with tester evidence: 17 rows PASS, row 8 stop distance FAIL, target frame and hit animation intermittent (`uat-row-map-1.md` lines 190-215, cited `audit/jaffa-set390.md`). Handoff 9.7 reports the fist animation worked in one live session.
- **Intent:** a brawler who walks up and punches. STRONGLY INFERRED.

## V6 Hyena Jaffa, HandToHand (92, set 390)

- **Template:** 92 Hyena Jaffa. Source `audit/jaffa-set390.md` lines 55-65.
- **Weapon:** the only Jaffa carrying `WP-Human.WP_HandToHand_1A`. EARLIEST LEGACY DATA (seed). Whether the human hand-to-hand Kismet (`KD_WP-Human HM-Hand2Hand_Melee_*`) is meant to drive the Jaffa body is UNRESOLVED.
- **Abilities and ranged attack:** 733, melee, no bolt.
- **Intent:** as V5, possibly with a visible hand weapon. UNRESOLVED.

## V7 Male styled Jaffa, unarmed (set 390)

- **Templates:** 83 Asian, 84 Cat, 85 Cobra, 86 Croc, 87 Demon, 88 Dragon, 89 Eagle, 90 Falcon, 91 Horse, 93 Jackal, 94 Mayan, 95 Morrigan, 96 Naga, 97 Praxis, 98 Praxis 2, 100 Standard, 101 Savarog, 102 Tiki, 111 Viking. Source `audit/jaffa-set390.md` lines 66-202. Mostly `name_id` NULL; world 1300 spawns.
- **Body, weapon, abilities:** `BS_JaffaMale`, styled armour, no weapon, 733 only. As V5.
- **Ranged attack:** none. No bolt.
- **Tester evidence:** none. NOT TESTED LIVE.
- **Intent:** armour-style variety for the unarmed brawler. STRONGLY INFERRED.

## V8 Female Jaffa, unarmed (set 390)

- **Templates:** 112 Asian F, 113 Bull F, 114 Cat F, 115 Cobra F, 116 Croc F, 117 Demon F, 118 Dragon F, 119 Eagle F, 120 Falcon F, 121 Horse F, 122 Hyena F, 123 Jackal F, 124 Mayan F, 125 Morrigan F, 126 Naga F, 127 Praxis 2 F, 128 Praxis 1 F, 129 Standard F, 130 Svarog F, 131 Tiki F, 138 Viking F, 139 Clothed Jaffa Female 1. Source `audit/jaffa-set390.md` lines 203-360.
- **Body:** `BS_JaffaFemale` wearing male `AR_JM_*` parts (audit-flagged appearance question).
- **Abilities and ranged attack:** 733, melee, no bolt.
- **Animation:** the female `JF_Animation` `Hand2Hand` set is not traced; UNRESOLVED.
- **Intent:** female counterpart of V7. STRONGLY INFERRED.

## V9 Ra unarmed Jaffa, including the Officer (set 390)

- **Templates:** 99 Ra Jaffa, 142 Ra Jaffa 2, 143 Ra's Officer (name 8920), 144 Ra's Jaffa (name 7455). Source `audit/jaffa-set390.md` lines 361-392.
- **Abilities and ranged attack:** 733, melee, no bolt. An officer fighting with fists, while the V4 Ra rank-and-file carry staffs, is a possible assignment defect; no defect is filed in `registry/roster-defects-jaffa-set390.md` for it. UNRESOLVED; C15 not searched exhaustively.

### V9 verdict for 143 and 144 (NM-J52, D-NM110)

Docs-only classification. Evidence read: the seeds, the registry and audit docs named below. Not checked: the local client copy (no client file was opened), Ghidra, the lab, the live client, and an exhaustive sweep of mission and dialog seeds for a kill-target or script reference to templates 143 and 144.

| Fact | Label | Source |
|---|---|---|
| Both templates exist in the original-derived template seed with name text (143 name 8920, 144 name 7455), `AR_J_Ra` armour, no weapon component, ability set 390, faction 10 | EARLIEST LEGACY DATA | `db/resources/Entities/Seed/entity_templates.sql` lines 328 and 340; [audit/jaffa-set390.md](../audit/jaffa-set390.md) line 363 |
| Their only placements are spawns 13363 and 13364, world 1300 Debug Area enemy gallery, `aggression_override` 3 (neutral), respawn 20 s. No other spawn row references either template | CURRENT CIMMERIA IMPLEMENTATION | `db/resources/Worlds/Seed/spawnlist_debug_area_npcs.sql` lines 121-122; a seed-wide search of `db/resources` for `template_id` 143 and 144 found these two rows only |
| The gallery places every faction-10 template by rule (D-DA9), so a placement there says nothing about retail use | CURRENT CIMMERIA IMPLEMENTATION | header of `spawnlist_debug_area_npcs.sql`; [debug-area README](../../debug-area/README.md) D-DA9 |
| 144 shares name text 7455 with 203 "Ra's Jaffa Infiltrator", a staffed set-4 hostile enemy that the roster ties to the mission 1343 kill wave | EARLIEST LEGACY DATA | [registry/jaffa-roster-a.md](../registry/jaffa-roster-a.md) lines 58 and 96 |
| 143 and 144 differ from 99 only by name text (and 143's `RH101` head); 144 matches 99 part for part; the original data gives all four the same missing weapon | EARLIEST LEGACY DATA | [audit/jaffa-set390.md](../audit/jaffa-set390.md) line 363 |
| No source links a template id to a kit; the officer name does not prove a different attack | UNRESOLVED | [re/jaffa-unarmed-variants.md](../re/jaffa-unarmed-variants.md) § 4 |

Verdicts (RECONSTRUCTED from the table; the evidence cannot separate the options with certainty):

| Template | Verdict | Reason |
|---|---|---|
| 143 Ra's Officer | `genuine reference` | The row is original data, unarmed in the original, and no source says the officer was ever armed or fought. Preserve as is: set 390, no weapon, name 8920. D-NM110 recommends keeping today's look and labelling it (`addendum-8-gate.md` line 118) |
| 144 Ra's Jaffa | `genuine reference` | Same: the unarmed row is original data. Its shared name text with staffed 203 is a hint, not proof, that retail armed this name; the staffed form already exists as 203 |

Counter-evidence, so the owner can override: the only placements are test spawns, no spawn outside the test layout places either template (mission and dialog references were not searched exhaustively), and Ra rank-and-file carry staffs. If the owner wants them as soldiers, that is a new authored assignment (RECONSTRUCTED, set 4 plus the Praxis staff component as 189 gets in NM-J51), not a restoration. Consequence: NM-J53 is skipped for both templates unless the owner overrides this verdict. The open item 6 below stays open as an owner choice, not a defect.

## V10 Debug Area behaviour rows (set 390)

- **Templates:** 1340 DebugArea - Patroller; 1342 Leash test (leash 15, aggro 12); 1343 Assist trio (aggro 6, assist 10). Source `audit/jaffa-set390.md` lines 393-417. CURRENT CIMMERIA IMPLEMENTATION (test layout, world 1300).
- **Abilities and ranged attack:** 733, melee, no bolt. These rows test patrol, leash and assist, not presentation.

## V11 Unas, male and female (no set)

- **Templates and spawns:** male 105-110 Unas_1..6 (spawns 13365-13370), `AR_J_Unas` on `BS_JaffaMale`; female 132-137 Unas 1..6 Female (spawns 13393-13398), male `AR_JM_U*` parts on `BS_JaffaFemale`. Source `audit/jaffa.md` lines 302-432.
- **Abilities:** none; the server holds fire (CURRENT CIMMERIA IMPLEMENTATION). Mission text says Unas throw explosives (EARLIEST LEGACY DATA for intent) but names no ability (`docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` lines 204, 243, 266).
- **Ranged attack:** UNRESOLVED. An explosive throw would be a thrown projectile, not a staff bolt; no ability, Kismet or asset is found. C15: not found by the searches performed (NR-07, client tree).
- **Decision:** blocked, OD-8a Gb1 (male) and Gb2 (female) (`registry/assignment-proposals-jaffa.md`).

## V12 Neutral Jaffa (1333, no set)

- **Template and spawns:** 1333 DebugArea - Neutral Jaffa `entity_templates_debug_area_npcs.sql:32`, faction 10, spawns 13206, 13207. Source `audit/jaffa.md` lines 433-448.
- **Weapon and abilities:** none; holds fire. Ranged attack: none. Decision blocked, OD-8a Gb1.

## V13 Lineup clones

`entity_templates_debug_area_lineup.sql`. Each clone takes the presentation of its source template; the source mapping is RECONSTRUCTED by name match (`audit/jaffa-lineup.md`).

| Clone ids | Source variant |
|---|---|
| 1453 (→34) | V1 |
| 1486 (→160), 1488 (→200), 1492 (→221), 1494 (→1371) | V2 |
| 1489 (→202), 1490 (→203) | V4 |
| 1491 (→206) | V1 |
| 1455 (→82) | V5 |
| 1465 (→92) | V6 |
| 1472 (→99) | V9 |
| 1456-1464, 1466-1471, 1473-1475, 1482 | V7 (male styled; one-to-one per `audit/jaffa-lineup.md`) |
| 1483 (→142), 1484 (→143) | V9 |
| 1497-1516, 1523, 1524 | V8 (female, →112-139) |

No clone adds an ability. Attack presentation is the source variant's.

## V14 Passive and non-combat Jaffa

From `audit/jaffa-passive-1.md` (faction 1, passive-current-unknown, no combat): 30 Teal'c, 54 Moh'Katan, 59 Bra'tak, 154 and 155 (DO NOT USE), 163 Petbe, 441 Rak'nor, 1452, 1454, 1476-1481 (Unas lineup), 1485, 1487, 1493 Training Dummy L1, 1495 (no template), 1496, 1517-1522, 1525, 2306 Ras'nor, 2307 Sick Nine Peaks Warrior, 2309 Jaffa Non Combatant, 63801 Bra'tac, 63802 Teal'c, 63808 Jaffa Trainer, 63831-63842 (vendors), 63861 Free Jaffa Warrior.
No attack is assigned, so none is shown. Whether any of these should fight (for example 63861 Free Jaffa Warrior, or 1476-1481 as Unas) is UNRESOLVED and out of scope.

## V15 Jaffa pets (outside the four audits, listed for the ranged table)

351 Jaffa Soldier holds 584, 710 and 1652; 352 Jaffa Prime holds 584, 710 and 1654 (`bindings-humanoid.md:64-67`). They are player pets, not audit rows; they appear here only so the closing table covers every Jaffa ranged ability.

- 1652 Jaffa: Double Blast (`abilities.sql:381`): ranged, max range 3000, effect 2015, event set 3, the same caster set as 584. It would play the same Sing_Source bolt. STRONGLY INFERRED (shared event set; the effect 2015 target chain is not traced).
- 1654 Prime: Focus Degeneration (`abilities.sql:388`): `is_ranged` true, max range 0, effect 4086, no event set. Nothing on the caster side names a visual. UNRESOLVED.

## NM-M01 template fields per variant

`U` = not established. Stats come from the template rows in the cited seed lines (EARLIEST LEGACY DATA or CURRENT CIMMERIA IMPLEMENTATION per audit). Turning, locomotion and aggro presentation are not traced for any Jaffa (U).

| Field | V1/V2/V4 staff | V3 189 | V5-V10 unarmed | V11/V12 no set | V13 | V14 |
|---|---|---|---|---|---|---|
| Identity, role | staff Jaffa; faction 10 rows aggro, faction 1 rows engage only when made hostile (`audit/jaffa.md:67-69`), faction 3 UNRESOLVED | standoff extra, U | hostile brawler | Unas / neutral, hold fire | clone of source | passive, no combat |
| Appearance, equipment | armour family + `WP_Staff_Plasma_4A` | Praxis, no weapon | styled armour, no weapon (92 HandToHand) | `AR_J_Unas` / none | source | per audit |
| Animation inventory | `StaffMelee sMAttack1..3`; `StaffRanged` U; hits `sHit/cHit/sHitC/cHitC`; death U | U | `Hand2Hand sMAttack1..4` (male); female U; death U | U | source | n/a |
| Abilities, execution, timing | 584 ranged, 3 s; 710 melee, 2 s; bolt travel distance/100 m/s | set 4, U | 733 melee, 2 s | none | source | none |
| Sound | `staff_plasma_4a/atk/sing` (lead 0.15), `/atk/hit`; melee U | U | U | U | source | n/a |
| Effects, attach, end | muzzle flash at `Muzzle`; bolt `Muzzle`→`Center`, life = travel time; hit `WFX-ExploPlasmaSmall` 0.222 | U | none found | none | source | n/a |
| Issue rows | `roster-defects-jaffa.md` 34, 1380, 1381, section rows | 189 rows | none filed (set 390) | Gb1, Gb2 | none | none |

## C17 stage table

Only stage 1 is reached by this packet. Stage 3 (original behaviour statically verified) is reached for the staff bolt design by NM-C08, not by this packet, and is cited, not claimed. Stages 4-10 blank: nothing implemented, packaged, loaded or played.

| Variant | 1 Research | 2 Asset | 3 Static | 4-10 |
|---|---|---|---|---|
| V1, V2, V4 (584) | 2026-12-01, this file | 2026-12-01, NM-C08 §2 (asset names, static) | 2026-12-01, NM-C08 §2 (Kismet C1-C14) | blank |
| V1, V2, V4 (710) | 2026-12-01, this file | blank | blank | blank |
| V3 | 2026-12-01, this file | blank | blank | blank |
| V5-V10 (733) | 2026-12-01, this file | blank | blank | blank |
| V11, V12 | 2026-12-01, this file | blank | blank | blank |
| V13 | 2026-12-01, this file | blank | blank | blank |
| V14 | n/a: no combat assigned | n/a | n/a | n/a |

## Searches (C15)

| Search | Tree read | Class |
|---|---|---|
| Staff bolt particle and Kismet for 584 | client tree, `KIS-abilities_human`, `KD_WP-Jaffa` (NM-C08) | confirmed original asset |
| Setter for `pfxDart` | SGW.exe strings, seeds NVP (NM-C08) | not found by the searches performed |
| `Muzzle` socket on the Jaffa staff mesh | client tree (NM-C08 H4) | not searched exhaustively |
| `StaffRanged` attack sequence names | `JM_Animation` (bindings-humanoid) | not searched exhaustively |
| Jaffa death set | `JM_Animation`, `JF_Animation` | not searched exhaustively |
| Jaffa-body unarmed Kismet | client tree `KD_WP-*` (NM-E03b) | not found by the searches performed |
| Unas explosive throw ability or asset | seeds, client tree (NR-07) | not found by the searches performed |
| Other ability sets on Jaffa templates | the four audits; `abilities.sql` for 584, 710, 733, 1652, 1654 | confirmed missing from the inspected sources |
| Rank-specific Lieutenant or Officer behaviour | seeds, `praxis-jaffa-lieutenant-ny08.md` | not searched exhaustively |
| Jaffa pain and death vox (NM-C16, audit row 4) | `KD_VOX-Human`, `animSFX_avatar.fev` `VOX` group, `BS_JaffaMale`, both cooked event paks; QA, launcher and Editor trees byte-identical (static read, not tested in the game) | absent-verified for a Jaffa vox (only `hm1`-`hm4`); the ED dialog `.fsb` banks are not searched exhaustively ([audit § NM-C16 batch 1](../worknotes/known-limitation-audit.md#nm-c16-batch-1-content-level-re-search-p0-rows-game-archaeology-specialist-2026-12-05)) |

## Template to variant map (D32-1)

| Audit file | Template ids | Variant |
|---|---|---|
| `jaffa.md` | 34, 35, 206, 207, 208, 440, 442, 444 | V1 |
| `jaffa.md` | 159, 160, 200, 201, 209, 221, 1371, 1380, 1381 | V2 |
| `jaffa.md` | 189 | V3 |
| `jaffa.md` | 202, 203, 204, 205, 1406 | V4 |
| `jaffa.md` | 105-110, 132-137 | V11 |
| `jaffa.md` | 1333 | V12 |
| `jaffa-set390.md` | 82 | V5 |
| `jaffa-set390.md` | 92 | V6 |
| `jaffa-set390.md` | 83-91, 93-98, 100-102, 111 | V7 |
| `jaffa-set390.md` | 112-131, 138, 139 | V8 |
| `jaffa-set390.md` | 99, 142, 143, 144 | V9 |
| `jaffa-set390.md` | 1340, 1342, 1343 | V10 |
| `jaffa-lineup.md` | 1453, 1455-1475, 1482-1484, 1486, 1488-1492, 1494, 1497-1516, 1523, 1524 | V13 |
| `jaffa-passive-1.md` | every row listed in V14 | V14 |

## Closing table for NM-D10 (D32-2)

Every ranged ability a Jaffa holds, plus the melee and no-set cases so NM-D10 does not add a bolt where none belongs.

| Ability | Holders | Verdict | Evidence class | Basis |
|---|---|---|---|---|
| 584 Staff Auto Attack | V1, V2, V4, V13 staff clones, pets 351/352 | `bolt` | ORIGINAL CLIENT VERIFIED (static design and assets); runtime blocker H2 STRONGLY INFERRED | NM-C08 §2: `SpawnEmitter` #2033 `WFX-SerpentStaffTracer`, 100 m/s; UAT P16 F5 saw none |
| 584 on 189 | V3 | UNRESOLVED | UNRESOLVED | set 4 with no staff component; intent unproved (`audit/jaffa.md:184`) |
| 1652 Jaffa: Double Blast | pet 351 | `bolt` | STRONGLY INFERRED | event set 3, the same caster Kismet as 584; effect 2015 not traced |
| 1654 Prime: Focus Degeneration | pet 352 | UNRESOLVED | UNRESOLVED | flagged ranged, no event set, range 0 |
| 710 Staff Melee AA | V1-V4 | `no bolt` | EARLIEST LEGACY DATA | melee row, event set 300 |
| 733 Fists Melee AA | V5-V10, V13 unarmed clones | `no bolt` | EARLIEST LEGACY DATA (row); set binding STRONGLY INFERRED | melee row, event set 300 |
| Unas explosive throw (no ability) | V11 | UNRESOLVED | EARLIEST LEGACY DATA for intent only | mission text; no ability or asset found |
| none (1333, V14) | V12, V14 | `no bolt` | CURRENT CIMMERIA IMPLEMENTATION | no ability; hold fire or passive |

## Open items

1. Prove H2 (`pfxDart` Null) on the live client before NM-D10 picks D0 (NM-C12). Owner NM-D10 / NM-C12.
2. Explain the 1380 FAIL / 1381 PASS split on UAT row 6. Owner NM-E08.
3. Trace `StaffRanged` sequence names, the Jaffa death set and the melee Kismet 346/348-352 (sound and impact). Owners NM-E08, NM-E15, NM-E13.
4. Decide 189's weapon and whether it fights (NM-E11, NM-E14).
5. Unas attack decision (OD-8a Gb1/Gb2).
6. Ra's Officer 143 on fists while Ra rank-and-file carry staffs: possible assignment defect, not yet filed.
7. Trace effect 2015 (1652) and the visual for 1654.
