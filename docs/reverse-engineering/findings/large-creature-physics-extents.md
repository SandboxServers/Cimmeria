# Large-creature physics-box extents (NR-41e)

> Superseded in part by [creature-body-extents.md](creature-body-extents.md) (NY-54d): spacing uses the mesh bounds, not the largest box.

> **Campaign**: npc-combat-v2, packet NR-41e (spec: `docs/analysis/npc-combat-v1-2/worknotes/followup-packets-2026-11-28.md` § NR-41e, ruling `docs/analysis/npc-combat-v2/worknotes/nr-41b-ruling.md` § 2)
> **Date**: 2026-11-29
> **Sources**: the owner's QA client at `..\SGW\Stargate Worlds-QA\Working`, read-only: `SGWGame\CookedPC\Packages\Character\MOB_Carnosaur.upk`, `MOB_Rhinolion.upk`, `MOB_BattleWalker.upk`, and `MOB_StraegisTitan.upk` as the method check. No client file was copied into the repo.
> **Tools**: `tools/upk_parser.py` `PackageReader` and a throwaway tag scanner (not committed) that finds tagged properties inside struct arrays. Export indices are 0-based; an object ref `n > 0` is export `n - 1`.
> **Related**: [straegis-titan-assets.md](straegis-titan-assets.md) (NX-04, the method and the Titan's 4.2 m), [pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md) (NR-41b, the 34 UU collision cylinder), [organic-creature-assets.md](organic-creature-assets.md) (NR-23, the Carnosaur and Rhinolion inventory).
>
> **TEST ONLY / NOT TESTED LIVE.** Static package reads only: no lab run, no Ghidra run, no code changed.

## Reproduce

`<QA tree>` is the owner's `..\SGW\Stargate Worlds-QA\Working`; `<pkg>` is one of the three packages under `<QA tree>\SGWGame\CookedPC\Packages\Character\`.

1. `python -I tools/upk_parser.py "<pkg>" --exports 0` lists the whole export table (`0` means all): the BodySet, the PhysicsAsset, the `RB_BodySetup` run and the `SkeletalMesh`.
2. In Python, `pkg = PackageReader(path); pkg.parse()`. For the BodySet, read `Physics` and `RefSkelMesh` (object refs). For the PhysicsAsset, read `DefaultSkelMesh` and the count of the `BodySetup` array.
3. For every export of class `RB_BodySetup`, read its raw serial data and find each tag by its name/type FName pair. `BoneName` is a `NameProperty` at byte 4 (the FName number gives the `_N` suffix). Inside `AggGeom` (`KAggregateGeom`) → `BoxElems` (tag at byte 96, array count at byte 120), each `KBoxElem` has a `TM` (`Matrix`, tag at byte 124) and then float tags `X`, `Y`, `Z`, whose values sit at bytes 244, 272 and 300.
4. Mesh bounds: in the `SkeletalMesh` export's raw serial data the tagged properties end with `None` at byte 148 in all four packages. Read 7 little-endian float32 at byte 164: origin xyz, extent xyz, sphere radius. The read is checked when the radius equals the extent's length.

**Check** (the NX-04 values, re-read with the same scanner): `MOB_StraegisTitan.upk` export 38 gives `Leg01` X 834.711, Y 617.691, Z 2094.359, and export 39 at byte 164 gives extent (1850.363, 1511.840, 1743.724) and radius 2958.053. Both match [straegis-titan-assets.md](straegis-titan-assets.md) § 4.

## Summary

Every body in all three physics assets is a single box (`BoxElems` count 1; no sphere, capsule or convex element array is serialized in any `AggGeom`). The export counts match each PhysicsAsset's `BodySetup` array: 64 for the Carnosaur, 32 for the Rhinolion, 45 for the BattleWalker.

`h` is half the largest horizontal (X or Y) full extent among an asset's boxes, the rule that gave the Titan 834.711 / 2 = 417.4 UU = 4.2 m:

- **Carnosaur** (t71): largest box `Bip01_Head`, Y 80.590 UU, so **h = 40.3 UU = 0.4 m** (box transforms not decoded, § Bone transforms).
- **Rhinolion** (t75): largest box `Bip01_Head`, X 377.029 UU, so **h = 188.5 UU = 1.9 m** (box transforms not decoded, § Bone transforms).
- **BattleWalker** (t70 and lineup 1569): largest box `Bip01-R-Forearm`, X 211.822 UU, so **h = 105.9 UU = 1.1 m** (box transforms not decoded, § Bone transforms).

Only the Rhinolion is over the 1.5 m line that NR-41d uses. The Carnosaur and the BattleWalker are under it.

## Key table

Box numbers and mesh bounds are **ORIGINAL CLIENT VERIFIED** (read from the named exports). Using `h` as a melee reach input is **STRONGLY INFERRED** (the NX-04/NX-32c rule; the client gives no reach). The box transforms are not decoded (see § Bone transforms); that does not change `h`.

| template | physics asset (package, export) | boxes (bone: X × Y × Z UU) | mesh bounds extent (UU) | h (UU, m) | class |
|---|---|---|---|---|---|
| 71 Carnosaur | `MOB_Carnosaur.upk`, `MOB_Carnosaur_Physics` export 47 (64 `RB_BodySetup`, exports 113-176) | largest: `Bip01_Head` 36.262 × 80.590 × 27.642; next: `Bip01_Spine1` 60.366 × 78.095 × 56.491, `Bip01_Pelvis` 53.571 × 76.682 × 25.774 (full list § Carnosaur) | `MOB_Carnosaur` export 304: (115.171, 284.156, 114.555), r 327.310 | 40.3 UU, **0.4 m** | ORIGINAL CLIENT VERIFIED (boxes, bounds); STRONGLY INFERRED (use as reach) |
| 75 Rhinolion | `MOB_Rhinolion.upk`, `MOB_Rhinolion_Physics` export 37 (32 `RB_BodySetup`, exports 71-102) | largest: `Bip01_Head` 377.029 × 346.661 × 367.685; next: `Bip01_Spine1` 335.095 × 196.905 × 317.056, `Bip01_Spine` 155.740 × 132.974 × 76.870 (full list § Rhinolion) | `MOB_Rhinolion` export 166: (171.914, 451.457, 226.407), r 533.506 | 188.5 UU, **1.9 m** | ORIGINAL CLIENT VERIFIED (boxes, bounds); STRONGLY INFERRED (use as reach) |
| 70 BattleWalker, lineup 1569 | `MOB_BattleWalker.upk`, `BattleWalker_Mesh_Physics` export 60 (45 `RB_BodySetup`, exports 107-151) | largest: `Bip01-R-Forearm` and `Bip01-L-Forearm` 211.822 × 56.716 × 30.006; next: `Bip01-Spine3` 208.994 × 148.435 × 83.004, `Bip01-Spine1` 184.250 × 201.093 × 148.419 (full list § BattleWalker) | `BattleWalker_Mesh` export 241: (149.178, 293.789, 156.833), r 364.915 | 105.9 UU, **1.1 m** | ORIGINAL CLIENT VERIFIED (boxes, bounds); STRONGLY INFERRED (use as reach) |
| 79 Straegis Titan (method check) | `MOB_StraegisTitan.upk`, `Mesh_StraegisTitan_Physics` export 35 (1 `RB_BodySetup`, export 38) | `Leg01` 834.711 × 617.691 × 2094.359 | export 39: (1850.363, 1511.840, 1743.724), r 2958.053 | 417.4 UU, 4.2 m (NX-04, unchanged) | ORIGINAL CLIENT VERIFIED |

Template-to-package links: `db/resources/Entities/Seed/entity_templates.sql` line 112 (70, `MOB_BattleWalker.BS_MOB_BattleWalker`), line 115 (71, `MOB_Carnosaur.BS_MOB_Carnosaur`) and line 173 (75, `MOB_Rhinolion.BS_MOB_Rhinolion00`); `entity_templates_debug_area_lineup.sql` line 456 (1569, `MOB_BattleWalker.BS_MOB_BattleWalker`). **EARLIEST LEGACY DATA** for the seed rows. The BodySet → PhysicsAsset → mesh links below are ORIGINAL CLIENT VERIFIED.

## Per-creature evidence

### Carnosaur (t71)

- BodySet `BS_MOB_Carnosaur` (export 44): `Physics` = export 47 `MOB_Carnosaur_Physics`, `RefSkelMesh` = export 304 `MOB_Carnosaur`. The PhysicsAsset's `DefaultSkelMesh` is the same export 304. **ORIGINAL CLIENT VERIFIED.**
- 64 boxes. The body-scale ones (X × Y × Z UU): `Bip01_Pelvis` 53.571 × 76.682 × 25.774; `Bip01_Spine` 26.447 × 73.140 × 52.127; `Bip01_Spine1` 60.366 × 78.095 × 56.491; `Bip01_Neck` 49.191 × 43.349 × 27.765; `Bip01_Neck1` 38.472 × 29.275 × 21.955; `Bip01_Neck2` 35.295 × 25.801 × 42.668; `Bip01_Head` 36.262 × 80.590 × 27.642; `Bip01_Ponytail1` 57.939 × 30.942 × 14.205; `Bip01_Ponytail2` 57.591 × 30.942 × 8.479; `Bip01_L_Thigh` and `Bip01_R_Thigh` 48.927 × 25.706 × 86.357; `Bip01_L_Calf` and `_R_` 18.727 × 18.761 × 45.742; `Bip01_L_HorseLink` and `_R_` 22.162 × 19.132 × 55.891; `Bip01_Tail` 68.622 × 51.979 × 30.938; `Bip01_Tail1` 35.301 × 22.652 × 31.854; `Bip01_Tail2` 21.958 × 14.518 × 22.728; `Bip01_Tail3` 24.110 × 12.002 × 7.411; `BONE_Spine1` to `BONE_Spine7` (the back spines) at most 26.858 × 4.074 × 67.159 (`BONE_Spine5`); no toe box exceeds 26.731 UU on any axis.
- Apart from the cubes in the next bullet, the `BONE_Petal_*` boxes (FName suffixes `_1` to `_4`) are at most 7.287 × 21.398 × 26.009.
- 14 bodies are exact 30.300 UU cubes (`Bip01`, `Bip01_Neck3`, both feet and ten petal bodies). What a 30.3 cube means (an untuned default body) is **UNRESOLVED**; none is the largest box, so it does not change `h`.
- The largest horizontal full extent is 80.590 UU (`Bip01_Head` Y). The largest extent on any axis is 86.357 UU (thigh Z). Either way `h` is at most 0.43 m.

### Rhinolion (t75)

- BodySet `BS_MOB_Rhinolion00` (export 30): `Physics` = export 37 `MOB_Rhinolion_Physics`, `RefSkelMesh` = export 166 `MOB_Rhinolion`, which is also the PhysicsAsset's `DefaultSkelMesh`. Exports 33 (`BS_MOB_Rhinolion`) and 34 (`BS_MOB_Rhinolion00_00`) are `ObjectRedirector`s. **ORIGINAL CLIENT VERIFIED.**
- 32 boxes: `Bip01` 96.492 × 91.821 × 93.143; `Bip01_Pelvis` 68.314 × 123.476 × 63.749; `Bip01_Spine` 155.740 × 132.974 × 76.870; `Bip01_Spine1` 335.095 × 196.905 × 317.056; `Bip01_Neck` 30.300 cube; `Bip01_Head` 377.029 × 346.661 × 367.685; `Bip01_Jaw` 31.329 × 78.963 × 34.133; `Bip01_Lip` 36.310 × 26.190 × 47.274; `Bip01_L_Clavicle` and `_R_` 112.534 × 149.286 × 41.117; `Bip01_L_UpperArm` and `_R_` 102.847 × 116.658 × 72.670; `Bip01_L_Forearm` and `_R_` 80.116 × 62.792 × 93.730; `Bip01_L_Hand` and `_R_` 61.105 × 47.736 × 47.582; `Bip01_L_Finger0` and `_R_` 10.573 × 15.506 × 11.179; `Bone_L_elbowhair` 84.137 × 51.014 × 10.403; `Bone_R_elbowhair` 83.854 × 51.221 × 12.286; `Bip01_L_Thigh` and `_R_` 117.425 × 57.968 × 130.788; `Bip01_L_Calf` and `_R_` 47.249 × 48.550 × 87.400; `Bip01_L_HorseLink` and `_R_` 57.306 × 50.815 × 55.953; `Bip01_L_Foot` and `_R_` 47.122 × 46.197 × 65.363; `Bip01_Tail` 24.580 × 21.531 × 50.114; `Bip01_Tail1` 38.105 × 59.752 × 54.522; `Bip01_Tail2` 53.962 × 62.914 × 71.986; `Bip01_Tail3` 29.483 × 112.225 × 62.946.
- The head box is close to a cube (346.7 to 377.0 UU on its three axes), so `h` is 1.73 to 1.89 m whichever box axis is horizontal. The over-1.5 m result does not depend on the undecoded transforms, because the head box alone is at least 346.661 UU on every axis (`Bip01_Spine1` is 196.905 to 335.095 UU, so it does not carry the claim).

### BattleWalker (t70, lineup 1569)

- BodySet `BS_MOB_BattleWalker` (export 55): `Physics` = export 60 `BattleWalker_Mesh_Physics`, `RefSkelMesh` = export 241 `BattleWalker_Mesh`, also the PhysicsAsset's `DefaultSkelMesh`. Template 70 and lineup 1569 name the same BodySet, so they share these numbers. **ORIGINAL CLIENT VERIFIED** (package), **EARLIEST LEGACY DATA** (the two seed rows).
- 45 boxes. The large ones (X × Y × Z UU): `Bip01-L-Forearm` and `-R-` 211.822 × 56.716 × 30.006; `Bip01-Spine3` 208.994 × 148.435 × 83.004; `Bip01-Spine1` 184.250 × 201.093 × 148.419; `Bip01-L-UpperArm` and `-R-` 176.977 × 114.649 × 48.489; `Bip01-Spine` 116.121 × 108.181 × 52.012; `Bip01-Pelvis` 103.038 × 101.022 × 99.843; `Bone_Head` 153.168 × 69.931 × 108.490; the gun bones `Bone_LGun2` and `Bone_RGun2` 57.4 × 200.244 × 47.1, `Bone_LGun3` and `Bone_RGun3` 53.1 × 151.47 × 53.1; `Bip01-L-Thigh` and `-R-` 66.525 × 29.291 × 156.949; `Bone_HeadGunMount` 45.590 × 39.100 × 121.231. The rest (calves, horse links, feet, toes, braces, neck, clavicles, head guns, gun elbows) are at most 118.586 UU on any axis.
- 3 bodies are exact 30.300 UU cubes (`Bip01`, `Bip01-Spine2`, `Bip01-Neck`).
- The largest extent on any axis is 211.822 UU (forearm X), so `h` is at most 1.06 m whichever axis is horizontal.

## Bone transforms

Each `KBoxElem` carries a `TM` matrix (64 bytes). As in NX-04, the 16 floats do not read as a plain row-major 4 × 4 at the value offset; the rotation and translation layout of this licensee matrix is **not decoded** here, and the bone orientations in the mesh frame were not read. So "horizontal" means the box's own X and Y, the same rule NX-04 used for the Titan. For all three creatures the over-or-under 1.5 m result holds on every axis (§ Per-creature evidence), so the undecoded transforms do not change the NR-41d outcome. The box offsets from their bones do not enter `h`.

## Mesh bounds versus boxes

The render envelopes (mesh bounds, half-extents) are larger than the boxes: the largest horizontal half-extent is 284.2 UU (2.8 m) for the Carnosaur, 451.5 UU (4.5 m) for the Rhinolion and 293.8 UU (2.9 m) for the BattleWalker, each on mesh Y. **ORIGINAL CLIENT VERIFIED** for the numbers. The bounds include the tail, the guns and any reference-pose reach, so they are not a body width. This finding reports them; it does not choose between them and the box rule. NR-41d uses the box rule, as its spec says.

## Open questions

| Question | Evidence that would settle it | Class |
|---|---|---|
| How is the licensee `KBoxElem.TM` laid out, and which box axis is world-horizontal on each bone? | A decode of `FMatrix` serialisation in `SGW.exe`, or the bone reference pose from the mesh | UNRESOLVED (does not change `h` or the 1.5 m split) |
| Are the 30.3 UU cubes untuned default bodies? | The PhAT default box size for this engine build | UNRESOLVED, low priority |
| NR-41b U5: which pawn class the client spawns for these templates, and whether a component overrides the 34 UU cylinder | The client spawn path for an `SGWMob` BodySet | UNRESOLVED (optional in this packet; no dump on the way showed it) |
| Does the client use any of these boxes for melee reach? | The client melee or hit-test path | UNRESOLVED; the reach use is STRONGLY INFERRED from the NX-04/NX-32c rule only |
