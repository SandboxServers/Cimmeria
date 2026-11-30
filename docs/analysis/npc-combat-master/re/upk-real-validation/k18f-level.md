# NM-K18f: actor clone and host splice on a real CellBlock copy

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE; no client loaded any patched file.

U9 partial; U10 partial (Actors: partial; SequenceObjects: partial with a spec gap)

Offline only. No lab, no SGW.exe, no write under the client install. Copies live in the scratch folder; tools saw only `stock\` and `out\`. Nothing from the client is in this record except hashes, counts and names.

## Setup

| Item | Value |
|---|---|
| Worktree HEAD | 8b4c1fe14864fdc990ce7771bf857f1871848588 (merge --no-ff of npc-combat-master/kv2-integration into npc-combat-master/k18f-real-gate-slice; K18a, d, b and c are in it) |
| Build | `lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`, status=ok |
| upk_patch.exe sha256 | f565ac9e0158eb77947a1998468aa26a890f820f068b928b9151cc72ce195def |
| upk_info.exe sha256 | a8d3cdc8b3b17f9d8d2c8d18ce6a385abfc3e1284b93940e2143c242f537a77f |
| Scratch folder | C:\Users\Steve\AppData\Local\Temp\nm-k18\k18f |

Stock `cell` before and after the runs, and the original after the runs, all match KV-1: Castle_CellBlock-fffffffd.umap, 261870 bytes, bde1c54509e4c456eaf757356d55afb0650b379f02bfe2013d76ade04bf790db. The other two copies (twilla 30b5840e...4015ead, rat 8bb32687...af63ea) were copied but not used; their hashes also hold, copy and original.

## Numbering (the trap that cost two wrong runs)

- `upk_info --exports` prints `[index] (ref N)`; `--properties N` and `--tail N` take the 0-based index.
- `clone-objects --roots` and `--map` take the 0-based index too (a root of 246 cloned the actor at `[246]`, whose x is -7872, not `[245]`). Its error messages print the 1-based ref ("data references source export 209 (Main_Sequence)" is index 208), and its success line prints the index. So "export 209" in an error is a ref and in a success line is an index.
- `verify --touched` and `--expect` take the 1-based ref (Level = ref 60 = index 59). `--touched 59` fails check 2 on the wrong export.
- The spec's `<first StaticMeshActor index>` is therefore 245 (ref 246).

## Results

Paths are shown as `stock\` and `out\`. `<p>` is Castle_CellBlock-fffffffd.umap. Stock has 434 exports.

| Run | Row | Command | Exit | New refs | clone-objects own audit | audit-names --strict | Readback | Verdict |
|---|---|---|---|---|---|---|---|---|
| f-actor | U9 and U10 (Actors) | `clone-objects stock\<p> stock\<p> out\f-actor.umap --roots 245 --offset 100,0,0 --strip-lightmaps` | 0 (without `--strip-lightmaps`: exit 1, "export 310 has 5976 bytes of post-property data the cloner does not understand") | 435 StaticMeshActor, 436 StaticMeshComponent (owner 435) | "every property name in the 2 new client-loaded objects loads on the client"; 433 original exports byte-identical, 1 intentionally changed (the Level); actors parsed 138 (input 137) | 0 unloadable; 357 audited, 0 not audited (stock: 0; 355) | the Level tail's actor count word goes 0x89 to 0x8a and the new ref 0x1b3 (435) is appended to the actor list; the new actor's `Location` is x -9467.998 against the source's -9567.998 (+100, in UE units; `--offset` is UE units, not game units), y and z unchanged | partial: clone, audit and readback hold; `verify` cannot pass it (below) |
| f-seq | U10 (SequenceObjects) | `clone-objects stock\<p> stock\<p> out\f-seq.umap --roots 218 --map 210:210` | 0 | 435 SeqVar_Bool (ParentSequence still the stock `EM-Toilet00_Pf0_Seq`, ref 211) | "every property name in the 1 new client-loaded objects loads on the client"; 434 original exports byte-identical, 0 intentionally changed | 0 unloadable; 356 audited, 0 not audited | the parent's `SequenceObjects` is unchanged (10 entries in stock and out): the cloner does not append the new ref | partial: clone and `verify` hold; the spec's "parent holds the new ref" does not (no writer does it) |

`verify` results:

| Run | Command | Result |
|---|---|---|
| f-actor | `verify stock\<p> out\f-actor.umap --touched 60` | exit 1. Checks 1 to 3 ok (434 stock, 436 patched; 434 entries kept, +2 new; 433 untouched byte-identical). Check 4 FAILED: "export 60 native tail is 99727 bytes, stock has 99723, or the bytes differ" |
| f-actor | `verify ... out\f-actor.umap` (no `--touched`, the rerun after the first) | exit 1. Check 2 FAILED: "export 60 entry changed" |
| f-actor | `verify ... --touched 60 --expect json\f-actor-expect.json` with `[{"export":60,"tail_bytes":99727}]` | exit 1, the same check 4 failure: `--expect` is read only for new exports (verify.rs, `is_new` branch); a touched export must keep its stock tail byte for byte |
| f-seq | `verify stock\<p> out\f-seq.umap --touched 211` | exit 0, all 7 checks ok (check 4: 2 touched or new exports reparse with their stock tails; check 5: 2 refs resolve; check 6: 1 new export audited; check 7: 435 lists, 1 new with 0 refs) |

The three f-actor `verify` reruns are the cap of 3 in the spec. The Level is the touched export of a splice, and its native tail legitimately grows by 4 bytes (a 4-byte ref) and one count word. `verify` offers no way to say that: check 2 fails if the Level is not named, and check 4 fails if it is. The spec's "tail length via `--tail`, then `--expect`" fallback does not apply, because `--expect` covers new exports only. This is a U14 usability finding for the architect: a splice into the Level actor list cannot be verified by `verify` as it stands (a new flag or an `--expect` entry for a touched export with `tail_delta` would fix it). It is not a U9 clone failure: the cloner's own verify and the readbacks hold.

## Index card (cell, from K18a plus this run)

- `#59 [60] Level TheWorld.PersistentLevel`; first StaticMeshActor `#245 [246]`; first Sequence `#208 [209] Main_Sequence`, whose `SequenceObjects` holds ref 210 only (`#209 [210] Prefabs`, a Sequence of 7 `EM-Toilet00_Pf0_Seq` sequences, refs 211 to 217).
- Level `Actors` is in the native tail (the tagged-property dump of `#59` shows no Actors), so the actor readback reads `upk_info --tail 59`.

