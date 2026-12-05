# Binding registry: mechanical combat bodies (NM-C02)

Status of this document: documentation only. Nothing here is live-verified. Every claim about in-game behaviour is `TEST ONLY / NOT TESTED LIVE`. No client file was copied; only names, package paths, export names, offsets, durations and short property values are quoted.

Scope: the 18 Mechanical rows of the completion matrix (`completion-matrix-world.md` L138-145 and `completion-matrix-debug-area.md` L112-121). Full rows for bodies 4, 69, 70, 77, 78 and 81; pointer rows for the rest; Titan 79 and 1570 point at `re/titan-restoration.md` (NM-D06).

## Conventions

- **Evidence classes** (letters in the `classes` column, in field order 1-10): O ORIGINAL CLIENT VERIFIED, L EARLIEST LEGACY DATA, C CURRENT CIMMERIA IMPLEMENTATION, S STRONGLY INFERRED, R RECONSTRUCTED, U UNRESOLVED.
- **Export numbers** are 0-based, the `[N]` index that `tools/upk_parser.py --exports` prints; NR-06 and NM-C05 use the same base (checked on the Ancient Drone, BattleWalker, Goauld drone and Beacon packages). Re-read an export by name before copying a row.
- **Durations** are `SequenceLength` in seconds and `NumFrames`, from the notes named in section 1. No universal delay is used anywhere in this registry (D-NM5, D-NM6). Timing comes from each animation; where the impact offset is not in the notes, field 7 is `UNRESOLVED (NM-C08)`.
- **Fields** (contract C5): f1 package and export; f2 skeleton or body type; f3 animation name; f4 AnimTree node; f5 original event or ability; f6 server sequence and parameters; f7 expected timing; f8 actual client playback; f9 missing links; f10 proposed correction.
- **One-shot rule** (STRONGLY INFERRED, NY-54c § 1.3 and § 5): a `sAnimOneShot` row plays through the `Playback` sequence-list player only when the BodySet lists `Playback` in `CachedNodeNames`. Every `server-row-possible` attack row below rests on it; none is tested live.

## 1 Sources

Read in this order (O, then L, then C):

