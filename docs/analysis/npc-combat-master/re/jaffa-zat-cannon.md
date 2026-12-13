# NM-J15: Jaffa Zat and Cannon weapon components

Research note for D-NM106 (Addendum 8 J1b). It covers the 35 Zat and 5 Cannon
BodyComponents in `WP-Jaffa.upk`, their meshes and sockets, the Kismet-data
(KD) firing objects, effects and sound paths, and which variants could be
assigned to a Jaffa template. Static reads of a local client copy only: no
live client, no x64dbg. Every package was copied to a temp folder and parsed
there. The format follows the NM-J13 staff note on branch
`npc-combat-master/j1a-research` (`re/jaffa-staff-ranged-presentation.md`),
whose shared facts are cited as "J13".

## Sources

Paths are relative to the client root `<SGW>\Client\game\Working\`.

| Source | Bytes | SHA-256 | Used for |
|---|---|---|---|
| `SGWGame\CookedPC\Packages\Character\WP-Jaffa.upk` | 6877741 | `22123B123D762304E918A160F85B2CF1369AFC5AB57806DC91161E1B042BDC2F` | BodyComponents 407-482, weapon meshes, sockets, bone names |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Jaffa.upk` | 254078 | `3CF58B12160CFA8321B7437C5E0CA70591ECA6A61655C668DA39D3F715700ECC` | 285 Zat and Cannon KDs, MEL1H KDs, redirectors 602-606 |
| `SGWGame\CookedPC\Packages\KIS-abilities_human.upk` | 5788178 | `EEA0AD485F0B7D3D5734B78B6E02CC303416DB1A95323785EC0F8EBA543C7971` | `KIS-SA_Sing_Source` nodes 786, 888, 2033, 3049, 3051 |
| `SGWGame\CookedPC\Packages\Character\VFX-Weapons.upk` | 36905934 | `9A5826E5E2A777787DF9B89AFBF9BA1E618A48D208214BAADD93A19BD573B24C` | that the referenced particle systems exist |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaMale.upk` | 1988974 | `9E08B3942743341379A00584187C1682A4C3CF091DF16FC1FB821C4DD602D9A3` | `1HActive` and `StaffActive` sockets on the body |
| `SGWGame\CookedPC\Packages\Character\BS_JaffaFemale.upk` | 1284866 | `E10683A96130244DC16FE679FC2FB4BF0CADBE1A70CB5C4E5A3DB3C44507EA76` | the same, female |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Human.upk` | 355111 | `BE57CFBDF9E8AE81A3BCD17E351E68D8783677EC228F9C529DED4763631A7B91` | recoil KD import target; name table searched for Zat |
| `SGWGame\CookedPC\Packages\Character\KD_WP-Goauld.upk` | 153370 | `A27108A234CD61966B7B2D4D6DAD9DA44D134A3201413D06AE153C2BAF01BED3` | name table searched for Zat |

The first three and `VFX-Weapons.upk` match the hashes in
`worknotes/nm-j02-build-identity.md` (on main). Repo files read:
`db/resources/Visuals/Seed/body_components.sql` and
`db/resources/Items/Seed/items.sql`.

A component or KD export's serial data starts with a 4-byte header before its
tagged properties (ORIGINAL CLIENT VERIFIED: every dump below parsed to the
exact end of the export with that offset).

Export numbers in this note are 1-based (the `tools/upk_parser.py` index plus 1), the convention of J13. NM-J16 and NM-J18 use the 0-based parser index; subtract 1 from a number here to compare. Example: `JF-Sing_Zat_Elec_1A` is KD 480 here and [479] in NM-J18.

## 1. Component inventory

ORIGINAL CLIENT VERIFIED. `WP-Jaffa.upk` holds 76 BodyComponents, which
matches row 13 of `addendum-8-disposition.md`:

| Exports | Components | Count |
|---|---|---|
| 407 | `JF-StaffWeapon_01_BC00` (the "1 extra") | 1 |
| 408-412 | `WP_JaffaCannon_1A` .. `5A` | 5 |
| 413-447 | `WP_Staff_<Element>_<1A..5A>` | 35 |
| 448-482 | `WP_Zat_<Element>_<1A..5A>` | 35 |

The seven Zat elements are Elec, Fire, Ice, Melee, Plasma, Radiation and
Sonic, five variants each, in that order (448-452 Elec, ..., 478-482 Sonic).
The Cannon has one element, Plasma.

Every Zat and Cannon component has one `BodyVisuals` entry whose
`BodySetList` names the six body sets `BS_GoauldFemale`, `BS_GoauldMale`,
`BS_HumanFemale`, `BS_HumanMale`, `BS_JaffaFemale` and `BS_JaffaMale`, with
one `BodySockets` entry for `BodySlot = Weapon`.

| Field | Zat (448-482) | Cannon (408-412) |
|---|---|---|
| `Weapon` | 1 | 3 (same as staff 436) |
| `SocketName` | `1HActive` (spelling varies, see § 7) | `StaffActive` |
| `SkeletalMesh` | one of three zat meshes, § 2 | 1A: E531 `JF-StaffWeapon_01`; 2A-5A: None |
| `KismetData` slots | 19 | 15 |

## 2. Meshes, sockets and the muzzle point

ORIGINAL CLIENT VERIFIED.

