# NM-A12b ruling 1: A12b-1 blocked at verify check 5, and the +3.0 MB output

> Committed copy of the architect ruling (2026-12-01) that defines NM-A12b-1a and NM-A12b-1b; the ledger rows in [README.md](../README.md) link here. Both packets and NM-A12b-3 are merged into `npc-combat-master/a12b-integration` (4f2e69db7); NM-A12b-2 was built as patch 019 (68198a3eb, in review).

Campaign npc-combat-master, wave A12b. Architect ruling, 2026-12-01. Rules only: no code, no edit to the reviewed files or the ledger. The orchestrator copies the packet sections below into the A12b ledger and the status rows into `README.md` and `RESUME.md`.

Inputs: coder report `.claude/worktrees/nm-a12b1/.claude/reports/npc-combat-master/NM-A12b-1-coder.md`; `docs/analysis/npc-combat-master/re/beacon-beam-patch.md` (commit 34148564f on `npc-combat-master/a12b1-beacon-patch-recon`); gate spec `.claude/reports-scratch/NM-A12b-spec.md`; `crates/upk/src/patcher/{mod.rs,verify_refs.rs,property_remap.rs}` and their tests; `docs/engine/ue3-package-format.md` § Writing packages; `docs/engine/upk-patcher-capabilities.md` U2 and U14; the scratch outputs under `nm-a12b1\target\nm-patch\a12b\` (read only).

Owner answers in force: BD-1 yes (patch the Beacon's own system), BD-2 K = 3.

## Summary of the ruling

| Blocker | Ruling | Blocks A12b-2? |
|---|---|---|
| 1. verify check 5 fails on stock and patched | Checker false positive, root cause found. **Fix packet NM-A12b-1a** (one name added to `SCALAR_ARRAYS`, three tests, one doc row). No waiver. Then **NM-A12b-1b** reruns the dry run to 7/7. | Yes, until 1b reports 7/7 |
| 2. patched copy +3,025,781 bytes | **Explained, by design, not a defect.** Accounted to the byte below. No packet to change the writer. A12b-2 pins the accounting in its real-client test and bounds the launcher delta. | No |

The edit itself (eight `EmitterLoops = Int(3)` inserts) stands as specified: K = 3, refs 27365 to 27372, no re-spec, no different property.

## 1. Check 5: root cause and decision

### Finding (V-arch: architect read of the A12b-1 scratch readback `stock-27364.txt`, 2026-12-01)

The `SpawnRate` value of every one of the eight modules is a `RawDistributionFloat` struct whose tagged list is, in order:

1. `Distribution` ObjectProperty, 4 bytes, value 4286 (a real export ref; it resolves).
2. `LookupTable` ArrayProperty, 20 bytes: count 4, then four f32 values `00 00 A0 40` = 5.0.
3. `None`.

`collect_refs` (`verify_refs.rs`) recurses into the struct, reaches `LookupTable`, and since 20 = 4 + 4 x 4 the `ref_list` rule accepts it as four object refs. 5.0f is `0x40A00000` = 1084227584, the exact value in the failure message. It is the same class of bug NM-K18-FU15 fixed for `AnimNodeBlendList.TargetWeight`: a float array whose size matches the ref-list shape. The existing guard is the name list `SCALAR_ARRAYS` (`property_remap.rs:106`), which both check 5 and the clone remapper read. `LookupTable` is not on it.

`LookupTable` is UE3's `FRawDistribution::LookupTable`, a `TArray<FLOAT>`, in both `RawDistributionFloat` and `RawDistributionVector` (STRONGLY INFERRED from the UE3 source pattern; V-arch for this package's layout: count then 4-byte floats, no refs). No UE3 class uses the name for an object array.

### Decision

- **Not a waiver.** Check 5 is the only check that proves the refs of a touched export still resolve; a waiver would leave every particle package (every module carries a RawDistribution) unverifiable for every future VFX patch. The fix is small and has a precedent shape.
- **Not a general "skip arrays inside RawDistribution structs" rule.** The name list is the established mechanism, shared with the remapper, and it keeps `Distribution` (a real ref in the same struct) checked.
- **Fix:** add `("LookupTable", 4)` to `SCALAR_ARRAYS`. Effects: check 5 skips it (the intent), and the clone remapper copies it through instead of failing with "is not a known object array" (also correct, and pinned by a test so the shared effect is deliberate).
- After the fix, check 5 on these exports reports exactly the `Distribution` refs plus `Material` (an import ref) per export, and checks 6 and 7 run. Checks 6 (no new exports) and 7 (depends table copied verbatim: `finish` takes the `None` branch when nothing is added) are expected to pass (STRONGLY INFERRED; 1b proves it).

## 2. Size growth: explained

### Accounting (V-arch: architect read of both scratch copies' summaries with a read-only header parse, 2026-12-01)

| Field | Stock copy | Patched copy |
|---|---|---|
| File size | 13,317,884 | 16,343,665 |
| `name_offset` | 101 | 13,320,292 |
| `import_offset` | 24,394 | 13,344,585 |
| `export_offset` | 29,714 | 13,349,905 |
| `depends_offset` | 2,656,454 | 15,976,645 |
| `total_header_size` | 3,023,474 | 16,343,665 (= file size) |

- Appended export data = patched `name_offset` - stock size = 13,320,292 - 13,317,884 = **2,408 bytes** (the eight replaced module bodies, each the stock body plus one 28-byte Int tag: 8-byte name, 8-byte type, 4-byte size, 4-byte array index, 4-byte value).
- Re-written table block = stock `total_header_size` - stock `name_offset` = 3,023,474 - 101 = **3,023,373 bytes** (names, imports, 35,241 export entries, depends table; no table grew: +0 names, +0 imports, +0 exports).
- 2,408 + 3,023,373 = **3,025,781**, the whole growth. Nothing is unexplained.

This is the append-only writer working as documented (`crates/upk/src/patcher/mod.rs` header comment; `docs/engine/ue3-package-format.md` § Writing packages: "the old tables become dead space", "tables at the end", `total_header_size` equals the file length). The writer never moves a byte because cooked bulk-data headers hold absolute offsets. Every earlier patch built with it carries the same dead space; it is not re-serialisation and not padding. Check 3 (35,233 untouched exports byte-identical) already confirms the body was not rewritten.

### What is acceptable, and how it is pinned

- **On disk:** the patched file is about 3.0 MB larger, once, per install. Accepted (same as every patcher-built package). Does not block.
- **Launcher delta (what each player downloads):** the patch ships a bsdiff delta, not the file. The 3.0 MB table block is a copy of stock bytes from offset 101 with eight export entries' size and offset changed, so bsdiff encodes it as copy controls plus a near-zero diff block. Acceptance for A12b-2: delta under **64 KiB** hard ceiling and the bsdiff extra block at most **1,024** compressed bytes. The committed test bound is about twice the measured value, never above those ceilings. A measurement above either ceiling: A12b-2 returns `blocked` with the four `bsdiff_blocks` numbers; it never raises the ceiling itself.
- **Pinned in code:** A12b-2's `real_client_beacon_beam_end` gains the byte accounting as an assertion (section 4 below), so an unexplained byte fails a test rather than a reading.
- **Client load:** the UE3 linker precaches `name_offset .. total_header_size`, now the file's tail. A12b-4 row L1 (no package load error, no freeze) remains the gate; no new row.

## 3. Not blocking, carried forward

- **F10 reference scan, partial.** 3,890 compressed packages and two unparsed files were not scanned. Not a blocker: the system is named by one seed row (F8), and a placement elsewhere would gain the same finite run, which is the intended fix. A12b-5's owner report states it as UNRESOLVED with the counts. No packet now.
- The A12b-1 doc's "Size anomaly (open)" section and "Result: FAILED" stay in its commit as the run record; A12b-1b appends the rerun and replaces the size section with the accounting above.

## 4. Packet changes

### Status changes

| Packet | New status |
|---|---|
| NM-A12b-1 | Done as a run record (commit 34148564f). Merges into the integration branch unchanged. Gate result: not met (check 5), superseded by A12b-1b. |
| NM-A12b-1a | New, Ready. |
| NM-A12b-1b | New, BlockedDependency (A12b-1 and A12b-1a merged into the integration branch). |
| NM-A12b-2 | BlockedDependency (A12b-1b reports 7/7) and BlockedDecision BD-5 (patch id). BD-1 and BD-2 answered. Spec amended below. |
| NM-A12b-3 | Unchanged (running). |
| NM-A12b-4 | Unchanged: BlockedDecision BD-3. |
| NM-A12b-5 | Unchanged dependency; content amended below. |

### Wave and merge order

Wave A12b still ships as **one PR from `npc-combat-master/a12b-integration`**. Merge order into the integration branch: **A12b-1, A12b-1a, A12b-3 (whenever it lands), A12b-1b, A12b-2, A12b-5**. A12b-1a runs now, in parallel with A12b-3. A12b-1b starts after A12b-1 and A12b-1a are merged. A12b-2 starts after A12b-1b's gate holds and BD-5 is answered. The wave review covers A12b-1, -1a, -1b, -2 and -3 on the integration branch before A12b-4 (five packets, one reviewer).

### Rules every new packet inlines

Spec section 8 rules 1 to 10 apply verbatim, with `<wt>` the packet's worktree. The ones that bite here, restated:

1. Worktree only; PowerShell only (never Bash); start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\<wt>;`. First step `git merge --ff-only npc-combat-master/a12b-integration`; not a fast-forward: `blocked`.
2. Every compiling cargo call goes through `pwsh tools/build-lane/lane.ps1 cargo ...`, in the foreground. Never type `cargo` without the lane, including `cargo build` and `cargo run`. Read the lane summary; at most 5 reruns per check, then `blocked`.
3. Edit only the files under **Files**; another file needed: `blocked`, naming it.
4. The CookedPC tree is read-only; copy from it, never write it. No client bytes committed. Scratch under `<wt>\target\nm-patch\a12b\` (gitignored).
5. No lab, no signing, no manifest, no publish, no push, no amend, no rebase, no `git stash`, no `git worktree prune`. One commit with the given subject and the brief's attribution lines; add files by explicit path.
6. A change needs a test that fails when reverted: revert, run the filter, restore, name the failing test in the report.
7. Docs are CRLF: after writing a `docs/**/*.md` run `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`; `git ls-files --eol <file>` shows `w/crlf` after `git add`. Never touch a `<!-- gen:NAME -->` block, the campaign `README.md`, `RESUME.md` or `work-packets*.md`.
8. File caps: soft 500 lines, hard 700.
9. Report to `<wt>\.claude\reports\npc-combat-master\<packet>-coder.md` (Summary, Changes, Checks run with results, Mutation proof, Open items). Return exactly `<packet> <done|blocked|failed> <commit-sha|-> <report-path>`.

### NM-A12b-1a verify check 5 and the remapper read `LookupTable` as floats

- `Host: windows`. Agent: packet-coder. Size: about 25k. Worktree `nm-a12b1a`, branch `npc-combat-master/a12b1a-lookuptable-scalar` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12b1a-lookuptable-scalar nm-a12b1a`).
- Commit subject: `fix(upk): verify and clone read LookupTable as floats, not object refs (NM-A12b-1a)`. Test type: unit (synthetic packages). Docs row: `docs/engine/upk-patcher-capabilities.md`.

