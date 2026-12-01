# NM-K18c: array, struct and tail writes on real copies

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

Offline only. No lab, no SGW.exe, no write under the client install. Copies live in the scratch folder; tools see only `stock\` and `out\`.

## Setup

| Item | Value |
|---|---|
| Worktree HEAD | b0b8fa126de42093eac1bef076597d8203286e49 (merge of kv2-integration cb86a3ff2 into npc-combat-master/k18c-writes; K18a and K18d are in it) |
| Branch | npc-combat-master/k18c-writes (`kv-integration` is stale; `kv2-integration` merged with --no-ff, as the brief directs) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok |
| upk_patch.exe sha256 | e165bddc0865fddf5a3e729166aa17d1fae80ffb6834547e458ba16ed1c9c6c7 |
| upk_info.exe sha256 | 6f3ad7ce1110e1a8d854b1903d6f463ee08873074e43426a49d7da3a46a21a79 |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18c |

Stock hashes before the runs (match KV-1):

| File | Bytes | sha256 |
|---|---|---|
| Castle_CellBlock-fffffffd.umap | 261870 | bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |
| MOB_AMBRat.upk | 279652 | 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea |
| MOB_TwillaTree.upk | 2704312 | 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead |

Stock hashes after the runs (`$s\stock\*`) are the same three values. Originals after the runs (read-only hash, unchanged): MOB_TwillaTree.upk 30b5840e...4015ead, MOB_AMBRat.upk 8bb32687...af63ea, Castle_CellBlock-fffffffd.umap bde1c545...790db.

## Results

Paths are shown as `stock\` and `out\` (the scratch folder). Every verify run printed 7 `ok` lines (checks 1 to 7). Every audit-names run printed `0 unloadable property name(s)`; twilla 199 audited, cell 355 audited, both 0 not audited, the same as the K18a baseline.

| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| c-sockets | U5 and U16 | twilla | `upk_patch set-properties stock\MOB_TwillaTree.upk out\c-sockets.upk --edits json\c-sockets.json`; `verify ... --touched 192` | 0; 0 | 7 ok; check 4 ok (1 touched export reparses with its stock tail) | 0 findings | `upk_info --properties 191`: `Sockets` holds the old ref 196 then the new ref 193 (count 1 to 2); the tail bytes of #191 are unchanged | verified on copies |
| c-stances | U7 | twilla | `set-properties ... --edits json\c-stances.json`; `verify ... --touched 45` | 0; 0 | 7 ok | 0 findings | `upk_info --properties 44`: `BodyStances` element count 1 to 2 (one element appended); writer accepted struct_name `BodyStance` on the first attempt, so no fallback | verified on copies |
| c-vector | U8 | twilla | `set-properties ... --edits json\c-vector.json`; `verify ... --touched 193` | 0; 0 | 7 ok | 0 findings | `upk_info --properties 192`: `RelativeLocation` reads z -200.0 (x and y 0.0) | verified on copies |
| c-struct | U6 | cell | `set-properties stock\Castle_CellBlock-fffffffd.umap out\c-struct.umap --edits json\c-struct.json`; `verify ... --touched 19` | 0; 0 | 7 ok; check 4 ok (1 touched export reparses) | 0 unloadable; 355 audited | `upk_info --properties 18`: `LightingChannels` is still a Struct of type LightingChannelContainer; the raw struct bytes differ in one name-index field only; bytes decoded by the tag layout (name 8, type 8, size 4 = 0, array index 4, Bool value 4; no bytes copied): stock = bInitialized [17] true, Dynamic [99] true, None [194]; out = bInitialized [17] true, Dynamic [312] true, None [194]; the values equal stock, so the run proves the write path and names, not a changed value | partial: write, verify and struct type verified; values decode true but equal stock; a changed-value proof is open |
| c-struct-fu6 (NM-K18-FU6) | U6 | cell | `set-properties stock\Castle_CellBlock-fffffffd.umap out\c-struct-fu6.umap --edits json\c-struct-fu6.json`; `verify ... --touched 19` | 0; 0 | 7 ok; check 4 ok (1 touched export reparses) | 0 unloadable; 355 audited, 0 not audited | `upk_info --properties 18`: `LightingChannels` is still a Struct of type LightingChannelContainer; decoded by the tag layout (name 8, type 8, size 4 = 0, array index 4, Bool value 4; names and booleans only): bInitialized [17] true, Dynamic [312] false, None [194]; stock Dynamic decodes true, so this is a changed value | verified on copies |

Summary of rows: U5 verified on copies (twilla, ref 192, fallback none: #191 had a Sockets array). U6 partial on copies after c-struct (cell, ref 19; values equal stock), then verified on copies by the c-struct-fu6 rerun (Dynamic true to false). U7 verified on copies (twilla, first attempt). U8 verified on copies (twilla, ref 193). U16 verified on copies on a mesh tail (twilla, ref 192, verify check 4 ok, tail bytes unchanged).

## Index mismatches and fallbacks

- The spec names `export 192` for the Sockets edit and `#191` for the readback. Under the K18a convention (`#N` is the 0-based index, export refs are 1-based) both are the same export (index 191, ref 192, SkeletalMesh MOB_TwillaTree_Top). Not an index mismatch.
- c-sockets: R = 193, the first of 196, 193, 194, 195 not already in `Sockets` (196 was present). No fallback to #190 was needed.
- c-struct: the first `cell` export whose dump has `LightingChannels = Struct` with a non-atomic struct type is index 18 (ref 19), struct type LightingChannelContainer. The loop over all 434 exports ran once; the dumps stayed in the scratch log. No fallback to `twilla` was needed.
- c-struct field names: the spec gives `bInitialized` and `Dynamic`. `crates/upk/src/patcher/mod.rs` names `Dynamic` as a `LightingChannels` field. `docs/engine/ue3-package-format.md` line 201 names `bInitialized` and `Static` for an `SGWCoverNodeComponent` property stream (a different export), and line 522 names `Dynamic` for Castle's `LightingChannels`; the two do not contradict. The stock Castle struct of #18 carries `bInitialized` [17] and `Dynamic` [99], so the spec names are right for Castle. The write used the spec names; the unchanged values are why c-struct was partial (see the Readback cell); c-struct-fu6 closed it.
- c-struct write added one name entry (313 names, +1 against stock 312): a second `Dynamic` at [312] with the wider load flags 0x0007001000000000; stock `Dynamic` [99] has 0x0004001000000000 and stays for stock data. This is `ensure_name_with_flags` by design. The audit still reports 0 unloadable names.
- c-struct follow-up route: closed by `c-struct-fu6` (NM-K18-FU6), a rerun on a fresh copy of the same stock cell (sha256 bde1c545...790db, 261870 bytes) with `Dynamic` set to false; it decodes false and `bInitialized` true, so the struct write changes a value. Tools rebuilt from the FU6 worktree: upk_patch.exe 975065c3...fd00, upk_info.exe be741d37...bff9. The second wide-flag `Dynamic` name entry [312] is expected, as in c-struct. Offline on copies only; TEST ONLY / NOT TESTED LIVE.