1. `docs/reverse-engineering/findings/mechanical-and-other-creature-assets.md` (NR-06): package inventory (§1), per-sequence lengths and frames (§2), stances (§4), Kismet exports (§3), cooked abilities and candidate pairings (§5-6). Lengths and frames below are copied from its §2 tables.
2. `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (NM-C05): hit `SequenceName` values and node names for 78 and 81.
3. `docs/reverse-engineering/findings/creature-oneshot-activation.md` (NY-54c): the one-shot cache rule (§ 1.3, § 5; rows 189-203) and the fact that the Ancient Drone tree has no sequence-list player. Cited, not redone.
4. `docs/reverse-engineering/findings/pru-scavdog-attack-anims.md` and `git show npc-combat-master/d1-integration:docs/analysis/npc-combat-master/worknotes/nm-d03-pru.md` (NM-D03): the PRU ability 221 path, event set 802, sequences 1866 and 2894, and the missing melee animation (UNRESOLVED).
5. `git show npc-combat-master/a1-integration:docs/analysis/npc-combat-master/worknotes/nm-a05-effect-lifecycle.md` (NM-A05): Beacon 3510 is a persistent effect (effect 9180, `pulse_count` 1). This covers the effect lifecycle, not the Beacon's animation.
6. Seeds (C): `db/resources/Events/Seed/creature_v2_events.sql` (NR-27a/b: sequences 3120-3124 use `sAnimOneShot` with `useAnims` 1), `event_sets_sequences.sql`, `sequences.sql`, `sequences_nvp.sql`.
7. `docs/reverse-engineering/findings/straegis-fighter-beacon-hostile.md` (NR-41c §1-2): Beacon and Fighter animation sets. `docs/reverse-engineering/findings/hit-reaction-pipeline.md` § 1-2: the target templates read the hit KD key from the attacker's `Weapon` slot.
8. Parser check (read only, client tree untouched): `tools/upk_parser.py --exports 99999` on `MOB_Goauld_Drone.upk`, `MOB_BattleWalker.upk` and `MOB_StraegisBeacon.upk`. Each has one `SGWAnim_SequenceListPlayer`: Goauld drone [132], BattleWalker [240], Beacon [34]; the Fighter's `Playback` player is [1753]. Review 1 read each player's properties: they carry only `NodeName` = `Playback`, so there is no sequence list to decode. The BodySet `CachedNodeNames` decides playback: `[Playback]` on Goauld drone [45], BattleWalker [55], Beacon [24], Fighter [61] and drone tank [48]; absent on `BS_MOB_DroneFlyer` [47] and `MOB_AncientDrone_BS` [35].

Titan rows point at [re/titan-restoration.md](../re/titan-restoration.md) (NM-D06).

## 2 Registry table

Columns: template, body, attack or reaction, f1 to f10, `verdict`, `classes`. Field 8 (actual client playback) is `U` on every row: nothing here was observed live.

### 2.1 Template 4, Prisoner retrieval unit, `MOB_CA_DroneTank`

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 | MOB_CA_DroneTank (`BS_MOB_DroneFlyer`) | attack, ability 221 (set 2) | `MOB_CA_DroneTank.upk`; `Flyer_Animset` (40) has no attack sequence (NR-06 §2) | `MOB_DroneFlyer00`; `CADRoneFlyer` (260) | none (the flyer has no attack animation; `sFire` is the tank body's, template 1563) | BodySet `BS_MOB_DroneFlyer` [47] has no `CachedNodeNames`, so a `sAnimOneShot` row would not play on this body | `Mul_CA-DroneFlyerEnergyShock` export 50 (SE 2, KeyName `EnergyShock`) | existing seed rows, no new row: event set 802 -> sequence 1866 (event_id 1001, `KIS-abilities_human.KIS-SA_Beam_Source`, `beamWeapon` = `EnergyShock`) and 2894 (event_id 1002, `KIS-abilities_human.KIS-SA_Effect_Source`, `sfx1` = `abil_hum/statecast/interupt`) | UNRESOLVED (NM-C08): no sequence length; the beam hook plays | ability 221 cast observed by NM-D03; melee animation not shown | no melee animation for the flyer | none: no one-shot row (`BS_MOB_DroneFlyer` has no `CachedNodeNames` and `Flyer_Animset` has no attack sequence); no client patch (a cached `Playback` would have no clip to play) | server-row-possible | O O O O O C U U S R |
| 4 | MOB_CA_DroneTank | hit | `Flyer_Animset` `sHit` export 31 | as above | `sHit` | BodySet `BS_MOB_DroneFlyer` [47] has no `CachedNodeNames`, so a `sAnimOneShot` row would not play on this body | `Mul_CA-Hit_EnergyShock` export 52 (SE 7, KeyName `EnergyShock`); hooks 52-55 | none: the attacker's `Weapon`-slot KD key names the hit clip (hit-reaction-pipeline.md § 1-2); event set 803 is the PRU beam on its target, not this row | length not recorded; `UNRESOLVED (NM-C08)` | not observed | hit reaction comes from the attacker's `Weapon`-slot KD key (`Hit`, `HitMelee`, `HitBurst`), whose entry names cHit/sHit; the `Playback` player does not select it (hit-reaction-pipeline.md § 1-2) | none | unresolved | O O O O O U U U S U |
| 4 | MOB_CA_DroneTank | death | `Flyer_Animset` `sDeath1` export 29 (2.167 s), `sDeath2` 30 | as above | `sDeath1` | not decoded | `Mul_CA-DroneFlyerDeath` export 49 (SE 15, KeyName `Death`) | existing seed rows, no new row: event set 570 -> sequence 1104 (event_id 5001, `KIS-abilities_human.Death`; `event_sets_sequences.sql`, `sequences.sql`; no NVPs) | 2.167 s; frames not recorded | not observed | none for the row itself | none | server-row-possible | O O O U O C S U U R |

Pointer rows: 145 and 1564 `same body as 4`; 1563 `same body as 4, no combat binding` (`BS_MOB_DroneTank`, no set); 1562 `no combat binding, no template (matrix row 1562)` (`MOB_AN_Android`: the package holds an empty 44-byte AnimSet stub and no AnimTree, NR-06 §1).

### 2.2 Templates 69 and 1396, Malfunctioning Drone, `MOB_Goauld_Drone`

Rows written once under 69. Set 373: ability 1216. 1396 gets `same body and set as 69`.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 69 | MOB_Goauld_Drone (`BS` `MOB_Goauld_Drone`, three stances) | attack, ability 1216 (set 373) | `MOB_Goauld_Drone.upk`; `Combat` `Attack1` export 25 (0.800 s), `Attack2` export 26 (1.167 s) | `MOB_Goauld_Drone00`; no `BodyParticles` | `Attack2` | `Playback` (player [132]; BodySet [45] `CachedNodeNames` = [Playback], 0-based) | `MOB_Goauld_Drone_Sing_Plasma` export 48 (SE 2, `singBeam`, anim `Attack2`) | sequences: event_id 1001, kismet_script_name `KIS-abilities_human.KIS-SA_Effect_Source` (shape of `creature_v2_events.sql` 3123/3124); sequences_nvp: `sAnimOneShot` = `Attack2`, `useAnims` = 1; pairing with ability 1216 RECONSTRUCTED; id 3130 assigned by NM-C13 to template 1396, none for 69 (D-NM13) | `Attack2` 1.167 s; frames and impact offset `UNRESOLVED (NM-C08)` | not observed | the body's `KismetData` is undecoded; that the one-shot reaches `Attack2` on this body rests on the cache rule (STRONGLY INFERRED) | new one-shot row pair per f6 (NM-C13); no client patch. Template 69 untouched (D-NM13); NM-C13 authored the 1396 row only (set 1620 / sequence 3130); TEST ONLY / NOT TESTED LIVE | server-row-possible | O O O O O R S U U R |
| 69 | MOB_Goauld_Drone | hit | `Combat` `Hit` export 24 (1.333 s); `Relaxed` `Hit` export 38 | as above | `Hit` | `Playback` (player [132]; BodySet [45] `CachedNodeNames` = [Playback], 0-based) | none decoded: `KismetData` (MOB_Goauld_Drone00) undecoded (NR-06 §3) | none: template event set 570 ("Players default event set") links sequence 1104 (Death) and the music sequences 2694-2707, no hit sequence | 1.333 s; frames and impact offset `UNRESOLVED (NM-C08)` | not observed | hit reaction comes from the attacker's `Weapon`-slot KD key (`Hit`, `HitMelee`, `HitBurst`), whose entry names cHit/sHit; the `Playback` player does not select it (hit-reaction-pipeline.md § 1-2) | decode `KismetData` of `MOB_Goauld_Drone00` | unresolved | O O O O U U S U U U |
| 69 | MOB_Goauld_Drone | death | `Combat` `sDeath1` export 29, `sDeath2` 30 (2.333 s) | as above | `sDeath1` | `Playback` (player [132]; BodySet [45] `CachedNodeNames` = [Playback], 0-based) | `Death_MOB_Goauld_Drone` export 46 (SE 15, KeyName `Death`) | existing seed rows, no new row: event set 570 -> sequence 1104 (event_id 5001, `KIS-abilities_human.Death`; `event_sets_sequences.sql`, `sequences.sql`; no NVPs) | 2.333 s; frames not recorded | not observed | none for the row itself | none | server-row-possible | O O O O O C S U U R |

1396 row: `same body and set as 69`. NM-C13 authors the 1396 attack row only: set 1620, sequence 3130 (template 69 untouched, D-NM13). TEST ONLY / NOT TESTED LIVE.

Pointer rows: 1565 `same body as 69`.

### 2.3 Template 70, BattleWalker, `MOB_BattleWalker`

Set 375: abilities 1216, 1186. The BattleWalker has its own package (NR-06 §2). Its `BodyComponent` has only the six `KD_MOBs` hooks (NR-06 §3). NY-54c rules template 70 "Server-only possible": a row must name a clip in its AnimSets.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 70 | MOB_BattleWalker (`BS_MOB_BattleWalker`) | melee, ability 1186 `Drone Strike` (set 300, RECONSTRUCTED) | `MOB_BattleWalker.upk`; `BattleWalker_Anim` `MAttack` export 36 | `MOB_BattleWalker00` | `MAttack` | `Playback` (player [240]; BodySet [55] `CachedNodeNames` = [Playback], 0-based) | none: `KD_MOBs` only | sequences: event_id 1001, kismet_script_name `KIS-abilities_human.KIS-SA_Effect_Source` (shape of `creature_v2_events.sql` 3123/3124); sequences_nvp: `sAnimOneShot` = `MAttack`, `useAnims` = 1; pairing with ability 1186 RECONSTRUCTED | 1.100 s, 33 frames; impact offset `UNRESOLVED (NM-C08)` | not observed | the body has no attack hook; playback rests on the cache rule (STRONGLY INFERRED) | new one-shot row pair per f6 (NM-C13); no client patch. Authored: NM-C13, set 1618 / sequence 3128; TEST ONLY / NOT TESTED LIVE | server-row-possible | O O O O U R S U U R |
| 70 | MOB_BattleWalker | ranged, ability 1216 (RECONSTRUCTED) | `RAttack1` export 41 (2.100 s, 63 frames); alternates `RAttack2` 42 (2.933 s, 88), `RAttack3` 35 (3.000 s, 90) | as above | `RAttack1` (alternates `RAttack2`, `RAttack3`) | `Playback` (player [240]; BodySet [55] `CachedNodeNames` = [Playback], 0-based) | none: `KD_MOBs` only | sequences: event_id 1001, kismet_script_name `KIS-abilities_human.KIS-SA_Effect_Source` (shape of `creature_v2_events.sql` 3123/3124); sequences_nvp: `sAnimOneShot` = `RAttack1`, `useAnims` = 1; pairing with ability 1216 RECONSTRUCTED | as listed; impact offsets `UNRESOLVED (NM-C08)` | not observed | 1174 candidate (NR-06 §5-6), not in set 375; playback rests on the cache rule (STRONGLY INFERRED) | new one-shot row pair per f6 (NM-C13); no client patch. Authored: NM-C13, set 1619 / sequence 3129; TEST ONLY / NOT TESTED LIVE | server-row-possible | O O O O U R S U U R |
| 70 | MOB_BattleWalker | turret attack (not in set 375) | `BattleWalker_Turret_Anim` `sRAttack1` export 46 (3.167 s, 95 frames) | `MOB_BattleWalker00` (turret AnimSet) | `sRAttack1` | not in `BodyStances` | none | none | 3.167 s; impact offset `UNRESOLVED (NM-C08)` | not observed | whether the server or client selects the turret AnimSet is undecoded | decode the mode switch (`sRtoT` 44, `sTtoR` 45) | unresolved | O O O U U U S U U U |
| 70 | MOB_BattleWalker | hit | `BattleWalker_Anim` `cHit` export 37 (0.833 s, 25 frames) | as above | `cHit` | `Playback` (player [240]; BodySet [55] `CachedNodeNames` = [Playback], 0-based) | `KD_MOBs` `MOB-Hit` (import) | none: template event set 570 ("Players default event set") links sequence 1104 (Death) and the music sequences 2694-2707, no hit sequence | 0.833 s; impact offset `UNRESOLVED (NM-C08)` | not observed | hit reaction comes from the attacker's `Weapon`-slot KD key (`Hit`, `HitMelee`, `HitBurst`), whose entry names cHit/sHit; the `Playback` player does not select it (hit-reaction-pipeline.md § 1-2) | none | unresolved | O O O O O U S U U U |
| 70 | MOB_BattleWalker | death | `BattleWalker_Anim` `sDeath1` export 40 (4.733 s, 142 frames), pose `sDeath1Pose` 38 | as above | `sDeath1` | `Playback` (player [240]; BodySet [55] `CachedNodeNames` = [Playback], 0-based) | `KD_MOBs` `MOB-Death` (import) | existing seed rows, no new row: event set 570 -> sequence 1104 (event_id 5001, `KIS-abilities_human.Death`; `event_sets_sequences.sql`, `sequences.sql`; no NVPs) | 4.733 s; frames 142 | not observed | none for the row itself | none | server-row-possible | O O O O O C S U U R |

Pointer rows: 1569 `same body as 70` (lineup; set 375 kept from the matrix row).

### 2.4 Template 77, Straegis Beacon, `MOB_StraegisBeacon`

Set 386: ability 3510. The ability is a persistent effect (NM-A05: effect 9180, `pulse_count` 1, damage `HealthDamage` 16 and `FocusDamage` 80 as placeholders, D-NM16). Animation names come from NR-41c §1-2 and were re-read with the parser. NM-D08 owns the 3510 presentation.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 77 | MOB_StraegisBeacon | attack, ability 3510 (persistent) | `MOB_StraegisBeacon.upk`; `Beacon_Anim` | not read | none: `Beacon_Anim` has 10 sequences (`Hit`, `Idle`, `Wakeup_PreBegin`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Deactivate_Idle`, `Deactivate_Begin`, `Activate`, `sDeath1`), none an attack (NR-08, NR-41c) | `Playback` [34]; BodySet [24] `CachedNodeNames` [Playback] | ability 3510 (seed; effect 9180) | none: no attack clip to name | `UNRESOLVED (NM-C08)` | effect lifecycle only: NM-A05 cases 1-5 | no attack sequence exists; no clip is invented from `Activate` or `Wakeup_*` | none | unresolved | O U O O L U U U U U |
| 77 | MOB_StraegisBeacon | hit | `Beacon_Anim` `Hit` export 11 | not read | `Hit` | `Playback` [34]; BodySet [24] `CachedNodeNames` [Playback] | none: no `Hit`-key KD; the weapon hit KD asks for sHit/cHit, which the Beacon lacks | none | 0.733 s, 22 frames; impact offset `UNRESOLVED (NM-C08)` | not observed | hit reaction comes from the attacker's `Weapon`-slot KD key (`Hit`, `HitMelee`, `HitBurst`), whose entry names cHit/sHit; the `Playback` player does not select it (hit-reaction-pipeline.md § 1-2) | none | unresolved | O U O O O U O U U U |
| 77 | MOB_StraegisBeacon | death | `Beacon_Anim` `sDeath1` export 20 | not read | `sDeath1` | `Playback` [34]; BodySet [24] `CachedNodeNames` [Playback] | `Death_MOB_StraegisBeacon` export 25 (SE 15, `Straegis-VFX.Str-BeaconDeath`, name `Bone_Heart`) | existing seed rows, no new row: event set 570 -> sequence 1104 (event_id 5001, `KIS-abilities_human.Death`; `event_sets_sequences.sql`, `sequences.sql`; no NVPs) | 1.700 s, 51 frames | not observed | none for the row itself | none | server-row-possible | O U O O O C O U U R |

