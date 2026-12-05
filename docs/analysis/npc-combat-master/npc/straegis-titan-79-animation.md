# Straegis Titan 79: animation inventory

> **Type:** reference. **Audience:** engineers. **Last updated:** 2026-12-01. **Packet:** NM-D34-T2 (split from [straegis-titan-79.md](straegis-titan-79.md) § 3 to keep each file under the 500-line cap).
> **Companions:** [straegis-titan-79.md](straegis-titan-79.md) (the dossier), [audit-template.md](audit-template.md) (§ 3 field list), [../re/titan-restoration.md](../re/titan-restoration.md), [../re/straegis-articulation.md](../re/straegis-articulation.md).

The label cap of the dossier applies: no label above STRONGLY INFERRED is assigned here. A stronger label on a source line is quoted as "source label: ...". Every result is `not tested`; nothing was run, loaded or seen in the game, the client or the lab. Seed rows are RECONSTRUCTED (README F7). Path key: `S/` = `db/resources/`; `L/` = `docs/analysis/npc-combat-master/`; `F/` = `docs/reverse-engineering/findings/`. "Assets findings" = `F/straegis-titan-assets.md`; "animation-path findings" = `F/straegis-titan-animation-path.md`.

## 3. Animation inventory (§ 5.3)

### Clip list: the twelve AnimSet sequences

All twelve are in `StraegisTitan_Anim` (AnimSet export 29, package `MOB_StraegisTitan.upk`), 30 fps, no notifies. Only three are in the AnimTree. Source for every row: assets findings lines 60-71 (source label: ORIGINAL CLIENT VERIFIED) and animation-path findings lines 135-146. Clip kind is the template kind each sequence is read as (the reading is STRONGLY INFERRED; a name is not a binding).

| Clip | Export | Length | Template clip kind | In tree | Evidence class | C15 class |
|---|---|---|---|---|---|---|
| `sIdle1` | 25 | 2.667 s | idle, combat idle (not told apart) | yes (Idle) | STRONGLY INFERRED | confirmed original asset (dossier mapping of assets findings § 2) |
| `sWalkF` | 24 | 2.000 s | walk, forward | yes (Walking) | STRONGLY INFERRED | confirmed original asset (as above) |
| `sRunF` | 20 | 2.000 s | run, forward | yes (Running) | STRONGLY INFERRED | confirmed original asset (as above) |
| `DMelee_FINAL` | 27 | 5.000 s | attack (melee) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `DRAttack_FINAL` | 28 | 4.333 s | attack (ranged) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `sHit` | 18 | 1.300 s | normal hit reaction | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `Death` | 21 | 10.967 s | death | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `DTransition` | 17 | 2.700 s | ability-specific (phase change) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `CreateTasker` | 22 | 5.633 s | ability-specific (tasker creation) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `DentonateTasker_FINAL` | 26 | 4.333 s | ability-specific (tasker detonation) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `DIdle1` | 23 | 4.000 s | idle after the phase change (special multipart) | no | STRONGLY INFERRED | confirmed original asset (as above) |
| `DRunF` | 19 | 2.000 s | run after the phase change (special multipart) | no | STRONGLY INFERRED | confirmed original asset (as above) |

The `s` set is idle, walk, run and hit; the `D` set is idle, run, a transition, a melee, a ranged attack and the tasker detonation; `CreateTasker` and `Death` sit outside both (assets findings line 73). No `D` walk exists.

### Clip kinds with no sequence

The AnimSet lists exactly twelve sequences, so every kind below has no sequence of its own. No clip is invented for any of them. The Fighter's package `Straegis.upk` carries other clips (`sCrouchtoStand`, `sStandtoCrouch`, `sBeamShoot` and more, `F/straegis-titan-vfx-and-tasker.md:35`); they belong to the Fighter body and are not Titan clips. The Titan sources did not search the other packages for Titan clips beyond the byte scan of `CookedPC` for the AnimSet and tree names (`F/straegis-titan-animation-path.md:112-119`), so the C15 class was `not searched exhaustively`. NM-D34-79c searched the whole QA tree (229 AnimSets in 46 packages, direct scan) and found no Titan-rig clip outside AnimSet 29, so every kind below is now `confirmed missing from the inspected sources` (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence). The dossier class stays STRONGLY INFERRED.

