# NPC combat master: Review 3 amendment (part 1): contracts, wave K0 and wave V0

> Lomiada's progress review of 2026-11-30 (after PR #2105, main 0c2a641ec), weighed point by point in [worknotes/lomiada-review-3.md](worknotes/lomiada-review-3.md). This file adds contracts C14-C16, the patcher wave K0 and the early route probe wave V0. Part 2, [work-packets-r3b.md](work-packets-r3b.md), holds wave R1, the E0b and F1 additions, NM-A20 and the amendments to existing packets. Dispatch rules and contracts C1-C13: [work-packets.md](work-packets.md). Ledger: [README.md](README.md).

## What this amendment changes

- **D-NM27 stays open and is widened** (README § Decisions). The Titan, Ancient Drone and Twilla patches need more than export cloning: a string property, struct and struct-array writes, object-array appends, new AnimTree node exports wired into their parents, new socket exports, and a validation step. Wave K0 audits every edit NM-K02, K03, K04, K05, K07 and K08 need against the patcher, then builds what is missing. D-NM27 is ruled per operation after NM-K11 and NM-K13 (rule below), never wholesale.
- **The one-shot route is tested early** (wave V0, D-NM28), before NM-C14 applies it to the roster.
- **Correction of the review's NM-C01 claim.** The review calls the route "a tree-searching one-shot operation". The precise state (`re/oneshot-route.md`): op 1412 (`Sing_Target`) has `bSearchAnimTree` False and does not search the tree. The route is op #1444 of `KIS-abilities_human.KIS-superAbilityGeneral`, fed by `animMode=1` and `oneShotAnim=<clip>`. #1444's own export has `bSearchAnimTree` True (ORIGINAL CLIENT VERIFIED, export census), so the flag on that one op is real. The route as a whole is STRONGLY INFERRED: the `animMode` Switch (#2128, link 1) is inferred from link order, `FUN_00d02140` (the NVP binding) is not decompiled, and nothing has run live. `hit-reaction-pipeline.md` § NY-53a still says 1412 searches the tree; NM-C06a corrects it (part 2, § Amendments).
- **Target frame.** NM-K06 is still built (D-NM11, approved), but it logs every caught error and does not close NF-02. NM-A19 investigates each silent cause; NM-A20 fixes them (part 2). Acceptance rows TF-1..TF-9 replace V01-7 and extend V03.
- **Priority** (dispatch rule 12, [work-packets.md](work-packets.md)): when several packets are dispatchable, they go in the review's § 17 order.

### D-NM27 ruling rule (architect)

- For each operation in `re/upk-patcher-capability-audit.md` (NM-K11), the owning K packet tries the edit with the K0 tooling against the stock package and lab-loads it through NM-V03 or V04.
- A Known limitation for an operation is allowed only when NM-K11 records `no donor layout and no evidence` for it, or when the built patch fails its lab-load once, gets one fix attempt (an NM-K09 cut) and fails again. Either way it needs an architect ruling note that names the operation, not the body.
- All original clips are kept. An unrelated body's AnimTree or struct may serve only as a structural donor (its layout and class), never as a source of animation: no clip, AnimSet or particle from another body replaces the Titan's or the Drone's own.

## Contract additions

### C14 Versions in every result

- Every wave report, lab results file, test-results file and release note records: the server commit (full SHA), the host, the client build, and every client patch applied with its id, version and zip SHA-256, or "stock client, no campaign patch".
- A correlated result (a server trace row against a client observation) counts only when both sides ran on the versions in its header.
- A merged PR is not a colo deployment. A colo result names the colo build commit, observed from the watchtower post or the server version line, not inferred from the merge.
- Coordination with Cadacious (dispatch rule 8) also records, per patch, the server commit it was built and tested against.

### C15 Resource-search status (names, clips, sounds, effects)

Every "missing" name, clip, sound or effect in a registry, worknote or `limitations.md` carries one of:

| Status | Means | Must list |
|---|---|---|
| `absent-verified` | Every available original source was searched and it is not there | each source searched (package, table, script), with the search terms |
| `not-found-by-search` | Earlier searches missed it | the searches done, their terms and sources |
| `not-searched-exhaustively` | Some sources were not searched | the sources not yet searched |
| `exists-misreferenced` | Present, but the data points elsewhere | where it is, and the wrong reference |
| `exists-needs-binding` | Present, with nothing binding it | where it is, and the binding needed |
| `needs-new-reconstruction` | Not recoverable; needs reconstruction work | why recovery failed, and the owner decision if any |

- `limitations.md` (NM-G07) takes only `absent-verified` items and items with a recorded owner decision. A `not-found-by-search` or `not-searched-exhaustively` item stays open, with the next source to try.
- Applies to NM-C03, C09, D02, D04, D19, E07 and G07, and to every later RE packet. Repeat a search only with a new source or new terms.

### C16 Test quality and the milestone ladder

1. An implementation test fails when its fix is reverted. The report names the failing test.
2. An investigation test that reproduces the defect proves the defect, not the fix. It is never cited as a fix.
3. A branch or case a test does not execute is `Not tested`, by name.
4. Cancellation, interruption and expiry paths are exercised by a test before a row about them is marked complete.
5. A client patch is `verified` only after the original client loads it in the lab (C12).
6. CI and live-DB results are `TEST ONLY / NOT TESTED LIVE`. They are never reported as in-game results.
7. A failed lab or tester row becomes an NM-G05 cut, and that cut has a mandatory retest row in the next checkpoint (NM-G05 rule).
8. Milestones are reported separately and in this order: investigation done; implemented; automated tests pass; client patch built; client patch loaded by the original client; integrated behaviour verified (lab); manual UAT passed (tester). The test coverage matrix (NM-G01) and every wave report carry one column per milestone.

## Wave K0: UPK patcher capability (D-NM27)

Seven packets (NM-K17 added by the wave K0 ruling, [worknotes/waveK0.md](worknotes/waveK0.md)). Integration branch `npc-combat-master/k0-integration`, worktree `nm-k0-int`, cut from `origin/main` once this amendment merges. Merge order: NM-K11, K14, K12, K15, K16, K13, the wave-review pass-1 fix commit (N1-N4), then NM-K17. One PR (#2111, merged as 81de4087b). Its review pass 1 ruling ([worknotes/waveK0.md § PR 2111 review ruling](worknotes/waveK0.md#pr-2111-review-ruling-2026-11-30)) added four commits on the integration branch in order (fix pass 1b, S1, S2, S3), shipped in a follow-up PR after review passes 2 and 3. NM-K11, K12 and K14 start together; K16 waits on K11, K15 on K11 and K12, and K13 on K15 and K16. Waves K1b and K2 wait on K0 (§ Amendments in part 2). The patcher stays generic: no body name, export index or package name appears in `crates/upk/src/`; bodies live only in each patch's edit JSON under `data/client-patches/<id>/`.

Baseline (main 0c2a641ec, CURRENT CIMMERIA IMPLEMENTATION): `property_write.rs` (410 lines) writes Int, Float, Bool, Byte, Name, Object, NameArray and CopyFrom on existing exports. `object_clone.rs` (571) clones export subtrees, remaps names, imports and refs, and allows `<source>` to equal `<target_in>`. It requires a `Level` export in both packages (`clone_objects_with_options`, lines 178-179, through `PatchSession::level_export_index`, `mod.rs` line 235), so a creature package such as `MOB_*.upk` is refused today. `property_remap.rs` remaps refs only inside the 7 object arrays of `OBJECT_ARRAYS` (line 81; `Sockets` and `Children` are not among them). `mod.rs` is 510 lines and `tests/mod.rs` 840: each takes only `mod` lines.

### NM-K11 UPK patcher capability audit (RE)

- `Host: windows`. Agent: game-archaeology-specialist. Wave: K0. Status: Ready once this amendment merges. Depends: none.
- Branch `npc-combat-master/k11-upk-capability-audit`, worktree `nm-k11` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k11-upk-capability-audit nm-k11`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `docs(re): upk patcher capability audit for the K patches (NM-K11)`.
- Test type: none (RE, docs). Findings: NF-07, NF-17, NF-19. Docs rows: Analysis: `re/upk-patcher-capability-audit.md` (new).

**Goal.** One row per edit operation that NM-K02, K03, K04, K05, K07 and K08 need, each answering the review's six questions, so K12, K15 and K13 build exactly what is missing and each K patch knows its tooling.

**Inputs.** `re/titan-restoration.md` (edits E1-E11, open items U1-U5; its export indexes are 0-based, K01 takes 1-based), `registry/bindings-mechanical.md` (Ancient Drone 81: a new `SGWAnim_SequenceListPlayer` in AnimTree 33 with `mAttack1`, `RAttack1`, `Hit`, `Hit2`), `re/oneshot-route.md` § 5 (K05 rows), `worknotes/nm-d12-twilla.md` and `NM-D12.md` (K07), `crates/upk/src/patcher/` (read only).

**Pre-filled table (architect, from the files above; verify and complete each row).**

| Op | Packet | Operation | Supported today | Reuse | Missing feature | Ref or export work | Validation | Owner |
|---|---|---|---|---|---|---|---|---|
| O1 | K02 | `AnimationTreeName` on the Titan BodySet (E1) | no | K01 insert-before-None | `StrProperty` | none | reparse; K14 | NM-K12 |
| O2 | K02 | `BodyStances` struct array (E2) | no | K01 tag writer | struct-array element writer; field layout UNRESOLVED | element refs to AnimSet 29 sequences | reparse; refs resolve; K14 | NM-K15 (layout: K11 donor) |
| O3 | K02 | PlaybackChooser `AnimNodeBlendList` and a `SGWAnim_SequenceListPlayer` (E3) | no | `object_clone.rs` subtree clone and remap | export creation in a package with no `Level` | class import, outer = AnimTree, archetype; parent UNRESOLVED (U-item) | new export reparses; class ref is the expected class | NM-K13 |
| O4 | K02, K03, K08 | Wire a new node into its parent's `Children` (`AnimBlendChild` structs) | no | K01 tag writer | struct-array append with an object ref per element | ref to the new node | ref resolves to the new export; K14 | NM-K15 + K13 |
| O5 | K02 | `MaskChooser` / `MaskStyleChooser` (E3) | no | as O3 | as O3 | parent and class UNRESOLVED | as O3 | NM-K13 (layout: K11) |
| O6 | K02, K05, K08 | `CachedNodeNames` (E4, E5; K05 § 5 rows; Drone) | yes (`NameArray`) | K01 | none | none | reparse; `audit-names --strict` | the K packet itself |
| O7 | K03 | Death node and `D*` branch exports (E6, E7) | no | as O3, O4 | as O3, O4 | outer, parent `Children`, sequence names from AnimSet 29 | as O3, O4 | NM-K13 + K15 |
| O8 | K03, K04 | `BodyParticles` struct array (E9) | no | K01 tag writer | struct-array writer; no donor known | particle system refs (Titan's own) | refs resolve to the expected class | NM-K15 (donor: K11) |
| O9 | K03, K04 | `KismetData` struct array (E10) | no | as O8 | as O8 | sequence refs | as O8 | NM-K15 (donor: K11) |
| O10 | K04 | `SkeletalMeshSocket` `Heart` and `Base` under mesh 39 (E11) | no | `object_clone.rs` | export creation outside a `Level`; `Sockets` object-array append; the mesh's native tail must survive | outer = mesh 39; append to `Sockets` | mesh reopens; tail bytes unchanged; K14 | NM-K13 + K12 |
| O11 | K07 | Twilla `TopPlayback` activation | UNRESOLVED (edit list from NM-D21) | | | | | K11 records the row; NM-D21 fills it |
| O12 | all | Class import missing from the target package | partly (`object_clone.rs` remaps imports) | `object_clone.rs` | import creation without a `Level` | new import rows appended | import table append-only; K14 | NM-K13 |
| O13 | all | Names, append-only tables, reopen and inspect | yes (`ensure_name_with_flags`, reopen in clone) | K01, clone | one command that checks it all | none | NM-K14 | NM-K14 |

**Steps.**

1. Verify each row against the code (cite file and line) and the RE file. Correct any cell that is wrong; add rows for operations the table misses.
2. For each `layout UNRESOLVED` or `no donor` cell, search the client's cooked packages (read-only, `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`) for a donor: an export of the same class that already carries the property (another BodySet with `BodyStances`, `BodyParticles` or `KismetData`; another AnimTree with an `AnimNodeBlendList` and a `MaskChooser`; another mesh with `Sockets`). Use `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk --bin upk_info -- <file> --classes` and the `inspect-export` and `query-index` tools of `cimmeria-upk-objects`. Record the donor package, export (1-based), and the field layout read from it (names, types, sizes), ORIGINAL CLIENT VERIFIED (export read).
3. For each new-export class, record whether its cooked export data is tagged properties then `None` only, or carries a native tail (and its size), from a donor export. K13 refuses classes with a native tail it cannot copy.
4. Resolve Titan U1-U5 where the donor read answers them; leave the rest UNRESOLVED with the next source to try (C15).
5. Give every Titan export index in both bases (0-based as in `titan-restoration.md`, 1-based for K01).

**Acceptance.**

- K11-1: every op row has all nine columns filled, or `UNRESOLVED` with the next source named.
- K11-2: every K13 and K15 row names a donor export, or says `no donor layout and no evidence` (the D-NM27 ruling input).
- K11-3: no client bytes are committed; only names, indexes, sizes and layouts.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k11`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k11;`. First step: `git merge --ff-only npc-combat-master/k0-integration`; if it is not a fast-forward, return `blocked`.
2. Tools that compile run only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo run -p <crate> --bin <tool> -- <args>`. Never type `cargo` without the lane. Ghidra MCP per the `re-lookup` skill if a question needs the binary; no lab, no x64dbg.
3. The client tree is read-only and is never copied or committed. Write only `docs/analysis/npc-combat-master/re/upk-patcher-capability-audit.md` (under 400 lines). Change no code.
4. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
5. Docs are CRLF. After writing a doc, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; then `git ls-files --eol <file>` must show `w/crlf`. Never touch `docs/gap-analysis*`, `docs/project-status.md`, `docs/guides/unified-uat.md`, another campaign's ledger, the files under `evidence/` named `*Raw*` or `lomiada-*`, or a `<!-- gen:NAME -->` block.
6. File caps: soft 500 lines, hard 700.
7. Every claim carries an evidence class (ORIGINAL CLIENT VERIFIED, EARLIEST LEGACY DATA, CURRENT CIMMERIA IMPLEMENTATION, STRONGLY INFERRED, RECONSTRUCTED, UNRESOLVED) and a status label (contract C2). A missing item carries a C15 status.
8. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k11\.claude\reports\npc-combat-master\NM-K11-coder.md` (sections: Summary, Changes, Checks run with results, Open items). Return exactly one line: `NM-K11 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K14 `upk_patch verify`: patch validation command

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K0. Status: Ready once this amendment merges. Depends: none.
- Branch `npc-combat-master/k14-upk-verify`, worktree `nm-k14` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k14-upk-verify nm-k14`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): verify a patched package against its stock source (NM-K14)`.
- Test type: unit (fixture packages). Findings: NF-07, NF-17. Docs rows: Tools: the `//!` usage block of `upk_patch.rs`.

**Goal.** One command every K patch runs before it is built into a zip: proof that the patched package reopens, that the patch only appended and replaced what it says, and that every reference it wrote points at the right kind of object.

**Files.**

- New `crates/upk/src/patcher/verify.rs` (under 400 lines); one `pub mod verify;` line in `crates/upk/src/patcher/mod.rs`.
- `crates/upk/src/bin/upk_patch.rs`: a `verify` arm and one usage line; at most 50 added lines.
- New `crates/upk/src/patcher/tests/verify.rs` (under 300 lines) and its `mod verify;` line in `crates/upk/src/patcher/tests/mod.rs`.

**Contract.**

```rust
pub struct Expect { pub export: i32, pub class: Option<String> }   // 1-based; class by object name
pub struct VerifyReport { pub lines: Vec<String>, pub ok: bool }
/// Checks, in order: (1) both packages open; (2) the name and import tables of `patched` equal `stock`'s exactly; every stock export not in `touched` has an identical export-table entry; for a touched export only `serial_size` and `serial_offset` may differ from stock (the writer relocates a replaced export), and no other field of its entry may change;
/// (3) every stock export not in `touched` has
/// byte-identical data; (4) every touched or new export reparses with
/// `parse_tagged_properties_with_end`, and its bytes after `None` equal the stock tail
/// (new exports: no tail unless `Expect` allows it); (5) every object ref in a touched or
/// new export's properties (including inside arrays and structs) is in range, and matches
/// `Expect.class` when given; (6) `name_audit` strict passes.
pub fn verify(stock: &Package, patched: &Package, touched: &[i32], expect: &[Expect]) -> anyhow::Result<VerifyReport>;
```

- CLI: `upk_patch verify <stock.upk> <patched.upk> [--touched 12,40] [--expect <expect.json>]`. One line per check; exit non-zero on the first failure.

**Test.** `untouched_patch_verifies`; `changed_untouched_export_fails` (flip one byte of an export not in `--touched`); `reordered_name_table_fails`; `dangling_object_ref_fails`; `ref_to_wrong_class_fails`; `lost_native_tail_fails`. Revert proof: make check (3) return Ok; `changed_untouched_export_fails` fails.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk`; `... cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-upk verify`.

**Acceptance.** K14-1: the six tests pass and the revert proof fails as named. K14-2: `verify` on a K01 `set-properties` output of a fixture reports all six checks ok.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k14`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k14;`. First step: `git merge --ff-only npc-combat-master/k0-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p <crate>`, then `... cargo clippy -p <crate> --all-targets -- -D warnings`, then `... cargo nextest run -p <crate> <filter>`. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed under **Files**; `mod.rs` and `tests/mod.rs` take only their `mod` line. Another file needed -> return `blocked` naming it.
4. The patcher stays append-only and generic: no body, package or export index in `crates/upk/src/`.
5. Tests build packages with `crates/upk/src/patcher/tests/fixtures.rs`. No test reads a client file; nothing from `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA` is copied or committed.
6. Revert proof: revert the change, run the filter, restore; name the failing test.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. File caps: soft 500 lines, hard 700. Evidence classes and status labels per contract C2; results are `TEST ONLY / NOT TESTED LIVE`.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k14\.claude\reports\npc-combat-master\NM-K14-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K14 <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-K12 String and object-array property writes

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K0. Status: Ready once this amendment merges. Depends: none.
- Branch `npc-combat-master/k12-upk-str-objarray`, worktree `nm-k12` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k12-upk-str-objarray nm-k12`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): write string and object-array properties (NM-K12)`.
- Test type: unit (fixture packages). Findings: NF-17. Docs rows: Tools: the `//!` usage block of `upk_patch.rs` (the value list).

**Goal.** Audit ops O1 and O10 (part): `AnimationTreeName` is a `StrProperty`, and a new socket must be appended to a mesh's `Sockets` without dropping the existing ones.

**Files.**

- `crates/upk/src/patcher/property_write.rs`: three `PropertyEdit` variants and their match arms only (at most 40 added lines; the file stays under 460).
- New `crates/upk/src/patcher/property_values.rs` (under 250 lines): the encoders and the array read-modify-write; one `pub mod property_values;` line in `mod.rs`.
- New `crates/upk/src/patcher/tests/property_values.rs` (under 300 lines) and its `mod` line in `tests/mod.rs`.
- `crates/upk/src/bin/upk_patch.rs`: the value list in the `//!` block only.

**Contract.**

```rust
// new PropertyEdit variants (serde: {"Str": "SGW..."}, {"ObjectArray": [12, -3]}, {"ObjectArrayAppend": [41]})
Str(String),                 // StrProperty: i32 length including the NUL, ASCII bytes, NUL; non-ASCII -> error
ObjectArray(Vec<i32>),       // ArrayProperty of object refs, replaced whole
ObjectArrayAppend(Vec<i32>), // keeps the existing elements, appends; absent property -> inserted with these
```

- An existing property of another type is an error (as in K01). An `ObjectArray*` edit on an array whose elements are not 4-byte refs (element count times 4 plus 4 differs from the tag size) is an error.
- Bytes after the export's `None` (a native tail) are kept unchanged.

**Test.** `str_inserts_and_reparses`; `str_replaces_existing`; `str_non_ascii_is_an_error`; `object_array_append_keeps_existing`; `object_array_replace`; `object_array_on_struct_array_is_an_error`; `native_tail_survives_an_edit` (fixture export with bytes after `None`). Revert proof: make the append drop the old elements; `object_array_append_keeps_existing` fails.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk`; `... cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-upk property_values property_write`.

**Acceptance.** K12-1: the seven tests pass; the K01 `property_write` tests still pass. K12-2: `set-properties` accepts the three new JSON shapes.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K14 above, with `nm-k14` read as `nm-k12` and `NM-K14` as `NM-K12` in every path, command and return line. (Same wave, same crate, same lane; the brief quotes them.)

### NM-K15 Struct and struct-array property writes

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K0. Status: BlockedDependency. Depends: NM-K11 and NM-K12 merged into `k0-integration`.
- Branch `npc-combat-master/k15-upk-struct-write`, worktree `nm-k15` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k15-upk-struct-write nm-k15`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): write struct and struct-array properties (NM-K15)`.
- Test type: unit (fixture packages). Findings: NF-17, NF-07. Docs rows: Tools: the `//!` usage block of `upk_patch.rs`.