Pointer rows: 1568 `same body as 77`.

### 2.5 Template 78, Straegis Fighter, `MOB_StraegisFighter`

Set 385: ability 221 (the same ability and event set 802 as the PRU, seed). Hit names from NM-C05; export numbers and lengths from a parser read in review 1.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 78 | MOB_StraegisFighter | attack, ability 221 (set 385) | `MOB_StraegisFighter.upk`; AnimSet `Generic` (58) `sBeamShoot` export 33 | `MOB_StraegisFighter00_00` (60) | `sBeamShoot` | `Playback` (player [1753]; BodySet [61] `CachedNodeNames` = [Playback], 0-based) | ability 221 (event set 802, seed); KD exports 68-72 `STR-Sing_Beam_DarkLight`, `_Gravity`, `_LifeForce`, `_QuickSilver`, `_WhiteLight` (the attack hooks) | sequences: event_id 1001, kismet_script_name `KIS-abilities_human.KIS-SA_Effect_Source` (shape of `creature_v2_events.sql` 3123/3124); sequences_nvp: `sAnimOneShot` = `sBeamShoot`, `useAnims` = 1; pairing with ability 221 RECONSTRUCTED | 2.433 s, 73 frames; impact offset `UNRESOLVED (NM-C08)` | not observed | the `STR-Sing_Beam_*` hook bodies are not read; playback rests on the cache rule (STRONGLY INFERRED) | new one-shot row pair per f6 (NM-C13); no client patch. Authored: NM-D07, set 1632 / sequence 3142 (replaces 1866 Beam_Source for t78; 1002 row 2894 kept); TEST ONLY / NOT TESTED LIVE. | server-row-possible | O O O O O R O U U R |
| 78 | MOB_StraegisFighter | hit | `sHit` export 55 (0.467 s, 14 frames); `sHitC` export 56 (1.367 s, 41 frames) | as above | `sHit` / `sHitC` | `Playback` (player [1753]; BodySet [61] `CachedNodeNames` = [Playback], 0-based) | none decoded | not read | 0.467 s / 1.367 s; impact offset `UNRESOLVED (NM-C08)` | not observed | hit reaction comes from the attacker's `Weapon`-slot KD key (`Hit`, `HitMelee`, `HitBurst`), whose entry names cHit/sHit; the `Playback` player does not select it (hit-reaction-pipeline.md § 1-2) | none | unresolved | O O O O U U O U U U |
| 78 | MOB_StraegisFighter | death | `sDeath1` export 34 (5.333 s, 160 frames) | as above | `sDeath1` | `Playback` (player [1753]; BodySet [61] `CachedNodeNames` = [Playback], 0-based) | `Death_MOB_StraegisFighter` export 62 (KD) | not read | 5.333 s, 160 frames | not observed | which sequence a death row reaches is not read | read the Kismet | unresolved | O O O O O U O U U U |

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