| Template clip kind | Finding | Source | Evidence class | C15 class |
|---|---|---|---|---|
| ambient, variations | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2) | `F/straegis-titan-assets.md:60-71`; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| awareness and alert; aggro; threat display | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| weapon draw and holster; reload; aim | none in AnimSet; the Titan has no weapon slot (`BodySockets` count 0); no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `F/straegis-titan-assets.md:95`; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| backward, strafe, directional | none in AnimSet; only forward walk and run exist; no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| turn left and right; turn in place; upper-body and lower-body rotation | none in AnimSet; no turn node, control or flip name in any Straegis package; a flip inside the clips is UNRESOLVED (tracks never sampled). See dossier § 8; no Titan-rig clip outside AnimSet 29 (79c § 2); agrees with articulation S-1 and S-2 | `L/re/straegis-articulation.md:250`, `:287-288`; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| start and stop; acceleration and deceleration | none in AnimSet; speed blending is the tree's `BlendBySpeed` only; no Titan-rig clip outside AnimSet 29 (79c § 2); the only speed blend is node [12] with 0.1 s defaults (§ 4) | `F/straegis-titan-assets.md:79-83`; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| crouch; cover entry, idle, attacks and exit | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2); Fighter `sStandtoCrouch` is another rig | `F/straegis-titan-assets.md:60-71`; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| attack preparation; cast; channel | none in AnimSet; `CreateTasker` and the `D` attacks are the only ability clips; no Titan-rig clip outside AnimSet 29 (79c § 2); `CreateTasker` is the summon itself (STRONGLY INFERRED) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| recovery | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| critical and glancing hit reactions | none in AnimSet; only `sHit` exists and no source says it is the normal one; no Titan-rig clip outside AnimSet 29 (79c § 2); `sHit` is the only Titan hit clip | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| stunned or interrupted | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2); Fighter `sStunned` is another rig | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| corpse | none in AnimSet; whether the last frame of `Death` is held is UNRESOLVED; no Titan-rig clip outside AnimSet 29 (79c § 2); holding the last frame of `Death` stays UNRESOLVED (bone tracks not sampled) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| respawn | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |
| hover and fly | none in AnimSet; no Titan-rig clip outside AnimSet 29 (79c § 2) | as above; `L/re/titan-asset-reverify.md` § 2 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 2), absence) | confirmed missing from the inspected sources |

## Per-clip tables (the 14 fields)

Row form: `# | Field | Finding | Source`, with the clip's evidence class and C15 class under each table. Field 14 reads `not tested` in every table.