## Fallbacks and failures (each recorded)

1. f-actor: first run refused on lightmaps; rerun with `--strip-lightmaps` (once), the fallback the spec names. The refused data is the component's post-property block (5976 bytes); what the strip removes from the copy was not compared byte for byte.
2. f-actor: two earlier runs used `--roots 246` (the second actor) and failed or succeeded on the wrong object because of the numbering trap above; their outputs were discarded (kept under `log\wrong-root`), and f-actor was rerun with 245.
3. f-seq: the literal root (the first SequenceObject under the first Sequence) is `#209 Prefabs`. `--roots 209` (no `--map`): "data references source export 209 (Main_Sequence), which is not being cloned"; with `--map 208:208`: "data references source export 426 (TheWorld.PersistentLevel.Trigger), which is not being cloned" (the subtree under Prefabs links to level actors). Both are recorded results.
4. f-seq: a leaf probe over the 10 objects in `#210`'s `SequenceObjects` (one run each): the SeqEvent_Touch (refs a level Trigger), SeqAct_Gate, SeqAct_PlaySound, SeqAct_Delay, SeqAct_SetBool x2 (links arrays: "cannot remap property OutputLinks/VariableLinks ... element is not a tagged struct") and SeqVar_Object (refs a StaticMeshActor) were refused. Three SeqVar_Bool objects cloned. The first in order, `#218 [219]`, was used. The probe outputs were deleted. This leaf choice and `--map 210:210` (the parent mapped to itself) deviate from the spec's command and are recorded as such; the cloner cannot clone linked Kismet nodes by itself, which is what `clone-subtree` (K18d) is for.
5. Not run: a `--first-at` or yaw placement, any clone of a Terrain, Brush or Trigger.

## What is verified and what is not

Verified offline on copies: `clone-objects` appends a cloned StaticMeshActor and its component to the real CellBlock level, the Level actor list grows by one ref, the placement offset applies, the cloner's own audit and `audit-names --strict` hold, and a cloned leaf Kismet variable passes all 7 `verify` checks. Not verified: that the real client loads the patched map (no client was run), that the spliced actor renders or collides, that `verify` accepts a Level splice (it does not), and that a cloned sequence object is reachable (nothing adds it to the parent's `SequenceObjects`).

## Revert proof

Not applicable: this packet adds no code and no tests.