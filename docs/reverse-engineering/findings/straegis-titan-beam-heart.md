# Straegis Titan: beam aim, Heart and base looping effects (NY-54g)

> **TEST ONLY / NOT TESTED LIVE.** Every claim below comes from cooked-package reads, headless-Ghidra decompiles of `SGW.exe` and the repo seeds. Nothing has been checked on a running client. The proposed rows are for NY-54n to apply and lab-gate; this packet changes no seed, code or wire constant.

Campaign: npc-combat-v1-2. Spec: NY-54g and § 4 Rules Q1-Q11 of `docs/analysis/npc-combat-v1-2/worknotes/lomiada-handoff-2026-11-29-reconcile.md`.

Builds on the following findings, and does not repeat them:

- [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md) (NX-05);
- [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04);
- [straegis-titan-animation-path.md](straegis-titan-animation-path.md) (NX-32d);
- [npc-ranged-weapon-fx-native.md](npc-ranged-weapon-fx-native.md) (NY-05);
- [npc-ranged-weapon-fx-kismet.md](npc-ranged-weapon-fx-kismet.md).

Each claim has two labels: the campaign class first, then Lomiada's label. A cooked export read is labelled "Original asset verified", never "Original behavior verified".

## Summary

| # | Question | Verdict | Route |
|---|---|---|---|
| 1 | Does Effect_Source aim the beam at the Titan itself (H3)? | **Confirmed.** The beam target is a dummy at the *source's* `Center`. | — |
| 2 | Is there a shipped KIS that aims a beam at the *target*? | **Yes: `KIS-abilities_human.KIS-SA_Beam_Source_Generic`.** It binds `'beamtarget'` to a dummy at the primary target, takes its particle from NVP `pfxBeam`, and reads NVPs `pfxBeam` and `abilityDelay`. | Server-only (rows below) |
| 3 | What could spawn Heart, Base and Idle (+`D`)? | **Nothing that ships.** Body path empty. A persistent-effect KIS exists but would place them at `Origin`. | D-NY18 (client patch); server-only option is reconstructed and optional |
| 4 | Titan socket and `pfx1Socket` | The only socket is **`Loot` on bone `Origin`**. The beam should use `Origin`. | Server-only |

## 1. H3: Effect_Source aims the beam at the source

`KIS-abilities_human.upk`, Sequence `KIS-SA_Effect_Source`. That is export #2610 (1-based); NX-05 cites it as [2609], 0-based. All node numbers in this doc are 1-based, so they are one higher than NX-05's (NX-05's #1747 is #1748 here, #2017 is #2018).

The chain:

1. `SeqAct_SpawnEmitter` #2018 creates the dummy:
   - properties: `ParticleSystem` = import -135, `BoneName='Center'`, `bHardAttach`, `EmitterLifeSpan` 3.0;
   - `Spawn Point` and `AttachTarget` are both `SeqVar_Object` #3581, which the start events (`SeqEvent_ActionEnd` #2421, `ActionBegin` #2400) bind as **Source**;
   - `Spawned` → #3585.
   - Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.
2. #2018 `Finished` → `SpawnEmitter` #2019, the pfx1 emitter:
   - `ParticleSystem` from `SeqVar_Object` #3583 (VarName `pfx1`);
   - `BoneName` from `SeqVar_Name` #3287 (VarName `pfx1Socket`, default `Origin`);
   - Spawn Point and AttachTarget = source #3581;
   - `Spawned` → #3584.
   - Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.
3. #2019 `Finished` → `SeqAct_SetParticleSysParam` #1748 (`bOverrideActor` true): `Target` = pfx1 #3584, `Actor Value` = dummy #3585.
   - The beam's actor parameter is therefore bound to a dummy on the **source**.
   - Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

What the Titan actually draws:

- The Titan has no `Center` bone or socket (NX-04).
- In the SpawnEmitter latent update (`USeqAct_SpawnEmitter__vfunc_84` @ `0x006ba5c0`), the placement helper `USkeletalMeshComponent__unknown_006a0800` tries a bone lookup (`0x007f5cc0`) and then a socket lookup (`0x007f54c0`). If both miss, it leaves the location and rotation copied from the spawn-point actor (`+0xdc` / `+0xe8`).
  - Labels: ORIGINAL CLIENT VERIFIED (code) / Strongly inferred (static decompile; behaviour not observed).
