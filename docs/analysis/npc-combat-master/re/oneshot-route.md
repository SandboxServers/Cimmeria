# One-shot route for creature bodies without CachedNodeNames (NM-C01)

Status label for this whole file: `TEST ONLY / NOT TESTED LIVE`. Nothing here is live-verified. No lab, no x64dbg, no live client was used.

Index base: every export number in this file is 1-based (`pkg.exports[n-1]`), the same base as the `upk_parser.py` survey. Baseline numbers in `creature-oneshot-activation.md` for `KIS-abilities_human` are one lower than these (its `#1359` is export `#1360` here); the numbers below were re-read, not copied.

Evidence classes used: ORIGINAL CLIENT VERIFIED, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED. Status labels: Original asset verified, Strongly inferred, Not tested, Unresolved.

## 1. Baseline (citations only)

- Cache rule (pawn+0x3fc, filled from BodySet `CachedNodeNames`; no cache and `bSearchAnimTree` False means the op plays nothing): `creature-oneshot-activation.md` § 1.2-1.3.
- The 28 tree-searching ops and their 12 (package, sequence) pairs: `creature-oneshot-activation.md` § 4 L164-170. This file re-reads them in § 2.
- The five BodySets have no `CachedNodeNames` and each has a `Playback` sequence-list player: § 5 L189-198 (table), L202 (reasoning).
- Creature deaths already play through the `bSearchAnimTree` True ops of `KIS-abilities_human.Death`: § 4 L172 and [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md). Cited here, not re-derived.
- Body assets: `.claude/agent-memory/game-archaeology-specialist/organic-creature-assets-nr05.md`, `docs/reverse-engineering/findings/scavdog-attack-binding.md`, `scavdog-combat-assets.md`, `pru-scavdog-attack-anims.md` (cited by the packet; not re-read in this pass).
- Method of this pass: `tools/upk_parser.py` (`PackageReader.parse()`, `read_export_properties`, `get_export_class_name`) run with `python -I` from a scratch script outside the repo. The `VariableLinks` blob was decoded by locating each link name string and the `SeqVar` export index stored just before it. No `.uc`, no decompiled body and no client file is copied here.

## 2. Tree-search sweep (12 pairs)

Each row: package; sequence; tree-searching ops (1-based); `SequencePlayerNode` (blank = default `Playback`); where the op's animation name comes from; the server-route question (O5); what else the op does on the actor; verdict.

The name source was read from the `AnimationName` link of each op: the `SeqVar_*` export feeding it, its `VarName`, its literal value, and whether another op in the same sequence writes to it.

