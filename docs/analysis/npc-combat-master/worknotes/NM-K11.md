# NM-K11 worknote (UPK patcher capability audit, docs only)

Packet commit `9566ff096` on `npc-combat-master/nm-k11-upk-capability-audit` (base `228cab1cc`). Review 1: `.claude/reports/npc-combat-master/NM-K11-review-1.md`, verdict `decision`.

## Ruling

Architect ruling on review 1. Ruling: **re-slice**. The decision item (the depends-table rewrite, U23 / O14 / O15, has no owner scope) is answered by splitting it out of NM-K13 into a new packet, **NM-K16**, in wave K0. NM-K13 is already a full packet (a new 450-line file, a CLI arm, eight tests); a table parser and writer plus a `finish` rewrite would push it well past one packet. Fix notes N1-N5 apply as written; N6 is re-specified (below). A Sonnet `documentation-writer` applies everything in this worktree as one new commit. Then a fresh packet-reviewer runs a ruling check against this section.

Checked by the architect before ruling: `mod.rs:115` computes `depends_all_empty`; `mod.rs:418-423` refuses any new export when it is false; `mod.rs:472-476` copies the stock span and appends 4 zero bytes per new export. `PatchSession::add_export` (`mod.rs:339`) is public, so fixture tests can add an export without K13. `tests/mod.rs:801-811` pins the refusal and must go when the refusal goes. No repo tool parses a `SkeletalMesh` RefSkeleton (`upk_info` has `--names`, `--properties`, `--tail`; nothing bone-aware), and NY-54g § 3 records that the Heart, Base and Idle effects have no shipped carrier.

### D-NM27 and the new operations

Not a D-NM27 ruling. O14 and O15 are operations in the audit, so the existing D-NM27 ruling rule (`work-packets-r3a.md` § D-NM27 ruling rule) already covers them: the first K patch that adds an export to a creature package (NM-K02) tries them and lab-loads the result through NM-V03. Both have read evidence (the Titan depends lists in the audit), so neither may take the `no donor layout and no evidence` path to a Known limitation.

### Fix notes from review 1

| Note | Ruling | Change to the note |
|---|---|---|
| N1 | Accept | Apply as written. |
| N2 | Accept | Apply as written. |
| N3 | Accept | Apply as written. Label the new TwillaTree row `OCV (raw header read, NM-K11 review 1)`; do not re-derive it. |
| N4 | Accept | Apply as written. |
| N5 | Accept | Apply as written. Read the Drone AnimTree index with one call: `query-index scan` on `MOB_AncientDrone.upk` for class `AnimTree` (step 6 below). Do not read the StraegisFighter player; it stays the named next source. |
| N6 | Accept, re-specified | The reviewer's fallback phrase is wrong for both items. `no donor layout and no evidence` is the D-NM27 Known-limitation input; it fits only an operation with no layout and no evidence. The socket has a donor layout (O10), and a bone choice is a value, not a layout. An unread or unfinished search is `not-searched-exhaustively`, never that phrase. Do the two bounded reads in steps 7 and 8 below and record the results as they specify. U5 `RotationRate` stays UNRESOLVED as it stands; its source is not a package read. |

### Added fix notes (architect)

- A1. Audit, operation table: O14 Owner cell -> `NM-K16`. O15 Owner cell -> `NM-K16 (add_depends) + K13 (caller)`. C15 register, row `Depends-table rewrite (O14, O15)`, Next source -> `NM-K16`. In the "New blocker, the depends gate" paragraph (line 88), replace `K13 has to rewrite the depends table (one list per export, the new export's own list appended, and the new child's ref added to its parent node's list), not append to it.` with `NM-K16 rewrites the depends table (every stock list kept, one list appended per new export, refs added to any list); NM-K13 records each new export's own list and its parent's through it.` Verify: `Select-String` finds no `K13 has to rewrite` in the audit.
- A2. `docs/engine/upk-patcher-capabilities.md` U23, Owner packet cell -> `NM-K16`.
- A3. Ledger: add the NM-K16 packet and amend NM-K13, wave K0, the README rows, `work-packets-r3c.md` row 166 and RESUME line 7, exactly as in § Ledger changes below.

### Ledger changes

**L1.** `work-packets-r3a.md` line 57, replace the sentence `Five packets.` with `Six packets.`, the text `Merge order: NM-K11, K14, K12, K15, K13.` with `Merge order: NM-K11, K14, K12, K15, K16, K13.`, and the sentence `NM-K11, K12 and K14 start together; K15 and K13 wait on K11 (and K13 on K15).` with `NM-K11, K12 and K14 start together; K16 waits on K11, K15 on K11 and K12, and K13 on K15 and K16.`