**Goal.** Audit ops O2, O4, O7, O8 and O9: write `BodyStances`, `BodyParticles`, `KismetData` and parent `Children` entries. In a cooked UE3 package a non-atomic struct is a run of tagged properties ending in `None`; an atomic struct (`Vector`, `Rotator`, `Color`) is raw. K11's layouts say which each struct is.

**Files.**

- `crates/upk/src/patcher/property_write.rs`: two `PropertyEdit` variants and arms (at most 30 added lines).
- New `crates/upk/src/patcher/struct_write.rs` (under 400 lines); its `pub mod` line in `mod.rs`.
- New `crates/upk/src/patcher/tests/struct_write.rs` (under 350 lines) and its `mod` line in `tests/mod.rs`.
- `crates/upk/src/bin/upk_patch.rs`: the value list in the `//!` block only.

**Contract.**

```rust
pub struct FieldEdit { pub name: String, pub array_index: i32, pub value: PropertyEdit }
pub struct DonorElement { pub export: i32, pub name: String, pub index: usize } // element of a same-named struct array
Struct { struct_name: String, base: Option<DonorElement>, fields: Vec<FieldEdit> },
StructArrayAppend { struct_name: String, base: Option<DonorElement>, elements: Vec<Vec<FieldEdit>> },
// Each element = the donor element's tagged fields (or none), with `fields` replacing or inserting by
// name + array_index, then `None`. Atomic structs: `Vector`, `Rotator` only, as raw fields X/Y/Z or
// Pitch/Yaw/Roll; any other atomic struct -> error naming it. The donor may be in this package only;
// a cross-package donor is copied first with NM-K13's clone, never by reference.
```

