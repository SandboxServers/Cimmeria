# NM-K18 real-package validation: recipe, records and failed rows

Input: ORIGINAL CLIENT VERIFIED (export read) on copies of the user's 2009 client files. Output: TEST ONLY / NOT TESTED LIVE. No client loaded any patched file; nothing was written under the client install. A `verified on copies` cell is structure on copies, never a client load (U22).

## Recipe

1. KV-1: copy the package to a scratch `stock\` folder and hash it; tools see only `stock\` and `out\`, never an original.
2. KV-2: build `upk_patch` and `upk_info` through the lane and hash both executables.
3. KV-4: run the operation, then `verify stock\<p> out\<p> --touched <ref>` and `audit-names --strict` on the output.
4. KV-5: record the run (command, exit, verify, audit, readback by `upk_info --properties`, verdict) with no client bytes.
5. KV-6: build the operation row's `Real client copy (NM-K18)` cell in [upk-patcher-capabilities.md](../../../../engine/upk-patcher-capabilities.md) from the records.

## Records

| Record | Slice | Rows |
|---|---|---|
| [k18a-roundtrip.md](k18a-roundtrip.md) | a | U1, U14 (self, round trip), U17 baseline |
| [k18b-scalar-writes.md](k18b-scalar-writes.md) | b (KVF: NM-K18-FU2) | U2, U3, U4, U16 (tail-less) |
| [k18c-struct-writes.md](k18c-struct-writes.md) | c (KVF: NM-K18-FU6) | U5, U6, U7, U8, U16 (mesh tail) |
| k18d (no record file) | d | code only: `clone-subtree` (worknotes/NM-K18d.md); its real run is k18e e-leaf |
| [k18e-export-create.md](k18e-export-create.md) | e (KVF: NM-K18-FU15, NM-K18-FU12; recheck NM-K18h) | U11, U12, U13, U15, U23, U7 (Children, e-wire), U14 (edited-copy verify) |
| [k18f-level.md](k18f-level.md) | f (KVF: NM-K18-FU14, NM-K18-FU10; recheck NM-K18h) | U9, U10, U14 on a Level |

## Failed rows

Each row failed on its first run. The `KVF rerun` column is the verdict of the fix packet's rerun and of the NM-K18h recheck: the merged patcher (all six KVF fixes) on fresh copies in scratch `k18h`, offline only. Nothing here was loaded by a client or the lab.

| Run | Row | Failing line (first run) | Fix packet (wave KVF) | KVF rerun |
|---|---|---|---|---|
| k18f f-actor | U9, U10 (Actors), U14 | verify check 4: "export 60 native tail is 99727 bytes, stock has 99723, or the bytes differ" | NM-K18-FU14 | verified on copies (NM-K18h recheck included): clone exit 0, `verify --touched 60 --expect` 7/7 with `Level 60 actor list 137 -> 138`, audit-names --strict 0 unloadable. Caveat: `verify --touched 60` without `--expect` still exits 1 on the cloned component's own 16-byte tail (`new export 436 native tail is 16 bytes, expected 0`), because `clone-objects` does not pass `tail_bytes` to verify; a StaticMeshComponent clone always needs the expect file |
| k18f f-seq-leaf | U10 (SequenceObjects) | readback: the parent's `SequenceObjects` is unchanged (10 entries), the new ref is not appended | NM-K18-FU10 | verified on copies (NM-K18h recheck included): `SequenceObjects` 10 to 11 entries, last is 435; verify 7/7; audit-names --strict 0 unloadable |
| k18e e-branch | U12, U15 | "cannot remap property TargetWeight (ArrayProperty, 8 bytes): ... not a tagged struct and TargetWeight is not a known object array" | NM-K18-FU15, then NM-K18-FU12 | the original command still exits 1 by design (FU15 passes `TargetWeight`, then the sibling ref `Children` Anim 21 is refused: "which is not being cloned"). Verified on copies with `--map`: e-leaf then e-branch-map (`--map 21:200`), verify 7/7, audit-names --strict 0 unloadable, `Children` Anim decodes to 200 (the cloned leaf) |

Superseded spec commands (not failures): k18f f-seq-v1, f-seq-v1-map (worknotes/NM-K18f.md).

## Not run and partial

- U2 Byte (k18b b-byte): was not run (the K18b spec's enum-name precondition was an architect spec error); rerun as NM-K18-FU2, verified on copies. U2 is now `verified on copies`.
- U6 (k18c c-struct): was partial (written values equal stock); NM-K18-FU6 `c-struct-fu6` writes `Dynamic` true to false and reads it back false. U6 is now `verified on copies`.
- U15 Sockets: not run on a copy, Known limitation (waveKV.md § U15): only a SkeletalMesh holds Sockets and `clone` refuses its mesh tail; the same `OBJECT_ARRAYS` branch is verified by k18f f-seq. Consumers must not clone a SkeletalMesh.
- U18 to U22: n/a (no, never, never, never, process); no run.

## Not tested

Every cell above is offline structure on copies (reopen, verify, audit-names, readback). No patched package was loaded by the game client or the lab. U22 (the lab-load before a patch enters a signed manifest) is untouched by this validation.