**L2.** `work-packets-r3a.md`, insert this section immediately before the line `### NM-K13 Export creation and subtree clone in packages without a Level` (the text between the two rule lines, verbatim):

---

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

---

**L3.** `work-packets-r3a.md`, NM-K13 section. Each insert is the fenced line, verbatim.

- Status line: change `Depends: NM-K11, NM-K15 merged` to `Depends: NM-K11, NM-K15, NM-K16 merged`.
- Goal: after the words `(structs and the extra object arrays included),` insert:

  ```text
   record each new export's depends list and add its ref to its parent's list through NM-K16's `add_depends` (audit ops O14, O15),
  ```

- Contract code block: in `NewExport`, after the line holding `pub object_flags: u64, pub body: ExportBody }`, change that line's closing to keep `pub body: ExportBody` and add two fields before the `}`, so the struct ends:

  ```text
                         pub object_flags: u64, pub body: ExportBody,
                         pub depends: Vec<i32> /* its own depends list, 1-based refs */,
                         pub depends_parent: Option<i32> /* export whose list gains the new ref */ }
  ```

  After the `/// Clones root ...` doc comment of `clone_subtree` (before its `pub fn` line), add:

  ```text
  /// Each clone's depends list is its source export's list (`source.depends_list`), mapped through the
  /// same ref remap as its data; the caller adds the root's ref to its parent's list with `add_depends`.
  ```

- Test paragraph: before `. Revert proof:` insert:

  ```text
  ; `new_export_depends_and_parent_list_are_written` (a fixture with real depends lists)
  ```

- Acceptance: change `K13-1: the eight tests pass` to `K13-1: the nine tests pass`.

**L4.** `README.md`:

- Line 28, `NM-K11..K15 (wave K0)` -> `NM-K11..K16 (wave K0)`.
- After the NM-K15 packet row (line 234), insert: `| [NM-K16](work-packets-r3a.md#nm-k16-depends-table-rewrite-for-packages-with-real-depends-lists) | Depends-table rewrite for packages with real depends lists | K0 | BlockedDependency | NM-K11 merged into the K0 integration branch | NF-07, NF-17, NF-19 |`
- NM-K13 row (line 235), dependency cell -> `NM-K11, NM-K15, NM-K16 merged into the K0 integration branch`.
- Waves row K0 (line 280): count `5` -> `6`; scope text `export creation (D-NM27)` -> `depends-table rewrite, export creation (D-NM27)`; merge order `NM-K11, K14, K12, K15, K13` -> `NM-K11, K14, K12, K15, K16, K13`.

**L5.** `work-packets-r3c.md` row 166: `K15: U6, U7, U8)` -> `K15: U6, U7, U8; K16: U23)`.

**L6.** `RESUME.md` line 7: `- Design: 127 packets, 34 waves.` -> `- Design: 128 packets, 34 waves (the NM-K11 ruling added NM-K16).`

### Steps for the implementer (documentation-writer, Sonnet)

Worktree `C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k11`. PowerShell only. Start every shell call with `Set-Location C:\Users\Steve\source\projects\Cimmeria\.claude\worktrees\nm-k11;`. No `git stash`, no `git worktree prune`, no push, no amend, no rebase. The client tree `C:\Users\Steve\source\projects\SGW\Stargate Worlds-QA\Working\SGWGame\CookedPC` is read-only: quote its paths (they contain spaces), copy and commit nothing from it. Compiling tools run only through the lane, in the foreground: `pwsh tools/build-lane/lane.ps1 cargo run -p <crate> --bin <tool> -- <args>`. Change no code.