| Mesh | Used by | Mesh sockets | Bones (from the mesh's bone array) |
|---|---|---|---|
| E567 `JM_Ven_Zat00` | Zat Elec, Ice, Plasma, Radiation (20) | 734 `LHand` on bone `LHand` | `Origin`, `Muzzle`, `LHand` |
| E532 `JF-ZatGun_00` | Zat Fire, Sonic (10) | 577 `LHand` on bone `LHand` | `Origin`, `Muzzle`, `LHand` |
| E534 `JM_Bat_Zat00` | Zat Melee (5) | 578 `LHand` on bone `LHand` | `Origin`, `Muzzle`, `LHand` |
| E531 `JF-StaffWeapon_01` | Cannon 1A, staff (J13) | 572-576 `LHand*` on bone `LHand` | `Origin`, `LHand`, `Muzzle`, `Head`, `Dummy01`-`Dummy04` |

The bone lists were read from each mesh's bone array: a count (3 or 8)
followed by 48-byte records whose first field is the bone FName. The
`Muzzle` FName occurs twice in each mesh: once in that array, once later in
the serial data. This upgrades J13's STRONGLY INFERRED "Muzzle is a bone" to
ORIGINAL CLIENT VERIFIED for these four meshes. No weapon mesh has a
`Muzzle` socket.

Body side: `BS_JaffaMale` (`JM_RefSkelMesh`) and `BS_JaffaFemale`
(`JF_RefSkelMesh`) each carry `1HActive`, `StaffActive` and `2HActive`
sockets on bone `Bip01_R_Hand` (ORIGINAL CLIENT VERIFIED). The Goauld and
Human body sets were not opened (UNRESOLVED; the BodySetList implies they
carry the same sockets).

Cannon 2A-5A: `SkeletalMesh = None` (ORIGINAL CLIENT VERIFIED, confirming the
addendum). All 40 Zat and Cannon rows in `body_components.sql` carry empty slot and
mesh arrays, so the seed holds none of the mesh and socket data above (CURRENT
CIMMERIA IMPLEMENTATION). Cannon 1A's only mesh is the plain staff mesh:
the client has no distinct cannon mesh in `WP-Jaffa.upk`.

## 3. Firing objects and effects

ORIGINAL CLIENT VERIFIED. All KD imports resolve to `KD_WP-Jaffa.<name>`
except the recoil pair, which resolves to `KD_WP-Human.HM-Rec_1HSingle_Light_Loc`
and `_Rot`. Effects resolve to `VFX-Weapons.<group>.<name>`, and every one
named below exists there as a ParticleSystem.

Zat KD slot layout (all 35 components, except 474, § 7):

| Slot | KD | SequenceEvent / KeyName | Effect | Float | Names |
|---|---|---|---|---|---|
| 0 | None (the ChargeStart position) | - | - | - | - |
| 1-5 | `JF-Hit`, `HitCrit2x`, `HitCrit`, `HitGlance`, `Miss` + `_Zat_<E>_<v>` | 7, 9, 8, 10, 11 / Hit | Hit and Crits: `Explosions.WFX-ExploElectricSmall`; Glance: same; Miss: none | none | Hit `cHit`/`sHit`; Crits `cHitC`/`sHitC` |
| 6 | `JF-Sing_Zat_<E>_<v>` | 2 / sing | `Jaffa.WFX-SerpentStaffMuzzleFlash` | none | - |
| 7 | `JF-Tracer_Zat_<E>_<v>` | Standard | `Jaffa.WFX-SecurityZatTracer` | - | - |
| 8 | 436 `JF-OneHanded_Melee_01` | 2 / Melee1 | - | 0.14 | `sMAttack1` |
| 9-13 | 52, 131, 208, 286, 364 `JF-*_MEL1H_Sing` | 7, 9, 8, 10, 11 / Hitmelee | `SGC.WFX-melee` (Glance: ExploPlasmaSmall) | - | as slots 1-5 |
| 14 | 443 `JF-Sing_MEL1H` | 2 / singmelee | - | 1.0 | - |
| 15-16 | 44 `JF-Equip_1H`, 594 `JF-Unequip_1H` | 24, 25 | - | 10.0 / - | `cRXto1H`, `c1HtoRX` |
| 17-18 | `HM-Rec_1HSingle_Light_Loc` / `_Rot` | recoil | - | - | - |

Elec variants override the hit reaction: KDs 89-93 (Hit), 168-172
(HitCrit2x) and 245-249 (HitCrit) carry `xShocked`/`xShocked` instead of
`cHit`/`sHit`. One non-Elec KD, 175 `JF-HitCrit2x_Zat_Fire_3A`, also carries
`xShocked`. Apart from that and the sound paths, the effects are identical
across all 35 Zat components: the element changes no particle system.

Cannon KD slot layout (all 5 components):

| KD `_Cannon_Plasma_<v>` | Event | Effect | Float | Notes |
|---|---|---|---|---|
| ChargeStart | 1 | `Jaffa.WFX-StaffCharge` | - | NameVar `Muzzle` |
| Sing | 2 | `Jaffa.WFX-SerpentStaffMuzzleFlash` | 0.18 | |
| Tracer | Standard | `Jaffa.WFX-SerpentStaffTracer` | - | |
| Hit / HitCrit / HitCrit2x | 7 / 8 / 9 | `Explosions.WFX-ExploPlasmaSmall` | 0.35 | `cHit`/`sHit`, `cHitC`/`sHitC` |
| HitGlance / Miss | 10 / 11 | ExploPlasmaSmall / none | - | |

Then the staff melee and equip set: `JF-Staff_Melee_01`, `_02`,
`Anm_JF-Staff_Melee_Info`, `JF-Equip_SX`, `JF-Unequip_SX`,
`Rec_StaffSing_Heavy_Loc`/`_Rot`. The Cannon is the staff's firing object
with larger leads: the staff uses 0.15 on Sing and 0.222 on Hit (J13), the
Cannon 0.18 and 0.35. ObjectRedirectors 602-606
`JF-Charge_Cannon_Plasma_<v>` point at renamed charge KDs.

How the leads are consumed (ORIGINAL CLIENT VERIFIED for the wiring, J13
for the rest): in `KIS-SA_Sing_Source`, the `SeqAct_ComponentSlotData`
node 786 writes its Float output to `SeqVar_Float` 3051 (`sfx lead`, no
stored value), which drives Delay 888 (`sfx lead delay`, Duration 0.0). The
bolt emitter 2033 spawns `WFX-tracersust` at `BoneName = Muzzle`, with
`SpawnDelay = 1.0`; `SeqVar_Float` 3049 `velocity` = 10000.0. A Zat Sing KD
has no float, so its sfx lead is the variable's value when nothing is
written: 0.0 if the node clears it, otherwise whatever an earlier
activation left (UNRESOLVED; needs a decompile of the slot-data action).

The Zat has no ChargeStart KD, and `KD_WP-Jaffa`, `KD_WP-Human` and
`KD_WP-Goauld` contain no other Zat names (ORIGINAL CLIENT VERIFIED by name
table search). Node 786 has a `Failed` output. STRONGLY INFERRED: a Zat
shot takes the lookup-failed path for ChargeStart and plays no charge-up;
what that path does is UNRESOLVED.

## 4. Sounds

ORIGINAL CLIENT VERIFIED as strings in the KDs only.

- Zat: `zat_<element>_<variant>/atk/sing`, `/atk/hit`, `/atk/hitCrit`,
  `/atk/hitGlance` and `/atk/miss`, for example `zat_elec_1a/atk/hit`. Every one of
  the 245 element-specific Zat KDs names the element and variant of its
  own KD (mismatch check over all 285 KDs: none).
- Cannon: `cannon_plasma_<variant>/hand/chargeASR`, `/atk/sing`, `/atk/hit`,
  `/atk/hitCrit`, `/atk/hitGlance`, `/atk/miss`.
- Zat melee: `melee_gen/1h/hit`, `/1h/hitcrit`, `/1h/hitglance`,
  `melee_gen/h2h/miss`.

The brief's `zat_elec_1a` is the Elec 1A prefix of this scheme. Whether these events exist in the FMOD project is answered in NM-J18 (`registry/jaffa-audio-inventory.md` § 2): the Zat `atk/*` events resolve, the Cannon `hand/chargeASR` does not (the cannon projects have no such event).
`registry/historical-evidence.md` rows 22-23 stay UNRESOLVED here.

## 5. Does the Zat firing object reference the staff muzzle?

Two separate answers (ORIGINAL CLIENT VERIFIED):

- The Zat Sing KD reuses the staff's muzzle-flash particle system,
  `Jaffa.WFX-SerpentStaffMuzzleFlash`. `VFX-Weapons.upk` contains
  `WFX-SecurityZatMuzzleFlash`, `WFX-TerrorZatMuzzleFlash`,
  `WFX-TrainingZatMuzzleFlash` and `WFX-ZaTarcMuzzleFlash`, none referenced
  by any KD in `KD_WP-Jaffa`.
- The attach point is not the staff's. The Sing script attaches at bone
  `Muzzle` on whatever weapon mesh is equipped, and each zat mesh has its own
  `Muzzle` bone (§ 2). The Zat does not borrow the staff mesh.

## 6. Completeness and assignability per variant

A variant counts as complete if it has a mesh, a valid socket, a Sing KD, a
Tracer KD and hit KDs.

| Variants | Mesh | Socket | Fire and hit KDs | Verdict |
|---|---|---|---|---|
| Zat, 33 of 35 | yes | yes | yes (no ChargeStart) | complete, assignable (STRONGLY INFERRED) |
| Zat Fire 1A (453) | yes | empty | yes | defect candidate, § 7 |
| Zat Radiation 2A (474) | yes | yes | yes; melee slot 8 duplicated | assignable for ranged; melee anim KD missing |
| Cannon 1A (408) | staff mesh | yes | yes, with charge | complete, but looks like a staff |
| Cannon 2A-5A (409-412) | None | yes | yes | not assignable without a RECONSTRUCTED mesh |

Within a weapon, the variant letter changes only the sound path (§ 3, § 4).
The mesh changes with the element, not the letter. Nothing in the
components or KDs scales with 1A-5A, which supports the addendum's reading
that 1A-5A are not level brackets (STRONGLY INFERRED, Addendum 8 § 13).

Current Cimmeria data (CURRENT CIMMERIA IMPLEMENTATION): `body_components.sql`
has 40 rows for these components (35 Zat, 5 Cannon). One item uses a Zat
component: item 3904 (a Sonic-damage Zat) with visual component
`WP-Jaffa.WP_Zat_Elec_1A`. That item's element differs from its component's
(Elec sound and `xShocked` reaction for a Sonic weapon). The seed is Project
Giza's reconstruction, not original data. No entity template in `db/resources` references a Zat
or Cannon component, so Jaffa templates 82, 92, 143, 144 and 189 carry none
(CURRENT CIMMERIA IMPLEMENTATION).

## 7. Defect candidates

All ORIGINAL CLIENT VERIFIED as data. The effect on screen is NOT TESTED
LIVE.

1. 453 `WP_Zat_Fire_1A` has an empty `SocketName` (export 9 bytes shorter
   than its siblings). Candidate effect: the weapon attaches at no socket or
   at the mesh origin.
2. 474 `WP_Zat_Radiation_2A` slot 8 is 443 `JF-Sing_MEL1H` (a second copy)
   instead of 436 `JF-OneHanded_Melee_01`. Candidate effect: no `Melee1`
   animation for that variant.
3. Socket spelling: `1Hactive` on 448, 449 and 455, `1HACtive` on 466, and
   `1HActive` elsewhere. STRONGLY INFERRED harmless, because UE3 FName
   comparison ignores case.
4. 175 `JF-HitCrit2x_Zat_Fire_3A` uses the Elec `xShocked` reaction.
5. Every Zat uses the staff muzzle flash while four zat-specific flashes
   exist unused (§ 5). Possibly deliberate; UNRESOLVED.
6. Zat Sing KDs carry no sfx lead and Zat Hit KDs no hit lead (staff 0.15
   and 0.222; Cannon 0.18 and 0.35). The lead used at runtime is UNRESOLVED
   (§ 3).

## Answers

- Q1, components: ORIGINAL CLIENT VERIFIED. 35 Zat (448-482, 7 elements x
  1A-5A) and 5 Cannon (408-412) BodyComponents; Zat `Weapon = 1` on
  `1HActive`, Cannon `Weapon = 3` on `StaffActive`.
- Q2, cover meshes: ORIGINAL CLIENT VERIFIED. Zat: `JM_Ven_Zat00`
  (Elec/Ice/Plasma/Radiation), `JF-ZatGun_00` (Fire/Sonic), `JM_Bat_Zat00`
  (Melee). Cannon 1A uses the staff mesh `JF-StaffWeapon_01`; Cannon 2A-5A
  are null.
- Q3, firing objects: ORIGINAL CLIENT VERIFIED. Zat: Sing, Tracer, Hit,
  HitCrit, HitCrit2x, HitGlance and Miss KDs per variant, with no
  ChargeStart; Cannon: the same set plus ChargeStart.
- Q4, effects: ORIGINAL CLIENT VERIFIED. Zat tracer
  `WFX-SecurityZatTracer`, impact `WFX-ExploElectricSmall`, Elec reaction
  `xShocked`; Cannon `WFX-StaffCharge`, `WFX-SerpentStaffTracer`,
  `WFX-ExploPlasmaSmall`.
- Q5, sounds: ORIGINAL CLIENT VERIFIED as KD strings
  (`zat_<element>_<variant>/atk/*`, `cannon_plasma_<variant>/*`); whether
  the events exist: see NM-J18 § 2 (Zat resolve; Cannon `hand/chargeASR` does not).
- Q6, staff muzzle: ORIGINAL CLIENT VERIFIED. The Zat reuses the staff's
  muzzle-flash particle system but attaches it at its own mesh's `Muzzle`
  bone, not the staff's.
- Q7, assignable variants: STRONGLY INFERRED. 33 of 35 Zat are complete; Zat
  Radiation 2A is ranged-only (melee slot duplicated); Zat Fire 1A has an
  empty socket (defect candidate, effect NOT TESTED LIVE); Cannon 1A only (it
  renders as a staff); Cannon 2A-5A
  are not assignable. RECOMMENDED input to D-NM106: assign by element, not by
  letter.
- Q8, 1A-5A as level brackets: STRONGLY INFERRED (Addendum 8 § 13). Nothing in the
  components or KDs scales with 1A-5A; the letter changes only the sound path,
  the mesh follows the element.

## What this does not settle

- How any of this looks or sounds in game: NOT TESTED LIVE.
- What `SeqAct_ComponentSlotData` does with an absent float or a missing
  ChargeStart KD, and the socket-versus-bone lookup order (J13): UNRESOLVED.
- Whether the Goauld and Human body sets carry `1HActive` and `StaffActive`:
  UNRESOLVED (only the Jaffa body sets were opened).
- Whether the FMOD events behind the KD strings play in game: NOT TESTED LIVE (their existence in the FEV is answered by NM-J18).
- Which Jaffa templates should carry a Zat or Cannon: OWNER DECISION
  (D-NM106). The original server's assignment is unknown.
- The Zat tooltip versus effect disagreement (item 1414 against effect
  1698, historical-evidence row 23): not examined here.

## Historical use (NM-J55)

Docs-only packet for D-NM106 (OWNER DECISION, 2026-12-12: Zat only with
historical evidence, or a justified role with complete variants; no Cannon
without a model and correct attacks). It reads the repo's docs, seeds and
agent memory only. No client file was opened for this section: the client
facts below are the ORIGINAL CLIENT VERIFIED results of § 1-§ 7 above (their
SHA-256 table is under Sources), the audio results of NM-J18, and the repo
documents named per row. No live client, no x64dbg, no lab. Nothing here was
tested in game (NOT TESTED LIVE).

### Verdict in one paragraph

No original Jaffa NPC template, spawn or ability set that survives in the
repo used a Zat or a Cannon. The only historical statements about the Zat
are a design interview line (what a Zat is, not who carried it) and the
player item catalogue. The Cannon exists as 25 player items with no visual
component and 5 `WP-Jaffa` components of which four have no mesh. So there
is no historical basis to give either weapon to a Jaffa template; a Zat
needs the "justified role" route of D-NM106, and the Cannon fails the
"model and attacks" test on every variant.

### 1. What was searched and what turned up

| Question | Where looked | Result | Label |
|---|---|---|---|
| Does any entity template carry a `WP_Zat_*` or `WP_JaffaCannon_*` component? | every `db/resources/Entities/Seed/*.sql` (text search for `WP_Zat`, `WP_JaffaCannon`, `Cannon`) | 0 hits. Templates 82, 92, 143, 144 and 189 carry none (NM-J15 § 6). The only Jaffa weapon components in templates are `WP_Staff_*` (staff 4A, added by NM-C-wave RECONSTRUCTED rows, `entity_templates.sql` lines 384 and 395: "no recovered source row carries it") | CURRENT CIMMERIA IMPLEMENTATION; the seed is Project Giza's reconstruction, not the original DB |
| Does any ability set an NPC could use bind a Zat or Cannon ability? | `db/resources/Abilities/Seed/ability_set_abilities.sql` and the `ability_sets*.sql` files, searched for ability ids 1414, 1415, 1698, 1699, 2635, 2636 | 0 hits. NPC staff sets use 584 and 710 | CURRENT CIMMERIA IMPLEMENTATION |
| Is there a Zat ability at all? | `abilities.sql` | 1414 `Zat Auto Attack` (ranged, single target) and 1415 `Zat Melee AA`, cooldown 2; both are player auto-attacks. Effects 1698 and 1699 per `docs/analysis/npc-combat-v2/weapon-map.md` row `WP-Jaffa.WP_Zat_` (weapon type group 372 = 1414, 1415) | CURRENT CIMMERIA IMPLEMENTATION; weapon-map labels it STRONGLY INFERRED |
| Zat items | `docs/analysis/npc-combat-v2/weapon-map.md`; `db/resources/Items/Seed/items.sql` | 177 Zat'ni'katel items bind 1414 and 1415. One carries a visual: item 3904 (`WP-Jaffa.WP_Zat_Elec_1A`, a Sonic-damage Zat). The other 176 have a NULL visual | CURRENT CIMMERIA IMPLEMENTATION |
| Cannon items | `items.sql`; `.claude/agent-memory/combat-systems-advisor/weapon-moniker-requirement.md` | 25 Jaffa Cannon items (ids 6617 to 6655). All 25 have `visual_component` NULL (counted: 25 of 25). They bind the Staff auto attacks 2635 and 2636 and carry an unnamed moniker 1028276165, not `ITEM_Staff` | CURRENT CIMMERIA IMPLEMENTATION |
| What the shipped client says about weapon kinds | `docs/reverse-engineering/findings/goauld-and-unas-combat-evidence.md` (the `KIS-abilities_human.upk` comment "10 = Zat : 11 = Staff/Cannon") | Zat and Staff/Cannon are two separate weapon-type keys in the ability Kismet. Staff and Cannon share key 11, so the client treats the Cannon as a staff-family weapon | ORIGINAL CLIENT VERIFIED (as recorded in that finding) |
| Jaffa weapon Kismet | same finding, `KD_WP-Jaffa.upk` row | "Staff and Zat melee only (`JF-*_Staff_Melee_*`, `JF-Hit_Zat_Melee_*`)": that finding lists Zat melee hit objects only. The Zat firing objects (Sing, Tracer, Hit KDs) are NM-J15 § 3, so the client data ships Zat support for the Jaffa body sets; presence in a package is not use by an NPC | ORIGINAL CLIENT VERIFIED (that finding for the melee objects; NM-J15 § 3 for the firing objects) |
| Developer statements | `registry/historical-evidence.md` row SGW-C02d (line 53) and the claims-table row at line 261 | The zat was described as a short-range, fast-firing sidearm, the staff as slow and heavy. The row says it only directs the search; ability data and projectile scripts decide | EARLIEST LEGACY DATA (statement); it names no NPC or template |
| Zat audio chain | `registry/historical-evidence.md` rows 22 and 23; `intake-add5.md` | The two Zat item folders of the research package are UNRESOLVED: the FEV event graph and the runtime selection are not established, and the 1414 tooltip disagrees with effect 1698 | UNRESOLVED (never re-checked by this packet) |
| Original server NPC data (spawn, loot or AI rows naming a Zat or Cannon) | the repo: `docs/`, `db/resources`, `.claude/agent-memory` | none found. The repo holds no original NPC ability or weapon assignment, only the reconstructed seeds | UNRESOLVED |

### 2. Per component: historical use and completeness

Complete means a mesh, a valid socket, Sing and hit objects (§ 6) and sound
events that resolve (NM-J18 `registry/jaffa-audio-inventory.md` § 2). "Attacks"
asks whether an attack exists that the weapon could present: for the Zat the
player auto attacks 1414 and 1415 exist; for the Cannon only the Staff
attacks 2635 and 2636, 584 and 710 exist.

| Component | Historical use by a Jaffa template | Mesh | Attacks | Sounds | Verdict for D-NM106 |
|---|---|---|---|---|---|
| `WP_Zat_Elec_1A` to `5A` (448-452) | none found | `JM_Ven_Zat00` | 1414, 1415 exist; no NPC set binds them | `zat_elec_*` events resolve (NM-J18) | complete, no historical use; justified-role route only |
| `WP_Zat_Fire_1A` (453) | none found | `JF-ZatGun_00` | as above | resolve | empty socket (§ 7 item 1): NOT complete until checked in game |
| `WP_Zat_Fire_2A` to `5A` | none found | `JF-ZatGun_00` | as above | resolve | complete, no historical use |
| `WP_Zat_Ice_*`, `Plasma_*`, `Radiation_*` | none found | `JM_Ven_Zat00` | as above | resolve | complete, no historical use; Radiation 2A (474) lacks the melee animation object (§ 7 item 2) |
| `WP_Zat_Sonic_*` | none found | `JF-ZatGun_00` | as above | resolve | complete; item 3904 is the one player item that uses a Zat component (Sonic damage, Elec component) |
| `WP_Zat_Melee_*` | none found | `JM_Bat_Zat00` | as above (melee) | resolve | complete, a Zat used as a club; no historical use |
| `WP_JaffaCannon_1A` (408) | none found; no Cannon item carries a visual either | staff mesh `JF-StaffWeapon_01` (renders as a staff) | Staff attacks only | `cannon_plasma_1a/hand/chargeASR` has no FMOD event (NM-J18) | not complete: no distinct model, charge sound missing |
| `WP_JaffaCannon_2A` to `5A` (409-412) | none found | none (`SkeletalMesh = None`) | Staff attacks only | `chargeASR` missing | not complete: no mesh |

All labels in the "Mesh", "Sounds" columns are ORIGINAL CLIENT VERIFIED via
the sections above and NM-J18; "no historical use" is a negative result over
the repo only (UNRESOLVED beyond it, see 'What this section did not check' below).

### 3. What this means for the owner decision (D-NM106)

Recommendation, labelled RECONSTRUCTED (a proposal, not a finding; the owner
decides in batch 4 after NM-J56):

1. **Cannon: do not assign.** No variant has both a model and attacks that
   are its own. 1A is a staff mesh; 2A-5A have no mesh; the Cannon items
   reuse the Staff attacks and have no visual. This is the "no Cannon
   without a model and correct attacks" rule of D-NM106, failed on every
   variant. Re-opening it needs a recovered or authored model and a
   Cannon attack design, both outside this packet.
2. **Zat: no historical route.** Nothing shows the original game gave a Jaffa
   NPC a Zat, so the first branch of D-NM106 ("historical evidence") is not met.
3. **Zat: the justified-role route is open but optional.** If the owner wants
   one, the complete variants are the 33 of § 6 (every Zat except Fire 1A and
   Radiation 2A). Radiation 2A also qualifies for a ranged-only role (34 in all); Fire 1A needs an in-game socket check first. Assign by element, not by letter
   (NM-J15 Q7 and Q8). The developer statement (short-range, fast, sidearm)
   suggests a ranged-light role, but it is a design hint, not evidence of a
   template (SGW-C02d). A role needs, at minimum: an NPC ability set that
   binds a Zat attack (none does today), a projectile-travel row (only the
   staff 584 has one, `npc_projectile_travel.sql`), a presentation row, and
   the audio chain of rows 22 and 23 resolved. Those are J56 and J63 inputs,
   not done here.
4. **Whatever the choice, flag it as RECONSTRUCTED** in the registry and the seed
   comment, as for the staff on 189 (D-NM110).

### 4. What this section did not check

- The original server's own NPC, spawn, loot and ability data: not in the
  repo, so a Zat or Cannon NPC assignment there cannot be excluded (UNRESOLVED).
  Absence in the seeds is evidence only against the reconstruction.
- Loot tables and item drops that name a Zat: not searched. A Jaffa dropping a
  Zat item is a loot question, not a wielded-weapon question.
- Player-side Zat and Cannon behaviour: not searched beyond the item and
  ability rows above.
- The Goauld and Human body sets, whether the Zat sockets exist there (§ "What
  this does not settle").
- Whether the Zat sounds and the 1414 tooltip against effect 1698 disagreement
  hold in the original FEV graph (rows 22 and 23 stay UNRESOLVED).
- Anything on screen or audible: NOT TESTED LIVE. The client copy was not
  re-read; no client byte, image, audio or string dump is added to git.

Feeds: owner batch 4 (D-NM106, with D-NM105 kits from NM-J56). Registry rows
22 and 23 of `registry/historical-evidence.md` stay as they are.