**Contract excerpt.** `verify` check 5 collects object refs from touched exports and fails when one is out of range. `collect_refs` (`crates/upk/src/patcher/verify_refs.rs`) skips an array whose property name is in `SCALAR_ARRAYS`, then reads an array of `4 + 4n` bytes as a ref list. A `RawDistributionFloat` / `RawDistributionVector` struct holds `Distribution` (ObjectProperty, a real ref) and `LookupTable` (ArrayProperty of f32). In `Straegis-VFX.upk`, `LookupTable` = count 4 then four 5.0f; 5.0f = 1084227584 read as a ref, out of range. Fix: name it a scalar array.

**Files.**

- `crates/upk/src/patcher/property_remap.rs`: `SCALAR_ARRAYS` becomes `[(&str, usize); 2] = [("TargetWeight", 4), ("LookupTable", 4)]`; extend its doc comment with `Observed: RawDistributionFloat.LookupTable (f32 table; Straegis-VFX ParticleModuleRequired.SpawnRate).` Nothing else in the file.
- `crates/upk/src/patcher/verify_refs.rs`: comment text only, lines 24 and 37 to 39: name `LookupTable` next to `TargetWeight` (`5.0f reads as 1084227584`). No logic change.
- `crates/upk/src/patcher/tests/verify_refs.rs`: two tests (below).
- `crates/upk/src/patcher/tests/remap_scalar_arrays.rs`: one test (below).
- `docs/engine/upk-patcher-capabilities.md`: line 16 `SCALAR_ARRAYS` (`TargetWeight`) becomes (`TargetWeight`, `LookupTable`); in the U14 row (line 58) `check 5 skips an array named in SCALAR_ARRAYS (TargetWeight)` becomes `(TargetWeight, LookupTable)`. Do not change the line-count column or any other cell.

