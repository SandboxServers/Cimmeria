# Binding registry: organic combat creatures (NM-C03)

Status of this document: documentation only. Nothing here is live-verified. Every claim about in-game behaviour is `TEST ONLY / NOT TESTED LIVE`. No client file was copied; only names, package paths, export names, offsets, durations and short property values are quoted.

Scope: Carnosaur 71, Lenny 73, AMBRat 74, Rhinolion 75, ScavDog 76 and Twilla Tree 80, the Lenny baby body (lineup 1557), the debug-area lineup copies 1554-1561, and a check of every pet and child template for a shared organic body (§ 2.8). Horden 72/1558 is a pointer row only (removed under D-NM12/D-NM9, NM-D04/NM-D14).

## Conventions

- **Evidence classes** (letters in the `classes` column, in field order 1-10): O ORIGINAL CLIENT VERIFIED, L EARLIEST LEGACY DATA, C CURRENT CIMMERIA IMPLEMENTATION, S STRONGLY INFERRED, R RECONSTRUCTED, U UNRESOLVED. Status labels are in the prose next to each claim.
- **Export numbers are 0-based** (`upk_info` / `tools/upk_parser.py` order), as in NR-05, NR-06, NC-05 and NM-C02. `re/oneshot-route.md` (NM-C01) is 1-based: its `#N` is this doc's `N-1`. Where both appear, the 1-based number is in brackets, `[N]`. Exception: the Kismet op numbers `#1444`, `op 1399` and `op 1412` are NM-C01's 1-based numbers (0-based: 1443, 1398, 1411), kept so they match `re/oneshot-route.md`; `#1362` and `#1389-#1392` are NY-54c's 0-based numbers.
- **Durations** are `SequenceLength` in seconds and `NumFrames`, copied from the findings in § 1. No universal delay is used (D-NM5, D-NM6). No organic body carries an `AnimNotify` (NR-05, NC-05, NR-06), so the impact offset is `UNRESOLVED (NM-C08)` on every attack row.
- **Fields** (contract C5): f1 package and export; f2 skeleton or body type; f3 animation name; f4 AnimTree node; f5 original event or ability; f6 server sequence and parameters; f7 expected timing; f8 actual client playback; f9 missing links; f10 proposed correction. Then `verdict` (`server-row-possible`, `client-patch`, `unresolved`) and `classes`.
- **One-shot rule** (STRONGLY INFERRED, NY-54c § 1.3): an op with `bSearchAnimTree` False plays nothing on a BodySet without `CachedNodeNames`. `KIS-SA_Effect_Source` ops #1389-#1392 have it False, so today's creature attack rows (sequences 3100, 3120-3122) play nothing on 71, 73, 75 and 76. NM-C01 replaces them with `KIS-abilities_human.KIS-superAbilityGeneral` op #1444 (NVP-fed, searches the tree).
- **Field 8** (actual client playback) is `U` on every row: nothing here was observed live.

## 1 Sources

