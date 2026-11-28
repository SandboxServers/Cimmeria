# Straegis Fighter and Beacon as hostile NPCs (NR-08)

Campaign: [npc-combat-v2](../../../analysis/npc-combat-v2/README.md), packet NR-08, rows B5 and R8. Builds on [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04) and [straegis-titan-vfx-and-tasker.md](straegis-titan-vfx-and-tasker.md) (NX-05).

> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only. `SGWGame\CookedPC\Packages\Character\MOB_StraegisFighter.upk` (4,652,028 B), `MOB_StraegisBeacon.upk` (746,988 B), and `Straegis.upk` (the Fighter build, 13,615,177 B) as cited by NX-05. Read with `tools/upk_parser.py` (export tables and property names). No client file was copied into the repo.

## 1. Which abilities can present on an NPC body

The pet abilities are seeded in `db/resources/Abilities/Seed/abilities.sql`. Their presentation rows come from [ability-animation-links.md](ability-animation-links.md) (name match to the KIS source objects).

| Ability | Presentation source | Sequence it needs on the body | Presents on a non-pet body? | Class |
|---|---|---|---|---|
| 1156 Straegis: Disengage (knockdown) | KIS `Straegis aura gravity ability source` (1499) | `sKnockdownBegin`, `sKnockdownEnd`, `sKnockdownIdle` in the Fighter's AnimSet | Yes, if the body's stance selects those sequences. The sequences are in the package; the stance rows are not decoded (see §3) | ORIGINAL CLIENT VERIFIED (sequences); UNRESOLVED (stance binding) |
| 2847 Straegis: Dissonance (pulsing AoE) | KIS `Straegis emit aura ability source` (1497) | `sEmitAura` (1.87 s) | Same as 1156 | ORIGINAL CLIENT VERIFIED (sequence); STRONGLY INFERRED (name match to 1497) |
| 1240 Straegis Explode (on death) | KIS `Straegis death ability source` (1507) | `sDeath1` (5.33 s) on the Fighter, and `Death_MOB_StraegisFighter` ComponentKismetData | Yes for the death presentation; the component's Kismet object carries the death link | ORIGINAL CLIENT VERIFIED (objects); STRONGLY INFERRED (event link) |
| 2826 Summon Straegis, 3491-3497 summon family | `sSkySummon` (2.17 s), `sReTask` (1.40 s), `sBeacon` (5.37 s) | Listed in the Fighter AnimSet | Not decided. The summon ids were not read per row in this pass | ORIGINAL CLIENT VERIFIED (sequences); UNRESOLVED (ability rows) |

Why the pet abilities are not limited to pets: the sequences that 1156, 2847 and 1240 name are in the Fighter's own package, not in a pet-only package. Nothing in `MOB_StraegisFighter.upk` ties a sequence to a pet owner. The pet-only part is the controller (the AI and the pet ability set, template 350 in `ability_set_abilities.sql`), which NR-08 does not change. So a hostile Fighter body has the sequences; what remains is the stance binding in §3.

Note: the seed range 3491-3497 is not a single Straegis family. `abilities.sql:4594` holds 3492 `Revive` (a player revive). The registry row "3491-3497" must be read per id before any proposed set uses it. This is UNRESOLVED here.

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

**Answer to output 2.** The Beacon BodySet does **not** carry `sEmitAura` or any beam sequence. Its package has no `sEmitAura`, no `sBeamShoot`, no `sSkySummon` and no `sBeacon`. Its sequences are a deploy cycle (`Activate`, `Deactivate_*`, `Wakeup_*`), `Hit`, `Idle` and `sDeath1`. Any Beacon ability that names an aura or beam sequence cannot present on the Beacon body. STRONGLY INFERRED from that cycle: the Beacon's abilities are deploy and wake events, not attacks.

## 3. Open points

- **Stance binding (UNRESOLVED).** `BodyStances` has one entry in each BodySet, but the stance rows (their key, `AnimationSet`, `Combat`, `MeleeDistance`, `Weapon`) were not decoded in this pass. Until they are, "the body selects `sEmitAura`" is not confirmed for either package. The same gap is in NX-04 §3.
- **Summon and beacon ability rows (UNRESOLVED).** 2826 and 3472 and the 3491-3497 range were not read per row (3492 is `Revive`). The proposed set for the Beacon depends on them.
- **Client-side attack and audio.** Attack animation, particle systems and audio for the Fighter remain UNRESOLVED (NX-05 §4). The Fighter has no `BodyParticles` and no `BodySounds` on its BodyComponent, so the VFX come from the KIS and the `Straegis-VFX.upk` package.

## 4. Proposed sets (C2: 385 Fighter, 386 Beacon)

These are proposals, not seed changes. NR-08 does not edit `db/resources/`.

| Set | Row | Ability | Class | Reason |
|---|---|---|---|---|
| 385 Straegis Fighter | 1 | 1156 Straegis: Disengage | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED (sequences) | Knockdown; the sequences are in the Fighter package |
| 385 | 2 | 2847 Straegis: Dissonance | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED (`sEmitAura`) | Pulsing AoE with the aura sequence |
| 385 | 3 | 1240 Straegis Explode | EARLIEST LEGACY DATA (row); ORIGINAL CLIENT VERIFIED (`sDeath1`) | Death burst; event set 1507 |
| 386 Straegis Beacon | — | none proposed | UNRESOLVED | The Beacon package has no aura, beam or summon sequence; the deploy cycle suggests its abilities are not attacks. Decide after the 2826 and 3472 rows are read |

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
| Summon and beacon ability rows 2826, 3472, 3491-3497 | UNRESOLVED |