**Tests.**

In `tests/verify_refs.rs`, add a builder `distribution_package(distribution: i32, extra_int: bool) -> Vec<u8>`: import class `Texture2D` (export 1 `Curve`, data `[0;4]` then `None`, like the existing Diffuse export), import class `ParticleModuleRequired`, export 2 `Required` whose data is NetIndex `0`, then a `SpawnRate` StructProperty tag (`b.tag(&mut m, "SpawnRate", "StructProperty", len)`, then the struct name `RawDistributionFloat` as `[b.name(..), 0]`, then the inner list), then, when `extra_int`, an `EmitterLoops` IntProperty tag of size 4 with value 3, then `None`. The inner list: `b.object_prop(&mut s, "Distribution", distribution)`; `b.tag(&mut s, "LookupTable", "ArrayProperty", 20)`; `Builder::i32s(&mut s, &[4])`; four `5.0f32.to_le_bytes()`; `b.none(&mut s)`; `len = s.len()`.

1. `raw_distribution_lookup_table_is_not_read_as_refs`: stock `distribution_package(1, false)`, patched `distribution_package(1, true)`, `run("vr-lut", &stock, &patched, &[2], &[])`. Assert `report.ok`, and the `check 5 ` line contains `1 object refs` (only `Distribution`).
2. `raw_distribution_ref_is_still_checked`: stock `distribution_package(1, false)`, patched `distribution_package(9999, true)`. Assert the failure line starts with `check 5 ` and contains `9999`.

