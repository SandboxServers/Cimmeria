# Horden assets, the missing AnimSet and the options (NX-06)

> **Campaign**: [npc-combat-v1-1](../../analysis/npc-combat-v1-1/README.md), packet NX-06
> **Date**: 2026-11-28
> **Sources**: the owner's local client trees, read-only: the QA client `..\SGW\Stargate Worlds-QA\Working`, the second client copy `..\SGW\Client\game\Working` and the editor download `..\SGW\Editor-download\extracted`. Also the SGW UE3 source port `..\SGW\Src` and the three SGW_FINAL index bundles (overview export, complete RE review bundle, developer handoff), which the owner holds as a local download. No client file was copied into the repo.
> **Tools**: `tools/upk_parser.py` (`PackageReader`: names, imports, exports, tagged properties), a scratch RefSkeleton decoder built on it (FMeshBone layout from `..\SGW\Src`), SHA-256 over each copy, a whole-tree byte search of the QA tree (ASCII and UTF-16, inside the cooked `.pak` ZIPs too), and the CSV manifests inside the SGW_FINAL bundles.
> **Related**: [scavdog-combat-assets.md](scavdog-combat-assets.md) (the same survey for a creature that has animation), [ability-animation-links.md](ability-animation-links.md), [../../content/debug-area.md](../../content/debug-area.md) (the two Horden spawns).

## Summary

`MOB_Horden.upk` is a mesh and its textures, and nothing else. Its ten exports are one SkeletalMesh with a 54-bone skeleton, one BodySet, one BodyComponent, one material instance, four textures and two redirectors. There is no AnimSet, AnimTree, AnimSequence, PhysicsAsset or morph target. The name table does not even contain the property names (`BodyStances`, `AnimationSet`, `AnimationTreeName`, `PhysicsAsset`) that a BodySet uses to point at animation stored in another package. So the Horden does not just lack its own animation; it has no link to anyone else's. Its sounds, particles, sockets and Kismet arrays all have count 0. In the QA tree the bytes `horden` occur in no file except this package, not even in the global component list or the cooked paks.

All three local copies are the same file (530,673 B, SHA-256 `22C4CB6A…E24EE5D50`). The SGW_FINAL manifest records the package in five builds, from 58674 to QA4046. It first appears in 58674, and its size changes by no more than 73 B across them. That is far too small for an AnimSet, so no recorded build is likely to hold Horden animation. No other `MOB_*` skeleton shares the Horden's bone names, so no other creature's AnimSet can drive it.

Answers: **D-NX1**: no Horden animation can be recovered from any build the project or the SGW_FINAL indexes know of. **D-NX2**: there is no attack evidence in the client or the seeds. Both are classed in §8.

## Evidence classes

Every row carries one of the six classes from the campaign spec: ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA (`db/resources` seeds or the Python server), CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED and UNRESOLVED.

This packet's brief allows ORIGINAL CLIENT VERIFIED only with visual confirmation, and nobody looked at the Horden in game for this packet. Facts read byte for byte from the client packages are therefore classed **STRONGLY INFERRED** and tagged *(package read)*. They are as firm as the scavdog doc's ORIGINAL CLIENT VERIFIED rows in method; the tag records the missing visual check. NX-31's screenshots can promote the render rows.

## 1. Package inventory

`..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character\MOB_Horden.upk`: 530,673 B; Epic 486, licensee 8, engine 3004; uncompressed; header 4,525 B; 143 names, 10 imports, 10 exports.

| Export | Class | Object | Size (B) | Facts | Class |
|---|---|---|---|---|---|
| 0 | BodyComponent | `MOB_Horden00` | 437 | `BodySetList = [BS_MOB_Horden]`, `Priority = 0`, one `CompositeMeshes` entry (slot `Main`, mesh `MOB_Horden`); `CompositeMaterials`, `BodySockets`, `BodyParticles`, `BodySounds` and `KismetData` all have count 0 | STRONGLY INFERRED *(package read)* |
| 1 | BodySet | `BS_MOB_Horden` | 801 | Properties: `GroupName` (empty), `ParentMaterial = Tol-Horden00_MI`, `BodySlots` (slot `Main`), `TextureAtlases` (4 entries). No `BodyStances`, no `AnimationTreeName`, no physics reference | STRONGLY INFERRED *(package read)* |
| 2 | MaterialInstanceConstant | `Tol-Horden00_MI` | 532 | Parent import `Character_D-S-N-T_Tint`; texture parameter `D = Tol-Horden00_D` | STRONGLY INFERRED *(package read)* |
| 3, 4 | ObjectRedirector | `MOB_Horden_BC`, `MOB_Horden_BS` | 16 each | Old names for the component and the body set | STRONGLY INFERRED *(package read)* |
| 5 | SkeletalMesh | `MOB_Horden` | 172,809 | One `LODInfo` entry, one material, 54 bones (§3) | STRONGLY INFERRED *(package read)* |
| 6-9 | Texture2D | `Tol-Horden00_D`, `_N`, `_S`, `_TM` | 151,091 / 152,607 / 37,827 / 10,012 | Diffuse, normal, specular and tint mask | STRONGLY INFERRED *(package read)* |

The ten imports are six class objects (ObjectRedirector, BodyComponent, BodySet, MaterialInstanceConstant, SkeletalMesh, Texture2D), the parent material and its package, and the Core and Engine packages. Nothing is imported from an animation, physics, sound or Kismet class or package.

The name table (143 entries) has no `AnimSet`, `AnimSequence`, `AnimTree`, `AnimTreeTemplate`, `AnimationSet`, `AnimationTreeName`, `BodyStances`, `PhysicsAsset`, `MorphTarget` or `Notifies` entry. The names `BodyParticles`, `BodySounds`, `BodySockets` and `KismetData` are present only because the BodyComponent writes the empty arrays. **STRONGLY INFERRED** *(package read)*.

Each texture records its source art path, `C:\perforce\ProductionRoot\SGW\Art\characters\npc\MOBs\Horden\textures\Tol-Horden00_<D|N|S|TM>.tga`. The asset lived in CME's Perforce under `Art\characters\npc\MOBs\Horden`. The `Tol-` prefix is a texture naming prefix, not a world folder. **STRONGLY INFERRED** *(package read)*.

## 2. Cross-build search (F2 confirmed)

### Local trees

