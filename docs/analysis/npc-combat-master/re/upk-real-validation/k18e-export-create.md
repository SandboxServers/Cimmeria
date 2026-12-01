# NM-K18e: export creation and subtree clone on a real Twilla copy

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

Offline only. No lab, no SGW.exe, no write under the client install. Tools saw only `stock\` and `out\` in the scratch folder.

## Summary

U11 verified on copies (e-socket Properties, e-clone-of CloneOf); U12 verified on copies (leaf e-leaf; branch e-branch-map with --map, after NM-K18-FU15 and NM-K18-FU12; verify 7/7; audit-names --strict 0 findings); U13 verified on copies (e-new-class); U15 verified on copies (Children: e-branch-map, the cloned Children Anim points at the cloned leaf through --map); U23 verified on copies (check 7 line of e-socket, e-new-class, e-leaf).

## Setup

| Item | Value |
|---|---|
| Worktree HEAD at build | 0f4c17eaffbeae3a92b860eb44c96b8f8577b80b (merge of kv2-integration, K18a, b, c, d, f in it) |
| Branch | npc-combat-master/k18e-real-gate-e (integration branch is kv2-integration; merged with --no-ff) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok |
| upk_patch.exe sha256 | 3a3e04e258ca1fe16ee8049ef96f7e69fcf2d38ef7eb0868bfa3d8a24acc8b3c |
| upk_info.exe sha256 | 10b59036aad7e6a01b67c7f948adf57b8d0b02d4cc145938aa1d9a8a69be3120 |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18e |
| NM-K18h rerun | worktree base 6816a3252 (merge --no-ff of kvf-integration; FU14, FU2, FU6, FU10, FU15, FU12 in it); upk_patch.exe sha256 D11AE4EA6D886EA61243EAA2BBD83288F102842F8FFA4957313C45B417DEF050, upk_info.exe sha256 2A39F5F8D43E90AA33AC670AF2C73B8040590270615C293C88088B7F17833C40; scratch C:\Users\Steve\AppData\Local\Temp\nm-k18\k18h; the stock copies and the client originals were hashed before and after and are all equal: MOB_TwillaTree.upk 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead, Castle_CellBlock-fffffffd.umap bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db |

Stock hashes before and after the runs (`$s\stock\*`) equal KV-1: MOB_TwillaTree.upk 2704312 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead; MOB_AMBRat.upk 279652 8bb32687abdb9de6aa2c4fca262af32287a2d6af7cf4f26c947f184c08af63ea; Castle_CellBlock-fffffffd.umap 261870 bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db. The three originals, hashed read-only after the runs, show the same three values (unchanged).

## Node choice and outer list

All AnimNode and SGWAnim exports of twilla, with `#i [r] class outer` (0-based index, 1-based ref). Every one of them is outered to the AnimTree itself (outer 41 bottom, 42 top), so no node has a subtree below it:

| Node | Class | Outer |
|---|---|---|
| #16 [17] | AnimNodeBlendList (has Children, 1 child: Anim = ref 21) | 41 (Bottom AnimTree) |
| #17 [18] | AnimNodeBlendList, NodeName PlaybackChooser (has Children) | 41 |
| #18 [19], #19 [20] | AnimNodeBlendList | 42 (Top AnimTree) |
| #20 [21] | AnimNodeSequence, first under the bottom AnimTree | 41 |
| #21 [22] | AnimNodeSequence | 42 |
| #188 [189] | SGWAnim_SequenceListPlayer, NodeName Playback | 41 |
| #189 [190] | SGWAnim_SequenceListPlayer | 42 |
| #40 [41] | AnimTree Bottom (Children holds ref 18) | 0 |

Chosen: e-leaf root ref 21 (AnimNodeSequence); e-branch root ref 17 (first node with a `Children` property; `--properties 16` lists `TargetWeight` and `Children` as raw arrays); P for e-wire = ref 17, because its `Children` has one element whose `Anim` is ref 21 (decoded by the tag layout, no bytes recorded). Bottom AnimTree ref 41. `AnimNodeBlendPerBone` is not in `--imports` (imports hold AnimNodeBlendList, AnimNodeSequence, AnimSequence, AnimSet, AnimTree, SGWAnim_SequenceListPlayer), so it is the e-new-class class.