**Test.** `struct_array_append_two_elements_reparses`; `append_keeps_existing_elements`; `donor_element_fields_are_copied_then_overridden`; `struct_with_object_ref_field`; `vector_field_is_raw`; `unknown_atomic_struct_is_an_error`; `array_size_tag_matches_bytes`. Revert proof: drop the `None` after each element; `struct_array_append_two_elements_reparses` fails.

**Lane, in order.** `-p cimmeria-upk` fmt, clippy, `... cargo nextest run -p cimmeria-upk struct_write property_write`.

**Acceptance.** K15-1: the seven tests pass. K15-2: for each struct K11 lists with a donor, one test builds a fixture element with K11's field names and types and reparses it.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K14 above, with `nm-k14` read as `nm-k15` and `NM-K14` as `NM-K15` in every path, command and return line.

### NM-K16 Depends-table rewrite for packages with real depends lists

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K0. Status: BlockedDependency. Depends: NM-K11 merged into `k0-integration`.
- Branch `npc-combat-master/k16-upk-depends-rewrite`, worktree `nm-k16` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k16-upk-depends-rewrite nm-k16`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): add exports to packages with real depends lists (NM-K16)`.
- Test type: unit (fixture packages). Findings: NF-17, NF-07, NF-19. Docs rows: Engine: `docs/engine/upk-patcher-capabilities.md` (U11, U12, U23) and `docs/engine/ue3-package-format.md` (the patcher layout block); the `//!` layout block of `crates/upk/src/patcher/mod.rs`.

