# Binding registry: mechanical combat bodies (NM-C02)

Status of this document: documentation only. Nothing here is live-verified. Every claim about in-game behaviour is `TEST ONLY / NOT TESTED LIVE`. No client file was copied; only names, package paths, export names, offsets, durations and short property values are quoted.

Scope: the 18 Mechanical rows of the completion matrix (`completion-matrix-world.md` L138-145 and `completion-matrix-debug-area.md` L112-121). Full rows for bodies 4, 69, 70, 77, 78 and 81; pointer rows for the rest; Titan 79 and 1570 point at `re/titan-restoration.md` (NM-D06).

## Conventions

- **Evidence classes** (letters in the `classes` column, in field order 1-10): O ORIGINAL CLIENT VERIFIED, L EARLIEST LEGACY DATA, C CURRENT CIMMERIA IMPLEMENTATION, S STRONGLY INFERRED, R RECONSTRUCTED, U UNRESOLVED.
- **Export numbers** are the bracket index that `tools/upk_parser.py --exports` prints. Where a number is taken from the earlier NR-06 and hit-name notes (`upk_info`, 0-based), it is marked `(NR-06)` or `(hit names)`. The two numbering sources were not reconciled; NM-C13 must re-read an export by name before it copies a row.
- **Durations** are `SequenceLength` in seconds and `NumFrames`, from the notes named in section 1. No universal delay is used anywhere in this registry (D-NM5, D-NM6). Timing comes from each animation; where the impact offset is not in the notes, field 7 is `UNRESOLVED (NM-C08)`.
- **Fields** (contract C5): f1 package and export; f2 skeleton or body type; f3 animation name; f4 AnimTree node; f5 original event or ability; f6 server sequence and parameters; f7 expected timing; f8 actual client playback; f9 missing links; f10 proposed correction.

## 1 Sources

Read in this order (O, then L, then C):