- So the dummy sits at the Titan's actor origin. The beam's start and end are then both on the Titan, and the beam collapses onto the Titan.
  - Labels: STRONGLY INFERRED / Strongly inferred.
  - Settled by: lab row T-BM, which needs the `spawn_actor` positions of both emitters and a screenshot.

**Verdict: H3 confirmed.** The current seq 3031 (event 1001, Effect_Source, `pfx1=Straegis-VFX.Str-TitanRangedAttack`) cannot aim at the target. The cause is the sequence graph, not the NVPs: no NVP re-points #1748's actor.

- Labels: ORIGINAL CLIENT VERIFIED / Original asset verified (graph); CURRENT CIMMERIA IMPLEMENTATION / Current Cimmeria runtime observed is **not** claimed (not tested).

## 2. Shipped target-aimed beam: `KIS-SA_Beam_Source_Generic`

`KIS-abilities_human.upk`, Sequence export #2593 (1-based). It has 47 child exports, frames included.

Labels for the whole chain: ORIGINAL CLIENT VERIFIED / Original asset verified.

| Step | Node | Wiring |
|---|---|---|
| Start | `SeqEvent_ActionEnd` #2412 and `SeqEvent_EffectInit` #2463 | Source = #3475, Primary Target = #3471 |
| Delay set | `SeqAct_SetString` #1783 | Value = `SeqVar_String` #3884 VarName **`abilityDelay`** → Union #4293 |
| Delay | `SeqAct_Delay` #823 | Duration from #4293. Fans out to the recoil path and to #715 |
| Weapon lookup | `ComponentSlotAttachment` #715 | Target = source, SlotName `'Weapon'` (#3886), Mesh → #3469 |
| Target dummy | `SeqAct_SpawnEmitter` #1989 | ParticleSystem import -135; `BoneName='Center'` (#3246); Spawn Point **and AttachTarget = primary target #3471**; Spawned → #3470 |
| Beam | `SeqAct_SpawnEmitter` #1988 | `bHardAttach` true, `SpawnDelay` 1.0; Spawn Point = source #3475; AttachTarget = weapon mesh #3469; ParticleSystem = `SeqVar_Object` #3473 VarName **`pfxBeam`**; BoneName `'Muzzle'` (#3247); Spawned → #3472 |
| Aim | `SeqAct_SetParticleSysParam` #1734 | `bOverrideActor` true; Target = beam #3472, Actor Value = **target dummy #3470**; `InstanceParameters` name = `'beamtarget'` (name-table index 35, same bytes as `Effect_Source` #1748) |
| Recoil (side path) | Delay #824 (0.04 s) → Delay #825 → ComponentSlotData #749 (`RecoilRot`) / #750 (`RecoilLoc`) on slot `'Weapon'` → PlayRecoil #1453/#1454, PlayOneShot #1379/#1380 | Weapon-only |

So this sequence aims the beam's actor parameter at a dummy on the **primary target's** `Center`. That is the behavior Q2 asked for.

The Straegis package's own `KIS-SA_Beam_Source` (NX-05 § 5) also binds `'beamtarget'` at the target, but takes its particle, animation and socket from `'Weapon'` slot data, which the Titan lacks (NX-07), so it does not meet the NVP-driven requirement. Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

**NVPs it reads:**

- `pfxBeam` (ParticleSystem object);
- `abilityDelay` (string, used as a delay).

It reads no socket NVP; `Center` and `Muzzle` are literals. Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