| Tree | MOB_Horden.upk | Other Horden files | Class |
|---|---|---|---|
| `..\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\Packages\Character\` | 530,673 B, SHA-256 `22C4CB6A68A231597E6FD7B7CDD438543355A168FE4AD1AEBA66F51E24EE5D50` | none by name. A byte search of the whole `Working` tree (8,049 files, ASCII and UTF-16, cooked `.pak` members included) finds `horden` only in this package | STRONGLY INFERRED *(package read)* |
| `..\SGW\Client\game\Working\SGWGame\CookedPC\Packages\Character\` | same size, same hash | none by name | STRONGLY INFERRED *(package read)* |
| `..\SGW\Editor-download\extracted\SGWGame\CookedPC\Packages\Character\` | same size, same hash | none by name | STRONGLY INFERRED *(package read)* |
| `..\SGW\map-backups\` | absent | none | STRONGLY INFERRED *(package read)* |
| `..\SGW\Src\` (UE3 source port) | absent; a search for `horden` finds nothing | Not original source. Its `README_SGW_PORT.md` calls it "UNBUILT, UNTESTED": an SGW package-version port onto a later UE3 tree, with version tables, a 486 loader and saver and SGW animation serializers. No binaries are present locally | STRONGLY INFERRED |

The global component list does not name the Horden either; the ScavDog, by contrast, is listed there ([scavdog-combat-assets.md §1](scavdog-combat-assets.md#1-package-inventory)). Template 72's `MOB_Horden.BS_MOB_Horden` reference exists only in the seed.

### Builds recorded in the SGW_FINAL indexes

The complete RE review bundle's `REPORTS/02_ALL_BUILD_FILE_MANIFEST.csv` lists files from 12 builds: full snapshots 43485, 55124, 57050, 58674, 60130, 62429, 63682 and QA4046, and partial recoveries 45032, 46694, 47977 and 49486. The bundles are indexes only (paths, sizes, hashes); the builds themselves sit on an off-machine archive that the manifest's `Root` column names and the project does not hold.

| Build | MOB_Horden.upk | Size (B) | SHA-256 prefix | Class |
|---|---|---|---|---|
| 43485, 55124, 57050 | absent (14 `MOB_` packages each) | — | — | STRONGLY INFERRED |
| 58674 | first appearance (15 `MOB_` packages from here on) | 530,673 | `6407d2bc` | STRONGLY INFERRED |
| 60130 | present | 530,746 (+73) | `26e4f0f4` | STRONGLY INFERRED |
| 62429 | present | 530,723 (+50) | `ae93cc6a` | STRONGLY INFERRED |
| 63682 | present | 530,673 | `e266bf65` | STRONGLY INFERRED |
| QA4046 | present; the hash matches the local copies | 530,673 | `22c4cb6a` | STRONGLY INFERRED |
| 45032, 46694, 47977, 49486 | absent from the partial recoveries | — | — | UNRESOLVED (a partial build's absence is unknown, not proof) |

What this shows:

- The Horden was added between builds 57050 and 58674. Build 43485 also holds uncooked `Content\Packages\Character\` source packages (the human `*_animation.upk` sets, `sgwanimtrees.upk` and every other `MOB_` package), and none is a Horden; the creature postdates that snapshot. **STRONGLY INFERRED.**
- Across the five builds that have it, the package changes by at most 73 B. The ScavDog's eight-sequence AnimSet makes its package 916,314 B, against 530,673 B here. An AnimSet, an AnimTree or even a stance entry pointing at an external set would add far more than 73 B, or names the package does not carry. No recorded build is likely to hold a Horden AnimSet. **STRONGLY INFERRED** (sizes and hashes only; no byte diff is possible without the builds).
- The manifest has no Horden file other than `MOB_Horden.upk` in any build: no `VFX-Horden`, no animation package, no audio bank. **STRONGLY INFERRED.**
- `REPORTS/13_MISSING_WORLD_ASSET_CANDIDATES.csv` and the developer handoff's `WORLDS/MISSING_UNRECOVERED/Tol/01_DIRECT_ASSET_CANDIDATES.csv` list the `Tol-Horden00` textures and material as candidates for the unrecovered world Tol. Their own grade is `CANDIDATE_NOT_PROVEN_DIRECT_LEXICAL_ASSOCIATION`: a guess from the `Tol-` prefix. The texture source path in §1 is `MOBs\Horden`, not a Tol folder. **UNRESOLVED.**

## 3. Skeleton

`MOB_Horden.MOB_Horden` (export 5) RefSkeleton: **54 bones, depth 8**. In this package FMeshBone records are 48 B (name, flags, orientation, position, child count, parent index; no bone colour). Mesh bounds give an extent of about 98 x 296 x 90 units, which is long in Y: the tail. **STRONGLY INFERRED** *(package read)*.

| # | Bone | Parent | Children | # | Bone | Parent | Children |
|---|---|---|---|---|---|---|---|
| 0 | `Origin` | — | 1 | 27 | `b_tailSpine_05` | 26 | 1 |
| 1 | `b_ROOT` | 0 | 7 | 28 | `b_tailSpine_6NUB` | 27 | 0 |
| 2 | `b_chest_01` | 1 | 1 | 29 | `b_tail1_01` | 15 | 1 |
| 3 | `b_chest_02` | 2 | 1 | 30 | `b_tail1_02` | 29 | 1 |
| 4 | `b_chest_04NUB` | 3 | 0 | 31 | `b_tail1_03NUB` | 30 | 0 |
| 5 | `b_R_Clavicle` | 1 | 1 | 32 | `Box11` | 15 | 2 |
| 6 | `b_R_arm1` | 5 | 1 | 33 | `Box32` | 32 | 1 |
| 7 | `b_R_arm2` | 6 | 1 | 34 | `b_L_2Squish` | 33 | 0 |
| 8 | `b_R_arm3` | 7 | 1 | 35 | `Box31` | 32 | 1 |
| 9 | `b_R_arm4NUB` | 8 | 0 | 36 | `b_R_2Squish` | 35 | 0 |
| 10 | `b_L_Clavicle` | 1 | 1 | 37 | `b_head` | 1 | 2 |
| 11 | `b_L_arm1` | 10 | 1 | 38 | `b_Mouth` | 37 | 2 |
| 12 | `b_L_arm2` | 11 | 1 | 39 | `b_MouthOver` | 38 | 0 |
| 13 | `b_L_arm3` | 12 | 1 | 40 | `b_MouthUnder` | 38 | 0 |
| 14 | `b_L_arm4NUB` | 13 | 0 | 41 | `Box25` | 37 | 5 |
| 15 | `b_tailSpine_01` | 1 | 3 | 42 | `b_Bubble_T` | 41 | 0 |
| 16 | `b_tailSpine_02` | 15 | 3 | 43 | `b_Bubble__R` | 41 | 0 |
| 17 | `b_tail2_01` | 16 | 1 | 44 | `b_Bubble_B` | 41 | 0 |
| 18 | `b_tail2_02` | 17 | 1 | 45 | `b_Bubble_L` | 41 | 0 |
| 19 | `b_tail2_03NUB` | 18 | 0 | 46 | `b_Bubble_U` | 41 | 0 |
| 20 | `Box02` | 16 | 2 | 47 | `Box09` | 1 | 2 |
| 21 | `Box35` | 20 | 1 | 48 | `Box29` | 47 | 1 |
| 22 | `b_L_3Squish` | 21 | 0 | 49 | `b_L_1Squish` | 48 | 0 |
| 23 | `Box34` | 20 | 1 | 50 | `Box30` | 47 | 1 |
| 24 | `b_R_3Squish` | 23 | 0 | 51 | `b_R_1Squish` | 50 | 0 |
| 25 | `b_tailSpine_03` | 16 | 1 | 52 | `notaBoneanymore` | 1 | 1 |
| 26 | `b_tailSpine_04` | 25 | 1 | 53 | `b_ChestyWiggle` | 52 | 0 |

The rig is custom, not a Biped: a chest chain, two four-segment arms with clavicles, a six-segment tail spine with two three-segment side tails, a head with an upper and lower mouth, a five-bone "bubble" ring, three left/right pairs of "Squish" bones on `Box*` helpers, and a wiggle bone under a helper named `notaBoneanymore`. The `Box*` names are 3ds Max helper objects exported as bones. The Squish, Bubble and Wiggle bones suggest the artist planned soft-body deformation (squashing sides, an inflating sac). That reading of intent is **STRONGLY INFERRED** from the names; no asset shows those bones moving.

### Comparison with every other MOB skeleton

Every `MOB_*.upk` in the QA `Packages\Character\` folder was decoded the same way (14 packages, 20 skeletal meshes). None has the Horden's hierarchy. The most any shares is three bone names:

| Package | Mesh(es) | Bones | Shared names | Class |
|---|---|---|---|---|
| `MOB_AncientDrone.upk` | `AncientDrone_Mesh` | 27 | `Origin`, `b_ROOT`, `b_head` | STRONGLY INFERRED *(package read)* |
| `MOB_AMBRat.upk` | `MOB_AMBRat` | 31 | `b_ROOT`, `b_head` | STRONGLY INFERRED *(package read)* |
| `MOB_AN_Android`, `MOB_BattleWalker`, `MOB_CA_DroneTank` (4 meshes), `MOB_Carnosaur`, `MOB_Goauld_Drone`, `MOB_Lenny` (2), `MOB_Rhinolion`, `MOB_ScavDog` (2), `MOB_StraegisBeacon`, `MOB_StraegisFighter`, `MOB_StraegisTitan`, `MOB_TwillaTree_Bottom` | — | 19-215 | `Origin` only | STRONGLY INFERRED *(package read)* |
| `MOB_TwillaTree.upk` | `MOB_TwillaTree_Top` | 95 | none | STRONGLY INFERRED *(package read)* |

UE3 maps an AnimSequence's tracks to bones by name, so a set authored for another skeleton would move at most `b_ROOT` and `b_head`. No existing creature AnimSet can be borrowed. **STRONGLY INFERRED.**

## 4. What the client renders with no AnimSet

With no `AnimationTreeName` on the BodySet, the component gets no AnimTree. In the UE3 source in `..\SGW\Src`, `USkeletalMeshComponent` creates `Animations` only `if( !Animations && AnimTreeTemplate )` (`Engine\Src\UnSkeletalComponent.cpp` lines 265 and 369). `UpdateSkelPose` (line 3389) blends only when `Animations && !bForceRefpose` (line 3552); otherwise it calls `UAnimNode::FillWithRefPose(LocalAtoms, RequiredBones, SkeletalMesh->RefSkeleton)` (lines 3622-3624). So the mesh draws in its **reference (bind) pose**: textured and lit, but frozen. It does not idle, walk, attack, flinch or die; the server can still move it, and it slides along the ground in that pose. **STRONGLY INFERRED**: the source is a later UE3 tree, not engine 3004, and the path in `SGW.exe` through SGW's body-set code is not traced. NX-07 (client creature animation path) can confirm it in Ghidra; NX-31's screenshots can confirm it visually.

With no PhysicsAsset there is no ragdoll either; on death the corpse stays in the reference pose. **STRONGLY INFERRED**, same basis.

## 5. Seed rows and spawns

| Item | Row | Facts | Class |
|---|---|---|---|
| Template 72 `Horden` | `db/resources/Entities/Seed/entity_templates.sql:120` | `class = mob`, level 1, faction 10, `body_set = MOB_Horden.BS_MOB_Horden`, `components = {MOB_Horden.MOB_Horden00}`, `event_set_id = 570` ("Players default event set", `Events/Seed/event_sets.sql:1323`, a generic set), tint values. No `name_id`, `ability_set_id`, `loot_table_id` or `weapon_item_id` | EARLIEST LEGACY DATA |
| Template 1558 `DebugArea Visual Lineup - Horden` | `db/resources/Entities/Seed/entity_templates_debug_area_lineup.sql:352` | Copy of 72 for the lineup: faction 1, no event set, `training_dummy = false`, `display_name = Horden #72 BS_MOB_Horden` | CURRENT CIMMERIA IMPLEMENTATION |
| Body set | `db/resources/Visuals/Seed/body_sets.sql:25` | `ref_skeletal_mesh = MOB_Horden`, `eye_height = 1.68` (an eye height, not a scale) | EARLIEST LEGACY DATA |
| Body component | `db/resources/Visuals/Seed/body_components.sql:2469`, `body_component_visuals.sql:1569` | `BS_MOB_Horden`, slot `Main`, mesh `MOB_Horden`, matching the package | EARLIEST LEGACY DATA |
| Skeletal mesh | `db/resources/Visuals/Seed/skeletal_meshes.sql:3887` | `socket_names = {}` (the package has none, so this is right), `bone_names = {}` (the package has 54; §3) | EARLIEST LEGACY DATA |

