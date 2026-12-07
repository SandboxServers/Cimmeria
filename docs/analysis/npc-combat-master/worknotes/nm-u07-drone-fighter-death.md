---
title: "NM-U07: Drone 81 and Fighter 78 death chain"
type: worknote
packet: NM-U07
campaign: npc-combat-master
base_commit: ecb15108a
last_updated: 2026-12-07
---

# NM-U07: Drone 81 and Fighter 78 death chain

Spec: `work-packets-ad7.md` § 4.6. Inputs: addendum § 4.1 and § 4.6 observations of 2026-12-07. Base: `ecb15108a`. Docs only; no lab driving, no x64dbg, no client writes. Static RE used headless Ghidra (`tools/re/ghidra-headless/Probe.java`, `-readOnly`) on `SGW.exe`.

The #2290 corpse guard is not a fix for either body and is not discussed further.

## 1. Player-reported observations (quoted)

| Row | NPC | Quote |
|---|---|---|
| § 4.1 / § 4.6 | Ancient Drone, template 81 | "remains standing after death"; "no visible animations observed" |
| § 4.1 / § 4.6 | Straegis Fighter, template 78 | "continues idling after death"; "a possible melee attack animation was observed" |

These are player-reported evidence. Nothing below writes them as client-verified playback.

## 2. The server death send (both bodies)

CURRENT CIMMERIA IMPLEMENTATION, `crates/cell-combat/src/cell/abilities/death/side_effects.rs` at `ecb15108a`:

- Line 27: `const EVENT_ENTITY_DEATH: i32 = 5001;`.
- Line 39: the event set is hard-coded to 1025 for every entity (`.map(|_| 1025)`). The template's own `event_set_id` is not read on this path.
- The lookup `sequence_map[(1025, 5001)]` returns sequence 2140 (`event_sets_sequences.sql:33`, row `(1025, 2140)`), script `KIS-abilities_human.Death`.
- Lines 42-60: `onSequence` (`ON_SEQUENCE`, line 58) with source = target = the dying entity, PrimaryTarget 1, ImpactTime 0, no NVPs, ViewType 0, InstanceId 0, routed `WireRoute::SelfAndWitnesses` (line 60).
- Wire order on death: HEALTH update, then `onStateFieldUpdate` (BSF_Dead set, BSF_InCombat cleared), then `onSequence`.

Both templates carry event set 570 (Fighter `entity_templates.sql:199`, Drone template 81 `entity_templates.sql:184`). Set 570's death row is sequence 1104, the same `KIS-abilities_human.Death` script (CURRENT CIMMERIA IMPLEMENTATION seed). So reading 570 instead of 1025 would send the same Kismet script: switching sets is not a route (STRONGLY INFERRED from the seed rows; same script name).

The server sends; whether the client plays is the subject of §§ 3-4. "Server sends 2140" is not "client played death".

## 3. What the death script needs from a body

ORIGINAL CLIENT VERIFIED (cooked Kismet, NM-C10 `re/death-presentation.md`):

- `SeqAct_ComponentSlotData` #739 reads slot `Abilities`, key `Death`. Hook present (float 1.0): link 1, which plays `sDeath1` on node `Playback` (#1362) and `cDeath1` on `cPlayback`. No hook: link 1 or 2 at random.
- The one-shots use `bSearchAnimTree = True`. Their mask names are `MaskChooser`, `PlaybackChooser`, `StationaryChooser` with BeginTarget 1.
- The mask pass `FUN_00dcc3b0` (in play op `0x00dcc570`) calls `FUN_00dcc100` and `FUN_00dcc1b0`. Each walks the action's mask list (`this+0xdc`, count `this+0xe0`, stride 0x20), looks a node up by name (`FUN_00dcf080` / `FUN_00dcf150`), and only if found sets its target weight. An unfound name is skipped silently (ORIGINAL CLIENT VERIFIED, decompiled this packet).
- `Completed` drives FreezeThaw #990.
- A clip name the AnimSet lacks leaves the node idle.

NM-C10 found bodies 74/75 show nothing because their blend list is unnamed, so `sDeath1` plays at weight 0. Passing bodies name the node `PlaybackChooser`. NM-C10 covered 81 (FAIL, death-presentation.md § 6) but not 78.

### 3.1 New static finding: `SGWAnim_MaskChooser` picks its child itself

`FUN_00e93400` (`SGWAnimMaskChooser_TickAnim`, address map § USGWAnim_MaskChooser), decompiled this packet, ORIGINAL CLIENT VERIFIED as code:

```
UAnimNodeBlendList__vfunc_72(this, dt, ...);          // base tick
if (FUN_00e93370(this+0xE8)) { weight=1.0; SetActiveChild(1, this+0x118); return; }
if (FUN_00e93370(this+0xF4)) { weight=0.0; SetActiveChild(0, this+0x118); return; }
if (this+0x120 >= threshold) SetActiveChild((int)this+0x120, this+0x118);
```