**Goal.** Audit ops O14 and O15 (U23). `PatchSession::finish` (`mod.rs:418-423`) refuses every new export when the depends table holds real lists, and every creature package read has them (Titan, AncientDrone, ScavDog, TwillaTree; `re/upk-patcher-capability-audit.md` § the depends gate). Rewrite the table instead: keep every stock list, append one list per new export, and let a caller add refs to any list.

**Format (ORIGINAL CLIENT VERIFIED, the audit's Titan read).** The table spans `depends_offset..total_header_size`, right after the export table (`open` checks this, `mod.rs:92-110`). It holds one list per export, in export order: an i32 count, then that many i32 object refs (1-based export, negative = import). Example: Titan node 1-based 13 -> [14, 16, 17].

**Files.**

- New `crates/upk/src/patcher/depends.rs` (under 200 lines); its `pub mod depends;` line in `mod.rs`.
- `crates/upk/src/patcher/mod.rs`: at most 45 changed lines, file under 545 lines. Remove the `depends_all_empty` field, its computation (`:115`) and the refusal (`:418-423`). Add a `depends_added: Vec<(i32, i32)>` field, `add_depends` and `depends_list`. Replace the depends write in `finish` (`:472-476`). Update the `[depends table]` line of the `//!` layout block (line 14).
- `crates/upk/src/patcher/tests/mod.rs`: delete `adding_an_export_to_a_package_with_real_depends_lists_is_refused` (`:801-811`; the refusal it pins is removed) and add `mod depends;`. Nothing else.
- New `crates/upk/src/patcher/tests/depends.rs` (under 250 lines), fixtures from `tests/fixtures.rs` (`Builder.depends`, `write_temp`).
- `docs/engine/upk-patcher-capabilities.md`: U23 Supported -> **yes**, the test names in Validation, Owner `NM-K16 (done)`. In U11 and U12, replace the U23 clause in Missing with `U23 (add_depends) for the new export's own list and its parent's`.
- `docs/engine/ue3-package-format.md`: the line `[depends table]      original bytes + one empty list per new export` becomes `[depends table]      stock lists + added refs + one list per new export (verbatim when nothing is added)`.

**Contract.**

```rust
// depends.rs
pub struct DependsTable { pub lists: Vec<Vec<i32>> }
impl DependsTable {
    /// One list per export: an i32 count, then that many i32 refs. Refuses a negative count,
    /// a list that runs past the end, and bytes left over after `export_count` lists.
    pub fn parse(bytes: &[u8], export_count: usize) -> Result<Self>;
    pub fn write(&self, out: &mut Vec<u8>);
}
// mod.rs, on PatchSession
/// Adds `dep` to the list of export `owner` (1-based, stock or new; 1..=export_count()).
/// `dep` must exist at call time: 1..=export_count() or -1..=-(import count). A ref the list
/// already holds (stock or added) is a no-op. Applied in `finish`, in call order.
pub fn add_depends(&mut self, owner: i32, dep: i32) -> Result<()>;
/// The list `finish` writes for `owner`: its stock list (empty for a new export) plus added refs.
pub fn depends_list(&self, owner: i32) -> Result<Vec<i32>>;
```

- `finish`: with no new export and no `add_depends` call, copy the stock span verbatim (today's behaviour). Otherwise parse the stock span with the stock export count, push one empty list per new export, apply the additions, and write the table.
- Generic: no package, body or export index in `crates/upk/src/`.

**Test** (`tests/depends.rs`). `stock_lists_parse_and_write_byte_equal`; `malformed_depends_table_is_refused` (negative count, list past the end, leftover bytes); `new_export_with_real_depends_gets_an_empty_list`; `add_depends_writes_parent_and_new_lists` (parent list = stock + the new ref; the new list = what was added; every other list byte-equal); `add_depends_duplicate_is_a_no_op_and_out_of_range_is_refused` (owner 0, owner past the end, dep 0); `all_empty_table_appends_empty_lists` (stock span + 4 zero bytes per new export). The existing `real_depends_lists_survive_a_replace_verbatim` and `a_depends_offset_that_is_not_the_end_of_the_export_table_is_refused` still pass. Revert proof: in `finish`, skip applying the additions; `add_depends_writes_parent_and_new_lists` fails.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk`; `... cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `... cargo nextest run -p cimmeria-upk patcher`.

**Acceptance.** K16-1: the six tests pass, the revert proof fails as named, and every other `patcher` test passes. K16-2: U23 reads **yes** with the six test names.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K14 above, with `nm-k14` read as `nm-k16` and `NM-K14` as `NM-K16` in every path, command and return line. Rule 3 also allows the `mod.rs` changes, the one deletion in `tests/mod.rs` and the two engine docs named under **Files**. Docs are CRLF: after writing one, run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`, then `git ls-files --eol <file>` must show `w/crlf`.

### NM-K13 Export creation and subtree clone in packages without a Level

- `Host: windows`. Agent: rust-gameserver-dev. Wave: K0. Status: BlockedDependency. Depends: NM-K11, NM-K15, NM-K16 merged into `k0-integration`.
- Branch `npc-combat-master/k13-upk-export-create`, worktree `nm-k13` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k13-upk-export-create nm-k13`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): create and clone exports in packages without a Level (NM-K13)`.
- Test type: unit (fixture packages). Findings: NF-17, NF-07. Docs rows: Tools: the `//!` usage block of `upk_patch.rs`.

**Goal.** Audit ops O3, O5, O7, O10 and O12: add AnimTree nodes and mesh sockets to a creature package, set their class, outer and archetype, append missing class imports, remap refs inside the new exports (structs and the extra object arrays included), record each new export's depends list and add its ref to its parent's list through NM-K16's `add_depends` (audit ops O14, O15), and wire them into their parents through K12 and K15 edits.

**Files.**

- New `crates/upk/src/patcher/export_create.rs` (under 450 lines); its `pub mod` line in `mod.rs`.
- `crates/upk/src/patcher/object_clone.rs`: only make the existing import and ref remap helpers `pub(crate)` (no behaviour change; at most 10 changed lines). The `Level` requirement of `clone_objects` stays for map clones.
- `crates/upk/src/patcher/property_remap.rs`: `OBJECT_ARRAYS` gains `Sockets` and `Children`, and struct fields are walked for refs (at most 40 changed lines).
- `crates/upk/src/bin/upk_patch.rs`: a `create-exports` arm and usage lines; at most 60 added lines.
- New `crates/upk/src/patcher/tests/export_create.rs` (under 400 lines) and its `mod` line in `tests/mod.rs`.

**Contract.**

```rust
pub enum ExportBody { CloneOf { export: i32 }, Properties(Vec<FieldEdit>) } // tagged props then None, no tail
pub struct NewExport { pub name: String, pub class: String /* e.g. "SGWAnim_SequenceListPlayer" */,
                       pub class_package: String /* import outer, e.g. "SGWGame" */,
                       pub outer: i32 /* 1-based export, 0 = package */, pub archetype: i32 /* 0 = class default */,
                       pub object_flags: u64, pub body: ExportBody,
                       pub depends: Vec<i32> /* its own depends list, 1-based refs */,
                       pub depends_parent: Option<i32> /* export whose list gains the new ref */ }
/// Appends one export (and its class import when absent). `CloneOf` copies the donor's data, remaps
/// its refs, and refuses a class whose data has a tail K11 did not mark copyable. Returns the new ref.
pub fn create_export(session: &mut PatchSession, spec: &NewExport) -> anyhow::Result<i32>;
/// Clones `root` and every export outered to it from `source` (another package, or the same one) under
/// `outer`; no Level needed. Returns the new refs in depth-first order.
/// Each clone's depends list is its source export's list (`source.depends_list`), mapped through the
/// same ref remap as its data; the caller adds the root's ref to its parent's list with `add_depends`.
pub fn clone_subtree(target: &mut PatchSession, source: &PatchSession, root: i32, outer: i32,
                     rename: Option<&str>) -> anyhow::Result<Vec<i32>>;
```

- CLI: `upk_patch create-exports <in> <out> --spec <exports.json> [--edits <edits.json>]`: creates the exports, then applies the K01/K12/K15 edits (which may name a new export by its `name`), then runs NM-K14's `verify` against `<in>` with every created and edited export as `touched`. Exit non-zero on the first error, writing nothing.

**Test.** `create_export_in_package_without_level`; `class_import_is_appended_once`; `clone_subtree_same_package_remaps_internal_refs`; `clone_subtree_from_donor_package_adds_imports`; `new_node_wired_into_parent_children` (K15 append); `socket_appended_to_sockets_keeps_mesh_tail`; `class_with_uncopyable_tail_is_refused`; `cli_runs_verify_and_fails_on_dangling_ref`; `new_export_depends_and_parent_list_are_written` (a fixture with real depends lists). Revert proof: skip the class-import append; `class_import_is_appended_once` and `clone_subtree_from_donor_package_adds_imports` fail.

**Lane, in order.** `-p cimmeria-upk` fmt, clippy, `... cargo nextest run -p cimmeria-upk export_create object_clone property_remap`.

**Acceptance.** K13-1: the nine tests pass and the existing `object_clone` tests still pass. K13-2: a fixture "creature package" with no `Level` gains a node export, a parent `Children` entry pointing at it and a socket, and `verify` reports ok.

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-9 of NM-K14 above, with `nm-k14` read as `nm-k13` and `NM-K14` as `NM-K13` in every path, command and return line; rule 3 also allows the `object_clone.rs` and `property_remap.rs` changes named under **Files** (`object_clone.rs` is 571 lines: add nothing beyond the visibility change).

### NM-K17 `verify` check 7: the depends table

- `Host: windows`. Agent: packet-coder. Wave: K0. Status: BlockedDependency. Depends: the wave K0 review pass-1 fix commit (N1-N4) on `k0-integration`. Added by [worknotes/waveK0.md](worknotes/waveK0.md) (wave review D1).
- Branch `npc-combat-master/k17-upk-verify-depends`, worktree `nm-k17` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/k17-upk-verify-depends nm-k17`), integration branch `npc-combat-master/k0-integration`.
- Commit subject: `feat(upk): verify checks the depends table (NM-K17)`.
- Test type: unit (fixture packages). Findings: NF-07, NF-17, NF-19. Docs rows: Engine: `docs/engine/upk-patcher-capabilities.md` (Baseline, U14, U23).

**Goal.** Audit ops O13 and O14 ("depends list count equals export count; untouched lists byte-equal; K14"). NM-K16 rewrites the depends table and NM-K13 queues refs into it, but `verify` has no depends check, so a creature-package patch has no tool proving its table. Add check 7 to `verify`; `create-exports` runs `verify`, so it gets the check too.

**Files.**

- New `crates/upk/src/patcher/verify_depends.rs` (under 160 lines); one `pub mod verify_depends;` line in `crates/upk/src/patcher/mod.rs`.
- `crates/upk/src/patcher/verify.rs`: at most 12 changed lines, file under 465: `use super::verify_depends;`; "Runs the six checks" -> "Runs the seven checks"; doc item `/// 7. the depends table holds one list per export, every stock list is a prefix of its patched list, and every added ref is in range and not repeated in its list.`; the steps array type `6` -> `7` and one entry `("7 depends", &|| verify_depends::check(stock, patched)),`.
- `crates/upk/src/patcher/tests/verify.rs`: the two `assert_eq!(report.lines.len(), 6, ...)` (`untouched_patch_verifies`, `set_properties_output_verifies`) become `7`. Nothing else.
- New `crates/upk/src/patcher/tests/verify_depends.rs` (under 250 lines) and its `mod verify_depends;` line in `crates/upk/src/patcher/tests/mod.rs`.
- `docs/engine/upk-patcher-capabilities.md`: Baseline rows `mod.rs` and `tests/mod.rs` and the soft-cap sentence get the new line counts (`(Get-Content <file>).Count` after your edit). U14: after `names load` in the Operation cell append `, depends table one list per export with every stock list a prefix of its patched list and added refs in range and not repeated (check 7)`; Validation `its own fixture tests` -> `fixture tests in patcher/tests/verify.rs and patcher/tests/verify_depends.rs`; Owner `NM-K14 (done)` -> `NM-K14 (done), NM-K17 (done)`. U23 Validation: `real-file reopen and U14 still owed to the first K patch` -> `U14 check 7 checks the written table (NM-K17); a real-file reopen and a U14 run on a real package pair are still owed to the first K patch`.

**Contract.**

```rust
// verify_depends.rs
/// Check 7 on raw depends spans (`depends_offset..total_header_size`). Ok = the summary line,
/// Err = the reason, the same shape as verify's other checks.
pub fn depends_lists(stock_span: &[u8], stock_exports: usize, patched_span: &[u8],
                     patched_exports: usize, patched_imports: usize) -> std::result::Result<String, String>;
/// `depends_offset..total_header_size` of `package.image()`; Err when the span is not inside the image.
pub fn depends_span(package: &Package) -> crate::error::Result<Vec<u8>>;
/// Check 7 for `verify`: both spans through `depends_span`, then `depends_lists` with
/// `stock.exports.len()`, `patched.exports.len()`, `patched.imports.len()`.
pub(super) fn check(stock: &Package, patched: &Package) -> std::result::Result<String, String>;
```

Rules of `depends_lists`, in this order (owner numbers 1-based; messages exact):

1. `DependsTable::parse(stock_span, stock_exports)` (from `patcher/depends.rs`; do not write a second parser). When it fails, pass only if `patched_span == stock_span`: `stock depends span (<n> bytes) is not one list per export; patched span byte-equal`; otherwise `Err("stock depends span is not one list per export (<parse error>) and the patched span differs")`.
2. `patched_exports < stock_exports` -> `patched has <p> exports, stock has <s>`.
3. `DependsTable::parse(patched_span, patched_exports)` fails -> `patched depends table: <parse error>` (this is the list-count-equals-export-count rule: lists that run past the end or bytes left over).
4. For each stock owner: `patched.lists[i].starts_with(&stock.lists[i])`, else `list <owner> does not start with its stock list (<len> refs)`.
5. Added refs: `patched.lists[i][stock_len..]` for a stock owner, the whole list for a new owner. Each must be in `1..=patched_exports` or `-(patched_imports)..=-1`, else `list <owner> added ref <r> out of range`; and must not occur earlier in the same patched list, else `list <owner> holds ref <r> twice`.
6. Ok: `<n> lists (<s> stock kept, <k> extended by <a> refs; <m> new with <b> refs)`.

**Test** (`tests/verify_depends.rs`; `fn span(lists: &[&[i32]]) -> Vec<u8>` builds a span with `DependsTable::write`).

- `appended_lists_and_added_refs_verify`: a Builder fixture as in `tests/verify.rs` (import -1 Texture2D, -2 Material; export 1 Texture2D data `[0xCD; 16]`; export 2 Material with `Diffuse` = 1, `None`, then `TAIL`) plus `b.depends.insert(1, vec![1])`. Through `PatchSession`, append export 3 exactly as `untouched_patch_verifies` does (`ensure_name_with_flags("None"...)`, a `Mat2` name, data `[none, 0]`), then `add_depends(2, 3)` and `add_depends(3, -1)`; `finish`. `verify(stock, patched, &[], &[])`: ok, 7 lines, line 7 starts `check 7 depends: ok,` and contains `1 extended by 1 refs` and `1 new with 1 refs`.
- `replaced_stock_ref_fails_at_check_7`: two Builder fixtures identical but for `depends.insert(1, vec![1])` (stock) and `depends.insert(1, vec![-1])` (patched); same span length, so checks 1-6 pass. `verify(.., &[], &[])`: not ok, 7 lines, the last starts `check 7 depends: FAILED` and contains `list 2`.
- `unchanged_table_passes` (direct): `depends_lists(&span(&[&[], &[1, 3]]), 2, <same>, 2, 1)` is Ok.
- `dropped_stock_ref_fails` (direct): stock `[[], [1, 3]]`, patched `[[], [1]]` -> Err contains `list 2 does not start`.
- `list_count_not_export_count_fails` (direct): patched span of 2 lists with `patched_exports` 3, and of 4 lists with 3 -> both Err starting `patched depends table`.
- `added_ref_out_of_range_fails` (direct, stock 2 exports, patched 3 exports and 1 import): new list `[4]`, `[0]` and `[-2]` -> each Err contains `out of range`.
- `repeated_added_ref_fails` (direct): stock `[[1]]`, patched `[[1, 1]]` -> Err contains `twice`.
- `unparseable_stock_span_must_stay_byte_equal` (direct): stock span `(-1i32).to_le_bytes()` with 1 export; the same bytes as patched -> Ok containing `byte-equal`; `0i32` bytes as patched -> Err.

Revert proofs (revert, run the filter, restore; name the failing test): (a) make rule 4 always pass; `replaced_stock_ref_fails_at_check_7` and `dropped_stock_ref_fails` fail. (b) remove the `"7 depends"` step from `verify`; `replaced_stock_ref_fails_at_check_7` fails.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-upk -- --check`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk patcher`. The whole `patcher` filter runs because NM-K13's `create-exports` tests now pass through check 7.

**Acceptance.** K17-1: the eight tests pass and both revert proofs fail as named. K17-2: every other `patcher` test passes unchanged; if a K13 or K16 test now fails at check 7, return `blocked` naming the test and its check-7 line (that is a writer defect for a ruling, not something to fix here). K17-3: U14 and U23 read as above; the Baseline counts match `(Get-Content <file>).Count`.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k17`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k17;`. First step: `git merge --ff-only npc-combat-master/k0-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground, with the three commands above. Never type `cargo` without the lane. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then `blocked`.
3. Edit only the files under **Files**. `mod.rs` and `tests/mod.rs` are over the soft cap and take only their one `mod` line. Another file needed -> return `blocked` naming it.
4. The patcher stays generic: no body, package or export index in `crates/upk/src/`. Reuse `DependsTable` from `patcher/depends.rs`.
5. Tests build packages with `crates/upk/src/patcher/tests/fixtures.rs` (`Builder`, `write_temp`). No test reads a client file; nothing from `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA` is copied or committed.
6. Docs are CRLF. After editing the engine doc run `$p='C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k17\docs\engine\upk-patcher-capabilities.md'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))` (absolute path), then `git ls-files --eol docs/engine/upk-patcher-capabilities.md` must show `w/crlf`. Never touch a `<!-- gen:NAME -->` block.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. File caps: soft 500 lines, hard 700. Results are `TEST ONLY / NOT TESTED LIVE`; the doc text says unit-tested on synthetic packages.
9. Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k17\.claude\reports\npc-combat-master\NM-K17-coder.md` (sections: Summary, Changes, Checks run with results, Revert proof, Open items). Return exactly one line: `NM-K17 <done|blocked|failed> <commit-sha|-> <report-path>`.

