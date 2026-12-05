# Wave KV ruling: wave KVF packets, closure paths, consumer unblocking

Architect ruling on `.claude/reports/npc-combat-master/waveKV-review-1.md` (verdict `decision`, items D1 and D2), 2026-11-30. Reviewed tree: `npc-combat-master/kv2-integration` at `9423c78d1`. D3 to D6 belong to the orchestrator and are not ruled here. Evidence class: the KV records are ORIGINAL CLIENT VERIFIED (export read) input, TEST ONLY / NOT TESTED LIVE output; nothing in this ruling was run on a client.

No BlockedDecision. Every item below is a re-spec, a fix packet, a rerun packet or a Known limitation. D-NM33 (the K18 gate) is an architect decision, so the gate refinement in § Consumer unblocking needs no owner call.

## Rulings

| Item | Row | Ruling | Packet |
|---|---|---|---|
| D1 (a), finding 1 of NM-K18f | U9, U10 (Actors), U14 | Fix packet, copied from `worknotes/NM-K18f.md` | NM-K18-FU14 |
| D1 (a), finding 2 of NM-K18f | U10 (SequenceObjects) | Fix packet, copied from `worknotes/NM-K18f.md` | NM-K18-FU10 |
| D1 (b), e-branch first failure | U12, U15 | Fix packet: the remapper passes named scalar arrays (`TargetWeight`). The rerun is expected to fail again, on the sibling ref | NM-K18-FU15 |
| D1 (b), e-branch second failure (predicted) | U12 (branch), U15 (Children) | Fix packet: `clone-subtree --map`, so a branch node can point at a sibling cloned earlier or at a stock export | NM-K18-FU12 |
| D1 (c), U2 Byte not run | U2 | (a) Rerun. The "enum name readable" precondition in the K18b spec was an architect spec error: an Epic 486 byte tag carries no enum name, and the writer accepts `enum_name` but never writes it (`property_write.rs:38-40`). No enum name is needed. | NM-K18-FU2 |
| D1 (c), U6 changed-value proof | U6 | Yes to candidate NM-K18-FU6, scoped to one docs-only rerun (cell ref 19, `Dynamic` to false). A failed readback is recorded `failed`, and the code fix goes to a later ruling. | NM-K18-FU6 |
| D1 (c), U15 Sockets and Children remap inside a clone | U15 | Children: (a) rerun, closed by the NM-K18-FU12 run `e-branch-map`. Sockets: (b) Known limitation (see § U15). | NM-K18-FU12 |
| D2, merge-order hazard | - | FU14, FU10, FU15 and FU12 run one at a time, in that order. Each is cut from `kvf-integration` only after the one before it has merged. FU2 and FU6 run in parallel with FU14. | - |
| Wave close | README, engine-doc header | One small docs packet records the KVF results in the validation README and in the engine-doc `Last verified against` line | NM-K18h |

### U15: the Sockets half is a Known limitation