### 3.1 `sIdle1` (export 25)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:60` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.sIdle1`, export 25 | `F/straegis-titan-assets.md:60` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 2.667 s, 80 frames; 30 fps | `F/straegis-titan-assets.md:60` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | `AnimNodeSequence` [14] under `AnimNodeBlendList` [13], the Idle child of `AnimNodeBlendBySpeed` [12]; looping. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | Reached through `AnimNodeBlendList` [13] (one child, no switch blend) under the `Idle` child of [12]. Class defaults, untagged on [12]: `BlendUpTime` 0.1 s, `BlendDownTime` 0.1 s, `BlendDownPerc` 0.2, band 0-180. Speed 159.677 and ActiveChildIndex 1 are editor preview state, not configuration (79c § 4). No per-child `BlendTime` exists in this build (`AnimBlendChild` has no such field). Class: STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 4)) for the tags and defaults; the band reading is STRONGLY INFERRED (native code not traced) | `F/straegis-titan-assets.md:79-83`; `L/re/titan-asset-reverify.md` § 4 |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | None needed; locomotion state, no event or ability | `L/re/titan-restoration.md:28` |
| 10 | Current server and client binding | None: no row binds it and none is needed. The tree is never assigned to the mesh (no `AnimationTreeName`) and no AnimSet is bound (no `BodyStances`) | `F/straegis-titan-animation-path.md:135`; `L/re/titan-restoration.md:28` |
| 11 | Missing links | BodySet `AnimationTreeName` and `BodyStances` (edits E1, E2). Owner NM-K02 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Idle loop of the intended path (AnimTree `BlendBySpeed`, idle) | `F/straegis-titan-animation-path.md:135` |
| 13 | Required correction | Client patch, edits E1 and E2 (NM-K02, G3 / D-NY9, maintainer decision) | `L/re/titan-restoration.md:28` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence and the tree; the play path is STRONGLY INFERRED).

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.2 `sWalkF` (export 24)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:61` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.sWalkF`, export 24 | `F/straegis-titan-assets.md:61` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 2.000 s, 60 frames; `MovementCycleDistance` 200; 30 fps | `F/straegis-titan-assets.md:61` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | `AnimNodeSequence` [15], the Walking child of `AnimNodeBlendBySpeed` [12]. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | BlendBySpeed [12], the `Walking` child; class defaults, untagged on [12]: `BlendUpTime` 0.1 s, `BlendDownTime` 0.1 s, `BlendDownPerc` 0.2, band 180-350. Speed 159.677 is editor preview state (79c § 4). No per-child `BlendTime` exists in this build. Class: STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 4)) for the defaults; the band reading is STRONGLY INFERRED | `F/straegis-titan-assets.md:79-83`; `L/re/titan-asset-reverify.md` § 4 |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | None needed; locomotion state | `L/re/titan-restoration.md:29` |
| 10 | Current server and client binding | None needed. Same missing tree and AnimSet as `sIdle1` | `F/straegis-titan-animation-path.md:136`; `L/re/titan-restoration.md:29` |
| 11 | Missing links | Edits E1, E2. Owner NM-K02 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Walk cycle of the intended path (BlendBySpeed, walk) | `F/straegis-titan-animation-path.md:136` |
| 13 | Required correction | Client patch, edits E1 and E2 (NM-K02) | `L/re/titan-restoration.md:29` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence and the tree; the play path is STRONGLY INFERRED).

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.3 `sRunF` (export 20)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:62` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.sRunF`, export 20 | `F/straegis-titan-assets.md:62` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 2.000 s, 60 frames; `MovementCycleDistance` 650; 30 fps | `F/straegis-titan-assets.md:62` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | `AnimNodeSequence` [16], the Running child of `AnimNodeBlendBySpeed` [12]. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | BlendBySpeed [12], the `Running` child; class defaults, untagged on [12]: `BlendUpTime` 0.1 s, `BlendDownTime` 0.1 s, `BlendDownPerc` 0.2, band 350-900. Speed 159.677 is editor preview state (79c § 4). No per-child `BlendTime` exists in this build. Class: STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED (re/titan-asset-reverify.md § 4)) for the defaults; the band reading is STRONGLY INFERRED | `F/straegis-titan-assets.md:79-83`; `L/re/titan-asset-reverify.md` § 4 |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | None needed; locomotion state | `L/re/titan-restoration.md:29` |
| 10 | Current server and client binding | None needed. Same missing tree and AnimSet as `sIdle1` | `F/straegis-titan-animation-path.md:137`; `L/re/titan-restoration.md:29` |
| 11 | Missing links | Edits E1, E2. Owner NM-K02 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Run cycle of the intended path (BlendBySpeed, run) | `F/straegis-titan-animation-path.md:137` |
| 13 | Required correction | Client patch, edits E1 and E2 (NM-K02) | `L/re/titan-restoration.md:29` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence and the tree; the play path is STRONGLY INFERRED).

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.4 `DMelee_FINAL` (export 27)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:67` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DMelee_FINAL`, export 27 | `F/straegis-titan-assets.md:67` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 5.000 s, 150 frames; 30 fps | `F/straegis-titan-assets.md:67` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree, which has no `AnimNodeSlot` and no `SGWAnim_SequenceListPlayer`; a one-shot needs a `Playback` node (edit E3). Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None: no node plays it. A `Playback` child and its mask nodes are not authored (NR-41b U1, open) | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Event set 1550 "Straegis Titan Melee", sequence 3030; the pairing with ability 3500 is by name (STRONGLY INFERRED). Which ability row references set 1550 is a § 4 matter; effect 9170 carries `event_set_id` NULL | `S/Events/Seed/straegis_titan_events.sql:27, :41, :81`; `L/re/titan-restoration.md:30` |
| 10 | Current server and client binding | `sAnimOneShot` and `cAnimOneShot` = `DMelee_FINAL` on sequence 3030 (KIS `Effect_Source`), RECONSTRUCTED. The client has no AnimSet and no `Playback` node, so the one-shot finds nothing | `F/straegis-titan-animation-path.md:138`; `L/re/titan-restoration.md:30`; `S/Events/Seed/straegis_titan_events.sql:41, :43` |
| 11 | Missing links | Edits E1 to E4 (AnimTree, stances, `PlaybackChooser`/`Playback`, `CachedNodeNames`). Owner NM-K02 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Melee swing (intended path: KIS `SeqAct_PlayOneShot` on `Playback`) | `F/straegis-titan-animation-path.md:138` |
| 13 | Required correction | Client patch, edits E1 to E4 (NM-K02); no server change | `L/re/titan-restoration.md:30` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED); server rows RECONSTRUCTED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.5 `DRAttack_FINAL` (export 28)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:68` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DRAttack_FINAL`, export 28 | `F/straegis-titan-assets.md:68` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 4.333 s, 130 frames; 30 fps | `F/straegis-titan-assets.md:68` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree; same missing `Playback` node as `DMelee_FINAL`. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None: no node plays it | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Event set 1551 "Straegis Titan Ranged Attack", sequence 3031; pairing with ability 3501 by name (STRONGLY INFERRED); the set-to-ability reference is a § 4 matter | `S/Events/Seed/straegis_titan_events.sql:29, :49, :83`; `L/re/titan-restoration.md:31` |
| 10 | Current server and client binding | `sAnimOneShot` and `cAnimOneShot` = `DRAttack_FINAL` on sequence 3031, RECONSTRUCTED. Same missing client path | `F/straegis-titan-animation-path.md:139`; `L/re/titan-restoration.md:31`; `S/Events/Seed/straegis_titan_events.sql:49, :51` |
| 11 | Missing links | Edits E1 to E4. Owner NM-K02. The 3501 repoint is the beam row in § 6 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Ranged attack (intended path: one-shot on `Playback`) | `F/straegis-titan-animation-path.md:139` |
| 13 | Required correction | Client patch, edits E1 to E4 (NM-K02) | `L/re/titan-restoration.md:31` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED); server rows RECONSTRUCTED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.6 `sHit` (export 18)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:63` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.sHit`, export 18 | `F/straegis-titan-assets.md:63` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 1.300 s, 39 frames; 30 fps | `F/straegis-titan-assets.md:63` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | A hit-reaction one-shot (KD_MOBs, NY-53a) is the intended path per the animation-path findings; no event set or ability is named | `L/re/titan-restoration.md:32` |
| 10 | Current server and client binding | None. No hit one-shot is seeded (animation-path findings § 3, "Server row: none") | `F/straegis-titan-animation-path.md:143`; `L/re/titan-restoration.md:32` |
| 11 | Missing links | A seeded hit one-shot (server gap) and the client edits E3, E4, E8. Owner NM-K03 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Hit reaction (intended path: hit one-shot on `Playback`) | `F/straegis-titan-animation-path.md:143` |
| 13 | Required correction | Client patch (NM-K03); a hit-reaction row is a server gap, not cut here | `L/re/titan-restoration.md:32` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED).

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.7 `Death` (export 21)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:71` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.Death`, export 21 | `F/straegis-titan-assets.md:71` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 10.967 s, 329 frames; 30 fps | `F/straegis-titan-assets.md:71` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: no death node in the tree; its design is UNRESOLVED (U3). Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Death. Event set 570 (death sequence 1104) is on template 79 but is shared by set-bearing creature templates; nothing names this clip. Death systems `Str-TitanDeath*` 0-based #35172-#35176 exist (§ 6) | `L/re/titan-restoration.md:33` |
| 10 | Current server and client binding | None. No Titan death row is seeded (titan-restoration row 8) | `F/straegis-titan-animation-path.md:144`; `L/re/titan-restoration.md:33` |
| 11 | Missing links | A death node (edit E6, class, parent and index UNRESOLVED, U3). Owner NM-K03 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | UNRESOLVED how it was meant to play (U3); the intended path is "a one-shot or death node" | `F/straegis-titan-animation-path.md:144` |
| 13 | Required correction | Client patch (NM-K03), blocked on U3 | `L/re/titan-restoration.md:33` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** UNRESOLVED (node); source label for the sequence: ORIGINAL CLIENT VERIFIED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.8 `DTransition` (export 17)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:66` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DTransition`, export 17 | `F/straegis-titan-assets.md:66` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 2.700 s, 81 frames; 30 fps | `F/straegis-titan-assets.md:66` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Event set 1554 "Straegis Titan Phase Transition", sequence 3034; the 50 percent phase is `titan/phase.rs` as cited in titan-restoration row 13; ability link UNRESOLVED here (§ 4) | `S/Events/Seed/straegis_titan_events.sql:35, :73, :89`; `L/re/titan-restoration.md:34` |
| 10 | Current server and client binding | `sAnimOneShot` and `cAnimOneShot` = `DTransition` on sequence 3034, RECONSTRUCTED. Same missing client path | `F/straegis-titan-animation-path.md:142`; `L/re/titan-restoration.md:34`; `S/Events/Seed/straegis_titan_events.sql:73, :75` |
| 11 | Missing links | Edits E3, E4, E8. Owner NM-K03 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Phase change at 50 percent (intended path: one-shot on `Playback`); a switch to the `D*` locomotion set afterwards is UNRESOLVED (U3) | `F/straegis-titan-animation-path.md:142` |
| 13 | Required correction | Client patch (NM-K03) | `L/re/titan-restoration.md:34` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED); server rows RECONSTRUCTED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.9 `CreateTasker` (export 22)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:70` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.CreateTasker`, export 22 | `F/straegis-titan-assets.md:70` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 5.633 s, 169 frames; no `s`/`D` prefix; 30 fps | `F/straegis-titan-assets.md:70` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Event set 1552 "Straegis Titan Create Tasker", sequence 3032; ability 3502 by name (STRONGLY INFERRED) | `S/Events/Seed/straegis_titan_events.sql:31, :57, :85`; `L/re/titan-restoration.md:35` |
| 10 | Current server and client binding | `sAnimOneShot` and `cAnimOneShot` = `CreateTasker` on sequence 3032, RECONSTRUCTED. Same missing client path. No tasker minion exists in the client (assets only name two particle systems and three text strings) | `F/straegis-titan-animation-path.md:140`; `L/re/titan-restoration.md:35`; `S/Events/Seed/straegis_titan_events.sql:57, :59` |
| 11 | Missing links | Edits E1 to E4. Owner NM-K02 for the animation; no minion exists: closed by D-NX5 (titan-restoration row 10 still reads architect; it predates D-NX5) | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Tasker creation (intended path: one-shot on `Playback`) | `F/straegis-titan-animation-path.md:140` |
| 13 | Required correction | Client patch (NM-K02); no minion is built (D-NX5) | `L/re/titan-restoration.md:35` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED); server rows RECONSTRUCTED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.10 `DentonateTasker_FINAL` (export 26)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:69` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DentonateTasker_FINAL`, export 26 | `F/straegis-titan-assets.md:69` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 4.333 s, 130 frames; "Dentonate" is the shipped spelling; 30 fps | `F/straegis-titan-assets.md:69` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: not in the tree. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | Event set 1553 "Straegis Titan Detonate Tasker", sequence 3033; ability 3503 by name (STRONGLY INFERRED) | `S/Events/Seed/straegis_titan_events.sql:33, :65, :87`; `L/re/titan-restoration.md:35` |
| 10 | Current server and client binding | `sAnimOneShot` and `cAnimOneShot` = `DentonateTasker_FINAL` on sequence 3033, RECONSTRUCTED. Same missing client path | `F/straegis-titan-animation-path.md:141`; `L/re/titan-restoration.md:35`; `S/Events/Seed/straegis_titan_events.sql:65, :67` |
| 11 | Missing links | Edits E1 to E4. Owner NM-K02 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | Tasker detonation (intended path: one-shot on `Playback`) | `F/straegis-titan-animation-path.md:141` |
| 13 | Required correction | Client patch (NM-K02) | `L/re/titan-restoration.md:35` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED for the sequence; the play path is STRONGLY INFERRED); server rows RECONSTRUCTED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.11 `DIdle1` (export 23)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:64` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DIdle1`, export 23 | `F/straegis-titan-assets.md:64` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 4.000 s, 120 frames; 30 fps | `F/straegis-titan-assets.md:64` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: the tree has no `D*` branch. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | None named. Read from the `D` set as the idle after `DTransition` (animation-path findings § 3, intended path); how it was meant to be selected is UNRESOLVED (U3) | `L/re/titan-restoration.md:38` |
| 10 | Current server and client binding | None | `F/straegis-titan-animation-path.md:145`; `L/re/titan-restoration.md:38` |
| 11 | Missing links | A `D*` locomotion branch (edit E7, class, parent and index UNRESOLVED, U3). Owner NM-K03 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | A second idle after the phase change (intended path, STRONGLY INFERRED from the `D` prefix) | `F/straegis-titan-animation-path.md:145` |
| 13 | Required correction | Client patch (NM-K03), blocked on U3 | `L/re/titan-restoration.md:38` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** UNRESOLVED (branch); source label for the sequence: ORIGINAL CLIENT VERIFIED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).