## Results

Paths shown as `stock\` and `out\`. Every `verify` printed 7 ok lines and exit 0 unless the Verdict says otherwise; every `audit-names --strict` printed `0 unloadable property name(s)` with the same 199 audited as the stock baseline (200 on the outputs that add a client-loaded export, 0 not audited).

| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| e-socket | U11 Properties, U23 | twilla | `create-exports stock\MOB_TwillaTree.upk out\e-socket.upk --spec json\e-socket-spec.json --edits json\e-socket-edits.json`; `verify ... --touched 192` | 0; 0 | 7 ok (the run's own and the standalone with `--touched 192`); without `--touched` verify exits 1 at "check 2 tables: FAILED, export 192 entry changed", expected for an edited stock export | 0 findings, 199 audited | new export #199 [200] `MOB_TwillaTree_Top.K18Socket`, class SkeletalMeshSocket, outer 192; #191 `Sockets` count 1 to 2, entries 196 then 200 | verified on copies |
| e-clone-of | U11 CloneOf | twilla | `create-exports ... out\e-clone-of.upk --spec json\e-clone-of-spec.json`; `verify` | 0; 0 | 7 ok | 0 findings | new export #199 [200] `K18SocketClone`; its properties (SocketName Aim, BoneName SOCKET) equal #195's | verified on copies |
| e-new-class | U13 | twilla | `create-exports ... out\e-new-class.upk --spec json\e-new-class-spec.json`; `verify` | 0; 0 | 7 ok | 0 findings | imports 32 to 33 (new `Engine.AnimNodeBlendPerBone` at [32] ref -33; the Engine package import already existed); names +2; new export #199 [200] `K18PerBone` class AnimNodeBlendPerBone, outer 41 | verified on copies |
| e-leaf | U12 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-leaf.upk --root 21 --outer 41 --rename K18Seq --depends-parent 41`; `verify` | 0; 0 | 7 ok | 0 findings, 200 audited | `cloned 1 exports: 200..200`; new export #199 [200] `K18Seq` class AnimNodeSequence, outer 41, 296 b (same size as the source) | verified on copies |
| e-wire | U7 on Children, after U12 | twilla | `set-properties out\e-leaf.upk out\e-wire.upk --edits json\e-wire.json`; `verify stock\MOB_TwillaTree.upk out\e-wire.upk --touched 17` | 0; 0 | 7 ok | 0 findings, 200 audited | `--properties 16`: `Children` count word 1 to 2; the Anim refs read by the tag layout are 21 (stock) and now 21 and 200 (the clone) | verified on copies |
| e-branch | U12, U15 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-branch.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41` | 1 | not run (no output) | not run | none: no output written | failed: `ERROR: Parse error: cannot remap property TargetWeight (ArrayProperty, 8 bytes): Parse error: element 0 is not a tagged struct and TargetWeight is not a known object array (Parse error: property list ran off the end at 4 (no None terminator))`; proposed fix NM-K18-FU15 (architect to name) |
| e-branch (NM-K18-FU15 rerun) | U12, U15 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-branch.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41` (unchanged; fresh copy in scratch `fu15`) | 1 | not run (no output) | not run | none: no output written | failed: `ERROR: Parse error: cannot remap property Children (ArrayProperty, 184 bytes): Parse error: data references source export 21 (MOB_TwillaTree_Animtree_Bottom.AnimNodeSequence), which is not being cloned`. TargetWeight now passes; the line has no `is not a tagged struct`; fix NM-K18-FU12 |
| e-leaf (NM-K18-FU12 setup) | U12 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-leaf.upk --root 21 --outer 41 --rename K18Seq --depends-parent 41` (fresh copy, scratch `fu12`) | 0 | 7 ok | not run (the e-branch-map output covers it) | `cloned 1 exports: 200..200` (the leaf ref is 200, as expected) | verified on copies |
| e-branch-map (NM-K18-FU12) | U12, U15 | twilla | `clone-subtree out\e-leaf.upk stock\MOB_TwillaTree.upk out\e-branch-map.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41 --map 21:200`; `verify stock\MOB_TwillaTree.upk out\e-branch-map.upk`; `audit-names out\e-branch-map.upk --strict` | 0; 0; 0 | 7 ok | 0 findings, 201 audited, 0 not audited | `cloned 1 exports: 201..201`; `upk_info --properties 200`: `K18Branch` class AnimNodeBlendList, outer 41; `TargetWeight` count 1 (same as stock export 17); `Children` count 1, `Anim` 21 in stock, 200 in the clone (the leaf) | verified on copies |
| e-branch (NM-K18h rerun, original command) | U12, U15 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-branch.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41` (unchanged; fresh copy in scratch `k18h`) | 1 | not run (no output) | not run | none: no output written | failed, as expected after FU15: `ERROR: Parse error: cannot remap property Children (ArrayProperty, 184 bytes): Parse error: data references source export 21 (MOB_TwillaTree_Animtree_Bottom.AnimNodeSequence), which is not being cloned`. The original command cannot succeed without `--map`; the row is closed by the e-branch-map run below, not by this one |
| e-leaf (NM-K18h rerun) | U12 | twilla | `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-leaf.upk --root 21 --outer 41 --rename K18Seq --depends-parent 41` | 0 | run's own checks ok | not run (covered by the e-branch-map output) | `cloned 1 exports: 200..200` | verified on copies; out sha256 40FC18C52F800693751C784D0ED49B8CDFDEEE338B64C5179F1F1C485A596312 |
| e-branch-map (NM-K18h rerun) | U12, U15 | twilla | `clone-subtree out\e-leaf.upk stock\MOB_TwillaTree.upk out\e-branch-map.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41 --map 21:200`; `verify stock\MOB_TwillaTree.upk out\e-branch-map.upk`; `audit-names out\e-branch-map.upk --strict` | 0; 0; 0 | 7 ok (check 7: 201 lists, 1 extended by 2 refs, 2 new with 1 ref) | 0 unloadable, 201 audited, 0 not audited | `cloned 1 exports: 201..201`; `upk_info --properties 200`: `TargetWeight` count 1, `Children` count 1 whose `Anim` decodes to 200 (the cloned leaf; 21 in stock) | verified on copies: out sha256 F64F6682EDC716A9F2FFBB90FF83AA137626955347365D956A770294BF07F10A; fresh copy in ...\nm-k18\k18h; stock twilla and client original equal to KV-1 (30b5840e...4015ead) before and after; upk_patch.exe sha256 D11AE4EA6D886EA61243EAA2BBD83288F102842F8FFA4957313C45B417DEF050, upk_info.exe sha256 2A39F5F8D43E90AA33AC670AF2C73B8040590270615C293C88088B7F17833C40; worktree base 6816a3252 (merge --no-ff of kvf-integration, all six patcher fixes FU14, FU2, FU6, FU10, FU15, FU12, into origin/main); offline only, no client loaded the file |