1. Read review 1 (`.claude/reports/npc-combat-master/NM-K11-review-1.md`) and this note.
2. Apply N1 to the audit (`docs/analysis/npc-combat-master/re/upk-patcher-capability-audit.md`).
3. Apply N2, N3 and N4 to `docs/engine/upk-patcher-capabilities.md`; apply N3's TwillaTree row and the O11 change to the audit.
4. Apply A1 to the audit and A2 to the capabilities table.
5. Apply L1-L6 to `work-packets-r3a.md`, `README.md`, `work-packets-r3c.md` and `RESUME.md` (all under `docs/analysis/npc-combat-master/`), verbatim.
6. N5: run `pwsh tools/build-lane/lane.ps1 cargo run -p cimmeria-upk-objects --bin query-index -- scan "<CookedPC>\Packages\Character\MOB_AncientDrone.upk" AnimTree`. It prints `export[i]` (0-based). Write the sentence N5 gives after audit line 142, with the AnimTree index as `0-based i / 1-based i+1`. If the scan lists more than one AnimTree, list all and do not pick one.
7. N6, Titan bone names. Run `upk_info "<CookedPC>\Packages\Character\MOB_StraegisTitan.upk" --names` once (crate `cimmeria-upk`, bin `upk_info`). Record, on one line, every name that matches `(?i)bip|bone|spine|pelvis|root|origin|head|neck|chest|hip|clav|arm|leg|foot|hand|tail|jaw|core`. In audit line 196, replace the UNRESOLVED sentence with: `No Heart or Base socket was ever shipped (the Titan package holds neither name; NY-54g § 3: no shipped carrier), so the bone is a reconstruction choice for NM-K04 (D-NM8), C15 needs-new-reconstruction. Candidate bone names from the Titan name table: <the list> (STRONGLY INFERRED as bones: name-table read only; no repo tool parses the RefSkeleton in mesh 0-based 39's tail). The socket layout has a donor (above), so O10 is not a "no donor layout" case.` Update the C15 register row `Titan socket bone names for Heart, Base` to `needs-new-reconstruction` with next source `NM-K04 picks a bone from the candidates; a RefSkeleton parse would confirm them`.
8. N6, `MaskStyleChooser`. In this order, stopping at the first hit; at most 15 lane calls for this step:
   a. `upk_info "<CookedPC>\Packages\Character\BS_HumanMale.upk" --exports 100000`; filter the output with `Select-String MaskStyleChooser`. A hit means an export's object name is `MaskStyleChooser`: record its index (both bases) and class.
   b. If no hit: `query-index scan` the same file for each of `SGWAnim_MaskChooser`, `AnimNodeBlendList` and `AnimNodeBlendPerBone`. Then run `upk_info <file> --properties <i>` on the listed exports, `SGWAnim_MaskChooser` first, filtered with `Select-String MaskStyleChooser`, until the cap. A hit in a `NodeName` line answers it: record the class, the export in both bases and its outer.
   c. On a hit, replace the UNRESOLVED sentence in audit line 148 with the result (ORIGINAL CLIENT VERIFIED, export read), update O5's class cell to match, and remove the register row at line 238. With no hit, keep `UNRESOLVED, C15 not-searched-exhaustively`, add the classes and export indexes you read, and set the next source to the node classes in `upk_info --classes` that you did not read. Never write `no donor layout and no evidence` for it.
9. Normalise CRLF on every doc you edited: for each, `$p='<abs path>'; $nl=[string][char]13+[char]10; [IO.File]::WriteAllText($p, ([IO.File]::ReadAllText($p) -replace '\r?\n',$nl))`. Then run `git ls-files --eol <file>` on each; it must show `w/crlf`.
10. Verify: `Select-String` finds no `uses export refs` and no `K13 has to rewrite` in the audit; `ORIGINAL CLIENT VERIFIED` is on line 3 of the capabilities table; U23 reads `no, static` and is owned by NM-K16; `work-packets-r3a.md` has exactly one `### NM-K16` heading; README has an NM-K16 row; the audit stays under 400 lines.
11. Commit the edited files by explicit path (`git add <each path>`) in one commit. Subject: `docs(re): NM-K11 review-1 fixes and NM-K16 depends-rewrite packet`. End the message with the two attribution lines from your brief.
12. Write a report to `.claude/reports/npc-combat-master/NM-K11-fix-1.md` (sections: Summary, Changes, Checks run with results, Open items). In it, give each lane command run in steps 6-8 and what it found. Return one line: `NM-K11 <done|blocked|failed> <commit-sha|-> <report-path>`.

Ruling check: **needed**. A fresh packet-reviewer checks the fix commit against this § Ruling: N1-N6 as ruled, A1-A3, L1-L6 verbatim, and the step 7 and 8 results against the lane output in the fix report.

### Not ruled here

- **NM-K14 contract check (2)** says the patched name and import tables equal the stock tables exactly. Any patch that appends a name (K02's `CachedNodeNames` value `Playback` on the Titan, U17) or an import (K13, O12) would fail it. Check (2) should require the stock tables to be an unchanged prefix. `verify` also does not check depends lists; with NM-K16 it should check that untouched lists are unchanged. Route this to NM-K14's review loop as a fix note, or to an architect ruling if K14 has already merged. It is outside this ruling.
- **`k0-integration` does not exist yet** (coder report, open item 1). The orchestrator cuts it before NM-K11 merges.
- Reviewer items "Not fixed" 2-4 stand as the reviewer states them.
