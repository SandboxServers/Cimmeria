# Straegis Fighter and Beacon as hostile NPCs (NR-08)

Campaign: [npc-combat-v2](../../analysis/npc-combat-v2/README.md), packet NR-08, rows B5 and R8. Builds on [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04) and [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md) (NX-05).

> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only. `SGWGame\CookedPC\Packages\Character\MOB_StraegisFighter.upk` (4,652,028 B), `MOB_StraegisBeacon.upk` (746,988 B), and `Straegis.upk` (the Fighter build, 13,615,177 B) as cited by NX-05. Read with `tools/upk_parser.py` (export tables and property names). No client file was copied into the repo.

## 1. Which abilities can present on an NPC body

The pet abilities are seeded in `db/resources/Abilities/Seed/abilities.sql`. Their presentation rows come from [ability-animation-links.md](ability-animation-links.md) (name match to the KIS source objects).

| Ability | Presentation source | Sequence it needs on the body | Presents on a non-pet body? | Class |
|---|---|---|---|---|
| 1156 Straegis: Disengage (knockdown) | KIS `Straegis aura gravity ability source` (1499) | `sKnockdownBegin`, `sKnockdownEnd`, `sKnockdownIdle` in the Fighter's AnimSet | Yes, if the body's stance selects those sequences. The sequences are in the package; the stance rows are not decoded (see §3). The pets campaign read set 1499 as `sEmitAura` (`ability_set_abilities.sql:73-76`); the two readings disagree and neither is decoded from the cooked ability pak. | ORIGINAL CLIENT VERIFIED (sequences exist in the AnimSet); STRONGLY INFERRED (name match 1499 to knockdown, ability-animation-links.md:80); UNRESOLVED (stance binding) |
| 2847 Straegis: Dissonance (pulsing AoE) | KIS `Straegis emit aura ability source` (1497) | `sEmitAura` (1.87 s) | Same as 1156 | ORIGINAL CLIENT VERIFIED (sequence); STRONGLY INFERRED (name match to 1497) |
| 1240 Straegis Explode (on death) | KIS `Straegis death ability source` (1507) | `sDeath1` (5.33 s) on the Fighter, and `Death_MOB_StraegisFighter` ComponentKismetData | Yes for the death presentation; the component's Kismet object carries the death link | ORIGINAL CLIENT VERIFIED (objects); STRONGLY INFERRED (event link) |
| 2826 and 3491, 3493, 3495, 3496, 3497 Summon Straegis | 2826: event set 1121 "Goauld summon source" (sequences 2292, 2904); the other five: no event set | none named by the seed | No: self-targeted pet summons with no effect payload. Excluded from sets 385 and 386 | EARLIEST LEGACY DATA |

Why the pet abilities are not limited to pets: the sequences that 1156, 2847 and 1240 name are in the Fighter's own package, not in a pet-only package. No export name or property read in `MOB_StraegisFighter.upk` ties a sequence to a pet owner (STRONGLY INFERRED: only the export table and property names were read; the stance rows were not decoded, see section 3). The pet-only part is the controller (the AI and the pet ability set, template 350 in `ability_set_abilities.sql`), which NR-08 does not change. So a hostile Fighter body has the sequences; what remains is the stance binding in §3.

Note: the seed range 3491-3497 is not a single family. 3492 is `Revive` (`abilities.sql:4594`, a player revive), 3494 has no row in the seed, and the other five are Summon Straegis (see the table). The Fighter AnimSet lists `sSkySummon`, `sReTask` and `sBeacon` (ORIGINAL CLIENT VERIFIED for existence only); no seed row names them, so the link from a summon to those sequences is UNRESOLVED.

## 2. Fighter and Beacon BodySets, BodyComponents and event sequences

Read from the export tables (class and object name; property counts from the tagged properties).

**Fighter (`MOB_StraegisFighter.upk`)**