## Wave V0: early one-shot route probe (D-NM28)

Two packets. Integration branch `npc-combat-master/v0-integration`, worktree `nm-v0-int`, cut from `origin/main` once wave C1 (NM-C01) has merged. Merge order: NM-C14a, then NM-V00. One docs-and-seed PR. D-NM28 was approved 2026-11-30, so NM-V00 is BlockedDependency only on NM-C14a merged into this branch and the user's yes at run time. NM-C14a's rows are the ScavDog and Lenny part of NM-C14.

### NM-C14a One-shot route rows for ScavDog and Lenny (probe)

- `Host: windows`. Agent: packet-coder. Wave: V0. Status: BlockedDependency. Depends: NM-C01 merged (wave C1).
- Branch `npc-combat-master/c14a-oneshot-probe-rows`, worktree `nm-c14a` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/c14a-oneshot-probe-rows nm-c14a`), integration branch `npc-combat-master/v0-integration`.
- Commit subject: `feat(seed): ScavDog and Lenny attacks through superAbilityGeneral (NM-C14a)`.
- Test type: live-DB. Findings: NF-07, NF-08. Docs rows: none (seed comments carry the evidence).

**Contract excerpt (`re/oneshot-route.md` § 4, STRONGLY INFERRED).** Event 1001 (`Ability_End`), `kismet_script_name = KIS-abilities_human.KIS-superAbilityGeneral`, NVPs: template 76 `animMode=1`, `oneShotAnim=sAttack1`, `one_shot_anim=sAttack1`; template 73 `animMode=1`, `oneShotAnim=sMAttack1`, `one_shot_anim=sMAttack1`. No other NVP (`pfx1`, `sfx1`, `weaponType` and the rest stay unset). Ids from NM-C14's block (contract C3): event sets 1624 (ScavDog) and 1625 (Lenny), sequences 3134 and 3135; NM-C14 keeps these rows and takes 1626-1631 and 3136-3141 for the rest.

**Files.**

- `db/resources/Events/Seed/creature_v2_events.sql` (70 lines): a `-- NM-C14a` block with the two event sets, two sequences, their `event_sets_sequences` rows and the six `sequences_nvp` rows, each preceded by a `-- STRONGLY INFERRED (NM-C01): ...` comment like the existing rows.
- `db/resources/Entities/Seed/npc_ability_presentation.sql`: the `(76, 1433)` row's `event_set_id` 1600 -> 1624 and the `(73, 1433)` row's 1612 -> 1625, each comment line updated to cite NM-C14a. Sets 1600 and 1612 stay in the seed, unused unless a creature rolls back under the NM-V00 outcome (its `event_set_id` returns to the standby set).
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/corrective/scavdog.rs` (110 lines): update `live_db_scavdog_mob_strike_binds_set_1600` to the new binding (rename it `..._binds_set_1624`), and add `live_db_lenny_mob_strike_binds_set_1625` with the sequence's script name and three NVPs asserted.
- `crates/cell/src/cell/service/tests/npc_ai/debug_area_combat/roster/presentation.rs` (217 lines): only assertions that pin `(73, 1433) -> 1612` or `(76, 1433) -> 1600`, if any; the set-1612 and set-1600 resolution assertions stay.