Every Horden spawn in `db/resources` (a search of every `INSERT` with `template_id` 72 or 1558):

| Spawn | World | Template | Position | Tag | Notes | Class |
|---|---|---|---|---|---|---|
| 13310 | 1300 (Debug Area) | 72 | (113.00, 23.06, -592.00) | `DebugArea_Gallery_72` | Not stationary, `respawn_secs = 20`, `aggression_override = 3`; `spawnlist_debug_area_npcs.sql:64` | CURRENT CIMMERIA IMPLEMENTATION |
| 14018 | 1300 (Debug Area) | 1558 | (366.00, 6.58, -909.00) | `DebugArea_VisualLineup_72` | Stationary, lineup set "Visual NPC Lineup - Creatures and machines"; `spawnlist_debug_area_lineup.sql:338` | CURRENT CIMMERIA IMPLEMENTATION |

Two spawns, both in world 1300 and both added by Cimmeria. No shipped world spawns a Horden, and no respawner, spawn set or patrol names one. Where the Horden was meant to live is **UNRESOLVED** (§2: the Tol association is an unproven guess).

> NM-D14 (2026-12-01, D-NM12) removed spawn 13310 (and the Z13 spawn 14321, added after this finding). The rows are in docs/analysis/npc-combat-master/worknotes/removed-spawns.md. Spawn 14018 (template 1558) stays.

