# NM-K18a: real client copies round-trip through the patcher (unpatched baseline)

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

Offline only. No lab, no SGW.exe, no write under the client install. Copies live in the scratch folder; tools see only `stock\` and `out\`.

## Setup

| Item | Value |
|---|---|
| Worktree HEAD | 5c6af71c96d408e3319a45c07a373af54d98849b (base origin/main, which contains PR #2114 as d033bc49a) |
| Branch | npc-combat-master/k18a-pristine-copies (`kv-integration` does not exist; no fast-forward step) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok |
| upk_patch.exe sha256 | 4ead26f7acb1149613ec67101d6412bdf8eefea3b2e18c2766ccea2b381cf9ed |
| upk_info.exe sha256 | f90493e4869c4211f1885a4d2d83f8c271b72dd069d04c516ec8441b63dd905a |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18a |

Stock hashes before the runs (match KV-1):

| File | Bytes | sha256 |
|---|---|---|
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |

Stock hashes after the runs (`$s\stock\*`):

| File | Bytes | sha256 |
|---|---|---|
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |

Originals after the runs (read-only hash, unchanged):

| File | Bytes | sha256 |
|---|---|---|
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |

## Results

Paths are shown as `stock\` and `out\` (the scratch folder). Exit codes are `$LASTEXITCODE`. Every verify run printed 7 `ok` lines.

| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| a-twilla-info | - | twilla | `upk_info stock\MOB_TwillaTree.upk --classes`; `--exports 100000` | 0; 0 | n/a | n/a | 199 exports, 32 imports, 20 classes | verified on copies (export read) |
| a-twilla-self | U14 | twilla | `upk_patch verify stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk` | 0 | 7 ok | n/a | 199 untouched exports byte-identical | verified on copies (self) |
| a-twilla-rt | U1 | twilla | `upk_patch roundtrip stock\MOB_TwillaTree.upk out\a-twilla-rt.upk` | 0 | n/a | n/a | wrote 2727428 bytes, uncompressed | write ok; verdict on a-twilla-rt-verify |
| a-twilla-rt-verify | U1, U14 | twilla | `upk_patch verify stock\MOB_TwillaTree.upk out\a-twilla-rt.upk` | 0 | 7 ok | see a-twilla-audit | 199 original exports byte-identical; 0 intentionally changed | verified on copies |
| a-twilla-audit | U17 | twilla | `upk_patch audit-names stock\MOB_TwillaTree.upk --strict`; `audit-names out\a-twilla-rt.upk --strict` | 0; 0 | n/a | 0 unloadable; 199 audited, 0 not audited, both | output equals stock | verified on copies (baseline 0 findings) |
| a-rat-info | - | rat | `upk_info stock\MOB_AMBRat.upk --classes`; `--exports 100000` | 0; 0 | n/a | n/a | 32 exports, 27 imports, 20 classes | verified on copies (export read) |
| a-rat-self | U14 | rat | `upk_patch verify stock\MOB_AMBRat.upk stock\MOB_AMBRat.upk` | 0 | 7 ok | n/a | 32 untouched exports byte-identical | verified on copies (self) |
| a-rat-rt | U1 | rat | `upk_patch roundtrip stock\MOB_AMBRat.upk out\a-rat-rt.upk` | 0 | n/a | n/a | wrote 288357 bytes, uncompressed | write ok; verdict on a-rat-rt-verify |
| a-rat-rt-verify | U1, U14 | rat | `upk_patch verify stock\MOB_AMBRat.upk out\a-rat-rt.upk` | 0 | 7 ok | see a-rat-audit | 32 original exports byte-identical; 0 intentionally changed | verified on copies |
| a-rat-audit | U17 | rat | `upk_patch audit-names stock\MOB_AMBRat.upk --strict`; `audit-names out\a-rat-rt.upk --strict` | 0; 0 | n/a | 0 unloadable; 32 audited, 0 not audited, both | output equals stock | verified on copies (baseline 0 findings) |
| a-cell-info | - | cell | `upk_info stock\Castle_CellBlock-fffffffd.umap --classes`; `--exports 100000` | 0; 0 | n/a | n/a | 434 exports, 128 imports, 29 classes | verified on copies (export read) |
| a-cell-self | U14 | cell | `upk_patch verify stock\Castle_CellBlock-fffffffd.umap stock\Castle_CellBlock-fffffffd.umap` | 0 | 7 ok | n/a | 434 untouched exports byte-identical | verified on copies (self) |
| a-cell-rt | U1 | cell | `upk_patch roundtrip stock\Castle_CellBlock-fffffffd.umap out\a-cell-rt.umap` | 0 | n/a | n/a | wrote 1515469 bytes, uncompressed | write ok; verdict on a-cell-rt-verify |
| a-cell-rt-verify | U1, U14 | cell | `upk_patch verify stock\Castle_CellBlock-fffffffd.umap out\a-cell-rt.umap` | 0 | 7 ok | see a-cell-audit | 434 original exports byte-identical; 137 actors parsed (input 137) | verified on copies |
| a-cell-audit | U17 | cell | `upk_patch audit-names stock\Castle_CellBlock-fffffffd.umap --strict`; `audit-names out\a-cell-rt.umap --strict` | 0; 0 | n/a | 0 unloadable; 355 audited, 0 not audited, both | output equals stock | verified on copies (baseline 0 findings) |

Summary of rows: U1 verified on copies for twilla, rat and cell. U14 (self and round-trip) verified on copies for all three. U17 baseline: 0 findings per key.

## Class counts (top 10 by count, from `upk_info --classes`)

- twilla (199 exports, 32 imports): RB_BodySetup 35, RB_BodyInstance 35, RB_ConstraintSetup 33, RB_ConstraintInstance 33, AnimationCompressionAlgorithm_RemoveTrivialKeys 16, AnimSequence 16, AnimNodeBlendList 4, SkeletalMeshSocket 4, Texture2D 3, AnimTree 2.
- rat (32 exports, 27 imports): AnimationCompressionAlgorithm_RemoveTrivialKeys 5, AnimSequence 5, AnimNodeSequence 3, Texture2D 3, then ties at 1 in log order: AnimNodeBlendList, RB_BodyInstance, BodySet, ObjectRedirector, SkeletalMesh, BodyComponent.
- cell (434 exports, 128 imports): StaticMeshActor 65, StaticMeshComponent 65, ModelComponent 30, TerrainComponent 25, Terrain 25, SeqVar_Bool 21, Model 19, Polys 19, Brush 18, BrushComponent 18.

## Index card

### twilla: KV-7 lines (`upk_info --exports 100000`, verbatim; 0-based index [1-based ref])

```
[ 38] (ref    39) AnimSet                        MOB_TwillaTree_Animset_Bottom (400b @ 0x000C5969) archetype=0 outer=0
[ 39] (ref    40) AnimSet                        MOB_TwillaTree_Animset_Top (920b @ 0x000C5AF9) archetype=0 outer=0
[ 42] (ref    43) BodyComponent                  BC_MOB_TwillaTreeBottom (881b @ 0x000C637A) archetype=0 outer=0
[ 43] (ref    44) BodyComponent                  BC_MOB_TwillaTreeTop (1208b @ 0x000C66EB) archetype=0 outer=0
[ 44] (ref    45) BodySet                        BS_MOB_TwillaTree (1861b @ 0x000C6BA3) archetype=0 outer=0
[ 48] (ref    49) PhysicsAsset                   MOB_TwillaTree_Bottom_Physics (344b @ 0x000C75AC) archetype=0 outer=0
[ 49] (ref    50) PhysicsAsset                   MOB_TwillaTree_Top_Physics (176b @ 0x000C7704) archetype=0 outer=0
[190] (ref   191) SkeletalMesh                   MOB_TwillaTree_Bottom (99855b @ 0x000CCD60) archetype=0 outer=0
[191] (ref   192) SkeletalMesh                   MOB_TwillaTree_Top (87770b @ 0x000E536F) archetype=0 outer=0
[192] (ref   193) SkeletalMeshSocket             MOB_TwillaTree_Bottom.SkeletalMeshSocket (148b @ 0x000FAA49) archetype=0 outer=191
[193] (ref   194) SkeletalMeshSocket             MOB_TwillaTree_Bottom.SkeletalMeshSocket (120b @ 0x000FAADD) archetype=0 outer=191
[194] (ref   195) SkeletalMeshSocket             MOB_TwillaTree_Bottom.SkeletalMeshSocket (76b @ 0x000FAB55) archetype=0 outer=191
[195] (ref   196) SkeletalMeshSocket             MOB_TwillaTree_Top.SkeletalMeshSocket (76b @ 0x000FABA1) archetype=0 outer=192
```

Socket names from `upk_info --properties` (SocketName): 192 TopSocket, 193 Aim, 194 Loot, 195 Aim.

BodySet 44 properties checked: RefSkelMesh = MOB_TwillaTree_Bottom (191); AimSocket = Name("Aim"); AnimationTreeName = Str("MOB_TwillaTree.MOB_TwillaTree_Animtree_Bottom"). CachedNodeNames and BodyStances were not decoded (raw arrays), so [PlaybackChooser, Playback] and the one-element BodyStances are not verified.

AnimTree exports (twilla, 2): `[ 40] (ref 41) AnimTree MOB_TwillaTree_Animtree_Bottom (626b @ 0x000C5E91)`; `[ 41] (ref 42) AnimTree MOB_TwillaTree_Animtree_Top (631b @ 0x000C6103)`.

AnimNode and SGWAnim counts (twilla): AnimNodeBlendList 4, AnimNodeSequence 2, SGWAnim_SequenceListPlayer 2 (8 in total).

### rat

Export count 32. AnimTree export: `[17] (ref 18) AnimTree MOB_AMBRat_AnimTree (567b @ 0x0002B80F) archetype=0 outer=0`. AnimNode and SGWAnim exports: AnimNodeBlendBySpeed 1, AnimNodeBlendList 1, AnimNodeRandom 1, AnimNodeSequence 3, SGWAnim_SequenceListPlayer 1.

### cell

Export count 434.

`[ 59] (ref 60) Level TheWorld.PersistentLevel (99735b @ 0x0000F257) archetype=0 outer=433`

First three StaticMeshActor exports:
- `[245] (ref 246) StaticMeshActor TheWorld.PersistentLevel.StaticMeshActor (244b @ 0x000DFD39) archetype=0 outer=60`
- `[246] (ref 247) StaticMeshActor TheWorld.PersistentLevel.StaticMeshActor (244b @ 0x000DFE2D) archetype=0 outer=60`
- `[247] (ref 248) StaticMeshActor TheWorld.PersistentLevel.StaticMeshActor (244b @ 0x000DFF21) archetype=0 outer=60`

Sequence exports: 9, refs 209 to 217 (indexes 208 to 216). Ref 209 is `TheWorld.PersistentLevel.Main_Sequence`, ref 210 is `Main_Sequence.Prefabs`, refs 211 to 217 are `Main_Sequence.Prefabs.EM-Toilet00_Pf0_Seq` (7 entries).

## Index mismatches

- KV-7 (twilla): none. All 13 refs match in class and ref. The four socket entries are SkeletalMeshSocket exports whose names come from SocketName, as shown above.
- KV-1 (cell, not a KV-7 line): the `--classes` count for Brush is 18, not 16 as KV-1 states. PointLight 14, PrefabInstance 7, StaticMeshActor 65, Terrain 25, Trigger 7 and WorldInfo 1 match. Finding only; no run is affected.
- KV-1 (twilla and rat): class counts were not compared with the KV-1 table beyond the cell figures.

## JSON and failures

No JSON inputs were used. Failures: none. Not run: none.