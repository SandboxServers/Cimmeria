# Straegis Fighter 78: animation inventory

> **Type:** reference. **Audience:** engineers. **Last updated:** 2026-12-01. **Packet:** NM-D34b-F1..F4. **Result:** ledger work, not a gameplay result.
> **Companions:** [straegis-fighter-78.md](straegis-fighter-78.md) (the dossier; its § 3 points here), [audit-template.md](audit-template.md) (§ 5.3 and its 14 fields), [straegis-titan-79-animation.md](straegis-titan-79-animation.md) (format model), [../re/straegis-articulation.md](../re/straegis-articulation.md) § 4.

No label above STRONGLY INFERRED is assigned here. Where a source file carries a stronger label it is quoted as "source label: ..." in the Source cell. Nothing in this file was run, loaded or seen in the game, the client or the lab: every result is `not tested`, and anything not seen in the original client is `TEST ONLY / NOT TESTED LIVE`. Allowed evidence classes here: `CURRENT CIMMERIA IMPLEMENTATION`, `STRONGLY INFERRED`, `RECONSTRUCTED`, `UNRESOLVED`. Path key: `S/` = `db/resources/`; `L/` = `docs/analysis/npc-combat-master/`; `F/` = `docs/reverse-engineering/findings/`. "AR" = `L/re/straegis-articulation.md`. Export numbers in `[ ]` are the 0-based ids of AR.

## 3. Animation inventory (§ 5.3)

### Clip list: the 25 AnimSet sequences

All 25 are in AnimSet `Generic` [58] of `MOB_StraegisFighter.upk` (215 track bones, `bAnimRotationOnly` False; AR:109, source label: ORIGINAL CLIENT VERIFIED). The sequences are AnimSequence exports 33-57 (`L/re/hit-sequence-names.md:30`). Only four export ids are named by a source: `sBeamShoot` 33, `sDeath1` 34, `sHit` 55, `sHitC` 56 (`L/registry/bindings-mechanical.md:90-92`). For the other 21 the id is `UNRESOLVED` (no source lists it; range 33-57). Lengths are AR:144-154 (source label: ORIGINAL CLIENT VERIFIED). "Clip kind" is the template kind each name is read as; the reading is STRONGLY INFERRED, a name is not a binding. Every row's evidence class is STRONGLY INFERRED and its C15 class is `confirmed original asset`, except where the C15 cell says otherwise.