## JSON and failures

JSON inputs (verbatim):

```json
c-sockets: [{"export":192,"name":"Sockets","array_index":0,"value":{"ObjectArrayAppend":[193]}}]
c-stances: [{"export":45,"name":"BodyStances","array_index":0,"value":{"StructArrayAppend":{"struct_name":"BodyStance","base":{"export":45,"name":"BodyStances","index":0},"elements":[[]]}}}]
c-vector: [{"export":193,"name":"RelativeLocation","array_index":0,"value":{"Struct":{"struct_name":"Vector","fields":[{"name":"X","array_index":0,"value":{"Float":0.0}},{"name":"Y","array_index":0,"value":{"Float":0.0}},{"name":"Z","array_index":0,"value":{"Float":-200.0}}]}}}]
c-struct: [{"export":19,"name":"LightingChannels","array_index":0,"value":{"Struct":{"struct_name":"LightingChannelContainer","fields":[{"name":"bInitialized","array_index":0,"value":{"Bool":true}},{"name":"Dynamic","array_index":0,"value":{"Bool":true}}]}}}]
c-struct-fu6: [{"export":19,"name":"LightingChannels","array_index":0,"value":{"Struct":{"struct_name":"LightingChannelContainer","fields":[{"name":"bInitialized","array_index":0,"value":{"Bool":true}},{"name":"Dynamic","array_index":0,"value":{"Bool":false}}]}}}]
```

Failures: none. Not run: none. Fallbacks used: none.

## Revert proof

Not applicable: this packet adds no code and no tests.