`FUN_00e93370(list)` returns 1 if any node in the list has bit 2 set at `node+0xC0` and a non-null `node+0xCC`.

Reading, STRONGLY INFERRED (field names not recovered): `this+0xE8` is the resolved `ChoiceSequences` node list, `node+0xC0` bit 2 is `bPlaying`, `node+0xCC` is the bound `AnimSeq`. So a MaskChooser shows child 1 while any of its choice sequences is playing a bound clip, and falls back to child 0 when none is, whatever its `NodeName`. The NodeName only matters for the Kismet mask pass in § 3.

CONFLICT: docs/reverse-engineering/address-map.md:1126 labels this+0xE8 "aim/override state" (selects child 1 "when aim active"). This reading of the same code is a different STRONGLY INFERRED interpretation; which field this+0xE8 holds is UNRESOLVED until the writer of this+0xE8 is read (open question 4, § 6).

Consequence: an unnamed MaskChooser is not automatically the 74/75 failure. It depends on whether its `ChoiceSequences` resolves to a node that is the child-1 player.

## 4. Ancient Drone 81

### 4.1 What the client tree can play

ORIGINAL CLIENT VERIFIED (`MOB_AncientDrone.upk`; `re/ancient-drone.md` § 1, `re/hit-sequence-names.md:38`, `re/upk-patcher-capability-audit.md:149`):

- AnimTree 33. Root an unnamed `SGWAnim_MaskChooser` (0-based 130), no `NodeName`. Children: `Masked` → BlendBySpeed [13] (weight 1), `UnMasked` → an empty AnimNodeSequence [15] (weight 0).
- No `SGWAnim_SequenceListPlayer`, no `Playback`, no `PlaybackChooser`. BodySet 35 has no `CachedNodeNames`.
- AnimSet `AncientDrone_Anim` (32) holds `Death1` (2.467 s) and `Death2` (3.433 s); there is no `sDeath1`/`sDeath2`.
- BodyComponent 34: KismetData, sockets, particles and sounds empty, so no `Death` hook.

Death chain on this body:

1. Server sends 2140 (§ 2). CURRENT CIMMERIA IMPLEMENTATION.
2. ComponentSlotData finds no `Death` hook, takes link 1 or 2 (ORIGINAL CLIENT VERIFIED graph).
3. `sDeath1` on `Playback`: no node named `Playback` exists, and the clip name does not exist in the AnimSet. Mask pass finds none of its three names and skips them (§ 3).
4. Nothing on the tree changes; the MaskChooser's choice list has nothing playing, so it stays on `Masked` (idle/run). STRONGLY INFERRED from § 3.1.

Result: the stock client cannot show a Drone death. STRONGLY INFERRED (no live run). This matches "remains standing" and "no visible animations": the stock tree plays only `Idle1`/`Idle2_Idle` and a one-frame `run` (`re/ancient-drone.md` § 2.2, ORIGINAL CLIENT VERIFIED assets).

### 4.2 Hover: legitimate, not broken locomotion

ORIGINAL CLIENT VERIFIED (`re/hover-bodies.md` § 1): the hover is modelled into the mesh. `b_ROOT` sits 2.70 m above Origin; the mesh bottom is 2.03 m above Origin. There is no hover mechanism in code. The death clips would lower the root to 0.23 m.

CURRENT CIMMERIA IMPLEMENTATION: the server clamps a moving NPC's Y to the navmesh floor (`grounded_y`), and the seed Y is on the floor (debug-area spawn 14349 at y -2.16; gallery spawn 13302 at 23.06).

So a dead Drone floating 2 m up is the mesh's rest pose with no death clip played. It is not a locomotion fault. STRONGLY INFERRED; corpse height without K08 stays UNRESOLVED (`hover-bodies.md` open item 3).

### 4.3 Server-only route

None. No event set or sequence can add a tree node, rename a clip, or add a BodyComponent hook. Set 570/1104 calls the same script (§ 2). STRONGLY INFERRED. Scripts outside `KIS-abilities_human` were not searched for a one-shot naming `Death1` (NM-C10 O5); none is known.

Fix route: client patch NM-K08 (rows K08-A1..A11 of `re/ancient-drone.md` § 6.1, including the alias of `Death1`/`Death2` to the names the death script plays, row K08-A6). Gate: OD-5 (client-patch distribution), with D-NM10/D-NM27. RECOMMENDED. NM-U08 gets no Drone seed rows; the Drone stays on NM-K08.

Lineup template 1566 shares body 81 (event set NULL, faction 1). The death send is the same set 1025, so the same result applies. STRONGLY INFERRED.