| # | Package | Sequence (export) | Ops (1-based) | Node | Animation-name source (read) | Other effects on the actor | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | `KIS-abilities_human` | `Death` (#2585) | #1360-#1371 (12 PlayOneShot) | `cPlayback` on #1360, #1364, #1365, #1367, #1369, #1371; default on the rest | Literal on the SeqVar: `cDeath1Pose`, `sDeath1`, `sDeath2`, `xFocus` and similar, on `SeqVar_Name` #3222-#3234. No NVP key (no `VarName`). | Sound, emitter, component slot data, freeze-thaw | `server route exists (KIS-abilities_human.Death)`, cited from [death-kismet-graph.md](../../../reverse-engineering/findings/death-kismet-graph.md). Not re-derived. |
| 2 | `KIS-abilities_human` | `KIS-SA_Beam_Source` (#2592) | #1378 | default | Literal `sMAttack1` on `SeqVar_Name` #3243. No `VarName`. A fixed name, not an NVP. | Spawns emitter #1983 on the target | `UNRESOLVED` (a fixed humanoid name; the body AnimSet check was not made) |
| 3 | `KIS-abilities_human` | `KIS-SA_Burst_Target` (#2597) | #1383, #1384 | default | `SeqVar_Name` #3256 and #3257: unset (no literal, no `VarName`), and no op in the sequence writes to them. | Emitters, sound, attach to actor | `not usable (name unset: no literal, no NVP key, no writer)` |
| 4 | `KIS-abilities_human` | `KIS-SA_Effect_Target` (#2611) | #1396 | default | Literal `sDeath1` on `SeqVar_Name` #3304. No `VarName`. | Emitters, sound, freeze-thaw, PlayBIE | `UNRESOLVED` (fixed name; body AnimSet check not made) |
| 5 | `KIS-abilities_human` | `KIS-SA_Melee_Target` (#2613) | #1398 (`cPlayback`), #1399 | #1398 `cPlayback`; #1399 default | `SeqVar_Name` #3318 and #3317: unset, no `VarName`, no writer. | Emitters, sound, compare-object | `not usable (name unset: no literal, no NVP key, no writer)` |
| 6 | `KIS-abilities_human` | `KIS-superAbilityCDEffectSource` (#2622) | #1421 | default | `SeqVar_Name` #3349: `VarName=one_shot_anim`, default `sMAttack1`. Named by `VarName`, so an NVP `one_shot_anim` can set it. | Recoil (x10), emitters, attach to actor, action begin/end, effect pulse, distance check | `UNRESOLVED` (NVP-fed; body AnimSet and side-effect check not made) |
| 7 | `KIS-abilities_human` | `KIS-superAbilityGeneral` (#2623) | #1441, #1442, #1444 | default | #1441: `SeqVar_Name` #3360 `VarName=one_shot_anim`, default `sMAttack1`. #1444: `SeqVar_Name` #3358 `VarName=oneShotAnim`, no default. #1442: the name link was not located by the window scan (its baseline number is #1441). | Recoil (x18), emitters, sound, attach to actor, action begin/end, PlayBIE, distance check | `UNRESOLVED` (NVP-fed for #1441 and #1444; #1442 not located; body AnimSet and side-effect check not made) |
| 8 | `KIS-abilities_human` | `KIS-superAbilityGeneralEffect` (#2624) | #1446 | default | `SeqVar_Name` #3366: `VarName=oneShotAnim`, no default. NVP-fed. | Emitters, sound, attach to actor, PlayBIE | `UNRESOLVED` (NVP-fed; body AnimSet and side-effect check not made) |
| 9 | `KIS-abilities_asgard` | `KIS-SA_Beam_Source` (#167) | #75 | default | `SeqVar_Name` #260: unset, no `VarName`, no writer in the sequence. (`Target` link: `SeqVar_Object` #279.) | `SpawnEmitter` #112, #114, #115 on the target | `not usable (name unset: no literal, no NVP key, no writer)` |
| 10 | `KIS-abilities_asgard` | `KIS-SA_Melee_Target` (#168) | #76, #77 (`cPlayback`) | #77 `cPlayback`; #76 default | `SeqVar_Name` #266 (#76) and #265 (#77): unset, no `VarName`, no writer. | `SpawnEmitter` #117, `PlaySound` #89 | `not usable (name unset: no literal, no NVP key, no writer)` |
| 11 | `KIS-abilities_asgard` | `KIS-SA_Sing_Source` (#169) | #79 | default | `SeqVar_Name` #269: unset, no `VarName`, no writer. | `SpawnEmitter` #118, #120 | `not usable (name unset: no literal, no NVP key, no writer)` |
| 12 | `KIS-abilities_tests` | `KIS-15_CA_DroneTankDeath` (#2022) | #968 | default | Name link not located by the window scan (only `Target` was read: `SeqVar_Object` #3659). The name source is not read. | Death-side effects (spawn emitter, entity death event, freeze-thaw) | `UNRESOLVED` (name link not located; a test sequence, not a body route) |

Notes on the sweep:

- Evidence class for the name reads: ORIGINAL CLIENT VERIFIED / Original asset verified (export properties of the named exports). The "no writer" finding is STRONGLY INFERRED: it checks only `VariableLinks` and `OutputLinks` of the sibling exports in the same sequence.
- "Unset" means the `SeqVar_Name` export has no `NameValue` and no `VarName` in its tagged properties. A default from the class is possible but not read.
- NVP mechanism (for rows 6-8): an NVP named like the `VarName` sets the variable. This matches the baseline's `sAnimOneShot`/`cAnimOneShot` reading (`creature-oneshot-activation.md` § 5, L202). STRONGLY INFERRED / Strongly inferred; the name-to-variable binding in the client was not traced.

**O5 answer (asked in `creature-oneshot-activation.md` § 7):** UNRESOLVED.
- Yes for the NVP mechanism: `KIS-superAbilityGeneral` (#1441, #1444), `KIS-superAbilityCDEffectSource` (#1421) and `KIS-superAbilityGeneralEffect` (#1446) take their name from a `SeqVar_Name` whose `VarName` an NVP can set.
- No for `KIS-SA_Beam_Source` (asgard and human): the human op has a fixed literal, and the asgard op has an unset name with no key. Also no for `KIS-SA_Burst_Target` and the two `KIS-SA_Melee_Target` pairs (unset names).
- Not settled: whether a body's AnimSets contain the name (`sMAttack1`, `one_shot_anim` values), and whether tree search finds `Playback` in each of the five trees. Neither was checked in this pass. Until both are, no route is proven, so no verdict is `yes`.

## 3. Verdicts (templates 71, 73, 74, 75, 76)

One row per template. Verdict words per the packet. Death is cited from § 2 row 1 and § 1; attack and hit are not settled.

| Template | Creature | BodySet (export, 1-based) | Attack verdict | Hit verdict | Death verdict | Evidence class | Status label |
|---|---|---|---|---|---|---|---|
| 71 | Carnosaur | `BS_MOB_Carnosaur` (#44) | `UNRESOLVED` (NVP-fed ops exist in § 2 rows 6-8; the body's AnimSets were not read for `sMAttack1`/`one_shot_anim`; list in § 7) | `UNRESOLVED` (no hit-name list read for this body) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED (death: cited) | Unresolved (attack, hit); Strongly inferred (death) |
| 73 | Lenny | `BS_MOB_Lenny` (#77); `BS_MOB_LennyBaby` (#78) also has no cache | `UNRESOLVED` (as 71) | `UNRESOLVED` (as 71) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED | Unresolved (attack, hit); Strongly inferred (death) |
| 74 | AMBRat | `BS_MOB_Rat` (#19) | `UNRESOLVED` (as 71) | `no animation in the body (missing-resource list)` (spec: AMBRat has no hit sequence; `hit-sequence-names.md` is in `c1-integration`, not read here) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED | Unresolved (attack); Strongly inferred (hit, death) |
| 75 | Rhinolion | `BS_MOB_Rhinolion00` (#30) | `UNRESOLVED` (as 71) | `UNRESOLVED` (as 71) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED | Unresolved (attack, hit); Strongly inferred (death) |
| 76 | ScavDog | `BS_MOB_ScavDog` (#26) | `UNRESOLVED` (as 71; the seeded 3100 uses `KIS-SA_Effect_Source`, which has `bSearchAnimTree` False, so it is outside § 2) | `UNRESOLVED` (as 71) | `server route exists (KIS-abilities_human.Death)`, cited | STRONGLY INFERRED | Unresolved (attack, hit); Strongly inferred (death) |

No row for 70, 79, 80 or 81 (out of scope, per the packet).

Attack-verdict reasoning, the same for all five: the only server-settable tree-search routes are § 2 rows 6-8 (NVP-fed `one_shot_anim` / `oneShotAnim`). Settling them needs (a) the five AnimSets read for the name values, and (b) the `Playback` node found by tree search. Neither is done. The packet's `client patch required` is not written for any row: no verdict is final yet, so § 5 is empty.

## 4. Server route spec

No route is verified, so no `sequences` or `sequences_nvp` rows are given. NM-C14 must not author rows for these five templates from this file yet. Candidate for the next pass (not a route): event sequence `KIS-abilities_human.KIS-superAbilityGeneral`, NVP `one_shot_anim` (or `oneShotAnim` for #1444), value the body's own attack name read from its AnimSet.

## 5. Client-patch edits (NM-K05 gate)

None. No template has a `client patch required` verdict in § 3, so no edit row is written. The baseline candidate (a), `CachedNodeNames = (Playback)` on the BodySet export (`creature-oneshot-activation.md` § 5, L203), is recorded only as a candidate. It is not an edit until a verdict requires it, and the blast radius of (b) (`bSearchAnimTree` on `KIS-SA_Effect_Source`) is not listed because (b) is not needed.

## 6. Missing resources

- AnimSet names for the five bodies: the values `sMAttack1` (human `KIS-SA_Beam_Source`, `superAbilityGeneral` default) and `one_shot_anim` / `oneShotAnim` (NVP values) were not checked against any AnimSet. Where looked: none yet. To do: read each BodySet's mesh AnimSets.
- AMBRat hit sequence: none (spec-cited; not re-read here).
- Tests sequence `KIS-15_CA_DroneTankDeath` name link (row 12): not located; not a body route.

## 7. Open items

- O5 (above): UNRESOLVED. Settling evidence: read the five bodies' AnimSet sequence names for `sMAttack1` and the NVP names (Section 2 rows 6-8 and 7 for `#1442`).
- Tree search for `Playback` in each of the five trees (baseline § 5): not checked here.
- Probe line for NM-V03 (lab checkpoint, not run here): on one ScavDog, fire `KIS-abilities_human.KIS-superAbilityGeneral` with NVP `one_shot_anim=sMAttack1` and log whether the attack plays. `TEST ONLY / NOT TESTED LIVE`; the packet does not ask for a lab run.
- Death (row 1) is cited; re-check only if the Death route is challenged.