No stock package can carry a Sockets remap inside a clone. Only a `SkeletalMesh` holds `Sockets` (twilla #191), and `clone_plain` refuses a SkeletalMesh's post-property tail. `tail_copies_verbatim` (`object_clone.rs:333`) accepts only up to 8 zero bytes, or an empty StaticMeshComponent LOD list. That refusal is correct: a mesh tail holds refs the cloner does not remap.

The remap code itself is not unproven. `Sockets` goes through the same name-keyed `OBJECT_ARRAYS` branch of `rewrite_array` as `SequenceObjects`, and k18f `f-seq` verified that branch on a real copy. A creature restoration adds sockets with `set-properties` `ObjectArrayAppend` (U5, verified by c-sockets) and never by cloning a mesh.

Consumer re-spec: NM-K02, K03, K04, K05, K07 and K08 must not clone a SkeletalMesh or anything outered to one. The architect writing each spec-at-gate states this in its edit list. None of their current specs does it, so no consumer changes today.

The U15 cell after FU12 ends with: `Sockets: not run on a copy, Known limitation (only a SkeletalMesh holds Sockets and clone refuses its mesh tail; the same OBJECT_ARRAYS branch is verified by k18f f-seq)`.

## Wave KVF

**Integration branch.** `npc-combat-master/kvf-integration`, worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-kvf-int`. It is cut from `origin/main` after the KV PR merges. The wave ships as **one PR**.

**Merging.** Ops merges each packet branch into the integration branch with `merge --no-ff` once its packet review passes. A packet worktree is retired as soon as its branch has merged into `kvf-integration`.

**Wave review.** One wave-boundary review covers all seven packets.

| Order | Packet | Title | Agent | Kind | Tokens | Cut when | Worktree / branch |
|---|---|---|---|---|---|---|---|
| 1 | NM-K18-FU14 | `verify` accepts a Level actor-list splice | packet-coder | code + rerun | ~40k | `kvf-integration` exists | `nm-kvf-fu14` / `npc-combat-master/kvf-fu14-verify-level` |
| 2 | NM-K18-FU2 | Byte write on a real Twilla copy | packet-coder | docs + rerun | ~20k | `kvf-integration` exists (parallel with FU14) | `nm-kvf-fu2` / `npc-combat-master/kvf-fu2-byte` |
| 3 | NM-K18-FU6 | Changed-value struct write on a real cell copy | packet-coder | docs + rerun | ~20k | `kvf-integration` exists (parallel with FU14) | `nm-kvf-fu6` / `npc-combat-master/kvf-fu6-struct-value` |
| 4 | NM-K18-FU10 | clone-objects registers every cloned root Kismet object with its parent sequence | packet-coder | code + rerun | ~40k | FU14 merged | `nm-kvf-fu10` / `npc-combat-master/kvf-fu10-kismet-attach` |
| 5 | NM-K18-FU15 | The remapper passes named scalar arrays | packet-coder | code + rerun | ~35k | FU10 merged | `nm-kvf-fu15` / `npc-combat-master/kvf-fu15-scalar-arrays` |
| 6 | NM-K18-FU12 | `clone-subtree --map` | packet-coder | code + rerun | ~40k | FU15 merged, and its rerun failed on `which is not being cloned` | `nm-kvf-fu12` / `npc-combat-master/kvf-fu12-subtree-map` |
| 7 | NM-K18h | Record the KVF results | packet-coder | docs only | ~15k | 1 to 6 merged | `nm-kvf-k18h` / `npc-combat-master/kvf-k18h-record` |

**Merge order.** FU14, FU2, FU6, FU10, FU15, FU12, NM-K18h. FU2 and FU6 edit engine-doc rows U2 (line 46) and U6 (line 50) and their own records, k18b and k18c. FU14 edits rows U9, U10 and U14 (lines 53, 54 and 58) and k18f. Unchanged lines separate all of these, so the three merge cleanly in any order.

**Shared files.** FU14, FU10, FU15 and FU12 all edit the U9 to U15 cells and the k18e or k18f tables, and FU10 and FU15 both change `rewrite_array`. That is why they run one at a time.

**What no packet touches.** No packet 1 to 6 touches the validation README (`re/upk-real-validation/README.md`), engine-doc line 3, or any ledger or status file. NM-K18h owns the first two; the orchestrator owns the rest.

**FU15 to FU12 gate.** If the FU15 rerun fails on any line other than one containing `which is not being cloned`, the orchestrator sends it to the architect before cutting FU12.

### KVF rules R1-R10 (inlined; they replace CLAUDE.md for every KVF packet)

Each packet names its worktree `<wt>`, its id `<id>` and its record `<rec>`. Substitute them word for word.

1. **Where and how.** Work only in `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>` and in the packet's scratch folder under `C:\Users\Steve\AppData\Local\Temp\nm-k18\`. Use PowerShell only, never Bash. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. First step: `git merge --ff-only npc-combat-master/kvf-integration`. If it is not a fast-forward, return `blocked`.
2. **Lane only.** Compiling cargo runs only through the lane, in the foreground. Never type `cargo` without `pwsh tools/build-lane/lane.ps1` in front of it. Read the lane summary; never rerun only to see output. At most 5 reruns per check, then return `blocked`.
   - Code packets run, in order:
     - `pwsh tools/build-lane/lane.ps1 cargo fmt -p cimmeria-upk -- --check`
     - `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-upk --all-targets -- -D warnings`
     - `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk`
   - Every packet then builds the tools: `pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info` (KV-2).
3. **Offline only.** Never use the lab or any `cimmeria-lab` or `lab-server` tool, and never start SGW.exe. Never write, rename or delete anything under `C:\Users\Steve\source\projects\SGW`.
   - Setup (KV-1): copy the stock package from `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC\` into `<scratch>\stock\`, and check its size and sha256 against `work-packets-k18.md` KV-1. Copy the two built exes into `<scratch>\bin` and hash them.
   - Run form (KV-4): `& "$s\bin\upk_patch.exe" <args> *> "$s\log\<run-id>.txt"; "exit $LASTEXITCODE"`. Read logs with Grep only.
   - Ref numbering: refs are 1-based in edits, `--touched`, `--root`, `--outer` and `--depends-parent`. Indices are 0-based in `clone-objects --roots`, `clone-objects --map` and `upk_info --properties`.
4. **Files.** Edit only the files under the packet's **Files**. `tests/mod.rs` (837 lines, a recorded cap exception) takes only its one new `mod` line. If you need another file, return `blocked` naming it.
5. **Tests.**
   - Tests build packages with `crates/upk/src/patcher/tests/fixtures.rs` (`Builder`, `write_temp`, `temp_path`). No test reads a client file, and nothing from `C:\Users\Steve\source\projects\SGW` is copied or committed.
   - A fix needs a test that fails when the fix is reverted. Prove it: revert the fix, run the lane nextest, see the named test fail, and restore.
   - The patcher stays generic: no body, package or export index goes into `crates/upk/src/`.
6. **No client bytes** in the repo, the record or the report (KV-5). That means no `Byte([..])`, `Array([..])` or `data: [..]` contents. Record refs, counts, names, sizes and hashes only. Edit JSON you wrote is not client bytes; record it verbatim.
7. **Docs are CRLF.** After editing a doc, run `$p='<absolute path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. After `git add`, `git ls-files --eol <file>` must show `w/crlf`. Never touch a `<!-- gen:NAME -->` block. `docs/engine/upk-patcher-capabilities.md` stays under 140 lines.
8. **Commits.** No `git stash`, no `git worktree prune`, no push, no amend, no rebase. One commit with the packet's subject and the attribution lines from your brief. Add files by explicit path. Before committing, `git status --porcelain` lists only the packet's files.
9. **Results.** A failed run is a result. Record it with its exact failing line, quoted, and go on. Never patch beyond the packet or retry with other arguments. Results are `TEST ONLY / NOT TESTED LIVE`, and a cell says only what the record says.
10. **Report.** Write the report to `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>\.claude\reports\npc-combat-master\<id>-coder.md`, with sections Summary, Changes, Checks run with results, Revert proof, and Open items. Return exactly one line: `<id> <done|blocked|failed> <commit-sha|-> <report-path>`.

**Record rows (KV-5).** A rerun row goes at the end of the record's Results table, under the header `| Run | Row | Package | Command (paths as stock/ and out/) | Exit | verify | audit-names --strict | Readback | Verdict |`. Its verdict is `verified on copies`, `failed: <check or error>` or `not run: <reason>`. Every new JSON input also goes verbatim into the record's JSON section. The record's Setup table gains one line per packet: worktree HEAD, both exe hashes, scratch folder, stock hashes before and after, and the original's hash after.

## NM-K18-FU14 `verify` accepts a Level actor-list splice

Copied from `worknotes/NM-K18f.md` finding 1, unchanged in substance.

**NM-K18-FU14, `verify` accepts a Level actor-list splice.** Wave KVF, packet-coder, `Host: windows`, crate `cimmeria-upk`, about 40k tokens.

- **Code.**
  - In `crates/upk/src/patcher/host_splice.rs`, factor the actor-array read out of `splice_level_actors` into `pub(super) fn read_level_actors(data: &[u8], props_end: usize) -> Result<(i32, Vec<i32>, usize)>` (owner, refs, the byte offset where the list ends), and use it there.
  - In `crates/upk/src/patcher/verify.rs` `tails()`, handle a touched stock export whose stock class is `Level`: read the actor array at the tail start of both the stock and the patched export. It passes only when all four hold:
    - the owner is unchanged;
    - the patched list starts with the stock list, unchanged;
    - every appended ref is a new export (a ref above the stock export count);
    - the bytes after the list equal the stock bytes after the list.
  - On a pass, the check-4 line adds `Level <ref> actor list <a> -> <b>`. Every other touched export keeps today's byte-for-byte rule and message. `--expect` stays new-exports-only.
- **Tests.** Add new `crates/upk/src/patcher/tests/verify_level.rs`, under 200 lines, plus 1 `mod` line in `tests/mod.rs`. `tests/mod.rs` is already 837 lines, a recorded cap exception as in NM-K18d. Use `fixtures::level_package`, `target_package` and `clone_actors`:
  - (a) A clone into a level, then `verify --touched <level>`, passes. This fails today at check 4.
  - (b) A level whose tail byte after the list changed fails check 4.
  - (c) An appended ref that is a stock export fails check 4.
  - Revert proof: drop the Level branch, and (a) fails.
- **Real-copy rerun.**
  - Do KV-1 setup in `C:\Users\Steve\AppData\Local\Temp\nm-k18\fu14` (cell package) and the KV-2 build.
  - Run the `f-actor` command from `k18f-level.md` unchanged, then `verify stock\<p> out\f-actor.umap --touched 60`, `audit-names --strict` and the same readback.
  - Append a row `f-actor (NM-K18-FU14 rerun)` to the `k18f-level.md` Results table.
  - Then update the U9, U10 and U14 `Real client copy (NM-K18)` cells and the U14 Limits text in `docs/engine/upk-patcher-capabilities.md`.

Completion for wave KVF:

- **Worktree:** `<wt>` = `nm-kvf-fu14`, `<id>` = `NM-K18-FU14`, `<rec>` = `k18f-level.md`.
- **Files:**
  - `crates/upk/src/patcher/host_splice.rs` (169 lines)
  - `crates/upk/src/patcher/verify.rs` (424 lines; stay under 470)
  - `crates/upk/src/patcher/tests/verify_level.rs` (new)
  - `crates/upk/src/patcher/tests/mod.rs` (one line)
  - `docs/analysis/npc-combat-master/re/upk-real-validation/k18f-level.md`
  - `docs/engine/upk-patcher-capabilities.md` (rows U9, U10 and U14 only)
- **Cells:**
  - U14's cell drops the `failed: check 4 ...` lead when the rerun is `verified on copies`.
  - The U9 and U10 cells keep the f-seq-leaf `failed` text; FU10 owns that.
- **Commit:** `fix(upk): verify accepts a Level actor-list splice (NM-K18-FU14)`.
- **Rules:** R1-R10.

## NM-K18-FU10 clone-objects registers every cloned root Kismet object with its parent sequence

Copied from `worknotes/NM-K18f.md` finding 2, unchanged in substance.

**NM-K18-FU10, clone-objects registers every cloned root Kismet object with its parent sequence.** Wave KVF, packet-coder, `Host: windows`, crate `cimmeria-upk`, about 40k tokens. Cut it after NM-K18-FU14 merges into `kvf-integration`, because both packets edit the same record and engine-doc rows.

- **Code.**
  - In `crates/upk/src/patcher/object_clone.rs` (597 lines; stay under 620), a non-Actor, non-Component root whose new outer's class is `Sequence` is appended to that outer's `SequenceObjects` with `append_object_array_ref`, the same way Sequence roots are today. Roots whose outer is not a `Sequence` are unchanged.
  - In `crates/upk/src/patcher/property_remap.rs:142-146`, when the inner error says `which is not being cloned`, return it unchanged instead of wrapping it as "not a tagged struct".
  - In `crates/upk/src/bin/upk_patch.rs:244`, print `object ref {r} attached to SequenceObjects of ref {parent+1}`. Today the parent prints as a 0-based index after the word "export", which is the K18f numbering trap. Grep the tests for the old text and update it.
- **Tests.** Add new `crates/upk/src/patcher/tests/clone_kismet_attach.rs`, plus 1 `mod` line (the same cap exception), on `fixtures::rig_package`:
  - (a) Clone a lone SeqVar with its parent mapped to itself. The parent's `SequenceObjects` ends with the new ref. This fails today.
  - (b) Clone an op whose `OutputLinks` reach an op that is not cloned. The error contains `which is not being cloned` and does not contain `is not a tagged struct`. This fails today.
  - Revert proof: each one.
- **Real-copy rerun.**
  - Do KV-1 and KV-2 in `...\nm-k18\fu10`.
  - Run `clone-objects stock\<p> stock\<p> out\f-seq-leaf.umap --roots 218 --map 210:210`, then `verify ... --touched 211`, `audit-names --strict`, and the readback `--properties 210`. `SequenceObjects` goes from 10 to 11 entries, ending with 435.
  - Append the row `f-seq-leaf (NM-K18-FU10 rerun)` and update the U9 and U10 cells.

Completion for wave KVF:

- **Worktree:** `<wt>` = `nm-kvf-fu10`, `<id>` = `NM-K18-FU10`, `<rec>` = `k18f-level.md`.
- **Files:**
  - `crates/upk/src/patcher/object_clone.rs`
  - `crates/upk/src/patcher/property_remap.rs` (only lines 142-146)
  - `crates/upk/src/bin/upk_patch.rs` (484 lines; stay under 500)
  - any test file holding the old `attached to SequenceObjects of export` text
  - `crates/upk/src/patcher/tests/clone_kismet_attach.rs` (new)
  - `crates/upk/src/patcher/tests/mod.rs` (one line)
  - `docs/analysis/npc-combat-master/re/upk-real-validation/k18f-level.md`
  - `docs/engine/upk-patcher-capabilities.md` (rows U9 and U10 only)
- **Commit:** `fix(upk): clone-objects attaches every cloned Kismet root to its sequence (NM-K18-FU10)`.
- **Rules:** R1-R10.

## NM-K18-FU15 The remapper passes named scalar arrays

Wave KVF, packet-coder, `Host: windows`, crate `cimmeria-upk`, about 35k tokens. Cut it after NM-K18-FU10 merges into `kvf-integration`: FU10 changes the struct-loop wrapper in `rewrite_array`, and this packet adds a branch above it.

**Why.** k18e `e-branch` (`clone-subtree ... --root 17 --outer 41 --rename K18Branch --depends-parent 41`) exits 1 with this error:

`cannot remap property TargetWeight (ArrayProperty, 8 bytes): ... element 0 is not a tagged struct and TargetWeight is not a known object array`

`TargetWeight` on an AnimNodeBlendList is an array of floats. It holds no names or refs, so its bytes may copy through. The tag carries no element type, so an 8-byte array of count 1 could equally be one object ref. The module rule ("every field this module does not positively understand is an error") therefore allows only a pass-through **by property name with a fixed element width**, the same pattern `GUID_ARRAYS` uses. A general "skip any array that does not parse" is refused: it would copy stale object refs silently.

**Code: `crates/upk/src/patcher/property_remap.rs`** (315 lines; stay under 345).

- Next to `GUID_ARRAYS`, add a doc comment and a constant:
  - The comment: `/// Arrays of plain numbers (no names, no refs), by property name and element width in bytes. Observed: AnimNodeBlendList.TargetWeight (one f32 per child).`
  - The constant: `const SCALAR_ARRAYS: [(&str, usize); 1] = [("TargetWeight", 4)];`
- In `rewrite_array`, put a new branch right after the `GUID_ARRAYS` branch and before `let mut pos = 4;`. If `prop_name` is on `SCALAR_ARRAYS` with width `w`:
  - return `Ok(())` when `value.len() == 4 + count * w`;
  - otherwise return `Err(UpkError::Parse(format!("{prop_name} is not {w} bytes per element")))`.
- Change nothing else in the file; FU10's lines 142-146 stay as FU10 left them.
- Update the `OBJECT_ARRAYS` doc comment's last clause to read `any other non-struct array that is not on SCALAR_ARRAYS or GUID_ARRAYS is an error`.

**Tests: new `crates/upk/src/patcher/tests/remap_scalar_arrays.rs`** (under 150 lines), plus 1 `mod` line in `tests/mod.rs`.

- Package shape: build it with `Builder`, following `tests/subtree_verified.rs` `tree_package`:
  - [1] Parent (class import `Sequence`);
  - [2] Root, outer 1, with a `TargetWeight` array and a `None`;
  - [3] Child, outer 2.
- Building a float array: there is no helper. Write `b.tag(&mut root, "TargetWeight", "ArrayProperty", 4 + 4 * n)`, then `Builder::i32s(&mut root, &[n])`, then each `f32::to_le_bytes`.
- Reading values back: copy the private helper `tag_value` from `tests/export_create.rs` (lines 103-109) into the new file. Do not make it shared.
- The tests:
  - (a) `TargetWeight` count 1 (one float, 8-byte value). `clone_subtree(&mut target, &source, 2, 1, None)` succeeds. After `target.finish()` and a reopen, the clone's `TargetWeight` value bytes equal the source's. This fails today with `is not a known object array`.
  - (b) A `TargetWeight` tag of size 4 + 4n + 1 (one stray byte) fails. The error contains `TargetWeight is not 4 bytes per element`.
  - (c) The same 8-byte float array named `Weights` (not on any list) still fails, with `cannot remap property Weights`.
  - Revert proof: remove the `SCALAR_ARRAYS` entry (an empty list of the same type), and (a) fails.

**Real-copy rerun.**

- Do KV-1 (twilla only) and KV-2 in `C:\Users\Steve\AppData\Local\Temp\nm-k18\fu15`.
- Run the k18e `e-branch` command unchanged: `clone-subtree stock\MOB_TwillaTree.upk stock\MOB_TwillaTree.upk out\e-branch.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41`.
- The expected verdict is `failed`, now at the next field. The node's `Children` holds one `AnimBlendChild` whose `Anim` is ref 21, a sibling outered to the AnimTree and not in the subtree. Its depends list names 21 as well. The expected failing line contains `which is not being cloned` and names source export 21. After FU10 it does not contain `is not a tagged struct`.
- Quote the exact failing line, whatever it is.
- Append the row `e-branch (NM-K18-FU15 rerun)` to the `k18e-export-create.md` Results table, with the run's real verdict. The readback cell is `none: no output written` when it fails.
- If it unexpectedly exits 0, run `verify stock\MOB_TwillaTree.upk out\e-branch.upk --touched 41` and `audit-names --strict`, record the readback of `--properties 199` (refs only), and say so in Open items.

**Cells.** Update only the U12 and U15 `Real client copy (NM-K18)` cells:

- U12: replace the `failed: remap of TargetWeight ...` lead with `failed: e-branch rerun after NM-K18-FU15 passes TargetWeight and stops at the sibling ref (Children Anim 21, not cloned); fix NM-K18-FU12`, or with the real line if it differs. Keep the leaf text (e-leaf, e-wire) as it is.
- U15: `failed: no clone produced; TargetWeight passes (NM-K18-FU15), the sibling ref Children Anim 21 is refused; fix NM-K18-FU12`, or the real line.

**Files.**

- `crates/upk/src/patcher/property_remap.rs`
- `crates/upk/src/patcher/tests/remap_scalar_arrays.rs` (new)
- `crates/upk/src/patcher/tests/mod.rs` (one line)
- `docs/analysis/npc-combat-master/re/upk-real-validation/k18e-export-create.md`
- `docs/engine/upk-patcher-capabilities.md` (rows U12 and U15 only)

**Commit and rules.**

- **Commit:** `fix(upk): the remapper passes named scalar arrays such as TargetWeight (NM-K18-FU15)`.
- **Rules:** R1-R10, with `<wt>` = `nm-kvf-fu15`, `<id>` = `NM-K18-FU15` and `<rec>` = `k18e-export-create.md`.

## NM-K18-FU12 `clone-subtree --map`

Wave KVF, packet-coder, `Host: windows`, crate `cimmeria-upk`, about 40k tokens.

**When to cut.** Cut it after NM-K18-FU15 merges into `kvf-integration`, and only when FU15's rerun failed on a line containing `which is not being cloned`.

**Why.** Every AnimNode in a twilla AnimTree is outered to its AnimTree, not to its parent node, so a branch node's subtree is the node alone. Its `Children` refs and depends entries point at siblings. `clone_subtree` refuses any ref outside the subtree. `clone-objects` has `--map`, but it is 0-based and it cannot clone a non-root outer chain. The fix gives `clone-subtree` the same explicit redirect, 1-based like every other `clone-subtree` ref. With it, a new branch can point at a leaf cloned earlier (the e-leaf output) or at a stock export of the target.

**Code.**

- `crates/upk/src/patcher/export_create.rs` (469 lines; stay under 510):
  - Rename the body of `clone_subtree` into `pub fn clone_subtree_mapped(target: &mut PatchSession, source: &PatchSession, root: i32, outer: i32, rename: Option<&str>, mapped: &[(i32, i32)]) -> Result<Vec<i32>>`.
  - Keep `pub fn clone_subtree(...)` with its current signature, as a one-line call with `&[]`.
  - In `clone_subtree_mapped`, after `order` is built and before the renaming, check every pair `(s, t)` in this order:
    1. `1 <= s <= source.export_count()` and `1 <= t <= target.export_count()`, else `bad(format!("map pair {s}:{t} is out of range"))`;
    2. `s` is not `src_outer` and `s - 1` is not in `order`, else `bad(format!("source export {s} is both cloned and mapped"))`;
    3. no `s` appears twice, else `bad(format!("source export {s} is mapped twice"))`.
  - Then insert each pair into `export_map`. The depends loop already uses the same map, so mapped depends entries follow it with no extra code.
  - Extend the doc comment: "`mapped` redirects refs to source exports outside the subtree to existing target exports (1-based pairs)."
- `crates/upk/src/patcher/subtree_verified.rs` (130 lines):
  - Add `pub map: &'a [(i32, i32)]` to `SubtreeRequest`, documented as `Source export -> target export redirects for refs outside the subtree (1-based).`
  - Call `clone_subtree_mapped(..., req.map)`.
  - Update the module doc's function link to name both functions.
- `crates/upk/src/bin/upk_patch.rs` (stay under 500 lines; if the arm does not fit, return `blocked`):
  - In the `clone-subtree` arm (line ~422), parse `--map` with the existing `parse_pairs`, convert to `i32`, and pass `map: &pairs`.
  - Append ` [--map SRC:DST,...]` to the `clone-subtree` usage at line 24 and in the usage string at line 71.
  - Add one doc line: `clone-subtree --map pairs are 1-based refs (unlike clone-objects --map, which is 0-based).`
- Grep `SubtreeRequest {` across `crates/upk` and add `map: &[]` to every other constructor. Today that is `tests/subtree_verified.rs` `request()` and the bin.

**Tests: new `crates/upk/src/patcher/tests/subtree_map.rs`** (under 200 lines), plus 1 `mod` line.

- Package shape:
  - [1] Parent (class import `Sequence`);
  - [2] Branch, outer 1, with `Children` = one struct element (`object_prop(&mut element, "Anim", 3)`, `none`) through `struct_array_prop`, then `None`;
  - [3] Leaf, outer 1 (a sibling, not in the subtree).
- The tests:
  - (a) `clone_subtree_mapped(&mut target, &source, 2, 1, None, &[(3, 3)])` on a same-package session succeeds. After `finish` and a reopen, the clone's `Children` element `Anim` word reads 3. Read it with a `tag_value` copy plus the element offset; look at `clone_subtree_keeps_children_struct_array` in `tests/export_create.rs` for the offsets. This fails today, because there is no map.
  - (b) The same call with `&[]` fails with `which is not being cloned`.
  - (c) Each of these fails with its own message, and the input file is unchanged:
    - `&[(2, 1)]` gives `both cloned and mapped`;
    - `&[(1, 1)]` (the source outer) gives `both cloned and mapped`;
    - `&[(9, 1)]` gives `out of range`;
    - `&[(3, 3), (3, 2)]` gives `mapped twice`.
  - (d) `clone_subtree_verified` with `SubtreeRequest { root: 2, outer: 1, rename: None, depends_parent: Some(1), map: &[(3, 3)] }` writes an output whose report is ok, with 7 lines.
  - Revert proof: make `clone_subtree_mapped` ignore `mapped`, and (a) and (d) fail.

**Real-copy rerun** in `C:\Users\Steve\AppData\Local\Temp\nm-k18\fu12`:

1. Do KV-1 (twilla only) and KV-2.
2. Run the k18e `e-leaf` command unchanged, writing `out\e-leaf.upk`. The expected log line is `cloned 1 exports: 200..200`. If the new ref is not 200, use the printed ref as `<leaf>` below and say so.
3. Run `clone-subtree out\e-leaf.upk stock\MOB_TwillaTree.upk out\e-branch-map.upk --root 17 --outer 41 --rename K18Branch --depends-parent 41 --map 21:<leaf>`.
4. Then run `verify stock\MOB_TwillaTree.upk out\e-branch-map.upk` (the e-leaf form) and `audit-names --strict out\e-branch-map.upk`.

**Readback.** `upk_info out\e-branch-map.upk --properties 200` (0-based, for new ref 201) should show:

- class AnimNodeBlendList, name `K18Branch`, outer 41;
- `TargetWeight` with the same count as stock export 17;
- `Children` count 1, whose `Anim` decodes by the tag layout to `<leaf>`.

Record refs and counts only.

**Rows.** Append `e-leaf (NM-K18-FU12 setup)` and `e-branch-map (NM-K18-FU12)` to `k18e-export-create.md`, with their real verdicts. A refusal at another field is recorded `failed` with its line quoted and goes to a later ruling.

**Cells.** Update the U12 and U15 cells only:

- On a verified run:
  - U12 reads `verified on copies (twilla; leaf e-leaf; branch e-branch-map with --map, after NM-K18-FU15; verify 7/7; audit-names --strict 0 findings; k18e)`.
  - U15 reads `verified on copies (Children: e-branch-map, the cloned Children Anim points at the cloned leaf through --map; k18e)`, followed by the Sockets Known-limitation sentence from § U15 of `worknotes/waveKV.md`, word for word.
- U12's Missing column gains `(\`clone-subtree --map\` redirects refs outside the subtree)` only if it fits under the 140-line cap without wrapping onto a new line.

**Files.**

- `crates/upk/src/patcher/export_create.rs`
- `crates/upk/src/patcher/subtree_verified.rs`
- `crates/upk/src/bin/upk_patch.rs`
- `crates/upk/src/patcher/tests/subtree_verified.rs` (the `request()` helper only)
- `crates/upk/src/patcher/tests/subtree_map.rs` (new)
- `crates/upk/src/patcher/tests/mod.rs` (one line)
- `docs/analysis/npc-combat-master/re/upk-real-validation/k18e-export-create.md`
- `docs/engine/upk-patcher-capabilities.md` (rows U12 and U15 only)

**Commit and rules.**

- **Commit:** `feat(upk): clone-subtree --map redirects refs outside the subtree (NM-K18-FU12)`.
- **Rules:** R1-R10, with `<wt>` = `nm-kvf-fu12`, `<id>` = `NM-K18-FU12` and `<rec>` = `k18e-export-create.md`.

## NM-K18-FU2 Byte write on a real Twilla copy

Wave KVF, packet-coder, `Host: windows`, no crate change, about 20k tokens. It runs in parallel with FU14 and does no code.

**Run** in `C:\Users\Steve\AppData\Local\Temp\nm-k18\fu2`:

1. Do KV-1 (twilla only) and KV-2.
2. Pick the target:
   - Run `upk_info stock\MOB_TwillaTree.upk --properties 22` (ref 23). The k18b record names a top-level Byte `RotationCompressionFormat` there. Confirm it is a top-level `Byte` line of that export.
   - If it is not, loop `--properties` over the exports and take the first one with a top-level `= Byte` line. Record its index, name and property name, never its value.
   - If no export has one, the row is `not run: no top-level Byte property in twilla`. Return `done` with that verdict, and it goes to a later ruling.
3. Pick the value. Read the stock value in the scratch log only. Write `"0"` unless the stock value is 0; then write `"1"`.
4. Run `set-properties stock\MOB_TwillaTree.upk out\b-byte.upk --edits json\b-byte.json` with the edit `[{"export":23,"name":"RotationCompressionFormat","array_index":0,"value":{"Byte":{"enum_name":"AnimationCompressionFormat","value":"<0 or 1>"}}}]`. Use the found ref and name if step 2 fell back. `enum_name` is accepted but never written (`property_write.rs:38-40`).
5. Run `verify stock\MOB_TwillaTree.upk out\b-byte.upk --touched 23` and `audit-names --strict out\b-byte.upk`.
6. Read back `upk_info out\b-byte.upk --properties 22`.
   - The record says `reads the written value, which differs from stock; property and tag size (1) unchanged`.
   - Never print the stock value or the dump's `Byte([..])` text.

**Rows.** Append `b-byte (NM-K18-FU2 rerun)` to `k18b-scalar-writes.md`, and put its JSON verbatim in the JSON section. Add one Findings line: `The K18b spec's "enum name readable" precondition was an architect spec error: Epic 486 byte tags carry no enum name and the writer never writes one (waveKV.md).`

**Cells.** Update the `k18b-scalar-writes.md` Summary's U2 phrase and the engine-doc U2 cell:

- On `verified on copies`, U2 reads `verified on copies (twilla; b-name, b-object, b-int, b-float, b-bool, b-byte (NM-K18-FU2); verify 7/7; audit-names --strict = stock; k18b)`.
- Otherwise, keep `partial:` and add the run's verdict.

**Files.**

- `docs/analysis/npc-combat-master/re/upk-real-validation/k18b-scalar-writes.md`
- `docs/engine/upk-patcher-capabilities.md` (row U2 only)

**Commit and rules.**

- **Commit:** `docs(engine): Byte write verified on a real copy (NM-K18-FU2)`, or `... recorded ...` if the run did not verify.
- **Rules:** R1-R10, with `<wt>` = `nm-kvf-fu2`, `<id>` = `NM-K18-FU2` and `<rec>` = `k18b-scalar-writes.md`. Revert proof is `n/a: docs-only record`.

## NM-K18-FU6 Changed-value struct write on a real cell copy

Wave KVF, packet-coder, `Host: windows`, no crate change, about 20k tokens. It runs in parallel with FU14 and does no code.

**Scope.** One run, `c-struct-fu6`, on the k18c target: cell ref 19 (#18), `LightingChannels`, struct type `LightingChannelContainer`. The stock struct decodes to `bInitialized` true and `Dynamic` true (k18c), so writing `Dynamic` false is a changed value.

**Run** in `C:\Users\Steve\AppData\Local\Temp\nm-k18\fu6`:

1. Do KV-1 (cell only) and KV-2.
2. Run `set-properties stock\Castle_CellBlock-fffffffd.umap out\c-struct-fu6.umap --edits json\c-struct-fu6.json` with `[{"export":19,"name":"LightingChannels","array_index":0,"value":{"Struct":{"struct_name":"LightingChannelContainer","fields":[{"name":"bInitialized","array_index":0,"value":{"Bool":true}},{"name":"Dynamic","array_index":0,"value":{"Bool":false}}]}}}]`.
3. Run `verify stock\Castle_CellBlock-fffffffd.umap out\c-struct-fu6.umap --touched 19` and `audit-names --strict out\c-struct-fu6.umap`.

**Readback.** Run `upk_info out\c-struct-fu6.umap --properties 18`, then decode by the k18c tag layout: name 8, type 8, size 4 = 0, array index 4, Bool value 4. Record name indices and decoded booleans only, never bytes. The result is verified when all of these hold:

- `LightingChannels` is still a Struct of type `LightingChannelContainer`;
- `bInitialized` decodes true;
- `Dynamic` decodes **false**;
- `None` ends the list.

A second wide-flag `Dynamic` name entry is expected, as in c-struct, and is not a finding.

**Rows.** Append `c-struct-fu6 (NM-K18-FU6)` to `k18c-struct-writes.md`, put its JSON verbatim in the JSON section, and replace the "c-struct follow-up route" Findings line with one line naming this run.

**Cells.** Update the U6 cell:

- On `verified on copies`: `verified on copies (cell; c-struct write path; c-struct-fu6 changed value, Dynamic true to false; verify 7/7; audit-names --strict 0 unloadable; k18c)`.
- On a failed readback: `failed: <line>`. The code fix then goes to a later ruling.

**Files.**

- `docs/analysis/npc-combat-master/re/upk-real-validation/k18c-struct-writes.md`
- `docs/engine/upk-patcher-capabilities.md` (row U6 only)

**Commit and rules.**

- **Commit:** `docs(engine): struct write changes a value on a real copy (NM-K18-FU6)`.
- **Rules:** R1-R10, with `<wt>` = `nm-kvf-fu6`, `<id>` = `NM-K18-FU6` and `<rec>` = `k18c-struct-writes.md`. Revert proof is `n/a: docs-only record`.

## NM-K18h Record the KVF results

Wave KVF, packet-coder, `Host: windows`, docs only, about 15k tokens. Cut it after packets 1 to 6 merge. No cargo, no lane and no tool runs: read the records only.

**Files.**

- `docs/analysis/npc-combat-master/re/upk-real-validation/README.md`:
  - In the Records table, add the KVF packet ids to each record's row.
  - In `## Failed rows`, each row gets its rerun's verdict in a new last column `KVF rerun`.
  - In `## Not run and partial`, U2 and U6 say their FU run and verdict, and the Sockets line says `Known limitation (waveKV.md § U15)`.
- `docs/engine/upk-patcher-capabilities.md`:
  - Line 3's `Last verified against` becomes ``main `<merge-base of kvf-integration>` plus waves KV and KVF (NM-K18a to h, <date>)``.
  - Change no row; a cell that disagrees with its record is an Open item.

**Commit and rules.**

- **Commit:** `docs(engine): record the wave KVF results (NM-K18h)`.
- **Rules:** R1 and R4 to R10, with `<wt>` = `nm-kvf-k18h` and `<id>` = `NM-K18h`. Revert proof is `n/a: docs only`.

## Consumer unblocking (K02 to K08)

The ledger gates read "gate closed" for every K packet that edits a package: NM-K02, K03, K04, K05, K07 and K08 (and every K09 `.upk`/`.umap` cut). Under the literal `work-packets-k18.md` § Gate closure, all of them wait until the KVF PR merges, because U9, U10, U12, U14 and U15 claim `yes` and are `failed` today.

**Ruling: refine the gate per consumer.** This is D-NM33's owner, the architect, so no BlockedDecision.

> A consumer packet is clear of the NM-K18 gate when the KV PR has merged and every U row its spec-at-gate edit list uses is `verified on copies`, re-verified by its merged KVF packet, or a ruled Known limitation the spec avoids. The architect writing the spec-at-gate lists those rows in the packet.

The orchestrator applies this sentence to `work-packets-k18.md` § Gate closure and to the D-NM33 row when the KV PR merges. That is a ledger edit, not this file's.

| KVF packet | Rows it closes | Consumers it unblocks |
|---|---|---|
| none (KV PR merged) | U1, U3, U4, U5, U7, U8, U11, U13, U16, U17, U23, and U2 for Name, Object, Int, Float and Bool | Any consumer whose edits are only `set-properties` on these rows (scalars, NameArray such as K05's `CachedNodeNames`, Str, Sockets append, Vector, struct-array append, CloneOf and Properties export creation, new class import). None of K02 to K08 has to wait for KVF if its spec-at-gate stays inside this set. |
| NM-K18-FU2 | U2 Byte | Any consumer writing a `ByteProperty`, for example an enum-valued activation or stance field in K05, K02 or K03. The spec-at-gate says whether one does. |
| NM-K18-FU6 | U6 changed value | Any consumer writing a non-atomic struct field to a non-stock value: K02, K03 and K04 if their edit lists hold one. |
| NM-K18-FU15 then NM-K18-FU12 | U12 branch clone, U15 Children | Any consumer that adds AnimTree branch nodes by cloning, or remaps `Children` inside a clone. This is K05's one-shot activation on bodies with no one-shot node (D-NM10), and K07 and K08 if their trees need new branches. K02 and K03 only if their spec-at-gate adds nodes. |
| NM-K18-FU14, NM-K18-FU10 | U9, U10, U14 (Level and Kismet) | No K02 to K08 packet: none edits a `.umap`. They unblock every K09 `.umap` cut and full gate closure. |
| (Known limitation) | U15 Sockets | Nothing waits. Consumers must not clone a SkeletalMesh (see § U15). |

Dependencies between consumers (K03 after K02, K05's C-packet deps, and so on) and their owner decisions are unchanged; this ruling touches only the NM-K18 condition.