1. `docs/reverse-engineering/findings/organic-creature-assets.md` (NR-05): Carnosaur, Rhinolion, AMBRat AnimSets, lengths, Kismet hooks, VFX packages, and the absent `BodyParticles`, `BodySounds`, notifies and audio banks. Cited for all absent VFX and audio; not repeated here.
2. `docs/reverse-engineering/findings/scavdog-combat-assets.md` (NC-05 § 1-2) and `scavdog-attack-binding.md`: ScavDog exports, lengths, `VFX-ScavDog.VFX-Attack` (#321) and the `mob_scav` bank.
3. `docs/reverse-engineering/findings/mechanical-and-other-creature-assets.md` (NR-06 § 1-2): Lenny, Lenny baby and Twilla AnimSets and lengths.
4. `docs/reverse-engineering/findings/creature-oneshot-activation.md` (NY-54c § 1.3, § 5): the cache rule and the BodySet/Playback table.
5. `docs/analysis/npc-combat-master/re/oneshot-route.md` (NM-C01 § 3-7): the server route for 71, 73, 75 and 76, the hit and death routes, the standby edit (a).
6. `docs/analysis/npc-combat-master/re/hit-sequence-names.md` (NM-C05) and `docs/reverse-engineering/findings/hit-reaction-pipeline.md` § 1-2: hit names come from the attacker's `Weapon`-slot KD key.
7. Twilla: `docs/reverse-engineering/findings/twilla-two-part-presentation.md`, `re/twilla-upper-half.md` (NM-D21), `re/twilla-top-tree.md` (NM-D22), `re/twilla-slot-links.md` (NM-D23).
8. Seeds (C, L): `entity_templates.sql`, `entity_templates_debug_area_lineup.sql`, `ability_sets_npc_v2.sql`, `creature_v2_events.sql` (sets 1610-1614, sequences 3120-3124), `scavdog_events.sql` (set 1600, sequence 3100), `npc_ability_presentation.sql`.
9. This packet's sweeps (read only, `python -I` scratch scripts outside the repo over `tools/upk_parser.py`; client tree untouched): the name table of every package under `SGWGame` (5,503 files: 412 `.upk`, 5,083 `.umap`, 8 `.u`; 0 parse failures) and every entry of the 24 cooked `.pak` archives, for the terms `ambrat`/`BS_MOB_Rat`/`*_Rat`, `rhinolion` and `lenny`. Results in § 4 and § 2.3.

## 1a Per body: cache and server route (step 2)

| Body (template) | BodySet [0-based] | `CachedNodeNames` | One-shot node | NM-C01 server route | Class |
|---|---|---|---|---|---|
| Carnosaur (71) | `BS_MOB_Carnosaur` 44 | absent | `Playback` 303 | yes: attack `Attack1` via #1444 | O (cache, node); S (route) |
| Lenny (73) | `BS_MOB_Lenny` 77 | absent | `Playback` 342 | yes: attack `sMAttack1` via #1444 | O; S |
| Lenny baby (1557) | `BS_MOB_LennyBaby` 78 | absent | `Playback` 342 (shared tree) | no clip to route (§ 2.3) | O; U |
| AMBRat (74) | `BS_MOB_Rat` 19 | absent | `Playback` 26 | no: no attack or hit clip (§ 4) | O |
| Rhinolion (75) | `BS_MOB_Rhinolion00` 30 | absent | `Playback` 165 | yes: attack `Attack1`; no hit clip | O; S |
| ScavDog (76) | `BS_MOB_ScavDog` 26 | absent | `Playback` 171 | yes: attack `sAttack1` via #1444 | O; S |
| Twilla Tree (80), lower | `BS_MOB_TwillaTree` 44 | [`PlaybackChooser`, `Playback`] | `Playback` 188 | not needed: cached, seeds 3123/3124 play as seeded | O; S |
| Twilla Tree (80), upper | socket component 43 | [`PlaybackChooser`, `Playback`, `TopPlaybackChooser`, `TopPlayback`] | `TopPlayback` 189 | none: no shipped op names `TopPlayback`; the play op keeps only cached nodes of the resolved `Target` mesh's tree: pawn `Target` skips it, top-component `Target` keeps it (NM-D22, STRONGLY INFERRED) | O; S |

Sources: NY-54c § 5, NM-C01 § 3 (1-based there), `twilla-two-part-presentation.md` lines 36-61. Status: Original asset verified (cache, nodes); Strongly inferred (routes).

## 2 Registry table

Columns: template, body, attack or reaction, f1 to f10, `verdict`, `classes`. Every ability pairing below is RECONSTRUCTED (the seed comments say so: NR-14, NR-22, NR-23, NR-24, NY-31, NR-27a/b). Every "new row" is specified in `re/oneshot-route.md` § 4; NM-C14 assigns the ids.

Shared hit facts (cited once, apply to every hit row): the hit clip name comes from the attacker's `Weapon`-slot KD key (`hit-reaction-pipeline.md` § 1-2). A melee hit plays through `KIS-SA_Melee_Target` op 1399, which searches the tree, name `sHit` (NM-C01 § 3, STRONGLY INFERRED). A single-shot hit goes through `Sing_Target` op 1412, `bSearchAnimTree` False, so on an uncached body it is not shown to play: UNRESOLVED. Burst and crit hits look for `sHitS`/`sHitC`, which no organic body has: Known limitation. Death: event set 570 -> sequence 1104 (event_id 5001, `KIS-abilities_human.Death`), op #1362 plays `sDeath1` with `bSearchAnimTree` True on the default `Playback` node (`twilla-two-part-presentation.md` Q3).

### 2.1 Template 71, Carnosaur, `MOB_Carnosaur`

Set 381: ability 983 Bite. Six `KD_MOBs` hooks (Hit, HitCrit, HitCrit2x, HitGlance, HitMiss, Death; NR-05).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 71 | `BS_MOB_Carnosaur` | melee, ability 983 Bite (set 381) | `MOB_Carnosaur.upk`; `MOB_Carnosaur_CombatAnimset` `Attack1` export 31 | `BC_MOB_Carnosaur` 43; `MOB_Carnosaur` mesh | `Attack1` (RateScale 0.9) | `Playback` 303; no cache, so op #1444 tree search | none: no attack hook in the body | today: presentation -> set 1610 -> seq 3120 (event 1001, `KIS-SA_Effect_Source`, `sAnimOneShot=Attack1`, `useAnims=1`), plays nothing | 1.667 s, 50 frames; impact `UNRESOLVED (NM-C08)` | not observed | seq 3120 does not reach `Playback` (cache rule) | new row: event 1001, `KIS-abilities_human.KIS-superAbilityGeneral`, `animMode=1`, `oneShotAnim=Attack1` (NM-C01 § 4); no client patch | server-row-possible | O O O O O C U U S R |
| 71 | `BS_MOB_Carnosaur` | ranged (no ability in set 381) | `RAttack1` export 36 (combat), 29 (relaxed) | as above | `RAttack1` | `Playback` 303 | none | none: set 381 has only 983 | 2.000 s, 60 frames | not observed | no ranged ability is bound to the body; `VFX-Carnosaur.VFX-Rattack1`/`VFX-RattackTracer` have no spawner (NR-05) | none until an ability is chosen (no invention); route would be `oneShotAnim=RAttack1` (NM-C01 § 4) | unresolved | O O O O U U U U S U |
| 71 | `BS_MOB_Carnosaur` | hit, melee attacker | `sHit` export 25 (copy 33) | as above | `sHit` | `Playback` 303 via op 1399 tree search | `KD_MOBs` `MOB-Hit` hooks | none: existing route, no new row | 0.733 s, 22 frames | not observed | burst/crit names absent (Known limitation) | none | server-row-possible | O O O S O C O U S R |
| 71 | `BS_MOB_Carnosaur` | hit, ranged attacker | as above | as above | `sHit` | op 1412 does not search; no cache | as above | none | 0.733 s | not observed | single-shot hit not shown to play | standby edit (a) `CachedNodeNames=(Playback)` on BodySet 44 [45] (NM-C01 § 5), NM-V03 decides | unresolved | O O O U O U O U U U |
| 71 | `BS_MOB_Carnosaur` | death | `sDeath1` export 23 (copy 30) | as above | `sDeath1` | `Playback` 303 (#1362 searches) | `KD_MOBs` `MOB-Death` | existing seed rows, no new row: event set 570 -> sequence 1104 | 2.000 s, 60 frames | not observed | none; `VFX-Carnosaur.VFX-Death` (952) has no spawner (NR-05) | none | server-row-possible | O O O O O L O U S R |

Pointer rows: 1559 `same body and set as 71` (lineup event set NULL: no death sequence 1104 link; NR-06 § 1).

### 2.2 Template 73, Lenny, `MOB_Lenny`

Set 383: ability 1433 Mob Strike. Stance AnimSet `Lenny_AnimSet` 70 (NR-06 L203).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 73 | `BS_MOB_Lenny` | melee, ability 1433 (set 383) | `MOB_Lenny.upk`; `Lenny_AnimSet` `sMAttack1` export 45 | `MOB_Lenny00`; mesh `Lenny` 343 | `sMAttack1` | `Playback` 342; no cache | none known | today: set 1612 -> seq 3122 (event 1001, `KIS-SA_Effect_Source`, `sAnimOneShot=sMAttack1`), plays nothing | 0.867 s, 26 frames; impact `UNRESOLVED (NM-C08)` | not observed | seq 3122 does not reach `Playback` | new row: `KIS-superAbilityGeneral`, `animMode=1`, `oneShotAnim=sMAttack1` (NM-C01 § 4) | server-row-possible | O O O O U C U U S R |
| 73 | `BS_MOB_Lenny` | ranged (no ability in set 383) | `sRAttack1` export 38; `sRAttack2` export 43 | as above | `sRAttack1`, `sRAttack2` | `Playback` 342 | work clips `lenny_test2` `Lenny_RangeFart_FINAL`, `S_BabyAttack` (NR-06 L79) | none | 2.200 s / 66; 3.467 s / 104 | not observed | no ranged ability bound; whether `sRAttack2` spawns a baby is STRONGLY INFERRED from the work-clip name only | none until an ability is chosen | unresolved | O O O O S U U U S U |
| 73 | `BS_MOB_Lenny` | hit, melee attacker | `sHit` export 40 | as above | `sHit` | `Playback` 342 via op 1399 | not read | none: existing route | 1.567 s, 47 frames | not observed | burst/crit names absent | none | server-row-possible | O O O S U C O U S R |
| 73 | `BS_MOB_Lenny` | hit, ranged attacker | as above | as above | `sHit` | op 1412, no cache | not read | none | 1.567 s | not observed | single-shot hit not shown to play | standby edit (a) on BodySet 77 [78] | unresolved | O O O U U U O U U U |
| 73 | `BS_MOB_Lenny` | death | `sDeath1` export 48; pose `sDeath1Pose` 41 | as above | `sDeath1` | `Playback` 342 (#1362) | not read | existing seed rows, no new row: event set 570 -> sequence 1104 | 1.733 s, 52 frames | not observed | none | none | server-row-possible | O O O O U L O U S R |

Pointer rows: 1556 `same body and set as 73` (lineup event set NULL). Template 1557 has its own body: § 2.3.

### 2.3 Lineup 1557, Lenny baby, `BS_MOB_LennyBaby`

No ability set (D-NR3) and no world template. `BS_MOB_LennyBaby` has no `BodyStances`; `LennyBabyAnim` 72 holds only `LennyBabyRun` (export 59, 1.367 s). The BodySet names the shared `MOB_Lenny_AnimTree` (NR-06 L79).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1557 | `BS_MOB_LennyBaby` | attack | `LennyBabyAnim` 72 has no attack clip | `MOB_LennyBaby00`; mesh `LennyBaby` 344 | none | `Playback` 342 (shared tree) | none | none (no set) | none | not observed | whether the baby can play `Lenny_AnimSet` clips is unread (M5) | none; no ability to bind (D-NR3) | unresolved | O O O O U C U U U U |
| 1557 | `BS_MOB_LennyBaby` | hit | no `sHit` in `LennyBabyAnim` | as above | none | as above | none | none | none | not observed | as above | none | unresolved | O O O O U U U U U U |
| 1557 | `BS_MOB_LennyBaby` | death | no `sDeath1` in `LennyBabyAnim` | as above | none | as above | none | lineup event set NULL | none | not observed | as above | none | unresolved | O O O O U C U U U U |

New find (ORIGINAL CLIENT VERIFIED / Original asset verified; this packet's sweep): `KIS-abilities_tests.upk` holds Sequences `KIS-test_mob_lenny_attack1` (export 2107) and `KIS-test_mob_lenny_death` (2108), plus an ObjectRedirector `KIS-test_mob_lenny` (137). Their `SeqAct_PlayOneShot` ops set only `AnimationName`: export 1016 = `O`, export 1017 = `sDeath`. Neither name is a clip in `Lenny_AnimSet` (`sMAttack1`, `sDeath1`), no `SequencePlayerNode` or `bSearchAnimTree` override is set, and no cooked `.pak` entry names `test_mob_lenny` or `KIS-abilities_tests`. STRONGLY INFERRED: 2009 test scaffolding, never bound to Lenny; not a usable route (M7).

### 2.4 Template 74, AMBRat, `MOB_AMBRat`

Set 380: ability 983 Bite. Only `KD_MOBs.MOB-Death` in `KismetData` (NR-05).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 74 | `BS_MOB_Rat` | attack, ability 983 Bite (set 380) | `MOB_AMBRat.upk`; `Ambrat_Anim` 16 has no attack clip (exports 11-15: `sDeath1`, `Idle1`, `Idle2`, `RunF`, `sDeath1Pose`) | `MOB_AMBRat_00` 18; rig has `b_jaw`, `b_head`, `b_nose` | none | `Playback` 26; no cache | none | none (no creature event set) | none | not observed | no bite clip exists (M1, absent-verified) | none: no clip to bind, no borrowing (handoff 13); damage without animation stays as today | unresolved | O O O O O C U U O U |
| 74 | `BS_MOB_Rat` | hit | no hit clip in `Ambrat_Anim` | as above | none | as above | no hit hook | none | none | not observed | no hit clip exists (M2, absent-verified) | none | unresolved | O O O O O U U U O U |
| 74 | `BS_MOB_Rat` | death | `sDeath1` export 11; pose 15 | as above | `sDeath1` | `Playback` 26 (#1362) | `KD_MOBs.MOB-Death` | existing seed rows, no new row: event set 570 -> sequence 1104 | 1.833 s, 55 frames | not observed | none | none | server-row-possible | O O O O O L O U S R |

Pointer rows: 1554 `same body and set as 74` (lineup event set NULL).

### 2.5 Template 75, Rhinolion, `MOB_Rhinolion`

Set 382: ability 1433 Mob Strike. The six hit hooks are linked though no hit clip exists (NR-05).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 75 | `BS_MOB_Rhinolion00` | melee, ability 1433 (set 382) | `MOB_Rhinolion.upk`; `MOB_Rhinolion_Anims` 27, `Attack1` export 25 | `MOB_Rhinolion00` 29 (slots `Main`, `Fur`) | `Attack1` | `Playback` 165; no cache | none | today: set 1611 -> seq 3121 (`KIS-SA_Effect_Source`, `sAnimOneShot=Attack1`), plays nothing | 2.000 s, 60 frames; impact `UNRESOLVED (NM-C08)` | not observed | seq 3121 does not reach `Playback` | new row: `KIS-superAbilityGeneral`, `animMode=1`, `oneShotAnim=Attack1` (NM-C01 § 4) | server-row-possible | O O O O U C U U S R |
| 75 | `BS_MOB_Rhinolion00` | hit | no hit clip in `MOB_Rhinolion_Anims` (9 sequences, 18-26) | as above | none | as above | `KD_MOBs` `MOB-Hit` family (imports) | none | none | not observed | no hit clip exists (M3, absent-verified) | none | unresolved | O O O O O U U U O U |
| 75 | `BS_MOB_Rhinolion00` | death | `sDeath1` export 23 | as above | `sDeath1` | `Playback` 165 (#1362) | `KD_MOBs` `MOB-Death` | existing seed rows, no new row: event set 570 -> sequence 1104 | 2.833 s, 85 frames | not observed | none | none | server-row-possible | O O O O O L O U S R |

Pointer rows: 1560 `same body and set as 75` (lineup event set NULL).

### 2.6 Template 76, ScavDog, `MOB_ScavDog`

Set 6: ability 1433 Mob Strike. Six `KismetData` entries on `MOB_ScavDog_00` (NC-05 § 3).

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 76 | `BS_MOB_ScavDog` | melee, ability 1433 (set 6) | `MOB_ScavDog.upk`; `ScavDog_Anim` 23, `sAttack1` export 16 | `MOB_ScavDog_00` 25; mesh `MOB_ScavDog` 173 | `sAttack1` | `Playback` 171; no cache | none: no attack hook | today: set 1600 -> seq 3100 (`KIS-SA_Effect_Source`, `sAnimOneShot=sAttack1`, `useAnims=1`, `pfx1=VFX-ScavDog.VFX-Attack`, `pfx1Socket=Top`, `sfx1`), plays no clip | 1.133 s, 34 frames; impact `UNRESOLVED (NM-C08)` | not observed | seq 3100 does not reach `Playback`; whether `pfx1`/`sfx1` carry over to #1444 is NM-C14's call (NM-C01 § 4) | new row: `KIS-superAbilityGeneral`, `animMode=1`, `oneShotAnim=sAttack1` | server-row-possible | O O O O O C U U S R |
| 76 | `BS_MOB_ScavDog` | hit, melee attacker | `sHit` export 18 | as above | `sHit` | `Playback` 171 via op 1399 | hooks (NC-05 § 3) | none: existing route | 0.900 s, 27 frames | not observed | burst/crit names absent | none | server-row-possible | O O O S O C O U S R |
| 76 | `BS_MOB_ScavDog` | hit, ranged attacker | as above | as above | `sHit` | op 1412, no cache | as above | none | 0.900 s | not observed | single-shot hit not shown to play | standby edit (a) on BodySet 26 [27] | unresolved | O O O U O U O U U U |
| 76 | `BS_MOB_ScavDog` | death | `sDeath1` export 17; pose 15 | as above | `sDeath1` | `Playback` 171 (#1362) | hooks (NC-05 § 3) | existing seed rows, no new row: event set 570 -> sequence 1104 | 1.700 s, 51 frames | not observed | none | none | server-row-possible | O O O O O L O U S R |

Pointer rows: 1555 `same body and set as 76` (lineup event set NULL).

### 2.7 Template 80, Twilla Tree, `MOB_TwillaTree` (two halves, NY-54f)

Set 384: abilities 1433 and 1216. Bottom AnimSet 38 (exports 22-29) and top AnimSet 39 (30-37) hold the same eight clips. The halves get separate rows. Owner packets: NM-D12, NM-K07.

| template | body | attack or reaction | f1 | f2 | f3 | f4 | f5 | f6 | f7 | f8 | f9 | f10 | verdict | classes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 80 | lower half | melee, ability 1433 | `MOB_TwillaTree.upk`; AnimSet 38 `sMAttack1` | `BC_MOB_TwillaTreeBottom` 42 | `sMAttack1` | `Playback` 188, cached on BodySet 44 | none | existing: set 1613 -> seq 3123 (`KIS-SA_Effect_Source`, `sAnimOneShot=sMAttack1`) | 1.433 s; impact `UNRESOLVED (NM-C08)` | not observed | none for this half | none | server-row-possible | O O O O U C S U S R |
| 80 | lower half | ranged, ability 1216 | AnimSet 38 `sRAttack1` | as above | `sRAttack1` | `Playback` 188 (cached) | none | existing: set 1614 -> seq 3124 (`sAnimOneShot=sRAttack1`) | 3.367 s | not observed | none for this half | none | server-row-possible | O O O O U C S U S R |
| 80 | lower half | ranged alternates (no ability) | `sRAttack2`, `sRAttack3` | as above | `sRAttack2`, `sRAttack3` | `Playback` 188 | none | none | 1.367 s; 2.800 s | not observed | no ability bound | none until an ability is chosen | unresolved | O O O O U U O U S U |
| 80 | lower half | hit | AnimSet 38 `sHit` export 27 | as above | `sHit` | `Playback` 188 (cached; op 1399 also searches) | none decoded | none: existing route | 2.167 s | not observed | op 1412's clip name for a ranged attacker not read here; burst/crit names absent | none | server-row-possible | O O O S U C O U S R |
| 80 | lower half | death | AnimSet 38 `sDeath1`; `sDeath1Pose` 0.033 s | as above | `sDeath1` | `Playback` 188 (#1362) | `MOB-Death` hook | existing seed rows, no new row: event set 570 -> sequence 1104 | 1.200 s | not observed | the freeze after `Completed` reaches the bottom mesh only (NM-D21) | see upper-half death | server-row-possible | O O O O O L O U S R |
| 80 | upper half | attack (1433, 1216) | AnimSet 39 `sMAttack1`, `sRAttack1` | `BC_MOB_TwillaTreeTop` 43 (BodySocket `TopSocket`) | `sMAttack1`, `sRAttack1` | `TopPlayback` 189; the play op keeps only cached nodes of the resolved `Target` mesh's tree: pawn `Target` skips it, top-component `Target` keeps it (NM-D22, STRONGLY INFERRED) | none | none: no server NVP can name `TopPlayback` | 1.433 s; 3.367 s | not observed | top half plays only `sIdle1` (NM-D21) | none found; no candidate edit for attacks | unresolved | O O O O U U S U S U |
| 80 | upper half | hit | AnimSet 39 `sHit` export 36 | as above | `sHit` | `TopPlayback` 189 | none | none | 2.167 s | not observed | as above | none found | unresolved | O O O O U U S U S U |
| 80 | upper half | death | AnimSet 39 `sDeath1` | as above | `sDeath1` | `TopPlayback` 189; #1362 reaches only `Playback` 188 | `MOB-Death` hook | none | 1.200 s | not observed | top half keeps idling or freezes (U4, `twilla-two-part-presentation.md`) | O11e-1..4 in `KIS-abilities_human.upk` (`twilla-top-tree.md` § Verdict); gate (d) UNRESOLVED, OD-5 (`twilla-slot-links.md`) | unresolved | O O O O O U S U S U |

Pointer rows: 1561 `same body and set as 80` (lineup event set NULL).

### 2.8 Horden, pets and children

- 72 and 1558 Horden (`MOB_Horden.BS_MOB_Horden`, set 361): removed under D-NM12/D-NM9 by NM-D04/NM-D14; no reconstruction, no row. CURRENT CIMMERIA IMPLEMENTATION.
- Pets 350-353 (`summoned-by` 2826, 1643, 1645, 1644): bodies `MOB_StraegisFighter.BS_MOB_StraegisFighter`, `BS_JaffaMale` (351, 352) and `BS_GoauldMale` (353). Children 140 and 141: `NPC_Child.NPC_Child_BS`. No pet or child shares an organic body, so none gets a row here (`entity_templates.sql` L356-L1258). EARLIEST LEGACY DATA / Strongly inferred. NM-D16's "pets in sets 350-353 if they use it" resolves to: none do.
- The only other template on a Lenny body is lineup 1557 (§ 2.3).

## 3 Client-patch edits

None in the main table: no row's verdict is `client-patch`. Two candidates stay behind gates:

- Standby edit (a), `CachedNodeNames=(Playback)` on BodySets 44, 77, 78, 30, 26 (0-based; NM-C01 § 5 lists them 1-based). It is the NM-V03 fallback if the #1444 attack route fails live, and the candidate fix for the ranged-attacker hit rows. Not for the NM-K05 gate.
- O11e-1..4 (Twilla upper death), NM-K07 gate verdict (d) UNRESOLVED; it edits `KIS-abilities_human.upk`, so OD-5 applies.

## 4 Missing resources

Every item carries a C15 status and the sources searched.

| Id | Resource | C15 status | Sources |
|---|---|---|---|
| M1 | AMBRat attack (bite) clip | absent-verified | Name-table sweep of all 5,503 packages under `SGWGame` (§ 1 item 9): only `MOB_AMBRat.upk` and `GLB_Components.upk` (imports 7 `BS_MOB_Rat`, 32 `MOB_AMBRat`; no AnimSet or AnimSequence) name the body. `MOB_AMBRat.upk` (232 names, 27 imports, 32 exports) has no FName matching attack, bite, hit, strike, claw, melee, swipe or lunge, and imports no AnimSet package (only `Core`, `Engine`, `KD_MOBs`, `ParentMaterials`, `SGWGame`). No `.pak` entry names `AMBRat` or `BS_MOB_Rat`. Also NR-05, NM-C01 § 6, NM-C05 row 74. |
| M2 | AMBRat hit clip | absent-verified | Same as M1. |
| M3 | Rhinolion hit clip | absent-verified | Same sweep for `rhinolion`: only `MOB_Rhinolion.upk` and `GLB_Components.upk` (imports 14, 37) name the body. `MOB_Rhinolion.upk` FNames include `Attack1`, `sDeath1`, `sDeath1Pose` and the `MOB-Hit*` hook names, no hit clip; no AnimSet import. `.pak` hits are text only (`CookedDataDialogs` `_580`, `CookedInteractionSet` `_1292`/`_1294`, `TextStrings` `_21662`). Also NR-05. |
| M4 | Burst and crit hit clips (`sHitS`, `sHitC`) on 71, 73, 75, 76, 80 | absent-verified | The packages that name each body (M1, M3; this packet's `lenny` sweep: `MOB_Lenny.upk`, `GLB_Components.upk`, `KIS-abilities_tests.upk`; NR-05 whole-tree search for `MOB_Carnosaur`; NC-05 § 1 for the ScavDog; `twilla-two-part-presentation.md` Q4 for the Twilla). NM-C01 § 3. |
| M5 | Lenny baby attack, hit and death clips | not-searched-exhaustively | `LennyBabyAnim` holds only `LennyBabyRun` (NR-06 L79); the `lenny` sweep finds no other AnimSet for the body. Unread: how the client picks an AnimSet for a BodySet with no `BodyStances` (whether `Lenny_AnimSet` applies). Next source: the BodySet stance reader in `SGW.exe`. |
| M6 | Carnosaur, Rhinolion, AMBRat VFX and audio bindings | see NR-05 | `organic-creature-assets.md` (empty `BodyParticles`/`BodySounds`, no notify, no bank). Not repeated. |
| M7 | Lenny test Kismet (`KIS-test_mob_lenny_attack1`, `_death`) | exists-misreferenced | `KIS-abilities_tests.upk` exports 2107, 2108, 1016, 1017 (§ 2.3); clip names `O` and `sDeath` match no Lenny clip; no `.pak` reference. |
| M8 | ScavDog `VFX-Attack` spawn and `mob_scav/s/*` sound | exists-needs-binding | `scavdog-attack-binding.md` (U4), `scavdog-combat-assets.md` § 1. |
| M9 | Twilla upper-half route (attack, hit, death) | not-searched-exhaustively | `twilla-slot-links.md` § Verdict (writers of `desc+0x70`/`desc+0x94` unread); `twilla-upper-half.md`. |
| M10 | Impact offsets on every organic attack | absent-verified (no notify) | NR-05, NC-05 § 2, NR-06 § 2: no `AnimNotify` on these AnimSets. Timing goes to NM-C08. |

## 5 Open items

- NM-C14: write the four #1444 rows (71, 73, 75, 76) per NM-C01 § 4; decide whether the ScavDog `pfx1`/`sfx1` carry over.
- Ranged attackers versus 71, 73, 76: the op 1412 path. Probe for NM-V03 (lab, not run here): a player single-shot on a ScavDog; `sHit` visible = route exists; nothing = standby edit (a). `TEST ONLY / NOT TESTED LIVE`.
- Unbound clips (`RAttack1` Carnosaur; `sRAttack1`/`sRAttack2` Lenny; `sRAttack2`/`sRAttack3` Twilla): no ability is inferred here (no invention). An owner or NM-E pass chooses.
- M5 (Lenny baby AnimSet selection) and M9 (Twilla upper half) carry the next source in § 4.
- Lineup templates 1554-1561 carry event set NULL, so the death sequence 1104 is not linked on them (NR-06 § 1). CURRENT CIMMERIA IMPLEMENTATION; whether the lineup should die visibly is for the debug-area owner.