In `tests/remap_scalar_arrays.rs`:

3. `lookup_table_passes_through_a_clone`: the `target_weight_passes_through_a_clone` body with `package("LookupTable", &[5.0, 5.0, 5.0, 5.0], 0)`, tags `rs-d-src`, `rs-d-tgt`, `rs-d-out`, and `want.len() == 20`.

**Revert proof.** Set `SCALAR_ARRAYS` back to the one-entry form: test 1 fails with `1084227584 ... out of range`, test 3 fails with `cannot remap property LookupTable`; test 2 passes either way (say so). Restore; all pass.

**Lane, in order.** `pwsh tools/build-lane/lane.ps1 cargo fmt --check -p cimmeria-upk`; `pwsh tools/build-lane/lane.ps1 cargo clippy -p cimmeria-upk --all-targets -- -D warnings`; `pwsh tools/build-lane/lane.ps1 cargo nextest run -p cimmeria-upk patcher` (the whole patcher suite, including `subtree_map` and the TargetWeight tests, must pass).

**Acceptance.** A12b1a-1: the three new tests pass, and tests 1 and 3 fail on the revert. A12b1a-2: the full `patcher` filter passes. A12b1a-3: `git show --stat` lists only the five files above. A12b1a-4: the doc file is `w/crlf`.