## 5. Straegis Fighter 78

### 5.1 What the client tree can play

ORIGINAL CLIENT VERIFIED (`MOB_StraegisFighter.upk`; `npc/straegis-fighter-78-animation.md`, `re/hit-sequence-names.md:30`, `re/straegis-articulation.md:188`):

- AnimTree 59 → `SGWAnim_MaskChooser` [1752], **no NodeName**, `ChoiceSequences [Playback]`. Children: `SGWAnim_TransitionByPosture` [1754] (idle/locomotion) and `SGWAnim_SequenceListPlayer` `Playback` [1753].
- BodySet 61 has `CachedNodeNames [Playback]`.
- The Titan's MaskChooser is named `PlaybackChooser` (`straegis-articulation.md:77`); the Fighter's is not.
- AnimSet `Generic` [58], 25 clips, includes `sDeath1` (export 34, 5.333 s, one empty notify), `sBeamShoot` (33, 2.433 s), `sMAttack1` (2.133 s), `sPBAOEMAttack` (2.033 s), `sHit` (55), `sHitC` (56). No dead-hold loop clip.
- BodyComponent Death KD `Death_MOB_StraegisFighter` [62] (`Str-Death`, bone Heart), so the `Death` hook exists and the script takes link 1 (`sDeath1` on `Playback`).

### 5.2 Death chain and candidate causes

1. Server sends 2140 (§ 2). CURRENT CIMMERIA IMPLEMENTATION.
2. Link 1: `sDeath1` on `Playback`. Node and clip both exist (`bSearchAnimTree = True` finds `Playback`). ORIGINAL CLIENT VERIFIED assets.
3. Mask pass: `MaskChooser`, `PlaybackChooser`, `StationaryChooser` are all unfound, skipped (§ 3).
4. Whether `Playback` shows depends on § 3.1.

Two candidate causes, both UNRESOLVED:

- **C1, the tree falls back to idle after the clip.** If `this+0xE8` holds `Playback`, the MaskChooser shows child 1 while `sDeath1` plays (5.3 s), then returns to child 0 (TransitionByPosture idle) when the clip ends. If FreezeThaw on `Completed` does not stop the tree before the blend back, the corpse ends up idling. This explains both quotes: the death swing was seen as "a possible melee attack", then the body "continues idling". STRONGLY INFERRED from the decompiled TickAnim; the freeze-versus-blend ordering is not read.
- **C2, 74/75 shape.** If `this+0xE8` does not resolve `Playback` (for example it is filled from a name the cooked node lacks), `Playback` stays at weight 0 for every one-shot, death included, and the body idles throughout. Then the "melee" sighting must be something else (§ 5.4). STRONGLY INFERRED as a possibility only.

Evidence that splits them: whether attack one-shots on this body are visible. Effect_Source masks `PlaybackChooser` with `bSearchAnimTree = False` (`docs/reverse-engineering/findings/creature-oneshot-activation.md`), which the Fighter cannot satisfy by name, so a visible `sBeamShoot` would prove the § 3.1 auto-switch works on this tree and favour C1. Existing contrast, player-reported: the Beacon (77), whose MaskChooser is named PlaybackChooser (registry/turning-creatures.md:235), showed its death animation in the same session (addendum § 4.13), the Fighter (unnamed) did not. This is consistent with the name-dependent mask pass (C2) and is not explained by the auto-switch alone (C1); STRONGLY INFERRED, one observation per body.

### 5.3 Server-only route

None found. RECOMMENDED: treat as "no server route" pending NM-V16.

- Set 570/1104 sends the same script (§ 2).
- Under C1 the server cannot keep `Playback` active after the clip ends; there is no looping dead clip in `Generic` to send. Re-sending death would replay the fall, not hold it.
- Under C2 no sequence can reach `Playback` on this tree.

Fix route by cause, PROPOSAL:

- C2: a client patch naming MaskChooser [1752] `PlaybackChooser` (the Titan's name), the NM-C10 74/75 patch shape. New NM-K packet; OD-5 gated.
- C1: a client patch on the death hold (FreezeThaw ordering or a hold on the MaskChooser choice), shape not yet designed. Same OD-5 gate. Needs the freeze code read first.

NM-U08 gets no Fighter seed rows.

### 5.4 Which attack did the player see? Candidates

| # | Candidate | Server binding | Label |
|---|---|---|---|
| A | `sDeath1` itself (5.3 s death swing) seen before the idle fallback (C1) | set 1025 / seq 2140, sent on every death | STRONGLY INFERRED candidate |
| B | `sBeamShoot` (2.4 s), Energy Shock | ability 221 → set 1632 / seq 3142, `KIS-SA_Effect_Source`, `sAnimOneShot = sBeamShoot`; presentation `npc_ability_presentation.sql:33-34` | RECONSTRUCTED binding (NM-D07) |
| C | `sHit` / `sHitC` on `Playback` from the final hit reaction | Target-side hit keys (`re/hit-sequence-names.md`) | STRONGLY INFERRED possible |
| D | `sMAttack1`, `sPBAOEMAttack` | none in seeds; the server cannot send them | UNRESOLVED, unlikely |
| E | An idle variation or posture transition misread | tree default; no send | UNRESOLVED |

A or C fits a sighting at the moment of death; B fits a sighting during the fight. The quote does not say which.

## 6. Questions for NM-V16 (live, separate packet)

1. Drone 81: after a kill, is any death motion visible? Expected none (§ 4.1).
2. Fighter 78: on a kill, does a fall play and then return to idle (C1), or does nothing play (C2)? Record the time from the `onSequence` row in the packet tap to the return to idle; C1 predicts about 5.3 s.
3. Fighter 78: during a fight, is `sBeamShoot` visible on Energy Shock casts? Visible favours C1.
4. Read `SGWAnim_MaskChooser`'s `ChoiceSequences` resolution (who fills `this+0xE8`) and FreezeThaw #990's effect on the tree, statically, before any patch design.
5. Fighter 78 and Beacon 77 on the same kill, side by side: does only the named tree show the fall?

## 7. C-A7 Hand-off

| Finding id | Observation (quoted, § 4 row id) | Candidate cause | Label | Evidence (file:line, commit, test row) | Fix route | Proposed packet |
|---|---|---|---|---|---|---|
| U07-F1 | "remains standing after death" (§ 4.1 Drone 81) | Tree has no `Playback` node and no `sDeath1` clip; death script finds nothing to play; mesh rest pose is the 2.70 m hover | STRONGLY INFERRED | `side_effects.rs:39`, `:58` at `ecb15108a`; `re/ancient-drone.md` § 1; `re/hover-bodies.md` § 1 | client patch | NM-K08 (K08-A6), OD-5; client-patch-requirements.md CP-07 |
| U07-F2 | "no visible animations observed" (§ 4.1 Drone 81) | Stock tree plays only `Idle1`/`Idle2_Idle` and one-frame `run`; attack/hit/death need K08 | ORIGINAL CLIENT VERIFIED (assets) | `re/ancient-drone.md` § 2.2, § 6.1 | client patch | NM-K08, OD-5; client-patch-requirements.md CP-06, CP-07 |
| U07-F3 | Hover vs broken locomotion (§ 4.1 Drone 81, spec step) | Hover is modelled; server grounds Y on the navmesh | ORIGINAL CLIENT VERIFIED (mesh) / CURRENT CIMMERIA IMPLEMENTATION (grounding) | `re/hover-bodies.md` § 1; spawns 14349, 13302 | none | none |
| U07-F4 | Server route for Drone death (§ 4.1) | No seed change can add a node or clip; 570/1104 is the same script | STRONGLY INFERRED | `event_sets_sequences.sql:33`; `side_effects.rs:39` | none | NM-U08 closes "no server route" for 81 |
| U07-F5 | "continues idling after death" (§ 4.6 Fighter 78) | C1: MaskChooser auto-shows `Playback` while `sDeath1` plays, then falls back to idle; or C2: `Playback` never shown | UNRESOLVED; conflicts with address-map.md:1126 | `FUN_00e93400`, `FUN_00e93370` (this packet); `straegis-articulation.md:188`; `side_effects.rs:58` | client patch (shape per cause) | new NM-K packet after NM-V16, OD-5 |
| U07-F6 | "a possible melee attack animation was observed" (§ 4.6 Fighter 78) | Candidates A `sDeath1`, B `sBeamShoot` (1632/3142), C `sHit`/`sHitC`; D/E unlikely | UNRESOLVED | § 5.4; `npc_ability_presentation.sql:33-34` | none until NM-V16 | NM-V16 Q2, Q3 |
| U07-F7 | Server route for Fighter death (§ 4.6) | No looping dead clip; same script on 570; C2 unreachable by any sequence | STRONGLY INFERRED | § 5.3 | none | NM-U08 closes "no server route" for 78 |
| U07-F8 | Mask pass skips unfound names (spec step, both) | `FUN_00dcc100`/`FUN_00dcc1b0` set weights only on nodes found by name | ORIGINAL CLIENT VERIFIED (code) | `0x00dcc3b0`, `0x00dcc100`, `0x00dcc1b0` | none | input to NM-K design |
| U07-F9 | Death send ignores template event set (spec step, both) | Line 39 hard-codes set 1025 | CURRENT CIMMERIA IMPLEMENTATION | `side_effects.rs:39` at `ecb15108a` | none (same script either way) | none |