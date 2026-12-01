# NM-K18b: scalar, name and string writes on a real Twilla copy

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

Offline only. No lab, no SGW.exe, no write under the client install. Copies live in the scratch folder; tools see only `stock\` and `out\`. Every run starts from `stock\MOB_TwillaTree.upk`. Refs are 1-based (the JSON `export` value); readbacks use the 0-based index (`upk_info --properties <ref-1>`), as in the K18a index card.

## Summary

U2 verified on copies (twilla; Name, Object, Int, Float, Bool, Byte (NM-K18-FU2 rerun); verify 7/7; audit-names --strict = stock); U3 verified (NameArray; CopyFrom verified on the fallback source ref 193, the primary source gave an unchanged value); U4 verified; U16 check 4 holds on a tail-less export (#44, runs b-object, b-namearray, b-str).

## Setup

| Item | Value |
|---|---|
| Worktree HEAD | 293f6e51a90a63c20332cd9fae53d3fe668434d4 (merge of `npc-combat-master/kv2-integration` cb86a3ff2 into `npc-combat-master/k18b-writes`, base origin/main 5c6af71c9) |
| Branch | npc-combat-master/k18b-writes (merge step: `git merge --no-ff npc-combat-master/kv2-integration`, per the brief; `kv-integration` is stale and `--ff-only` cannot apply) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok |
| upk_patch.exe sha256 | af205d8ace2398c7c14540d4098f11ec779c8f5c0008e368b0f39a985a17cf67 |
| upk_info.exe sha256 | 3b4e18efdbd82d796742ef054f69e0cfc1ebf5a3956f3a204d35fdc6174b1cdb |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18b |

Stock hashes before the runs (match KV-1):

| File | Bytes | sha256 |
|---|---|---|
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |

Stock hashes after the runs (`$s\stock\*`): identical to the table above.

Originals after the runs (read-only hash, unchanged):

| File | Bytes | sha256 |
|---|---|---|
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |

Numeric and string targets (from `upk_info --properties` on the AnimNode and SGWAnim exports 16-21, 188, 189 and on #44, #48, #49; dump in `$s\log\numeric-targets.txt`): the first top-level Float is `NodeTotalWeight` on ref 17 (1.0); the first top-level Int is `DrawWidth` on ref 17 (132); the first top-level Bool is `bPlaying` on ref 21 (true). The dump has no top-level Byte line. Stock values read for the string and name runs: #44 `AnimationTreeName` = `MOB_TwillaTree.MOB_TwillaTree_Animtree_Bottom`; stock #193 and #194 `BoneName` = `Origin`; stock #192 `BoneName` = `SOCKET`.

## Results

Paths are shown as `stock\` and `out\`. `set-properties` runs the same seven checks itself; the explicit `verify` run is the KV-4 check 2. Exit codes are `$LASTEXITCODE`. Every verify run printed 7 `ok` lines (checks 1-7).

| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| b-name | U2 Name | twilla | `upk_patch set-properties stock\MOB_TwillaTree.upk out\b-name.upk --edits json\b-name.json`; `verify ... --touched 195` | 0; 0 | 7 ok | same as stock baseline (0 unloadable; 199 audited) | `upk_info out\b-name.upk --properties 194`: BoneName reads `SOCKET` | verified on copies |
| b-object | U2 Object | twilla | `set-properties ... b-object.upk --edits json\b-object.json`; `verify ... --touched 45` | 0; 0 | 7 ok | same as stock baseline | `--properties 44`: RefSkelMesh names ref 192 (`MOB_TwillaTree_Top`) | verified on copies |
| b-int | U2 Int | twilla | `set-properties ... b-int.upk`; `verify ... --touched 17` | 0; 0 | 7 ok | same as stock baseline | `--properties 16`: DrawWidth = Int(133) (was 132) | verified on copies |
| b-float | U2 Float | twilla | `set-properties ... b-float.upk`; `verify ... --touched 17` | 0; 0 | 7 ok | same as stock baseline | `--properties 16`: NodeTotalWeight = Float(2.5) (was 1.0) | verified on copies |
| b-bool | U2 Bool | twilla | `set-properties ... b-bool.upk`; `verify ... --touched 21` | 0; 0 | 7 ok | same as stock baseline | `--properties 20`: bPlaying = Bool(false) (was true) | verified on copies |
| b-byte (NM-K18-FU2 rerun) | U2 Byte | twilla | `upk_patch set-properties stock\MOB_TwillaTree.upk out\b-byte.upk --edits json\b-byte.json`; `verify ... --touched 23` | 0; 0 | 7 ok (198 original exports byte-identical, 1 intentionally changed) | same as stock baseline (0 unloadable; 199 audited, 0 not audited) | `upk_info out\b-byte.upk --properties 22`: top-level `RotationCompressionFormat` on export index 22 (ref 23) is a single-element Byte and reads the written value, which differs from stock; property and tag size (1) unchanged. The stock value is not printed here. | verified on copies |
| b-namearray | U3 NameArray | twilla | `set-properties ... b-namearray.upk`; `verify ... --touched 45` | 0; 0 | 7 ok | same as stock baseline | `--properties 44`: CachedNodeNames holds the two names in the reverse of the stock order (raw name indices, not copied here) | verified on copies |
| b-copyfrom | U3 CopyFrom | twilla | `set-properties ... b-copyfrom.upk` (source export 195); `verify ... --touched 194` | 0; 0 | 7 ok | same as stock baseline | `--properties 193`: BoneName = Name("Origin"), equal to the stock value | value unchanged, write path only (primary source; see fallback) |
| b-copyfrom-fb | U3 CopyFrom (fallback) | twilla | `set-properties ... b-copyfrom-fb.upk` (source export 193); `verify ... --touched 194` | 0; 0 | 7 ok | same as stock baseline | `--properties 193`: BoneName = Name("SOCKET"), differs from stock `Origin` | verified on copies |
| b-str | U4 Str | twilla | `set-properties ... b-str.upk`; `verify ... --touched 45` | 0; 0 | 7 ok | same as stock baseline | `--properties 44`: AnimationTreeName = Str("MOB_TwillaTree.MOB_TwillaTree_Animtree_Bottom_K18") | verified on copies |

Fallback used: b-copyfrom's primary source (ref 195, #194) has the same `BoneName` as the stock #193, so the primary run changed nothing. As the packet allows, one fallback run used source ref 193 (#192 TopSocket); its readback differs from stock, so the row is verified on the fallback.

U16 (check 4 on a tail-less export): #44 has no native tail. Check 4 printed `ok, 1 touched or new exports reparse with their stock tails` in b-object, b-namearray and b-str (the touched export is #44, ref 45). Check 4 also printed ok in the other runs, whose touched exports are #16, #20, #193 and #194. They also have 0-byte tails (`upk_info --tail`), so all nine runs exercise check 4 on a tail-less export only; no run here covers a non-empty tail (NM-K18c does).

Audit baseline: `audit-names stock\MOB_TwillaTree.upk --strict` gave `0 unloadable property name(s); 199 client-loaded export(s) audited, 0 not audited`, the same as the NM-K18a baseline. Each out file gave the same output.

## JSON and failures

Edits JSON (verbatim; written to `$s\json\<run-id>.json`):

```json
b-name:        [{"export":195,"name":"BoneName","array_index":0,"value":{"Name":"SOCKET"}}]
b-object:      [{"export":45,"name":"RefSkelMesh","array_index":0,"value":{"Object":192}}]
b-int:         [{"export":17,"name":"DrawWidth","array_index":0,"value":{"Int":133}}]
b-float:       [{"export":17,"name":"NodeTotalWeight","array_index":0,"value":{"Float":2.5}}]
b-bool:        [{"export":21,"name":"bPlaying","array_index":0,"value":{"Bool":false}}]
b-byte:        [{"export":23,"name":"RotationCompressionFormat","array_index":0,"value":{"Byte":{"enum_name":"AnimationCompressionFormat","value":"0"}}}]
b-namearray:   [{"export":45,"name":"CachedNodeNames","array_index":0,"value":{"NameArray":["Playback","PlaybackChooser"]}}]
b-copyfrom:    [{"export":194,"name":"BoneName","array_index":0,"value":{"CopyFrom":{"export":195}}}]
b-copyfrom-fb: [{"export":194,"name":"BoneName","array_index":0,"value":{"CopyFrom":{"export":193}}}]
b-str:         [{"export":45,"name":"AnimationTreeName","array_index":0,"value":{"Str":"MOB_TwillaTree.MOB_TwillaTree_Animtree_Bottom_K18"}}]
```

Failures: none. b-byte was first not run (the original spec wanted a readable enum name) and was rerun as NM-K18-FU2 on a fresh stock copy (size 2704312, sha256 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead, matches the table above). Tools for the rerun: upk_patch sha256 0bd71e01a2f226beec6a4b525d619a924c2e6e343b3d3c33540865e18cc54e2d, upk_info sha256 72d6f7af4062007c1047663aecbc0caadd5baa280fcc4efdb5e94977bb92d7ec.

Findings: The K18b spec's "enum name readable" precondition was an architect spec error: Epic 486 byte tags carry no enum name and the writer never writes one (waveKV.md).

Revert proof: n/a: docs-only record (no code changed).