| Clip | Export | Length (s) | Clip kind | AnimTree leaf | Server binding | C15 class |
|---|---|---|---|---|---|---|
| `sIdle` | UNRESOLVED | 2.5 | idle | leaf, `sIdle` | none | confirmed original asset |
| `cIdle1` | UNRESOLVED | 1.7 | idle variation or combat idle (not told apart) | leaf, `cIdle1` | none | confirmed original asset |
| `sRunF` | UNRESOLVED | 2.0 | run, forward | leaf, `sRunF` (looping) | none | confirmed original asset |
| `sStandtoCrouch` | UNRESOLVED | 0.967 | crouch entry | leaf, `sStandtoCrouch` | none | confirmed original asset |
| `sCrouchtoStand` | UNRESOLVED | 0.667 | crouch exit | no leaf: the leaf asks for `sCrounchtoStand` | none | available but incorrectly bound |
| `BuildupBegin` | UNRESOLVED | 0.367 | attack preparation (not stated) | no leaf | none | confirmed original asset |
| `BuildupIdle` | UNRESOLVED | 1.033 | attack preparation hold (not stated) | no leaf | none | confirmed original asset |
| `sBeacon` | UNRESOLVED | 5.367 | ability-specific (beacon) | no leaf | none | confirmed original asset |
| `sReTask` | UNRESOLVED | 1.4 | ability-specific (re-task) | no leaf | none | confirmed original asset |
| `sSkySummon` | UNRESOLVED | 2.167 | ability-specific (sky summon) | no leaf | none | confirmed original asset |
| `sBeamShoot` | 33 | 2.433 | attack (ranged beam) | no leaf; `Playback` by name | set 1632, sequence 3142, RECONSTRUCTED | confirmed original asset |
| `sMAttack1` | UNRESOLVED | 2.133 | attack (melee) | no leaf | none | confirmed original asset |
| `sPBAOEMAttack` | UNRESOLVED | 2.033 | attack (point-blank area, by name) | no leaf | none | confirmed original asset |
| `sEmitAura` | UNRESOLVED | 1.867 | ability-specific (aura) | no leaf | none | confirmed original asset |
| `sAffectGround` | UNRESOLVED | 2.367 | ability-specific (ground) | no leaf | none | confirmed original asset |
| `sGTBegin` | UNRESOLVED | 0.6 | ability-specific (ground target begin) | no leaf | none | confirmed original asset |
| `sGTIdle` | UNRESOLVED | 1.067 | ability-specific (ground target hold) | no leaf | none | confirmed original asset |
| `sGTEnd` | UNRESOLVED | 0.667 | ability-specific (ground target end) | no leaf | none | confirmed original asset |
| `sKnockdownBegin` | UNRESOLVED | 1.667 | knockdown, begin | no leaf | none | confirmed original asset |
| `sKnockdownIdle` | UNRESOLVED | 1.667 | knockdown, hold | no leaf | none | confirmed original asset |
| `sKnockdownEnd` | UNRESOLVED | 2.0 | knockdown, end | no leaf | none | confirmed original asset |
| `sStunned` | UNRESOLVED | 1.967 | stunned | no leaf | none | confirmed original asset |
| `sHit` | 55 | 0.467 | normal hit reaction | no leaf | none (the attacker's `Weapon` KD picks it) | confirmed original asset |
| `sHitC` | 56 | 1.367 | critical hit reaction | no leaf | none (as `sHit`) | confirmed original asset |
| `sDeath1` | 34 | 5.333 | death | no leaf; `Playback` by name | event set 570 sequence 1104 (a `Death` script that names no clip) | confirmed original asset |

"No leaf" means the tree names no node for the clip; the tree has only the five leaves below. A one-shot clip reaches the body through the `Playback` node, which the BodySet caches (`F/creature-oneshot-activation.md:24`, STRONGLY INFERRED). Sources: AR:135-138, AR:144-154; `L/registry/bindings-mechanical.md:90-92`; `L/re/hit-sequence-names.md:14`; `S/Events/Seed/npc_master_events.sql:56-72`; `S/Events/Seed/event_sets_sequences.sql:2123`; `S/Events/Seed/sequences.sql:209`.

### Clip kinds with no sequence

The AnimSet lists exactly 25 sequences, so every kind below has no sequence of its own. No clip is invented. Rows copy a C15 class from AR § 10 or `L/re/hit-sequence-names.md` where one exists; otherwise the class is `not searched exhaustively`.

| Template clip kind | Finding | Source | Evidence class | C15 class |
|---|---|---|---|---|
| ambient, variations | none beyond `sIdle` and `cIdle1` | AR:144-147 | UNRESOLVED | not searched exhaustively |
| awareness and alert; aggro; threat display | none in the AnimSet | AR:144-154 | UNRESOLVED | not searched exhaustively |
| weapon draw and holster; reload; aim | none; `BodySockets` is 0 and no aim node exists | AR:138, :166, :287 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence) | confirmed missing from the inspected sources (per AR § 10, S-1) |
| walk | none: no `sWalkF` and no walk band in the speed node | AR:138 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence) | confirmed missing from the inspected sources (per AR § 10, S-1) |
| backward, strafe, directional | none in the AnimSet; only `sRunF` exists | AR:144-154 | UNRESOLVED | not searched exhaustively |
| turn left and right; turn in place; upper-body and lower-body rotation | none; no turn node, SkelControl or aim node. Same search as [Titan clip kinds with no sequence](straegis-titan-79-animation.md#clip-kinds-with-no-sequence): nothing in the four Straegis packages. See dossier § 8 | AR:138, :159, :287-288 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence) | confirmed missing from the inspected sources (per AR § 10, S-1 and S-2) |
| start and stop; acceleration and deceleration | none; speed blending is `StandingBlendBySpeed` only | AR:136 | UNRESOLVED | not searched exhaustively |
| cover entry, idle, attacks and exit | none; crouch exists as two posture clips only | AR:144-154 | UNRESOLVED | not searched exhaustively |
| cast; channel | none by name. The `Buildup` pair and the `sGT` triple are candidates only; no source assigns them | AR:144-154 | UNRESOLVED | not searched exhaustively |
| recovery | none | AR:144-154 | UNRESOLVED | not searched exhaustively |
| glancing hit reaction | none: `sHitS` is absent | `L/re/hit-sequence-names.md:14` | STRONGLY INFERRED (answered from the package) | confirmed missing from the inspected sources (per `L/re/hit-sequence-names.md:14`) |
| corpse | none; whether the last frame of `sDeath1` holds is UNRESOLVED | AR:188 | UNRESOLVED | not searched exhaustively |
| respawn | none | AR:144-154 | UNRESOLVED | not searched exhaustively |
| hover and fly; flip, separate, assemble, orbit | none by name; any plate motion lives inside the clips (tracks never sampled). Same search as the Titan row above | AR:159-160, :288 | STRONGLY INFERRED (source label: ORIGINAL CLIENT VERIFIED, absence) | confirmed missing from the inspected sources (per AR § 10, S-2) |

### The AnimTree

Tree `MOB_StraegisFighter.MOB_StraegisFighter_AnimTree` [59]; BodySet [61] `AnimationTreeName` points at it and `CachedNodeNames` is [Playback] (AR:108). Unlike the Titan, the Fighter has its tree bound. For every row, source label: ORIGINAL CLIENT VERIFIED (AR:135-138); the dossier class is STRONGLY INFERRED.

| Node | Class | Export | Children and constraints | Source | C15 class |
|---|---|---|---|---|---|
| Root | AnimTree | 59 | `SGWAnim_MaskChooser` [1752] | AR:135 | confirmed original asset |
| `MaskChooser` | `SGWAnim_MaskChooser` | 1752 | `ChoiceSequences` [Playback]; children `TransitionByPosture` and `Playback`; no `NodeName` | AR:135, :188 | confirmed original asset |
| `TransitionByPosture` | `SGWAnim_TransitionByPosture` | 1754 | child of the MaskChooser; its inner nodes are not listed | AR:135 | confirmed original asset |
| `Playback` | `SGWAnim_SequenceListPlayer` | 1753 | child of the MaskChooser; its sequence list was not decoded (UNRESOLVED; `L/re/hit-sequence-names.md:33`, `:54`); the only player in the package | AR:135; `L/re/hit-sequence-names.md:30`, `:33`, `:54`; `F/creature-oneshot-activation.md:24` | confirmed original asset |
| `BlendByPosture` | `SGWAnim_BlendByPosture` | 1751 | under the posture nodes; the children are the nodes and leaves below | AR:136 | confirmed original asset |
| `StandingBlendBySpeed` | `AnimNodeBlendBySpeed` | 25 | Constraints [0, 30, 300, 900]; no walk band | AR:136, :138 | confirmed original asset |
| Random pair | `AnimNodeRandom` | 26, 27 | two nodes; which leaves each holds is UNRESOLVED | AR:136 | confirmed original asset |
| Leaves | `AnimNodeSequence` | UNRESOLVED | `sRunF` (looping), `sIdle`, `cIdle1`, `sStandtoCrouch`, `sCrounchtoStand`; the parent of each is not stated | AR:136 | confirmed original asset |
| Leaf `sCrounchtoStand` | data defect | UNRESOLVED | the leaf asks for `sCrounchtoStand`; the AnimSet has `sCrouchtoStand`. The stand-up transition finds no sequence (that nothing plays is STRONGLY INFERRED, not seen). Source label: ORIGINAL CLIENT VERIFIED (both names) | AR:137, :298 | available but incorrectly bound |
| Absent nodes | walk band, turn node, SkelControl, aim node | n/a | none exist (S-1) | AR:138 | confirmed missing from the inspected sources (per AR § 10, S-1) |

## Per-clip matrices (the 14 fields)

Each matrix has the clips as columns and the 14 template fields as rows, then the evidence class and C15 class of each clip. A cell is a short finding plus a source key in brackets; the key list is under each matrix. Field 14 reads `not tested` in every column. Common to every cell: package `Character\MOB_StraegisFighter.upk`, rig `StraegisFighter` [1755] with 215 track bones (AR:108-109). The skeleton is a plate rig, body class walker (dossier § 8). Frame counts are UNRESOLVED except where a source gives one. Notifies are UNRESOLVED for every clip except `sDeath1` and `BuildupBegin` (AR:158). The row for field 12 is a reading from the clip name (STRONGLY INFERRED); no source states an intended use except where cited.

### 3.1 Idle, locomotion and posture

| # | Field | `sIdle` | `cIdle1` | `sRunF` | `sStandtoCrouch` | `sCrouchtoStand` |
|---|---|---|---|---|---|---|
| 1 | Original package | `MOB_StraegisFighter.upk` [A1] | same [A1] | same [A1] | same [A1] | same [A1] |
| 2 | Asset and export name | `Generic.sIdle`, export UNRESOLVED (33-57) [A2] | `Generic.cIdle1`, UNRESOLVED [A2] | `Generic.sRunF`, UNRESOLVED [A2] | `Generic.sStandtoCrouch`, UNRESOLVED [A2] | `Generic.sCrouchtoStand`, UNRESOLVED [A2] |
| 3 | Skeleton and body type | `StraegisFighter` [1755], walker plate rig [A1] | same [A1] | same [A1] | same [A1] | same [A1] |
| 4 | Animation length | 2.5 s [A2] | 1.7 s [A2] | 2.0 s [A2] | 0.967 s [A2] | 0.667 s [A2] |
| 5 | Original AnimSet | `Generic` [58] [A1] | same [A1] | same [A1] | same [A1] | same [A1] |
| 6 | AnimTree and node | leaf `sIdle` under the posture nodes; parent UNRESOLVED [A3] | leaf `cIdle1`; parent UNRESOLVED [A3] | leaf `sRunF`, looping [A3] | leaf `sStandtoCrouch` [A3] | leaf asks `sCrounchtoStand`, so no match [A3] |
| 7 | Blend and transition | blend times UNRESOLVED; two `AnimNodeRandom` [26, 27] exist [A3] | as `sIdle` [A3] | `StandingBlendBySpeed` [25], Constraints [0, 30, 300, 900], no walk band [A3] | `TransitionByPosture` [1754] and `BlendByPosture` [1751]; times UNRESOLVED [A3] | as `sStandtoCrouch`; the stand-up finds no sequence [A3] |
| 8 | Notifications | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 9 | Event or ability | none; posture state | none | none; locomotion state | none; posture transition | none; posture transition |
| 10 | Current binding | client: tree bound via BodySet [61]; server: none [A4] | same [A4] | same [A4] | same [A4] | client: leaf typo; server: none [A3] |
| 11 | Missing links | which of `sIdle` and `cIdle1` plays when: UNRESOLVED | same | speed units against the 300 and 900 steps: UNRESOLVED | nothing sends a crouch posture in the sources read | the leaf name; no owner packet named by a source |
| 12 | Expected behaviour | idle loop (STRONGLY INFERRED from name) | combat idle or variation (not told apart; UNRESOLVED) | run loop (STRONGLY INFERRED) | stand to crouch (STRONGLY INFERRED) | crouch to stand (STRONGLY INFERRED) |
| 13 | Required correction | none identified | none identified | none identified; walk is absent by design of the original build (S-1) | none identified | rename the tree leaf; a client asset patch, candidate row in the NM-H06a report [A3] |
| 14 | Verification | not tested | not tested | not tested | not tested | not tested |
| | Evidence class | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED |
| | C15 class | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset | available but incorrectly bound |

Keys: A1 `L/re/straegis-articulation.md:108-110` (source label: ORIGINAL CLIENT VERIFIED); A2 `L/re/straegis-articulation.md:144-154`; A3 `L/re/straegis-articulation.md:135-138`, `:298`; A4 `F/creature-oneshot-activation.md:24` and `S/Events/Seed/event_sets_sequences.sql:2095-2123` (set 570 holds music and death rows, none naming these clips).

### 3.2 Build-up, beacon and summon

| # | Field | `BuildupBegin` | `BuildupIdle` | `sBeacon` | `sReTask` | `sSkySummon` |
|---|---|---|---|---|---|---|
| 1 | Original package | `MOB_StraegisFighter.upk` [B1] | same [B1] | same [B1] | same [B1] | same [B1] |
| 2 | Asset and export name | `Generic.BuildupBegin`, UNRESOLVED [B1] | `Generic.BuildupIdle`, UNRESOLVED [B1] | `Generic.sBeacon`, UNRESOLVED [B1] | `Generic.sReTask`, UNRESOLVED [B1] | `Generic.sSkySummon`, UNRESOLVED [B1] |
| 3 | Skeleton and body type | `StraegisFighter` [1755], walker plate rig | same | same | same | same |
| 4 | Animation length | 0.367 s [B1] | 1.033 s [B1] | 5.367 s [B1] | 1.4 s [B1] | 2.167 s [B1] |
| 5 | Original AnimSet | `Generic` [58] | same | same | same | same |
| 6 | AnimTree and node | no leaf; `Playback` by name if sent [B2] | no leaf [B2] | no leaf [B2] | no leaf [B2] | no leaf [B2] |
| 7 | Blend and transition | UNRESOLVED (not in the tree) | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 8 | Notifications | one notify at 0.0, `Notify` None, `Comment` None: an empty slot that fires nothing [B3] | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 9 | Event or ability | `Str-Buildup` pairs by name only [B4] | same pairing by name [B4] | none named; beacon family in the Beacon body is a different template | `Str-Retask` pairs by name only [B4] | Sky family pairs by name only [B4] |
| 10 | Current binding | none: no seed row names it [B5] | none [B5] | none [B5] | none [B5] | none [B5] |
| 11 | Missing links | original ability, its trigger and which template uses it: UNRESOLVED | same | same | same | same |
| 12 | Expected behaviour | wind-up before a skill (STRONGLY INFERRED from name) | wind-up hold | long set piece; plate motion plausible from the rig, not decoded [B1] | re-task (name only; UNRESOLVED) | summon from above (name only; UNRESOLVED) |
| 13 | Required correction | none identified; original data search is NM-D34-79d (cited, not done here) | same | same | same | same |
| 14 | Verification | not tested | not tested | not tested | not tested | not tested |
| | Evidence class | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED |
| | C15 class | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset |

Keys: B1 `L/re/straegis-articulation.md:144-154`, `:160`; B2 `L/re/straegis-articulation.md:136`; B3 `L/re/straegis-articulation.md:158`; B4 `L/re/straegis-articulation.md:179` (name match only; STRONGLY INFERRED); B5 `S/Events/Seed/npc_master_events.sql:56-72` (only set 1632 is authored for template 78).

### 3.3 Attacks

| # | Field | `sBeamShoot` | `sMAttack1` | `sPBAOEMAttack` | `sEmitAura` | `sAffectGround` |
|---|---|---|---|---|---|---|
| 1 | Original package | `MOB_StraegisFighter.upk` [C1] | same [C1] | same [C1] | same [C1] | same [C1] |
| 2 | Asset and export name | `Generic.sBeamShoot`, export 33 [C2] | `Generic.sMAttack1`, UNRESOLVED [C1] | `Generic.sPBAOEMAttack`, UNRESOLVED [C1] | `Generic.sEmitAura`, UNRESOLVED [C1] | `Generic.sAffectGround`, UNRESOLVED [C1] |
| 3 | Skeleton and body type | `StraegisFighter` [1755], walker plate rig | same | same | same | same |
| 4 | Animation length | 2.433 s, 73 frames [C2] | 2.133 s [C1] | 2.033 s [C1] | 1.867 s [C1] | 2.367 s [C1] |
| 5 | Original AnimSet | `Generic` [58] | same | same | same | same |
| 6 | AnimTree and node | `Playback` [1753] by name; no leaf [C2] | no leaf | no leaf | no leaf | no leaf |
| 7 | Blend and transition | UNRESOLVED; the `Playback` list was not decoded [C2] | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 8 | Notifications | UNRESOLVED; impact offset UNRESOLVED (NM-C08) [C2] | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 9 | Event or ability | ability 221 Energy Shock (set 385); `STR-Sing_Beam_*` KDs [68-72] are the beam hooks, bodies not read [C2] | `STR-HandToHand_Melee_*` KDs [63-67] pair by name; no melee ability in set 385 [C3] | none named (Melee or Sweep family by name only; UNRESOLVED) [C3] | Aura family by name only [C3] | Ground family by name only [C3] |
| 10 | Current binding | set 1632, sequence 3142 (event 1001, `KIS-SA_Effect_Source`), `sAnimOneShot` = `sBeamShoot`, `useAnims` = 1; RECONSTRUCTED (NM-D07), TEST ONLY / NOT TESTED LIVE [C4] | none [C4] | none | none | none |
| 11 | Missing links | the `STR-Sing_Beam_*` hook bodies are not read; playback rests on the cache rule (STRONGLY INFERRED); one-shot row pair is NM-C13 [C2] | no ability and no event row | same | same | same |
| 12 | Expected behaviour | ranged beam on use of 221 (RECONSTRUCTED pairing) [C2] | melee swing (name only; UNRESOLVED) | area attack at the body (name only; UNRESOLVED) | aura emit (name only; UNRESOLVED) | ground effect (name only; UNRESOLVED) |
| 13 | Required correction | none for the clip; the one-shot row is authored (NM-D07); lab proof owed | none identified; unused original clip | same | same | same |
| 14 | Verification | not tested | not tested | not tested | not tested | not tested |
| | Evidence class | RECONSTRUCTED (pairing); asset STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED |
| | C15 class | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset |

Keys: C1 `L/re/straegis-articulation.md:144-154`; C2 `L/registry/bindings-mechanical.md:90`, `L/re/straegis-articulation.md:185`; C3 `L/re/straegis-articulation.md:167`, `:179`; C4 `S/Events/Seed/npc_master_events.sql:56-72` (seed comments "RECONSTRUCTED (NM-D07)") and `S/Entities/Seed/npc_ability_presentation.sql:33-34` (template 78, ability 221, set 1632).

### 3.4 Ground target and knockdown

| # | Field | `sGTBegin` | `sGTIdle` | `sGTEnd` | `sKnockdownBegin` | `sKnockdownIdle` |
|---|---|---|---|---|---|---|
| 1 | Original package | `MOB_StraegisFighter.upk` [D1] | same | same | same | same |
| 2 | Asset and export name | `Generic.sGTBegin`, UNRESOLVED [D1] | `Generic.sGTIdle`, UNRESOLVED [D1] | `Generic.sGTEnd`, UNRESOLVED [D1] | `Generic.sKnockdownBegin`, UNRESOLVED [D1] | `Generic.sKnockdownIdle`, UNRESOLVED [D1] |
| 3 | Skeleton and body type | `StraegisFighter` [1755], walker plate rig | same | same | same | same |
| 4 | Animation length | 0.6 s [D1] | 1.067 s [D1] | 0.667 s [D1] | 1.667 s [D1] | 1.667 s [D1] |
| 5 | Original AnimSet | `Generic` [58] | same | same | same | same |
| 6 | AnimTree and node | no leaf [D2] | no leaf | no leaf | no leaf | no leaf |
| 7 | Blend and transition | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 8 | Notifications | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 9 | Event or ability | `Str-GTStart` pairs by name only [D3] | none named | `Str-GTEnd` pairs by name only [D3] | none named; no knockdown effect is seeded for 78 | none named |
| 10 | Current binding | none [D4] | none | none | none | none |
| 11 | Missing links | the ability that targets the ground and its trigger: UNRESOLVED | same | same | what applies a knockdown to a Fighter: UNRESOLVED | same |
| 12 | Expected behaviour | begin of a three-part ground-target cycle (name only; UNRESOLVED) | hold (name only) | end (name only) | begin of a three-part knockdown (name only) | hold (name only) |
| 13 | Required correction | none identified; original data search is NM-D34-79d | same | same | same | same |
| 14 | Verification | not tested | not tested | not tested | not tested | not tested |
| | Evidence class | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED |
| | C15 class | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset |

Keys: D1 `L/re/straegis-articulation.md:144-154`; D2 `L/re/straegis-articulation.md:136`; D3 `L/re/straegis-articulation.md:179`; D4 `S/Events/Seed/npc_master_events.sql:56-72`.

### 3.5 Reactions and death

| # | Field | `sKnockdownEnd` | `sStunned` | `sHit` | `sHitC` | `sDeath1` |
|---|---|---|---|---|---|---|
| 1 | Original package | `MOB_StraegisFighter.upk` [E1] | same | same | same | same |
| 2 | Asset and export name | `Generic.sKnockdownEnd`, UNRESOLVED [E1] | `Generic.sStunned`, UNRESOLVED [E1] | `Generic.sHit`, export 55 [E2] | `Generic.sHitC`, export 56 [E2] | `Generic.sDeath1`, export 34 [E3] |
| 3 | Skeleton and body type | `StraegisFighter` [1755], walker plate rig | same | same | same | same |
| 4 | Animation length | 2.0 s [E1] | 1.967 s [E1] | 0.467 s, 14 frames [E2] | 1.367 s, 41 frames [E2] | 5.333 s, 160 frames [E3] |
| 5 | Original AnimSet | `Generic` [58] | same | same | same | same |
| 6 | AnimTree and node | no leaf | no leaf | no leaf; `Playback` [1753] reachability not decoded [E2] | no leaf; as `sHit` [E2] | `Playback` [1753]; the MaskChooser has no `NodeName` [E4] |
| 7 | Blend and transition | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED |
| 8 | Notifications | UNRESOLVED | UNRESOLVED | UNRESOLVED | UNRESOLVED | one notify at 0.0, `Notify` None, `Comment` None: fires nothing [E5] |
| 9 | Event or ability | none named | `Str-Stunned` pairs by name only [E6] | the attacker's `Weapon`-slot KD (`Hit`, `HitMelee`, `HitBurst`) names `sHit` [E2] | `Str-HitCritical` pairs by name only [E6] | `Death_MOB_StraegisFighter` KD [62] (`Str-Death`, bone `Heart`) [E7] |
| 10 | Current binding | none | none | none: the `Playback` player does not select it [E2] | none | event set 570, sequence 1104 (event 5001, `KIS-abilities_human.Death`); names no clip, so which clip a death reaches is UNRESOLVED; CURRENT CIMMERIA IMPLEMENTATION [E8] |
| 11 | Missing links | what applies the end state: UNRESOLVED | what stuns a Fighter: UNRESOLVED | decode the `Playback` list; the Kismet link of the hit kinds was not decoded [E2] | same; `sHitS` absent [E2] | NM-C10 did not cover body 78, so on-screen play is UNRESOLVED [E4] |
| 12 | Expected behaviour | end of the knockdown cycle (name only) | stunned loop (name only) | normal flinch (STRONGLY INFERRED) | critical flinch (STRONGLY INFERRED) | death clip, then Death KD effect (STRONGLY INFERRED) |
| 13 | Required correction | none identified | none identified | none identified; lab proof owed that a hit plays a hit clip at all [E2] | same | none identified; lab proof owed |
| 14 | Verification | not tested | not tested | not tested | not tested | not tested |
| | Evidence class | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED | STRONGLY INFERRED (row CURRENT CIMMERIA IMPLEMENTATION) |
| | C15 class | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset | confirmed original asset |

Keys: E1 `L/re/straegis-articulation.md:144-154`; E2 `L/re/hit-sequence-names.md:14`, `:53-54`, `:61`; `L/re/straegis-articulation.md:187`; `L/registry/bindings-mechanical.md:91`; E3 `L/registry/bindings-mechanical.md:92`; E4 `L/re/straegis-articulation.md:188`; E5 `L/re/straegis-articulation.md:158`; E6 `L/re/straegis-articulation.md:179`; E7 `F/death-kismet-graph.md:100`; E8 `S/Events/Seed/sequences.sql:209`, `S/Events/Seed/event_sets_sequences.sql:2123`, `S/Entities/Seed/entity_templates.sql:197` (template 78, `event_set_id` 570).