### NM-A12b-1b Rerun the dry run on a copy with the fixed checker

- `Host: windows`. Agent: packet-coder. Size: about 20k. Worktree `nm-a12b1b`, branch `npc-combat-master/a12b1b-beacon-patch-rerun` (`ops`: `pwsh tools/build-lane/mk-worktree.ps1 npc-combat-master/a12b1b-beacon-patch-rerun nm-a12b1b`). Depends: A12b-1 and A12b-1a merged into `npc-combat-master/a12b-integration`.
- Commit subject: `docs(re): Straegis Beacon beam patch verifies 7/7 after the LookupTable fix (NM-A12b-1b)`. Test type: none (offline tool run, recorded; the checker's tests are A12b-1a's).

**Files.** `docs/analysis/npc-combat-master/re/beacon-beam-patch.md` only (A12b-1's doc, now 103 lines; stay under 170).

**Steps.** Paths: `<CookedPC>` = `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC`; scratch `<s>` = `<wt>\target\nm-patch\a12b`.

1. `(Get-FileHash '<CookedPC>\Packages\Character\Straegis-VFX.upk' -Algorithm SHA256).Hash` equals `85E7757208961163D9BFA9E7C9EBA7683B50196258C34AB9C580BC44B2E0FD0E`, else `blocked`. Copy it to `<s>\stock\Straegis-VFX.upk`.
2. `pwsh tools/build-lane/lane.ps1 cargo build -p cimmeria-upk --release --bin upk_patch --bin upk_info`; exe paths from the lane summary.
3. Write the eight-entry edit list (refs 27365 to 27372, `EmitterLoops`, `array_index` 0, `{"Int":3}`; the JSON block already in the doc) to `<s>\json\Straegis-VFX.json`.
4. Control: `upk_patch verify <s>\stock\Straegis-VFX.upk <s>\stock\Straegis-VFX.upk --touched 27365,27366,27367,27368,27369,27370,27371,27372`: exit 0, 7 checks ok.
5. `upk_patch set-properties <s>\stock\Straegis-VFX.upk <s>\out\a12b.upk --edits <s>\json\Straegis-VFX.json`: eight `Inserted`.
6. `upk_patch verify <stock> <s>\out\a12b.upk --touched 27365,...,27372` (all eight): exit 0, 7 checks ok. Record every check line.
7. `upk_patch audit-names <out> --strict`: output identical to the stock run's (exit 3, 0 unloadable, 15,969 audited, the same 30 not audited, exports 17479 to 17508). Names 855.
8. `upk_info <out> --properties <i>` for i = 27364 to 27371: `EmitterLoops = Int(3)` added, other lines unchanged.
9. Size: `python -I tools/upk_parser.py <file> --names 0 --exports 0` on stock and out; record file size, Header Size and the Names offset of each, and show `out size - stock size = (out name offset - stock size) + (stock Header Size - stock name offset)`; expected 3,025,781 = 2,408 + 3,023,373.
10. Hash the CookedPC file again: unchanged.

**Doc edits.** Append `## Rerun after the LookupTable fix (NM-A12b-1b)` with a command table (the existing layout: #, command, exit, verdict) for steps 1 to 10 and an acceptance table. Replace the body of `## Size anomaly (open)` with the accounting (rename it `## Size growth (explained)`): the step 9 numbers, "append-only writer: the eight bodies are appended and the whole table block is written again at the end; the old tables stay as dead space (`docs/engine/ue3-package-format.md` § Writing packages)", labelled V-arch. Update `## Open items`: item 1 closed by A12b-1a and this rerun, item 2 closed; F10 and live behaviour stay. Leave the original `Result: FAILED` paragraph and command table as the A12b-1 record, adding one line under it: `Superseded by the rerun below: 7/7 after NM-A12b-1a.` (only if step 6 is 7/7).

**Acceptance.** A12b1b-1: steps 4 and 6 report 7/7 with exit 0. A12b1b-2: step 7 equals the stock baseline; names 855. A12b1b-3: eight readbacks show `EmitterLoops = Int(3)`. A12b1b-4: the step 9 identity holds exactly. A12b1b-5: the CookedPC hash is unchanged. Any check failing: commit the doc with the failure recorded and return `blocked` (A12b-2 does not dispatch; the architect rules again).

### NM-A12b-2 amendments

- Depends: A12b-1b merged into the integration branch with A12b1b-1 to -4 met; BD-5 answered. K = 3 (BD-2 answered); the brief still gives the patch id.
- Step 1 runs `verify` with all eight refs as one comma-separated flag: `--touched 27365,27366,27367,27368,27369,27370,27371,27372` (the form A12b-1 found).
- `committed_beacon_beam_end_delta_ships_no_verbatim_package_bytes`: record the four `bsdiff_blocks` values and the delta length in the report and the README section; set the bounds to about twice the measurement, never above a **64 KiB** delta or **1,024** compressed extra bytes. A measurement above either ceiling: `blocked` with the numbers; do not raise a ceiling.
- `real_client_beacon_beam_end` gains the size accounting: open the stock copy and the result with `cimmeria_upk::Package::open`; assert `result.header.total_header_size as u64 == result file length`; assert `result_len - stock_len == (result.header.name_offset as u64 - stock_len) + (stock.header.total_header_size - stock.header.name_offset) as u64`; and assert `result.header.name_offset as u64 - stock_len` equals the sum of the eight touched exports' `serial_size` in the result (`result.exports[27364..=27371]`). Revert proof unchanged (the empty edit list also fails the `EmitterLoops` assertion).
- README section adds one sentence: the patched file is about 3.0 MB larger than stock on disk because the patcher appends a fresh copy of the package tables and leaves the old ones in place; the download is the delta (give its size).
- Test file stays under 200 lines; README additions stay at most 45 lines.

### NM-A12b-5 amendments

Section 6's list (gate spec) gains two lines, each labelled tested or not tested: the on-disk growth (about 3.0 MB, by design, with the delta size players download), and the partial reference scan (3,890 compressed packages and two unparsed files not scanned, UNRESOLVED).

## 5. Decisions

| Id | Who | State | Note |
|---|---|---|---|
| BD-1 | owner | Answered: yes | Beacon's own system, `EmitterLoops` |
| BD-2 | owner | Answered: K = 3 | A12b-1 found no pulse interval above 3.0 s |
| BD-3 | user (OD-9) | **BlockedDecision**, open | Lab use for A12b-4; ask when A12b-2 and -3 have `ship` |
| BD-4 | owner (OD-6, NM-K10) | **BlockedDecision**, open | Sign and publish, after A12b-5 |
| BD-5 | user | **BlockedDecision**, open | Patch id (018 likely), recorded in `worknotes/k-plan-coordination.md`; blocks A12b-2 |
| R1-1 | architect | Decided | Check 5: fix by name (`LookupTable` in `SCALAR_ARRAYS`), no waiver |
| R1-2 | architect | Decided | +3.0 MB on disk accepted (append-only writer); delta ceilings 64 KiB and 1,024 extra bytes |
| R1-3 | architect | Decided | F10 partial scan not blocking; disclosed in the owner report |

No new owner question arises from this ruling.

## 6. Ledger edits owed by the orchestrator

- Add NM-A12b-1a and NM-A12b-1b rows; set A12b-1 to done (run record, gate not met, superseded by 1b); A12b-2 dependency to A12b-1b; BD-1 and BD-2 answered.
- `docs/engine/upk-patcher-capabilities.md` is edited by A12b-1a itself (its docs row); nothing else outside the campaign folder changes.
- RESUME.md next action: dispatch A12b-1a (A12b-3 continues); merge A12b-1 into the integration branch; after 1a merges, dispatch 1b; ask BD-5 before A12b-2.