1. `docs/reverse-engineering/findings/mechanical-and-other-creature-assets.md` (NR-06): package inventory (§1), per-sequence lengths and frames (§2), stances (§4), Kismet exports (§3), cooked abilities and candidate pairings (§5-6). Lengths and frames below are copied from its §2 tables.
2. `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (NM-C05): hit `SequenceName` values and node names for 78 and 81.
3. `docs/reverse-engineering/findings/creature-oneshot-activation.md` (NY-54c): the one-shot cache rule (§ 1.3) and the fact that the Ancient Drone tree has no sequence-list player. Cited, not redone.
4. `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md` and `git show npc-combat-master/d1-integration:docs/analysis/npc-combat-master/worknotes/nm-d03-pru.md` (NM-D03): the PRU ability 221 path, event set 802 and sequence 1866 (`event_sets_sequences.sql:3193`), and the missing melee animation (UNRESOLVED).
5. `git show npc-combat-master/a1-integration:docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md` (NM-A05): Beacon 3510 is a persistent effect (effect 9180, `pulse_count` 1). This covers the effect lifecycle, not the Beacon's animation.
6. Seeds (C): `db/resources/Events/Seed/creature_v2_events.sql` (NR-27a/b: sequences 3120-3124 use `sAnimOneShot` with `useAnims` 1), `event_sets_sequences.sql`, `sequences.sql`, `sequences_nvp.sql`.
7. Parser check for this packet (read only, client tree untouched): `tools/upk_parser.py --exports 99999` on `MOB_Goauld_Drone.upk`, `MOB_BattleWalker.upk` and `MOB_StraegisBeacon.upk`. Each has one export of class `SGWAnim_SequenceListPlayer`: Goauld drone `MOB_GoauldDrone_AnimTree.SGWAnim_SequenceListPlayer` at [132]; BattleWalker `MOB_BattleWalker_AnimTree.SGWAnim_SequenceListPlayer` at [240]; Beacon `MOB_StraegidBeacon_AnimTree.SGWAnim_SequenceListPlayer` at [34]. Their sequence lists were not decoded in this packet.

Not available: `docs/analysis/npc-combat-master/re/titan-restoration.md` (NM-D06, not in this tree; the Titan rows point at it only).

## 2 Registry table

Columns: template, body, attack or reaction, f1 to f10, `verdict`, `classes`.

### 2.1 Template 4, Prisoner retrieval unit, `MOB_CA_DroneTank`

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | MOB_CA_DroneTank (`BS_MOB_DroneFlyer`) | attack, ability 221 (set 2) | `MOB_CA_DroneTank.upk`; `Flyer_Animset` (40) has no attack; `Tank_Animset` `sFire` export 34 | `MOB_DroneFlyer00`; `CADRoneFlyer` (260) | `sFire` (Tank only, 2.400 s) | not decoded | `Mul_CA-DroneFlyerEnergyShock` export 50 (SE 2, KeyName `EnergyShock`) | event set 802; sequence 1866 (`event_sets_sequences.sql:3193`, existing seed row) | `sFire` length 2.400 s; frames and impact offset `UNRESOLVED (NM-C08)` | ability 221 cast observed by NM-D03; melee animation not shown | no melee animation for the flyer | none: the row already exists in the seed | server-row-possible | O O O U O C S U U R |
| 4 | MOB_CA_DroneTank | hit | `Flyer_Animset` `sHit` export 31; `Tank_Animset` `sHitC` export 38 | as above | `sHit` / `sHitC` | not decoded | `Mul_CA-Hit_EnergyShock` export 52 (SE 7, KeyName `EnergyShock`); hooks 52-55 | event set 803 (`hitDamage = EnergyShock`, seed) | length not recorded; `UNRESOLVED (NM-C08)` | not observed | which hit name plays is not decoded | none: the row already exists in the seed | server-row-possible | O O O U O C U U U R |
| 4 | MOB_CA_DroneTank | death | `Flyer_Animset` `sDeath1` export 29 (2.167 s), `sDeath2` 30 | as above | `sDeath1` | not decoded | `Mul_CA-DroneFlyerDeath` export 49 (SE 15, KeyName `Death`) | template event set 570 (seed, `Death` Kismet) | 2.167 s; frames not recorded | not observed | none for the row itself | none | server-row-possible | O O O U O L S U U R |

Pointer rows: 145 and 1564 `same body as 4`; 1563 `same body as 4, no combat binding` (`BS_MOB_DroneTank`, no set); 1562 `no combat binding, no template (matrix row 1562)` (`MOB_AN_Android`: the package holds an empty 44-byte AnimSet stub and no AnimTree, NR-06 §1).

### 2.2 Templates 69 and 1396, Malfunctioning Drone, `MOB_Goauld_Drone`

Rows written once under 69. Set 373: ability 1216. 1396 gets `same body and set as 69`.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 69 | MOB_Goauld_Drone (`BS` `MOB_Goauld_Drone`, three stances) | attack, ability 1216 (set 373) | `MOB_Goauld_Drone.upk`; `Combat` `Attack1` export 25 (0.800 s), `Attack2` export 26 (1.167 s) | `MOB_Goauld_Drone00`; no `BodyParticles` | `Attack1` / `Attack2` | `SGWAnim_SequenceListPlayer` [132] (`MOB_GoauldDrone_AnimTree`); list not decoded | `MOB_Goauld_Drone_Sing_Plasma` export 48 (SE 2, `singBeam`, anim `Attack2`) | no sequence row read for 1216. Candidate row in the NR-27 form: `sAnimOneShot` = `Attack2`, `useAnims` = 1 (pattern of `creature_v2_events.sql` 3120-3124); id assigned by NM-C13 | `Attack2` 1.167 s; frames and impact offset `UNRESOLVED (NM-C08)` | not observed | the player's sequence list [132] and the body's `KismetData` are undecoded | decode the list of [132] to see whether `Attack2` is reachable | unresolved | O O O U O U S U U U |
| 69 | MOB_Goauld_Drone | hit | `Combat` `Hit` export 24 (1.333 s); `Relaxed` `Hit` export 38 | as above | `Hit` | [132] (not decoded) | none decoded: `KismetData` (MOB_Goauld_Drone00) undecoded (NR-06 §3) | template event set 570 (generic, seed) | 1.333 s; frames and impact offset `UNRESOLVED (NM-C08)` | not observed | body hit hook unknown | decode `KismetData` of `MOB_Goauld_Drone00` | unresolved | O O O U U L S U U U |
| 69 | MOB_Goauld_Drone | death | `Combat` `sDeath1` export 29, `sDeath2` 30 (2.333 s) | as above | `sDeath1` | [132] (not decoded) | `Death_MOB_Goauld_Drone` export 46 (SE 15, KeyName `Death`) | template event set 570 (seed) | 2.333 s; frames not recorded | not observed | none for the row itself | none | server-row-possible | O O O U O C S U U R |

1396 row: `same body and set as 69`.

### 2.3 Template 70, BattleWalker, `MOB_BattleWalker`

Set 375: abilities 1216, 1186. The BattleWalker has its own package (NR-06 §2). Its `BodyComponent` has only the six `KD_MOBs` hooks (NR-06 §3).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 70 | MOB_BattleWalker (`BS_MOB_BattleWalker`) | melee, ability 1186 `Drone Strike` (set 300, RECONSTRUCTED) | `MOB_BattleWalker.upk`; `BattleWalker_Anim` `MAttack` export 36 | `MOB_BattleWalker00` | `MAttack` | `SGWAnim_SequenceListPlayer` [240] (not decoded) | none: `KD_MOBs` only | none read | 1.100 s, 33 frames; impact offset `UNRESOLVED (NM-C08)` | not observed | the body has no attack hook; [240] undecoded | decode [240] for `MAttack` | unresolved | O O O U U U S U U U |
| 70 | MOB_BattleWalker | ranged, abilities 1216 / 1174 (candidate, RECONSTRUCTED) | `RAttack1` export 41 (2.100 s, 63 frames), `RAttack2` 42 (2.933 s, 88), `RAttack3` 35 (3.000 s, 90) | as above | `RAttack1-3` | [240] | none: `KD_MOBs` only | none read | as listed; impact offsets `UNRESOLVED (NM-C08)` | not observed | which ability plays which name is not decoded | decode [240] | unresolved | O O O U U U S U U U |
| 70 | MOB_BattleWalker | turret attack (not in set 375) | `BattleWalker_Turret_Anim` `sRAttack1` export 46 (3.167 s, 95 frames) | `MOB_BattleWalker00` (turret AnimSet) | `sRAttack1` | not in `BodyStances` | none | none | 3.167 s; impact offset `UNRESOLVED (NM-C08)` | not observed | whether the server or client selects the turret AnimSet is undecoded | decode the mode switch (`sRtoT` 44, `sTtoR` 45) | unresolved | O O O U U U S U U U |
| 70 | MOB_BattleWalker | hit | `BattleWalker_Anim` `cHit` export 37 (0.833 s, 25 frames) | as above | `cHit` | [240] | `KD_MOBs` `MOB-Hit` (import) | template event set 570 (seed) | 0.833 s; impact offset `UNRESOLVED (NM-C08)` | not observed | body hit hook is the generic import; the link is not decoded | decode [240] | unresolved | O O O U O L S U U U |
| 70 | MOB_BattleWalker | death | `BattleWalker_Anim` `sDeath1` export 40 (4.733 s, 142 frames), pose `sDeath1Pose` 38 | as above | `sDeath1` | [240] | `KD_MOBs` `MOB-Death` (import) | template event set 570 (seed, `Death` key) | 4.733 s; frames 142 | not observed | none for the row itself | none | server-row-possible | O O O U O C S U U R |

Pointer rows: 1569 `same body as 70` (lineup; set 375 kept from the matrix row).

### 2.4 Template 77, Straegis Beacon, `MOB_StraegisBeacon`

Set 386: ability 3510. The ability is a persistent effect (NM-A05: effect 9180, `pulse_count` 1, damage `HealthDamage` 16 and `FocusDamage` 80 as placeholders, D-NM16). The Beacon's animation names were not read in this packet.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 77 | MOB_StraegisBeacon | attack, ability 3510 (persistent) | `MOB_StraegisBeacon.upk` has `SGWAnim_SequenceListPlayer` [34] (`MOB_StraegidBeacon_AnimTree`); animation names not read | not read | not read | [34] | ability 3510 (seed; effect 9180) | not read | `UNRESOLVED (NM-C08)` | effect lifecycle only: NM-A05 cases 1-5 | the animation of 3510 is undecoded | decode the Beacon AnimSet and [34] | unresolved | O U U U L U U U U U |
| 77 | MOB_StraegisBeacon | hit | not read in this packet | not read | not read | [34] | none read | not read | `UNRESOLVED (NM-C08)` | not observed | every field after f1 | read the Beacon AnimSet and the Kismet | unresolved | U U U U U U U U U U |
| 77 | MOB_StraegisBeacon | death | not read in this packet | not read | not read | [34] | none read | template event set 570 (seed) | `UNRESOLVED (NM-C08)` | not observed | every field after f1 | read the Beacon AnimSet and the Kismet | unresolved | U U U U U L U U U U |

Pointer rows: 1568 `same body as 77`.

### 2.5 Template 78, Straegis Fighter, `MOB_StraegisFighter`

Set 385: ability 221 (the same ability and event set 802 as the PRU, seed). Hit names from NM-C05.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 78 | MOB_StraegisFighter | attack, ability 221 (set 385) | `MOB_StraegisFighter.upk`; name `sBeamShoot` in AnimSet `Generic` (58); export not read | `MOB_StraegisFighter00_00` (60) | `sBeamShoot` | `Playback` [1753] `SGWAnim_SequenceListPlayer`, list not decoded | ability 221 (event set 802, seed) | event set 802; sequence 1866 (seed) | `UNRESOLVED (NM-C08)` | not observed | [1753] list undecoded | decode [1753] | unresolved | O O O U L C U U U U |
| 78 | MOB_StraegisFighter | hit | `sHit` export 55; `sHitC` export 56 | as above | `sHit` / `sHitC` | [1753] | none decoded | not read | `UNRESOLVED (NM-C08)` | not observed | which hit name the node reaches (NM-C05 open item 1) | decode [1753] | unresolved | O O O U U U U U U U |
| 78 | MOB_StraegisFighter | death | `sDeath1` in AnimSet `Generic` (name from NM-C05 list; export not read) | as above | `sDeath1` | [1753] | not decoded | not read | `UNRESOLVED (NM-C08)` | not observed | as the hit row | decode [1753] and the Kismet | unresolved | O O O U U U U U U U |

Pointer rows: 1567 `same body as 78`.

### 2.6 Template 81, Ancient Drone, `MOB_AncientDrone`

Set 374: abilities 1216, 1209. The package has no `SGWAnim_SequenceListPlayer` export (NR-06 §1, NY-54c § 1.3). Its AnimTree holds four `AnimNodeSequence` exports 15-18 (`Idle1` 16, `Idle2_Idle` 17, `run` 18; export 15 has no name) (hit names, NM-C05).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 81 | MOB_AncientDrone (`MOB_AncientDrone_BS`, no `BodyStances`) | melee, ability 1209 (set 374; set 300 `Drone Melee AA` RECONSTRUCTED) | `MOB_AncientDrone.upk`; `AncientDrone_Anim` `mAttack1` export 22 (2.133 s, 64 frames) | `MOB_AncientDrone_BC` (34) | `mAttack1` | no player; nodes 15-18 play no attack name | 1209 (RECONSTRUCTED) | none | 2.133 s; impact offset `UNRESOLVED (NM-C08)` | not played (no node) | no node in the package plays `mAttack1`; the body has no Kismet link (undecoded) | `none fits: needs a new export`: `SGWAnim_SequenceListPlayer` under `MOB_AncientDrone_AnimTree` (33); the architect rules (D-NM27) | client-patch | O O O O R U S U O R |
| 81 | MOB_AncientDrone | ranged, ability 1216 (set 374) | `RAttack1` export 23 (2.167 s, 65 frames) | as above | `RAttack1` | as above | 1216 (RECONSTRUCTED) | none | 2.167 s; impact offset `UNRESOLVED (NM-C08)` | not played | as above | `none fits: needs a new export` (same node; K08) | client-patch | O O O O R U S U O R |
| 81 | MOB_AncientDrone | hit | `Hit` export 28 (0.200 s, 6 frames); `Hit2` export 25 (0.733 s, 22 frames) | as above | `Hit` / `Hit2` | none plays a hit name | none read | none | 0.200 s / 0.733 s; impact offset `UNRESOLVED (NM-C08)` | not played; NY-53l open item 2 | which of `Hit` and `Hit2` a hit links to is undecoded | `none fits: needs a new export` (same node as the attack rows; K08) | client-patch | O O O O U U S U O R |
| 81 | MOB_AncientDrone | death | `Death1` export 26 (2.467 s, 74 frames); `Death2` 27 (3.433 s, 103 frames) | as above | `Death1` / `Death2` | as above | none read | template event set 570 (seed) | see NM-C10 | not played | owned by NM-C10 (`work-packets-c2.md`) | see NM-C10 | unresolved | O O O O U L S U O U |

Pointer rows: 1566 `same body as 81`.

### 2.7 Titan rows (79 and 1570)

One row per behaviour; the verdict is the pointer text, as the spec gives it.

| template | body | attack or reaction | verdict | classes |
|---|---|---|---|---|
| 79 | MOB_StraegisTitan | attack, 3500-3503 | `see re/titan-restoration.md (NM-D06)` | U |
| 79 | MOB_StraegisTitan | hit | `see re/titan-restoration.md (NM-D06)` | U |
| 79 | MOB_StraegisTitan | death | `see re/titan-restoration.md (NM-D06)` | U |
| 1570 | MOB_StraegisTitan | attack, 3500-3503 | `see re/titan-restoration.md (NM-D06)` | U |
| 1570 | MOB_StraegisTitan | hit | `see re/titan-restoration.md (NM-D06)` | U |
| 1570 | MOB_StraegisTitan | death | `see re/titan-restoration.md (NM-D06)` | U |

## 3 Client-patch edits

Form: `| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | K packet | evidence class |`.

| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | K packet | evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | MOB_AncientDrone.upk | MOB_AncientDrone.MOB_AncientDrone_AnimTree.SGWAnim_SequenceListPlayer | new export; parent `MOB_AncientDrone_AnimTree` (33, NR-06 base) | sequence list (`Sequences`) | absent | absent | `mAttack1`, `RAttack1`, `Hit`, `Hit2` (names only; the wiring is not decided here) | none fits: needs a new export (node class `SGWAnim_SequenceListPlayer`, parent the AnimTree; D-NM27 says extend K01 through `crates/upk/src/patcher/object_clone.rs` or record a limitation) | NM-K08 | O (absence) / R (the wanted names) |

No other body needs an edit: the Goauld drone, BattleWalker and Beacon already have a player export; the PRU and Fighter attack and hit rows are seed rows.

## 4 Missing resources

- `MOB_GoauldDrone_AnimTree` list [132]: the sequence list is not decoded (needed for 69 attack and hit).
- `MOB_BattleWalker_AnimTree` list [240]: not decoded (needed for 70 melee, ranged, hit).
- `MOB_StraegidBeacon_AnimTree` list [34] and the Beacon AnimSet: not read (77 attack, hit, death).
- `MOB_StraegisFighter.upk` `Playback` list [1753] (NM-C05 open item 1).
- `MOB_Goauld_Drone00` `KismetData`, `BodyParticles` and `BodySounds`: undecoded (NR-06 §3).
- `MOB_AncientDrone` Kismet: no `ComponentKismetData` in the export list (NM-C05 open item 2).
- `docs/analysis/npc-combat-master/re/titan-restoration.md` (NM-D06): not in this tree.
- Template 1562 (`MOB_AN_Android`): no template and no AnimTree (NR-06 §1).

## 5 Open items

1. Decode the sequence lists of [132] (Goauld drone), [240] (BattleWalker), [34] (Beacon) and [1753] (Fighter). Each decides whether a server row can reach its attack or hit names.
2. Decode the Goauld drone `KismetData` to say whether ability 1216 or the `singBeam` hook (export 48) is the attack path.
3. Decide D-NM27 for template 81 (new export or limitation). The K packet is NM-K08.
4. Probe lines for NM-V03 (D-NM25). These need a live read and are not guesses here:
   - `TEST ONLY / NOT TESTED LIVE`: on the Goauld drone, does a server row with `sAnimOneShot` `Attack2` play `Attack2` through [132]?
   - `TEST ONLY / NOT TESTED LIVE`: on the Ancient Drone, does a hit play `Hit` or `Hit2`, or nothing?
   - `TEST ONLY / NOT TESTED LIVE`: on the BattleWalker, does the server or the client select the turret AnimSet?
5. The C3 id-block check is in `registry/id-block-check.md`; its collisions, if any, are listed under that document's open items and in the report.