## 6. Options

| Option | What it gives | Cost | Gates | Class |
|---|---|---|---|---|
| **(a) Static mesh only** (today) | A correctly textured Horden that never moves its bones: a statue that slides when it moves (§4). Server combat would play with no visible attack, hit or death | None; it is the current state | G1, recorded in the registry and on the debug-area row; D-NX2 hold fire keeps it from fighting invisibly | CURRENT CIMMERIA IMPLEMENTATION |
| **(b) Another build** | The original animation, if any existed | Cheap if a build turns up; impossible otherwise | §2 makes it unlikely in builds 58674-QA4046. Candidates: a build after QA4046, or a dev or press build not in the manifest; the off-machine archive behind the SGW_FINAL manifest (it holds the five builds, but by size they match ours); CME's Perforce (`ProductionRoot\SGW\Art\characters\npc\MOBs\Horden`), where the source `.max` scene and any animation work would have lived, held only by former CME staff. Owner question: does anyone hold a post-QA4046 build or the Perforce art? Never rehost what turns up | UNRESOLVED |
| **(c) Authored AnimSet, shipped as a client patch** | New idle, move, attack, hit and death sequences for the 54-bone rig, plus an AnimTree and a BodySet stance entry | High: an animator, a UE3 toolchain that writes engine-3004 / licensee-8 packages, and a patched `MOB_Horden.upk` (or a new package and a patched BodySet) distributed through the signed manifest | Owner decision (new content, client patch, D-NX1). Toolchain: the only lead is the `..\SGW\Src` port, which claims a 486 saver and SGW animation serializers but is "UNBUILT, UNTESTED", with its only build log on another machine. Every patch must be lab-loaded before it enters the manifest. Fidelity: any sequence is invented, so it is RECONSTRUCTED, never original | RECONSTRUCTED |
| **(d) Procedural animation** | Bone motion without authored sequences | — | Not available from this package. UE3's procedural tools (SkelControls such as LookAt or Lerp, morph targets, physics-driven bones or ragdoll) all need an AnimTree, a MorphTargetSet or a PhysicsAsset, and the package has none (§1). Adding one is a new authored asset, so (d) collapses into (c). The server cannot pose bones; it sends position, heading and state only | STRONGLY INFERRED |

## 7. Open questions

- Does `SGW.exe` take the reference-pose path for a BodySet with no AnimTree, or does SGW's body-set code fall back to some default tree? NX-07 (Ghidra), then NX-31 (screenshots).
- Does a build after QA4046, or any dev or press build outside the SGW_FINAL manifest, exist? Owner question (D-NX1).
- Where did CME mean to place the Horden? Nothing in the client or the seeds says.
- What was the +73 B change in build 60130 (and +50 B in 62429)? It needs a byte diff against those builds, which the project does not hold. By size it is a property or name tweak, not animation.

## 8. Answers for D-NX1 and D-NX2

| Decision | Question | Answer | Class |
|---|---|---|---|
| D-NX1 | Is any Horden animation recoverable? | **No, from anything the project holds or the SGW_FINAL indexes record.** The package has no AnimSet and no reference to an external one in any local tree (§1, §2), five recorded builds carry a package of the same size (§2), and no other skeleton matches (§3). The remaining routes are (b), a build or Perforce art nobody has offered, and (c), RECONSTRUCTED authoring behind a client patch | STRONGLY INFERRED |
| D-NX2 | Is there any attack evidence? | **None.** The package has no sequences, sockets, particles, sounds or Kismet; no other QA file names the Horden; template 72 has no ability set, and its event set is the generic default. Any attack would be RECONSTRUCTED (the 983 Bite alternative) and would play with no animation under option (a) | UNRESOLVED (absence; nothing to recover) |

## 9. Reproducing the searches

Run from any directory with the owner's local trees in place. Nothing here copies a client file.