### U23 check 7 lines

- e-socket: `check 7 depends: ok, 200 lists (199 stock kept, 1 extended by 1 refs; 1 new with 0 refs)`
- e-new-class: `check 7 depends: ok, 200 lists (199 stock kept, 1 extended by 1 refs; 1 new with 0 refs)`
- e-leaf: `check 7 depends: ok, 200 lists (199 stock kept, 1 extended by 1 refs; 1 new with 0 refs)`

Each shows the AnimTree's or mesh's list extended by 1 ref and 1 new list (U23 verified on copies for these three).

### e-branch and U15

e-branch fails before any clone is written, so the question "each cloned Children ref points at a cloned export or the source's export" has no answer: U15 failed (no clone to read back). The cause is not the expected sibling-ref refusal: the first failure is the remap of `TargetWeight` (a float array, 8 bytes) inside the AnimNodeBlendList, which is not on the remapper's object-array list, so it falls through to the tagged-struct reader and fails there. Proposed fix packet (architect to name): `NM-K18-FU15` (property remap must skip scalar arrays such as TargetWeight, and then rerun e-branch to see whether the sibling-ref refusal follows, given that every node is outered to the AnimTree). Not fixed here.

### NM-K18-FU15 rerun

Offline, on a fresh copy of the original MOB_TwillaTree.upk (scratch `fu15`; verified offline on copies only, no lab, no client load). The copy and the original hashed 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead before and after the run (equal to KV-1; unchanged). Build: `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok. upk_patch.exe sha256 7a41ddd2e9dbc481243b65e0770138287928e019be3b994fc384de674ee0e462; upk_info.exe sha256 fe02811f51648d4430a6d184a6a12f28d7cb599f9d1d1b8e8ac96574b9a58da2.

The run exits 1 on the sibling ref, as ruled: the `Children` array (184 bytes) reaches source export 21, an AnimNodeSequence outered to the AnimTree and not in the subtree, which the remapper refuses. No `--expect` was needed because no output was produced and no verify ran. The next fix is NM-K18-FU12 (`clone-subtree --map`).

### NM-K18-FU12 rerun

Offline, on a fresh copy of the original MOB_TwillaTree.upk (scratch `fu12`; verified offline on copies only, no lab, no client load). The copy and the original hashed 30b5840eb7307bf86947d5700d16559f31266f1e5da70e4806bcc946e4015ead before and after the runs (equal to KV-1; unchanged). Build: `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok. upk_patch.exe sha256 5B6D92C92FAD4A2B5F7112347716B4AAE30E8BEF5519717A3DD1C1EEFA424C97; upk_info.exe sha256 E7BFBF25F8A2863E9E8F43F1F25B60B0D2B879DE771A595A830C1AABA6DAA36C.