**Steps.** 1. Add the rows. 2. Update and add the tests. 3. Run the lane. 4. Revert proof: restore 1600 in the presentation seed, run the filter (the ScavDog test fails), restore.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-cell`; `... cargo clippy -p cimmeria-cell --all-targets -- -D warnings`; `pwsh tools/build-lane/live-db-test.ps1 scavdog`; `pwsh tools/build-lane/live-db-test.ps1 presentation`. A skipped live-DB test is not a pass.

**Acceptance.** C14a-1: both bindings resolve to the new sets, and each set's event 1001 is the new sequence with exactly three NVPs. C14a-2: the revert proof fails as named.

**Rules (inlined; they replace CLAUDE.md for this packet).**

1. Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14a`. PowerShell only (never Bash). Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-c14a;`. First step: `git merge --ff-only npc-combat-master/v0-integration`; if it is not a fast-forward, return `blocked`.
2. Compiling cargo runs only through the lane, in the foreground (commands above). Never type `cargo` without the lane. At most 5 reruns per check, then `blocked`.
3. Edit only the files listed. Another file needed -> return `blocked` naming it.
4. Seeds under `db/resources/` are the source of truth. Never write a `db/scripts/*.sql` migration or a one-off UPDATE. The live-DB lane reloads your worktree database (`sgw_nm_c14a`) from the seeds.
5. No damage, Health, cooldown or level change. Use only the ids above; a collision on main -> `blocked`.
6. Revert proof as in Steps; name the failing test in the commit body.
7. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the subject above and the attribution lines from your brief; add files by explicit path.
8. Results are `TEST ONLY / NOT TESTED LIVE`. Return exactly one line: `NM-C14a <done|blocked|failed> <commit-sha|-> -`, with `reason=`, `at=` and `not_run=` suffixes per the packet-coder contract.

### NM-V00 Focused lab probe: the one-shot route on ScavDog and Lenny

- `Host: windows`. Agent: orchestrator-run lab session (lab-uat skill). Wave: V0. Status: BlockedDependency (D-NM28 APPROVED 2026-11-30; the user's yes at run time). Depends: NM-C14a merged into `v0-integration`.
- Branch `npc-combat-master/v00-oneshot-probe`, worktree `nm-v00` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/v00-oneshot-probe nm-v00`), integration branch `npc-combat-master/v0-integration`.
- Commit subject: `docs(analysis): lab probe V00, creature one-shot route (NM-V00)`.
- Test type: lab (live client). Findings: NF-07, NF-08, NF-09. Docs rows: Analysis: `docs/analysis/npc-combat-master/lab/nm-v00-results.md` (new, under 250 lines).

**Goal.** Before NM-C14 applies the route to Carnosaur and Rhinolion, prove or refute it on ScavDog 76 (`sAttack1`) and Lenny 73 (`sMAttack1`, the control) with a server built from `v0-integration` and a stock client.

**Steps.** In the Debug Area (world 1300), let each body attack the player at least 10 times, and grade one row per item. Every row records both bodies:

- V00-1: the body's own attack clip plays (ScavDog `sAttack1`, Lenny `sMAttack1`).
- V00-2: it plays on every one of 10 consecutive attacks (count the misses).
- V00-3: the `Playback` node is the one that plays. Evidence: a non-freezing x64dbg logging breakpoint on the tree search `FUN_00dcf220` (fast resume off), if the x64dbg MCP is up and the user agrees; else `Test blocked` and graded visually only (STRONGLY INFERRED).
- V00-4: the clip name that reaches the node (same breakpoint, or `FUN_00d02140`'s NVP read); else `Test blocked`.
- V00-5: `animMode=1` and the NVPs take effect: the clip changes when the sequence fires, and the server's NM-A01 trace row names sequence 3134 or 3135.
- V00-6: no humanoid animation plays on either body.
- V00-7: no weapon recoil and no camera shake or kick on the player.
- V00-8: no firearm sound or muzzle effect.
- V00-9: action begin and end: the attack starts once per cast and the body returns to idle or run after it (no stuck pose).
- V00-10: interruption and death: kill the body mid-attack (and stun or root it if the Debug Area has the ability) -> the attack stops and the death clip plays.
- V00-11: damage and animation stay in sync: the damage row lands within 100 ms of the clip's contact frame (packet tap against the screen recording).
- V00-12: AMBRat 74 is not probed (no attack clip; NM-C03 searches for one, contract C15).

**Outcome (per creature; a campaign-internal decision, no owner call).** A creature keeps the one-shot route only if every one of its own gates passes: V00-1, 2, 6, 7, 8 and 9 on its body. A creature that fails any of them rolls back to its standby route: the `(76, 1433)` row's `event_set_id` returns to 1600 (ScavDog) or the `(73, 1433)` row's to 1612 (Lenny), and the matching `oneshot-route.md` § 5 Standby rows move to NM-K05's main table (D-NM10, approved) through an NM-G05 cut. Examples: both bodies pass, both keep the route; ScavDog passes and Lenny fails V00-1, 2 or 9, ScavDog keeps 1624 and Lenny rolls back to 1612; both fail, both roll back. Carnosaur and Rhinolion have no probe of their own, so NM-C14 applies the route to them only when both ScavDog and Lenny pass; otherwise they stay on the standby route. The architect records the per-creature outcome in the ledger.

**Acceptance.** V00-A: every row graded with evidence, or `Test blocked` with the reason. V00-B: the header follows contract C14 (server commit of `v0-integration`, host, client build, "stock client, no campaign patch").

**Rules (inlined; they replace CLAUDE.md for this packet).** Rules 1-10 of NM-V01 in [work-packets-v.md](work-packets-v.md), with `nm-v01` read as `nm-v00`, `v1-integration` as `v0-integration` and `NM-V01` as `NM-V00` in every path, command and return line, and one change to rule 2: this run is approved only when README § Decisions shows D-NM28 Decided (owner), and the brief also quotes the user's run-time yes with its time; without both, return `blocked lab-not-approved`.