- AnimSet `Generic` (export 27): **25 sequences**: `sBeamShoot`, `sDeath1`, `sCrouchtoStand`, `sBeacon`, `sPBAOEMAttack`, `sMAttack1`, `sEmitAura`, `BuildupBegin`, `BuildupIdle`, `sGTBegin`, `sGTEnd`, `sGTIdle`, `sIdle`, `sKnockdownBegin`, `sKnockdownEnd`, `sKnockdownIdle`, `sSkySummon`, `sAffectGround`, `sReTask`, `sStunned`, `sStandtoCrouch`, `sRunF`, `sHit`, `sHitC`, `cIdle1`. ORIGINAL CLIENT VERIFIED.
- BodySet `BS_MOB_StraegisFighter` (export 30): `BodyStances` count 1, `BodyMaterials` count 2, `Physics` and `RefSkelMesh` set. ORIGINAL CLIENT VERIFIED.
- BodyComponent `MOB_StraegisFighter00_00` (export 29): `BodyParticles` 0, `BodySounds` 0, `BodySockets` 0, `CompositeMaterials` 0, `KismetData` 11. ORIGINAL CLIENT VERIFIED.
- The 11 `ComponentKismetData` objects: `Death_MOB_StraegisFighter`; five `STR-HandToHand_Melee_*` (`Acid`, `Electrical`, `Gravity`, `Info`, `LifeForce`); five `STR-Sing_Beam_*` (`DarkLight`, `Gravity`, `LifeForce`, `QuickSilver`, `WhiteLight`). ORIGINAL CLIENT VERIFIED.

So the Fighter BodySet **does carry the `sEmitAura` sequence** (through its AnimSet) and **the beam sequences** (the `STR-Sing_Beam_*` Kismet components name the beam variants; `sBeamShoot` is the beam sequence in the AnimSet). The beam variants are per-element (DarkLight, Gravity, LifeForce, QuickSilver, WhiteLight), which matches the Fighter's five elemental melee variants.

**Beacon (`MOB_StraegisBeacon.upk`)**