`--map` pairs are 1-based refs (unlike `clone-objects --map`, which is 0-based). `verify` and `audit-names` need no `--expect` here: the run's own check 4 already compares tails, and the standalone form checks the touched and new exports against stock.

First attempt (before the check 5 fix): the clone passed `clone-subtree`'s own checks 1 to 4, then check 5 failed: `export 201 holds object ref 1065353216, which is out of range`. Cause: `TargetWeight` is a float array of `4 + 4 * count` bytes, which check 5 reads as a ref list, and 1.0f is 0x3F800000 = 1065353216. The verifier skipped unchanged stock arrays but not arrays in new cloned exports. Fixed in `verify_refs.rs`: `collect_refs` skips arrays named in the remapper's `SCALAR_ARRAYS` (today only `TargetWeight`), the same list the remapper copies through. Residual: any other float or int array of a cloned export whose name is not on that list still reads as refs and would fail check 5 the same way; add the name to `SCALAR_ARRAYS` when one is met.

After the fix the rerun passes: e-leaf exit 0; e-branch-map exit 0 with `check 5 object refs: ok, 1 object refs in touched and new exports resolve`; standalone verify 7 ok, exit 0; audit-names --strict exit 0.

## JSON and failures

```json
json\e-socket-spec.json: [{"name":"K18Socket","class":"SkeletalMeshSocket","class_package":"Engine","outer":192,"body":{"Properties":[{"name":"SocketName","array_index":0,"value":{"Name":"K18Socket"}},{"name":"BoneName","array_index":0,"value":{"Name":"SOCKET"}}]},"depends_parent":192}]
json\e-socket-edits.json: [{"export":192,"name":"Sockets","array_index":0,"value":{"ObjectArrayAppend":["@K18Socket"]}}]
json\e-clone-of-spec.json: [{"name":"K18SocketClone","class":"SkeletalMeshSocket","class_package":"Engine","outer":192,"body":{"CloneOf":{"export":196}},"depends_parent":192}]
json\e-new-class-spec.json: [{"name":"K18PerBone","class":"AnimNodeBlendPerBone","class_package":"Engine","outer":41,"body":{"Properties":[]},"depends_parent":41}]
json\e-wire.json: [{"export":17,"name":"Children","array_index":0,"value":{"StructArrayAppend":{"struct_name":"AnimBlendChild","base":{"export":17,"name":"Children","index":0},"elements":[[{"name":"Anim","array_index":0,"value":{"Object":200}}]]}}}]
```

Failure, quoted: e-branch, `ERROR: Parse error: cannot remap property TargetWeight (ArrayProperty, 8 bytes): Parse error: element 0 is not a tagged struct and TargetWeight is not a known object array (Parse error: property list ran off the end at 4 (no None terminator))`.

Not run: none beyond the e-branch downstream checks. Fallbacks used: none (e-new-class: AnimNodeBlendPerBone was the first candidate not imported). Tail-length `--expect`: not needed.