**Only shipped user:** seq 2507 (event 2000, `db/resources/Events/Seed/sequences.sql`) with NVP `pfxBeam=VFX-Weapons.Goauld.WFX-PlasmaBeam` (`sequences_nvp.sql`). Seq 2507 is linked from event set 1254 "Plasma beam target" (`event_sets.sql`, `event_sets_sequences.sql`). Labels: EARLIEST LEGACY DATA / Original asset verified (seed only; this is Giza data, not CME's DB).

### How it behaves on the Titan

Each point below is from the static decompile only, with the noted labels.

- **Beam start.**
  - The Titan has no weapon slot, so #715 leaves Mesh #3469 empty. NY-05 shows that ComponentSlotAttachment does not gate the chain.
  - With a null AttachTarget, `vfunc_84` skips the bone/socket placement (the `+0x138` check) and spawns at the source actor's origin and rotation. It also skips the attach step (`FUN_006a3df0`).
  - So the beam starts at the Titan actor origin, unattached.
  - Labels: ORIGINAL CLIENT VERIFIED (code) / Strongly inferred (on-screen).
- **Beam end.**
  - The target dummy #1989 is placed at the target's `Center` once. It is not hard-attached (no `bHardAttach`) and has no `EmitterLifeSpan` (unlike #2018 and #2023, which have `bHardAttach` true and 3.0 s). The beam end therefore stays where the target stood at spawn, and the dummy's lifetime is the engine default. If the target has no `Center`, the dummy falls back to the target's actor origin.
  - Labels: ORIGINAL CLIENT VERIFIED (code) / Strongly inferred.
- **Recoil path.**
  - `ComponentSlotData` `Loaded` fires only if `pawn+0x410` holds the key (NY-05). The Titan has no weapon, so recoil does nothing.
  - Labels: ORIGINAL CLIENT VERIFIED / Strongly inferred.
- **Timing.**
  - The beam spawns `abilityDelay` + 1.0 s (fixed `SpawnDelay`) after ActionEnd.
  - Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.
- **Emitter-local offsets.**
  - The source offsets in `Str-TitanRangedAttack`, (900,0,-200) and (700,0,-200) per NX-05, apply relative to the actor origin and rotation. That they put the muzzle at the Titan's cannon is likely by design, but not verified.
  - Labels: STRONGLY INFERRED / Strongly inferred.
- **Event 1001.**
  - Event 1001 is `SeqEvent_ActionEnd`, which the server already sends for every ability (`npc-ranged-weapon-fx-kismet.md`). No new event or opcode is needed.
  - Labels: CURRENT CIMMERIA IMPLEMENTATION / Not tested.

### Proposed rows (server-only, for NY-54n)

Labels: RECONSTRUCTED / Reconstructed. TEST ONLY.

Sequence ids 1615-1619 are already used by `KIS-DialogVO` rows (`sequences.sql`). The free block is therefore **event sets 1615-1619 and sequences 3125-3129**.

```sql
INSERT INTO event_sets (event_set_id, name) VALUES (1615, 'Straegis Titan Ranged Attack (target beam)');
INSERT INTO sequences (sequence_id, event_id, kismet_script_name) VALUES (3125, 1001, 'KIS-abilities_human.KIS-SA_Beam_Source_Generic');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3125, 'pfxBeam', 'Straegis-VFX.Str-TitanRangedAttack');
INSERT INTO sequences_nvp (sequence_id, name, value) VALUES (3125, 'abilityDelay', '0');
INSERT INTO event_sets_sequences (event_set_id, sequence_id) VALUES (1615, 3125);
-- ability 3501 (Titan ranged attack): event_set_id 1551 -> 1615
```

Column lists checked against `straegis_titan_events.sql` (event_sets, sequences, sequences_nvp, event_sets_sequences). Ability 3501's `event_set_id` lives in `db/resources/Abilities/Seed/abilities_straegis_titan.sql`; the last line of the block is a comment, not SQL.

Constraints on applying these rows:

1. **One sequence per event per set.**
   - The server keys sequences by `(event_set_id, event_id)` (`crates/cell-catalog/src/cell/spawner/abilities.rs`). So 3125 cannot sit beside 3031 in set 1551; both use event 1001.
   - Either repoint ability 3501 to set 1615 (preferred, since it leaves 1551 intact for comparison), or relink set 1551 to 3125. Labels: CURRENT CIMMERIA IMPLEMENTATION / Not tested.
2. **Overrides.** Add a `SEQUENCE_OVERRIDES` entry for 3125 in `crates/resources/src/base/sequence_overrides.rs` (#755), as was done for 3030-3034. Labels: CURRENT CIMMERIA IMPLEMENTATION / Not tested.
3. **Tests.** `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/creatures/titan_presentation.rs` hard-codes (1551, 3031) and 3031's NVPs. It must follow the repoint. Labels: CURRENT CIMMERIA IMPLEMENTATION / Not tested.
4. **Cost.** Dropping 3031 also drops its `DRAttack_FINAL` one-shot (`useAnims=1`). The Titan cannot play that today anyway: it has no AnimTree (NX-32d). If D-NY18 later gives it an AnimTree, the attack animation needs another carrier (open question 5). Labels: CURRENT CIMMERIA IMPLEMENTATION / Not tested.
5. **Q8.** Gameplay is unchanged: no damage, HP, cooldown or difficulty change. The particle is the Titan's own `Str-TitanRangedAttack`, with no substitution. Labels: RECONSTRUCTED / Reconstructed.
6. A moving target may see the beam end lag, or the dummy linger, until open question 8 is settled; lab-gate NY-54n on it. Labels: STRONGLY INFERRED / Strongly inferred.

## 3. Heart, Base and Idle (and the `D` variants)

**BodyComponent: no.**

- NX-04 reads the Titan BodyComponent with `BodyParticles` count 0 and `KismetData` count 0.
- No `ParticleModuleLocationBoneSocket` in `Straegis-VFX` references a Titan socket.
- No KIS, map or seed references the `Str-Titan*` Heart, Base or Idle systems.
- Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

**A shipped persistent-effect KIS: yes, but with the wrong placement.**

`KIS-abilities_human.KIS-SA_Effect_Target` is export #2611 (1-based). Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

- **Start events.** `SeqEvent_EffectInit` #2469, `EffectPulse` #2495 and `ActionEnd` #2422.
- **Primary target.** #3587, the effect's carrier.
- **pfx1 emitter, `SpawnEmitter` #2022.**
  - ParticleSystem from VarName `pfx1` (#3591);
  - BoneName from `pfx1Socket` (#3298, default `Center`);
  - `EmitterLifeSpan` from `pfx1LifeSpan` (#4033);
  - AttachTarget = carrier.
- **Dummy and aim.** Dummy #2023 at `pfx1TargetSocket` (#3300, default `Center`), with SetParticleSysParam #1749 onto it.
- **Other emitters.** `pfx2` at `pfx2Socket` (#2024) and `pfxEnd` at `pfxEndSocket` (#2021, default `Origin`).
- **Other NVPs.** It declares `persistentEffects` (#4030), plus `pfx1Delay`, `pfx2Delay`, `sfx1`, `sfx2`, `useAnims` and `abilityDelay`.
- **End.** `SeqEvent_EffectRemoved` #2526 drives the end branch: PlayBIE and Log "EFFECT REMOVED".

Could a self-targeted Titan effect whose event set carries this sequence loop the Heart/Base/Idle systems?

- In principle yes. `pfx1=Straegis-VFX.Str-TitanHeart` with `pfx1Socket='Origin'` would loop only if `pfx1LifeSpan` is unset or long enough; whether #2526 ends it is UNRESOLVED.
- But the only placement the Titan offers is the `Origin` bone. Heart, Base and Idle would all stack at the actor origin unless their own emitter-local offsets place them. That is the same mechanism the beam offsets rely on, and it is unverified for these systems.
- Labels: RECONSTRUCTED / Reconstructed.
- It also needs a self-applied, always-on Titan effect with an event set. None ships. Adding one must not change gameplay (Q8). Whether the server can do that with an inert effect is UNRESOLVED / Unresolved.

**`D` variants.** `Str-TitanHeartD` (#35179, 12 emitters, 1 beam) and `Str-TitanIdleD` (#35182, 12 emitters, 1 beam) exist; there is no `Str-TitanBaseD`. Per `straegis-titan-vfx-and-tasker.md` only `Str-TitanRangedAttack` has a `'beamtarget'` parameter, so the beams in the `D` systems cannot be aimed at an actor. Nothing ships that switches Heart and Idle to the `D` variants; the server's 50 % phase change (`titan/phase.rs`) is the natural trigger and would need a second always-on effect and its removal. Labels: ORIGINAL CLIENT VERIFIED (names, counts) / Original asset verified; trigger reading STRONGLY INFERRED / Strongly inferred.

**Verdict.** The faithful attach points are a Heart socket and a Base socket. They do not exist on the Titan's skeletal mesh and can only come from a client asset change, so the faithful placement is folded into **D-NY18** (a client patch adding sockets plus `BodyParticles`/`KismetData` to the Titan BodyComponent).

The `KIS-SA_Effect_Target`-at-`Origin` route is an optional, server-only approximation, lab-gated before any adoption. Labels: RECONSTRUCTED / Known limitation.

No server-only rows are proposed for Heart, Base or Idle (or the `D` variants); that route is blocked on open question 6, so all three go to the client patch (D-NY18).

## 4. Sockets

- **What the mesh has.** The Titan skeletal mesh has one socket, `Loot`, on bone `Origin` (NX-04 export 40; `db/resources/Visuals/Seed/skeletal_meshes.sql`). Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.
- **Missing names.** `Center`, `Muzzle` and any Heart/Base socket names are absent. Lookups for them fall back to the actor origin (`0x006a0800`). Labels: ORIGINAL CLIENT VERIFIED (code) / Strongly inferred.
- **The beam's socket.** The beam should name `pfx1Socket='Origin'`.
  - That is already the Effect_Source default (#3287), so 3031 is not wrong on this point.
  - `KIS-SA_Beam_Source_Generic` has no socket NVP at all, so the item 2 rows need none.
  - Labels: ORIGINAL CLIENT VERIFIED / Original asset verified.

## Open questions

| # | Question | Evidence that settles it |
|---|---|---|
| 1 | Does the beam really collapse under 3031, and aim correctly under 3125? | Lab row T-BM: `spawn_actor` positions of beam and dummy, plus a screenshot, for each sequence. |
| 2 | Name of dummy particle import -135 | The import-table entry for -135 in `KIS-abilities_human.upk`. `resolve_object_name` returned blank. It is expected to be the blank or invisible dummy emitter used by the NY-04 pattern. |
| 3 | Does `SeqEvent_EffectInit` (event 2000) also fire for this sequence when it is carried by an ability event set? | A server event trace, or the client's EffectInit dispatcher. It does not matter if 1001 alone is used. |
| 4 | Is `+0x138` the `AttachTarget` variable link? | Decompile the SpawnEmitter property-link fill, or read the `SGWGame.u` / `Engine.u` class layout for `SeqAct_SpawnEmitter`. |
| 5 | If D-NY18 adds an AnimTree, what carries `DRAttack_FINAL` once 3501 uses 3125? | The D-NY18 design. Options are a second event (e.g. ActionBegin) in set 1615 with Effect_Source, `useAnims=1` and no pfx, after checking the `(set, event)` map. |
| 6 | Can an inert, always-on self effect carry `KIS-SA_Effect_Target` with no gameplay change? | A combat-systems review of the effect model. Lab check that `EffectRemoved` ends the loop on despawn. |
| 7 | Do the Heart/Base/Idle systems carry their own emitter-local offsets? | A cooked read of their `ParticleModuleLocation*` modules in `Straegis-VFX.upk`. |
| 8 | With no `bHardAttach` and no `EmitterLifeSpan` on #1989, does the beam end lag a moving player, and does a dummy persist per Titan cast? | Lab row T-BM: `spawn_actor` rows for the dummy per 3501 plus a screenshot while the player strafes. |

## Reproduce

All reads are read-only on the client tree, `…\Working\SGWGame\CookedPC`. Python runs with `-I`.

**Kismet graphs.** A short script imports `tools/upk_parser.PackageReader` and `kismet_extractor.extract_kismet_node`. It walks the exports whose full path is the sequence or its children, and prints each node's 1-based index, class, simple tagged properties and link targets.

Run it for these sequences in `Packages\KIS-abilities_human.upk`:

- `KIS-SA_Effect_Source`;
- `KIS-SA_Beam_Source_Generic`;
- `KIS-SA_Effect_Target`.

`kismet_extractor.py` itself only accepts a `.umap` or a directory.

**Natives.** Use headless Ghidra (`reference_ghidra_headless.md`; respect the project lock and never delete it) with these Probe tokens:

- `S:SeqAct_SpawnEmitter`, `FNSUB:SpawnEmitter`;
- `D:0x006a24a0` (vfunc_85 Activated), `D:0x006a0fe0` (vfunc_86), `D:0x006ba5c0` (vfunc_84 latent update);
- `D:0x006cac10`, `D:0x006a24d0`, `D:0x0055c820`, `D:0x006a0800`, `D:0x006a3df0`.

Anchors: vtable `0x0187396c`, RTTI `.?AVUSeqAct_SpawnEmitter@@` at `0x01dc5108`.

**Seeds.** Grep `db/resources/Events/Seed/` for `KIS-SA_Beam_Source_Generic`, `pfxBeam` and event set 1254. Check the 1615-1619 and 3125-3129 id ranges before applying rows.
