# NM-K18f: actor clone and host splice on a real CellBlock copy

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

## Summary

U9: f-actor failed verify check 4 on the touched Level, and the NM-K18-FU14 rerun below verified on copies (f-seq Kismet subtree verified on copies); U10 Actors: verified on copies after the FU14 rerun (SequenceObjects: f-seq verified on copies; f-seq-leaf failed readback, then verified on copies in the NM-K18-FU10 rerun)

Offline only. No lab, no SGW.exe, no write under the client install. Copies live in the scratch folder; tools saw only `stock\` and `out\`. Nothing from the client is in this record except hashes, counts and names. Rulings that shaped this pass: worknotes/NM-K18f.md (fixes NM-K18-FU14 and NM-K18-FU10 are separate packets).

## Setup

| Item | Value |
|---|---|
| Worktree HEAD | 8b4c1fe14864fdc990ce7771bf857f1871848588 (merge --no-ff of npc-combat-master/kv2-integration into npc-combat-master/k18f-real-gate-slice; K18a, d, b and c are in it) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok (not rebuilt in the review-fix pass: the two exe hashes below were re-checked and match) |
| upk_patch.exe sha256 | f565ac9e0158eb77947a1998468aa26a890f820f068b928b9151cc72ce195def |
| upk_info.exe sha256 | a8d3cdc8b3b17f9d8d2c8d18ce6a385abfc3e1284b93940e2143c242f537a77f |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18f |
| NM-K18-FU14 rerun | worktree HEAD 64754664f3121a27301bcd76eaaf295489766750 (d71f1258c9240c943833ab496a1fb0abe7d86a24 plus the pass-1 doc-comment commit; the exes were built from this source); upk_patch.exe sha256 8A61F11B5CAD1FCEA2305D1EA4E54CB004E4A74C7DD9C1BE6F80D799C5FB4DEF (the review value BBB13F9B...FCA1C9B was not reproduced); upk_info.exe sha256 86E118E70A9CCB98625BB4F5E9BED92407970A3FB350CC2385DC229F9566F6ED (review value BBD75F3D...75ADB20 not reproduced); scratch folder C:\Users\Steve\AppData\Local\Temp\nm-k18\fu14-pass1; stock cell before and after the run, and the client original before and after, all bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db (KV-1); out\f-actor.umap sha256 9E25601BAF49D10D435BD609CFC88B0552C6D4B9C26DBF55086C23E62D65C8FD |

Stock `cell` before and after the runs, and the original after the runs, all match KV-1: Castle_CellBlock-fffffffd.umap, 261870 bytes, bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db. The other two copies (twilla 30b5840e...4015ead, rat 8bb32687...af63ea) were copied but not used; their hashes also hold, copy and original.

Review-fix pass (pass 1): `stock\*` re-hashed before the reruns and again after them (cell, twilla, rat: all three equal the values above); the three originals re-hashed before and after (all three equal the same values). Every tool call in the pass saw only `stock\` and `out\`.

## Numbering (the trap that cost two wrong runs)

- `upk_info --exports` prints `[index] (ref N)`; `--properties N` and `--tail N` take the 0-based index.
- `clone-objects --roots` and `--map` take the 0-based index too (a root of 246 cloned the actor at `[246]`, whose x is -7872, not `[245]`). Its error messages print the 1-based ref ("data references source export 209 (Main_Sequence)" is index 208), and its success line prints the index. So "export 209" in an error is a ref and in a success line is an index.
- `verify --touched` and `--expect` take the 1-based ref (Level = ref 60 = index 59). `--touched 59` fails check 2 on the wrong export.
- The spec's `<first StaticMeshActor index>` is therefore 245 (ref 246).

## Results

Paths are shown as `stock\` and `out\`. `<p>` is Castle_CellBlock-fffffffd.umap. Stock has 434 exports.

| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| f-actor | U9 and U10 (Actors) | cell | `clone-objects stock\<p> stock\<p> out\f-actor.umap --roots 245 --offset 100,0,0 --strip-lightmaps` | 0 (without `--strip-lightmaps`: exit 1, "export 310 has 5976 bytes of post-property data the cloner does not understand") | exit 1, check 4 FAILED (table below) | 0 unloadable; 357 audited, 0 not audited (stock: 0; 355) | new refs 435 StaticMeshActor, 436 StaticMeshComponent (owner 435); clone-objects audit: "every property name in the 2 new client-loaded objects loads on the client"; 433 original exports byte-identical, 1 intentionally changed (the Level); actors parsed 138 (input 137); the Level tail's actor count goes 137 to 138 and the new ref 435 is appended to the actor list; the new actor's `Location` is x -9467.998 against the source's -9567.998 (+100, in UE units; `--offset` is UE units, not game units), y and z unchanged | failed: verify check 4, "export 60 native tail is 99727 bytes, stock has 99723, or the bytes differ"; clone, audit-names and readback hold; fix NM-K18-FU14 |
| f-seq-v1 (first spec command) | U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq.umap --roots 209` | 1 | none | none | new refs none; clone-objects audit: none; none | superseded: spec error (worknotes/NM-K18f.md); "data references source export 209 (TheWorld.PersistentLevel.Main_Sequence), which is not being cloned" |
| f-seq-v1-map | U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq.umap --roots 209 --map 208:208` | 1 | none | none | new refs none; clone-objects audit: none; none | superseded: spec error (worknotes/NM-K18f.md); "data references source export 426 (TheWorld.PersistentLevel.Trigger), which is not being cloned" |
| f-seq-leaf (outside the packet's command) | U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq-leaf.umap --roots 218 --map 210:210` | 0 | exit 0, 7/7 (table below) | 0 unloadable; 356 audited, 0 not audited | new refs 435 SeqVar_Bool (ParentSequence still the stock `EM-Toilet00_Pf0_Seq`, ref 211); clone-objects audit: "every property name in the 1 new client-loaded objects loads on the client"; 434 original exports byte-identical, 0 intentionally changed; the parent's `SequenceObjects` is unchanged (10 entries in stock and out): the cloner does not append the new ref | failed: readback (the parent's SequenceObjects does not hold the new ref); clone and verify of the leaf hold; fix NM-K18-FU10 |
| f-seq (re-specced, worknotes/NM-K18f.md) | U9 (Kismet subtree), U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq.umap --roots 210 --map 209:209,425:425,282:282` | 0 | exit 0, 7/7 (table below) | 0 unloadable; 366 audited, 0 not audited | new refs 435 Sequence (`EM-Toilet00_Pf0_Seq_7`, outer 210) and 10 linked children, refs 436 to 445; clone-objects audit: "every property name in the 11 new client-loaded objects loads on the client"; 433 original exports byte-identical, 1 intentionally changed (the parent `#209 [210]` Prefabs); actors parsed 137 (input 137); the clone prints "sequence ref 435 attached to SequenceObjects of export 209" (0-based index, ref 210); the parent's `SequenceObjects` goes from 7 to 8 entries and the last entry is 435 (the first is still 211); 11 new exports `[434]` to `[444]`: 1 Sequence, 1 SeqAct_Delay, 1 SeqAct_Gate, 1 SeqAct_PlaySound, 2 SeqAct_SetBool, 1 SeqEvent_Touch, 3 SeqVar_Bool, 1 SeqVar_Object | verified on copies: clone, `verify --touched 210` 7/7, audit-names --strict and readback all hold |
| f-actor (NM-K18-FU14 rerun) | U9 and U10 (Actors), U14 | cell | clone-objects stock\<p> stock\<p> out\f-actor.umap --roots 245 --offset 100,0,0 --strip-lightmaps (unchanged) | 0 | exit 0, 7/7 with `--touched 60 --expect json\f-actor-fu14-expect.json`: check 4 `3 touched or new exports reparse with their stock tails; Level 60 actor list 137 -> 138` (without `--expect`: exit 1, `new export 436 native tail is 16 bytes, expected 0`, the cloned component's own native tail, which the earlier run never reached because the Level failed first); the 16 bytes are the cloned StaticMeshComponent's native tail: LODData count 1 plus one empty LOD info of 12 zero bytes (upk_info --tail 435 prints 01 00 00 00 then 12 zero bytes), the shape tail_copies_verbatim copies; clone-objects does not pass tail_bytes to verify, so a StaticMeshComponent clone always needs this file | exit 0, 0 unloadable, 357 audited, 0 not audited | new refs 435 StaticMeshActor, 436 StaticMeshComponent; 433 original exports byte-identical, 1 intentionally changed; actors 138 (input 137); the new actor's `Location` x -9467.998, y -25503.998, z 6544 (+100 UE units on x from the source) | verified on copies: output sha256 9E25601BAF49D10D435BD609CFC88B0552C6D4B9C26DBF55086C23E62D65C8FD; fresh copy in ...\nm-k18\fu14-pass1, stock and original re-hashed equal to KV-1 (bde1c545...bf790db) before and after; exe hashes in the Setup row (upk_patch 8A61F11B...5FB4DEF, upk_info 86E118E7...9566F6ED); offline only, no client loaded the file |
| f-seq-leaf (NM-K18-FU10 rerun) | U9 and U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq-leaf.umap --roots 218 --map 210:210` (unchanged) | 0 | exit 0, 7/7 with `--touched 211` (check 4: 2 touched or new exports reparse with their stock tails; check 5: 13 refs resolve; check 7: 435 lists, 1 new with 0 refs); no `--expect` needed: the clone is a SeqVar_Bool with no native tail | exit 0, 0 unloadable, 356 audited, 0 not audited | new ref 435 SeqVar_Bool_5; the clone prints `object ref 435 attached to SequenceObjects of ref 211` (1-based ref, the old text printed the 0-based index after the word export); `upk_info --properties 210` readback: the parent's `SequenceObjects` goes from 10 to 11 entries, the last is 435 (stock: ...218, 239; out: ...218, 239, 435); 433 original exports byte-identical, 1 intentionally changed (the parent); actors 137 (input 137) | verified on copies: out sha256 A67107C8F5095936F2995DBA799693A19785ECC2FA758B5EF769CA97E614710D; fresh copy in ...\nm-k18\fu10; stock copy and client original re-hashed before and after, all bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db (KV-1); worktree base 53debfcfd (merge of kvf-integration into origin/main); upk_patch.exe sha256 D90743C4660ACCF2DDD9FC0FE58E229F227AC5312F4B3DB7A9DFD7563FEBB003, upk_info.exe sha256 549647B3A0785C0144377CE3E78F8BC56D371A05449898D5F157F2626CBCF3DF; offline only, no client loaded the file |
| f-actor (NM-K18h rerun) | U9 and U10 (Actors), U14 | cell | `clone-objects stock\<p> stock\<p> out\f-actor.umap --roots 245 --offset 100,0,0 --strip-lightmaps` (unchanged) | 0 | `verify ... --touched 60` without `--expect`: exit 1, check 4 FAILED `new export 436 native tail is 16 bytes, expected 0` (the cloned component's own tail, as in the FU14 rerun); with `--touched 60 --expect json\f-actor-fu14-expect.json` (`[{"export":436,"tail_bytes":16}]`): exit 0, 7/7, check 4 `3 touched or new exports reparse with their stock tails; Level 60 actor list 137 -> 138` | exit 0, 0 unloadable, 357 audited, 0 not audited | new refs 435 StaticMeshActor, 436 StaticMeshComponent; Level actor list 137 to 138; `Location` set from the source at +100 on x | verified on copies, with `--expect`: out sha256 9E25601BAF49D10D435BD609CFC88B0552C6D4B9C26DBF55086C23E62D65C8FD (same as the FU14 rerun); fresh copy in ...\nm-k18\k18h; stock copy and client original hashed equal to KV-1 before and after; upk_patch.exe sha256 D11AE4EA6D886EA61243EAA2BBD83288F102842F8FFA4957313C45B417DEF050, upk_info.exe sha256 2A39F5F8D43E90AA33AC670AF2C73B8040590270615C293C88088B7F17833C40; worktree base 6816a3252 (merge --no-ff of kvf-integration, all six patcher fixes FU14, FU2, FU6, FU10, FU15, FU12, into origin/main); offline only, no client loaded the file |
| f-seq-leaf (NM-K18h rerun) | U9 and U10 (SequenceObjects) | cell | `clone-objects stock\<p> stock\<p> out\f-seq-leaf.umap --roots 218 --map 210:210` (unchanged) | 0 | exit 0, 7/7 with `--touched 211` | exit 0, 0 unloadable, 356 audited, 0 not audited | new ref 435 SeqVar_Bool_5; `object ref 435 attached to SequenceObjects of ref 211`; `upk_info --properties 210`: `SequenceObjects` 11 entries, the last decodes to 435 | verified on copies: out sha256 A67107C8F5095936F2995DBA799693A19785ECC2FA758B5EF769CA97E614710D (same as the FU10 rerun); fresh copy in ...\nm-k18\k18h; stock copy and client original equal to KV-1 before and after; same tools as the f-actor K18h row; offline only |

`verify` results:

| Run | Command | Result |
|---|---|---|
| f-actor | `verify stock\<p> out\f-actor.umap --touched 60` | exit 1. Checks 1 to 3 ok (434 stock, 436 patched; 434 entries kept, +2 new; 433 untouched byte-identical). Check 4 FAILED: "export 60 native tail is 99727 bytes, stock has 99723, or the bytes differ" |
| f-actor | `verify ... out\f-actor.umap` (no `--touched`, the rerun after the first) | exit 1. Check 2 FAILED: "export 60 entry changed" |
| f-actor | `verify ... --touched 60 --expect json\f-actor-expect.json` with `[{"export":60,"tail_bytes":99727}]` | exit 1, the same check 4 failure: `--expect` is read only for new exports (verify.rs, `is_new` branch); a touched export must keep its stock tail byte for byte |
| f-seq-leaf | `verify stock\<p> out\f-seq-leaf.umap --touched 211` | exit 0, all 7 checks ok (check 4: 2 touched or new exports reparse with their stock tails; check 5: 2 refs resolve; check 6: 1 new export audited; check 7: 435 lists, 1 new with 0 refs); the same verify without --touched also exits 0 (F2), so naming 211 proves nothing about the parent |
| f-seq-leaf | `verify stock\<p> out\f-seq-leaf.umap` (no `--touched`, F2) | exit 0, all 7 checks ok (check 3: 434 untouched exports byte-identical) |
| f-seq | `verify stock\<p> out\f-seq.umap --touched 210` | exit 0, all 7 checks ok (check 2: 434 entries kept, +11 new; check 3: 433 untouched byte-identical; check 4: 12 touched or new exports reparse with their stock tails; check 5: 75 refs resolve; check 6: 11 new exports audited; check 7: 445 lists, 11 new with 0 refs) |
| f-actor (NM-K18-FU14 rerun) | verify stock\<p> out\f-actor.umap --touched 60 | exit 1, check 4 FAILED: "new export 436 native tail is 16 bytes, expected 0" (checks 1 to 3 ok) |
| f-actor (NM-K18-FU14 rerun) | verify stock\<p> out\f-actor.umap --touched 60 --expect json\f-actor-fu14-expect.json | exit 0, all 7 checks ok (check 4: 3 touched or new exports reparse with their stock tails; Level 60 actor list 137 -> 138; check 5: 3 refs resolve; check 6: 2 new exports audited; check 7: 436 lists, 2 new with 0 refs) |

The three f-actor `verify` reruns are the cap of 3 in the spec. The Level is the touched export of a splice, and its native tail legitimately grows by 4 bytes (a 4-byte ref) and one count word. `verify` offers no way to say that: check 2 fails if the Level is not named, and check 4 fails if it is. The spec's "tail length via `--tail`, then `--expect`" fallback does not apply, because `--expect` covers new exports only. This is a defect in `verify`, not in the clone: the cloner's own verify and the readbacks hold. Fix packet NM-K18-FU14. Fixed by NM-K18-FU14: check 4 now accepts the Level actor-list splice (see the rerun row).

## Index card (cell, from K18a plus this run)

- `#59 [60] Level TheWorld.PersistentLevel`; first StaticMeshActor `#245 [246]`; first Sequence `#208 [209] Main_Sequence`, whose `SequenceObjects` holds ref 210 only (`#209 [210] Prefabs`, a Sequence of 7 `EM-Toilet00_Pf0_Seq` sequences, refs 211 to 217).
- Level `Actors` is in the native tail (the tagged-property dump of `#59` shows no Actors), so the actor readback reads `upk_info --tail 59`.
- The re-specced f-seq root is `#210 [211]`, the first `EM-Toilet00_Pf0_Seq`; the map entries are `209` (Prefabs, the parent), `425` (the Trigger its SeqEvent_Touch reads) and `282` (the StaticMeshActor its SeqVar_Object holds), each mapped to itself.

## JSON and failures

```
json\f-actor-expect.json (run f-actor, third verify)
[{"export":60,"tail_bytes":99727}]
```

```
json\f-actor-fu14-expect.json (run f-actor NM-K18-FU14 rerun, verify)
[{"export":436,"tail_bytes":16}]
```

Exact failing lines, quoted:

- f-actor, `verify --touched 60`: `check 4 tails: FAILED, export 60 native tail is 99727 bytes, stock has 99723, or the bytes differ`
- f-actor, `verify` without `--touched`: check 2 FAILED, "export 60 entry changed"
- f-actor, first clone (no `--strip-lightmaps`): `ERROR: Parse error: export 310 has 5976 bytes of post-property data the cloner does not understand`
- f-seq-v1: `ERROR: Parse error: data references source export 209 (TheWorld.PersistentLevel.Main_Sequence), which is not being cloned`
- f-seq-v1-map: `ERROR: Parse error: data references source export 426 (TheWorld.PersistentLevel.Trigger), which is not being cloned`
- f-seq-leaf (first run): no error line (clone and verify exit 0); the failure was the readback, the parent's `SequenceObjects` kept 10 entries in stock and out. Fixed by NM-K18-FU10 (rerun row).
- f-actor (NM-K18-FU14 rerun), verify --touched 60 without --expect: check 4 tails: FAILED, new export 436 native tail is 16 bytes, expected 0

## Fallbacks and failures (each recorded)

1. f-actor: first run refused on lightmaps; rerun with `--strip-lightmaps` (once), the fallback the spec names. The refused data is the component's post-property block (5976 bytes); what the strip removes from the copy was not compared byte for byte.
2. f-actor: two earlier runs used `--roots 246` (the second actor) and failed or succeeded on the wrong object because of the numbering trap above; their outputs were discarded (kept under `log\wrong-root`), and f-actor was rerun with 245. The wrong-root runs also include four verify runs (log\wrong-root\f-actor-verify*.txt), not counted toward the cap of 3.
3. f-seq: the spec's literal command and its `--map 208:208` follow-up are the two superseded rows `f-seq-v1` and `f-seq-v1-map` (spec error: no `--map` for the parent sequence or the level actors the prefab sequence references). The re-specced `f-seq` row replaces them.
4. f-seq-leaf: a leaf probe over the 10 objects in `#210`'s `SequenceObjects` (one run each): the SeqEvent_Touch (refs a level Trigger), SeqAct_Gate, SeqAct_PlaySound, SeqAct_Delay, SeqAct_SetBool x2 (links arrays) and SeqVar_Object (refs a StaticMeshActor) were refused. Three SeqVar_Bool objects cloned. The first in order, `#218 [219]`, was used. The probe outputs were deleted. This leaf choice and `--map 210:210` deviate from the spec's command and are recorded as such. The full error of the first refused link run (log\f-seq-clone-leaf.txt): `ERROR: Parse error: cannot remap property OutputLinks (ArrayProperty, 605 bytes): Parse error: element 0 is not a tagged struct and OutputLinks is not a known object array (Parse error: cannot remap property Links (ArrayProperty, 68 bytes): Parse error: element 0 is not a tagged struct and Links is not a known object array (Parse error: data references source export 174 (TheWorld.PersistentLevel.Main_Sequence.Prefabs.EM-Toilet00_Pf0_Seq.SeqAct_Gate), which is not being cloned))`. The links point at ops outside the cloned set; f-seq clones the whole prefab sequence, links included.
5. Not run: a `--first-at` or yaw placement, any clone of a Terrain, Brush or Trigger.

## What is verified and what is not

Verified offline on copies: `clone-objects` appends a cloned StaticMeshActor and its component to the real CellBlock level, the Level actor list grows by one ref, the placement offset applies, the cloner's own audit and `audit-names --strict` hold; the re-specced f-seq clones the whole first prefab sequence (11 exports, links remapped), attaches it to its parent's `SequenceObjects` (7 to 8, last entry 435), and passes all 7 `verify` checks and `audit-names --strict`. The NM-K18-FU14 rerun: clone-objects, verify 7/7 with --touched 60 and the expect file, audit-names --strict 0 unloadable, Level actor list 137 -> 138. f-actor failed `verify` check 4 on the touched Level and passes it after NM-K18-FU14 (rerun row, offline on copies, with `--expect` for the cloned component's 16-byte tail). The NM-K18-FU10 rerun: f-seq-leaf clone, verify 7/7, audit-names --strict and the readback (`SequenceObjects` 10 to 11, last entry 435) all hold on a fresh copy; originally it failed readback because a cloned non-Sequence root was not added to the parent's `SequenceObjects`. Not verified: that the real client loads either patched file (no client was run), and that the spliced actor renders or collides.

## Revert proof

NM-K18-FU14 (code): in verify.rs change the literal "Level" in tails() to "LevelX", run `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk level_actor_list_splice_verifies` and record the failing line (check 4, export native tail differs), then restore the literal and rerun green. K18f itself added no code. Pass 1 failing line, pasted from the run: `check 4 tails: FAILED, export 1 native tail is 20 bytes, stock has 16, or the bytes differ`.

NM-K18-FU10 (code): with object_clone.rs and property_remap.rs reverted to the merge base, pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk clone_kismet_attach gives 0 passed, 2 failed (lone_seqvar_is_appended_to_its_parent_sequence_objects: the parent's refs lack the clone; link_to_an_uncloned_op_keeps_the_not_being_cloned_error: the error is wrapped as not a tagged struct). With the fix: both pass, cimmeria-upk 141 passed.