### 3.12 `DRunF` (export 19)

| # | Field | Finding | Source |
|---|---|---|---|
| 1 | Original package | `Character\MOB_StraegisTitan.upk` | `F/straegis-titan-assets.md:65` |
| 2 | Asset and export name | `MOB_StraegisTitan.StraegisTitan_Anim.DRunF`, export 19 | `F/straegis-titan-assets.md:65` |
| 3 | Applicable skeleton and body type | The Titan rig (`Leg01-07`, `LegControl01-07`, root bone `Origin`); body class walker (dossier § 8) | `L/registry/turning-creatures.md:239-242` |
| 4 | Animation length | 2.000 s, 60 frames; `MovementCycleDistance` 650; 30 fps | `F/straegis-titan-assets.md:65` |
| 5 | Original AnimSet | `StraegisTitan_Anim`, export 29. Not bound at runtime: BodySet has no `BodyStances` (STRONGLY INFERRED, U1 open) | `F/straegis-titan-animation-path.md:21-23` |
| 6 | AnimTree and relevant node | None: the tree has no `D*` branch. Tree MOB_StraegisTitan_Animtree, export 30 | `F/straegis-titan-assets.md:75-86` |
| 7 | Blend and transition configuration | None | `F/straegis-titan-assets.md:79-83` |
| 8 | Original animation notifications | None: no sequence has a `Notifies` property, so none carries a sound cue or timed event | `F/straegis-titan-assets.md:56` |
| 9 | Associated event or ability | None named; as `DIdle1` | `L/re/titan-restoration.md:38` |
| 10 | Current server and client binding | None | `F/straegis-titan-animation-path.md:146`; `L/re/titan-restoration.md:38` |
| 11 | Missing links | A `D*` locomotion branch (edit E7, UNRESOLVED, U3). Owner NM-K03 | `L/re/titan-restoration.md:52-66` |
| 12 | Expected gameplay behaviour | A second run cycle after the phase change (intended path, STRONGLY INFERRED from the `D` prefix) | `F/straegis-titan-animation-path.md:146` |
| 13 | Required correction | Client patch (NM-K03), blocked on U3 | `L/re/titan-restoration.md:38` |
| 14 | Actual verification status | `not tested` | n/a |

**Evidence class:** UNRESOLVED (branch); source label for the sequence: ORIGINAL CLIENT VERIFIED.

**C15 class:** confirmed original asset (dossier mapping of assets findings § 2; that doc states no C15 class).