One row per behaviour; the verdict is the pointer text, as the spec gives it. The rows are pointer-only: f1-f10 are absent by design, and the ten `U` letters satisfy C02-2.

| template | body | attack or reaction | verdict | classes |
|---|---|---|---|---|
| 79 | MOB_StraegisTitan | attack, 3500-3503 | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |
| 79 | MOB_StraegisTitan | hit | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |
| 79 | MOB_StraegisTitan | death | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |
| 1570 | MOB_StraegisTitan | attack, 3500-3503 | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |
| 1570 | MOB_StraegisTitan | hit | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |
| 1570 | MOB_StraegisTitan | death | `see re/titan-restoration.md (NM-D06)` | U U U U U U U U U U |

## 3 Client-patch edits

K01 edits.json takes a 1-based export (or a Package.Group.Object path): add 1 to every 0-based number in this file before writing it into edits.json (the AnimTree 33 row below becomes "export": 34).

Form: `| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | K packet | evidence class |`.

| # | package | export path | export index and base | property | array index | value read | value wanted | K01 variant | K packet | evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | MOB_AncientDrone.upk | MOB_AncientDrone.MOB_AncientDrone_AnimTree.SGWAnim_SequenceListPlayer | new export; parent `MOB_AncientDrone_AnimTree` (33, 0-based) | sequence list (`Sequences`) | absent | absent | `mAttack1`, `RAttack1`, `Hit`, `Hit2` (names only; the wiring is not decided here) | none fits: needs a new export (node class `SGWAnim_SequenceListPlayer`, parent the AnimTree; D-NM27 says extend K01 through `crates/upk/src/patcher/object_clone.rs` or record a limitation) | NM-K08 | O (absence) / R (the wanted names) |