- **Hashes (§2):** `Get-FileHash '<tree>\SGWGame\CookedPC\Packages\Character\MOB_Horden.upk'` for the three `<tree>` roots in the Sources line. Each returns 530,673 B and `22C4CB6A…E24EE5D50`.
- **Whole-tree byte search (§2):** walk every file under the QA `Working` folder (8,049 files, 8.4 GB). Search each file for the case-insensitive pattern `horden` in ASCII and in UTF-16LE (`h\x00o\x00r\x00d\x00e\x00n\x00`, with the NULs optional). For each file that is a valid ZIP (the cooked `.pak` files), search the filename and the unpacked content of every member. `Menfa_Dark-0002ffff.umap` and `Menfa_Light-0002ffff.umap` look like ZIPs but are not valid ones, so scan them as raw bytes. Result: one hit, `MOB_Horden.upk`.
- **Package contents (§1):** `tools/upk_parser.py`, `PackageReader(path).parse()`. It reports 143 names, 10 imports and 10 exports. No name contains `Anim`, `PhysicsAsset` or `Morph`. The skeleton table in §3 comes from the SkeletalMesh export's RefSkeleton, decoded with the layout in `.claude/agent-memory/game-archaeology-specialist/horden-assets-nx06.md`; the scratch decoder is not committed.
- **Builds (§2):** the manifest is `REPORTS/02_ALL_BUILD_FILE_MANIFEST.csv` in `SGW_FINAL_COMPLETE_RE_REVIEW_BUNDLE.zip` (SHA-256 `35a77982664541e9c61cee5314d827d326bc5fe44b29857543cebd490c768fcc`). Filter `Path` on `horden`, case-insensitive: 5 rows, builds 58674, 60130, 62429, 63682 and QA4046. Filter `Path` on `(^|\\)MOB_[^\\]*\.upk$` and group by `Build`: 14 packages up to 57050, 15 from 58674. The Tol candidate rows are in `REPORTS/13_MISSING_WORLD_ASSET_CANDIDATES.csv` in the same ZIP and in `WORLDS/MISSING_UNRECOVERED/Tol/01_DIRECT_ASSET_CANDIDATES.csv` in `SGW_FINAL_DEVELOPER_HANDOFF.zip` (SHA-256 `0317e0d4445f1c851bb60ee910fc8ea77b5661bfd589d315015dfcadc1cfb28a`). A case-insensitive search of all three ZIPs, including `SGW_FINAL_OVERVIEW_EXPORT.zip` (SHA-256 `a12060f202cb219921a6f9d9292fc67cc47e0025a2ffea58ed7a986b76b4b6b2`), finds `horden` only in those three files.
- **Spawns (§5):** search `db/resources` for `Horden`: it finds the template, body set, body component and mesh rows and the two spawns. There is no hit under `crates/`.

## 10. Client-side reconstruction requirements (NY-54i)

> **TEST ONLY / NOT TESTED LIVE.** This section is a requirements list for option (c), worked out from the findings above. No asset was built, nothing was lab-loaded and no client was read for this section. Campaign: [npc-combat-v1-2](../../analysis/npc-combat-v1-2/README.md), packet NY-54i.

**Everything a builder makes from this list is RECONSTRUCTED ("Reconstructed"), never original.** The client holds no Horden animation (§1, §8) (STRONGLY INFERRED / Original asset verified for the package reads), so every sequence, tree and stance row is new authoring. A patched package must say so in its manifest entry and its release notes. The Horden stays tracked as incomplete ("Known limitation") (UNRESOLVED / Known limitation) until such a patch ships and is lab-verified. Whether to commission the work at all is owner decision **D-NY19**; it does not block PR 2.

Each row carries the campaign class and, after the slash, Lomiada's label. The §1-§3 package reads are "Original asset verified". Rows that describe how the client would use a new asset borrow other creatures' paths, so they are at best "Strongly inferred".

### 10.1 Skeleton facts the builder needs

| Fact | Value | Source | Class / label |
|---|---|---|---|
| Rig | 54 bones, depth 8, one LOD, one material, slot `Main` | §1, §3 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Root | bone 0 `Origin`, bone 1 `b_ROOT` (7 children). Locomotion and root motion key off these | §3 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Limbs and extras | chest 2-4; right arm 5-9, left arm 10-14; tail spine 15-16 and 25-28; side tails 17-19 and 29-31; squish helpers (`Box*` with `b_*Squish`); head 37 with mouth 38-40; bubble ring 41-46; `b_ChestyWiggle` 53 under `notaBoneanymore` 52 | §3 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Bone record | FMeshBone 48 B; the decoder layout is in `.claude/agent-memory/game-archaeology-specialist/horden-assets-nx06.md` | §3, §9 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Size | bounds about 98 × 296 × 90 UU, long in Y (the tail). UE3 units are BigWorld metres × 100 | §3 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Sockets, physics | none: `BodySockets` count 0, no PhysicsAsset, no MorphTargetSet | §1 | STRONGLY INFERRED *(package read)* / Original asset verified |
| Shared rigs | none: no other `MOB_*` skeleton shares more than 3 bone names, so every sequence must be authored on this rig | §3 | STRONGLY INFERRED *(package read)* / Original asset verified |

The sequences must be authored on this exact bone list, in this order. A retarget from another creature would need a new rig, which means a new mesh and is out of scope.

### 10.2 Sequence names the server and the shared Kismet would call

The client plays a sequence by its full FName with no prefix logic (`FUN_00e96140`, `FUN_00e96200`; [creature-animation-path.md](creature-animation-path.md)). So the names below are the contract between the AnimSet and the callers.

