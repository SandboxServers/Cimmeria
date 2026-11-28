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

- **Stance binding (UNRESOLVED).** `BodyStances` has one entry in each BodySet, but the stance rows (their key, `AnimationSet`, `Combat`, `MeleeDistance`, `Weapon`) were not decoded in this pass. Until they are, "the body selects `sEmitAura`" is not confirmed for either package. The same gap is in NX-04 §3.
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
| 386 Straegis Beacon | 1 | 3472 Single Shot (MS022_081121_Str-StraegisBeacon00) | EARLIEST LEGACY DATA (row); RECONSTRUCTED (damage value: effect 5261 has no damage NVP, so D-NR8 supplies it; carry the C5 comment) | Ranged shot with no event set, so no missing sequence; target type 1 (self) in the seed with `TCM_Single`, so the batch packet must set the target type to enemy (2, as 221 uses) or the AI casts it at itself; the Beacon package has no attack sequence, so the shot presents without an attack animation Superseded by NR-34r (docs/analysis/npc-combat-v2/worknotes/NR-34r.md): 3472 is STRONGLY INFERRED a VFX hook template, not an attack; set 386 is RECONSTRUCTED as new ability 3510, not 3472. |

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