No other body needs an edit: the Goauld drone, BattleWalker, Beacon and Fighter BodySets cache `Playback`; the PRU flyer has no attack clip to cache (Known limitation, section 4).

## 4 Missing resources

- `MOB_Goauld_Drone00` `KismetData`, `BodyParticles` and `BodySounds`: undecoded (NR-06 §3).
- `MOB_StraegisFighter.upk` `STR-Sing_Beam_*` KD hook bodies (exports 68-72): not read.
- `MOB_AncientDrone` Kismet: no `ComponentKismetData` in the export list (NM-C05 open item 2).
- `docs/analysis/npc-combat-master/re/titan-restoration.md` (NM-D06).
- Template 1562 (`MOB_AN_Android`): no template and no AnimTree (NR-06 §1).
- `Flyer_Animset` (`MOB_CA_DroneTank.upk`, export 40): no attack sequence; `sFire` belongs to `Tank_Animset` (template 1563 body). Known limitation.

## 5 Open items

1. Decode the Goauld drone `KismetData` to say whether ability 1216 or the `singBeam` hook (export 48) is the attack path.
2. Decide D-NM27 for template 81 (new export or limitation). The K packet is NM-K08.
3. Probe lines for NM-V03 (D-NM25). Each new `server-row-possible` attack row rests on the STRONGLY INFERRED cache rule and needs a live read; none is a guess here:
   - `TEST ONLY / NOT TESTED LIVE`: on the Goauld drone, does a server row with `sAnimOneShot` `Attack2` play `Attack2` through `Playback`?
   - `TEST ONLY / NOT TESTED LIVE`: on the BattleWalker, does a `sAnimOneShot` `MAttack` row (ability 1186) play `MAttack`?
   - `TEST ONLY / NOT TESTED LIVE`: on the BattleWalker, does a `sAnimOneShot` `RAttack1` row (ability 1216) play `RAttack1`?
   - `TEST ONLY / NOT TESTED LIVE`: on the Straegis Fighter, does a `sAnimOneShot` `sBeamShoot` row (ability 221) play `sBeamShoot`?
   - `TEST ONLY / NOT TESTED LIVE`: on the Ancient Drone, does a hit play `Hit` or `Hit2`, or nothing?
   - `TEST ONLY / NOT TESTED LIVE`: on the BattleWalker, does the server or the client select the turret AnimSet?
4. The C3 id-block check is in `registry/id-block-check.md`; its collisions, if any, are listed under that document's open items and in the report.