| Sequence | Caller | Node | Needed? | Source | Class / label |
|---|---|---|---|---|---|
| `sIdle1`, `sWalkF`, `sRunF` | AnimTree `BlendBySpeed` (idle, walk, run) | the tree itself | yes | the creature trees wire these names (Titan export 30, [straegis-titan-animation-path.md](straegis-titan-animation-path.md) § 2) | ORIGINAL CLIENT VERIFIED for the names in other trees (Original asset verified) / STRONGLY INFERRED for the Horden (Strongly inferred) |
| attack, e.g. `sMAttack1` | `KIS-abilities_human.KIS-SA_Effect_Source` (#2609), NVP `sAnimOneShot` with `useAnims = 1` | `Playback` | yes | [scavdog-attack-binding.md](scavdog-attack-binding.md) (Switch `_0` #2115, PlayOneShot #1391/#1392) | ORIGINAL CLIENT VERIFIED for the graph (Original asset verified) / STRONGLY INFERRED for the Horden (Strongly inferred) |
| `sHit` (`sHitS` burst, `sHitC` crit optional) | the hit reaction, keyed from the **attacker's** weapon KD; `KD_MOBs` `MOB-Hit*` carry only `Recoil` | `Playback`, found through the `bSearchAnimTree` path | yes for `sHit` | [hit-reaction-pipeline.md](hit-reaction-pipeline.md) | ORIGINAL CLIENT VERIFIED for the names (Original asset verified) / STRONGLY INFERRED for the Horden (Strongly inferred) |
| `sDeath1`, `sDeath2` | `KIS-abilities_human.Death`; variant random (1 or 2) unless a `KD_MOBs.MOB-Death` hook (float 1.0) forces `sDeath1` | `Playback` | yes (one is enough with the hook) | [death-kismet-graph.md](death-kismet-graph.md) | ORIGINAL CLIENT VERIFIED for the graph (Original asset verified) / STRONGLY INFERRED for the Horden (Strongly inferred) |
| `sDeath1Pose`, `sDeath2Pose` | the same graph, NonWitness branch (a late joiner, STRONGLY INFERRED; what fires `NonWitness` is UNRESOLVED, [death-kismet-graph.md](death-kismet-graph.md) C9; a witness holds the last `sDeath1` frame by `Freeze` instead) | `Playback` | yes, single-frame | [death-kismet-graph.md](death-kismet-graph.md) | ORIGINAL CLIENT VERIFIED (Original asset verified) for the names / STRONGLY INFERRED (Strongly inferred) for who plays it and for the Horden |
| `cAnimOneShot`, `cHit`, `cDeath1`, `cDeath2`, `cDeath1Pose` | the same graphs, on a `cPlayback` node | `cPlayback` | no: with no `cPlayback` node these ops do nothing, as on the ScavDog | [scavdog-attack-binding.md](scavdog-attack-binding.md), [straegis-titan-animation-path.md](straegis-titan-animation-path.md) § 4 | STRONGLY INFERRED / Strongly inferred |

**The attack needs a server row as well as the asset.** Today the Horden's set 361 holds ability 983 Bite (`ability_sets_horden.sql`, D-NX2). Ability 983 points at event set 300 (`abilities.sql`, ability 983 row). Set 300 is sequence 346 (`KIS-SA_Melee_Source`, event 1001, no NVPs) plus sequence 2959 (`KIS-SA_Effect_Source`, event 1002, NVP `sfx1 = abil_hum/statecast/interupt` only). `Melee_Source` reads `Melee1`/`Melee2` from a weapon KD the Horden does not carry, and 2959 names no animation. So nothing in set 300 would ask the new AnimSet for a sequence. The Carnosaur (template 71) uses the same ability 983 and gets its animation from an `npc_ability_presentation` row (`(71, 983, 1610)`, sequence 3120 `sAnimOneShot = Attack1`, `useAnims = 1`; `creature_v2_events.sql`). The Horden would need the same shape: a row `(72, 983, <set>)` with a new event set and sequence in the creature block (1615-1619 and 3125-3129 are free as of this packet), naming the authored attack sequence. That row should land only with the client patch, or the server sends a name nobody can play. CURRENT CIMMERIA IMPLEMENTATION for the existing rows (seed read, Not tested) / RECONSTRUCTED for the new row (Reconstructed).

### 10.3 The AnimTree

Copy the ScavDog layout ([scavdog-attack-binding.md](scavdog-attack-binding.md), `MOB_ScavDog_AnimTree`):

| Node | ScavDog export | Role |
|---|---|---|
| AnimTree | #24 | the template the BodySet names |
| `AnimNodeBlendList` named `PlaybackChooser` | #9 | switches between locomotion and one-shots |
| `AnimNodeBlendBySpeed` | #8 (Child1) | `sIdle1` / `sWalkF` / `sRunF` by owner speed |
| `SGWAnim_SequenceListPlayer` named `Playback` | #171 (Child2) | the target of every `s` one-shot above |

Class: ORIGINAL CLIENT VERIFIED for the ScavDog tree (Original asset verified) / RECONSTRUCTED for a Horden tree (Reconstructed). Two cautions carry over from the Titan recipe ([straegis-titan-animation-path.md](straegis-titan-animation-path.md) § 4) and block cutting a patch from this table alone:

- NR-41b H1 ([pru-scavdog-attack-anims.md](pru-scavdog-attack-anims.md)) says this layout alone may play nothing, because the `Effect_Source` one-shot also drives `MaskChooser` and `MaskStyleChooser`. Which of those nodes a creature tree must carry is UNRESOLVED (NR-41b U1).
- The node a `SeqAct_PlayOneShot` picks is chosen in UnrealScript, not native code (`USeqAct_PlayOneShot` vfunc_0 `0x00dc8b80` is a stub; NX-07 U5). UNRESOLVED.

### 10.4 BodySet changes

`BS_MOB_Horden` (export 1) needs two new properties. Both names are absent from the package's name table (§1), so the patch must add names, which is the risky part (patch 011, `data/client-patches/README.md`: a name entry the client does not expect reads as `NAME_None` and ends the property list).

| Change | Value | Why | Class / label |
|---|---|---|---|
| `AnimationTreeName` | the path of the new tree, e.g. `MOB_Horden.MOB_Horden_AnimTree` | `FUN_00ec0710` loads the tree named by the FString at BodySet `+0x74/+0x78` and applies it only if the load succeeds; an empty name leaves the mesh with no tree (§4, the reference pose) | ORIGINAL CLIENT VERIFIED for the load; STRONGLY INFERRED that `+0x74` is `AnimationTreeName` (Titan U2) / Strongly inferred |
| `BodyStances` | one row with stance bytes `{0, 0, 0}` (Combat, MeleeDistance, Weapon; 0 matches anything) on the new AnimSet, copying the Fighter's row shape | `FUN_00e7b4c0` empties the mesh's AnimSets and adds only those whose stance row matches `pawn+0x3d0..0x3d2`; with no row the tree has nothing to play | ORIGINAL CLIENT VERIFIED / Strongly inferred |
| `KismetData` on `MOB_Horden00` (optional) | an import of `KD_MOBs.MOB-Death` | makes the death always `sDeath1`, so one death sequence is enough; BattleWalker imports the same object | ORIGINAL CLIENT VERIFIED for the BattleWalker import / Strongly inferred |

One wildcard stance row is enough because the Horden has no weapon and Cimmeria never sends `onMeleeRangeUpdate` (method 22), so only the Combat byte ever changes ([creature-animation-path.md](creature-animation-path.md)). STRONGLY INFERRED / Strongly inferred.

### 10.5 Optional extras

| Extra | Gives | Cost | Class / label |
|---|---|---|---|
| PhysicsAsset | a ragdoll death and a physics box | a new asset and a `Physics` reference on the BodySet; not needed if `sDeath1` plays | RECONSTRUCTED / Reconstructed |
| Sockets (e.g. on `b_Mouth` or `b_head`) | a place for `pfx1Socket` particles | new `BodySockets` entries; without them `pfx1Socket` falls back to `Origin` | RECONSTRUCTED / Reconstructed |
| An FMOD bank or event | sound for the bite | G2: there is no Horden audio, and `sfx1 = abil_hum/statecast/interupt` names no event (NY-06) | RECONSTRUCTED / Reconstructed; today UNRESOLVED / Known limitation |

### 10.6 Toolchain and distribution

- **Writer:** a tool that writes engine 3004 / Epic 486 / licensee 8 packages. The only lead is the `..\SGW\Src` port, which is "UNBUILT, UNTESTED" (§6 (c)). UNRESOLVED / Unresolved.
- **Shape:** either a patched `MOB_Horden.upk` (new AnimSet, AnimSequence and AnimTree exports, plus the BodySet edits) or a new package for the anims and a patched BodySet that names it. A patched package must keep the original name order and only add names (patch 011). RECONSTRUCTED / Reconstructed.
- **Distribution:** a signed client patch through the manifest (G3, D-NY9). Lab-load the patch on a spawned Horden before it enters the signed manifest, and remap any `after` links when the chain changes. Never rehost a client file; the patch carries only the authored delta. STRONGLY INFERRED / Not tested (no patch built or lab-loaded; G3 and D-NY9 are campaign rules).
- **Server side:** the `npc_ability_presentation` row in § 10.2 ships with or after the patch. No other server change is needed; the server cannot pose bones (§6 (d)). STRONGLY INFERRED / Not tested ("no other server change is needed" was not run against a client).

### 10.7 Open questions

| # | Question | Evidence that settles it | Class / label |
|---|---|---|---|
| H1 | Is BodySet `+0x74/+0x78` the `AnimationTreeName` property? (Titan U2) | A lab memory read of `+0x74` on the Fighter's BodySet object, expected to point at its tree path. Default-tree conflict: [turning-creatures.md § 2.15](../../analysis/npc-combat-master/registry/turning-creatures.md#215-templates-79-and-1570-straegis-titan-walker-multi-legged) | UNRESOLVED / Unresolved |
| H2 | Which mask nodes must a creature tree carry for the `Effect_Source` one-shot to play? (NR-41b U1) | A decompile or script read of the `PlayOneShot` node choice, or a lab load of a ScavDog-shaped tree with and without `MaskChooser`/`MaskStyleChooser` | UNRESOLVED / Unresolved |
| H3 | How does `SeqAct_PlayOneShot` pick its node? (NX-07 U5) | The UnrealScript body in `SGWGame.u` for the one-shot action | UNRESOLVED / Unresolved |
| H4 | Does server movement set the pawn's `Velocity`, so `BlendBySpeed` leaves idle? (NX-07 U6) | Closed for the filter path: `SGWAvatarFilter::Output` writes `Actor.Velocity` every frame, so `BlendBySpeed` sees the moving speed ([movement-rotation-integration.md § 1.1](../../analysis/npc-combat-master/re/movement-rotation-integration.md#11-velocity-comes-through-the-filter-output-and-input-original-client-verified); the `Input` side per [remote-yaw-filter.md Q2](../../analysis/npc-combat-master/re/remote-yaw-filter.md#q2-the-damping-the-clamp-and-the-per-frame-formula)). A lab watch of `Velocity` on a walking ScavDog would confirm it live | ORIGINAL CLIENT VERIFIED for `Output`, per Q2 for `Input` / Not tested live |
| H5 | Does the client accept added names in a patched `MOB_Horden.upk`? | A lab load of a names-only patch, then the full patch, checking the BodySet properties after load | UNRESOLVED / Unresolved |
| H6 | Is a toolchain that writes 3004 / licensee 8 packages available? | A successful build of the `..\SGW\Src` port and a round-trip of an existing package byte for byte | UNRESOLVED / Unresolved |

## Bounded multi-tree search (NM-D33)

> **Campaign**: [npc-combat-master](../../analysis/npc-combat-master/README.md), packet NM-D33 (`work-packets-ad4b.md`). **Date**: 2026-12-01. **Question** (Her § 17): before D-NM12's spawn removal (NM-D14), does any tree hold the Horden's package, AnimSet, AnimTree, sounds or effects? The disposition is measured against the missing set; the package NM-D04 audited is the baseline. Read-only. No client file was copied or written. The only bytes read were the SHA-256 of the three package copies and the central directories (entry names, no extraction) of the cooked `.pak` archives.

### Terms

| Term | Matches | Why |
|---|---|---|
| T1 `Horden` | any file name containing `orden` | An AnimSet, AnimTree, sound bank or effect package would carry the creature's name. T1 covers those kinds |
| T2 `MOB_Horden` | the package file, or a `.pak` entry | The package, §1 |
| T3 `BS_MOB_Horden` | the body set | An export inside `MOB_Horden.upk` (§1 export 1), not a file. Found where the package is found |
| T4 `Tol-Horden00` | the material and the four textures | Exports 2 and 6-9 of the package (§1). Found where the package is found |

### Method (the recipe NM-C15b reuses)

1. **File names:** `Glob` `**/*orden*` under each tree's `SGWGame` root. NTFS matches case-insensitively.
2. **Archive names:** for each `*.pak` under the same root, list the ZIP central directory and match `orden` against each entry name. Nothing is extracted.
3. **Hits:** record the size and the SHA-256 of each file found. Do not record bytes.
4. **Identity across trees:** equal SHA-256 means equal export names, so T3 and T4 carry over to every copy with the same hash.
5. **Git:** `git log --all --diff-filter=D --name-only` filtered on `horden`, for removed repo files. `git log --all --no-ext-diff --no-textconv -S '<term>' --oneline` for commits that add or remove each term, with the real term in place of `<term>`. Without the two flags, an external diff driver aborts the walk and the list comes back short. Counts were taken on 2026-12-01 and grow as branches land.
6. **Other folders:** the same name glob on `..\SGW\map-backups` and `..\SGW\Src`, the two non-install folders the project knows, plus the central directory of any `.pak` under them.

### Results

| Tree | Term | Path or command | Result | Size (B) and SHA-256 | Class | C15 status |
|---|---|---|---|---|---|---|
| QA `..\SGW\Stargate Worlds-QA\Working\SGWGame` | T1 | `Glob **/*orden*` | 1 file: `CookedPC\Packages\Character\MOB_Horden.upk` | 530,673; `22C4CB6A…E24EE5D50` | STRONGLY INFERRED *(name search)* | confirmed original asset |
| QA | T2 | same file | found | same | STRONGLY INFERRED *(name search)* | confirmed original asset |
| QA | T3 | export table of the package | found: export 1 | same file | STRONGLY INFERRED *(package read, §1)* | confirmed original asset |
| QA | T4 | export table of the package | found: export 2 and 6-9 | same file | STRONGLY INFERRED *(package read, §1)* | confirmed original asset |
| QA | T1, paks | central directories of 24 `.pak` archives | 0 entries | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Launcher `..\SGW\Client\game\Working\SGWGame` | T1 | `Glob **/*orden*` | 1 file, same path | 530,673; same hash | STRONGLY INFERRED *(name search)* | original asset in another distribution (launcher install) |
| Launcher | T2 | same file | found | same | STRONGLY INFERRED *(name search)* | original asset in another distribution (launcher install) |
| Launcher | T3 | export table (hash equal to QA) | found | same | STRONGLY INFERRED *(hash)* | original asset in another distribution (launcher install) |
| Launcher | T4 | export table (hash equal to QA) | found | same | STRONGLY INFERRED *(hash)* | original asset in another distribution (launcher install) |
| Launcher | T1, paks | central directories of 24 `.pak` archives | 0 entries | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Editor-download `..\SGW\Editor-download\extracted\SGWGame` | T1 | `Glob **/*orden*` | 1 file, same path | 530,673; same hash | STRONGLY INFERRED *(name search)* | original asset in another distribution (Editor download) |
| Editor-download | T2 | same file | found | same | STRONGLY INFERRED *(name search)* | original asset in another distribution (Editor download) |
| Editor-download | T3 | export table (hash equal to QA) | found | same | STRONGLY INFERRED *(hash)* | original asset in another distribution (Editor download) |
| Editor-download | T4 | export table (hash equal to QA) | found | same | STRONGLY INFERRED *(hash)* | original asset in another distribution (Editor download) |
| Editor-download | T1, paks | no `.pak` file under the root | 0 archives | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| git `git log --all` | T1 | `--diff-filter=D` on paths, filter `horden` | 0 removed files. The 5 repo files that name the Horden still exist (`horden-assets-nx06.md`, `horden.rs`, `ability_sets_horden.sql`, `nm-d04-horden-audit.md`, this file) | - | STRONGLY INFERRED *(git)* | not found by the searches performed |
| git | T2 | `git log --all --no-ext-diff --no-textconv -S 'MOB_Horden' --oneline` | at least 45 commits add or remove the string (the count grows as branches land); no removed file | - | STRONGLY INFERRED *(git)* | not found by the searches performed |
| git | T3 | `git log --all --no-ext-diff --no-textconv -S 'BS_MOB_Horden' --oneline` | at least 34 commits (grows as branches land); no removed file | - | STRONGLY INFERRED *(git)* | not found by the searches performed |
| git | T4 | `git log --all --no-ext-diff --no-textconv -S 'Tol-Horden00' --oneline` | at least 5 commits (grows as branches land), all docs; no removed file | - | STRONGLY INFERRED *(git)* | not found by the searches performed |
| map-backups `..\SGW\map-backups` | T1 | `Glob **/*orden*` | 0 names | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| map-backups | T2 | same glob (`*orden*` also matches `MOB_Horden`) | 0 names | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| map-backups | T3 | same glob | 0 names (the T1 glob covers the package name; export names are not file names, so none can be found without the package) | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| map-backups | T4 | same glob | 0 names (the T1 glob covers the package name; export names are not file names, so none can be found without the package) | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| map-backups | T1, paks | central directory of 1 `.pak` archive | 0 entries (1 entry in total) | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Src `..\SGW\Src` | T1 | `Glob **/*orden*` | 0 names | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Src | T2 | same glob (`*orden*` also matches `MOB_Horden`) | 0 names | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Src | T3 | same glob | 0 names (the T1 glob covers the package name; export names are not file names, so none can be found without the package) | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Src | T4 | same glob | 0 names (the T1 glob covers the package name; export names are not file names, so none can be found without the package) | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |
| Src | T1, paks | no `.pak` file under the root | 0 archives | - | STRONGLY INFERRED *(name search)* | not found by the searches performed |

SGW_FINAL manifests are not a tree. Their Horden rows are in §2 and are unchanged by this search. They list the same five builds and no other Horden file.

### Disposition

**Not found** for the missing set. The disposition is measured against the Horden's missing set: AnimSet, AnimTree, sounds and effects. The package `MOB_Horden.upk` (a SkeletalMesh with 54 bones, the body set `BS_MOB_Horden`, one material and four textures) is the baseline NM-D04 already audited (§1). This search found it again, byte-identical in the QA, launcher and Editor-download trees, and it is not a new find. The searches did not find any AnimSet, AnimTree, sound or effect, by name, in any of the three client trees, their paks, map-backups, Src or the repo history. A byte-level search covered the QA tree only (§2). C15 status for the missing set: not found by the searches performed; not confirmed missing. Evidence class: **STRONGLY INFERRED** (name searches, hashes and the package read; no visual check).

Consequence: D-NM41 is asked "only if NM-D33 finds the missing set" ([README.md](../../analysis/npc-combat-master/README.md), decision ledger). Its default is "D-NM12 stands unless NM-D33 finds the missing animation set" ([addendum-4-disposition.md § 6](../../analysis/npc-combat-master/addendum-4-disposition.md#6-new-owner-decisions-blockeddecision-asked-by-the-orchestrator-at-each-gate)). The missing set was not found, so D-NM41 is not triggered: D-NM12 stands and NM-D14 may proceed. A later find of an animation, sound or effect package that names or references the Horden reopens D-NM41. Reconstruction stays RECONSTRUCTED, as §10 says.

### Recipe notes

- The recipe is name-based. It cannot find an asset whose file name lacks `orden`, such as an animation package named for another creature that references the Horden inside its content. That case needs the byte search of §2 and §9.
- The pak check reads names only. A match in pak content (not name) would need the byte search of §2 and §9.
- Repeat the recipe for NM-C15b with the same terms and the other creature's name in place of `orden`.