- AnimSet `Beacon_Anim` (export 21): **10 sequences**: `Hit`, `Idle`, `Wakeup_PreBegin`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Deactivate_Idle`, `Deactivate_Begin`, `Activate`, `sDeath1`. ORIGINAL CLIENT VERIFIED.
- BodySet `BS_MOB_StraegisBeacon` (export 24): `BodyStances` count 1, `BodyMaterials` count 2. ORIGINAL CLIENT VERIFIED.
- BodyComponent `MOB_StraegisBeacon00_00` (export 23): `BodyParticles` 0, `BodySounds` 0, `KismetData` 1 (`Death_MOB_StraegisBeacon`). ORIGINAL CLIENT VERIFIED.

**Answer to output 2.** The Beacon BodySet does **not** carry `sEmitAura` or any beam sequence. Its package has no `sEmitAura`, no `sBeamShoot`, no `sSkySummon` and no `sBeacon`. Its sequences are a deploy cycle (`Activate`, `Deactivate_*`, `Wakeup_*`), `Hit`, `Idle` and `sDeath1`. Any Beacon ability that names an aura or beam sequence cannot present on the Beacon body. The only Beacon-named ability in the seed is 3472, a ranged `ABILITY_TYPE_DD` Single Shot (effect 5261 `Single Shot Damage`, `TCM_AERadius` Short) with `event_set_id NULL`, target type 1 (self), so it names no sequence and cannot fail to present on this body. EARLIEST LEGACY DATA (row); the deploy cycle in the AnimSet is ORIGINAL CLIENT VERIFIED and says nothing about 3472. Superseded by NR-34r (docs/analysis/npc-combat-v2/worknotes/NR-34r.md): 3472 is STRONGLY INFERRED a VFX hook template, not an attack; set 386 is RECONSTRUCTED as new ability 3510, not 3472.

## 3. Open points

- **Stance binding (UNRESOLVED).** `BodyStances` has one entry in each BodySet, but the stance rows (their key, `AnimationSet`, `Combat`, `MeleeDistance`, `Weapon`) were not decoded in this pass. Until they are, "the body selects `sEmitAura`" is not confirmed for either package. The same gap is in NX-04 §3. The Beacon's row is now decoded; see [§ NR-41c](#nr-41c-beacon-original-assets). The Fighter's row is still not decoded.
- **Summon and beacon ability rows (EARLIEST LEGACY DATA, read per id).** 2826: event set 1121 "Goauld summon source". 3491, 3493, 3495, 3496, 3497: Summon Straegis, self-targeted, no event set, no effects. 3492: `Revive`. 3494: no row in the seed. 3472: the Beacon's only seeded attack, a ranged Single Shot with no event set. The stance binding of these rows on a non-pet body remains UNRESOLVED. Superseded by NR-34r (docs/analysis/npc-combat-v2/worknotes/NR-34r.md): 3472 is STRONGLY INFERRED a VFX hook template, not an attack; set 386 is RECONSTRUCTED as new ability 3510, not 3472.
- **Client-side attack and audio.** Attack animation, particle systems and audio for the Fighter remain UNRESOLVED (NX-05 §4). The Fighter has no `BodyParticles` and no `BodySounds` on its BodyComponent, so the VFX come from the KIS and the `Straegis-VFX.upk` package.

## 4. Proposed sets (C2: 385 Fighter, 386 Beacon)

These are proposals, not seed changes. NR-08 does not edit `db/resources/`.

| Set | Row | Ability | Class | Reason |
|---|---|---|---|---|
| 385 Straegis Fighter | 1 | 1156 Straegis: Disengage | EARLIEST LEGACY DATA (row); STRONGLY INFERRED (knockdown sequences) | Knockdown by name match; filler row, see the seed note on 1499 |
| 385 | 2 | 2847 Straegis: Dissonance | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED (`sEmitAura`) | Pulsing AoE with the aura sequence |
| 385 | - | 1240 Straegis Explode | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED (sDeath1) | NOT a set row. Death burst only; cooldown 0 in the seed would make it fire every AI tick. Wire it to the death handler or leave it out |
| 385 | 3 | 221 Energy Shock | RECONSTRUCTED (pairing with the Fighter); EARLIEST LEGACY DATA (ability row) | Ranged, cooldown 2, HealthDamage 16 (effect 264), event set 802 (sequence 1866); the pet kit's primary attack |
| 386 Straegis Beacon | 1 | 3472 Single Shot (MS022_081121_Str-StraegisBeacon00) | EARLIEST LEGACY DATA (row); RECONSTRUCTED (damage value: effect 5261 has no damage NVP, so D-NR8 supplies it; carry the C5 comment) | Ranged shot with no event set, so no missing sequence; target type 1 (self) in the seed with `TCM_Single`, so the batch packet must set the target type to enemy (2, as 221 uses) or the AI casts it at itself; the Beacon package has no attack sequence, so the shot presents without an attack animation Superseded by NR-34r (docs/analysis/npc-combat-v2/worknotes/NR-34r.md): 3472 is STRONGLY INFERRED a VFX hook template, not an attack; set 386 is RECONSTRUCTED as new ability 3510, not 3472. Superseded by NR-37 (integrated `028b9c8b0`): set 386 is seeded as 3510 (D-NR13); TEST ONLY / NOT TESTED LIVE. |

Hazards from the seed (`ability_set_abilities.sql:61-75`): none of the three has a damage payload; 1240 has cooldown 0 and is a death burst, so it must not be offered as a repeatable row; 2847 is self-targeted, `is_ranged` false, 3 m. (cooldown 25 in the seed; it is a filler row, not the primary) A hostile Fighter needs a damage ability. The pet kit pairs these with 221 Energy Shock (effect 264, HealthDamage 16, event set 802, sequence 1866, EARLIEST LEGACY DATA); using it on the Fighter is RECONSTRUCTED.

Damage values follow D-NR8 (inherited from D-NC2). A new effect payload, if one is needed, is RECONSTRUCTED from the ability text and carries the C5 comment.

## 5. Evidence summary

| Claim | Class |
|---|---|
| Fighter AnimSet `Generic` has 25 sequences, including `sEmitAura`, `sBeamShoot`, `sSkySummon`, `sReTask`, the knockdown trio and `sDeath1` | ORIGINAL CLIENT VERIFIED |
| Fighter BodyComponent has 11 ComponentKismetData objects (Death, five melee variants, five beam variants) | ORIGINAL CLIENT VERIFIED |
| Beacon AnimSet `Beacon_Anim` has 10 sequences, none an aura, beam or summon | ORIGINAL CLIENT VERIFIED |
| Beacon BodyComponent names one Kismet object (`Death_MOB_StraegisBeacon`) and no particles or sounds | ORIGINAL CLIENT VERIFIED |
| 1156, 2847, 1240 name the KIS sources 1499, 1497, 1507 | EARLIEST LEGACY DATA / name match |
| Stance binding of the sequences on a non-pet body | UNRESOLVED |
| Summon rows 2826, 3491, 3493, 3495-3497 | EARLIEST LEGACY DATA (rows read, see §1) |

## NR-41c: Beacon original assets

Campaign npc-combat-v2, packet NR-41c, from Lomiada's UAT point 4 (`docs/analysis/npc-combat-v1-2/worknotes/lomiada-uat-2026-11-28-reconcile.md`). In that UAT the Beacon stood passive and idle, with no glow and no hit reaction. This section lists the Beacon's original idle, glow, hit and attack assets. It does not choose a fallback: the NR-34r Q6 fallback to 1506 is withdrawn.

> **Sources**: `CookedPC\Packages\Character\MOB_StraegisBeacon.upk`, `MOB_StraegisFighter.upk`, `Straegis-VFX.upk` and `Packages\KIS-abilities_straegis.upk`, read only. Tagged properties were decoded with a scratch dumper built on `tools/upk_parser.py`. Export numbers are 0-based `upk_parser` indices; an object reference is index + 1. The seed rows cited are in `db/resources/Events/Seed/` and `db/resources/Visuals/Seed/`. No client file was copied into the repo.

### Summary

- **Idle.** The AnimTree loops `Idle` (2.5 s) at all times. That matches what the UAT saw, so the idle animation is not broken (ORIGINAL CLIENT VERIFIED for the tree: Idle loops in the Masked child, Playback has no default; STRONGLY INFERRED that this is the resting state the UAT saw, as the MaskChooser code was not read).
- **Glow.** The body has no glow component: no `BodyParticles`, and both materials carry texture parameters only. A looping heart glow candidate is the particle system `Straegis-VFX.Str-BeaconWakeIdle`, which no seed sequence and no searched package references. A sequence would have to start it; nothing on the body does (ORIGINAL CLIENT VERIFIED for the assets). Candidate for the missing glow (STRONGLY INFERRED, name pair only); `Str-Beaconheart` is the other.
- **Hit reaction.** The Beacon's flinch animation is named `Hit`. The weapon hit KD asks for `sHit`/`cHit`, which the Beacon does not have, and its mesh has no `Center` socket for the impact particle. A standard hit therefore has nothing to play on this body (ORIGINAL CLIENT VERIFIED for the names; STRONGLY INFERRED for the effect).
- **Attack.** No Beacon attack was found in the packages read; the only aimable beams are the unwired `Str-BeaconWake*Beam` systems (NR-34r). `Str-StraegisBeacon00` (seq 2834, set 1509) is a fixed vertical pillar, not a beam toward a target. `Str-Beaconheart` (seq 2831, set 1506) is a looping heart effect at `Center`, a socket the Beacon lacks (which body it was authored for is UNRESOLVED, section 3). Neither is an attack visual, and 1506 is no closer to one than 1509 (ORIGINAL CLIENT VERIFIED for the geometry; STRONGLY INFERRED for the reading).

### 1. Animation: AnimTree, stance and sequences

| Object | Export | What it holds | Class |
|---|---|---|---|
| AnimTree `MOB_StraegidBeacon_AnimTree` (the object name has the "Straegid" typo) | 22 | Root child is `SGWAnim_MaskChooser` "PlaybackChooser" (33), with `ChoiceSequences` = [`Playback`]. Its `Masked` child is an AnimNodeSequence (10) with `AnimSeqName` = `Idle`, `bPlaying` and `bLooping` true, weight 1. Its `UnMasked` child is `SGWAnim_SequenceListPlayer` "Playback" (34), weight 0, with **no default `AnimSeqName`**. ScavDog's Playback node defaults to `sHit` ([scavdog-combat-assets.md](scavdog-combat-assets.md)) | ORIGINAL CLIENT VERIFIED |
| BodySet `BS_MOB_StraegisBeacon` stance 0 | 24 | `AnimationSet` = `Beacon_Anim`, `Combat` 0, `MeleeDistance` 0, `Weapon` 0, `PadValue` 0. `CachedNodeNames` = [`Playback`]. `AnimationTreeName` = `MOB_StraegisBeacon.MOB_StraegidBeacon_AnimTree`. This decodes the Beacon half of §3 "Stance binding" | ORIGINAL CLIENT VERIFIED |
| AnimSet `Beacon_Anim` | 21 | `Sequences` in array order: `Activate`, `Deactivate_Begin`, `Deactivate_Idle`, `Hit`, `Idle`, `sDeath1`, `Wakeup_Begin`, `Wakeup_End`, `Wakeup_Idle`, `Wakeup_PreBegin`. 65 track bones, including `Bone_Heart` and `Origin` | ORIGINAL CLIENT VERIFIED |

Sequence lengths (export: name, seconds, frames). None of them has an AnimNotify, and the package's name table holds no notify class names (ORIGINAL CLIENT VERIFIED):

| Export | Sequence | Length | Frames |
|---|---|---|---|
| 11 | `Hit` | 0.733 s | 22 |
| 12 | `Idle` | 2.5 s | 75 |
| 13 | `Wakeup_PreBegin` | 2.533 s | 76 |
| 14 | `Wakeup_Begin` | 0.867 s | 26 |
| 15 | `Wakeup_End` | 2.5 s | 75 |
| 16 | `Wakeup_Idle` | 0.7 s | 21 |
| 17 | `Deactivate_Idle` | 1.033 s | 31 |
| 18 | `Deactivate_Begin` | 1.333 s | 40 |
| 19 | `Activate` | 1.433 s | 43 |
| 20 | `sDeath1` | 1.7 s | 51 |

Reading:

1. `Idle` is the always-on base layer. Every other sequence is a one-shot through the `Playback` node, which plays only when a sequence names it. A Beacon that nothing addresses loops `Idle` forever, which is what the UAT saw (STRONGLY INFERRED from the tree shape; the `SGWAnim_MaskChooser` native code was not read).
2. The `Wakeup_*`, `Activate` and `Deactivate_*` names describe a dormant, wake, active, deactivate cycle. No seed sequence names any of them: `sequences_nvp.sql` has no `cAnimOneShot` or `sAnimOneShot` value of `Hit`, `Idle`, `Activate`, `Wakeup_*` or `Deactivate_*` (EARLIEST LEGACY DATA, 0 matches). How the original server or a map script played them is UNRESOLVED.

### 2. Body: materials, sockets and Kismet data

| Object | Export | What it holds | Class |
|---|---|---|---|
| BodyComponent `MOB_StraegisBeacon00_00` | 23 | `BodyVisuals[0]`: `BodySetList` = `BS_MOB_StraegisBeacon`, one composite mesh `Beacon_Mesh` with BodyUV slots `StraegisFighter` and `Crystals` and no override material. `CompositeMaterials`, `BodySockets`, `BodyParticles` and `BodySounds` are all 0. `KismetData`: slot `Abilities` → `Death_MOB_StraegisBeacon` | ORIGINAL CLIENT VERIFIED |
| BodySet materials | 24 | `[0]` parent `MOB_StraegisFighter.MB_StraegisFighter00_MI` (slots `StraegisFighter`, `Loot`, `Abilities`, `Weapon`; D/N/S/T atlases at 512). `[1]` parent `MOB_StraegisFighter.MB_StraegisFighterCrystals00_MI` (slot `Crystals`; D/N/S/T at 256) | ORIGINAL CLIENT VERIFIED |
| `MB_StraegisFighter00_MI`, `MB_StraegisFighterCrystals00_MI` (`MOB_StraegisFighter.upk`) | 939, 940 | `MaterialInstanceConstant`, each with exactly 4 `TextureParameterValues` (D, S, N, T: `Straegis00_*` and `Straegis-Crystals_*`). Neither has a scalar or vector parameter. Both use the generic parent `Character_D-S-N-T_Tint` (import) | ORIGINAL CLIENT VERIFIED |
| `Death_MOB_StraegisBeacon` (ComponentKismetData) | 25 | `SequenceEvent` 15, `KeyName` `Death`, `ComponentObjectVar` = `Straegis-VFX.Str-BeaconDeath`, `ComponentFloatVar` 1.0, `ComponentNameVar` `Bone_Heart`, `ComponentRecoilVar` = export 32. This is the only KD on the body. There is no `Hit`-key KD and no `MOB-Hit*` entry | ORIGINAL CLIENT VERIFIED |
| SkeletalMeshSocket | 36 | One socket, `Loot`, on bone `Origin`. The package's name table has no `Center` and no `Heart` name at all. It does have `Origin`, `Bone_Heart` and `Top` | ORIGINAL CLIENT VERIFIED |

The Fighter mesh has `Center`, `Heart`, `Top` and ten other sockets; the Beacon mesh has only `Loot` (`skeletal_meshes.sql:2815`, `:3631`, EARLIEST LEGACY DATA, consistent with the export above).

Reading on the glow:

- Nothing on the body glows by itself. The two materials are the Fighter's, with the same generic tint parent and no emissive parameter to switch, so an inert Beacon and a live Fighter render their crystals the same way (ORIGINAL CLIENT VERIFIED for the parameters). Whether the parent's `T` texture drives emissive was not decoded, because the parent is an import; if it does, it is always on and cannot be the glow Lomiada expects to switch on (STRONGLY INFERRED).
- So the glow the UAT missed is a particle system that some sequence starts, not a body component (STRONGLY INFERRED).

### 3. The Beacon particle systems

The `Straegis-VFX.upk` export numbers are in NR-34r. The emitter settings below come from each system's `ParticleModuleRequired` objects, one per emitter per LOD (ORIGINAL CLIENT VERIFIED). UE3's `ParticleModuleRequired` defaults `EmitterLoops` to 0, meaning loop forever, so a module that does not set it loops (STRONGLY INFERRED: engine default, the class default object was not read).

| System | Emitters (names) | Loops | Seed sequence | Socket | Reading |
|---|---|---|---|---|---|
| `Str-BeaconWakeIdle` | 9: `first_light`, `lightningBeam`, `heartEnergy`, `center_energy2`, `core_ring`, `center_energy`, … (materials include `Str-StraegisHeart02_MI`, `GLB-roundglow00_MI`, `GLB-electricbeam00_MI`) | none set: loops | none | — | Looks like an idle heart glow and arcing of an awake Beacon (from the emitter names). Name-paired with the `Wakeup_Idle` sequence. Candidate for the missing glow (STRONGLY INFERRED, name pair only); `Str-Beaconheart` is the other |
| `Str-BeaconWakeBuff` | 16, including `ring1`, `sucked_in`, `shield1_Dup`, `core_ring`, `Beam` | `EmitterLoops` = 1 on every module: one-shot | none | — | A one-shot wake burst (STRONGLY INFERRED) |
| `Str-Beaconheart` | 8: `flame00_Dup`, `Distortion`, `orbit_chunks_Dup`, `heart_05_Dup`, `orbit_chunks_Dup_Dup`, `heart02_Dup_Dup`, `heart03`, `smoketrail` | none set: loops | 2831 (set 1506, event 1001 Ability_End, `KIS-SA_Effect_Target`), 2844 (set 1519 "heart target", event 2000) | `Center` (2831), `Heart` (2844) | Looping heart effect. The seed attaches 1506 at Center (the Beacon has no Center socket) and 1519 at Heart (Fighter). NR-34r reads 1506 as on the Beacon (NR-34r line 80), which conflicts with the seed's Center socket. A paired `Str-BeaconheartDeact` exists (35106, not decoded), which suggests an on/off Beacon state. Which body 1506 was authored for is UNRESOLVED |
| `Str-StraegisBeacon00` | 4: `main_beam`, `streaks`, `widebeam`, `streaks_Dup` (`GLB-AsgardBeam00_MI`, `GLB-LaserGradient_MI`, `GLB-circleParticle02_DaO_DBA_MI`) | none set: loops | 2834 (set 1509, event 1001, `KIS-SA_Effect_Target`) | `Center` | A fixed **vertical** pillar: the beam source constants are (0, 0, −160) and (0, 0, −50), the target constants (0, 0, 4000) and (0, 0, 900) (`DistributionVectorConstant` exports 12859, 12861, 12867, 12869). There is no beam-target parameter, so it cannot reach toward another actor |
| `Str-BeaconWakeDarkBeam` (35110) | not decoded in this pass | not decoded | none | not decoded | The only Beacon systems with a particle parameter on BeamTarget (2 `DistributionVectorParticleParameter` each, ORIGINAL CLIENT VERIFIED), so the only ones that can aim at another actor. Never wired (STRONGLY INFERRED). Candidate for an attack presentation, not chosen here; see NR-34r option C |
| `Str-BeaconWakeEnergyBeam` (35112) | not decoded in this pass | not decoded | none | not decoded | As `Str-BeaconWakeDarkBeam` (2 `DistributionVectorParticleParameter`, ORIGINAL CLIENT VERIFIED). Never wired (STRONGLY INFERRED). Candidate for an attack presentation, not chosen here |
| `Str-BeaconWakeLightBeam` (35115) | not decoded in this pass | not decoded | none | not decoded | As `Str-BeaconWakeDarkBeam` (2 `DistributionVectorParticleParameter`, ORIGINAL CLIENT VERIFIED). Never wired (STRONGLY INFERRED). Candidate for an attack presentation, not chosen here |
| `Str-BeaconWakeDarkArea` (35109) | not decoded in this pass | not decoded | none | not decoded | Wake area variant, no particle parameter on the beam target. Not decoded further; not an aimed effect (UNRESOLVED) |
| `Str-BeaconWakeEnergyArea` (35111) | not decoded in this pass | not decoded | none | not decoded | Wake area variant, as `Str-BeaconWakeDarkArea`. Not decoded further (UNRESOLVED) |
| `Str-BeaconWakeLightArea` (35114) | not decoded in this pass | not decoded | none | not decoded | Wake area variant, as `Str-BeaconWakeDarkArea`. Not decoded further (UNRESOLVED) |
| `Str-BeaconWakebegin` (35107) | not decoded in this pass | not decoded | none | not decoded | Wake-up start effect, paired with the `Wakeup_Begin` sequence by name only (STRONGLY INFERRED). Not decoded further |
| `Str-BeaconheartDeact` (35106) | not decoded in this pass | not decoded | none | not decoded | Deactivate counterpart of `Str-Beaconheart`, which suggests an on/off Beacon state (STRONGLY INFERRED, name only) |
| `Str-Beaconactivate` (35101) | not decoded in this pass | not decoded | 2827 (set 1502) | `Origin` | Activate effect, seeded by NR-34r. Not decoded further |
| `Str-BeaconCall` (35102) | not decoded in this pass | not decoded | 2828 (set 1503) | `Heart` | Summon call effect, one-shot `sSkySummon` (a Fighter sequence). Not decoded further |
| `Str-BeaconDeactivate` (35103) | not decoded in this pass | not decoded | 2829 (set 1504) | `Origin` | Deactivate effect, seeded by NR-34r. Not decoded further |
| `Str-BeaconDeath` | not decoded | not decoded | 2830 (set 1505) at `Origin`, and the body's death KD at `Bone_Heart` | `Origin` / `Bone_Heart` | Death; already wired by the body KD |

Searching the cooked tree with `findstr` for `Str-BeaconWake` finds only `Straegis-VFX.upk`, and for `Beacon_Anim` only `MOB_StraegisBeacon.upk` (ORIGINAL CLIENT VERIFIED for the uncompressed packages; a compressed package would not show up in a byte search, so a map-Kismet reference is not ruled out). `KIS-abilities_straegis.upk` holds a single script, `KIS-SA_Beam_Source`, with 20 exports (`SeqAct_ComponentSlotData`, `SeqAct_PlayOneShot`, `SeqAct_SetParticleSysParam`, two `SeqAct_SpawnEmitter`) and no Beacon-named name entry (ORIGINAL CLIENT VERIFIED, export and name tables). It is a beam-source template, the Straegis copy of the human one, and nothing in it ties it to the Beacon.

Socket evidence: the Beacon-only sequences 2827 (activate), 2829 (deactivate) and 2830 (death) use `Origin`, which on the Beacon is a bone, not a socket. Sequences 2831 and 2834 use `Center`, and 2844 uses `Heart`; the Beacon has neither name, and the Fighter has both. So the activate, deactivate and death sets were authored for the Beacon body, while 1509 and 1519 were authored for a body with `Center`/`Heart`, a Fighter or a humanoid (STRONGLY INFERRED from the names). 1506 also uses `Center`, but NR-34r line 80 reads it as on the Beacon, so which body it was authored for is UNRESOLVED (see the `Str-Beaconheart` row in section 3). It also implies the KIS resolves a bone name when no socket matches, since `Origin` is only a bone (STRONGLY INFERRED). What it does with a name that is neither (`Center` on the Beacon) is UNRESOLVED.

### 4. Hit reaction

- The hit path ([hit-reaction-pipeline.md](hit-reaction-pipeline.md)) reads the attacker's weapon KD, which names `cHit`/`sHit` as the flinch and spawns the impact at the target's `hitSocket` (`Center`, or `Top` for melee).
- The Beacon's AnimSet has `Hit`, not `sHit` or `cHit`. So the standard flinch name finds no sequence on this body (ORIGINAL CLIENT VERIFIED for both name sets; STRONGLY INFERRED for the result, because the anim lookup on a missing name was not read).
- The impact particle asks for `Center`, which the Beacon lacks. Melee asks for `Top`, a name the package does hold, though not as a socket (ORIGINAL CLIENT VERIFIED for the names). Where the impact lands is UNRESOLVED.
- The `KD_MOBs` `MOB-Hit*` entries use `KeyName` `Hit`, which matches the Beacon's sequence name, but the Beacon's body has no `KD_MOBs` entry, and how a target template reaches them is UNRESOLVED (D-NY9c in hit-reaction-pipeline.md).
- So "no hit reaction" in the UAT has one cause left on this body: a name mismatch (`Hit` vs `sHit`) (STRONGLY INFERRED). The server-side defect of NY-03 was fixed by NY-11, and [hit-reaction-pipeline.md § NY-53a](hit-reaction-pipeline.md#ny-53a) finds the server sends the right sequences, so the name mismatch needs a body change, not a server change.

### 5. Attack: 2834 vs 1506

| Question | Answer | Class |
|---|---|---|
| Is there an original Beacon attack? | No attack was found in the packages read (the AnimSet has no attack sequence, the body has no weapon KD, no seed event set is named as a Beacon attack). The only aimable beams are the unwired `Str-BeaconWake*Beam` systems. Maps and Kismet were not searched | STRONGLY INFERRED (negative result over the packages read) |
| Does 2834 `Str-StraegisBeacon00` (set 1509, used by ability 3510) match an attack? | No. It is a vertical pillar about 4,160 uu tall, rising from the spawn point, and cannot point at a target. Ability 3510 plays it on the player (target type 2), so the player gets a pillar through them, not a shot from the Beacon. Its socket is `Center`, which the Beacon lacks and a player has | ORIGINAL CLIENT VERIFIED (geometry, socket); STRONGLY INFERRED (how it reads in game) |
| What is 1509 most likely for? | A beacon-signal pillar. The set is an "ability source" set on Ability_End, and the seed ability 3472, its name-pair, is self-targeted. That points to a pillar on the caster | STRONGLY INFERRED |
| Is 1506 closer? | No. `Str-Beaconheart` is a looping heart and flame effect at `Center`, paired with the target set 1519 at `Heart`. It reads as the Beacon's link to a Fighter, not as harm | STRONGLY INFERRED |
| Fallback | None is chosen here (Q6 withdrawn) | — |

### 6. Open questions and the evidence that settles each

| # | Question | Evidence that would settle it |
|---|---|---|
| 1 | Is `Str-BeaconWakeIdle` (or `Str-Beaconheart` / `Str-BeaconheartDeact`) the idle glow, and what starts it? | A map or Kismet package that references the glow candidates (decompress the cooked maps that place Beacons and search again), or a Beacon Kismet in `Cine-Marsh_Straegis.upk` (not read in this pass). The same search should look for any aim of `Str-BeaconWake*Beam`, the first open attack candidate |
| 2 | Which state did the original Beacon idle in: dormant `Idle`, or awake `Wakeup_Idle` with the glow? | The same map or Kismet reference, or a period screenshot or video of a Beacon in Harset or Marsh |
| 3 | What does the anim lookup do with a missing name (`sHit` on the Beacon)? | Decompile the SGWAnim sequence-list play path (Ghidra), or a lab test that sends a target hit sequence to a Beacon |
| 4 | Where does a KIS spawn a particle when the socket name is neither a socket nor a bone (`Center` on the Beacon)? | Decompile the `SeqAct_SpawnEmitter` attach path, or a lab test of seq 2834 or 2831 on a Beacon |
| 5 | Does `Character_D-S-N-T_Tint` use its `T` texture as emissive? | Decode the parent material in its home package |
| 6 | Does the Ability_End source sequence spawn on the caster or on the target? | Decode `KIS-SA_Effect_Target`'s Target variable link in `KIS-abilities_human.upk`, or a lab test |
| 7 | Do map scripts play `Activate`, `Wakeup_*` or `Deactivate_*`? | Same as 1 |
